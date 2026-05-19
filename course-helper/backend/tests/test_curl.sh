#!/bin/bash
# Quick multi-agent validation via the running backend API
# Usage: bash tests/test_curl.sh

API="http://localhost:8000/api/chat"
PASS=0
FAIL=0

check() {
  local name="$1"
  local question="$2"
  shift 2
  local keywords=("$@")

  echo ""
  echo "━━━ $name ━━━"
  echo "Q: $question"

  RESP=$(curl -s -X POST "$API" -H 'Content-Type: application/json' \
    -d "{\"message\":\"$question\",\"session_id\":\"\"}")

  ANSWER=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('answer','ERROR'))")
  INTENT=$(echo "$RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('intent','?'))")

  echo "Agent: $INTENT"
  echo "A: ${ANSWER:0:180}..."

  local found=0
  local missing=()
  for kw in "${keywords[@]}"; do
    if echo "$ANSWER" | grep -q "$kw"; then
      found=$((found + 1))
    else
      missing+=("$kw")
    fi
  done

  if [ $found -gt 0 ]; then
    echo "✅ PASS (found $found/${#keywords[@]} keywords)"
    PASS=$((PASS + 1))
  else
    echo "❌ FAIL (missing: ${missing[*]})"
    FAIL=$((FAIL + 1))
  fi
}

echo "============================================"
echo "Multi-Agent RAG 快速验证 (via API)"
echo "============================================"

check "课程对比" \
  "帮我对比一下9年级数学和数学竞赛班" \
  "9年级" "竞赛"

check "个性化推荐" \
  "我孩子10年级，数学成绩中上，想参加竞赛，推荐什么课？" \
  "竞赛" "10"

check "费用查询" \
  "精品小班一小时多少钱？有什么优惠？" \
  "加币" "优惠"

check "报名流程" \
  "我想给孩子报名，需要怎么操作？" \
  "报名" "试听"

check "校区查询" \
  "你们Markham校区地址在哪？" \
  "Markham" "地址"

check "组合问题" \
  "我孩子9年级想补数学，推荐什么课？大概多少钱？" \
  "9年级" "数学"

echo ""
echo "============================================"
echo "结果: ✅ $PASS 通过 / ❌ $FAIL 失败 (共 $((PASS + FAIL)))"
echo "============================================"
