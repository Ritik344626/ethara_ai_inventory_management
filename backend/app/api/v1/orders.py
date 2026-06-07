from decimal import Decimal

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.session import DatabaseSession
from app.models.customer import Customer
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderResponse

router = APIRouter(prefix="/orders", tags=["orders"])


def order_detail_options():
    return (
        selectinload(Order.customer),
        selectinload(Order.items).selectinload(OrderItem.product),
    )


async def get_order_or_404(order_id: int, session: DatabaseSession) -> Order:
    statement = (
        select(Order)
        .where(Order.id == order_id)
        .options(*order_detail_options())
    )
    order = await session.scalar(statement)
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )
    return order


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_order(payload: OrderCreate, session: DatabaseSession) -> Order:
    customer = await session.get(Customer, payload.customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found.",
        )

    product_ids = [item.product_id for item in payload.items]
    product_statement = (
        select(Product)
        .where(Product.id.in_(product_ids))
        .with_for_update()
    )
    products = {product.id: product for product in await session.scalars(product_statement)}

    missing_product_ids = sorted(set(product_ids) - set(products))
    if missing_product_ids:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product not found: {missing_product_ids[0]}.",
        )

    order_items: list[OrderItem] = []
    total_amount = Decimal("0.00")

    for item in payload.items:
        product = products[item.product_id]
        if product.quantity_in_stock < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Insufficient stock for {product.name}. "
                    f"Available: {product.quantity_in_stock}, requested: {item.quantity}."
                ),
            )

        line_total = product.price * item.quantity
        total_amount += line_total
        product.quantity_in_stock -= item.quantity
        order_items.append(
            OrderItem(
                product_id=product.id,
                quantity=item.quantity,
                unit_price=product.price,
                line_total=line_total,
            )
        )

    order = Order(
        customer_id=payload.customer_id,
        total_amount=total_amount,
        items=order_items,
    )
    session.add(order)
    await session.commit()

    return await get_order_or_404(order.id, session)


@router.get("", response_model=list[OrderResponse])
async def list_orders(session: DatabaseSession) -> list[Order]:
    statement = (
        select(Order)
        .options(*order_detail_options())
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    result = await session.scalars(statement)
    return list(result.all())


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(order_id: int, session: DatabaseSession) -> Order:
    return await get_order_or_404(order_id, session)


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_order(order_id: int, session: DatabaseSession) -> Response:
    order = await get_order_or_404(order_id, session)
    product_ids = [item.product_id for item in order.items]
    product_statement = (
        select(Product)
        .where(Product.id.in_(product_ids))
        .with_for_update()
    )
    products = {product.id: product for product in await session.scalars(product_statement)}

    for item in order.items:
        product = products.get(item.product_id)
        if product is not None:
            product.quantity_in_stock += item.quantity

    await session.delete(order)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
