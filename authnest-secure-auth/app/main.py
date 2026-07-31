from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Annotated

from fastapi import Cookie, Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from app import database
from app.schemas import (
    DashboardResponse,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    SignupRequest,
    UserResponse,
)
from app.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    COOKIE_NAME,
    cookie_secure_enabled,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


@asynccontextmanager
async def lifespan(_: FastAPI):
    database.initialize_database()
    yield


app = FastAPI(
    title="AuthNest Authentication API",
    description="Secure signup, login, JWT cookie, protected routes, and logout.",
    version="1.0.0",
    lifespan=lifespan,
)

app.mount(
    "/static",
    StaticFiles(directory=FRONTEND_DIR),
    name="static",
)


def set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        httponly=True,
        secure=cookie_secure_enabled(),
        samesite="strict",
        path="/",
    )


def clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        secure=cookie_secure_enabled(),
        httponly=True,
        samesite="strict",
    )


def user_from_token(token: str | None) -> dict | None:
    if not token:
        return None

    payload = decode_access_token(token)
    if payload is None:
        return None

    try:
        user_id = int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        return None

    return database.get_user_by_id(user_id)


async def require_current_user(
    authnest_access_token: Annotated[str | None, Cookie()] = None,
) -> dict:
    user = user_from_token(authnest_access_token)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session is missing or has expired. Please log in again.",
        )
    return user


@app.get("/", include_in_schema=False)
async def authentication_page() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/dashboard", include_in_schema=False, response_model=None)
async def protected_dashboard(
    request: Request,
) -> FileResponse | RedirectResponse:
    token = request.cookies.get(COOKIE_NAME)
    user = user_from_token(token)

    if user is None:
        response = RedirectResponse(
            url="/?reason=login_required",
            status_code=status.HTTP_303_SEE_OTHER,
        )
        clear_auth_cookie(response)
        return response

    return FileResponse(FRONTEND_DIR / "dashboard.html")


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    return {
        "status": "healthy",
        "service": "AuthNest API",
    }


@app.post(
    "/api/auth/signup",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def signup(payload: SignupRequest) -> MessageResponse:
    existing_user = database.get_user_by_email(payload.email)
    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    password_hash = hash_password(payload.password)

    try:
        database.create_user(
            full_name=payload.full_name,
            email=payload.email,
            password_hash=password_hash,
        )
    except Exception as error:
        if "UNIQUE constraint failed" in str(error):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            ) from error
        raise

    return MessageResponse(
        message="Account created successfully. You can now log in.",
    )


@app.post("/api/auth/login", response_model=LoginResponse)
async def login(
    payload: LoginRequest,
    response: Response,
) -> LoginResponse:
    user = database.get_user_by_email(payload.email)

    invalid_credentials = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Incorrect email or password.",
    )

    if user is None:
        raise invalid_credentials

    if not verify_password(payload.password, user["password_hash"]):
        raise invalid_credentials

    updated_user = database.record_login(user["id"])
    access_token = create_access_token(
        user_id=updated_user["id"],
        email=updated_user["email"],
    )
    set_auth_cookie(response, access_token)

    return LoginResponse(
        message="Login successful.",
        user=UserResponse(**database.public_user(updated_user)),
    )


@app.get("/api/auth/me", response_model=UserResponse)
async def current_user(
    user: Annotated[dict, Depends(require_current_user)],
) -> UserResponse:
    return UserResponse(**database.public_user(user))


@app.get("/api/dashboard", response_model=DashboardResponse)
async def dashboard_data(
    user: Annotated[dict, Depends(require_current_user)],
) -> DashboardResponse:
    created_at = datetime.fromisoformat(user["created_at"])
    account_age_days = max(
        0,
        (datetime.now(UTC) - created_at).days,
    )

    return DashboardResponse(
        user=UserResponse(**database.public_user(user)),
        account_status="Active",
        security={
            "password_storage": "Argon2 password hash",
            "authentication": "Signed JWT",
            "token_storage": "HttpOnly SameSite cookie",
        },
        summary={
            "registered_users": database.count_users(),
            "account_age_days": account_age_days,
            "session_minutes": ACCESS_TOKEN_EXPIRE_MINUTES,
        },
    )


@app.post("/api/auth/logout", response_model=MessageResponse)
async def logout(response: Response) -> MessageResponse:
    clear_auth_cookie(response)
    return MessageResponse(message="You have been logged out successfully.")
