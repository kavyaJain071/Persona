"""Login tokens: a signed JWT kept in an HttpOnly cookie."""
from datetime import datetime, timedelta, timezone

import jwt
from flask import current_app, request

COOKIE_NAME = "persona_token"
ALGORITHM = "HS256"
TOKEN_LIFETIME = timedelta(days=7)


def issue_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    claims = {"sub": str(user_id), "iat": now, "exp": now + TOKEN_LIFETIME}
    return jwt.encode(claims, current_app.config["SECRET_KEY"], algorithm=ALGORITHM)


def current_user_id() -> int | None:
    """The signed-in user, or None if the token is missing, altered or expired."""
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    try:
        # Naming the algorithm stops a token from choosing its own, such as "none".
        claims = jwt.decode(
            token,
            current_app.config["SECRET_KEY"],
            algorithms=[ALGORITHM],
            options={"require": ["sub", "exp"]},
        )
        return int(claims["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None


def _cookie_options() -> dict:
    return {
        "httponly": True,
        "samesite": "Lax",
        "secure": current_app.config.get("AUTH_COOKIE_SECURE", False),
    }


def set_auth_cookie(response, user_id: int) -> None:
    response.set_cookie(
        COOKIE_NAME,
        issue_token(user_id),
        max_age=int(TOKEN_LIFETIME.total_seconds()),
        **_cookie_options(),
    )


def clear_auth_cookie(response) -> None:
    response.delete_cookie(COOKIE_NAME, **_cookie_options())
