"""Embedding model wrapper – supports OpenAI, local sentence-transformers, and Ollama.

Includes an optional LRU cache layer to avoid re-embedding identical queries.
"""

from __future__ import annotations

import logging
from collections import OrderedDict
from threading import Lock
from typing import List

from langchain_core.embeddings import Embeddings

from app.config import Settings

logger = logging.getLogger(__name__)


class CachedEmbeddings(Embeddings):
    """Thread-safe LRU cache wrapper around any LangChain Embeddings."""

    def __init__(self, base: Embeddings, maxsize: int = 128):
        self._base = base
        self._maxsize = maxsize
        self._cache: OrderedDict[str, List[float]] = OrderedDict()
        self._lock = Lock()
        self._hits = 0
        self._misses = 0

    def embed_query(self, text: str) -> List[float]:
        with self._lock:
            if text in self._cache:
                self._hits += 1
                self._cache.move_to_end(text)
                return self._cache[text]

        result = self._base.embed_query(text)

        with self._lock:
            self._misses += 1
            self._cache[text] = result
            if len(self._cache) > self._maxsize:
                self._cache.popitem(last=False)

        return result

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return self._base.embed_documents(texts)

    @property
    def cache_stats(self) -> dict:
        return {"hits": self._hits, "misses": self._misses, "size": len(self._cache)}


class EmbeddingModel:
    def __init__(self, settings: Settings):
        self.settings = settings
        provider = settings.embedding_provider

        if provider == "ollama":
            from langchain_ollama import OllamaEmbeddings

            self.model_name = settings.ollama_embedding_model
            logger.info("Embedding provider=ollama model=%s", self.model_name)
            base = OllamaEmbeddings(
                model=self.model_name,
                base_url=settings.ollama_base_url,
            )

        elif provider == "anthropic":
            from langchain_openai import OpenAIEmbeddings

            self.model_name = settings.anthropic_embedding_model
            logger.info("Embedding provider=anthropic model=%s (via %s)", self.model_name, settings.anthropic_base_url)
            base = OpenAIEmbeddings(
                model=self.model_name,
                openai_api_key=settings.anthropic_api_key,
                openai_api_base=settings.anthropic_base_url,
            )

        elif provider == "local":
            from langchain_community.embeddings import HuggingFaceEmbeddings

            self.model_name = settings.local_embedding_model
            logger.info("Embedding provider=local model=%s", self.model_name)
            base = HuggingFaceEmbeddings(
                model_name=self.model_name,
                model_kwargs={"device": "cpu"},
                encode_kwargs={"normalize_embeddings": True},
            )

        else:
            from langchain_openai import OpenAIEmbeddings

            self.model_name = settings.embedding_model
            logger.info("Embedding provider=openai model=%s", self.model_name)
            base = OpenAIEmbeddings(
                model=self.model_name,
                openai_api_key=settings.openai_api_key,
                openai_api_base=settings.openai_base_url,
            )

        cache_size = settings.embedding_cache_size
        if cache_size > 0:
            self._embeddings = CachedEmbeddings(base, maxsize=cache_size)
            logger.info("Embedding LRU cache enabled, maxsize=%d", cache_size)
        else:
            self._embeddings = base

    @property
    def embeddings(self):
        return self._embeddings
