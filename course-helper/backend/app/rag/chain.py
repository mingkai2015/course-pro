"""Education RAG chain – orchestrates the full query pipeline.

Supports two modes controlled by ``settings.agent_mode``:
  - **True**  → Multi-Agent (LangGraph) with Supervisor + specialist agents
  - **False** → Legacy linear pipeline (Router → Retriever → Generator)

Performance optimizations:
  - Simple query fast-path bypasses multi-agent for straightforward questions
  - Semantic cache returns instant answers for near-duplicate queries
  - recursion_limit caps agent tool-call loops
"""

from __future__ import annotations

import logging
import re
import time
import uuid
from collections import OrderedDict
from threading import Lock
from typing import AsyncIterator

import numpy as np
from langchain_core.documents import Document
from langchain_core.messages import AIMessage, HumanMessage

from app.config import Settings
from app.core.embeddings import EmbeddingModel
from app.core.llm import LanguageModel
from app.core.vector_store import VectorStoreManager
from app.rag.generator import Generator
from app.rag.retriever import Retriever
from app.rag.router import IntentRouter

logger = logging.getLogger(__name__)


# ── Simple-query fast-path classifier ──────────────────────────

_GREETING_RE = re.compile(
    r"^(hi|hello|hey|thanks?|thank\s*you|thx|bye|goodbye|ok|okay|got it)[!.,?~\s]*$",
    re.IGNORECASE,
)

_SIMPLE_PATTERNS = [
    re.compile(r"(campus|address|location|hours|phone|contact|parking|directions)", re.I),
    re.compile(r"^(who are you|what can you do|what is excel)", re.I),
    re.compile(r"^(do you have|which).*(campus|location)", re.I),
    re.compile(r"(wechat|customer service|support line)", re.I),
]

_COMPLEX_KEYWORDS = {"compare", "recommend", "which is better", "difference", "versus", "vs", "how to choose", "plan"}

# Problems that require multi-agent + Course-Shop personal tools (no pure-RAG shortcut)
_PERSONAL_SHOP_PATTERNS = [
    re.compile(r"(wallet|balance|top.?up|account.*money)", re.I),
    re.compile(r"(my order|order history|purchase history)", re.I),
    re.compile(r"(my course|enrolled|enrollment|class schedule|timetable)", re.I),
    re.compile(r"(my profile|personal info|account summary)", re.I),
]


def needs_shop_personal_tools(question: str) -> bool:
    """If True: must use LangGraph (incl. get_my_wallet_summary, etc.), not simple fast-path."""
    q = question.strip()
    return any(p.search(q) for p in _PERSONAL_SHOP_PATTERNS)


def classify_complexity(question: str) -> str:
    """Classify query complexity: 'greeting' | 'simple' | 'complex'."""
    q = question.strip()

    if len(q) < 15 and _GREETING_RE.match(q):
        return "greeting"

    if any(p.search(q) for p in _SIMPLE_PATTERNS):
        return "simple"

    if len(q) < 20 and not any(kw in q for kw in _COMPLEX_KEYWORDS):
        return "simple"

    return "complex"


# ── Semantic cache ─────────────────────────────────────────────

class SemanticCache:
    """In-memory cache that returns stored answers for very similar questions."""

    def __init__(self, embedding_model, *, maxsize: int = 200, ttl: int = 3600, threshold: float = 0.92):
        self._embed = embedding_model
        self._maxsize = maxsize
        self._ttl = ttl
        self._threshold = threshold
        self._entries: OrderedDict[str, dict] = OrderedDict()
        self._lock = Lock()
        self._hits = 0

    def get(self, question: str) -> str | None:
        if not self._entries:
            return None
        q_vec = np.array(self._embed.embed_query(question))
        now = time.time()

        with self._lock:
            best_score, best_answer = 0.0, None
            expired_keys = []
            for key, entry in self._entries.items():
                if now - entry["ts"] > self._ttl:
                    expired_keys.append(key)
                    continue
                score = float(np.dot(q_vec, entry["vec"]) / (np.linalg.norm(q_vec) * np.linalg.norm(entry["vec"]) + 1e-9))
                if score > best_score:
                    best_score, best_answer = score, entry["answer"]
            for k in expired_keys:
                self._entries.pop(k, None)

        if best_score >= self._threshold:
            self._hits += 1
            logger.info("Semantic cache HIT (score=%.3f, total_hits=%d)", best_score, self._hits)
            return best_answer
        return None

    def put(self, question: str, answer: str):
        vec = np.array(self._embed.embed_query(question))
        with self._lock:
            self._entries[question] = {"vec": vec, "answer": answer, "ts": time.time()}
            if len(self._entries) > self._maxsize:
                self._entries.popitem(last=False)


