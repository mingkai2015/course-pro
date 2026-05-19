"""Markdown-aware document splitter with FAQ special handling."""

from __future__ import annotations

import logging
import re
from typing import Optional

from langchain_core.documents import Document
from langchain_text_splitters import (
    MarkdownHeaderTextSplitter,
    RecursiveCharacterTextSplitter,
)

from app.config import Settings

logger = logging.getLogger(__name__)

FAQ_Q_RE = re.compile(
    r"^(?:#{1,4}\s*)?(?:Q:?\s*|\d+[.)]\s*)(.+)",
    re.MULTILINE,
)


def _split_faq_document(doc: Document) -> list[Document]:
    """
    Split FAQ-style documents into one chunk per Q&A pair.
    Detects headings such as ``Q: ...``, ``### Q1. ...``, numbered questions, etc.
    """
    text = doc.page_content
    positions = [m.start() for m in FAQ_Q_RE.finditer(text)]

    if len(positions) < 2:
        return [doc]

    chunks: list[Document] = []
    for i, pos in enumerate(positions):
        end = positions[i + 1] if i + 1 < len(positions) else len(text)
        chunk_text = text[pos:end].strip()
        if chunk_text:
            meta = {**doc.metadata, "chunk_type": "faq_pair"}
            chunks.append(Document(page_content=chunk_text, metadata=meta))

    logger.debug("Split FAQ doc '%s' into %d pairs", doc.metadata.get("source", ""), len(chunks))
    return chunks


def _split_markdown_with_headers(
    doc: Document,
    chunk_size: int,
    chunk_overlap: int,
) -> list[Document]:
    """
    Two-stage split:
    1. MarkdownHeaderTextSplitter splits by headers (preserving structure)
    2. RecursiveCharacterTextSplitter splits oversized sections
    """
    headers_to_split = [
        ("#", "h1"),
        ("##", "h2"),
        ("###", "h3"),
    ]

    md_splitter = MarkdownHeaderTextSplitter(
        headers_to_split_on=headers_to_split,
        strip_headers=False,
    )

    header_docs = md_splitter.split_text(doc.page_content)

    char_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", "。", "；", "，", " "],
    )

    final_chunks: list[Document] = []
    for hd in header_docs:
        header_path = " > ".join(
            v for k, v in sorted(hd.metadata.items()) if k.startswith("h") and v
        )

        merged_meta = {
            **doc.metadata,
            "header_path": header_path,
            "chunk_type": "markdown_section",
        }

        if len(hd.page_content) > chunk_size:
            sub_chunks = char_splitter.split_text(hd.page_content)
            for sc in sub_chunks:
                final_chunks.append(Document(page_content=sc, metadata={**merged_meta}))
        else:
            final_chunks.append(Document(page_content=hd.page_content, metadata=merged_meta))

    return final_chunks


MIN_CHUNK_SIZE = 80


def _merge_small_chunks(
    chunks: list[Document],
    min_size: int = MIN_CHUNK_SIZE,
    max_size: int = 800,
) -> list[Document]:
    """
    Merge consecutive small chunks from the same source file.
    Preserves chunk boundaries when either chunk is already large enough
    or they come from different source files.
    """
    if not chunks:
        return chunks

    merged: list[Document] = []
    buffer = chunks[0]

    for chunk in chunks[1:]:
        same_source = buffer.metadata.get("source") == chunk.metadata.get("source")
        combined_len = len(buffer.page_content) + len(chunk.page_content) + 2

        if same_source and len(buffer.page_content) < min_size and combined_len <= max_size:
            buffer = Document(
                page_content=buffer.page_content + "\n\n" + chunk.page_content,
                metadata={
                    **buffer.metadata,
                    "header_path": " | ".join(
                        filter(None, [
                            buffer.metadata.get("header_path", ""),
                            chunk.metadata.get("header_path", ""),
                        ])
                    ),
                },
            )
        else:
            merged.append(buffer)
            buffer = chunk

    merged.append(buffer)
    return merged


def split_documents(
    documents: list[Document],
    settings: Optional[Settings] = None,
    chunk_size: Optional[int] = None,
    chunk_overlap: Optional[int] = None,
) -> list[Document]:
    """
    Smart split: FAQ docs get Q&A pair splitting, others get Markdown header splitting.
    Small adjacent chunks from the same file are merged to ensure meaningful embeddings.
    """
    _chunk_size = chunk_size or (settings.chunk_size if settings else 800)
    _chunk_overlap = chunk_overlap or (settings.chunk_overlap if settings else 150)

    all_chunks: list[Document] = []

    for doc in documents:
        doc_type = doc.metadata.get("doc_type", "")

        if doc_type == "faq":
            chunks = _split_faq_document(doc)
            for c in chunks:
                if len(c.page_content) > _chunk_size * 2:
                    all_chunks.extend(
                        _split_markdown_with_headers(c, _chunk_size, _chunk_overlap)
                    )
                else:
                    all_chunks.append(c)
        else:
            all_chunks.extend(
                _split_markdown_with_headers(doc, _chunk_size, _chunk_overlap)
            )

    all_chunks = _merge_small_chunks(all_chunks, min_size=MIN_CHUNK_SIZE, max_size=_chunk_size)

    logger.info(
        "Split %d documents into %d chunks (size=%d, overlap=%d)",
        len(documents),
        len(all_chunks),
        _chunk_size,
        _chunk_overlap,
    )
    return all_chunks
