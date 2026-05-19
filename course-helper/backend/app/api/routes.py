"""API routes for the education AI assistant."""

from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import select, text
from sse_starlette.sse import EventSourceResponse

from app.schemas import (
    ChatRequest,
    ChatResponse,
    HealthResponse,
    IndexRequest,
    IndexResponse,
    SourceInfo,
)
from app.security.guardrails import check_topic_boundary, check_output_topic
from app.security.input_guard import scan_input
from app.security.output_guard import scan_output
from app.security.rate_limiter import limiter

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")

_bearer = HTTPBearer(auto_error=False)

# ── JWKS cache ──────────────────────────────────────────────────────────────
_jwks_cache: dict | None = None
_jwks_fetched_at: float = 0.0
_JWKS_TTL = 3600.0


def _get_jwks(jwks_url: str) -> dict:
    global _jwks_cache, _jwks_fetched_at
    now = time.monotonic()
    if _jwks_cache is None or (now - _jwks_fetched_at) > _JWKS_TTL:
        try:
            resp = httpx.get(jwks_url, timeout=5.0)
            resp.raise_for_status()
            _jwks_cache = resp.json()
            _jwks_fetched_at = now
        except Exception as exc:
            if _jwks_cache is None:
                raise RuntimeError(f"Cannot fetch JWKS from {jwks_url}: {exc}") from exc
    return _jwks_cache


async def require_admin_jwt(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> str:
    if not credentials:
        raise HTTPException(status_code=401, detail="Missing token")
    settings = _get_settings()
    try:
        jwks = _get_jwks(settings.shop_jwks_url)
        payload = jwt.decode(credentials.credentials, jwks, algorithms=["RS256"])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail=f"Invalid token: {exc}") from exc
    if payload.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin role required")
    return payload.get("sub", "")


# ── Helpers ──────────────────────────────────────────────────────────────────

def _get_chain():
    from app.main import get_chain
    return get_chain()


def _get_session_store():
    from app.main import get_session_store
    return get_session_store()


def _get_settings():
    from app.main import settings
    return settings


def _run_input_guards(message: str) -> str | None:
    if not _get_settings().security_guard_enabled:
        return None
    guard_result = scan_input(message)
    if not guard_result.passed:
        return guard_result.blocked_reason
    topic_result = check_topic_boundary(message)
    if not topic_result.allowed:
        return topic_result.suggested_response
    return None


def _run_output_guards(text: str) -> str:
    if not _get_settings().security_guard_enabled:
        return text
    output_result = scan_output(text)
    if not output_result.passed:
        return output_result.replacement_message
    check_output_topic(output_result.cleaned_text)
    return output_result.cleaned_text


# ── Persistence (async, PostgreSQL) ──────────────────────────────────────────

async def _persist_messages(session_id: str, user_msg: str, assistant_msg: str) -> None:
    from app.db import get_session_factory
    from app.models import ChatMessage, Conversation

    factory = get_session_factory()
    try:
        async with factory() as db:
            result = await db.execute(
                select(Conversation).where(Conversation.session_id == session_id)
            )
            conv = result.scalar_one_or_none()
            if conv is None:
                conv = Conversation(session_id=session_id, message_count=0)
                db.add(conv)
                await db.flush()

            db.add(ChatMessage(conversation_id=conv.id, role="user", content=user_msg))
            db.add(ChatMessage(conversation_id=conv.id, role="assistant", content=assistant_msg))
            await db.execute(
                text(
                    "UPDATE ai.conversation SET message_count = message_count + 2,"
                    " last_active = NOW() WHERE id = :cid"
                ),
                {"cid": conv.id},
            )
            await db.commit()
    except Exception:
        logger.exception("Failed to persist messages for session %s", session_id)


async def _save_trace(session_id: str, trace_data: dict | None) -> None:
    if not trace_data:
        return
    from app.db import get_session_factory
    from app.models import MessageTrace, TraceStep

    factory = get_session_factory()
    try:
        async with factory() as db:
            trace = MessageTrace(
                session_id=session_id,
                run_id=trace_data.get("run_id", ""),
                agent=trace_data.get("agent", ""),
                total_duration_ms=trace_data.get("total_duration_ms", 0),
            )
            db.add(trace)
            await db.flush()

            for step_data in trace_data.get("steps", []):
                db.add(TraceStep(
                    trace_id=trace.id,
                    step_order=step_data["step_order"],
                    node_type=step_data["node_type"],
                    node_name=step_data["node_name"],
                    status=step_data.get("status", "success"),
                    input_text=step_data.get("input_text", ""),
                    output_text=step_data.get("output_text", ""),
                    duration_ms=step_data.get("duration_ms", 0),
                ))
            await db.commit()
            logger.info("Trace saved: session=%s steps=%d", session_id, len(trace_data.get("steps", [])))
    except Exception:
        logger.exception("Failed to save trace for session %s", session_id)


# ── Chat endpoints ────────────────────────────────────────────────────────────

@router.get("/health", response_model=HealthResponse)
def health():
    chain = _get_chain()
    try:
        count = chain.vector_store.collection_count
    except Exception:
        count = 0
    return HealthResponse(status="ok", collection_count=count)


