"""Document indexer – load, split, and store documents in Qdrant.

Chunk metadata (vector_id, content, etc.) is persisted to the shared
PostgreSQL 'ai' schema via psycopg2 so the admin console can display and
manage chunks without going through the AI service.
"""

from __future__ import annotations

import logging
import time
from pathlib import Path

import psycopg2
from langchain_core.documents import Document

from app.config import Settings
from app.core.vector_store import VectorStoreManager
from app.indexing.loader import load_markdown_directory, load_single_markdown
from app.indexing.splitter import split_documents

logger = logging.getLogger(__name__)


def _get_pg_conn(settings: Settings):
    """Open a psycopg2 connection using the sync database URL."""
    return psycopg2.connect(
        settings.sync_database_url.replace("postgresql+psycopg2://", "postgresql://")
    )


def _save_chunks_to_db(
    settings: Settings,
    source: str,
    chunks: list[Document],
    vector_ids: list[str],
    doc_id: int | None = None,
) -> None:
    """Persist chunk details into ai.document_chunk keyed by source filename."""
    conn = _get_pg_conn(settings)
    try:
        cur = conn.cursor()
        if doc_id is None:
            cur.execute("SELECT id FROM ai.document WHERE filename = %s", (source,))
            row = cur.fetchone()
            if not row:
                logger.warning("No document row for source=%s, skipping chunk save", source)
                return
            doc_id = row[0]

        cur.execute("DELETE FROM ai.document_chunk WHERE document_id = %s", (doc_id,))

        for idx, (chunk, vid) in enumerate(zip(chunks, vector_ids)):
            cur.execute(
                "INSERT INTO ai.document_chunk "
                "(document_id, chunk_index, vector_id, content, header_path, chunk_type, token_count) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s)",
                (
                    doc_id, idx, vid,
                    chunk.page_content,
                    chunk.metadata.get("header_path", ""),
                    chunk.metadata.get("chunk_type", ""),
                    len(chunk.page_content),
                ),
            )
        conn.commit()
        logger.info("Saved %d chunks for %s (doc_id=%d)", len(chunks), source, doc_id)
    except Exception:
        logger.exception("Failed to save chunks for %s", source)
        conn.rollback()
    finally:
        conn.close()


def _clear_chunks_for_source(settings: Settings, source: str) -> None:
    conn = _get_pg_conn(settings)
    try:
        cur = conn.cursor()
        cur.execute("SELECT id FROM ai.document WHERE filename = %s", (source,))
        row = cur.fetchone()
        if row:
            cur.execute("DELETE FROM ai.document_chunk WHERE document_id = %s", (row[0],))
            conn.commit()
    finally:
        conn.close()


def delete_vectors_for_doc(doc_id: int, vector_store: VectorStoreManager) -> int:
    """Remove Qdrant vectors for *doc_id* using ids stored in ai.document_chunk."""
    from app.config import Settings
    settings = Settings()
    conn = _get_pg_conn(settings)
    vector_ids: list[str] = []
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT vector_id FROM ai.document_chunk WHERE document_id = %s AND vector_id != ''",
            (doc_id,),
        )
        vector_ids = [r[0] for r in cur.fetchall()]
    finally:
        conn.close()

    if vector_ids:
        return vector_store.delete_by_ids(vector_ids)
    return 0


def index_all_documents(
    settings: Settings,
    vector_store: VectorStoreManager,
    reset: bool = True,
) -> dict:
    """Full indexing pipeline: load all docs → split → embed → store."""
    t0 = time.time()

    docs_dir = settings.docs_base_path
    logger.info("Loading documents from %s", docs_dir)
    documents = load_markdown_directory(docs_dir)

    logger.info("Splitting %d documents …", len(documents))
    chunks = split_documents(documents, settings)

    if reset:
        logger.info("Resetting Qdrant collection before indexing")
        vector_store.reset_collection()
        conn = _get_pg_conn(settings)
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM ai.document_chunk")
            conn.commit()
        finally:
            conn.close()

    logger.info("Indexing %d chunks into Qdrant …", len(chunks))
    ids = vector_store.add_documents(chunks)

    by_source: dict[str, tuple[list[Document], list[str]]] = {}
    for chunk, vid in zip(chunks, ids):
        src = chunk.metadata.get("source", "")
        if src not in by_source:
            by_source[src] = ([], [])
        by_source[src][0].append(chunk)
        by_source[src][1].append(vid)

    for src, (src_chunks, src_ids) in by_source.items():
        _save_chunks_to_db(settings, src, src_chunks, src_ids)

    elapsed = time.time() - t0
    stats = {
        "documents_loaded": len(documents),
        "chunks_created": len(chunks),
        "chunks_indexed": len(ids),
        "elapsed_seconds": round(elapsed, 2),
    }
    logger.info("Indexing complete: %s", stats)
    return stats


def index_files(
    settings: Settings,
    vector_store: VectorStoreManager,
    filenames: list[str],
    doc_id: int | None = None,
) -> dict:
    """Index (or re-index) specific files by their relative paths under docs_base_path."""
    t0 = time.time()
    docs_dir = Path(settings.docs_base_path).resolve()

    total_loaded = 0
    total_chunks = 0
    total_indexed = 0

    for rel_path in filenames:
        full_path = docs_dir / rel_path
        if not full_path.exists():
            logger.warning("File not found, skipping: %s", full_path)
            continue

        deleted = vector_store.delete_by_source(rel_path)
        _clear_chunks_for_source(settings, rel_path)
        logger.info("Removed %d old chunks for %s", deleted, rel_path)

        doc = load_single_markdown(full_path, docs_dir)
        if doc is None:
            continue
        total_loaded += 1

        chunks = split_documents([doc], settings)
        total_chunks += len(chunks)

        if chunks:
            ids = vector_store.add_documents(chunks)
            total_indexed += len(ids)
            _save_chunks_to_db(settings, rel_path, chunks, ids, doc_id=doc_id)

    elapsed = time.time() - t0
    stats = {
        "documents_loaded": total_loaded,
        "chunks_created": total_chunks,
        "chunks_indexed": total_indexed,
        "elapsed_seconds": round(elapsed, 2),
    }
    logger.info("File-level indexing complete: %s", stats)
    return stats
