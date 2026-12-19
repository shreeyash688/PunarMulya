from uuid import UUID

from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.user import User


def get_user_by_id(db: Session, user_id: UUID) -> User | None:
    """Fetch a user profile by its verified Supabase user UUID."""
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_email(db: Session, email: str) -> User | None:
    """Fetch a user profile by normalized email address."""
    normalized_email = email.strip().lower()
    return db.query(User).filter(User.email == normalized_email).first()


def create_user_profile(
    db: Session,
    user_id: UUID,
    full_name: str,
    email: str,
) -> User:
    """
    Create a new user profile using verified Supabase JWT claims.

    `user_id` and `email` must come from verified Supabase authentication,
    never from untrusted frontend request payloads. Role is always initialized
    to `'user'`.
    """
    cleaned_name = full_name.strip()
    if not cleaned_name:
        raise ValueError("full_name cannot be empty")

    normalized_email = email.strip().lower()
    if not normalized_email:
        raise ValueError("email cannot be empty")

    if get_user_by_id(db, user_id) or get_user_by_email(db, normalized_email):
        raise ValueError("User profile already exists")

    new_user = User(
        id=user_id,
        full_name=cleaned_name,
        email=normalized_email,
        role="user",
        is_active=True,
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except IntegrityError as exc:
        db.rollback()
        raise ValueError("User profile already exists") from exc
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_user


def update_user_profile(
    db: Session,
    user_id: UUID,
    full_name: str,
) -> User | None:
    """
    Allow an active user to update their own profile name.

    Role, active status, and email cannot be modified through this function.
    """
    user = get_user_by_id(db, user_id)
    if not user:
        return None

    if not user.is_active:
        raise PermissionError("Inactive user account cannot be updated")

    cleaned_name = full_name.strip()
    if not cleaned_name:
        raise ValueError("full_name cannot be empty")

    user.full_name = cleaned_name

    try:
        db.commit()
        db.refresh(user)
    except SQLAlchemyError:
        db.rollback()
        raise

    return user
