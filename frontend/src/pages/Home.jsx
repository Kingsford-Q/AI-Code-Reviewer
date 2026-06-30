import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Code2, UploadCloud, FileArchive, Sparkles } from "lucide-react";
import { analyzeRepo, uploadProject } from "../services/api";
import { useAsyncSubmit } from "../hooks/useAsyncSubmit";

const SUPPORTED_LANGUAGES = [
  "JS",
  "TS",
  "Python",
  "Java",
  "Kotlin",
  "C#",
  "Go",
  "Ruby",
  "PHP",
  "C/C++",
  "Swift",
  "Rust",
  "+more",
];

export default function Home() {
  const [repoUrl, setRepoUrl] = useState("");
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const navigate = useNavigate();

  const goToReview = useCallback(({ analysis_id }) => navigate(`/review/${analysis_id}`), [navigate]);

  const repoSubmit = useAsyncSubmit(analyzeRepo);
  const uploadSubmit = useAsyncSubmit(uploadProject);
  const submitting = repoSubmit.submitting || uploadSubmit.submitting;

  async function handleAnalyzeRepo(event) {
    event.preventDefault();
    if (!repoUrl.trim()) return;
    const result = await repoSubmit.run(repoUrl.trim());
    if (result) goToReview(result);
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!file) return;
    const result = await uploadSubmit.run(file);
    if (result) goToReview(result);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragActive(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped && dropped.name.endsWith(".zip")) setFile(dropped);
  }

  return (
    <div className="page">
      <div className="hero">
        <div className="hero-badge">
          <Sparkles size={14} />
          AI-powered code review
        </div>
        <h1>AI Code Reviewer</h1>
        <p className="subtitle">
          Paste a GitHub repository URL or drop a ZIP to get an automated, senior-level review —
          bugs, security risks, and style issues explained in plain language.
        </p>
      </div>

      <div className="forms-grid">
        <form className="card" onSubmit={handleAnalyzeRepo}>
          <div className="card-icon">
            <Code2 size={20} />
          </div>
          <h2>Analyze a GitHub repo</h2>
          <p className="card-hint">Public repositories only — we clone a shallow copy to scan.</p>
          <input
            type="url"
            placeholder="https://github.com/owner/repo.git"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            required
          />
          <div className="lang-tags">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <span key={lang} className="lang-tag">
                {lang}
              </span>
            ))}
          </div>
          <button type="submit" disabled={submitting}>
            {repoSubmit.submitting ? "Starting..." : "Analyze Repository"}
          </button>
          {repoSubmit.error && <p className="error-banner">{repoSubmit.error}</p>}
        </form>

        <form className="card" onSubmit={handleUpload}>
          <div className="card-icon">
            <FileArchive size={20} />
          </div>
          <h2>Upload a ZIP project</h2>
          <p className="card-hint">Drag a ZIP here, or choose a file manually.</p>
          <label
            className={`dropzone ${dragActive ? "dropzone-active" : ""} ${file ? "dropzone-filled" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <UploadCloud size={22} />
            <span>{file ? file.name : "Drag & drop a .zip, or click to browse"}</span>
            <input
              type="file"
              accept=".zip"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              hidden
            />
          </label>
          <button type="submit" disabled={submitting || !file}>
            {uploadSubmit.submitting ? "Uploading..." : "Upload & Analyze"}
          </button>
          {uploadSubmit.error && <p className="error-banner">{uploadSubmit.error}</p>}
        </form>
      </div>
    </div>
  );
}
