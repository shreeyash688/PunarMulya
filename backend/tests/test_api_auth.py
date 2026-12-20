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