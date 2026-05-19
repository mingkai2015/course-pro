"""Shared tools for the Multi-Agent RAG system."""

from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor

from langchain_core.documents import Document
from langchain_core.tools import tool

from app.config import Settings
from app.core.vector_store import VectorStoreManager
from app.rag.retriever import Retriever

logger = logging.getLogger(__name__)

_search_pool = ThreadPoolExecutor(max_workers=4)


def _format_docs(docs: list[Document]) -> str:
    if not docs:
        return "(No relevant information found.)"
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


def create_tools(
    vector_store: VectorStoreManager,
    settings: Settings,
    retriever: Retriever,
) -> dict[str, list]:
    """Factory: create tool instances bound to the given vector store.

    Returns a dict mapping agent name → list of tools.
    """

    @tool
    def rag_search(query: str, doc_type: str = "") -> str:
        """Search the knowledge base for courses, campuses, policies, and related institution content.

        Uses multi-query rewrite plus rank fusion to improve recall.

        Args:
            query: Natural-language search query.
            doc_type: Optional doc-type filter (course, teacher, campus, enrollment, price,
                      education, case, management). Empty string searches all docs.
        """
        filter_dict = {"doc_type": doc_type} if doc_type else None
        docs = retriever.retrieve(
            query,
            strategy="multi_query",
            filter=filter_dict,
        )
        logger.info("rag_search query=%s doc_type=%s results=%d", query[:40], doc_type, len(docs))
        return _format_docs(docs)

    @tool
    def course_compare(course_a: str, course_b: str) -> str:
        """Compare two courses in detail (target audience, schedule, class size, teaching style).

        Args:
            course_a: Name or keywords for the first course (e.g. Grade 9 math).
            course_b: Name or keywords for the second course (e.g. math contest prep).
        """
        fut_a = _search_pool.submit(vector_store.similarity_search, course_a, 3)
        fut_b = _search_pool.submit(vector_store.similarity_search, course_b, 3)
        docs_a = fut_a.result()
        docs_b = fut_b.result()
        return (
            f"## Course A – “{course_a}” snippets\n{_format_docs(docs_a)}\n\n"
            f"## Course B – “{course_b}” snippets\n{_format_docs(docs_b)}"
        )

    @tool
    def course_recommend(
        grade: str,
        subject: str = "",
        level: str = "",
        goal: str = "",
    ) -> str:
        """Recommend courses from grade, optional subject/level/goal.

        Args:
            grade: Student grade label as the user provides (e.g. Grade 10).
            subject: Subject direction (math, English, CS, …).
            level: Current proficiency (e.g. mid, strong, remedial needs).
            goal: Learning goal (contests, GPA lift, AP prep, …).
        """
        query_parts = [grade]
        if subject:
            query_parts.append(subject)
        if level:
            query_parts.append(level)
        if goal:
            query_parts.append(goal)
        query = " ".join(query_parts)
        docs = vector_store.similarity_search(query, k=5)
        logger.info("course_recommend query=%s results=%d", query[:40], len(docs))
        return _format_docs(docs)

    @tool
    def fee_calculate(course_name: str) -> str:
        """Look up fee-related snippets: pricing tiers, promotions, payment methods.

        Args:
            course_name: Course name or program type keywords.
        """
        fut_price = _search_pool.submit(
            vector_store.similarity_search,
            f"{course_name} price tuition fee", 3,
        )
        fut_course = _search_pool.submit(
            vector_store.similarity_search, course_name, 2,
        )
        price_docs = fut_price.result()
        course_docs = fut_course.result()
        return (
            f"## Course info\n{_format_docs(course_docs)}\n\n"
            f"## Pricing info\n{_format_docs(price_docs)}"
        )

    return {
        "course": [rag_search, course_compare, course_recommend, fee_calculate],
        "enrollment": [rag_search, fee_calculate],
        "general": [rag_search],
    }
