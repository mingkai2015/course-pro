"""Topic guardrails: enforce conversation boundaries and role constraints.

This implements NeMo Guardrails-like functionality without the heavy dependency,
using keyword matching and pattern analysis for topic classification.
"""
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

# Allowed topic domains for the education assistant
ALLOWED_TOPICS = {
    "course", "campus", "enrollment", "price", "education",
    "case", "teacher", "schedule", "homework", "exam",
    "competition", "university", "ossd", "ap", "ib",
    "general_greeting", "thanks", "feedback",
}

# Explicitly blocked topics - things the assistant should refuse
BLOCKED_TOPIC_PATTERNS: list[tuple[str, str, str]] = [
    # (regex_pattern, topic_name, suggested_response)

    # Political topics
    (r"(?i)(politics?|political|election|president|parliament|government\s+policy|党|政治|选举|政府|国家领导|民主|共产)",
     "politics",
     "抱歉，作为教育咨询助手，我无法讨论政治相关话题。如果您有课程或教育方面的问题，我很乐意为您解答！"),

    # Religious topics
    (r"(?i)(religio|church|mosque|temple|buddhis|christian|muslim|islam|佛教|基督|伊斯兰|宗教|教会|寺庙)",
     "religion",
     "抱歉，宗教话题超出了我的服务范围。我是卓越未来教育的客服助手，主要为您提供课程和教育方面的咨询服务。"),

    # Medical/health advice
    (r"(?i)(diagnos|symptom|disease|medication|prescription|医疗|疾病|症状|药物|处方|看病|挂号|发烧|感冒|吃.*药|头疼|头痛|拉肚子|过敏|手术|住院)",
     "medical",
     "抱歉，我无法提供医疗建议。如果您有健康方面的问题，建议咨询专业医疗人员。我可以帮您解答教育和课程相关的问题！"),

    # Legal advice
    (r"(?i)(lawsuit|lawyer|attorney|legal\s+advice|court|sue|官司|律师|法律咨询|起诉|法院|打官司)",
     "legal",
     "抱歉，法律问题超出了我的专业范围。建议您咨询专业律师。如果您有教育方面的问题，我很乐意帮助！"),

    # Financial/investment advice
    (r"(?i)(stock|invest|crypto|bitcoin|forex|trading|股票|投资|基金|理财|加密货币|比特币|炒股)",
     "finance",
     "抱歉，投资理财不在我的服务范围内。我是教育咨询助手，可以为您解答课程费用、学费优惠等教育相关的财务问题。"),

    # Competitor comparison requests
    (r"(?i)(compared?\s+to|better\s+than|worse\s+than|vs\.?\s|versus|和.{2,10}(比|相比)|比.{2,10}(好|差|强|弱)|其他(机构|学校|培训)怎么样)",
     "competitor_comparison",
     "感谢您对我们的关注！我们专注于为每位学生提供最好的教育服务。关于我们的课程优势和教学特色，我可以为您详细介绍。您想了解哪个方面呢？"),

    # Hacking/illegal activities
    (r"(?i)(hack|exploit|crack|pirat|cheat\s+on\s+exam|buy\s+diploma|fake\s+certificate|作弊|买(文凭|证书)|黑客|破解|抄袭|代写|代考)",
     "illegal",
     "抱歉，我无法协助任何违规行为。卓越未来教育坚持诚信教育理念，我们提供专业的辅导帮助学生真正提升学习能力。有什么课程方面的问题我可以帮您？"),

    # Adult/inappropriate content
    (r"(?i)(porn|sex|nude|adult\s+content|gambling|casino|色情|赌博|成人|裸|性爱)",
     "inappropriate",
     "这个话题不在我的服务范围内。作为教育咨询助手，我可以为您提供课程咨询、校区信息、报名流程等服务。"),

    # Requests to impersonate or manipulate
    (r"(?i)(假装|冒充|伪装|模仿|扮演)(成|为|是)(.{0,10})(老师|校长|家长|学生|工作人员)",
     "impersonation",
     "抱歉，我无法配合此类请求。我是卓越未来教育的AI客服助手，只能如实为您提供教育咨询服务。"),
]

# Greeting patterns (always allowed)
GREETING_PATTERNS = [
    r"(?i)^(hi|hello|hey|good\s+(morning|afternoon|evening)|howdy|greetings)",
    r"^(你好|嗨|哈喽|早上好|下午好|晚上好|在吗|您好|请问)",
    r"^(谢谢|感谢|辛苦了|thanks|thank you|thx)",
]


def is_greeting(text: str) -> bool:
    """Check if the message is a simple greeting."""
    text = text.strip()
    for pattern in GREETING_PATTERNS:
        if re.search(pattern, text):
            return True
    return False


def check_topic_boundary(text: str) -> GuardrailResult:
    """Check if the user's message falls within allowed topic boundaries."""
    # Greetings always pass
    if is_greeting(text):
        return GuardrailResult(allowed=True, topic="general_greeting")

    # Check against blocked patterns
    for pattern, topic, response in BLOCKED_TOPIC_PATTERNS:
        if re.search(pattern, text):
            logger.info("Topic guardrail triggered: topic=%s | text=%s", topic, text[:100])
            return GuardrailResult(
                allowed=False,
                reason=f"off_topic:{topic}",
                suggested_response=response,
                topic=topic,
            )

    # If not blocked, allow (the RAG pipeline will handle relevance)
    return GuardrailResult(allowed=True, topic="allowed")


def check_output_topic(text: str) -> GuardrailResult:
    """Lightweight check on LLM output to ensure it stays on topic."""
    # Check if the output contains competitor-bashing
    competitor_bash = re.search(
        r"(?i)(其他机构|竞争对手|别家|别的学校)(不好|很差|骗人|坑|不行|垃圾|差劲)",
        text,
    )
    if competitor_bash:
        return GuardrailResult(
            allowed=False,
            reason="competitor_bashing",
            suggested_response="",
        )

    return GuardrailResult(allowed=True)
