// Fleet-canvas types — mirror apps/agent/src/fleet_state.py.
// Anything the agent writes via Command(update=) lands as one of these.

export type VehicleStatus =
  | "active"
  | "charging"
  | "idle"
  | "offline"
  | "incident"
  | "returning_to_charge";

export type Severity = "low" | "medium" | "high" | "critical";

export type View = "map" | "grid" | "drawer" | "timeline";

export interface Sensors {
  lidar_variance: number;
  imu_accel_g: number;
  ambient_temp_c: number;
  last_heartbeat_s: number;
}

export interface Vehicle {
  id: string;
  lat: number;
  lon: number;
  heading: number;
  speed_mph: number;
  status: VehicleStatus;
  battery_pct: number;
  sensors: Sensors;
  history?: Array<{ t: number; battery: number; lidar: number; imu: number; temp: number }>;
}

export interface Anomaly {
  id: string;
  vehicle_id: string;
  type: string;
  severity: Severity;
  description: string;
  detected_at_s: number;
  channel?: string | null;
  z_score?: number | null;
}

export interface Station {
  id: string;
  name: string;
  lat: number;
  lon: number;
  slots: number;
}

export interface Summary {
  total: number;
  by_status: Record<string, number>;
  low_battery_count: number;
  anomaly_count: number;
  critical_count: number;
  elapsed_s: number;
}

export interface FleetCanvasState {
  vehicles: Vehicle[];
  anomalies: Anomaly[];
  stations: Station[];
  summary: Summary;
  view: View;
  selectedVehicleId: string | null;
  highlightedVehicleIds: string[];
  header: { title: string; subtitle: string };
}

// SF bbox — must match fleet_store.py
export const SF_BBOX = {
  lat_n: 37.81,
  lat_s: 37.71,
  lon_w: -122.51,
  lon_e: -122.36,
};

export const initialFleetState: FleetCanvasState = {
  vehicles: [],
  anomalies: [],
  stations: [],
  summary: {
    total: 0,
    by_status: {},
    low_battery_count: 0,
    anomaly_count: 0,
    critical_count: 0,
    elapsed_s: 0,
  },
  view: "map",
  selectedVehicleId: null,
  highlightedVehicleIds: [],
  header: { title: "Fleet Operations Console", subtitle: "Connecting…" },
};
