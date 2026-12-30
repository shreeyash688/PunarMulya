from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.recycler import Recycler
from app.models.user import User

ALLOWED_RECYCLER_FIELDS = {
    "name",
    "address",
    "city",
    "state",
    "pincode",
    "contact_number",
    "email",
    "latitude",
    "longitude",
}
REQUIRED_NON_EMPTY_FIELDS = {"name", "address", "city", "state"}


def _require_admin(db: Session, admin_user_id: UUID) -> User:
    """Verify in the database that `admin_user_id` is an active administrator."""
    admin_user = (
        db.query(User)
        .filter(
            User.id == admin_user_id,
            User.is_active.is_(True),
            User.role == "admin",
        )
        .first()
    )
    if not admin_user:
        raise PermissionError("Administrator privileges required")
    return admin_user


def create_recycler(
    db: Session,
    recycler_data: dict,
    admin_user_id: UUID,
) -> Recycler:
    """
    Create a new recycler record (administrator only).

    New recyclers always start with `is_verified=False` until explicitly verified.
    """
    _require_admin(db, admin_user_id)

    if "is_verified" in recycler_data:
        raise ValueError("is_verified cannot be set during recycler creation")

    filtered_data = {
        key: value
        for key, value in recycler_data.items()
        if key in ALLOWED_RECYCLER_FIELDS
    }

    for field in REQUIRED_NON_EMPTY_FIELDS:
        val = filtered_data.get(field)
        if not isinstance(val, str) or not val.strip():
            raise ValueError(f"{field} is required and cannot be empty")
        filtered_data[field] = val.strip()

    new_recycler = Recycler(
        is_verified=False,
        **filtered_data,
    )

    try:
        db.add(new_recycler)
        db.commit()
        db.refresh(new_recycler)
    except SQLAlchemyError:
        db.rollback()
        raise

    return new_recycler
def register_shop_for_user(
    db: Session,
    shop_data: dict,
    user_id: UUID,
) -> Recycler:
    """
    Allow an active logged-in user to register their shop.
    New shop registrations require admin verification.
    """

    user = (
        db.query(User)
        .filter(
            User.id == user_id,
            User.is_active.is_(True),
        )
        .first()
    )

    if not user:
        raise PermissionError("Active user account required")

    filtered_data = {
        key: value
        for key, value in shop_data.items()
        if key in ALLOWED_RECYCLER_FIELDS
    }

    for field in REQUIRED_NON_EMPTY_FIELDS:
        value = filtered_data.get(field)

        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{field} is required and cannot be empty")

        filtered_data[field] = value.strip()

    new_shop = Recycler(
        owner_id=user_id,
        is_verified=False,
        **filtered_data,
    )

    try:
        db.add(new_shop)
        db.commit()
        db.refresh(new_shop)

    except SQLAlchemyError:
        db.rollback()
        raise

    return new_shop

def get_recycler_by_id(
    db: Session,
    recycler_id: UUID,
    include_unverified: bool = False,
    admin_user_id: UUID | None = None,
) -> Recycler | None:
    """
    Fetch a recycler by ID.

    Unverified recyclers are hidden unless `include_unverified=True` is requested
    by a verified administrator.
    """
    query = db.query(Recycler).filter(Recycler.id == recycler_id)

    if include_unverified:
        if admin_user_id is None:
            raise PermissionError("Administrator privileges required")
        _require_admin(db, admin_user_id)
    else:
        query = query.filter(Recycler.is_verified.is_(True))

    return query.first()


def get_all_recyclers(
    db: Session,
    include_unverified: bool = False,
    admin_user_id: UUID | None = None,
) -> list[Recycler]:
    """
    Return recyclers.

    Only verified recyclers are returned to public/ordinary users; administrators
    may pass `include_unverified=True` with `admin_user_id`.
    """
    query = db.query(Recycler)

    if include_unverified:
        if admin_user_id is None:
            raise PermissionError("Administrator privileges required")
        _require_admin(db, admin_user_id)
    else:
        query = query.filter(Recycler.is_verified.is_(True))

    return query.order_by(Recycler.name.asc()).all()


def get_verified_recyclers(db: Session) -> list[Recycler]:
    """Return all verified recyclers available to users."""
    return (
        db.query(Recycler)
        .filter(Recycler.is_verified.is_(True))
        .order_by(Recycler.name.asc())
        .all()
    )


def search_recyclers_by_city(db: Session, city: str) -> list[Recycler]:
    """Search verified recyclers by city name."""
    cleaned_city = city.strip() if isinstance(city, str) else ""
    if not cleaned_city:
        return []

    return (
        db.query(Recycler)
        .filter(
            Recycler.is_verified.is_(True),
            Recycler.city.ilike(f"%{cleaned_city}%"),
        )
        .order_by(Recycler.name.asc())
        .all()
    )


def update_recycler(
    db: Session,
    recycler_id: UUID,
    recycler_data: dict,
    admin_user_id: UUID,
) -> Recycler | None:
    """
    Update recycler details (administrator only).

    `is_verified` cannot be changed here; use `verify_recycler` instead.
    """
    _require_admin(db, admin_user_id)

    if "is_verified" in recycler_data:
        raise ValueError("is_verified cannot be modified via update_recycler")

    recycler = db.query(Recycler).filter(Recycler.id == recycler_id).first()
    if not recycler:
        return None

    for key, value in recycler_data.items():
        if key not in ALLOWED_RECYCLER_FIELDS:
            continue

        if key in REQUIRED_NON_EMPTY_FIELDS:
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"{key} cannot be empty")
            value = value.strip()

        setattr(recycler, key, value)

    try:
        db.commit()
        db.refresh(recycler)
    except SQLAlchemyError:
        db.rollback()
        raise

    return recycler


def verify_recycler(
    db: Session,
    recycler_id: UUID,
    admin_user_id: UUID,
    is_verified: bool = True,
) -> Recycler | None:
    """Verify or unverify a recycler (administrator only)."""
    _require_admin(db, admin_user_id)

    recycler = db.query(Recycler).filter(Recycler.id == recycler_id).first()
    if not recycler:
        return None

    recycler.is_verified = bool(is_verified)

    try:
        db.commit()
        db.refresh(recycler)
    except SQLAlchemyError:
        db.rollback()
        raise

    return recycler
def get_user_shop(db: Session, user_id: UUID) -> Recycler | None:
    """Return the shop registered by the logged-in user."""
    return (
        db.query(Recycler)
        .filter(Recycler.owner_id == user_id)
        .order_by(Recycler.created_at.desc())
        .first()
    )