def _extract_text(content) -> str:
    """Extract plain text from Anthropic-style content (str or list of blocks)."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for block in content:
            if isinstance(block, dict) and block.get("type") == "text":
                parts.append(block.get("text", ""))
            elif isinstance(block, str):
                parts.append(block)
        return "\n".join(parts)
    return str(content)


def _get_run_id() -> str | None:
    """Try to get the current LangSmith run ID."""
    try:
        from langsmith import get_current_run_tree
        rt = get_current_run_tree()
        return str(rt.id) if rt else None
    except Exception:
        return None


def _extract_trace_from_messages(messages: list) -> list[dict]:
    """Parse LangGraph messages to extract execution trace steps."""
    from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

    steps = []
    step_order = 0

    for msg in messages:
        if isinstance(msg, HumanMessage):
            continue

        if isinstance(msg, AIMessage):
            content = _extract_text(msg.content) if msg.content else ""

            if hasattr(msg, "tool_calls") and msg.tool_calls:
                for tc in msg.tool_calls:
                    step_order += 1
                    steps.append({
                        "step_order": step_order,
                        "node_type": "tool_call",
                        "node_name": tc.get("name", "unknown"),
                        "status": "success",
                        "input_text": str(tc.get("args", {}))[:2000],
                        "output_text": "",
                        "duration_ms": 0,
                    })
            elif content:
                step_order += 1
                steps.append({
                    "step_order": step_order,
                    "node_type": "llm_response",
                    "node_name": "final_answer",
                    "status": "success",
                    "input_text": "",
                    "output_text": content[:2000],
                    "duration_ms": 0,
                })

        elif isinstance(msg, ToolMessage):
            content = _extract_text(msg.content) if msg.content else ""
            for s in reversed(steps):
                if s["node_type"] == "tool_call" and s["output_text"] == "":
                    s["output_text"] = content[:2000]
                    break

    return steps


_SUGGEST_PROMPT = """\
You are AI support staff for an education company. Given the user's question and assistant answer,
produce 2-3 short follow-up questions they might ask next.
Requirements:
- One question per line, no numbering
- Short natural phrasing (~10-20 Chinese characters if the dialogue is Chinese)
- Closely tied to the topic so the user can go deeper
- Do not repeat what the user already asked

