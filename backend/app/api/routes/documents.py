from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.document import Document
from app.schemas.document import DocumentRead
from app.services.parser_service import extract_text_from_bytes

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload-cv", response_model=DocumentRead)
async def upload_cv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided.")

    file_bytes = await file.read()

    try:
        extracted_text = extract_text_from_bytes(file.filename, file_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not extracted_text.strip():
        raise HTTPException(status_code=400, detail="No extractable text found in CV.")

    document = Document(
        type="cv",
        filename=file.filename,
        raw_text=extracted_text,
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return document


@router.post("/upload-jd", response_model=DocumentRead)
async def upload_jd(
    file: UploadFile | None = File(None),
    pasted_text: str | None = Form(None),
    db: Session = Depends(get_db),
):
    if file is None and not pasted_text:
        raise HTTPException(
            status_code=400,
            detail="Provide either a JD file or pasted job description text.",
        )

    if file is not None:
        if not file.filename:
            raise HTTPException(status_code=400, detail="No filename provided.")

        file_bytes = await file.read()

        try:
            extracted_text = extract_text_from_bytes(file.filename, file_bytes)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

        filename = file.filename
    else:
        extracted_text = pasted_text.strip()
        filename = "pasted_job_description.txt"

    if not extracted_text.strip():
        raise HTTPException(status_code=400, detail="No extractable text found in JD.")

    document = Document(
        type="jd",
        filename=filename,
        raw_text=extracted_text,
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return document


@router.get("/{document_id}", response_model=DocumentRead)
def get_document(document_id: UUID, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    return document