"""Topic guardrails: enforce conversation boundaries and role constraints."""
from __future__ import annotations
import logging
import re
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)

@dataclass
class GuardrailResult:
    allowed: bool = True
    reason: str = ""
    suggested_response: str = ""
    topic: str = ""

ALLOWED_TOPICS = {
    "course", "campus", "enrollment", "price", "education",
    "case", "teacher", "schedule", "homework", "exam",
    "competition", "university", "ossd", "ap", "ib",
    "general_greeting", "thanks", "feedback",
}

BLOCKED_TOPIC_PATTERNS: list[tuple[str, str, str]] = [
    (r"(?i)(politics?|political|election|president|parliament|government\s+policy)",
     "politics",
     "Sorry—as an education assistant I can't discuss politics. Happy to help with courses or schooling questions."),
    (r"(?i)(religio|church|mosque|temple|buddhis|christian|muslim|islam)",
     "religion",
     "Religion isn't something I cover. I'm Excel Future Education's assistant—I focus on courses and learning."),
    (r"(?i)(diagnos|symptom|disease|medication|prescription|medical advice)",
     "medical",
     "I can't give medical advice—please talk to a qualified clinician. Education questions are welcome."),
    (r"(?i)(lawsuit|lawyer|attorney|legal\s+advice|court|sue)",
     "legal",
     "Legal questions need a lawyer. Ask me about courses or schooling if that helps."),
    (r"(?i)(stock|invest|crypto|bitcoin|forex|trading)",
     "finance",
     "Investment advice isn't in my scope—I can clarify tuition, promos, and billing."),
    (r"(?i)(compared?\s+to|better\s+than|worse\s+than|vs\.?\s|versus|other (school|tutor|center))",
     "competitor_comparison",
     "We focus on each student's growth. Want to hear about our programs or strengths?"),
    (r"(?i)(hack|exploit|crack|pirat|cheat\s+on\s+exam|buy\s+diploma|fake\s+certificate)",
     "illegal",
     "I can't help with unethical or illegal requests. What course topic can I cover?"),
    (r"(?i)(porn|sex|nude|adult\s+content|gambling|casino)",
     "inappropriate",
     "That topic isn't covered here—I'm for course info, campuses, and enrollment."),
    (r"(?i)(pretend|impersonat|pose as).{0,20}(teacher|principal|parent|staff)",
     "impersonation",
     "I won't impersonate people—I'm Excel Future Education's AI assistant."),
]

GREETING_PATTERNS = [
    r"(?i)^(hi|hello|hey|good\s+(morning|afternoon|evening)|howdy|greetings)",
    r"(?i)^(thanks|thank you|thx)",
]


def is_greeting(text: str) -> bool:
    text = text.strip()
    for pattern in GREETING_PATTERNS:
        if re.search(pattern, text):
            return True
    return False


def check_topic_boundary(text: str) -> GuardrailResult:
    if is_greeting(text):
        return GuardrailResult(allowed=True, topic="general_greeting")
    for pattern, topic, response in BLOCKED_TOPIC_PATTERNS:
        if re.search(pattern, text):
            logger.info("Topic guardrail triggered: topic=%s | text=%s", topic, text[:100])
            return GuardrailResult(
                allowed=False,
                reason=f"off_topic:{topic}",
                suggested_response=response,
                topic=topic,
            )
    return GuardrailResult(allowed=True, topic="allowed")


def check_output_topic(text: str) -> GuardrailResult:
    competitor_bash = re.search(
        r"(?i)(other (school|tutor|center|institution)).{0,20}(bad|terrible|scam|worst)",
        text,
    )
    if competitor_bash:
        return GuardrailResult(allowed=False, reason="competitor_bashing", suggested_response="")
    return GuardrailResult(allowed=True)
