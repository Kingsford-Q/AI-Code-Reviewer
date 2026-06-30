import { memo } from "react";
import { Wrench, Sparkles } from "lucide-react";
import SeverityBadge from "./SeverityBadge";

function IssueCard({ issue }) {
  return (
    <div className="issue-card">
      <div className="issue-card-header">
        <SeverityBadge severity={issue.severity} />
        <span className="issue-message">{issue.message}</span>
      </div>
      {issue.suggestion && (
        <p className="issue-detail">
          <Wrench size={14} className="issue-detail-icon" />
          <span>{issue.suggestion}</span>
        </p>
      )}
      {issue.ai_explanation && issue.ai_explanation !== issue.message && (
        <p className="issue-detail issue-detail-ai">
          <Sparkles size={14} className="issue-detail-icon" />
          <span>{issue.ai_explanation}</span>
        </p>
      )}
    </div>
  );
}

export default memo(IssueCard);
