from uuid import UUID
from fastapi import Query
from app.schemas.retrieval import RetrievalResult
from app.services.retrieval_service import search_document_chunks
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.services.embedding_service import generate_embedding
from app.core.database import get_db

from app.models.chunk import DocumentChunk
from app.models.document import Document
from app.schemas.chunk import ChunkRead
from app.schemas.document import DocumentRead
from app.services.chunking_service import split_text_into_chunks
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


@router.post("/{document_id}/chunk", response_model=list[ChunkRead])
def chunk_document(document_id: UUID, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    if not document.raw_text or not document.raw_text.strip():
        raise HTTPException(status_code=400, detail="Document has no text to chunk.")

    existing_chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.document_id == document_id)
        .all()
    )

    for chunk in existing_chunks:
        db.delete(chunk)
    db.commit()

    chunk_payloads = split_text_into_chunks(
        raw_text=document.raw_text,
        document_type=document.type,
    )

    created_chunks = []
    for chunk_data in chunk_payloads:
        chunk = DocumentChunk(
            document_id=document.id,
            chunk_index=chunk_data["chunk_index"],
            section_name=chunk_data["section_name"],
            content=chunk_data["content"],
            token_count=chunk_data["token_count"],
        )
        db.add(chunk)
        created_chunks.append(chunk)

    db.commit()

    for chunk in created_chunks:
        db.refresh(chunk)

    return created_chunks


@router.get("/{document_id}/chunks", response_model=list[ChunkRead])
def get_document_chunks(document_id: UUID, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )

    return chunks


@router.post("/{document_id}/embed")
def embed_document_chunks(document_id: UUID, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )

    if not chunks:
        raise HTTPException(
            status_code=400,
            detail="No chunks found. Chunk the document first.",
        )

    embedded_count = 0

    for chunk in chunks:
        if chunk.content and chunk.content.strip():
            chunk.embedding = generate_embedding(chunk.content)
            embedded_count += 1

    db.commit()

    return {
        "message": "Embeddings created successfully",
        "document_id": str(document_id),
        "embedded_chunks": embedded_count,
    }


@router.get("/{document_id}/embedding-status")
def get_embedding_status(document_id: UUID, db: Session = Depends(get_db)):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )

    if not chunks:
        raise HTTPException(
            status_code=400,
            detail="No chunks found for this document.",
        )

    total_chunks = len(chunks)
    embedded_chunks = sum(1 for chunk in chunks if chunk.embedding is not None)

    return {
        "document_id": str(document_id),
        "total_chunks": total_chunks,
        "embedded_chunks": embedded_chunks,
    }

@router.get("/{document_id}/search", response_model=list[RetrievalResult])
def search_document(
    document_id: UUID,
    query_text: str = Query(..., min_length=2),
    top_k: int = Query(5, ge=1, le=10),
    db: Session = Depends(get_db),
):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    results = search_document_chunks(
        db=db,
        document_id=document_id,
        query_text=query_text,
        top_k=top_k,
    )

    return results