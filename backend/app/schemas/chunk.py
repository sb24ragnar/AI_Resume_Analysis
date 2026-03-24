from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ChunkRead(BaseModel):
    id: UUID
    document_id: UUID
    chunk_index: int
    section_name: str | None
    content: str
    token_count: int | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)