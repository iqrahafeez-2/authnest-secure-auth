from pydantic import BaseModel, EmailStr, Field, field_validator


def validate_password_strength(password: str) -> str:
    problems: list[str] = []

    if len(password) < 8:
        problems.append("at least 8 characters")
    if not any(character.islower() for character in password):
        problems.append("one lowercase letter")
    if not any(character.isupper() for character in password):
        problems.append("one uppercase letter")
    if not any(character.isdigit() for character in password):
        problems.append("one number")

    if problems:
        raise ValueError("Password must contain " + ", ".join(problems) + ".")

    return password


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Full name must contain at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return validate_password_strength(value)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    created_at: str
    last_login_at: str | None = None


class MessageResponse(BaseModel):
    message: str


class LoginResponse(BaseModel):
    message: str
    user: UserResponse


class DashboardResponse(BaseModel):
    user: UserResponse
    account_status: str
    security: dict[str, str]
    summary: dict[str, str | int]
