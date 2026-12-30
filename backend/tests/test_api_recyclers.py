from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.services.recycler_service import register_shop_for_user


USER_ID = UUID("11111111-1111-4111-8111-111111111111")
OTHER_USER_ID = UUID("22222222-2222-4222-8222-222222222222")


@pytest.fixture
def client(db):
    db.add_all([
        User(
            id=USER_ID,
            full_name="Shop Owner",
            email="owner@test.com",
        ),
        User(
            id=OTHER_USER_ID,
            full_name="Other User",
            email="other@test.com",
        ),
    ])
    db.commit()

    authenticated_user = {"id": str(USER_ID)}

    def override_get_db():
        yield db

    def override_get_current_user():
        return authenticated_user

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as test_client:
        yield test_client, authenticated_user

    app.dependency_overrides.pop(get_db, None)
    app.dependency_overrides.pop(get_current_user, None)


def test_user_can_view_own_shop_and_other_user_cannot(client, db):
    test_client, authenticated_user = client

    shop = register_shop_for_user(
        db=db,
        user_id=USER_ID,
        shop_data={
            "name": "My Green Recycling Shop",
            "address": "12 Eco Road",
            "city": "Pune",
            "state": "Maharashtra",
            "pincode": "411001",
            "contact_number": "9876543210",
            "email": "myshop@test.com",
        },
    )

    # Shop owner can view their own shop.
    response = test_client.get("/api/v1/recyclers/my-shop")

    assert response.status_code == 200
    assert response.json()["id"] == str(shop.id)

    # Another user cannot view the first user's shop.
    authenticated_user["id"] = str(OTHER_USER_ID)

    response = test_client.get("/api/v1/recyclers/my-shop")

    assert response.status_code == 404
    assert response.json()["detail"] == "You have not registered a shop yet"