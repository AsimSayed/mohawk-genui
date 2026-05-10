"use client";

import { useMemo } from "react";
import { SF_BBOX, type Vehicle, type Station, type Anomaly, type VehicleStatus } from "@/lib/fleet/types";

const STATUS_COLOR: Record<VehicleStatus, string> = {
  active: "#22c55e",
  charging: "#3b82f6",
  idle: "#94a3b8",
  offline: "#ef4444",
  incident: "#dc2626",
  returning_to_charge: "#f59e0b",
};

interface Props {
  vehicles: Vehicle[];
  stations: Station[];
  anomalies: Anomaly[];
  highlightedVehicleIds?: string[];
  selectedVehicleId?: string | null;
  onSelectVehicle?: (id: string) => void;
  height?: number;
}

const PAD = 24;

export function FleetMap({
  vehicles,
  stations,
  anomalies,
  highlightedVehicleIds = [],
  selectedVehicleId,
  onSelectVehicle,
  height = 460,
}: Props) {
  const width = 720;
  const innerW = width - PAD * 2;
  const innerH = height - PAD * 2;

  const project = useMemo(() => {
    const lonRange = SF_BBOX.lon_e - SF_BBOX.lon_w;
    const latRange = SF_BBOX.lat_n - SF_BBOX.lat_s;
    return (lat: number, lon: number) => {
      const x = PAD + ((lon - SF_BBOX.lon_w) / lonRange) * innerW;
      const y = PAD + ((SF_BBOX.lat_n - lat) / latRange) * innerH;
      return { x, y };
    };
  }, [innerH, innerW]);

  const anomalyVehicleIds = useMemo(() => new Set(anomalies.map((a) => a.vehicle_id)), [anomalies]);
  const highlightSet = useMemo(() => new Set(highlightedVehicleIds), [highlightedVehicleIds]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      style={{ background: "#0a0e16", borderRadius: 12, display: "block" }}
    >
      <defs>
        <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
          <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#1a2030" strokeWidth="0.5" />
        </pattern>
        <radialGradient id="pulse" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background grid */}
      <rect x="0" y="0" width={width} height={height} fill="url(#grid)" />

      {/* Stylized SF coastline approximation — Bay (right), ocean (left) */}
      <path
        d={`M ${PAD + innerW * 0.55} ${PAD}
            L ${PAD + innerW * 0.62} ${PAD + innerH * 0.15}
            L ${PAD + innerW * 0.7}  ${PAD + innerH * 0.35}
            L ${PAD + innerW * 0.78} ${PAD + innerH * 0.55}
            L ${PAD + innerW * 0.82} ${PAD + innerH * 0.78}
            L ${PAD + innerW * 0.88} ${PAD + innerH}
            L ${PAD + innerW}        ${PAD + innerH}
            L ${PAD + innerW}        ${PAD}
            Z`}
        fill="#0e1726"
        stroke="#1f2a3d"
        strokeWidth="1"
      />
      <path
        d={`M ${PAD} ${PAD}
            L ${PAD + innerW * 0.05} ${PAD + innerH * 0.4}
            L ${PAD + innerW * 0.0}  ${PAD + innerH * 0.7}
            L ${PAD}                  ${PAD + innerH}
            Z`}
        fill="#0e1726"
        stroke="#1f2a3d"
        strokeWidth="1"
      />

      {/* Charging stations */}
      {stations.map((s) => {
        const { x, y } = project(s.lat, s.lon);
        return (
          <g key={s.id} pointerEvents="none">
            <rect x={x - 8} y={y - 8} width="16" height="16" fill="#1e3a5f" stroke="#3b82f6" strokeWidth="1.5" rx="2" />
            <text x={x} y={y + 3} fontSize="10" fontWeight="600" fill="#bfdbfe" textAnchor="middle">⚡</text>
            <text x={x} y={y + 22} fontSize="9" fill="#64748b" textAnchor="middle">{s.name}</text>
          </g>
        );
      })}

      {/* Vehicles */}
      {vehicles.map((v) => {
        const { x, y } = project(v.lat, v.lon);
        const color = STATUS_COLOR[v.status] ?? "#94a3b8";
        const isAnomalous = anomalyVehicleIds.has(v.id);
        const isHighlighted = highlightSet.has(v.id);
        const isSelected = v.id === selectedVehicleId;
        const r = isSelected ? 7 : 5;
        return (
          <g key={v.id} style={{ cursor: onSelectVehicle ? "pointer" : "default" }} onClick={() => onSelectVehicle?.(v.id)}>
            {isAnomalous && <circle cx={x} cy={y} r={18} fill="url(#pulse)">
              <animate attributeName="r" values="14;22;14" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.7;0.2;0.7" dur="1.6s" repeatCount="indefinite" />
            </circle>}
            {isHighlighted && <circle cx={x} cy={y} r={12} fill="none" stroke="#fbbf24" strokeWidth="1.5">
              <animate attributeName="r" values="10;14;10" dur="1.2s" repeatCount="indefinite" />
            </circle>}
            <circle cx={x} cy={y} r={r} fill={color} stroke={isSelected ? "#fff" : "#000"} strokeWidth={isSelected ? 2 : 0.5} />
            {isSelected && <text x={x} y={y - 12} fontSize="10" fill="#e2e8f0" textAnchor="middle" fontFamily="ui-monospace,monospace">{v.id}</text>}
          </g>
        );
      })}

      {/* Legend */}
      <g transform={`translate(${PAD}, ${height - PAD - 14})`}>
        <text fontSize="10" fill="#64748b">
          {vehicles.length} vehicles · {anomalies.length} anomalies · {stations.length} charging stations
        </text>
      </g>
    </svg>
  );
}
