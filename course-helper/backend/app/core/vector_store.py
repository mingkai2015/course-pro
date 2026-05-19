"""Qdrant vector store — production-oriented alternative to embedded Chroma."""

from __future__ import annotations

import logging
import uuid
from typing import Any, Optional

from langchain_core.documents import Document
from langchain_qdrant import QdrantVectorStore
from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels
from qdrant_client.models import Distance, VectorParams

from app.config import Settings
from app.core.embeddings import EmbeddingModel

logger = logging.getLogger(__name__)


def _metadata_filter_dict(filter_dict: Optional[dict]) -> Optional[qmodels.Filter]:
    if not filter_dict:
        return None
    must: list[qmodels.Condition] = []
    for key, value in filter_dict.items():
        qkey = key if (key.startswith("metadata.") or "." in key) else f"metadata.{key}"
        must.append(
            qmodels.FieldCondition(key=qkey, match=qmodels.MatchValue(value=value))
        )
    return qmodels.Filter(must=must) if must else None


def _payload_source(payload: dict[str, Any]) -> str:
    meta = payload.get("metadata") or {}
    if isinstance(meta, dict):
        return str(meta.get("source", "") or "")
    return ""


class VectorStoreManager:
    """LangChain Qdrant wrapper with APIs matching the former Chroma manager."""

    def __init__(self, settings: Settings, embedding_model: EmbeddingModel):
        self.settings = settings
        self.embedding_model = embedding_model
        self._store: Optional[QdrantVectorStore] = None

    def _make_client(self) -> QdrantClient:
        kwargs: dict[str, Any] = {
            "url": self.settings.qdrant_url,
            "check_compatibility": False,
        }
        if self.settings.qdrant_api_key:
            kwargs["api_key"] = self.settings.qdrant_api_key
        return QdrantClient(**kwargs)

    def _ensure_collection(self, client: QdrantClient) -> None:
        """Create empty collection if missing (LangChain validates it exists)."""
        name = self.settings.vector_collection_name
        if client.collection_exists(collection_name=name):
            return
        dim = len(self.embedding_model.embeddings.embed_query(" "))
        client.create_collection(
            collection_name=name,
            vectors_config=VectorParams(size=dim, distance=Distance.COSINE),
        )
        logger.info("Created Qdrant collection %s (vector_size=%d)", name, dim)

    def _client(self) -> QdrantClient:
        return self._get_store().client

    def _get_store(self) -> QdrantVectorStore:
        if self._store is not None:
            return self._store

        client = self._make_client()
        self._ensure_collection(client)
        self._store = QdrantVectorStore(
            client=client,
            collection_name=self.settings.vector_collection_name,
            embedding=self.embedding_model.embeddings,
        )
        logger.info(
            "Qdrant vector store url=%s collection=%s",
            self.settings.qdrant_url,
            self.settings.vector_collection_name,
        )
        return self._store

    def reset_collection(self) -> None:
        """Drop vectors collection; recreated on next add_documents."""
        self._store = None
        name = self.settings.vector_collection_name
        client = self._make_client()
        if client.collection_exists(collection_name=name):
            client.delete_collection(collection_name=name)
            logger.info("Qdrant collection deleted: %s", name)
        self._ensure_collection(client)

    def add_documents(self, documents: list[Document]) -> list[str]:
        if not documents:
            return []
        store = self._get_store()
        ids = [str(uuid.uuid4()) for _ in documents]
        out = store.add_documents(documents, ids=ids)
        if isinstance(out, list) and out and isinstance(out[0], str):
            logger.info("Added %d documents", len(out))
            return out
        logger.info("Added %d documents", len(ids))
        return ids

    def similarity_search(
        self, query: str, k: Optional[int] = None, filter: Optional[dict] = None
    ) -> list[Document]:
        store = self._get_store()
        qf = _metadata_filter_dict(filter)
        return store.similarity_search(
            query=query,
            k=k or self.settings.top_k,
            filter=qf,
        )

    def similarity_search_with_score(
        self, query: str, k: Optional[int] = None, filter: Optional[dict] = None
    ) -> list[tuple[Document, float]]:
        store = self._get_store()
        qf = _metadata_filter_dict(filter)
        return store.similarity_search_with_score(
            query=query,
            k=k or self.settings.top_k,
            filter=qf,
        )

    def delete_by_ids(self, vector_ids: list[str]) -> int:
        if not vector_ids:
            return 0
        store = self._get_store()
        store.delete(ids=vector_ids)
        logger.info("Deleted %d vectors by ID", len(vector_ids))
        return len(vector_ids)

    def delete_by_source(self, source: str) -> int:
        """Delete all chunks whose metadata *source* equals *source*."""
        return self._delete_by_metadata_field_equal("source", source)

    def _delete_by_metadata_field_equal(self, meta_key: str, value: str) -> int:
        client = self._client()
        name = self.settings.vector_collection_name
        key = f"metadata.{meta_key}"
        found = self._scroll_ids_matching_filter(
            qmodels.Filter(
                must=[qmodels.FieldCondition(key=key, match=qmodels.MatchValue(value=value))]
            )
        )
        if not found:
            return 0
        client.delete(
            collection_name=name,
            points_selector=qmodels.PointIdsList(points=found),
        )
        logger.info("Deleted %d chunks for %s=%s", len(found), meta_key, value)
        return len(found)

    def _scroll_ids_matching_filter(self, flt: qmodels.Filter) -> list[Any]:
        client = self._client()
        name = self.settings.vector_collection_name
        ids: list[Any] = []
        offset = None
        while True:
            records, next_offset = client.scroll(
                collection_name=name,
                scroll_filter=flt,
                limit=256,
                offset=offset,
                with_payload=False,
                with_vectors=False,
            )
            for r in records:
                ids.append(r.id)
            if not next_offset:
                break
            offset = next_offset
        return ids

    def delete_by_source_prefix(self, prefix: str) -> int:
        """Delete chunks whose metadata source starts with *prefix* (scan + delete)."""
        client = self._client()
        name = self.settings.vector_collection_name
        ids_del: list[Any] = []
        offset = None
        while True:
            records, next_offset = client.scroll(
                collection_name=name,
                limit=512,
                offset=offset,
                with_payload=True,
                with_vectors=False,
            )
            if not records:
                break
            for r in records:
                src = _payload_source(r.payload or {})
                if src.startswith(prefix):
                    ids_del.append(r.id)
            if not next_offset:
                break
            offset = next_offset

        if ids_del:
            client.delete(
                collection_name=name,
                points_selector=qmodels.PointIdsList(points=ids_del),
            )
        logger.info("Deleted %d chunks for source prefix=%s", len(ids_del), prefix)
        return len(ids_del)

    def update_source(self, old_source: str, new_source: str) -> int:
        client = self._client()
        name = self.settings.vector_collection_name
        count = 0
        offset = None
        while True:
            records, next_offset = client.scroll(
                collection_name=name,
                scroll_filter=qmodels.Filter(
                    must=[
                        qmodels.FieldCondition(
                            key="metadata.source",
                            match=qmodels.MatchValue(value=old_source),
                        )
                    ]
                ),
                limit=256,
                offset=offset,
                with_payload=True,
                with_vectors=False,
            )
            if not records:
                break
            for r in records:
                pl = dict(r.payload or {})
                meta = dict(pl.get("metadata") or {})
                meta["source"] = new_source
                pl["metadata"] = meta
                client.set_payload(collection_name=name, payload=pl, points=[r.id])
                count += 1
            if not next_offset:
                break
            offset = next_offset

        logger.info("Updated source %s → %s for %d chunks", old_source, new_source, count)
        return count

    def update_source_prefix(self, old_prefix: str, new_prefix: str) -> int:
        client = self._client()
        name = self.settings.vector_collection_name
        count = 0
        offset = None
        while True:
            records, next_offset = client.scroll(
                collection_name=name,
                limit=512,
                offset=offset,
                with_payload=True,
                with_vectors=False,
            )
            if not records:
                break
            for r in records:
                pl = dict(r.payload or {})
                meta = dict(pl.get("metadata") or {})
                src = str(meta.get("source", "") or "")
                if src.startswith(old_prefix):
                    meta["source"] = new_prefix + src[len(old_prefix) :]
                    pl["metadata"] = meta
                    client.set_payload(collection_name=name, payload=pl, points=[r.id])
                    count += 1
            if not next_offset:
                break
            offset = next_offset

        logger.info(
            "Updated source prefix %s → %s for %d chunks", old_prefix, new_prefix, count
        )
        return count

    @property
    def collection_count(self) -> int:
        client = self._client()
        name = self.settings.vector_collection_name
        if not client.collection_exists(name):
            return 0
        return int(client.count(collection_name=name, exact=True).count)
