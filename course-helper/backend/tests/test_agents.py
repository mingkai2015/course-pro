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
        "name": "课程对比",
        "question": "帮我对比一下9年级数学和数学竞赛班",
        "expect_agent": "course_advisor",
        "expect_keywords": ["9年级", "竞赛"],
    },
    {
        "name": "个性化推荐",
        "question": "我孩子10年级，数学成绩中上，想参加竞赛，推荐什么课？",
        "expect_agent": "course_advisor",
        "expect_keywords": ["竞赛", "10"],
    },
    {
        "name": "费用查询",
        "question": "精品小班一小时多少钱？有什么优惠？",
        "expect_agent": "enrollment",
        "expect_keywords": ["加币", "优惠"],
    },
    {
        "name": "报名流程",
        "question": "我想给孩子报名，需要怎么操作？",
        "expect_agent": "enrollment",
        "expect_keywords": ["报名", "试听"],
    },
    {
        "name": "校区查询",
        "question": "你们Markham校区地址在哪？",
        "expect_agent": "general_qa",
        "expect_keywords": ["Markham"],
    },
    {
        "name": "教育知识",
        "question": "安省高中毕业需要多少个学分？",
        "expect_agent": "general_qa",
        "expect_keywords": ["学分"],
    },
    {
        "name": "组合问题 - 推荐+费用",
        "question": "我孩子9年级想补数学，推荐什么课？大概多少钱？",
        "expect_agent": "course_advisor",
        "expect_keywords": ["9年级", "数学"],
    },
    {
        "name": "ESL推荐",
        "question": "我孩子刚来加拿大，英语不太好，推荐什么课程？",
        "expect_agent": "course_advisor",
        "expect_keywords": ["ESL", "英语"],
    },
]


# ── Personal shop pattern (no LLM) ────────────────────────────────

def test_personal_shop_pattern_detection() -> bool:
    """本人报名/订单类问法必须走多 Agent + Shop 工具，禁止命中 RAG 快路径。"""
    assert needs_shop_personal_tools("我报了哪些课程")
    assert needs_shop_personal_tools("我报了什么课")
    assert needs_shop_personal_tools("我有哪些课在读")
    assert not needs_shop_personal_tools("我想给孩子报名数学课")
    assert not needs_shop_personal_tools("报名流程是什么")
    print("  ✅ needs_shop_personal_tools 回归检测通过")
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
    print("测试: Supervisor 路由准确性")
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
        status = "✅" if passed else "❌"
        print(f"  {status} [{tc['name']}] {tc['question'][:30]}… → {actual} (期望 {expected})")
        results.append(passed)

    ok = sum(results)
    total = len(results)
    print(f"\n  路由准确率: {ok}/{total}")
    return ok, total


# ── Full end-to-end test ─────────────────────────────────────────

def test_full_query(chain: EducationRAGChain):
    """Test full agent query pipeline with tool calls."""
    print("\n" + "=" * 60)
    print("测试: 完整多 Agent 问答")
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
            print(f"  ❌ ERROR ({elapsed:.1f}s): {e}")
            results.append({"name": tc["name"], "passed": False, "elapsed": elapsed})
            continue

        answer = result["answer"]
        agent = result.get("intent", "?")

        found = [kw for kw in tc["expect_keywords"] if kw in answer]
        missing = [kw for kw in tc["expect_keywords"] if kw not in answer]
        passed = len(found) > 0

        print(f"  Agent: {agent}  |  耗时: {elapsed:.1f}s")
        print(f"  回答: {answer[:150]}{'…' if len(answer) > 150 else ''}")
        if found:
            print(f"  ✓ 关键词命中: {found}")
        if missing:
            print(f"  ✗ 关键词缺失: {missing}")
        print(f"  {'✅ PASS' if passed else '❌ FAIL'}")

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
    print("测试: 多轮对话上下文保持")
    print("=" * 60)

    turns = [
        ("我孩子10年级，想学数学", ["10年级", "数学"]),
        ("有竞赛班吗", ["竞赛"]),
        ("费用大概多少", ["加币"]),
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

        print(f"  Agent: {result.get('intent', '?')}  |  耗时: {elapsed:.1f}s")
        print(f"  A: {answer[:120]}…")
        print(f"  {'✅ PASS' if passed else '❌ FAIL'} (keywords: {found})")
        results.append(passed)

    return results


# ── Main ─────────────────────────────────────────────────────────

def main():
    quick_mode = "--quick" in sys.argv

    print("=" * 60)
    print("Multi-Agent RAG 测试套件")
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
        print(f"  ❌ needs_shop_personal_tools: {e}")
        all_pass = False

    # Test 1: Supervisor routing
    ok, total = test_supervisor_routing(chain)
    if ok < total * 0.7:
        all_pass = False

    if quick_mode:
        print("\n[--quick] 跳过完整问答测试")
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
    print("总结: " + ("✅ 所有测试通过" if all_pass else "⚠️ 部分测试未通过"))
    print("=" * 60)

    return 0 if all_pass else 1


if __name__ == "__main__":
    sys.exit(main())
