"""Application settings."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Model Provider ---
    model_provider: str = "openai"

    # OpenAI / OpenAI-compatible
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"

    # Anthropic
    anthropic_api_key: str = ""
    anthropic_base_url: str = "https://api.anthropic.com"
    anthropic_model: str = "claude-sonnet-4-5-20250929"

    # Ollama
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:latest"
    ollama_embedding_model: str = "nomic-embed-text"

    # Model names (used by openai provider)
    embedding_model: str = "text-embedding-3-small"
    llm_model: str = "gpt-4o-mini"
    llm_temperature: float = 0.3

    # Embedding provider: "openai" | "anthropic" | "local" | "ollama"
    embedding_provider: str = "local"
    local_embedding_model: str = "BAAI/bge-small-zh-v1.5"
    anthropic_embedding_model: str = "text-embedding-3-small"

    # --- Vector Store (Qdrant) — production-oriented; replaces ChromaDB ---
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: str = ""
    vector_collection_name: str = "education_kb"

    # --- Document Storage ---
    docs_base_path: str = "/app/docs"

    # --- Retrieval ---
    top_k: int = 6
    similarity_threshold: float = 0.65
    multi_query_count: int = 3
    rrf_k: int = 60
    chunk_size: int = 800
    chunk_overlap: int = 150

    # --- Database (shared PostgreSQL with course-shop) ---
    database_url: str = "postgresql+asyncpg://coursepro:coursepro@localhost:5432/coursepro"

    @property
    def sync_database_url(self) -> str:
        """Synchronous variant for use in non-async contexts (indexer, etc.)."""
        return self.database_url.replace("+asyncpg", "+psycopg2")

    # --- Course Shop Integration ---
    course_shop_base_url: str = "http://localhost:8081"
    course_shop_timeout: float = 5.0
    shop_jwks_url: str = "http://localhost:8081/api/auth/jwks"
    personal_tools_enabled: bool = True

    # --- API ---
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5174,http://127.0.0.1:5174,"
        "http://localhost:3001,http://127.0.0.1:3001,"
        "http://localhost:8080,http://127.0.0.1:8080,"
        "http://localhost:3000"
    )
    cors_allow_private_lan: bool = True
    allowed_embed_origins: str = "*"

    # --- Logging ---
    log_level: str = "INFO"

    # --- LangSmith ---
    langchain_tracing_v2: str = "false"
    langchain_endpoint: str = "https://api.smith.langchain.com"
    langchain_api_key: str = ""
    langchain_project: str = "enterprise-rag"

    # --- Agent Mode ---
    agent_mode: bool = True
    agent_recursion_limit: int = 10
    supervisor_model: str = ""
    simple_query_fast_path: bool = True
    embedding_cache_size: int = 128
    semantic_cache_enabled: bool = False
    semantic_cache_size: int = 200
    semantic_cache_ttl: int = 3600
    semantic_cache_threshold: float = 0.92

    # --- Security ---
    rate_limit_chat: str = "10/minute"
    rate_limit_chat_stream: str = "15/minute"
    rate_limit_global: str = "60/minute"
    max_message_length: int = 2000
    max_session_messages: int = 50
    security_guard_enabled: bool = True
    security_log_blocked: bool = True
