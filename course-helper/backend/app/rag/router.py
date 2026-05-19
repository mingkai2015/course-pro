"""Intent router – classifies user questions and selects retrieval strategy."""

from __future__ import annotations

import logging
from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate

from app.core.llm import LanguageModel
from app.rag.prompts import INTENT_CLASSIFICATION_PROMPT

logger = logging.getLogger(__name__)


class Intent(str, Enum):
    COURSE = "course"
    CAMPUS = "campus"
    ENROLLMENT = "enrollment"
    PRICE = "price"
    EDUCATION = "education"
    CASE = "case"
    GENERAL = "general"


class IntentResult(BaseModel):
    intent: Literal[
        "course", "campus", "enrollment", "price", "education", "case", "general"
    ] = Field(description="The classified intent category")


INTENT_TO_DOC_TYPES: dict[Intent, list[str]] = {
    Intent.COURSE: ["course", "teacher"],
    Intent.CAMPUS: ["campus"],
    Intent.ENROLLMENT: ["enrollment", "management"],
    Intent.PRICE: ["price"],
    Intent.EDUCATION: ["education"],
    Intent.CASE: ["case"],
    Intent.GENERAL: [],
}

INTENT_STRATEGY: dict[Intent, str] = {
    Intent.COURSE: "multi_query",
    Intent.CAMPUS: "metadata_filter",
    Intent.ENROLLMENT: "basic",
    Intent.PRICE: "basic",
    Intent.EDUCATION: "multi_query",
    Intent.CASE: "basic",
    Intent.GENERAL: "none",
}


class IntentRouter:
    def __init__(self, llm: LanguageModel):
        self.llm = llm
        self._structured_llm = llm.with_structured_output(IntentResult)
        self._prompt = ChatPromptTemplate.from_messages([
            ("system", INTENT_CLASSIFICATION_PROMPT),
            ("human", "{question}"),
        ])
        self._chain = self._prompt | self._structured_llm

    def classify(self, question: str) -> Intent:
        try:
            result = self._chain.invoke({"question": question})
            intent = Intent(result.intent)
            logger.info("Intent: %s for question: %s", intent.value, question[:60])
            return intent
        except Exception:
            logger.warning("Intent classification failed, fallback to GENERAL")
            return Intent.GENERAL

    def get_doc_type_filter(self, intent: Intent) -> dict | None:
        doc_types = INTENT_TO_DOC_TYPES.get(intent, [])
        if not doc_types:
            return None
        if len(doc_types) == 1:
            return {"doc_type": doc_types[0]}
        return {"doc_type": {"$in": doc_types}}

    def get_strategy(self, intent: Intent) -> str:
        return INTENT_STRATEGY.get(intent, "basic")
