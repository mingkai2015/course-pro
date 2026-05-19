"""Widget configuration endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Request, Response

from app.schemas import WidgetConfigResponse

router = APIRouter(prefix="/api/widget", tags=["widget"])

QUICK_QUESTIONS = [
    {"emoji": "\U0001f4da", "text": "What courses do you offer?"},
    {"emoji": "\U0001f3eb", "text": "Where are your campuses?"},
    {"emoji": "\u270f\ufe0f", "text": "How do I sign up for a trial class?"},
    {"emoji": "\U0001f4b0", "text": "How much do classes cost?"},
    {"emoji": "\U0001f393", "text": "How many credits do I need for an OSSD diploma?"},
    {"emoji": "\U0001f3c6", "text": "What competition prep do you have?"},
]


@router.get("/config", response_model=WidgetConfigResponse)
async def widget_config(request: Request, response: Response):
    from app.main import settings
    allowed = settings.allowed_embed_origins
    if allowed == "*":
        response.headers["Access-Control-Allow-Origin"] = "*"
    else:
        origin = request.headers.get("origin", "")
        allowed_list = [o.strip() for o in allowed.split(",")]
        if origin in allowed_list:
            response.headers["Access-Control-Allow-Origin"] = origin

    response.headers["X-Frame-Options"] = "ALLOWALL"

    return WidgetConfigResponse(
        title="Excel Future Education",
        subtitle="Excel Future Education · AI assistant",
        welcome_message="Hi—I'm the Excel Future Education assistant 👋\nI can help with courses, campus info, enrollment, and more.",
        quick_questions=QUICK_QUESTIONS,
    )
