import { memo } from "react";
import { AlertTriangle, AlertCircle, Info, FileCode2 } from "lucide-react";

function StatCard({ icon: Icon, label, value, className }) {
  return (
    <div className={`stat-card ${className}`}>
      <Icon size={20} />
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function SummaryStats({ fileCount, counts }) {
  return (
    <div className="stats-grid">
      <StatCard icon={FileCode2} label="Files reviewed" value={fileCount} className="stat-neutral" />
      <StatCard icon={AlertTriangle} label="High severity" value={counts.high} className="stat-high" />
      <StatCard icon={AlertCircle} label="Medium severity" value={counts.medium} className="stat-medium" />
      <StatCard icon={Info} label="Low severity" value={counts.low} className="stat-low" />
    </div>
  );
}

export default memo(SummaryStats);
