from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError

from app.db.session import DatabaseSession
from app.models.customer import Customer
from app.schemas.customer import CustomerCreate, CustomerResponse

router = APIRouter(prefix="/customers", tags=["customers"])


async def get_customer_or_404(customer_id: int, session: DatabaseSession) -> Customer:
    customer = await session.get(Customer, customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found.",
        )
    return customer


async def commit_customer(session: DatabaseSession, customer: Customer) -> Customer:
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A customer with this email already exists.",
        ) from error

    await session.refresh(customer)
    return customer


@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
async def create_customer(payload: CustomerCreate, session: DatabaseSession) -> Customer:
    customer = Customer(**payload.model_dump())
    session.add(customer)
    return await commit_customer(session, customer)


@router.get("", response_model=list[CustomerResponse])
async def list_customers(
    session: DatabaseSession,
    search: str | None = Query(default=None, max_length=150),
) -> list[Customer]:
    statement = select(Customer).order_by(Customer.created_at.desc(), Customer.id.desc())

    if search and (term := search.strip()):
        pattern = f"%{term}%"
        statement = statement.where(
            or_(
                Customer.full_name.ilike(pattern),
                Customer.email.ilike(pattern),
                Customer.phone_number.ilike(pattern),
            )
        )

    result = await session.scalars(statement)
    return list(result.all())


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(customer_id: int, session: DatabaseSession) -> Customer:
    return await get_customer_or_404(customer_id, session)


@router.delete("/{customer_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_customer(customer_id: int, session: DatabaseSession) -> Response:
    customer = await get_customer_or_404(customer_id, session)
    await session.delete(customer)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Customer cannot be deleted because they have orders.",
        ) from error
    return Response(status_code=status.HTTP_204_NO_CONTENT)
