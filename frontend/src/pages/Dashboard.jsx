import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useReviewPolling, isReviewInProgress } from "../hooks/useReviewPolling";
import SummaryStats from "../components/SummaryStats";
import SeverityFilter from "../components/SeverityFilter";
import FileGroup from "../components/FileGroup";

function groupIssuesByFile(issues) {
  const map = new Map();
  for (const issue of issues) {
    if (!map.has(issue.file_path)) map.set(issue.file_path, []);
    map.get(issue.file_path).push(issue);
  }
  return Array.from(map.entries());
}

function countBySeverity(issues) {
  return issues.reduce(
    (counts, issue) => {
      counts[issue.severity] = (counts[issue.severity] || 0) + 1;
      return counts;
    },
    { low: 0, medium: 0, high: 0 }
  );
}

export default function Dashboard() {
  const { id } = useParams();
  const { review, error } = useReviewPolling(id);
  const [severityFilter, setSeverityFilter] = useState("all");

  const issues = review?.issues ?? [];

  // Recomputed only when the issue list itself changes, not on every poll
  // tick (status-only updates while processing leave `issues` referentially
  // stable at `[]`, so this skips re-grouping work on those ticks).
  const severityCounts = useMemo(() => countBySeverity(issues), [issues]);
  const filteredIssues = useMemo(
    () => (severityFilter === "all" ? issues : issues.filter((issue) => issue.severity === severityFilter)),
    [issues, severityFilter]
  );
  const fileGroups = useMemo(() => groupIssuesByFile(filteredIssues), [filteredIssues]);
  const fileCount = useMemo(() => new Set(issues.map((issue) => issue.file_path)).size, [issues]);

  if (error) {
    return (
      <div className="page">
        <BackLink />
        <p className="error-banner">{error}</p>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="page">
        <BackLink />
        <div className="loading-state">
          <Loader2 size={28} className="spin" />
          <span>Loading review...</span>
        </div>
      </div>
    );
  }

  const inProgress = isReviewInProgress(review.status);

  return (
    <div className="page">
      <BackLink />
      <h1>Review Results</h1>

      <div className={`status-banner ${inProgress ? "status-banner-active" : "status-banner-done"}`}>
        {inProgress && <Loader2 size={18} className="spin" />}
        <span>
          Status: <strong>{review.status}</strong>
          {inProgress && " — this page updates automatically as the review runs"}
        </span>
      </div>

      {review.status === "failed" && <p className="error-banner">Analysis failed: {review.error}</p>}

      {review.summary && (
        <div className="summary-card">
          <h2>Summary</h2>
          <pre>{review.summary}</pre>
        </div>
      )}

      {issues.length > 0 && (
        <>
          <SummaryStats fileCount={fileCount} counts={severityCounts} />

          <div className="files-header">
            <h2>Issues by File</h2>
            <SeverityFilter value={severityFilter} onChange={setSeverityFilter} />
          </div>

          <div className="files">
            {fileGroups.length === 0 ? (
              <p className="no-issues">No issues match this filter.</p>
            ) : (
              fileGroups.map(([filePath, fileIssues]) => (
                <FileGroup key={filePath} filePath={filePath} issues={fileIssues} />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/" className="back-link">
      <ArrowLeft size={16} />
      Analyze another project
    </Link>
  );
}
