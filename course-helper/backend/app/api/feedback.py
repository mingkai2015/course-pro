"""User feedback API – writes to LangSmith."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException
from app.schemas import FeedbackRequest

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")


@router.post("/feedback")
async def submit_feedback(req: FeedbackRequest):
    """Submit user feedback (thumbs up/down) for a chat response."""
    try:
        from langsmith import Client
        client = Client()
        client.create_feedback(
            run_id=req.run_id,
            key="user-rating",
            score=req.score,
            comment=req.comment if req.comment else None,
        )
        logger.info("Feedback recorded: run_id=%s score=%d", req.run_id, req.score)
        return {"status": "ok", "run_id": req.run_id}
    except ImportError:
        raise HTTPException(status_code=501, detail="LangSmith not configured")
    except Exception as e:
        logger.error("Failed to submit feedback: %s", e)
        raise HTTPException(status_code=500, detail=str(e))
