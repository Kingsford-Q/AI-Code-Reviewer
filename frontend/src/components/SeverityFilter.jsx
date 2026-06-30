import { memo } from "react";

const OPTIONS = [
  { value: "all", label: "All" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

function SeverityFilter({ value, onChange }) {
  return (
    <div className="severity-filter" role="group" aria-label="Filter issues by severity">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`filter-chip ${value === option.value ? "filter-chip-active" : ""}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default memo(SeverityFilter);
