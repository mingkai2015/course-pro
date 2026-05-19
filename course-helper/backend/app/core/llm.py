"""LLM wrapper with OpenAI / Anthropic / Ollama support."""

from __future__ import annotations

import logging
from typing import Any, AsyncIterator, Optional

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import BaseMessage

from app.config import Settings

logger = logging.getLogger(__name__)


def _iter_text_segments_from_chunk_content(content: Any) -> list[str]:
    """User-visible text segments from a stream chunk (skip Claude extended-thinking blocks)."""
    if content is None or content == "":
        return []
    if isinstance(content, str):
        return [content] if content else []
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, dict):
                if block.get("type") == "text":
                    t = block.get("text", "")
                    if t:
                        parts.append(t)
            elif isinstance(block, str) and block:
                parts.append(block)
        return parts
    return [str(content)] if content else []


class LanguageModel:
    def __init__(self, settings: Settings, temperature: Optional[float] = None):
        self.settings = settings
        self.temperature = temperature if temperature is not None else settings.llm_temperature

        provider = settings.model_provider

        if provider == "anthropic":
            from langchain_anthropic import ChatAnthropic

            self.model_name = settings.anthropic_model
            logger.info("LLM provider=anthropic model=%s", self.model_name)
            self._llm = ChatAnthropic(
                model=self.model_name,
                anthropic_api_key=settings.anthropic_api_key,
                anthropic_api_url=settings.anthropic_base_url,
                temperature=self.temperature,
                max_tokens=4096,
                streaming=True,
            )

        elif provider == "ollama":
            from langchain_ollama import ChatOllama

            self.model_name = settings.ollama_model
            logger.info("LLM provider=ollama model=%s", self.model_name)
            self._llm = ChatOllama(
                model=self.model_name,
                base_url=settings.ollama_base_url,
                temperature=self.temperature,
            )

        else:
            from langchain_openai import ChatOpenAI

            self.model_name = settings.llm_model
            logger.info("LLM provider=openai model=%s", self.model_name)
            self._llm = ChatOpenAI(
                model=self.model_name,
                temperature=self.temperature,
                openai_api_key=settings.openai_api_key,
                openai_api_base=settings.openai_base_url,
                max_retries=3,
                streaming=True,
            )

    def invoke(self, messages: list[BaseMessage]) -> str:
        response = self._llm.invoke(messages)
        parts = _iter_text_segments_from_chunk_content(response.content)
        return "".join(parts) if parts else ""

    async def astream(self, messages: list[BaseMessage]) -> AsyncIterator[str]:
        async for chunk in self._llm.astream(messages):
            for segment in _iter_text_segments_from_chunk_content(chunk.content):
                yield segment

    def with_structured_output(self, schema: Any) -> BaseChatModel:
        return self._llm.with_structured_output(schema)

    @property
    def llm(self) -> BaseChatModel:
        return self._llm
