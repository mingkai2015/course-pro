"""Retriever with multi-query expansion and metadata filtering."""

from __future__ import annotations

import logging
from typing import Optional

from langchain_core.documents import Document
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

from app.config import Settings
from app.core.llm import LanguageModel
from app.core.vector_store import VectorStoreManager
from app.rag.prompts import MULTI_QUERY_TEMPLATE
from app.rag.reranker import reciprocal_rank_fusion

logger = logging.getLogger(__name__)


class Retriever:
    def __init__(
        self,
        settings: Settings,
        llm: LanguageModel,
        vector_store: VectorStoreManager,
    ):
        self.settings = settings
        self.llm = llm
        self.vector_store = vector_store

        prompt = ChatPromptTemplate.from_template(MULTI_QUERY_TEMPLATE)
        self._multi_query_chain = (
            prompt | llm.llm | StrOutputParser() | (lambda x: [q.strip() for q in x.split("\n") if q.strip()])
        )

    def retrieve_basic(
        self,
        query: str,
        k: Optional[int] = None,
        filter: Optional[dict] = None,
    ) -> list[Document]:
        return self.vector_store.similarity_search(
            query=query,
            k=k or self.settings.top_k,
            filter=filter,
        )

    def retrieve_multi_query(
        self,
        query: str,
        k: Optional[int] = None,
        filter: Optional[dict] = None,
    ) -> list[Document]:
        """Generate multiple query perspectives, retrieve for each, then RRF rerank."""
        queries = self._multi_query_chain.invoke({
            "question": query,
            "count": self.settings.multi_query_count,
        })
        queries = [query] + queries[:self.settings.multi_query_count]

        logger.info("Multi-query generated %d queries", len(queries))

        all_results: list[list[Document]] = []
        for q in queries:
            docs = self.vector_store.similarity_search(
                query=q,
                k=k or self.settings.top_k,
                filter=filter,
            )
            all_results.append(docs)

        reranked = reciprocal_rank_fusion(all_results, k=self.settings.rrf_k)
        top_k = k or self.settings.top_k
        return [doc for doc, _ in reranked[:top_k]]

    def retrieve(
        self,
        query: str,
        strategy: str = "basic",
        k: Optional[int] = None,
        filter: Optional[dict] = None,
    ) -> list[Document]:
        """Unified retrieve entry point dispatching to the right strategy."""
        if strategy == "multi_query":
            return self.retrieve_multi_query(query, k=k, filter=filter)
        elif strategy == "metadata_filter":
            return self.retrieve_basic(query, k=k, filter=filter)
        elif strategy == "none":
            return []
        else:
            return self.retrieve_basic(query, k=k, filter=filter)
