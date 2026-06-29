const COLORS = {
  high: "#dc2626",
  medium: "#d97706",
  low: "#2563eb",
};

export default function SeverityBadge({ severity }) {
  return (
    <span
      style={{
        backgroundColor: COLORS[severity] || "#6b7280",
        color: "white",
        borderRadius: "999px",
        padding: "2px 10px",
        fontSize: "0.75rem",
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "0.03em",
      }}
    >
      {severity}
    </span>
  );
}
