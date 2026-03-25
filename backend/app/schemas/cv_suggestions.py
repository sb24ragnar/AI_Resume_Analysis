from uuid import UUID

from pydantic import BaseModel


class CVSuggestionsRequest(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID


class BulletSuggestion(BaseModel):
    original_text: str
    improved_text: str
    reason: str


class CVSuggestionsResponse(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID
    summary_suggestion: str
    missing_skills: list[str]
    bullet_suggestions: list[BulletSuggestion]