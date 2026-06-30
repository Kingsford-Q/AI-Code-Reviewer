import { memo } from "react";
import { AlertTriangle, AlertCircle, Info } from "lucide-react";

const CONFIG = {
  high: { icon: AlertTriangle, className: "badge badge-high" },
  medium: { icon: AlertCircle, className: "badge badge-medium" },
  low: { icon: Info, className: "badge badge-low" },
};

function SeverityBadge({ severity }) {
  const { icon: Icon, className } = CONFIG[severity] || CONFIG.low;
  return (
    <span className={className}>
      <Icon size={12} strokeWidth={2.5} />
      {severity}
    </span>
  );
}

export default memo(SeverityBadge);
