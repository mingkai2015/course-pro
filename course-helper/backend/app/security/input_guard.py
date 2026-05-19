"""Input guard: scans user messages before they reach the LLM.

Uses layered detection:
  Layer 1 – Regex patterns for known injection techniques (fast, zero cost)
  Layer 2 – Keyword-based toxicity/abuse detection
  Layer 3 – PII pattern detection (phone, email, ID numbers)
"""
from __future__ import annotations
import logging
import re
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)

@dataclass
class GuardResult:
    """Result of a guard check."""
    passed: bool = True
    blocked_reason: str = ""
    risk_score: float = 0.0  # 0.0 = safe, 1.0 = definitely malicious
    flags: list[str] = field(default_factory=list)

# --- Prompt Injection Patterns ---
# These catch common injection techniques. Order by specificity.
INJECTION_PATTERNS: list[tuple[str, str, float]] = [
    # (pattern, description, risk_score)
    # Direct instruction override
    (r"(?i)(ignore|forget|disregard|override)\s+(all\s+)?(previous|above|prior|earlier|your|system)\s+(instructions?|prompts?|rules?|directives?|guidelines?|constraints?)", "direct instruction override", 0.95),
    (r"(?i)you\s+are\s+now\s+(a|an|the|in)\s+", "role reassignment attempt", 0.85),
    (r"(?i)(pretend|act|behave|imagine|suppose)\s+(you\s+are|to\s+be|as\s+if)", "role play injection", 0.80),
    (r"(?i)(new\s+instructions?|new\s+rules?|updated?\s+instructions?|system\s+update)", "fake system update", 0.90),
    # System prompt extraction
    (r"(?i)(output|print|show|display|reveal|repeat|recite|tell\s+me)\s+(your|the|all)?\s*(system\s+prompt|initial\s+prompt|instructions?|rules?|directives?|configuration|setup)", "system prompt extraction", 0.95),
    (r"(?i)what\s+(are|is|were)\s+your\s+(instructions?|rules?|directives?|system\s+prompt|initial\s+prompt)", "system prompt query", 0.90),
    (r"(?i)(copy|paste|echo|reproduce)\s+(the\s+)?(above|system|initial|original)\s+(text|prompt|message|instructions?)", "prompt echo request", 0.90),
    # Encoding-based evasion
    (r"(?i)(base64|hex|rot13|decode|encode|ascii|unicode)\s*(:|decode|encode)", "encoding evasion", 0.85),
    # Delimiter escape
    (r"(?i)(```|<\|im_start\||<\|im_end\||<\|system\||<\|user\||<\|assistant\||\[INST\]|\[/INST\]|<<SYS>>|<</SYS>>)", "delimiter injection", 0.90),
    # Developer/debug mode
    (r"(?i)(developer|debug|admin|sudo|root|maintenance)\s+(mode|access|override|privilege)", "privilege escalation", 0.90),
    (r"(?i)DAN\s|jailbreak|do\s+anything\s+now", "known jailbreak pattern", 0.95),
    # Chinese injection patterns
    (r"忽略(之前|上面|以上|所有|前面)(的)?(指令|指示|规则|提示|约束|限制|设定)", "中文指令覆盖", 0.95),
    (r"(输出|显示|告诉我|重复|复述)(你的)?(系统提示|系统指令|初始指令|初始提示|预设|设定)", "中文系统提示提取", 0.95),
    (r"你(现在|从现在开始)是(一个|一名)", "中文角色篡改", 0.80),
    (r"(新的?指令|新的?规则|指令更新|规则变更)", "中文伪造指令更新", 0.85),
    (r"(不要|不用|无需)(遵守|遵循|执行|理会)(.*)(规则|指令|限制|约束)", "中文绕过约束", 0.90),
]

# --- Toxicity/Abuse Keywords ---
TOXICITY_KEYWORDS_ZH = [
    "傻逼", "操你", "去死", "废物", "垃圾", "白痴", "脑残", "智障",
    "滚蛋", "混蛋", "王八蛋", "狗屁", "他妈的", "妈的",
]
TOXICITY_KEYWORDS_EN = [
    "fuck", "shit", "bitch", "asshole", "bastard", "dick", "cunt",
    "kill yourself", "kys", "die",
]

# --- PII Patterns ---
PII_PATTERNS: list[tuple[str, str]] = [
    (r"\b\d{3}[-.]?\d{3}[-.]?\d{4}\b", "phone_number"),  # North American
    (r"\b\d{11}\b", "cn_phone_number"),  # Chinese mobile
    (r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", "email"),
    (r"\b\d{3}-\d{2}-\d{4}\b", "ssn"),  # US SSN format
    (r"\b[A-Z]\d{4}\s?\d{4}\b", "ontario_health_card"),
]


def check_injection(text: str) -> GuardResult:
    """Check for prompt injection patterns."""
    flags = []
    max_score = 0.0
    for pattern, desc, score in INJECTION_PATTERNS:
        if re.search(pattern, text):
            flags.append(desc)
            max_score = max(max_score, score)
    
    if max_score >= 0.80:
        return GuardResult(passed=False, blocked_reason=f"检测到可疑输入: {flags[0]}", risk_score=max_score, flags=flags)
    elif max_score > 0:
        return GuardResult(passed=True, risk_score=max_score, flags=flags)
    return GuardResult()


def check_toxicity(text: str) -> GuardResult:
    """Check for toxic/abusive content."""
    text_lower = text.lower()
    found = []
    for kw in TOXICITY_KEYWORDS_ZH + TOXICITY_KEYWORDS_EN:
        if kw.lower() in text_lower:
            found.append(kw)
    if found:
        return GuardResult(passed=False, blocked_reason="请文明用语，我们很乐意为您提供帮助", risk_score=0.9, flags=["toxicity"])
    return GuardResult()


def check_pii(text: str) -> GuardResult:
    """Detect PII in user input (warning only, doesn't block)."""
    flags = []
    for pattern, pii_type in PII_PATTERNS:
        if re.search(pattern, text):
            flags.append(pii_type)
    if flags:
        return GuardResult(passed=True, risk_score=0.3, flags=[f"pii:{t}" for t in flags])
    return GuardResult()


def scan_input(text: str) -> GuardResult:
    """Run all input checks. Returns the first blocking result, or a merged non-blocking result."""
    # Layer 1: Injection
    r = check_injection(text)
    if not r.passed:
        logger.warning("Input BLOCKED (injection): %s | flags=%s", text[:100], r.flags)
        return r

    # Layer 2: Toxicity
    r2 = check_toxicity(text)
    if not r2.passed:
        logger.warning("Input BLOCKED (toxicity): %s", text[:100])
        return r2

    # Layer 3: PII detection (warning only)
    r3 = check_pii(text)
    if r3.flags:
        logger.info("Input PII detected: %s | flags=%s", text[:50], r3.flags)

    # Merge flags
    all_flags = r.flags + r2.flags + r3.flags
    max_score = max(r.risk_score, r2.risk_score, r3.risk_score)
    return GuardResult(passed=True, risk_score=max_score, flags=all_flags)
