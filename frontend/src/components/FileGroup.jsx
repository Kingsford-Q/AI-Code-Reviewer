import IssueCard from "./IssueCard";

export default function FileGroup({ filePath, issues }) {
  return (
    <div className="file-group">
      <h3 className="file-group-title">{filePath}</h3>
      {issues.length === 0 ? (
        <p className="no-issues">No issues found in this file.</p>
      ) : (
        issues.map((issue) => <IssueCard key={issue.id} issue={issue} />)
      )}
    </div>
  );
}
