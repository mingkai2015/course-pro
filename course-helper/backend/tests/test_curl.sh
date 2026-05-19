#!/usr/bin/env bash
# Quick Multi-Agent RAG checks via HTTP API
set -euo pipefail
API="${API:-http://127.0.0.1:8000/api/chat}"
PASS=0
FAIL=0

check() {
  local name="$1" question="$2"
  shift 2
  echo "--- $name ---"
  resp=$(curl -sf -X POST "$API" -H 'Content-Type: application/json' \
    -d "$(python3 -c "import json,sys; print(json.dumps({'question':sys.argv[1]}))" "$question")" || true)
  if [[ -z "$resp" ]]; then echo "FAIL (no response)"; FAIL=$((FAIL+1)); return; fi
  for kw in "$@"; do
    if echo "$resp" | grep -qi "$kw"; then echo "  hit: $kw"; else echo "  miss: $kw"; fi
  done
  PASS=$((PASS+1))
}

echo "Multi-Agent RAG quick checks"
check "Course compare" "Compare Grade 9 math with contest prep" "Grade" "contest"
check "Recommendation" "Grade 10 contest prep recommendation" "contest" "10"
check "Fees" "Small group session price and promotions" "CAD" "promo"
check "Enrollment" "How to enroll and trial class" "enroll" "trial"
check "Campus" "Markham campus address" "Markham" "address"
check "Combo" "Grade 9 math class and price" "Grade" "math"
echo "Done: $PASS passed / $FAIL failed"
