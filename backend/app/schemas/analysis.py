from uuid import UUID

from pydantic import BaseModel


class AnalysisRequest(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID
    top_k: int = 1


class RequirementMatch(BaseModel):
    requirement_text: str
    match_status: str
    similarity_score: float
    matched_chunk_id: UUID | None = None
    matched_chunk_index: int | None = None
    section_name: str | None = None
    evidence_text: str | None = None


class AnalysisResponse(BaseModel):
    cv_document_id: UUID
    jd_document_id: UUID
    total_requirements: int
    matched_count: int
    partial_count: int
    missing_count: int
    overall_score: float
    matches: list[RequirementMatch]