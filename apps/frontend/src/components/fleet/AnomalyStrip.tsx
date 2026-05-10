"use client";

import type { Anomaly, Severity } from "@/lib/fleet/types";

const SEVERITY_COLOR: Record<Severity, { bg: string; border: string; text: string }> = {
  low: { bg: "#1e293b", border: "#475569", text: "#cbd5e1" },
  medium: { bg: "#3a2410", border: "#7c2d12", text: "#fdba74" },
  high: { bg: "#3a1a1a", border: "#991b1b", text: "#fca5a5" },
  critical: { bg: "#4a0c0c", border: "#dc2626", text: "#fecaca" },
};

interface Props {
  anomalies: Anomaly[];
  onSelectVehicle?: (id: string) => void;
}

export function AnomalyStrip({ anomalies, onSelectVehicle }: Props) {
  if (anomalies.length === 0) {
    return (
      <div
        style={{
          padding: "16px 20px",
          background: "#0e1726",
          border: "1px solid #14532d",
          borderRadius: 10,
          color: "#86efac",
          fontSize: 13,
        }}
      >
        ✓ No active anomalies. All systems nominal.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
      {anomalies.map((a) => {
        const c = SEVERITY_COLOR[a.severity] ?? SEVERITY_COLOR.low;
        return (
          <div
            key={a.id}
            onClick={() => onSelectVehicle?.(a.vehicle_id)}
            style={{
              flex: "0 0 260px",
              background: c.bg,
              border: `1px solid ${c.border}`,
              borderRadius: 10,
              padding: "10px 12px",
              cursor: onSelectVehicle ? "pointer" : "default",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: c.text,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {a.severity}
              </span>
              <span style={{ fontSize: 11, color: "#64748b", fontFamily: "ui-monospace,monospace" }}>{a.vehicle_id}</span>
            </div>
            <div style={{ fontSize: 12, color: "#e2e8f0", marginBottom: 4, fontWeight: 500 }}>{prettyType(a.type)}</div>
            <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.4 }}>{a.description}</div>
          </div>
        );
      })}
    </div>
  );
}

function prettyType(t: string): string {
  return t
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
