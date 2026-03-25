from uuid import UUID

from pydantic import BaseModel, field_validator


class InterviewPrepRequest(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID

    @field_validator("cv_document_id", "jd_document_id", mode="before")
    @classmethod
    def strip_uuid_strings(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class InterviewQuestion(BaseModel):
    question: str
    category: str
    why_likely: str
    answer_guidance: str


class InterviewPrepResponse(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID
    questions: list[InterviewQuestion]