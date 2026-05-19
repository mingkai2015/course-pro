"""Reciprocal Rank Fusion reranker."""

from __future__ import annotations

from langchain_core.documents import Document


def reciprocal_rank_fusion(
    results: list[list[Document]],
    k: int = 60,
) -> list[tuple[Document, float]]:
    """
    Combine multiple ranked lists using RRF.
    Score(doc) = sum(1 / (rank + k)) across all lists where doc appears.
    """
    fused_scores: dict[str, float] = {}
    doc_map: dict[str, Document] = {}

    for docs in results:
        for rank, doc in enumerate(docs):
            key = doc.page_content
            doc_map.setdefault(key, doc)
            fused_scores[key] = fused_scores.get(key, 0.0) + 1.0 / (rank + k)

    return [
        (doc_map[key], score)
        for key, score in sorted(fused_scores.items(), key=lambda x: x[1], reverse=True)
    ]