User question: {question}
Assistant answer: {answer}
"""


class EducationRAGChain:
    """Full pipeline with optional multi-agent mode."""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.embedding_model = EmbeddingModel(settings)
        self.llm = LanguageModel(settings)
        self.vector_store = VectorStoreManager(settings, self.embedding_model)

        # Legacy pipeline components (always available for fast-path)
        self.router = IntentRouter(self.llm)
        self.retriever = Retriever(settings, self.llm, self.vector_store)
        self.generator = Generator(self.llm)

        # Multi-agent graph (lazy init)
        self._graph = None

        # Semantic cache (P3)
        self._semantic_cache: SemanticCache | None = None
        if settings.semantic_cache_enabled:
            self._semantic_cache = SemanticCache(
                self.embedding_model.embeddings,
                maxsize=settings.semantic_cache_size,
                ttl=settings.semantic_cache_ttl,
                threshold=settings.semantic_cache_threshold,
            )
            logger.info("Semantic cache enabled (size=%d, ttl=%ds)", settings.semantic_cache_size, settings.semantic_cache_ttl)

    # ── Graph (lazy) ────────────────────────────────────────────

    def _get_graph(self):
        if self._graph is None:
            from app.rag.graph import build_graph
            self._graph = build_graph(self.llm, self.vector_store, self.settings, self.retriever)
        return self._graph

    # ── Helpers ──────────────────────────────────────────────────

    @staticmethod
    def _build_messages(
        question: str,
        chat_history: list[dict] | None = None,
    ) -> list:
        messages = []
        if chat_history:
            for msg in chat_history[-6:]:
                if msg["role"] == "user":
                    messages.append(HumanMessage(content=msg["content"]))
                else:
                    messages.append(AIMessage(content=msg["content"]))
        messages.append(HumanMessage(content=question))
        return messages

    # ── Suggestions ──────────────────────────────────────────────

    def generate_suggestions(self, question: str, answer: str) -> list[str]:
        """Generate 2-3 follow-up question suggestions based on the Q&A context."""
        try:
            prompt = _SUGGEST_PROMPT.format(
                question=question[:300],
                answer=answer[:500],
            )
            result = self.llm.invoke([HumanMessage(content=prompt)])
            text = _extract_text(result) if not isinstance(result, str) else result
            lines = [
                line.strip().lstrip("0123456789.-、）) ")
                for line in text.strip().splitlines()
                if line.strip()
            ]
            return [q for q in lines if 3 < len(q) < 50][:3]
        except Exception:
            logger.exception("Failed to generate suggestions")
            return []

    # ── Public API ───────────────────────────────────────────────

    def query(
        self,
        question: str,
        chat_history: list[dict] | None = None,
        auth_token: str = "",
        conversation_id: str = "",
    ) -> dict:
        """Synchronous query returning answer + metadata.

        Args:
            question: User question
            chat_history: Optional chat history
            auth_token: JWT token for authenticated requests
            conversation_id: Session/conversation ID for rate limiting
        """
        if self.settings.agent_mode:
            return self._agent_query(question, chat_history, auth_token, conversation_id)
        return self._pipeline_query(question, chat_history)

    async def astream(
        self,
        question: str,
        chat_history: list[dict] | None = None,
        auth_token: str = "",
        conversation_id: str = "",
    ) -> AsyncIterator[str]:
        """Async streaming query – yields answer tokens.

        Applies optimizations in order:
        1. Semantic cache → instant full-answer replay
        2. Simple-query fast-path → direct Retriever→Generator
        3. Full multi-agent graph (with recursion_limit)
        """
        # ── Semantic cache (P3) ─────────────────────────────────
        if self._semantic_cache:
            cached = self._semantic_cache.get(question)
            if cached is not None:
                yield cached
                return

        answer_parts: list[str] = []

        async def _collect_and_yield(source):
            async for token in source:
                answer_parts.append(token)
                yield token

        if self.settings.agent_mode:
            # ── Fast-path for simple questions (P1) ─────────────
            # Wallet / orders / enrollments: agent + Shop tools; no retrieval-only shortcut
            if (
                self.settings.simple_query_fast_path
                and not needs_shop_personal_tools(question)
            ):
                complexity = classify_complexity(question)
                if complexity in ("greeting", "simple"):
                    logger.info("Fast-path activated: complexity=%s q=%s", complexity, question[:40])
                    k = 3 if complexity == "greeting" else self.settings.top_k
                    async for token in _collect_and_yield(self._fast_stream(question, chat_history, k=k)):
                        yield token
                    if self._semantic_cache and answer_parts:
                        self._semantic_cache.put(question, "".join(answer_parts))
                    return

            async for token in _collect_and_yield(
                self._agent_stream(question, chat_history, auth_token, conversation_id)
            ):
                yield token
        else:
            async for token in _collect_and_yield(self._pipeline_stream(question, chat_history)):
                yield token

        if self._semantic_cache and answer_parts:
            self._semantic_cache.put(question, "".join(answer_parts))

    # ── Fast-path stream (P1: simple questions) ─────────────────

    async def _fast_stream(
        self,
        question: str,
        chat_history: list[dict] | None = None,
        k: int | None = None,
    ) -> AsyncIterator[str]:
        """Skip multi-agent graph: single retrieval → generator streaming."""
        docs = self.vector_store.similarity_search(question, k=k or self.settings.top_k)
        async for token in self.generator.astream(question, docs, chat_history):
            yield token

    # ── Multi-Agent mode ─────────────────────────────────────────

    def _agent_query(
        self,
        question: str,
        chat_history: list[dict] | None = None,
        auth_token: str = "",
        conversation_id: str = "",
    ) -> dict:
        import time as _time

        graph = self._get_graph()
        messages = self._build_messages(question, chat_history)

        run_id = str(uuid.uuid4())
        config = {
            "run_id": run_id,
            "recursion_limit": self.settings.agent_recursion_limit,
            "auth_token": auth_token,
            "conversation_id": conversation_id,
        }

        t0 = _time.time()
        result = graph.invoke({"messages": messages}, config=config)
        total_ms = int((_time.time() - t0) * 1000)

        last_ai = None
        for msg in reversed(result["messages"]):
            if isinstance(msg, AIMessage) and msg.content:
                last_ai = msg
                break

        raw = last_ai.content if last_ai else "Sorry, I can't answer that right now."
        answer = _extract_text(raw)
        agent = result.get("next", "unknown")

        trace_steps = _extract_trace_from_messages(result["messages"])

        trace_steps.insert(0, {
            "step_order": 0,
            "node_type": "supervisor",
            "node_name": "supervisor",
            "status": "success",
            "input_text": question[:500],
            "output_text": agent,
            "duration_ms": 0,
        })

        return {
            "answer": answer,
            "intent": agent,
            "run_id": run_id,
            "sources": [],
            "trace": {
                "agent": agent,
                "run_id": run_id,
                "total_duration_ms": total_ms,
                "steps": trace_steps,
            },
        }

    async def _agent_stream(
        self,
        question: str,
        chat_history: list[dict] | None = None,
        auth_token: str = "",
        conversation_id: str = "",
    ) -> AsyncIterator[str]:
        graph = self._get_graph()
        messages = self._build_messages(question, chat_history)

        run_id = str(uuid.uuid4())
        config = {
            "run_id": run_id,
            "recursion_limit": self.settings.agent_recursion_limit,
            "auth_token": auth_token or "",
            "conversation_id": conversation_id or "",
        }

        async for event in graph.astream_events(
            {"messages": messages}, config=config, version="v2",
        ):
            if event["event"] != "on_chat_model_stream":
                continue
            node = event.get("metadata", {}).get("langgraph_node", "")
            if node == "supervisor":
                continue
            chunk = event["data"]["chunk"]
            if hasattr(chunk, "tool_call_chunks") and chunk.tool_call_chunks:
                continue
            content = chunk.content
            if content:
                yield _extract_text(content) if not isinstance(content, str) else content

    # ── Legacy pipeline mode ─────────────────────────────────────

    def _pipeline_query(
        self,
        question: str,
        chat_history: list[dict] | None = None,
    ) -> dict:
        intent = self.router.classify(question)
        strategy = self.router.get_strategy(intent)
        doc_filter = self.router.get_doc_type_filter(intent)

        if strategy == "none":
            documents: list[Document] = []
        else:
            documents = self.retriever.retrieve(
                query=question, strategy=strategy, filter=doc_filter,
            )

        answer = self.generator.generate(question, documents, chat_history)

        try:
            from langsmith import traceable

            @traceable(name="education_rag_query", run_type="chain")
            def _run(q, h):
                return answer
            _run(question, chat_history)
        except ImportError:
            pass

        run_id = _get_run_id()

        return {
            "answer": answer,
            "intent": intent.value,
            "run_id": run_id,
            "sources": [
                {
                    "source": d.metadata.get("source", ""),
                    "category": d.metadata.get("category", ""),
                    "header_path": d.metadata.get("header_path", ""),
                }
                for d in documents
            ],
        }

    async def _pipeline_stream(
        self,
        question: str,
        chat_history: list[dict] | None = None,
    ) -> AsyncIterator[str]:
        intent = self.router.classify(question)
        strategy = self.router.get_strategy(intent)
        doc_filter = self.router.get_doc_type_filter(intent)

        if strategy == "none":
            documents: list[Document] = []
        else:
            documents = self.retriever.retrieve(
                query=question, strategy=strategy, filter=doc_filter,
            )

        logger.info(
            "Streaming answer: intent=%s strategy=%s docs=%d",
            intent.value, strategy, len(documents),
        )

        async for token in self.generator.astream(question, documents, chat_history):
            yield token
