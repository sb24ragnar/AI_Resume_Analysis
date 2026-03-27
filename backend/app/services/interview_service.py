import json

from openai import OpenAI
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document

client = OpenAI(api_key=settings.OPENAI_API_KEY)


def generate_interview_prep(db: Session, cv_document_id, jd_document_id):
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
You are helping a graduate candidate prepare for an interview.

Using the CV and job description below, generate exactly 8 interview questions:
- 4 technical / role-specific
- 4 behavioral / situational

Return ONLY valid JSON in this exact format:

{{
  "questions": [
    {{
      "question": "string",
      "category": "technical or behavioral",
      "why_likely": "string",
      "answer_guidance": "string"
    }}
  ]
}}

Rules:
- Keep answer_guidance short and practical.
- Base everything only on the CV and JD.
- Do not invent fake experience.
- Do not return markdown.
- Do not return any text outside JSON.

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
        raise ValueError("Model did not return valid JSON for interview prep.")
    
    json_text = output_text[start:end+1]
    
    try:
        parsed = json.loads(json_text)
    except json.JSONDecodeError:
        raise ValueError("Model did not return valid JSON for interview prep.")

    questions = parsed.get("questions", [])

    if not isinstance(questions, list) or not questions:
        raise ValueError("No interview questions were generated.")

    cleaned_questions = []
    for item in questions:
        cleaned_questions.append(
            {
                "question": item.get("question", "").strip(),
                "category": item.get("category", "").strip(),
                "why_likely": item.get("why_likely", "").strip(),
                "answer_guidance": item.get("answer_guidance", "").strip(),
            }
        )

    return {"questions": cleaned_questions}