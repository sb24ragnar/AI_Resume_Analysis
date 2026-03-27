import json

from openai import OpenAI
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document

client = OpenAI(api_key=settings.OPENAI_API_KEY)


def generate_cv_suggestions(db: Session, cv_document_id, jd_document_id):
    cv_document = db.get(Document, cv_document_id)
    jd_document = db.get(Document, jd_document_id)

    if not cv_document or cv_document.type != "cv":
        raise ValueError("Valid CV document not found.")

    if not jd_document or jd_document.type != "jd":
        raise ValueError("Valid JD document not found.")

    cv_text = (cv_document.raw_text or "").strip()
    jd_text = (jd_document.raw_text or "").strip()

    if not cv_text:
        raise ValueError("CV text is empty.")

    if not jd_text:
        raise ValueError("JD text is empty.")

    prompt = f"""
You are helping a graduate candidate improve a CV for a specific job description.

Using only the CV and job description below, return:
1. One improved professional summary suggestion
2. Up to 5 missing skills or weak areas
3. Up to 5 bullet improvement suggestions

Return ONLY valid JSON in this exact format:

{{
  "summary_suggestion": "string",
  "missing_skills": ["string"],
  "bullet_suggestions": [
    {{
      "original_text": "string",
      "improved_text": "string",
      "reason": "string"
    }}
  ]
}}

Rules:
- Do not invent fake experience.
- Improve wording, clarity, and impact only.
- Missing skills should reflect actual gaps compared with the job description.
- Bullet suggestions should be based on real content from the CV.
- Do not return markdown.
- Do not return extra text outside JSON.

CV:
{cv_text}

JOB DESCRIPTION:
{jd_text}
"""

    response = client.responses.create(
        model="gpt-4.1-mini",
        input=prompt,
    )

    output_text = response.output_text.strip()
    start = output_text.find("{")
    end = output_text.rfind("}")

    if start == -1 or end == -1:
        raise ValueError("Model did not return valid JSON for CV suggestions.")

    json_text = output_text[start:end+1]

    try:
        parsed = json.loads(json_text)
    except json.JSONDecodeError:
        raise ValueError("Model did not return valid JSON for CV suggestions.")

    summary_suggestion = parsed.get("summary_suggestion", "").strip()
    missing_skills = parsed.get("missing_skills", [])
    bullet_suggestions = parsed.get("bullet_suggestions", [])

    if not summary_suggestion:
        raise ValueError("No summary suggestion was generated.")

    if not isinstance(missing_skills, list):
        missing_skills = []

    if not isinstance(bullet_suggestions, list):
        bullet_suggestions = []

    cleaned_bullets = []
    for item in bullet_suggestions:
        cleaned_bullets.append(
            {
                "original_text": item.get("original_text", "").strip(),
                "improved_text": item.get("improved_text", "").strip(),
                "reason": item.get("reason", "").strip(),
            }
        )

    return {
        "summary_suggestion": summary_suggestion,
        "missing_skills": [str(skill).strip() for skill in missing_skills if str(skill).strip()],
        "bullet_suggestions": cleaned_bullets,
    }