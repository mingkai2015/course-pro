"""Shop API client for course-shop integration."""

from __future__ import annotations

import logging
import time
from typing import Any

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

from app.config import Settings

logger = logging.getLogger(__name__)


class ShopClient:
    """HTTP client for course-shop API with rate limiting, circuit breaker, and retry."""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.base_url = settings.course_shop_base_url.rstrip("/")
        self.timeout = settings.course_shop_timeout

        # Rate limiting state (per conversation)
        self._conversation_call_counts: dict[str, list[float]] = {}
        self._global_call_times: list[float] = []
        self._circuit_open_until: float | None = None
        self._circuit_failure_count = 0
        self._circuit_failure_threshold = 5

        # Session for connection pooling
        self._client = httpx.AsyncClient(timeout=self.timeout)

    async def close(self):
        await self._client.aclose()

    def _check_circuit_breaker(self) -> bool:
        """Check if circuit breaker is open."""
        if self._circuit_open_until is None:
            return False
        if time.time() < self._circuit_open_until:
            return True
        # Circuit breaker closed, reset
        self._circuit_open_until = None
        self._circuit_failure_count = 0
        return False

    def _trip_circuit_breaker(self):
        """Trip the circuit breaker open."""
        self._circuit_failure_count += 1
        if self._circuit_failure_count >= self._circuit_failure_threshold:
            self._circuit_open_until = time.time() + 60  # Open for 60 seconds
            logger.warning("Circuit breaker opened for shop API")

    def _check_rate_limit_conversation(self, conversation_id: str, max_calls: int = 5) -> bool:
        """Check per-conversation rate limit."""
        now = time.time()
        if conversation_id not in self._conversation_call_counts:
            self._conversation_call_counts[conversation_id] = []

        # Clean old entries (older than 1 minute)
        self._conversation_call_counts[conversation_id] = [
            t for t in self._conversation_call_counts[conversation_id]
            if now - t < 60
        ]

        if len(self._conversation_call_counts[conversation_id]) >= max_calls:
            return False

        self._conversation_call_counts[conversation_id].append(now)
        return True

    def _check_rate_limit_global(self, max_per_minute: int = 60) -> bool:
        """Check global rate limit."""
        now = time.time()
        self._global_call_times = [t for t in self._global_call_times if now - t < 60]

        if len(self._global_call_times) >= max_per_minute:
            return False

        self._global_call_times.append(now)
        return True

    @retry(
        stop=stop_after_attempt(2),
        wait=wait_exponential(multiplier=0.5, min=0.5, max=2),
        retry=retry_if_exception_type(httpx.HTTPError)
    )
    async def _request(
        self,
        method: str,
        path: str,
        headers: dict[str, str] | None = None,
        params: dict[str, str] | None = None,
        json: dict[str, Any] | None = None,
        conversation_id: str = "",
    ) -> httpx.Response:
        """Make HTTP request with retry."""
        if self._check_circuit_breaker():
            raise httpx.HTTPError("Circuit breaker is open")

        url = f"{self.base_url}{path}"

        try:
            response = await self._client.request(
                method=method,
                url=url,
                headers=headers,
                params=params,
                json=json,
            )
            response.raise_for_status()

            # Reset circuit breaker on success
            if self._circuit_failure_count > 0:
                self._circuit_failure_count -= 1

            return response

        except httpx.HTTPStatusError as e:
            if e.response.status_code >= 500:
                self._trip_circuit_breaker()
            raise
        except httpx.HTTPError as e:
            self._trip_circuit_breaker()
            raise

    async def get_wallet_summary(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Get wallet summary for authenticated user."""
        if conversation_id and not self._check_rate_limit_conversation(conversation_id):
            return {"error": "rate_limit", "message": "Too many requests for this conversation"}

        if not self._check_rate_limit_global():
            return {"error": "rate_limit", "message": "Global rate limit exceeded"}

        headers = {"Authorization": f"Bearer {token}"}

        try:
            response = await self._request(
                "GET",
                "/api/assistant/wallet/summary",
                headers=headers,
                conversation_id=conversation_id,
            )
            return response.json()
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            elif e.response.status_code == 404:
                return {"error": "not_found", "message": "Wallet not found"}
            logger.error(f"Wallet summary error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch wallet summary"}
        except Exception as e:
            logger.error(f"Wallet summary error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    async def get_orders(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Get orders for authenticated user."""
        if conversation_id and not self._check_rate_limit_conversation(conversation_id):
            return {"error": "rate_limit", "message": "Too many requests for this conversation"}

        if not self._check_rate_limit_global():
            return {"error": "rate_limit", "message": "Global rate limit exceeded"}

        headers = {"Authorization": f"Bearer {token}"}

        try:
            response = await self._request(
                "GET",
                "/api/assistant/orders",
                headers=headers,
                conversation_id=conversation_id,
            )
            return {"orders": response.json()}
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"Orders error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch orders"}
        except Exception as e:
            logger.error(f"Orders error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    async def get_enrollments(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Get enrollments for authenticated user."""
        if conversation_id and not self._check_rate_limit_conversation(conversation_id):
            return {"error": "rate_limit", "message": "Too many requests for this conversation"}

        if not self._check_rate_limit_global():
            return {"error": "rate_limit", "message": "Global rate limit exceeded"}

        headers = {"Authorization": f"Bearer {token}"}

        try:
            response = await self._request(
                "GET",
                "/api/assistant/enrollments",
                headers=headers,
                conversation_id=conversation_id,
            )
            return {"enrollments": response.json()}
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"Enrollments error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch enrollments"}
        except Exception as e:
            logger.error(f"Enrollments error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    async def get_user_snapshot(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Aggregate profile + wallet + orders + enrollments."""
        if conversation_id and not self._check_rate_limit_conversation(conversation_id):
            return {"error": "rate_limit", "message": "Too many requests for this conversation"}
        if not self._check_rate_limit_global():
            return {"error": "rate_limit", "message": "Global rate limit exceeded"}
        headers = {"Authorization": f"Bearer {token}"}
        try:
            response = await self._request(
                "GET",
                "/api/assistant/me/snapshot",
                headers=headers,
                conversation_id=conversation_id,
            )
            return response.json()
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"User snapshot error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch user snapshot"}
        except Exception as e:
            logger.error(f"User snapshot error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    async def get_catalog_courses(self) -> dict[str, Any] | None:
        """Get public catalog courses."""
        if not self._check_rate_limit_global():
            return {"error": "rate_limit", "message": "Global rate limit exceeded"}

        try:
            response = await self._request("GET", "/api/catalog/courses")
            return {"courses": response.json()}
        except Exception as e:
            logger.error(f"Catalog courses error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    async def get_knowledge_pages(self) -> dict[str, Any] | None:
        """Get published knowledge pages."""
        if not self._check_rate_limit_global():
            return {"error": "rate_limit", "message": "Global rate limit exceeded"}

        try:
            response = await self._request("GET", "/api/knowledge/pages")
            return {"pages": response.json()}
        except Exception as e:
            logger.error(f"Knowledge pages error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    async def get_feature_flags(self) -> dict[str, Any] | None:
        """Get feature flags from shop."""
        try:
            response = await self._request("GET", "/api/config/feature-flags")
            return response.json()
        except Exception as e:
            logger.error(f"Feature flags error: {e}")
            return {"personal_tools_enabled": True}  # Default to enabled


_shop_client: ShopClient | None = None
_shop_client_sync: "ShopClientSync" | None = None


def get_shop_client(settings: Settings) -> ShopClient:
    global _shop_client
    if _shop_client is None:
        _shop_client = ShopClient(settings)
    return _shop_client


def get_shop_client_sync(settings: Settings) -> "ShopClientSync":
    """Get synchronous shop client for use in tools."""
    global _shop_client_sync
    if _shop_client_sync is None:
        _shop_client_sync = ShopClientSync(settings)
    return _shop_client_sync


async def close_shop_client():
    global _shop_client, _shop_client_sync
    if _shop_client is not None:
        await _shop_client.close()
        _shop_client = None
    if _shop_client_sync is not None:
        _shop_client_sync.close()
        _shop_client_sync = None


class ShopClientSync:
    """Synchronous HTTP client for shop API - for use in LangChain tools."""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.base_url = settings.course_shop_base_url.rstrip("/")
        self.timeout = httpx.Timeout(settings.course_shop_timeout)
        self._client = httpx.Client(timeout=self.timeout)

    def close(self):
        self._client.close()

    def _check_rate_limit(self, key: str, max_calls: int = 5) -> bool:
        return True  # Simplified for sync version

    def get_wallet_summary_sync(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Get wallet summary - synchronous version."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/assistant/wallet/summary",
                headers={"Authorization": f"Bearer {token}"},
                timeout=self.timeout,
            )
            if response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            elif response.status_code == 404:
                return {"error": "not_found", "message": "Wallet not found"}
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"Wallet summary error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch wallet summary"}
        except Exception as e:
            logger.error(f"Wallet summary error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    def get_enrollments_sync(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Get enrollments - synchronous version."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/assistant/enrollments",
                headers={"Authorization": f"Bearer {token}"},
                timeout=self.timeout,
            )
            if response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            response.raise_for_status()
            return {"enrollments": response.json()}
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"Enrollments error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch enrollments"}
        except Exception as e:
            logger.error(f"Enrollments error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    def get_user_snapshot_sync(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """GET /api/assistant/me/snapshot — synchronous."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/assistant/me/snapshot",
                headers={"Authorization": f"Bearer {token}"},
                timeout=self.timeout,
            )
            if response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"User snapshot error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch user snapshot"}
        except Exception as e:
            logger.error(f"User snapshot error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    def get_orders_sync(self, token: str, conversation_id: str = "") -> dict[str, Any] | None:
        """Get orders - synchronous version."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/assistant/orders",
                headers={"Authorization": f"Bearer {token}"},
                timeout=self.timeout,
            )
            if response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            response.raise_for_status()
            return {"orders": response.json()}
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                return {"error": "unauthorized", "message": "Token expired or invalid"}
            logger.error(f"Orders error: {e}")
            return {"error": "shop_error", "message": "Unable to fetch orders"}
        except Exception as e:
            logger.error(f"Orders error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    def get_catalog_courses_sync(self) -> dict[str, Any] | None:
        """Get catalog courses - synchronous version."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/catalog/courses",
                timeout=self.timeout,
            )
            response.raise_for_status()
            return {"courses": response.json()}
        except Exception as e:
            logger.error(f"Catalog courses error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}

    def get_feature_flags_sync(self) -> dict[str, Any]:
        """Feature flags from shop (PERSONAL_TOOLS_ENABLED, etc.)."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/config/feature-flags",
                timeout=self.timeout,
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.warning("Feature flags fetch failed, using local settings fallback: %s", e)
            return {"personal_tools_enabled": self.settings.personal_tools_enabled}

    def get_knowledge_page_sync(self, slug: str) -> dict[str, Any] | None:
        """Get knowledge page by slug - synchronous version."""
        try:
            response = self._client.get(
                f"{self.base_url}/api/knowledge/pages/{slug}",
                timeout=self.timeout,
            )
            if response.status_code == 404:
                return {"error": "not_found", "message": "Page not found"}
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                return {"error": "not_found", "message": "Page not found"}
            logger.error(f"Knowledge page error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}
        except Exception as e:
            logger.error(f"Knowledge page error: {e}")
            return {"error": "unavailable", "message": "Service temporarily unavailable"}
