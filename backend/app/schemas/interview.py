from uuid import UUID

from pydantic import BaseModel


class InterviewPrepRequest(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID


class InterviewQuestion(BaseModel):
    question: str
    category: str
    why_likely: str
    answer_guidance: str


class InterviewPrepResponse(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID
    questions: list[InterviewQuestion]