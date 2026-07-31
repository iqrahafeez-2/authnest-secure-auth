import os
import secrets
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import jwt
from jwt.exceptions import InvalidTokenError
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_FILE = BASE_DIR / ".authnest_secret"

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
COOKIE_NAME = "authnest_access_token"

password_hasher = PasswordHasher()


def get_or_create_secret_key() -> str:
    environment_secret = os.getenv("AUTHNEST_SECRET_KEY")
    if environment_secret:
        return environment_secret

    if SECRET_FILE.exists():
        saved_secret = SECRET_FILE.read_text(encoding="utf-8").strip()
        if saved_secret:
            return saved_secret

    generated_secret = secrets.token_hex(64)
    SECRET_FILE.write_text(generated_secret, encoding="utf-8")
    return generated_secret


SECRET_KEY = get_or_create_secret_key()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password_hash, plain_password)
    except (VerificationError, InvalidHashError):
        return False


def create_access_token(user_id: int, email: str) -> str:
    issued_at = datetime.now(UTC)
    expires_at = issued_at + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    payload = {
        "sub": str(user_id),
        "email": email,
        "iat": issued_at,
        "exp": expires_at,
        "jti": secrets.token_urlsafe(16),
        "type": "access",
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any] | None:
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"require": ["sub", "exp", "iat", "type"]},
        )
    except InvalidTokenError:
        return None

    if payload.get("type") != "access":
        return None

    return payload


def cookie_secure_enabled() -> bool:
    return os.getenv("AUTHNEST_COOKIE_SECURE", "false").lower() == "true"
