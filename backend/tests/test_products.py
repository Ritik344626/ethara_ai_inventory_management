def product_payload(**overrides):
    payload = {
        "name": "Wireless Keyboard",
        "sku": "KEY-001",
        "price": "49.99",
        "quantity_in_stock": 12,
    }
    payload.update(overrides)
    return payload


def test_product_crud_lifecycle(client) -> None:
    create_response = client.post("/api/v1/products", json=product_payload())
    assert create_response.status_code == 201

    created = create_response.json()
    assert created["name"] == "Wireless Keyboard"
    assert created["sku"] == "KEY-001"
    assert created["price"] == "49.99"
    assert created["quantity_in_stock"] == 12

    product_id = created["id"]

    list_response = client.get("/api/v1/products")
    assert list_response.status_code == 200
    assert [product["id"] for product in list_response.json()] == [product_id]

    get_response = client.get(f"/api/v1/products/{product_id}")
    assert get_response.status_code == 200
    assert get_response.json()["id"] == product_id

    update_response = client.put(
        f"/api/v1/products/{product_id}",
        json=product_payload(
            name="Mechanical Keyboard",
            sku="key-002",
            price="79.50",
            quantity_in_stock=5,
        ),
    )
    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Mechanical Keyboard"
    assert update_response.json()["sku"] == "KEY-002"
    assert update_response.json()["quantity_in_stock"] == 5

    delete_response = client.delete(f"/api/v1/products/{product_id}")
    assert delete_response.status_code == 204
    assert client.get(f"/api/v1/products/{product_id}").status_code == 404


def test_duplicate_sku_returns_conflict(client) -> None:
    assert client.post("/api/v1/products", json=product_payload()).status_code == 201

    response = client.post(
        "/api/v1/products",
        json=product_payload(name="Second Keyboard", sku="key-001"),
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "A product with this SKU already exists."


def test_negative_stock_is_rejected(client) -> None:
    response = client.post(
        "/api/v1/products",
        json=product_payload(quantity_in_stock=-1),
    )

    assert response.status_code == 422


def test_blank_product_name_is_rejected(client) -> None:
    response = client.post(
        "/api/v1/products",
        json=product_payload(name="  "),
    )

    assert response.status_code == 422


def test_missing_product_returns_not_found(client) -> None:
    response = client.get("/api/v1/products/999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Product not found."
