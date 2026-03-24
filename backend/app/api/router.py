from fastapi import APIRouter
from app.api.routes import analysis, db_health, documents, health, root

api_router = APIRouter()
api_router.include_router(root.router, tags=["Root"])
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(db_health.router, tags=["Database"])
api_router.include_router(documents.router)
api_router.include_router(analysis.router)