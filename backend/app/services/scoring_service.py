import re
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.document import Document
from app.services.retrieval_service import search_document_chunks


def clean_line(line: str) -> str:
    line = line.strip()
    line = re.sub(r"^[\-\*\u2022\•\▪\‣\◦]+\s*", "", line)
    line = re.sub(r"^\d+[\.\)]\s*", "", line)
    return line.strip()


def extract_requirements_from_jd(raw_text: str) -> list[str]:
    lines = [clean_line(line) for line in raw_text.splitlines() if line.strip()]

    requirements = []
    seen = set()

    keywords = [
        "experience",
        "skill",
        "knowledge",
        "python",
        "sql",
        "cloud",
        "api",
        "machine learning",
        "data",
        "analysis",
        "communication",
        "team",
        "degree",
        "responsible",
        "ability",
        "understanding",
    ]

    for line in lines:
        lower_line = line.lower()
        word_count = len(line.split())

        if word_count < 3 or word_count > 30:
            continue

        if any(keyword in lower_line for keyword in keywords):
            if lower_line not in seen:
                requirements.append(line)
                seen.add(lower_line)

    if requirements:
        return requirements[:12]

    # fallback: split raw text into sentences
    sentences = re.split(r"(?<=[.!?])\s+", raw_text)
    fallback = []

    for sentence in sentences:
        sentence = sentence.strip()
        word_count = len(sentence.split())

        if 5 <= word_count <= 30:
            lower_sentence = sentence.lower()
            if lower_sentence not in seen:
                fallback.append(sentence)
                seen.add(lower_sentence)

    return fallback[:10]


def classify_match(similarity_score: float) -> str:
    if similarity_score >= 0.78:
        return "matched"
    if similarity_score >= 0.60:
        return "partial"
    return "missing"


def analyze_cv_against_jd(
    db: Session,
    cv_document_id: UUID,
    jd_document_id: UUID,
    top_k: int = 1,
):
    cv_document = db.get(Document, cv_document_id)
    jd_document = db.get(Document, jd_document_id)

    if not cv_document or cv_document.type != "cv":
        raise ValueError("Valid CV document not found.")

    if not jd_document or jd_document.type != "jd":
        raise ValueError("Valid JD document not found.")

    if not jd_document.raw_text or not jd_document.raw_text.strip():
        raise ValueError("Job description text is empty.")

    requirements = extract_requirements_from_jd(jd_document.raw_text)

    if not requirements:
        raise ValueError("Could not extract requirements from the job description.")

    matches = []

    for requirement in requirements:
        results = search_document_chunks(
            db=db,
            document_id=cv_document_id,
            query_text=requirement,
            top_k=top_k,
        )

        if results:
            best_match = results[0]
            similarity_score = round(best_match["similarity_score"], 4)
            match_status = classify_match(similarity_score)

            matches.append(
                {
                    "requirement_text": requirement,
                    "match_status": match_status,
                    "similarity_score": similarity_score,
                    "matched_chunk_id": best_match["chunk_id"],
                    "matched_chunk_index": best_match["chunk_index"],
                    "section_name": best_match["section_name"],
                    "evidence_text": best_match["content"],
                }
            )
        else:
            matches.append(
                {
                    "requirement_text": requirement,
                    "match_status": "missing",
                    "similarity_score": 0.0,
                    "matched_chunk_id": None,
                    "matched_chunk_index": None,
                    "section_name": None,
                    "evidence_text": None,
                }
            )

    total_requirements = len(matches)
    matched_count = sum(1 for item in matches if item["match_status"] == "matched")
    partial_count = sum(1 for item in matches if item["match_status"] == "partial")
    missing_count = sum(1 for item in matches if item["match_status"] == "missing")

    overall_score = round(
        sum(item["similarity_score"] for item in matches) / total_requirements * 100,
        2,
    )

    return {
        "cv_document_id": cv_document_id,
        "jd_document_id": jd_document_id,
        "total_requirements": total_requirements,
        "matched_count": matched_count,
        "partial_count": partial_count,
        "missing_count": missing_count,
        "overall_score": overall_score,
        "matches": matches,
    }