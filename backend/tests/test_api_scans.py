
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.models.device import Device


USER_ID = UUID("11111111-1111-4111-8111-111111111111")


@pytest.fixture
def client(db):
    db.add(
        User(
            id=USER_ID,
            full_name="Test User",
            email="test@example.com",
        )
    )
    db.commit()

    def override_get_db():
        yield db

    def override_get_current_user():
        return {
            "id": str(USER_ID),
            "email": "test@example.com",
        }

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.pop(get_db, None)
    app.dependency_overrides.pop(get_current_user, None)


def test_scan_creation_and_retrieval(client):
    # Register a device
    device_response = client.post(
        "/api/v1/devices/",
        json={
            "device_name": "Dell Laptop",
            "category": "Laptop",
            "brand": "Dell",
            "model": "G15",
            "condition": "Used",
            "estimated_weight": 2.5,
        },
    )

    assert device_response.status_code == 201
    device_id = device_response.json()["id"]

    # Create a scan
    scan_response = client.post(
        "/api/v1/scans/",
        json={"device_id": device_id},
    )

    assert scan_response.status_code == 201

    scan = scan_response.json()

    assert scan["device_id"] == device_id
    assert scan["scan_status"] == "pending"
    assert scan["detection_results"] is None

    scan_id = scan["id"]

    # Retrieve scan history
    history_response = client.get("/api/v1/scans/")

    assert history_response.status_code == 200
    assert len(history_response.json()) == 1

    # Retrieve individual scan
    detail_response = client.get(f"/api/v1/scans/{scan_id}")

    assert detail_response.status_code == 200
    assert detail_response.json()["id"] == scan_id


def test_scan_rejects_another_users_device(client, db):
    # Create another user
    other_user_id = uuid4()

    other_user = User(
        id=other_user_id,
        full_name="Other User",
        email="other@example.com",
    )

    db.add(other_user)
    db.flush()

    # Create another user's device
    other_device = Device(
        user_id=other_user_id,
        device_name="Other Laptop",
        category="Laptop",
        condition="Used",
    )

    db.add(other_device)
    db.commit()

    # Current user attempts to scan another user's device
    response = client.post(
        "/api/v1/scans/",
        json={"device_id": str(other_device.id)},
    )

    assert response.status_code == 404
