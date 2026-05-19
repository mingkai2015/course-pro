"""FastAPI application entry point."""

from __future__ import annotations

import logging
import os
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings
from app.rag.chain import EducationRAGChain
from app.session import SessionStore

os.environ.setdefault("TZ", "America/Toronto")
if hasattr(time, "tzset"):
    time.tzset()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")


def _setup_langsmith(s: Settings):
    if s.langchain_tracing_v2.lower() == "true" and s.langchain_api_key:
        os.environ["LANGCHAIN_TRACING_V2"] = "true"
        os.environ["LANGCHAIN_ENDPOINT"] = s.langchain_endpoint
        os.environ["LANGCHAIN_API_KEY"] = s.langchain_api_key
        os.environ["LANGCHAIN_PROJECT"] = s.langchain_project
        logging.getLogger(__name__).info("LangSmith tracing enabled → project=%s", s.langchain_project)


settings = Settings()
_setup_langsmith(settings)
_chain: EducationRAGChain | None = None
_session_store = SessionStore()


def get_chain() -> EducationRAGChain:
    global _chain
    if _chain is None:
        _chain = EducationRAGChain(settings)
    return _chain


def get_session_store() -> SessionStore:
    return _session_store


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Schema is managed by course-shop Flyway migrations; no init needed here.
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Excel Future Education Assistant API",
        description="Excel Future Education AI Customer Service",
        version="1.0.0",
        lifespan=lifespan,
    )

    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    cors_kw: dict = dict(
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    if settings.cors_allow_private_lan:
        cors_kw["allow_origin_regex"] = (
            r"https?://(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$"
        )
    app.add_middleware(CORSMiddleware, **cors_kw)

    from app.security.rate_limiter import setup_rate_limiter
    setup_rate_limiter(app)

    from app.api.routes import router as chat_router
    from app.api.widget import router as widget_router
    from app.api.feedback import router as feedback_router

    app.include_router(chat_router)
    app.include_router(widget_router)
    app.include_router(feedback_router)

    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=True,
    )
