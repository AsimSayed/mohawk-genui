"use client";

interface Props {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "warning" | "critical" | "good";
}

const TONE: Record<NonNullable<Props["tone"]>, { border: string; value: string }> = {
  neutral: { border: "#1f2a3d", value: "#e2e8f0" },
  good: { border: "#14532d", value: "#86efac" },
  warning: { border: "#7c2d12", value: "#fdba74" },
  critical: { border: "#7f1d1d", value: "#fca5a5" },
};

export function MetricCard({ label, value, hint, tone = "neutral" }: Props) {
  const t = TONE[tone];
  return (
    <div
      style={{
        background: "#0e1726",
        border: `1px solid ${t.border}`,
        borderRadius: 10,
        padding: "12px 16px",
        flex: 1,
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 600, color: t.value, fontFamily: "ui-monospace,monospace", marginTop: 4 }}>
        {value}
      </div>
      {hint && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>{hint}</div>}
    </div>
  );
}
