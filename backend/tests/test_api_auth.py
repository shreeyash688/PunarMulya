from types import SimpleNamespace

from app.database.connection import get_db
import app.api.v1.api as auth_api
import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.core import security

client = TestClient(app)


class MockAsyncClient:
    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        pass

    async def get(self, url, headers):
        return httpx.Response(
            401,
            json={"message": "Invalid token"},
            request=httpx.Request("GET", url),
        )


class ValidMockAsyncClient:
    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        pass

    async def get(self, url, headers):
        return httpx.Response(
            200,
            json={
                "id": "12345",
                "email": "test@example.com",
            },
            request=httpx.Request("GET", url),
        )


def test_auth_me_without_token(monkeypatch):
    monkeypatch.setattr(
        security,
        "SUPABASE_URL",
        "https://example.supabase.co",
    )
    monkeypatch.setattr(security, "SUPABASE_ANON_KEY", "test-key")

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_auth_me_with_invalid_token(monkeypatch):
    monkeypatch.setattr(
        security,
        "SUPABASE_URL",
        "https://example.supabase.co",
    )
    monkeypatch.setattr(security, "SUPABASE_ANON_KEY", "test-key")
    monkeypatch.setattr(security.httpx, "AsyncClient", MockAsyncClient)

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401


def test_auth_me_with_valid_token(monkeypatch):
    monkeypatch.setattr(
        security,
        "SUPABASE_URL",
        "https://example.supabase.co",
    )
    monkeypatch.setattr(security, "SUPABASE_ANON_KEY", "test-key")
    monkeypatch.setattr(
        security.httpx,
        "AsyncClient",
        ValidMockAsyncClient,
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer valid-token"},
    )

    assert response.status_code == 200
    assert response.json()["user"]["email"] == "test@example.com"
    def test_register_user_sends_otp(db, monkeypatch):
     app.dependency_overrides[get_db] = lambda: db

    monkeypatch.setattr(
        auth_api,
        "create_otp",
        lambda db, email: "123456",
    )

    monkeypatch.setattr(
        auth_api,
        "send_otp_email",
        lambda recipient_email, otp: True,
    )

    try:
        response = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Test User",
                "email": "test@example.com",
                "password": "password123",
            },
        )

        assert response.status_code == 202
        assert response.json()["email"] == "test@example.com"

    finally:
        app.dependency_overrides.clear()


def test_verify_registration_otp(db, monkeypatch):
    app.dependency_overrides[get_db] = lambda: db

    monkeypatch.setattr(
        auth_api,
        "verify_otp",
        lambda **kwargs: True,
    )

    monkeypatch.setattr(
        auth_api,
        "create_verified_supabase_user",
        lambda email, password, full_name: SimpleNamespace(
            id="test-user-123"
        ),
    )

    monkeypatch.setattr(
        auth_api,
        "delete_otp",
        lambda db, email: None,
    )

    try:
        response = client.post(
            "/api/v1/auth/verify-otp",
            json={
                "full_name": "Test User",
                "email": "test@example.com",
                "password": "password123",
                "otp": "123456",
            },
        )

        assert response.status_code == 201
        assert response.json()["user_id"] == "test-user-123"

    finally:
        app.dependency_overrides.clear()