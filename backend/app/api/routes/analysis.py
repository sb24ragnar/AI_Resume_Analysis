from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.analysis import AnalysisRequest, AnalysisResponse
from app.schemas.interview import InterviewPrepRequest, InterviewPrepResponse
from app.services.interview_service import generate_interview_prep
from app.services.scoring_service import analyze_cv_against_jd

router = APIRouter(prefix="/analysis", tags=["Analysis"])


@router.post("/score", response_model=AnalysisResponse)
def score_cv_against_jd(payload: AnalysisRequest, db: Session = Depends(get_db)):
    try:
        result = analyze_cv_against_jd(
            db=db,
            cv_document_id=payload.cv_document_id,
            jd_document_id=payload.jd_document_id,
            top_k=payload.top_k,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/interview-prep", response_model=InterviewPrepResponse)
def interview_prep(payload: InterviewPrepRequest, db: Session = Depends(get_db)):
    try:
        result = generate_interview_prep(
            db=db,
            cv_document_id=payload.cv_document_id,
            jd_document_id=payload.jd_document_id,
        )
        return {
            "cv_document_id": payload.cv_document_id,
            "jd_document_id": payload.jd_document_id,
            "questions": result["questions"],
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))