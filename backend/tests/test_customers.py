def customer_payload(**overrides):
    payload = {
        "full_name": "Riya Sharma",
        "email": "RIYA@example.com",
        "phone_number": "+91 98765 43210",
    }
    payload.update(overrides)
    return payload


def test_customer_crud_lifecycle(client) -> None:
    create_response = client.post("/api/v1/customers", json=customer_payload())
    assert create_response.status_code == 201

    created = create_response.json()
    assert created["full_name"] == "Riya Sharma"
    assert created["email"] == "riya@example.com"
    assert created["phone_number"] == "+91 98765 43210"

    customer_id = created["id"]

    list_response = client.get("/api/v1/customers")
    assert list_response.status_code == 200
    assert [customer["id"] for customer in list_response.json()] == [customer_id]

    get_response = client.get(f"/api/v1/customers/{customer_id}")
    assert get_response.status_code == 200
    assert get_response.json()["id"] == customer_id

    delete_response = client.delete(f"/api/v1/customers/{customer_id}")
    assert delete_response.status_code == 204
    assert client.get(f"/api/v1/customers/{customer_id}").status_code == 404


def test_duplicate_email_returns_conflict(client) -> None:
    assert client.post("/api/v1/customers", json=customer_payload()).status_code == 201

    response = client.post(
        "/api/v1/customers",
        json=customer_payload(full_name="Another Customer", email="riya@example.com"),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "A customer with this email already exists."


def test_invalid_email_is_rejected(client) -> None:
    response = client.post(
        "/api/v1/customers",
        json=customer_payload(email="not-an-email"),
    )

    assert response.status_code == 422


def test_blank_customer_name_is_rejected(client) -> None:
    response = client.post(
        "/api/v1/customers",
        json=customer_payload(full_name="  "),
    )

    assert response.status_code == 422


def test_missing_customer_returns_not_found(client) -> None:
    response = client.get("/api/v1/customers/999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Customer not found."
