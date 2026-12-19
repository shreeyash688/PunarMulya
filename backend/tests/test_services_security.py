import os
import uuid

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.connection import Base
import app.models  # noqa: F401 - register all SQLAlchemy models with Base
from app.models.user import User
from app.services import (
    device_service,
    material_estimate_service,
    recycler_service,
    recycling_record_service,
    scan_image_service,
    scan_service,
    user_service,
)


@pytest.fixture()
def db():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


def _create_admin(db, email="admin@punarmulya.local") -> User:
    admin = User(
        id=uuid.uuid4(),
        full_name="Admin User",
        email=email,
        role="admin",
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


def _create_recycler_user(db, email="recycler@punarmulya.local") -> User:
    recycler_user = User(
        id=uuid.uuid4(),
        full_name="Recycler Operator",
        email=email,
        role="recycler",
        is_active=True,
    )
    db.add(recycler_user)
    db.commit()
    db.refresh(recycler_user)
    return recycler_user


# ---------------------------------------------------------------------------
# 1. User Service Tests
# ---------------------------------------------------------------------------

def test_user_profile_creation_prevents_duplicates_and_hardcodes_role(db):
    uid = uuid.uuid4()
    user = user_service.create_user_profile(db, uid, "Alice", "Alice@Example.com")
    assert user.role == "user"
    assert user.is_active is True
    assert user.email == "alice@example.com"

    with pytest.raises(ValueError, match="already exists"):
        user_service.create_user_profile(db, uid, "Alice", "alice@example.com")

    with pytest.raises(ValueError, match="already exists"):
        user_service.create_user_profile(db, uuid.uuid4(), "Bob", "ALICE@example.com")


def test_user_profile_update_only_changes_full_name(db):
    uid = uuid.uuid4()
    user_service.create_user_profile(db, uid, "Alice", "alice@example.com")
    updated = user_service.update_user_profile(db, uid, "Alice Updated")
    assert updated.full_name == "Alice Updated"
    assert updated.role == "user"


# ---------------------------------------------------------------------------
# 2. Device Service Tests
# ---------------------------------------------------------------------------

def test_device_ownership_and_update_restrictions(db):
    u1 = user_service.create_user_profile(db, uuid.uuid4(), "User One", "u1@test.com")
    u2 = user_service.create_user_profile(db, uuid.uuid4(), "User Two", "u2@test.com")

    dev = device_service.create_device(
        db,
        u1.id,
        {
            "device_name": "Old Laptop",
            "category": "Laptop",
            "condition": "broken",
            "estimated_weight": 2.1,
        },
    )
    assert dev.user_id == u1.id
    assert dev.status == "registered"

    # Other user cannot access, update, or delete
    assert device_service.get_device_by_id(db, dev.id, u2.id) is None
    assert device_service.get_user_devices(db, u2.id) == []
    assert device_service.update_device(db, dev.id, u2.id, {"device_name": "Hacked"}) is None
    assert device_service.delete_device(db, dev.id, u2.id) is False

    # Cannot change user_id via update or create
    with pytest.raises(ValueError, match="user_id"):
        device_service.update_device(db, dev.id, u1.id, {"user_id": u2.id})

    with pytest.raises(ValueError, match="user_id"):
        device_service.create_device(
            db,
            u1.id,
            {
                "user_id": u2.id,
                "device_name": "Phone",
                "category": "Mobile",
                "condition": "working",
            },
        )


# ---------------------------------------------------------------------------
# 3. Scan Service Tests
# ---------------------------------------------------------------------------

def test_scan_ownership_and_ai_result_protection(db):
    u1 = user_service.create_user_profile(db, uuid.uuid4(), "User One", "u1@test.com")
    u2 = user_service.create_user_profile(db, uuid.uuid4(), "User Two", "u2@test.com")
    dev = device_service.create_device(
        db, u1.id, {"device_name": "Phone", "category": "Mobile", "condition": "broken"}
    )

    # Other user cannot create scan on u1's device
    assert scan_service.create_scan(db, dev.id, u2.id) is None

    scan = scan_service.create_scan(db, dev.id, u1.id)
    assert scan is not None
    assert scan.scan_status == "pending"

    # Other user cannot read scan
    assert scan_service.get_scan_by_id(db, scan.id, u2.id) is None
    assert scan_service.get_device_scans(db, dev.id, u2.id) == []

    # Ordinary user cannot forge AI scan results or mark failed
    with pytest.raises(PermissionError):
        scan_service.update_scan_results(
            db, scan.id, {"gold": 999}, "yolov8n", user_id=u1.id, is_system=False
        )

    with pytest.raises(PermissionError):
        scan_service.mark_scan_failed(
            db, scan.id, "forged error", user_id=u1.id, is_system=False
        )

    # System pipeline can update results once
    completed = scan_service.update_scan_results(
        db, scan.id, {"detections": [{"label": "pcb"}]}, "yolov8n-v1", is_system=True
    )
    assert completed.scan_status == "completed"

    # Completed scan cannot be overwritten or marked failed
    with pytest.raises(ValueError):
        scan_service.update_scan_results(
            db, scan.id, {"detections": []}, "yolov8n-v2", is_system=True
        )
    with pytest.raises(ValueError):
        scan_service.mark_scan_failed(db, scan.id, "late error", is_system=True)


# ---------------------------------------------------------------------------
# 4. Scan Image Service Tests
# ---------------------------------------------------------------------------

def test_scan_image_ownership_and_url_validation(db):
    u1 = user_service.create_user_profile(db, uuid.uuid4(), "User One", "u1@test.com")
    u2 = user_service.create_user_profile(db, uuid.uuid4(), "User Two", "u2@test.com")
    dev = device_service.create_device(
        db, u1.id, {"device_name": "Phone", "category": "Mobile", "condition": "broken"}
    )
    scan = scan_service.create_scan(db, dev.id, u1.id)

    # Other user cannot attach image
    assert (
        scan_image_service.create_scan_image(
            db, scan.id, u2.id, "https://xyz.supabase.co/storage/v1/object/img.jpg"
        )
        is None
    )

    # Reject base64 data URI (must be in Supabase Storage, not PostgreSQL)
    with pytest.raises(ValueError, match="HTTP\\(S\\) URL"):
        scan_image_service.create_scan_image(
            db, scan.id, u1.id, "data:image/png;base64,iVBORw0KGgo="
        )

    img = scan_image_service.create_scan_image(
        db,
        scan.id,
        u1.id,
        "https://xyz.supabase.co/storage/v1/object/public/scans/pcb.jpg",
        "pcb.jpg",
    )
    assert img is not None

    # Other user cannot view or delete image
    assert scan_image_service.get_scan_images(db, scan.id, u2.id) == []
    assert scan_image_service.delete_scan_image(db, img.id, u2.id) is False
    assert scan_image_service.delete_scan_image(db, img.id, u1.id) is True


# ---------------------------------------------------------------------------
# 5. Material Estimate Service Tests
# ---------------------------------------------------------------------------

def test_material_estimate_protection_and_validation(db):
    u1 = user_service.create_user_profile(db, uuid.uuid4(), "User One", "u1@test.com")
    u2 = user_service.create_user_profile(db, uuid.uuid4(), "User Two", "u2@test.com")
    dev = device_service.create_device(
        db, u1.id, {"device_name": "Laptop", "category": "Laptop", "condition": "broken"}
    )
    scan = scan_service.create_scan(db, dev.id, u1.id)

    # Frontend user cannot submit arbitrary estimates
    with pytest.raises(PermissionError):
        material_estimate_service.create_material_estimate(
            db,
            scan.id,
            {"material_name": "Gold", "estimated_quantity": 100.0},
            user_id=u1.id,
            is_system=False,
        )

    # Validation checks
    with pytest.raises(ValueError, match="quantity_unit"):
        material_estimate_service.create_material_estimate(
            db,
            scan.id,
            {"material_name": "Copper", "quantity_unit": "buckets"},
            is_system=True,
        )

    with pytest.raises(ValueError, match="recovery_efficiency"):
        material_estimate_service.create_material_estimate(
            db,
            scan.id,
            {"material_name": "Copper", "recovery_efficiency": 150.0},
            is_system=True,
        )

    est = material_estimate_service.create_material_estimate(
        db,
        scan.id,
        {
            "material_name": "Copper",
            "estimated_quantity": 0.25,
            "quantity_unit": "kg",
            "recovery_efficiency": 85.0,
            "estimated_value": 180.0,
            "currency": "INR",
        },
        is_system=True,
    )
    assert est is not None

    # Only scan owner can read estimates
    assert material_estimate_service.get_scan_estimates(db, scan.id, u1.id) == [est]
    assert material_estimate_service.get_scan_estimates(db, scan.id, u2.id) == []
    assert material_estimate_service.get_material_estimate_by_id(db, est.id, u2.id) is None

    # User cannot delete AI estimate
    with pytest.raises(PermissionError):
        material_estimate_service.delete_material_estimate(
            db, est.id, user_id=u1.id, is_system=False
        )


# ---------------------------------------------------------------------------
# 6. Recycler Service Tests
# ---------------------------------------------------------------------------

def test_recycler_admin_controls_and_verified_visibility(db):
    admin = _create_admin(db)
    user = user_service.create_user_profile(db, uuid.uuid4(), "Regular", "reg@test.com")

    recycler_payload = {
        "name": "GreenCycle",
        "address": "12 Eco Road",
        "city": "Pune",
        "state": "MH",
        "email": "greencycle@test.com",
    }

    # Ordinary user cannot create recycler
    with pytest.raises(PermissionError):
        recycler_service.create_recycler(db, recycler_payload, admin_user_id=user.id)

    # Admin creates recycler (starts unverified)
    rec = recycler_service.create_recycler(db, recycler_payload, admin_user_id=admin.id)
    assert rec.is_verified is False

    # Unverified recycler is hidden from public listing & city search
    assert recycler_service.get_all_recyclers(db) == []
    assert recycler_service.search_recyclers_by_city(db, "Pune") == []
    assert recycler_service.get_recycler_by_id(db, rec.id) is None

    # Ordinary user cannot verify or update recycler
    with pytest.raises(PermissionError):
        recycler_service.verify_recycler(db, rec.id, admin_user_id=user.id, is_verified=True)
    with pytest.raises(PermissionError):
        recycler_service.update_recycler(db, rec.id, {"city": "Mumbai"}, admin_user_id=user.id)

    # Admin cannot bypass verify_recycler via update_recycler
    with pytest.raises(ValueError, match="is_verified"):
        recycler_service.update_recycler(
            db, rec.id, {"is_verified": True}, admin_user_id=admin.id
        )

    # Admin verifies recycler -> now visible
    verified = recycler_service.verify_recycler(db, rec.id, admin_user_id=admin.id)
    assert verified.is_verified is True
    assert len(recycler_service.search_recyclers_by_city(db, "pune")) == 1


# ---------------------------------------------------------------------------
# 7. Recycling Record Service Tests
# ---------------------------------------------------------------------------

def test_recycling_record_ownership_and_status_authorization(db):
    admin = _create_admin(db)
    recycler_user = _create_recycler_user(db, email="ops@ecorecycler.com")
    other_recycler_user = _create_recycler_user(db, email="other@ecorecycler.com")
    u1 = user_service.create_user_profile(db, uuid.uuid4(), "User One", "u1@test.com")
    u2 = user_service.create_user_profile(db, uuid.uuid4(), "User Two", "u2@test.com")

    unverified_rec = recycler_service.create_recycler(
        db,
        {
            "name": "Unverified",
            "address": "1 Main",
            "city": "Delhi",
            "state": "DL",
        },
        admin_user_id=admin.id,
    )
    verified_rec = recycler_service.create_recycler(
        db,
        {
            "name": "EcoRecycler",
            "address": "2 Main",
            "city": "Pune",
            "state": "MH",
            "email": "ops@ecorecycler.com",
        },
        admin_user_id=admin.id,
    )
    recycler_service.verify_recycler(db, verified_rec.id, admin_user_id=admin.id)

    dev = device_service.create_device(
        db, u1.id, {"device_name": "Monitor", "category": "Display", "condition": "broken"}
    )

    # Other user cannot create record for u1's device
    assert (
        recycling_record_service.create_recycling_record(
            db, u2.id, {"device_id": dev.id, "recycler_id": verified_rec.id}
        )
        is None
    )

    # Cannot hand over to unverified or nonexistent recycler
    with pytest.raises(ValueError, match="not verified"):
        recycling_record_service.create_recycling_record(
            db, u1.id, {"device_id": dev.id, "recycler_id": unverified_rec.id}
        )

    record = recycling_record_service.create_recycling_record(
        db, u1.id, {"device_id": dev.id, "recycler_id": verified_rec.id}
    )
    assert record.recycling_status == "pending"

    # Other user cannot view record
    assert recycling_record_service.get_recycling_record_by_id(db, record.id, u2.id) is None

    # Ordinary user cannot confirm/update recycling status
    with pytest.raises(PermissionError):
        recycling_record_service.update_recycling_status(
            db, record.id, "recycled", actor_user_id=u1.id
        )

    # Unrelated recycler cannot update another recycler's record
    with pytest.raises(PermissionError):
        recycling_record_service.update_recycling_status(
            db, record.id, "collected", actor_user_id=other_recycler_user.id
        )

    # Assigned verified recycler can update status to collected
    updated = recycling_record_service.update_recycling_status(
        db, record.id, "collected", actor_user_id=recycler_user.id
    )
    assert updated.recycling_status == "collected"

    # Certificate URL rejected for non-HTTPS or non-recycled status
    with pytest.raises(ValueError, match="recycled"):
        recycling_record_service.update_recycling_status(
            db,
            record.id,
            "processing",
            actor_user_id=admin.id,
            certificate_url="https://xyz.supabase.co/certs/c1.pdf",
        )

    with pytest.raises(ValueError, match="HTTPS"):
        recycling_record_service.update_recycling_status(
            db,
            record.id,
            "recycled",
            actor_user_id=admin.id,
            certificate_url="javascript:alert(1)",
        )

    # Admin can mark recycled with valid HTTPS certificate URL
    final = recycling_record_service.update_recycling_status(
        db,
        record.id,
        "recycled",
        actor_user_id=admin.id,
        certificate_url="https://xyz.supabase.co/storage/v1/object/certs/c1.pdf",
    )
    assert final.recycling_status == "recycled"
    assert final.certificate_url.startswith("https://")
