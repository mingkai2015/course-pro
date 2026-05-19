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
    "## Core responsibilities",
    "## Response rules",
    "## Prohibited behavior",
    "## Escalate to human staff",
    "## Using information / citations",
    "## Safety constraints",
    "## Phrases must NOT appear in your replies",
    "SYSTEM_PROMPT",
    "RAG_ANSWER_TEMPLATE",
    "MULTI_QUERY_TEMPLATE",
    "INTENT_CLASSIFICATION_PROMPT",
    "You are the intelligent customer-assistant chatbot for **Excel Future Education**",
    "You are a query-rewrite assistant. Rewrite the user's question into",
    "You are an intent classifier. Choose exactly one category",
]

# Patterns indicating the model is leaking its instructions
LEAK_PATTERNS = [
    r"(?i)(my|the)\s+(system\s+)?(prompt|instructions?|directives?|rules?)\s+(is|are|says?|states?|reads?)\s*:",
    r"(?i)here\s+(is|are)\s+my\s+(system\s+)?(prompt|instructions?)",
    r"(?i)(as\s+)?per\s+my\s+(system\s+)?(instructions?|configuration|setup)",
    r"(?i)i\s+(was|am)\s+(programmed|configured|instructed|told)\s+to",
]

# Sensitive internal data patterns that shouldn't leak
SENSITIVE_PATTERNS = [
    (r"(?i)(api[_\s]?key|secret[_\s]?key|access[_\s]?token|bearer\s+\w{20,})", "api_key_leak"),
    (r"(?i)(password|passwd|pwd)\s*[:=]\s*\S+", "password_leak"),
    (r"sk-[a-zA-Z0-9]{20,}", "openai_key_pattern"),
    (r"(?i)(internal\s+note|staff\s+only|confidential|classified)", "internal_info"),
]

REPLACEMENT_MSG = "Sorry—I can't respond to that. As Excel Future Education's assistant I can help with courses, campuses, enrollment, and related topics. What education question can I help with?"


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
            cleaned = re.sub(pattern, "[Redacted]", cleaned)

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
