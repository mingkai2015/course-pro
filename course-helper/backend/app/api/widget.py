"""Widget configuration endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Request, Response

from app.schemas import WidgetConfigResponse

router = APIRouter(prefix="/api/widget", tags=["widget"])

QUICK_QUESTIONS = [
    {"emoji": "\U0001f4da", "text": "有哪些课程？"},
    {"emoji": "\U0001f3eb", "text": "校区在哪里？"},
    {"emoji": "\u270f\ufe0f", "text": "怎么报名试听课？"},
    {"emoji": "\U0001f4b0", "text": "课程费用是多少？"},
    {"emoji": "\U0001f393", "text": "OSSD毕业需要多少学分？"},
    {"emoji": "\U0001f3c6", "text": "有什么竞赛课程？"},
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
        title="卓越未来教育",
        subtitle="Excel Future Education · AI 智能助手",
        welcome_message="你好！我是卓越未来智能客服 👋\n我可以帮您了解课程信息、校区详情、报名流程等。",
        quick_questions=QUICK_QUESTIONS,
    )
