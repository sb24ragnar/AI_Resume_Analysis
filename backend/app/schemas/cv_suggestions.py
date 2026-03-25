from uuid import UUID

from pydantic import BaseModel, field_validator


class CVSuggestionsRequest(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID

    @field_validator("cv_document_id", "jd_document_id", mode="before")
    @classmethod
    def strip_uuid_strings(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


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