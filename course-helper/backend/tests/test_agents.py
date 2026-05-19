"""Multi-Agent RAG integration tests.

Run from the backend/ directory:
    python -m tests.test_agents          # run all
    python -m tests.test_agents --quick  # supervisor-only (fast)
"""

from __future__ import annotations

import sys
import time

sys.path.insert(0, ".")

from app.config import Settings
from app.rag.chain import EducationRAGChain, needs_shop_personal_tools

# ── Test cases ───────────────────────────────────────────────────

TEST_CASES = [
    {
        "name": "Course comparison",
        "question": "Compare Grade 9 math with the math contest prep class",
        "expect_agent": "course_advisor",
        "expect_keywords": ["Grade 9", "contest"],
    },
    {
        "name": "Personalized recommendation",
        "question": "My child is in Grade 10, solid at math, wants contest prep — what do you recommend?",
        "expect_agent": "course_advisor",
        "expect_keywords": ["contest", "10"],
    },
    {
        "name": "Fee inquiry",
        "question": "How much is a small-group session? Any promotions?",
        "expect_agent": "enrollment",
        "expect_keywords": ["CAD", "promo"],
    },
    {
        "name": "Enrollment steps",
        "question": "How do I enroll my child? Do you offer trial classes?",
        "expect_agent": "enrollment",
        "expect_keywords": ["enroll", "trial"],
    },
    {
        "name": "Campus lookup",
        "question": "What is the Markham campus address?",
        "expect_agent": "general_qa",
        "expect_keywords": ["Markham"],
    },
    {
        "name": "Education facts",
        "question": "How many credits are required for OSSD graduation?",
        "expect_agent": "general_qa",
        "expect_keywords": ["credit"],
    },
    {
        "name": "Combined: rec + price",
        "question": "Grade 9 math tutoring — which class and roughly how much?",
        "expect_agent": "course_advisor",
        "expect_keywords": ["Grade 9", "math"],
    },
    {
        "name": "ESL recommendation",
        "question": "New to Canada with weak English — which ESL program fits?",
        "expect_agent": "course_advisor",
        "expect_keywords": ["ESL", "English"],
    },
]


# ── Personal shop pattern (no LLM) ────────────────────────────────

def test_personal_shop_pattern_detection() -> bool:
    """Enrollment/order-style prompts must trigger multi-agent + Shop paths, not the RAG-only shortcut."""
    assert needs_shop_personal_tools("Which courses am I enrolled in?")
    assert needs_shop_personal_tools("What classes did I sign up for?")
    assert needs_shop_personal_tools("Show my class schedule")
    assert not needs_shop_personal_tools("How do I enroll in a math class?")
    assert not needs_shop_personal_tools("What is the enrollment process?")
    print("  OK needs_shop_personal_tools sanity checks passed")
    return True


# ── Supervisor routing test (fast, no tool calls) ────────────────

def test_supervisor_routing(chain: EducationRAGChain):
    """Test that the supervisor routes to the correct agent."""
    from langchain_core.messages import HumanMessage, SystemMessage
    from app.rag.graph import RouteDecision
    from app.rag.prompts import SUPERVISOR_PROMPT

    model = chain.llm.llm
    supervisor_llm = model.with_structured_output(RouteDecision)

    print("\n" + "=" * 60)
    print("Test: Supervisor routing accuracy")
    print("=" * 60)

    results = []
    for tc in TEST_CASES:
        msgs = [
            SystemMessage(content=SUPERVISOR_PROMPT),
            HumanMessage(content=tc["question"]),
        ]
        try:
            decision = supervisor_llm.invoke(msgs)
            actual = decision.next
        except Exception as e:
            actual = f"ERROR: {e}"

        expected = tc["expect_agent"]
        passed = actual == expected
        status = "PASS" if passed else "FAIL"
        print(f"  {status} [{tc['name']}] {tc['question'][:30]}… -> {actual} (expected {expected})")
        results.append(passed)

    ok = sum(results)
    total = len(results)
    print(f"\n  Routing accuracy: {ok}/{total}")
    return ok, total


# ── Full end-to-end test ─────────────────────────────────────────

