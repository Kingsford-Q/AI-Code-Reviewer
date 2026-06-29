import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeRepo, uploadProject } from "../services/api";

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  async function handleAnalyzeRepo(event) {
    event.preventDefault();
    if (!repoUrl.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const { analysis_id } = await analyzeRepo(repoUrl.trim());
      navigate(`/review/${analysis_id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!file) return;
    setSubmitting(true);
    setError(null);
    try {
      const { analysis_id } = await uploadProject(file);
      navigate(`/review/${analysis_id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="home">
      <h1>AI Code Reviewer</h1>
      <p className="subtitle">
        Paste a GitHub repository URL or upload a ZIP to get an automated, senior-level code review.
      </p>

      <form className="card" onSubmit={handleAnalyzeRepo}>
        <h2>Analyze a GitHub repo</h2>
        <input
          type="url"
          placeholder="https://github.com/owner/repo.git"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? "Starting..." : "Analyze Repository"}
        </button>
      </form>

      <form className="card" onSubmit={handleUpload}>
        <h2>Upload a ZIP project</h2>
        <input
          type="file"
          accept=".zip"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <button type="submit" disabled={submitting || !file}>
          {submitting ? "Uploading..." : "Upload & Analyze"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
    </div>
  );
}
