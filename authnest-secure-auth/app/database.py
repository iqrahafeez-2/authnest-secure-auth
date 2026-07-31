import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

DATABASE_PATH = Path(__file__).resolve().parent.parent / "authnest.db"


def utc_now_text() -> str:
    return datetime.now(UTC).isoformat()


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database() -> None:
    with get_connection() as connection:
        connection.execute(
            '''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                last_login_at TEXT
            )
            '''
        )


def public_user(user: dict[str, Any] | sqlite3.Row) -> dict[str, Any]:
    data = dict(user)
    data.pop("password_hash", None)
    return data


def get_user_by_email(email: str) -> dict[str, Any] | None:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = ? COLLATE NOCASE",
            (email,),
        ).fetchone()
        return dict(row) if row else None


def get_user_by_id(user_id: int) -> dict[str, Any] | None:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
        return dict(row) if row else None


def create_user(
    full_name: str,
    email: str,
    password_hash: str,
) -> dict[str, Any]:
    created_at = utc_now_text()

    with get_connection() as connection:
        cursor = connection.execute(
            '''
            INSERT INTO users (
                full_name,
                email,
                password_hash,
                created_at,
                last_login_at
            )
            VALUES (?, ?, ?, ?, NULL)
            ''',
            (full_name, email, password_hash, created_at),
        )
        user_id = cursor.lastrowid

    user = get_user_by_id(user_id)
    if user is None:
        raise RuntimeError("The account was created but could not be retrieved.")
    return user


def record_login(user_id: int) -> dict[str, Any]:
    last_login_at = utc_now_text()

    with get_connection() as connection:
        connection.execute(
            "UPDATE users SET last_login_at = ? WHERE id = ?",
            (last_login_at, user_id),
        )

    user = get_user_by_id(user_id)
    if user is None:
        raise RuntimeError("The account could not be retrieved after login.")
    return user


def count_users() -> int:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT COUNT(*) AS count FROM users"
        ).fetchone()
        return int(row["count"])
