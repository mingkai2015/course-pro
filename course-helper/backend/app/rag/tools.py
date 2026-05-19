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
        return "（未找到相关信息）"
    parts: list[str] = []
    for i, doc in enumerate(docs, 1):
        source = doc.metadata.get("source", "未知来源")
        header = doc.metadata.get("header_path", "")
        prefix = f"[来源 {i}: {source}"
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
        """搜索教育机构的课程、校区、政策等相关信息。

        使用多角度查询改写 + 排名融合来提高召回率。

        Args:
            query: 搜索查询，用自然语言描述你要查找的内容
            doc_type: 可选的文档类型过滤。可选值: course, teacher, campus,
                      enrollment, price, education, case, management。
                      留空则搜索全部文档。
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
        """对比两门课程的详细信息（适合对象、课时、班型、教学方法等）。

        Args:
            course_a: 第一门课程的名称或关键词，例如「9年级数学」
            course_b: 第二门课程的名称或关键词，例如「数学竞赛班」
        """
        fut_a = _search_pool.submit(vector_store.similarity_search, course_a, 3)
        fut_b = _search_pool.submit(vector_store.similarity_search, course_b, 3)
        docs_a = fut_a.result()
        docs_b = fut_b.result()
        return (
            f"## 课程 A「{course_a}」相关信息\n{_format_docs(docs_a)}\n\n"
            f"## 课程 B「{course_b}」相关信息\n{_format_docs(docs_b)}"
        )

    @tool
    def course_recommend(
        grade: str,
        subject: str = "",
        level: str = "",
        goal: str = "",
    ) -> str:
        """根据学生的年级、学科、水平和目标推荐合适的课程。

        Args:
            grade: 学生年级，如「9年级」「Grade 10」
            subject: 学科方向，如「数学」「英语」「计算机」
            level: 当前水平，如「中等」「优秀」「需要补基础」
            goal: 学习目标，如「竞赛」「提高校内成绩」「备考AP」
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
        """查询课程的费用信息，包括定价标准、班型价格、优惠政策和缴费方式。

        Args:
            course_name: 课程名称或类型，如「数学竞赛班」「精品小班」
        """
        fut_price = _search_pool.submit(
            vector_store.similarity_search,
            f"{course_name} 价格 费用 学费", 3,
        )
        fut_course = _search_pool.submit(
            vector_store.similarity_search, course_name, 2,
        )
        price_docs = fut_price.result()
        course_docs = fut_course.result()
        return (
            f"## 课程信息\n{_format_docs(course_docs)}\n\n"
            f"## 定价信息\n{_format_docs(price_docs)}"
        )

    return {
        "course": [rag_search, course_compare, course_recommend, fee_calculate],
        "enrollment": [rag_search, fee_calculate],
        "general": [rag_search],
    }
