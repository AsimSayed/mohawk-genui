"""FleetStateMiddleware — declares the fleet-canvas TypedDict schema and
hydrates fresh threads from the synthetic fleet store on first turn.

Same shape as lead_state.py (which it replaces). Canvas fields survive
STATE_SNAPSHOT round-trips, and the agent can call ``setState`` from the
frontend to reorganize the view without losing fleet data.
"""

from __future__ import annotations

from typing import Annotated, Any, Optional

from langchain.agents.middleware.types import AgentMiddleware, AgentState
from typing_extensions import NotRequired, TypedDict


class _Header(TypedDict, total=False):
    title: str
    subtitle: str


class _Sensors(TypedDict, total=False):
    lidar_variance: float
    imu_accel_g: float
    ambient_temp_c: float
    last_heartbeat_s: float


class _Vehicle(TypedDict, total=False):
    id: str
    lat: float
    lon: float
    heading: float
    speed_mph: float
    status: str
    battery_pct: float
    sensors: _Sensors


class _Anomaly(TypedDict, total=False):
    id: str
    vehicle_id: str
    type: str
    severity: str
    description: str
    detected_at_s: float
    channel: Optional[str]
    z_score: Optional[float]


class _Station(TypedDict, total=False):
    id: str
    name: str
    lat: float
    lon: float
    slots: int


class _Summary(TypedDict, total=False):
    total: int
    by_status: dict[str, int]
    low_battery_count: int
    anomaly_count: int
    critical_count: int
    elapsed_s: float


def _replace(_left: Any, right: Any) -> Any:
    return right


class FleetCanvasState(AgentState):
    """Extended agent state for the fleet-ops canvas.

    Each field is NotRequired so the agent can boot without all set;
    the frontend's mergeState provides defaults on the React side.
    """

    vehicles: NotRequired[Annotated[list[_Vehicle], _replace]]
    anomalies: NotRequired[Annotated[list[_Anomaly], _replace]]
    stations: NotRequired[Annotated[list[_Station], _replace]]
    summary: NotRequired[Annotated[_Summary, _replace]]
    view: NotRequired[Annotated[str, _replace]]                # map | grid | drawer | timeline
    selectedVehicleId: NotRequired[Annotated[Optional[str], _replace]]
    highlightedVehicleIds: NotRequired[Annotated[list[str], _replace]]
    header: NotRequired[Annotated[_Header, _replace]]


class FleetStateMiddleware(AgentMiddleware[FleetCanvasState, Any]):  # type: ignore[type-arg]
    """Contributes the fleet-canvas schema and hydrates fresh threads."""

    state_schema = FleetCanvasState

    def before_agent(self, state: Any, runtime: Any) -> dict[str, Any] | None:
        """Hydrate empty canvas with current fleet snapshot on first turn."""
        existing = (state or {}).get("vehicles") if isinstance(state, dict) else None
        if existing:
            return None

        try:
            from .fleet_store import get_store
            store = get_store()
            vehicles = store.list_vehicles()
            anomalies = store.list_anomalies()
            stations = store.list_stations()
            summary = store.fleet_summary()
        except Exception:
            return None

        if not vehicles:
            return None

        critical = summary.get("critical_count", 0)
        anomaly_n = summary.get("anomaly_count", 0)
        subtitle = (
            f"{summary['total']} vehicles · {anomaly_n} anomalies"
            + (f" ({critical} critical)" if critical else "")
        )

        return {
            "vehicles": vehicles,
            "anomalies": anomalies,
            "stations": stations,
            "summary": summary,
            "view": "map",
            "header": {
                "title": "Fleet Operations Console",
                "subtitle": subtitle,
            },
        }
