"""Request context for storing per-request data like auth tokens."""

from contextvars import ContextVar

# Context variables for request-scoped data
auth_token_var: ContextVar[str] = ContextVar("auth_token", default="")
conversation_id_var: ContextVar[str] = ContextVar("conversation_id", default="")


def set_auth_token(token: str):
    """Set the auth token for the current request context."""
    auth_token_var.set(token)


def get_auth_token() -> str:
    """Get the auth token from the current request context."""
    return auth_token_var.get()


def set_conversation_id(conv_id: str):
    """Set the conversation ID for the current request context."""
    conversation_id_var.set(conv_id)


def get_conversation_id() -> str:
    """Get the conversation ID from the current request context."""
    return conversation_id_var.get()
