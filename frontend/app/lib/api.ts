const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Request failed.");
  }

  return response.json();
}

export async function scoreCVAgainstJD(cvDocumentId: string, jdDocumentId: string) {
  const response = await fetch(`${API_BASE_URL}/analysis/score`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      cv_document_id: cvDocumentId.trim(),
      jd_document_id: jdDocumentId.trim(),
      top_k: 1,
    }),
  });

  return handleResponse(response);
}

export async function generateInterviewPrep(
  cvDocumentId: string,
  jdDocumentId: string
) {
  const response = await fetch(`${API_BASE_URL}/analysis/interview-prep`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      cv_document_id: cvDocumentId.trim(),
      jd_document_id: jdDocumentId.trim(),
    }),
  });

  return handleResponse(response);
}

export async function generateCVSuggestions(
  cvDocumentId: string,
  jdDocumentId: string
) {
  const response = await fetch(`${API_BASE_URL}/analysis/cv-suggestions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      cv_document_id: cvDocumentId.trim(),
      jd_document_id: jdDocumentId.trim(),
    }),
  });

  return handleResponse(response);
}