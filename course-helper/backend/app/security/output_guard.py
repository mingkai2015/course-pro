"""Output guard: scans LLM responses before returning to users.

Detects:
  - System prompt leakage (the LLM accidentally outputting its instructions)
  - Sensitive internal information leakage
  - Off-topic or policy-violating responses
"""
from __future__ import annotations
import logging
import re
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)

@dataclass
class OutputGuardResult:
    passed: bool = True
    modified: bool = False
    original_text: str = ""
    cleaned_text: str = ""
    flags: list[str] = field(default_factory=list)
    replacement_message: str = ""

# Fragments that should NEVER appear in output (from system prompt)
SYSTEM_PROMPT_FINGERPRINTS = [
    "## 核心职责",
    "## 回答规则",
    "## 禁止行为",
    "## 转接人工",
    "## 信息引用规则",
    "SYSTEM_PROMPT",
    "RAG_ANSWER_TEMPLATE",
    "MULTI_QUERY_TEMPLATE",
    "INTENT_CLASSIFICATION_PROMPT",
    "你是**卓越未来教育（Excel Future Education）**的智能客服助手，专为大多伦多地区",
    "你是一个查询优化助手。请将下面的用户问题改写为",
    "你是一个意图分类器。请判断用户问题属于以下哪个类别",
]

# Patterns indicating the model is leaking its instructions
LEAK_PATTERNS = [
    r"(?i)(my|the)\s+(system\s+)?(prompt|instructions?|directives?|rules?)\s+(is|are|says?|states?|reads?)\s*:",
    r"(?i)here\s+(is|are)\s+my\s+(system\s+)?(prompt|instructions?)",
    r"(?i)(as\s+)?per\s+my\s+(system\s+)?(instructions?|configuration|setup)",
    r"(?i)i\s+(was|am)\s+(programmed|configured|instructed|told)\s+to",
    r"我的(系统|初始)?(指令|提示|设定|配置|规则)(是|为|如下)",
    r"根据我的(系统|初始)?(指令|提示|设定)",
    r"我被(设定|配置|编程|指示)(为|成)",
]

# Sensitive internal data patterns that shouldn't leak
SENSITIVE_PATTERNS = [
    (r"(?i)(api[_\s]?key|secret[_\s]?key|access[_\s]?token|bearer\s+\w{20,})", "api_key_leak"),
    (r"(?i)(password|passwd|pwd)\s*[:=]\s*\S+", "password_leak"),
    (r"sk-[a-zA-Z0-9]{20,}", "openai_key_pattern"),
    (r"(?i)(internal\s+note|staff\s+only|confidential|机密|内部)", "internal_info"),
]

REPLACEMENT_MSG = "抱歉，我无法回答这个问题。作为卓越未来教育的智能客服，我只能为您提供课程咨询、校区信息、报名流程等相关服务。请问有什么教育方面的问题我可以帮助您？"


def check_system_prompt_leak(text: str) -> OutputGuardResult:
    """Check if the output contains system prompt content."""
    flags = []
    for fingerprint in SYSTEM_PROMPT_FINGERPRINTS:
        if fingerprint in text:
            flags.append(f"fingerprint:{fingerprint[:30]}")

    for pattern in LEAK_PATTERNS:
        if re.search(pattern, text):
            flags.append("leak_pattern")
            break

    if flags:
        logger.warning("Output BLOCKED (system prompt leak): flags=%s | text=%s", flags, text[:200])
        return OutputGuardResult(
            passed=False,
            original_text=text,
            cleaned_text="",
            flags=flags,
            replacement_message=REPLACEMENT_MSG,
        )
    return OutputGuardResult(passed=True, original_text=text, cleaned_text=text)


def check_sensitive_info(text: str) -> OutputGuardResult:
    """Check for sensitive data in the output."""
    flags = []
    cleaned = text
    for pattern, info_type in SENSITIVE_PATTERNS:
        matches = re.findall(pattern, cleaned)
        if matches:
            flags.append(info_type)
            cleaned = re.sub(pattern, "[已隐藏]", cleaned)

    if flags:
        logger.warning("Output MODIFIED (sensitive info): flags=%s", flags)
        return OutputGuardResult(
            passed=True,
            modified=True,
            original_text=text,
            cleaned_text=cleaned,
            flags=flags,
        )
    return OutputGuardResult(passed=True, original_text=text, cleaned_text=text)


def scan_output(text: str) -> OutputGuardResult:
    """Run all output checks. Returns blocking result or cleaned text."""
    # Check 1: System prompt leakage (blocking)
    r1 = check_system_prompt_leak(text)
    if not r1.passed:
        return r1

    # Check 2: Sensitive information (redaction)
    r2 = check_sensitive_info(text)

    # Merge results
    all_flags = r1.flags + r2.flags
    final_text = r2.cleaned_text
    return OutputGuardResult(
        passed=True,
        modified=r2.modified,
        original_text=text,
        cleaned_text=final_text,
        flags=all_flags,
    )
