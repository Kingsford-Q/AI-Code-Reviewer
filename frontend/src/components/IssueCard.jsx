import SeverityBadge from "./SeverityBadge";

export default function IssueCard({ issue }) {
  return (
    <div className="issue-card">
      <div className="issue-card-header">
        <SeverityBadge severity={issue.severity} />
        <span className="issue-message">{issue.message}</span>
      </div>
      {issue.suggestion && (
        <p className="issue-suggestion">
          <strong>Suggestion:</strong> {issue.suggestion}
        </p>
      )}
      {issue.ai_explanation && issue.ai_explanation !== issue.message && (
        <p className="issue-explanation">
          <strong>AI explanation:</strong> {issue.ai_explanation}
        </p>
      )}
    </div>
  );
}
