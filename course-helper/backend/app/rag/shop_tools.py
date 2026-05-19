"""Shop integration tools for AI assistant."""

from __future__ import annotations

import logging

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
            return "Personal account tools are temporarily disabled. Please try again later."

        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "Personal account tools are temporarily disabled. Please try again later."

        token = get_auth_token()
        if not token:
            return "Please sign in before checking wallet information."

        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_wallet_summary_sync(token, conversation_id)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"

            if error == "rate_limit":
                return "Too many requests—please wait a moment and try again."
            elif error == "unauthorized":
                return "Your session has expired—please sign in again."
            elif error == "not_found":
                return "No wallet account was found."
            elif error == "unavailable":
                return "Unable to fetch wallet info right now. Please try again later."
            else:
                return "Unable to fetch wallet info right now. Please try again later."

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

        ledger_text = "\n".join(ledger_lines) if ledger_lines else "No transactions yet."

        return (
            f"Your wallet balance: {balance_formatted} {currency}\n\n"
            f"Recent activity:\n{ledger_text}"
        )

    @tool
    def get_my_enrollments() -> str:
        """Get the authenticated user's course enrollments.

        This tool requires the user to be authenticated.
        """
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "Personal account tools are temporarily disabled. Please try again later."

        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "Personal account tools are temporarily disabled. Please try again later."

        token = get_auth_token()
        if not token:
            return "Please sign in before viewing enrollment records."

        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_enrollments_sync(token, conversation_id)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"

            if error == "rate_limit":
                return "Too many requests—please wait a moment and try again."
            elif error == "unauthorized":
                return "Your session has expired—please sign in again."
            elif error == "unavailable":
                return "Unable to fetch enrollments right now. Please try again later."
            else:
                return "Unable to fetch enrollments right now. Please try again later."

        enrollments = result.get("enrollments", [])

        if not enrollments:
            return "You don't have any course enrollments yet."

        lines = []
        for e in enrollments:
            course_title = e.get("courseTitle", "")
            product_title = e.get("productTitle", "course")
            cohort_name = e.get("cohortName")
            status = e.get("status", "unknown")
            created_at = e.get("createdAt", "")[:10]

            # Show course name + product type; fall back to product title if no course name
            if course_title and course_title != product_title:
                display_title = f"{course_title} ({product_title})"
            else:
                display_title = product_title

            cohort_text = f" [{cohort_name}]" if cohort_name else ""
            lines.append(f"- {display_title}{cohort_text}\n  Status: {status} | Enrolled: {created_at}")

        return "Your enrollments:\n\n" + "\n\n".join(lines)

    @tool
    def get_my_orders() -> str:
        """Get the authenticated user's purchase orders.

        This tool requires the user to be authenticated.
        """
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "Personal account tools are temporarily disabled. Please try again later."

        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "Personal account tools are temporarily disabled. Please try again later."

        token = get_auth_token()
        if not token:
            return "Please sign in before viewing orders."

        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_orders_sync(token, conversation_id)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"

            if error == "rate_limit":
                return "Too many requests—please wait a moment and try again."
            elif error == "unauthorized":
                return "Your session has expired—please sign in again."
            elif error == "unavailable":
                return "Unable to fetch orders right now. Please try again later."
            else:
                return "Unable to fetch orders right now. Please try again later."

        orders = result.get("orders", [])

        if not orders:
            return "You don't have any orders yet."

        lines = []
        for o in orders[:10]:  # Limit to 10 most recent
            order_id = o.get("id", "?")
            status = o.get("status", "unknown")
            currency = o.get("currency", "CAD")
            total = o.get("totalMinor", 0)
            created_at = o.get("createdAt", "")[:10]
            lines_summary = []
            for line in o.get("lines", []):
                lines_summary.append(line.get("productTitle", "product"))

            total_formatted = f"{total / 100:.2f}"
            lines.append(
                f"- Order #{order_id}\n"
                f"  Total: {total_formatted} {currency} | Status: {status} | Date: {created_at}\n"
                f"  Items: {', '.join(lines_summary)}"
            )

        return "Your orders:\n\n" + "\n\n".join(lines)

    @tool
    def get_public_course_summary() -> str:
        """Get a summary of all available courses from the catalog.

        This tool returns publicly available course information - no authentication required.
        """
        shop_client = get_shop_client_sync()
        result = shop_client.get_catalog_courses_sync()

        if result is None or "error" in result:
            return "Can't load catalog courses right now. Please try again later."

        courses = result.get("courses", [])
        if not courses:
            return "There are no published courses available at the moment."

        lines = []
        for c in courses:
            title = c.get("title", "course")
            subtitle = c.get("subtitle", "")
            difficulty = c.get("difficulty", "")

            info = title
            if subtitle:
                info += f" - {subtitle}"
            if difficulty:
                info += f" ({difficulty})"

            lines.append(f"- {info}")

        return "Available courses:\n\n" + "\n".join(lines)

    @tool
    def get_published_kb_page(slug: str = "") -> str:
        """Get a published knowledge page by its slug.

        Args:
            slug: The URL-friendly identifier of the knowledge page (e.g., 'ossd-requirements', 'refund-policy').
        """
        if not slug:
            return "Please provide a page slug."

        # Basic slug validation
        if not slug.replace("-", "").replace("_", "").isalnum():
            return "Invalid page slug."

        shop_client = get_shop_client_sync()
        result = shop_client.get_knowledge_page_sync(slug)

        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"
            if error == "not_found":
                return "Page not found."
            return "Can't load page content right now. Please try again later."

        title = result.get("title", "")
        content = result.get("content", "")

        return f"# {title}\n\n{content}"

    @tool
    def get_my_account_snapshot() -> str:
        """When signed in, fetch a full snapshot: email and role, registration time,
        Stripe customer id (if any), wallet balance and up to 100 ledger lines,
        all orders, all enrollments. Prefer this tool when the user asks for ALL
        their account info / a single summary rather than separate lookups."""
        settings = get_settings()
        if not settings.personal_tools_enabled:
            return "Personal account tools are temporarily disabled. Please try again later."
        feature_flags = get_feature_flags()
        if not feature_flags.get("personal_tools_enabled", True):
            return "Personal account tools are temporarily disabled. Please try again later."
        token = get_auth_token()
        if not token:
            return "Please sign in before viewing account summary."
        conversation_id = get_conversation_id()
        shop_client = get_shop_client_sync()
        result = shop_client.get_user_snapshot_sync(token, conversation_id)
        if result is None or "error" in result:
            error = result.get("error", "unknown") if result else "unknown"
            if error == "rate_limit":
                return "Too many requests—please wait a moment and try again."
            if error == "unauthorized":
                return "Your session has expired—please sign in again."
            return "Unable to fetch account summary right now. Please try again later."
        profile = result.get("profile") or {}
        wallet = result.get("wallet") or {}
        orders = result.get("orders") or []
        enrollments = result.get("enrollments") or []
        lines: list[str] = []
        lines.append("## Profile")
        lines.append(f"- User ID: {profile.get('id', '—')}")
        lines.append(f"- Email: {profile.get('email', '—')}")
        lines.append(f"- Role: {profile.get('role', '—')}")
        lines.append(f"- Registered at: {str(profile.get('createdAt', ''))[:19]}")
        lines.append(f"- Last updated: {str(profile.get('updatedAt', ''))[:19]}")
        sc = profile.get("stripeCustomerId") or profile.get("stripe_customer_id")
        if sc:
            lines.append(f"- Stripe customer ID: {sc}")
        currency = wallet.get("currency", "CAD")
        balance = wallet.get("balanceMinor", 0)
        lines.append("")
        lines.append("## Tuition wallet")
        lines.append(f"- Balance: {balance / 100:.2f} {currency}")
        ledger = wallet.get("recentLedger") or wallet.get("recent_ledger") or []
        if ledger:
            lines.append(f"- Ledger (up to {len(ledger)} rows, newest first):")
            for entry in ledger:
                et = entry.get("entryType") or entry.get("entry_type", "?")
                amt = entry.get("amountMinor", entry.get("amount_minor", 0))
                created = str(entry.get("createdAt", entry.get("created_at", "")))[:19]
                lines.append(f"  - {created} | {et} | {amt / 100:.2f} {currency}")
        else:
            lines.append("- No ledger rows or wallet not active.")
        lines.append("")
        lines.append("## Orders")
        if not orders:
            lines.append("- No orders.")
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
                    f"- Order #{oid} | {st} | {tot / 100:.2f} {cur} | {c_at}\n  Items: {titles}"
                )
        lines.append("")
        lines.append("## Enrollments")
        if not enrollments:
            lines.append("- No enrollments.")
        else:
            for e in enrollments:
                title = e.get("productTitle", e.get("product_title", "course"))
                cohort = e.get("cohortName") or e.get("cohort_name")
                st = e.get("status", "?")
                c_at = str(e.get("createdAt", e.get("created_at", "")))[:19]
                cn = f" / Cohort: {cohort}" if cohort else ""
                lines.append(f"- {title}{cn} | Status: {st} | {c_at}")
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
