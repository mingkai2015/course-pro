"""LangGraph multi-agent orchestration graph."""

from __future__ import annotations

import logging
from typing import Annotated, Literal

from langchain_core.messages import SystemMessage
from langgraph.graph import END, START, MessagesState, StateGraph
from langgraph.graph.message import AnyMessage, add_messages  # noqa: F401 — py3.9 LangGraph schema eval
from langgraph.prebuilt import create_react_agent
from pydantic import BaseModel, Field

from app.config import Settings
from app.core.llm import LanguageModel
from app.core.vector_store import VectorStoreManager
from app.rag.prompts import (
    COURSE_ADVISOR_PROMPT,
    ENROLLMENT_AGENT_PROMPT,
    GENERAL_QA_PROMPT,
    SUPERVISOR_PROMPT,
)
from app.rag.retriever import Retriever
from app.rag.tools import create_tools
from app.rag.shop_tools import create_shop_tools

logger = logging.getLogger(__name__)


class MultiAgentState(MessagesState):
    """Extended state that tracks which agent was selected."""
    next: str = ""


class RouteDecision(BaseModel):
    """Supervisor routing decision."""
    next: Literal["course_advisor", "enrollment", "general_qa"] = Field(
        description="The specialist agent to route the query to",
    )


def _build_supervisor_llm(llm: LanguageModel, settings: Settings):
    """Build the supervisor LLM – optionally uses a faster/cheaper model."""
    if settings.supervisor_model:
        provider = settings.model_provider
        if provider == "openai":
            from langchain_openai import ChatOpenAI
            fast_llm = ChatOpenAI(
                model=settings.supervisor_model,
                temperature=0,
                openai_api_key=settings.openai_api_key,
                openai_api_base=settings.openai_base_url,
                max_retries=2,
            )
        elif provider == "anthropic":
            from langchain_anthropic import ChatAnthropic
            fast_llm = ChatAnthropic(
                model=settings.supervisor_model,
                anthropic_api_key=settings.anthropic_api_key,
                anthropic_api_url=settings.anthropic_base_url,
                temperature=0,
                max_tokens=256,
            )
        elif provider == "ollama":
            from langchain_ollama import ChatOllama
            fast_llm = ChatOllama(
                model=settings.supervisor_model,
                base_url=settings.ollama_base_url,
                temperature=0,
            )
        else:
            fast_llm = llm.llm
        logger.info("Supervisor using fast model: %s", settings.supervisor_model)
        return fast_llm.with_structured_output(RouteDecision)

    return llm.llm.with_structured_output(RouteDecision)


def build_graph(
    llm: LanguageModel,
    vector_store: VectorStoreManager,
    settings: Settings,
    retriever: Retriever,
):
    """Build and compile the multi-agent LangGraph.

    Returns a compiled StateGraph ready for .invoke() / .astream_events().
    """
    from app.core.shop_client import get_shop_client_sync

    def _shop_client_getter():
        return get_shop_client_sync(settings)

    def _settings_getter():
        return settings

    def _feature_flags_getter():
        try:
            return _shop_client_getter().get_feature_flags_sync()
        except Exception:
            logger.warning("Shop feature flags unavailable; using helper personal_tools_enabled")
            return {"personal_tools_enabled": settings.personal_tools_enabled}

    model = llm.llm
    tools_map = create_tools(vector_store, settings, retriever)
    shop_tools_map = create_shop_tools(
        get_shop_client_sync=_shop_client_getter,
        get_settings=_settings_getter,
        get_feature_flags=_feature_flags_getter,
    )

    # ── Supervisor (optionally lighter model) ───────────────────
    supervisor_llm = _build_supervisor_llm(llm, settings)

    def supervisor_node(state: MultiAgentState):
        msgs = [SystemMessage(content=SUPERVISOR_PROMPT)] + list(state["messages"])
        try:
            decision = supervisor_llm.invoke(msgs)
            next_agent = decision.next
        except Exception:
            logger.warning("Supervisor routing failed, falling back to general_qa")
            next_agent = "general_qa"
        logger.info("Supervisor routed to: %s", next_agent)
        return {"next": next_agent}

    # ── Specialist agents ───────────────────────────────────────
    # Add shop tools to general_qa and enrollment agents
    general_tools = tools_map["general"] + shop_tools_map["public"] + shop_tools_map["personal"]
    enrollment_tools = tools_map["enrollment"] + shop_tools_map["personal"]

    course_agent = create_react_agent(
        model,
        tools_map["course"],
        prompt=SystemMessage(content=COURSE_ADVISOR_PROMPT),
        name="course_advisor",
    )

    enrollment_agent = create_react_agent(
        model,
        enrollment_tools,
        prompt=SystemMessage(content=ENROLLMENT_AGENT_PROMPT),
        name="enrollment",
    )

    general_agent = create_react_agent(
        model,
        general_tools,
        prompt=SystemMessage(content=GENERAL_QA_PROMPT),
        name="general_qa",
    )

    # ── Graph wiring ────────────────────────────────────────────
    builder = StateGraph(MultiAgentState)

    builder.add_node("supervisor", supervisor_node)
    builder.add_node("course_advisor", course_agent)
    builder.add_node("enrollment", enrollment_agent)
    builder.add_node("general_qa", general_agent)

    builder.add_edge(START, "supervisor")
    builder.add_conditional_edges(
        "supervisor",
        lambda state: state["next"],
        {
            "course_advisor": "course_advisor",
            "enrollment": "enrollment",
            "general_qa": "general_qa",
        },
    )
    builder.add_edge("course_advisor", END)
    builder.add_edge("enrollment", END)
    builder.add_edge("general_qa", END)

    graph = builder.compile()
    logger.info(
        "Multi-agent graph compiled (recursion_limit=%d, supervisor_model=%s)",
        settings.agent_recursion_limit,
        settings.supervisor_model or "default",
    )
    return graph
