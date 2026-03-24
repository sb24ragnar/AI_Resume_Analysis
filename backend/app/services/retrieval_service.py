from uuid import UUID

from sqlalchemy.orm import Session

from app.models.chunk import DocumentChunk
from app.services.embedding_service import generate_embedding


def search_document_chunks(
    db: Session,
    document_id: UUID,
    query_text: str,
    top_k: int = 5,
):
    query_embedding = generate_embedding(query_text)

    distance_expr = DocumentChunk.embedding.cosine_distance(query_embedding)

    results = (
        db.query(
            DocumentChunk,
            distance_expr.label("distance"),
        )
        .filter(DocumentChunk.document_id == document_id)
        .filter(DocumentChunk.embedding.isnot(None))
        .order_by(distance_expr.asc())
        .limit(top_k)
        .all()
    )

    output = []
    for chunk, distance in results:
        distance_value = float(distance)
        similarity_score = max(0.0, 1.0 - distance_value)

        output.append(
            {
                "chunk_id": chunk.id,
                "document_id": chunk.document_id,
                "chunk_index": chunk.chunk_index,
                "section_name": chunk.section_name,
                "content": chunk.content,
                "distance": distance_value,
                "similarity_score": similarity_score,
            }
        )

    return output