from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError

from app.db.session import DatabaseSession
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate

router = APIRouter(prefix="/products", tags=["products"])


async def get_product_or_404(product_id: int, session: DatabaseSession) -> Product:
    product = await session.get(Product, product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )
    return product


async def commit_product(session: DatabaseSession, product: Product) -> Product:
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A product with this SKU already exists.",
        ) from error

    await session.refresh(product)
    return product


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(payload: ProductCreate, session: DatabaseSession) -> Product:
    product = Product(**payload.model_dump())
    session.add(product)
    return await commit_product(session, product)


@router.get("", response_model=list[ProductResponse])
async def list_products(
    session: DatabaseSession,
    search: str | None = Query(default=None, max_length=150),
) -> list[Product]:
    statement = select(Product).order_by(Product.created_at.desc(), Product.id.desc())

    if search and (term := search.strip()):
        pattern = f"%{term}%"
        statement = statement.where(
            or_(
                Product.name.ilike(pattern),
                Product.sku.ilike(pattern),
            )
        )

    result = await session.scalars(statement)
    return list(result.all())


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: int, session: DatabaseSession) -> Product:
    return await get_product_or_404(product_id, session)


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    payload: ProductUpdate,
    session: DatabaseSession,
) -> Product:
    product = await get_product_or_404(product_id, session)

    for field, value in payload.model_dump().items():
        setattr(product, field, value)

    return await commit_product(session, product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(product_id: int, session: DatabaseSession) -> Response:
    product = await get_product_or_404(product_id, session)
    await session.delete(product)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Product cannot be deleted because it is used in an order.",
        ) from error
    return Response(status_code=status.HTTP_204_NO_CONTENT)
