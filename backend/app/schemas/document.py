from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DocumentRead(BaseModel):
    id: UUID
    type: str
    filename: str
    raw_text: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)