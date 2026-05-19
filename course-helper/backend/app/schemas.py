"""API request / response models."""

from __future__ import annotations

import datetime

from pydantic import BaseModel, Field


# ---------- Chat ----------

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User message")
    session_id: str = Field(default="", description="Session ID; leave empty to skip history")
    auth_token: str = Field(default="", description="Optional user JWT access token")


class SourceInfo(BaseModel):
    source: str
    category: str
    header_path: str


class ChatResponse(BaseModel):
    answer: str
    intent: str
    sources: list[SourceInfo]
    session_id: str
    run_id: str | None = None
    suggestions: list[str] = []


class FeedbackRequest(BaseModel):
    run_id: str = Field(..., description="LangSmith run ID")
    score: int = Field(..., ge=0, le=1, description="0=negative, 1=positive")
    comment: str = Field(default="", description="Optional user comment")


# ---------- Trace ----------

class TraceStepInfo(BaseModel):
    step_order: int
    node_type: str
    node_name: str
    status: str
    input_text: str = ""
    output_text: str = ""
    duration_ms: int = 0


class MessageTraceResponse(BaseModel):
    id: int
    message_id: int
    run_id: str
    agent: str
    total_duration_ms: int
    steps: list[TraceStepInfo]


# ---------- Index ----------

class IndexRequest(BaseModel):
    reset: bool = Field(default=True, description="Whether to clear the old index first")


class FileIndexRequest(BaseModel):
    doc_ids: list[int] = Field(..., min_length=1, description="Document IDs to re-index")


# ---------- Filesystem Operations ----------

class MkdirRequest(BaseModel):
    path: str = Field(..., min_length=1, description="Path relative to the documents root")


class RenameRequest(BaseModel):
    old_path: str = Field(..., min_length=1)
    new_name: str = Field(..., min_length=1)


class RmdirRequest(BaseModel):
    path: str = Field(..., min_length=1)


class FileRenameRequest(BaseModel):
    new_name: str = Field(..., min_length=1)


class IndexResponse(BaseModel):
    documents_loaded: int
    chunks_created: int
    chunks_indexed: int
    elapsed_seconds: float


class HealthResponse(BaseModel):
    status: str
    collection_count: int


# ---------- Admin Auth ----------

class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str


class AdminMeResponse(BaseModel):
    username: str
    created_at: datetime.datetime | None = None


# ---------- Admin Stats ----------

class StatsResponse(BaseModel):
    total_conversations: int
    total_messages: int
    today_conversations: int
    today_messages: int
    document_count: int
    collection_count: int


# ---------- Admin Documents ----------

class DocumentInfo(BaseModel):
    id: int
    filename: str
    original_name: str
    category: str
    file_size: int
    status: str
    uploaded_at: datetime.datetime | None = None


class DocumentListResponse(BaseModel):
    documents: list[DocumentInfo]
    total: int


class DocumentUploadResponse(BaseModel):
    uploaded: list[DocumentInfo]
    count: int


# ---------- Admin Conversations ----------

class MessageInfo(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime.datetime | None = None


class ConversationInfo(BaseModel):
    id: int
    session_id: str
    created_at: datetime.datetime | None = None
    last_active: datetime.datetime | None = None
    message_count: int
    preview: str = ""


class ConversationListResponse(BaseModel):
    conversations: list[ConversationInfo]
    total: int
    page: int
    page_size: int


class ConversationDetailResponse(BaseModel):
    id: int
    session_id: str
    created_at: datetime.datetime | None = None
    messages: list[MessageInfo]


# ---------- Widget ----------

class WidgetConfigResponse(BaseModel):
    title: str
    subtitle: str
    welcome_message: str
    quick_questions: list[dict]
