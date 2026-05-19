"""Answer generator with streaming support."""

from __future__ import annotations

import logging
from typing import AsyncIterator

from langchain_core.documents import Document
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.prompts import ChatPromptTemplate

from app.core.llm import LanguageModel
from app.rag.prompts import RAG_ANSWER_TEMPLATE, SYSTEM_PROMPT

logger = logging.getLogger(__name__)


def _format_docs(docs: list[Document]) -> str:
    parts: list[str] = []
    for i, doc in enumerate(docs, 1):
        source = doc.metadata.get("source", "unknown source")
        header = doc.metadata.get("header_path", "")
        prefix = f"[Source {i}: {source}"
        if header:
            prefix += f" > {header}"
        prefix += "]"
        parts.append(f"{prefix}\n{doc.page_content}")
    return "\n\n---\n\n".join(parts)


def _format_chat_history(history: list[dict]) -> str:
    if not history:
        return "(No conversation history.)"
    lines: list[str] = []
    for msg in history[-6:]:  # keep last 6 turns
        role = "User" if msg["role"] == "user" else "Assistant"
        lines.append(f"{role}: {msg['content']}")
    return "\n".join(lines)


class Generator:
    def __init__(self, llm: LanguageModel):
        self.llm = llm

    def generate(
        self,
        question: str,
        documents: list[Document],
        chat_history: list[dict] | None = None,
    ) -> str:
        context = _format_docs(documents)
        history_str = _format_chat_history(chat_history or [])

        prompt = ChatPromptTemplate.from_messages([
            ("system", SYSTEM_PROMPT),
            ("human", RAG_ANSWER_TEMPLATE),
        ])

        messages = prompt.format_messages(
            context=context,
            chat_history=history_str,
            question=question,
        )

        return self.llm.invoke(messages)

    async def astream(
        self,
        question: str,
        documents: list[Document],
        chat_history: list[dict] | None = None,
    ) -> AsyncIterator[str]:
        context = _format_docs(documents)
        history_str = _format_chat_history(chat_history or [])

        prompt = ChatPromptTemplate.from_messages([
            ("system", SYSTEM_PROMPT),
            ("human", RAG_ANSWER_TEMPLATE),
        ])

        messages = prompt.format_messages(
            context=context,
            chat_history=history_str,
            question=question,
        )

        async for chunk in self.llm.astream(messages):
            yield chunk
