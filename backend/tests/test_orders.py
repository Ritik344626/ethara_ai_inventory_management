def product_payload(**overrides):
    payload = {
        "name": "Wireless Keyboard",
        "sku": "KEY-ORDER-001",
        "price": "49.99",
        "quantity_in_stock": 12,
    }
    payload.update(overrides)
    return payload


def customer_payload(**overrides):
    payload = {
        "full_name": "Riya Sharma",
        "email": "order-customer@example.com",
        "phone_number": "+91 98765 43210",
    }
    payload.update(overrides)
    return payload


def create_product(client, **overrides):
    response = client.post("/api/v1/products", json=product_payload(**overrides))
    assert response.status_code == 201
    return response.json()


def create_customer(client, **overrides):
    response = client.post("/api/v1/customers", json=customer_payload(**overrides))
    assert response.status_code == 201
    return response.json()


def test_create_order_calculates_total_and_reduces_stock(client) -> None:
    customer = create_customer(client)
    keyboard = create_product(client)
    mouse = create_product(
        client,
        name="Wireless Mouse",
        sku="MOUSE-ORDER-001",
        price="25.50",
        quantity_in_stock=4,
    )

    response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {"product_id": keyboard["id"], "quantity": 2},
                {"product_id": mouse["id"], "quantity": 1},
            ],
        },
    )

    assert response.status_code == 201
    order = response.json()
    assert order["customer"]["full_name"] == "Riya Sharma"
    assert order["total_amount"] == "125.48"
    assert len(order["items"]) == 2
    assert order["items"][0]["line_total"] in {"99.98", "25.50"}

    keyboard_response = client.get(f"/api/v1/products/{keyboard['id']}")
    mouse_response = client.get(f"/api/v1/products/{mouse['id']}")
    assert keyboard_response.json()["quantity_in_stock"] == 10
    assert mouse_response.json()["quantity_in_stock"] == 3


def test_order_creation_rejects_insufficient_stock(client) -> None:
    customer = create_customer(client)
    product = create_product(client, quantity_in_stock=1)

    response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 2}],
        },
    )

    assert response.status_code == 409
    assert "Insufficient stock" in response.json()["detail"]
    assert client.get(f"/api/v1/products/{product['id']}").json()["quantity_in_stock"] == 1


def test_order_requires_existing_customer_and_product(client) -> None:
    product = create_product(client)

    missing_customer_response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": 999,
            "items": [{"product_id": product["id"], "quantity": 1}],
        },
    )
    assert missing_customer_response.status_code == 404
    assert missing_customer_response.json()["detail"] == "Customer not found."

    customer = create_customer(client)
    missing_product_response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": 999, "quantity": 1}],
        },
    )
    assert missing_product_response.status_code == 404
    assert missing_product_response.json()["detail"] == "Product not found: 999."


def test_delete_order_restores_stock(client) -> None:
    customer = create_customer(client)
    product = create_product(client, quantity_in_stock=5)
    create_response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 3}],
        },
    )
    assert create_response.status_code == 201
    order_id = create_response.json()["id"]
    assert client.get(f"/api/v1/products/{product['id']}").json()["quantity_in_stock"] == 2

    delete_response = client.delete(f"/api/v1/orders/{order_id}")

    assert delete_response.status_code == 204
    assert client.get(f"/api/v1/products/{product['id']}").json()["quantity_in_stock"] == 5
    assert client.get(f"/api/v1/orders/{order_id}").status_code == 404


def test_duplicate_order_products_are_rejected(client) -> None:
    customer = create_customer(client)
    product = create_product(client)

    response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {"product_id": product["id"], "quantity": 1},
                {"product_id": product["id"], "quantity": 1},
            ],
        },
    )

    assert response.status_code == 422


def test_customer_and_product_with_orders_cannot_be_deleted(client) -> None:
    customer = create_customer(client)
    product = create_product(client, quantity_in_stock=5)
    create_response = client.post(
        "/api/v1/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 1}],
        },
    )
    assert create_response.status_code == 201

    customer_delete_response = client.delete(f"/api/v1/customers/{customer['id']}")
    product_delete_response = client.delete(f"/api/v1/products/{product['id']}")

    assert customer_delete_response.status_code == 409
    assert customer_delete_response.json()["detail"] == (
        "Customer cannot be deleted because they have orders."
    )
    assert product_delete_response.status_code == 409
    assert product_delete_response.json()["detail"] == (
        "Product cannot be deleted because it is used in an order."
    )
