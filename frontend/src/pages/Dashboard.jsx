import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getReview } from "../services/api";
import FileGroup from "../components/FileGroup";

const POLL_INTERVAL_MS = 2000;
const IN_PROGRESS_STATUSES = new Set(["cloning", "extracting", "processing"]);

function groupIssuesByFile(issues) {
  const map = new Map();
  for (const issue of issues) {
    if (!map.has(issue.file_path)) map.set(issue.file_path, []);
    map.get(issue.file_path).push(issue);
  }
  return Array.from(map.entries());
}

export default function Dashboard() {
  const { id } = useParams();
  const [review, setReview] = useState(null);
  const [error, setError] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const data = await getReview(id);
        if (cancelled) return;
        setReview(data);
        if (IN_PROGRESS_STATUSES.has(data.status)) {
          timerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
    };
  }, [id]);

  if (error) {
    return (
      <div className="dashboard">
        <Link to="/">&larr; Back</Link>
        <p className="error">{error}</p>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="dashboard">
        <Link to="/">&larr; Back</Link>
        <p>Loading...</p>
      </div>
    );
  }

  const fileGroups = groupIssuesByFile(review.issues);

  return (
    <div className="dashboard">
      <Link to="/">&larr; Analyze another project</Link>
      <h1>Review Results</h1>
      <p className="status-line">
        Status: <strong>{review.status}</strong>
        {IN_PROGRESS_STATUSES.has(review.status) && " (this updates automatically)"}
      </p>

      {review.status === "failed" && <p className="error">Analysis failed: {review.error}</p>}

      {review.summary && (
        <div className="summary-card">
          <h2>Summary</h2>
          <pre>{review.summary}</pre>
        </div>
      )}

      {fileGroups.length > 0 && (
        <div className="files">
          <h2>Issues by File</h2>
          {fileGroups.map(([filePath, issues]) => (
            <FileGroup key={filePath} filePath={filePath} issues={issues} />
          ))}
        </div>
      )}
    </div>
  );
}
