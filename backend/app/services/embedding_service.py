from openai import OpenAI

from app.core.config import settings

client = OpenAI(api_key=settings.OPENAI_API_KEY)


def generate_embedding(text: str) -> list[float]:
    cleaned_text = text.strip()
    if not cleaned_text:
        raise ValueError("Cannot embed empty text.")

    response = client.embeddings.create(
        model=settings.EMBEDDING_MODEL,
        input=cleaned_text,
    )

    return response.data[0].embedding