const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

async function handleResponse(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export async function analyzeRepo(repoUrl) {
  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ repo_url: repoUrl }),
  });
  return handleResponse(response);
}

export async function uploadProject(file) {
  const formData = new FormData();
  formData.append("project", file);
  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: "POST",
    body: formData,
  });
  return handleResponse(response);
}

export async function getReview(analysisId, { signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/review/${analysisId}`, { signal });
  return handleResponse(response);
}
