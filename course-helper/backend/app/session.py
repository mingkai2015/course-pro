"""In-memory session store with async write-through to SQLite."""

from __future__ import annotations

import asyncio
import logging
import time
import uuid
from collections import OrderedDict
from threading import Lock

from app.db import get_session_factory

logger = logging.getLogger(__name__)

MAX_SESSIONS = 500
MAX_MESSAGES_PER_SESSION = 50
SESSION_TTL_SECONDS = 3600 * 2  # 2 hours


class SessionStore:
    def __init__(self):
        self._sessions: OrderedDict[str, dict] = OrderedDict()
        self._lock = Lock()

    def create_session(self) -> str:
        sid = uuid.uuid4().hex[:12]
        with self._lock:
            self._sessions[sid] = {
                "messages": [],
                "created_at": time.time(),
                "last_access": time.time(),
            }
            self._evict()

        self._fire_and_forget(self._persist_new_conversation(sid))
        return sid

    def get_history(self, session_id: str) -> list[dict]:
        with self._lock:
            session = self._sessions.get(session_id)
            if not session:
                return []
            session["last_access"] = time.time()
            return list(session["messages"])

    def add_message(self, session_id: str, role: str, content: str, persist: bool = True) -> None:
        with self._lock:
            if session_id not in self._sessions:
                self._sessions[session_id] = {
                    "messages": [],
                    "created_at": time.time(),
                    "last_access": time.time(),
                }
            session = self._sessions[session_id]
            session["messages"].append({"role": role, "content": content})
            session["last_access"] = time.time()
            if len(session["messages"]) > MAX_MESSAGES_PER_SESSION:
                session["messages"] = session["messages"][-MAX_MESSAGES_PER_SESSION:]

        if persist:
            self._fire_and_forget(self._persist_message(session_id, role, content))

    def _evict(self):
        now = time.time()
        expired = [
            k for k, v in self._sessions.items()
            if now - v["last_access"] > SESSION_TTL_SECONDS
        ]
        for k in expired:
            del self._sessions[k]
        while len(self._sessions) > MAX_SESSIONS:
            self._sessions.popitem(last=False)

    @staticmethod
    def _fire_and_forget(coro):
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(coro)
        except RuntimeError:
            import threading
            threading.Thread(target=lambda: asyncio.run(coro), daemon=True).start()

    @staticmethod
    async def _persist_new_conversation(session_id: str) -> None:
        try:
            from app.models import Conversation
            factory = get_session_factory()
            async with factory() as db:
                db.add(Conversation(session_id=session_id, message_count=0))
                await db.commit()
        except Exception:
            logger.debug("Failed to persist conversation %s", session_id, exc_info=True)

    @staticmethod
    async def _persist_message(session_id: str, role: str, content: str) -> None:
        try:
            from app.models import Conversation, ChatMessage
            from sqlalchemy import select

            factory = get_session_factory()
            async with factory() as db:
                result = await db.execute(
                    select(Conversation).where(Conversation.session_id == session_id)
                )
                conv = result.scalar_one_or_none()
                if conv is None:
                    conv = Conversation(session_id=session_id, message_count=0)
                    db.add(conv)
                    await db.flush()

                db.add(ChatMessage(conversation_id=conv.id, role=role, content=content))
                conv.message_count = (conv.message_count or 0) + 1
                await db.commit()
        except Exception:
            logger.debug("Failed to persist message for %s", session_id, exc_info=True)