def test_full_query(chain: EducationRAGChain):
    """Test full agent query pipeline with tool calls."""
    print("\n" + "=" * 60)
    print("Test: Full multi-agent Q&A")
    print("=" * 60)

    results = []
    for tc in TEST_CASES:
        print(f"\n--- {tc['name']} ---")
        print(f"Q: {tc['question']}")

        start = time.time()
        try:
            result = chain.query(tc["question"])
            elapsed = time.time() - start
        except Exception as e:
            elapsed = time.time() - start
            print(f"  ERROR ({elapsed:.1f}s): {e}")
            results.append({"name": tc["name"], "passed": False, "elapsed": elapsed})
            continue

        answer = result["answer"]
        agent = result.get("intent", "?")

        found = [kw for kw in tc["expect_keywords"] if kw in answer]
        missing = [kw for kw in tc["expect_keywords"] if kw not in answer]
        passed = len(found) > 0

        print(f"  Agent: {agent}  |  elapsed: {elapsed:.1f}s")
        print(f"  Answer: {answer[:150]}{'…' if len(answer) > 150 else ''}")
        if found:
            print(f"  + keyword hits: {found}")
        if missing:
            print(f"  - keyword misses: {missing}")
        print(f"  {'PASS' if passed else 'FAIL'}")

        results.append({
            "name": tc["name"],
            "passed": passed,
            "agent": agent,
            "elapsed": elapsed,
        })

    return results


# ── Multi-turn conversation test ─────────────────────────────────

def test_multi_turn(chain: EducationRAGChain):
    """Test multi-turn conversation with context retention."""
    print("\n" + "=" * 60)
    print("Test: Multi-turn context")
    print("=" * 60)

    turns = [
        ("My child is in Grade 10 and wants math help", ["Grade 10", "math"]),
        ("Do you have contest prep?", ["contest"]),
        ("Roughly how much does it cost?", ["CAD"]),
    ]

    history: list[dict] = []
    results = []

    for question, keywords in turns:
        print(f"\nQ: {question}")
        start = time.time()
        result = chain.query(question, chat_history=history)
        elapsed = time.time() - start

        answer = result["answer"]
        history.append({"role": "user", "content": question})
        history.append({"role": "assistant", "content": answer})

        found = [kw for kw in keywords if kw in answer]
        passed = len(found) > 0

        print(f"  Agent: {result.get('intent', '?')}  |  elapsed: {elapsed:.1f}s")
        print(f"  A: {answer[:120]}…")
        print(f"  {'PASS' if passed else 'FAIL'} (keywords: {found})")
        results.append(passed)

    return results


# ── Main ─────────────────────────────────────────────────────────

def main():
    quick_mode = "--quick" in sys.argv

    print("=" * 60)
    print("Multi-agent RAG test suite")
    print("=" * 60)

    settings = Settings()
    assert settings.agent_mode, "agent_mode must be True for multi-agent tests"

    chain = EducationRAGChain(settings)
    print(f"LLM: {chain.llm.model_name}")
    print(f"Vector store: {chain.vector_store.collection_count} chunks")

    all_pass = True

    try:
        test_personal_shop_pattern_detection()
    except AssertionError as e:
        print(f"  FAIL needs_shop_personal_tools: {e}")
        all_pass = False

    # Test 1: Supervisor routing
    ok, total = test_supervisor_routing(chain)
    if ok < total * 0.7:
        all_pass = False

    if quick_mode:
        print("\n[--quick] Skipping full QA / multi-turn tests")
    else:
        # Test 2: Full queries
        results = test_full_query(chain)
        full_pass = sum(1 for r in results if r["passed"])
        full_total = len(results)
        if full_pass < full_total * 0.6:
            all_pass = False

        # Test 3: Multi-turn
        multi_results = test_multi_turn(chain)
        if sum(multi_results) < len(multi_results) * 0.6:
            all_pass = False

    # Summary
    print("\n" + "=" * 60)
    print("Summary: " + ("all checks passed" if all_pass else "some checks failed"))
    print("=" * 60)

    return 0 if all_pass else 1


if __name__ == "__main__":
    sys.exit(main())
