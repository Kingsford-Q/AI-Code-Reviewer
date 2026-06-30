import { memo, useMemo } from "react";
import { FileCode2, CheckCircle2 } from "lucide-react";
import IssueCard from "./IssueCard";

function FileGroup({ filePath, issues }) {
  const hasHighSeverity = useMemo(() => issues.some((issue) => issue.severity === "high"), [issues]);

  return (
    <details className="file-group" open={hasHighSeverity || issues.length === 0}>
      <summary className="file-group-summary">
        <FileCode2 size={16} className="file-icon" />
        <span className="file-group-title">{filePath}</span>
        <span className="file-issue-count">{issues.length} issue{issues.length === 1 ? "" : "s"}</span>
      </summary>

      <div className="file-group-body">
        {issues.length === 0 ? (
          <p className="no-issues">
            <CheckCircle2 size={16} />
            No issues found in this file.
          </p>
        ) : (
          issues.map((issue) => <IssueCard key={issue.id} issue={issue} />)
        )}
      </div>
    </details>
  );
}

export default memo(FileGroup);
