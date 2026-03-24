from uuid import UUID

from pydantic import BaseModel


class RetrievalResult(BaseModel):
    chunk_id: UUID
    document_id: UUID
    chunk_index: int
    section_name: str | None
    content: str
    distance: float
    similarity_score: float