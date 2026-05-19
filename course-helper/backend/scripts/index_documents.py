#!/usr/bin/env python3
"""CLI script to index education documents into Qdrant."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import Settings
from app.core.embeddings import EmbeddingModel
from app.core.vector_store import VectorStoreManager
from app.indexing.indexer import index_all_documents


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Index education documents into Qdrant")
    parser.add_argument("--docs-dir", default=None, help="Override docs directory")
    parser.add_argument("--no-reset", action="store_true", help="Don't clear existing data")
    args = parser.parse_args()

    settings = Settings()
    if args.docs_dir:
        settings = settings.model_copy(update={"docs_base_path": args.docs_dir})

    embedding_model = EmbeddingModel(settings)
    vector_store = VectorStoreManager(settings, embedding_model)

    stats = index_all_documents(
        settings=settings,
        vector_store=vector_store,
        reset=not args.no_reset,
    )

    print("\n✅ Indexing complete!")
    print(f"   Documents loaded:  {stats['documents_loaded']}")
    print(f"   Chunks created:    {stats['chunks_created']}")
    print(f"   Chunks indexed:    {stats['chunks_indexed']}")
    print(f"   Time elapsed:      {stats['elapsed_seconds']}s")


if __name__ == "__main__":
    main()
