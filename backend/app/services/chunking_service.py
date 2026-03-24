from typing import List, Dict


def estimate_token_count(text: str) -> int:
    # simple approximation for now
    return max(1, len(text.split()))


def detect_section_name(paragraph: str, document_type: str) -> str | None:
    text = paragraph.strip().lower()

    cv_headers = [
        "summary",
        "profile",
        "education",
        "experience",
        "work experience",
        "projects",
        "skills",
        "technical skills",
        "certifications",
        "achievements",
    ]

    jd_headers = [
        "job description",
        "responsibilities",
        "requirements",
        "required skills",
        "preferred skills",
        "qualifications",
        "about the role",
        "about you",
    ]

    headers = cv_headers if document_type == "cv" else jd_headers

    for header in headers:
        if text == header or text.startswith(header + ":"):
            return header

    return None


def split_text_into_chunks(
    raw_text: str,
    document_type: str,
    max_words: int = 220,
    overlap_words: int = 40,
) -> List[Dict]:
    paragraphs = [p.strip() for p in raw_text.split("\n\n") if p.strip()]

    chunks = []
    current_words = []
    current_section = None
    chunk_index = 0

    for paragraph in paragraphs:
        detected_section = detect_section_name(paragraph, document_type)
        if detected_section:
            current_section = detected_section

        paragraph_words = paragraph.split()

        if not current_words:
            current_words.extend(paragraph_words)
            continue

        if len(current_words) + len(paragraph_words) <= max_words:
            current_words.extend(paragraph_words)
        else:
            chunk_text = " ".join(current_words).strip()
            chunks.append(
                {
                    "chunk_index": chunk_index,
                    "section_name": current_section,
                    "content": chunk_text,
                    "token_count": estimate_token_count(chunk_text),
                }
            )
            chunk_index += 1

            overlap = current_words[-overlap_words:] if overlap_words > 0 else []
            current_words = overlap + paragraph_words

    if current_words:
        chunk_text = " ".join(current_words).strip()
        chunks.append(
            {
                "chunk_index": chunk_index,
                "section_name": current_section,
                "content": chunk_text,
                "token_count": estimate_token_count(chunk_text),
            }
        )

    return chunks