"use client";

import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import type { Vehicle, Anomaly } from "@/lib/fleet/types";

interface Props {
  vehicle: Vehicle | null;
  anomalies: Anomaly[];
  onRecall?: (id: string) => void;
  onClose?: () => void;
}

export function VehicleDrawer({ vehicle, anomalies, onRecall, onClose }: Props) {
  if (!vehicle) {
    return (
      <div style={{ padding: 20, color: "#64748b", fontSize: 13 }}>
        Select a vehicle on the map to see its detail.
      </div>
    );
  }

  const vAnomalies = anomalies.filter((a) => a.vehicle_id === vehicle.id);
  const history = vehicle.history ?? [];

  return (
    <div
      style={{
        background: "#0e1726",
        border: "1px solid #1f2a3d",
        borderRadius: 12,
        padding: "16px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600, color: "#e2e8f0", fontFamily: "ui-monospace,monospace" }}>
            {vehicle.id}
          </div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
            <StatusBadge status={vehicle.status} /> · battery <strong style={{ color: "#e2e8f0" }}>{vehicle.battery_pct.toFixed(0)}%</strong> · {vehicle.speed_mph.toFixed(0)} mph
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "1px solid #334155",
              color: "#94a3b8",
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Sensor channels */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
        <SensorCell label="Lidar var." value={vehicle.sensors.lidar_variance.toFixed(3)} hot={vehicle.sensors.lidar_variance > 0.4} />
        <SensorCell label="IMU accel" value={`${vehicle.sensors.imu_accel_g.toFixed(2)}g`} hot={vehicle.sensors.imu_accel_g > 0.5} />
        <SensorCell label="Temp" value={`${vehicle.sensors.ambient_temp_c.toFixed(1)}°C`} hot={vehicle.sensors.ambient_temp_c > 30 || vehicle.sensors.ambient_temp_c < 10} />
        <SensorCell label="Heartbeat" value={`${vehicle.sensors.last_heartbeat_s.toFixed(0)}s`} hot={vehicle.sensors.last_heartbeat_s > 20} />
      </div>

      {/* Time-series mini-chart */}
      {history.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>
            Recent telemetry
          </div>
          <div style={{ height: 100 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <XAxis dataKey="t" hide />
                <YAxis hide domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{ background: "#0a0e16", border: "1px solid #1f2a3d", fontSize: 11 }}
                  labelStyle={{ color: "#94a3b8" }}
                />
                <Line type="monotone" dataKey="battery" stroke="#3b82f6" dot={false} strokeWidth={1.5} />
                <Line type="monotone" dataKey="lidar" stroke="#ef4444" dot={false} strokeWidth={1.5} yAxisId={0} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Active anomalies */}
      {vAnomalies.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
            Active anomalies ({vAnomalies.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {vAnomalies.map((a) => (
              <div key={a.id} style={{ fontSize: 12, color: "#fca5a5", padding: "6px 10px", background: "#3a1a1a", borderRadius: 6 }}>
                <strong>{a.type}</strong>: {a.description}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action */}
      {onRecall && (
        <button
          onClick={() => onRecall(vehicle.id)}
          style={{
            background: "#1e3a5f",
            border: "1px solid #3b82f6",
            color: "#bfdbfe",
            borderRadius: 8,
            padding: "10px 14px",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Recall {vehicle.id} to nearest charging station
        </button>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: "#86efac",
    charging: "#93c5fd",
    idle: "#cbd5e1",
    offline: "#fca5a5",
    incident: "#fecaca",
    returning_to_charge: "#fde68a",
  };
  return <span style={{ color: colors[status] ?? "#cbd5e1", fontWeight: 500 }}>{status}</span>;
}

function SensorCell({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div
      style={{
        background: hot ? "#3a1a1a" : "#0a0e16",
        border: `1px solid ${hot ? "#991b1b" : "#1f2a3d"}`,
        borderRadius: 6,
        padding: "8px 10px",
      }}
    >
      <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 14, color: hot ? "#fca5a5" : "#e2e8f0", fontFamily: "ui-monospace,monospace", marginTop: 2 }}>
        {value}
      </div>
    </div>
  );
}
