"""Shop integration tools for AI assistant."""

from __future__ import annotations

import logging
from typing import Any

from langchain_core.tools import tool

logger = logging.getLogger(__name__)


def create_shop_tools(
    get_shop_client_sync,
    get_settings,
    get_feature_flags,
) -> dict[str, list]:
    """Factory to create shop integration tools.

    Returns a dict mapping agent name → list of tools.
    """
    from app.core.request_context import get_auth_token, get_conversation_id

    @tool
    def get_my_wallet_summary() -> str:
        """Get the authenticated user's wallet balance summary.

        This tool requires the user to be authenticated.
        """
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "个人工具已临时禁用，请稍后再试。"

        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "个人工具已临时禁用，请稍后再试。"

        token = get_auth_token()
        if not token:
            return "请先登录后再查询钱包信息。"

        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_wallet_summary_sync(token, conversation_id)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"

            if error == "rate_limit":
                return "查询过于频繁，请稍后再试。"
            elif error == "unauthorized":
                return "登录已过期，请重新登录后再查询。"
            elif error == "not_found":
                return "未找到钱包账户。"
            elif error == "unavailable":
                return "暂时无法查询钱包信息，请稍后再试。"
            else:
                return f"暂时无法查询钱包信息，请稍后再试。"

        currency = result.get("currency", "CAD")
        balance = result.get("balanceMinor", 0)
        recent_ledger = result.get("recentLedger", [])

        # Format balance
        balance_formatted = f"{balance / 100:.2f}"

        # Format recent transactions
        ledger_lines = []
        for entry in recent_ledger[:5]:
            entry_type = entry.get("entryType", "UNKNOWN")
            amount = entry.get("amountMinor", 0)
            created = entry.get("createdAt", "")[:10]  # Just the date part
            ledger_lines.append(f"  - {created}: {entry_type} {amount / 100:.2f} {currency}")

        ledger_text = "\n".join(ledger_lines) if ledger_lines else "暂无交易记录"

        return (
            f"您的钱包余额：{balance_formatted} {currency}\n\n"
            f"最近交易记录：\n{ledger_text}"
        )

    @tool
    def get_my_enrollments() -> str:
        """Get the authenticated user's course enrollments.

        This tool requires the user to be authenticated.
        """
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "个人工具已临时禁用，请稍后再试。"

        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "个人工具已临时禁用，请稍后再试。"

        token = get_auth_token()
        if not token:
            return "请先登录后再查询报名信息。"

        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_enrollments_sync(token, conversation_id)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"

            if error == "rate_limit":
                return "查询过于频繁，请稍后再试。"
            elif error == "unauthorized":
                return "登录已过期，请重新登录后再查询。"
            elif error == "unavailable":
                return "暂时无法查询报名信息，请稍后再试。"
            else:
                return f"暂时无法查询报名信息，请稍后再试。"

        enrollments = result.get("enrollments", [])

        if not enrollments:
            return "您还没有任何课程报名。"

        lines = []
        for e in enrollments:
            course_title = e.get("courseTitle", "")
            product_title = e.get("productTitle", "未知课程")
            cohort_name = e.get("cohortName")
            status = e.get("status", "未知")
            created_at = e.get("createdAt", "")[:10]

            # Show course name + product type; fall back to product title if no course name
            if course_title and course_title != product_title:
                display_title = f"{course_title}（{product_title}）"
            else:
                display_title = product_title

            cohort_text = f" [{cohort_name}]" if cohort_name else ""
            lines.append(f"- {display_title}{cohort_text}\n  状态: {status} | 报名时间: {created_at}")

        return "您的课程报名：\n\n" + "\n\n".join(lines)

    @tool
    def get_my_orders() -> str:
        """Get the authenticated user's purchase orders.

        This tool requires the user to be authenticated.
        """
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "个人工具已临时禁用，请稍后再试。"

        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "个人工具已临时禁用，请稍后再试。"

        token = get_auth_token()
        if not token:
            return "请先登录后再查询订单信息。"

        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_orders_sync(token, conversation_id)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"

            if error == "rate_limit":
                return "查询过于频繁，请稍后再试。"
            elif error == "unauthorized":
                return "登录已过期，请重新登录后再查询。"
            elif error == "unavailable":
                return "暂时无法查询订单信息，请稍后再试。"
            else:
                return f"暂时无法查询订单信息，请稍后再试。"

        orders = result.get("orders", [])

        if not orders:
            return "您还没有任何订单。"

        lines = []
        for o in orders[:10]:  # Limit to 10 most recent
            order_id = o.get("id", "?")
            status = o.get("status", "未知")
            currency = o.get("currency", "CAD")
            total = o.get("totalMinor", 0)
            created_at = o.get("createdAt", "")[:10]
            lines_summary = []
            for line in o.get("lines", []):
                lines_summary.append(line.get("productTitle", "商品"))

            total_formatted = f"{total / 100:.2f}"
            lines.append(
                f"- 订单 #{order_id}\n"
                f"  金额: {total_formatted} {currency} | 状态: {status} | 时间: {created_at}\n"
                f"  商品: {', '.join(lines_summary)}"
            )

        return "您的订单：\n\n" + "\n\n".join(lines)

    @tool
    def get_public_course_summary() -> str:
        """Get a summary of all available courses from the catalog.

        This tool returns publicly available course information - no authentication required.
        """
        shop_client = get_shop_client_sync()
        result = shop_client.get_catalog_courses_sync()

        if result is None or "error" in result:
            return "暂时无法获取课程信息，请稍后再试。"

        courses = result.get("courses", [])
        if not courses:
            return "目前没有可用的课程。"

        lines = []
        for c in courses:
            title = c.get("title", "未知课程")
            subtitle = c.get("subtitle", "")
            difficulty = c.get("difficulty", "")

            info = title
            if subtitle:
                info += f" - {subtitle}"
            if difficulty:
                info += f" ({difficulty})"

            lines.append(f"- {info}")

        return "可用课程：\n\n" + "\n".join(lines)

    @tool
    def get_published_kb_page(slug: str = "") -> str:
        """Get a published knowledge page by its slug.

        Args:
            slug: The URL-friendly identifier of the knowledge page (e.g., 'ossd-requirements', 'refund-policy').
        """
        if not slug:
            return "请提供页面标识符（slug）。"

        # Basic slug validation
        if not slug.replace("-", "").replace("_", "").isalnum():
            return "无效的页面标识符。"

        shop_client = get_shop_client_sync()
        result = shop_client.get_knowledge_page_sync(slug)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"
            if error == "not_found":
                return "未找到该页面。"
            return "暂时无法获取页面内容，请稍后再试。"

        title = result.get("title", "")
        content = result.get("content", "")

        return f"# {title}\n\n{content}"

    @tool
    def get_my_account_snapshot() -> str:
        """在已登录时一次性拉取账户全貌：注册邮箱与角色、注册时间、Stripe 客户号（若有）、
        钱包余额与最多 100 条流水、全部订单明细、全部课程报名记录。
        当用户索要「所有/全部」个人信息、账户汇总、资料一览时使用本工具（优于多次分别查询）。"""
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "个人工具已临时禁用，请稍后再试。"
        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "个人工具已临时禁用，请稍后再试。"
        token = get_auth_token()
        if not token:
            return "请先登录后再查询账户信息。"
        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_user_snapshot_sync(token, conversation_id)
        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"
            if error == "rate_limit":
                return "查询过于频繁，请稍后再试。"
            if error == "unauthorized":
                return "登录已过期，请重新登录后再查询。"
            return "暂时无法获取账户汇总，请稍后再试。"
        profile = result.get("profile") or {}
        wallet = result.get("wallet") or {}
        orders = result.get("orders") or []
        enrollments = result.get("enrollments") or []
        lines: list[str] = []
        lines.append("## 账户资料")
        lines.append(f"- 用户 ID：{profile.get('id', '—')}")
        lines.append(f"- 邮箱：{profile.get('email', '—')}")
        lines.append(f"- 角色：{profile.get('role', '—')}")
        lines.append(f"- 注册时间：{str(profile.get('createdAt', ''))[:19]}")
        lines.append(f"- 最近更新：{str(profile.get('updatedAt', ''))[:19]}")
        sc = profile.get("stripeCustomerId") or profile.get("stripe_customer_id")
        if sc:
            lines.append(f"- Stripe 客户 ID：{sc}")
        currency = wallet.get("currency", "CAD")
        balance = wallet.get("balanceMinor", 0)
        lines.append("")
        lines.append("## 学费钱包")
        lines.append(f"- 余额：{balance / 100:.2f} {currency}")
        ledger = wallet.get("recentLedger") or wallet.get("recent_ledger") or []
        if ledger:
            lines.append(f"- 流水（最多 {len(ledger)} 条，新→旧）：")
            for entry in ledger:
                et = entry.get("entryType") or entry.get("entry_type", "?")
                amt = entry.get("amountMinor", entry.get("amount_minor", 0))
                created = str(entry.get("createdAt", entry.get("created_at", "")))[:19]
                lines.append(f"  - {created} | {et} | {amt / 100:.2f} {currency}")
        else:
            lines.append("- 暂无流水或未开通钱包。")
        lines.append("")
        lines.append("## 订单")
        if not orders:
            lines.append("- 无订单记录。")
        else:
            for o in orders:
                oid = o.get("id", "?")
                st = o.get("status", "?")
                cur = o.get("currency", currency)
                tot = o.get("totalMinor", o.get("total_minor", 0))
                c_at = str(o.get("createdAt", o.get("created_at", "")))[:19]
                olines = o.get("lines") or []
                titles = ", ".join(
                    (ln.get("productTitle") or ln.get("product_title") or "?") for ln in olines
                )
                lines.append(
                    f"- 订单 #{oid} | {st} | {tot / 100:.2f} {cur} | {c_at}\n  商品：{titles}"
                )
        lines.append("")
        lines.append("## 课程报名")
        if not enrollments:
            lines.append("- 无报名记录。")
        else:
            for e in enrollments:
                title = e.get("productTitle", e.get("product_title", "课程"))
                cohort = e.get("cohortName") or e.get("cohort_name")
                st = e.get("status", "?")
                c_at = str(e.get("createdAt", e.get("created_at", "")))[:19]
                cn = f" / 班期：{cohort}" if cohort else ""
                lines.append(f"- {title}{cn} | 状态 {st} | {c_at}")
        return "\n".join(lines)

    return {
        "personal": [
            get_my_wallet_summary,
            get_my_enrollments,
            get_my_orders,
            get_my_account_snapshot,
        ],
        "public": [get_public_course_summary, get_published_kb_page],
    }
