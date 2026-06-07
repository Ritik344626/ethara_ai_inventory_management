from fastapi import APIRouter
from sqlalchemy import text

from app.db.session import DatabaseSession

router = APIRouter(tags=["system"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "healthy"}


@router.get("/health/database")
async def database_health_check(session: DatabaseSession) -> dict[str, str]:
    await session.execute(text("SELECT 1"))
    return {"status": "healthy", "database": "connected"}