@router.post("/chat", response_model=ChatResponse)
@limiter.limit("10/minute")
async def chat(req: ChatRequest, request: Request):
    rejection = _run_input_guards(req.message)
    if rejection:
        return ChatResponse(
            answer=rejection, intent="blocked", sources=[], session_id=req.session_id or "",
        )

    chain = _get_chain()
    store = _get_session_store()
    session_id = req.session_id or store.create_session()
    history = store.get_history(session_id)

    auth_token = req.auth_token
    if not auth_token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            auth_token = auth_header[7:]

    from app.core.request_context import set_auth_token, set_conversation_id
    set_auth_token(auth_token)
    set_conversation_id(session_id)

    result = chain.query(
        req.message, chat_history=history,
        auth_token=auth_token, conversation_id=session_id,
    )
    answer = _run_output_guards(result["answer"])

    store.add_message(session_id, "user", req.message, persist=False)
    store.add_message(session_id, "assistant", answer, persist=False)

    await _persist_messages(session_id, req.message, answer)
    await _save_trace(session_id, result.get("trace"))

    suggestions = chain.generate_suggestions(req.message, answer)
    return ChatResponse(
        answer=answer,
        intent=result["intent"],
        sources=[SourceInfo(**s) for s in result["sources"]],
        session_id=session_id,
        run_id=result.get("run_id"),
        suggestions=suggestions,
    )


@router.post("/chat/stream")
@limiter.limit("15/minute")
async def chat_stream(req: ChatRequest, request: Request):
    rejection = _run_input_guards(req.message)
    if rejection:
        async def blocked_generator():
            yield {"event": "token", "data": json.dumps({"token": rejection})}
            yield {"event": "done", "data": json.dumps({"session_id": req.session_id or ""})}
        return EventSourceResponse(blocked_generator())

    chain = _get_chain()
    store = _get_session_store()
    session_id = req.session_id or store.create_session()
    history = store.get_history(session_id)

    auth_token = req.auth_token
    if not auth_token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            auth_token = auth_header[7:]

    store.add_message(session_id, "user", req.message, persist=False)

    async def event_generator():
        from app.core.request_context import set_auth_token, set_conversation_id
        set_auth_token(auth_token or "")
        set_conversation_id(session_id)
        full_answer: list[str] = []
        try:
            async for token in chain.astream(
                req.message, chat_history=history,
                auth_token=auth_token or "", conversation_id=session_id,
            ):
                full_answer.append(token)
                yield {"event": "token", "data": json.dumps({"token": token})}

            answer_text = "".join(full_answer)
            cleaned = _run_output_guards(answer_text)
            if cleaned != answer_text:
                yield {"event": "token", "data": json.dumps({"token": "\n\n---\nNote: answer adjusted by safety filters"})}
                answer_text = cleaned

            store.add_message(session_id, "assistant", answer_text, persist=False)
            await _persist_messages(session_id, req.message, answer_text)

            run_id = None
            try:
                from langsmith import get_current_run_tree
                rt = get_current_run_tree()
                run_id = str(rt.id) if rt else None
            except Exception:
                pass

            yield {"event": "done", "data": json.dumps({"session_id": session_id, "run_id": run_id})}

            try:
                suggestions = await asyncio.to_thread(chain.generate_suggestions, req.message, answer_text)
                if suggestions:
                    yield {"event": "suggestions", "data": json.dumps({"suggestions": suggestions})}
            except Exception:
                logger.warning("Failed to generate suggestions")

        except Exception as e:
            logger.exception("Streaming error")
            yield {"event": "error", "data": json.dumps({"error": str(e)})}

    return EventSourceResponse(event_generator())


# ── Admin endpoints (require ADMIN JWT from course-shop) ──────────────────────

@router.post("/admin/index/all", response_model=IndexResponse)
def admin_index_all(req: IndexRequest, _: str = Depends(require_admin_jwt)):
    from app.indexing.indexer import index_all_documents
    chain = _get_chain()
    try:
        stats = index_all_documents(
            settings=chain.settings, vector_store=chain.vector_store, reset=req.reset,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return IndexResponse(**stats)


@router.post("/admin/index/file", response_model=IndexResponse)
def admin_index_file(
    body: dict,
    _: str = Depends(require_admin_jwt),
):
    """Index or re-index a single file. body: {filename: str, doc_id: int}"""
    from app.indexing.indexer import index_files
    chain = _get_chain()
    filename = body.get("filename", "")
    doc_id = body.get("doc_id")
    if not filename:
        raise HTTPException(status_code=422, detail="filename required")
    try:
        stats = index_files(
            settings=chain.settings,
            vector_store=chain.vector_store,
            filenames=[filename],
            doc_id=doc_id,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return IndexResponse(**stats)


@router.delete("/admin/vectors/{doc_id}", status_code=204)
def admin_delete_vectors(doc_id: int, _: str = Depends(require_admin_jwt)):
    """Remove all Qdrant vectors for a document by doc_id."""
    from app.indexing.indexer import delete_vectors_for_doc
    chain = _get_chain()
    delete_vectors_for_doc(doc_id=doc_id, vector_store=chain.vector_store)
