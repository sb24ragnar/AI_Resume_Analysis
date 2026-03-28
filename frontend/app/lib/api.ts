const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));

    if(typeof errorData.detail === "string") {
    throw new Error(errorData.detail || "Request failed.");
  }

  if (Array.isArray(errorData.detail)) {
      const joined = errorData.detail
        .map((item: any) => item.msg || JSON.stringify(item))
        .join(" | ");
      throw new Error(joined || "Request failed.");
    }

    throw new Error("Request failed.");
  }

  return response.json();
}

export async function uploadCV(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/documents/upload-cv`, {
    method: "POST",
    body: formData,
  });

  return handleResponse(response);
}

export async function uploadJDText(pastedText: string) {
  const formData = new FormData();
  formData.append("pasted_text", pastedText);

  const response = await fetch(`${API_BASE_URL}/documents/upload-jd`, {
    method: "POST",
    body: formData,
  });

  return handleResponse(response);
}

export async function chunkDocument(documentId: string) {
  const response = await fetch(
    `${API_BASE_URL}/documents/${documentId.trim()}/chunk`,
    {
      method: "POST",
    }
  );

  return handleResponse(response);
}

export async function embedDocument(documentId: string) {
  const response = await fetch(
    `${API_BASE_URL}/documents/${documentId.trim()}/embed`,
    {
      method: "POST",
    }
  );

  return handleResponse(response);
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