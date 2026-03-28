from sqlalchemy import text

from app.core.database import Base, engine
from app.models import Document, DocumentChunk


def init_db():
    with engine.begin() as connection:
        connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=engine)