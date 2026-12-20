from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User


USER_ID = UUID("11111111-1111-4111-8111-111111111111")


@pytest.fixture
def client(db):
    # Create a test user
    db.add(
        User(
            id=USER_ID,
            full_name="Test User",
            email="test@example.com",
        )
    )
    db.commit()

    # Override database dependency
    def override_get_db():
        yield db

    # Override authentication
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


def test_device_creation_and_retrieval(client):
    # Register a device
    response = client.post(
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

    assert response.status_code == 201

    device = response.json()

    assert device["device_name"] == "Dell Laptop"
    assert device["brand"] == "Dell"
    assert device["status"] == "registered"
    assert device["user_id"] == str(USER_ID)

    device_id = device["id"]

    # Retrieve all devices
    list_response = client.get("/api/v1/devices/")

    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    # Retrieve the registered device
    detail_response = client.get(f"/api/v1/devices/{device_id}")

    assert detail_response.status_code == 200
    assert detail_response.json()["device_name"] == "Dell Laptop"

def test_device_update(client):
    # Register device
    response = client.post(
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

    device_id = response.json()["id"]

    # Update device
    update_response = client.put(
        f"/api/v1/devices/{device_id}",
        json={
            "device_name": "Updated Dell Laptop",
            "category": "Laptop",
            "brand": "Dell",
            "model": "G15",
            "condition": "Good",
            "estimated_weight": 2.8,
        },
    )

    assert update_response.status_code == 200
    assert update_response.json()["device_name"] == "Updated Dell Laptop"
    assert update_response.json()["condition"] == "Good"


def test_device_deletion(client):
    # Register device
    response = client.post(
        "/api/v1/devices/",
        json={
            "device_name": "HP Laptop",
            "category": "Laptop",
            "brand": "HP",
            "model": "Pavilion",
            "condition": "Used",
            "estimated_weight": 2.0,
        },
    )

    device_id = response.json()["id"]

    # Delete device
    delete_response = client.delete(
        f"/api/v1/devices/{device_id}"
    )

    assert delete_response.status_code == 200

    # Confirm device no longer exists
    get_response = client.get(
        f"/api/v1/devices/{device_id}"
    )

    assert get_response.status_code == 404