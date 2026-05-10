"""Fleet ops tools — agent's surface for querying and acting on the fleet.

Replaces notion_tools.py. Each tool returns a Command(update=) that mutates
the canvas state directly (the frontend's STATE_SNAPSHOT picks it up in one
shot), plus a ToolMessage for chat history.

Demo loop the tools support
---------------------------
- ``fetch_fleet_state``      → load vehicles + anomalies + summary
- ``find_anomalies``         → list current anomalies, optional severity filter
- ``vehicle_detail``         → focus one vehicle (history + anomalies)
- ``recall_vehicle``         → issue recall (confirmation flow)
- ``staged_rollout``         → canary deploy a software version
- ``set_view``               → change canvas layout (map | grid | drawer | timeline)
- ``highlight_vehicles``     → flash specific vehicles on the map

All write tools return both the action result and a state delta so the UI
recomposes around what the operator just asked. This is the "post-designed
dashboard" mechanic: same data, different layout per question.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Annotated, Any, List, Optional

from langchain_core.messages import ToolMessage
from langchain_core.tools import tool, InjectedToolCallId
from langgraph.types import Command


# --- read tools ---------------------------------------------------------


@tool
def fetch_fleet_state(
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """Load the current fleet snapshot into the canvas.

    Populates ``vehicles``, ``anomalies``, ``stations``, and ``summary``.
    Sets ``view='map'`` and a header line summarizing the fleet. Use this
    on the first turn or when the operator asks for a top-level view.
    """
    from .fleet_store import get_store
    store = get_store()
    vehicles = store.list_vehicles()
    anomalies = store.list_anomalies()
    stations = store.list_stations()
    summary = store.fleet_summary()

    critical = summary.get("critical_count", 0)
    subtitle = (
        f"{summary['total']} vehicles · {summary['anomaly_count']} anomalies"
        + (f" · {critical} critical" if critical else "")
    )

    return Command(
        update={
            "vehicles": vehicles,
            "anomalies": anomalies,
            "stations": stations,
            "summary": summary,
            "view": "map",
            "header": {
                "title": "Fleet Operations Console",
                "subtitle": subtitle,
            },
            "messages": [
                ToolMessage(
                    content=json.dumps({
                        "ok": True,
                        "n_vehicles": summary["total"],
                        "n_anomalies": summary["anomaly_count"],
                        "critical": critical,
                        "low_battery": summary["low_battery_count"],
                    }),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


@tool
def find_anomalies(
    severity_min: Annotated[
        str, "Minimum severity to include: low | medium | high | critical"
    ] = "low",
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """List current anomalies, filtered by minimum severity.

    Switches view to ``timeline`` (anomaly strip) and highlights the
    affected vehicles on the map. Use when the operator asks "any
    anomalies?" or "what's wrong?".
    """
    from .fleet_store import get_store
    store = get_store()
    anomalies = store.list_anomalies()
    rank = {"low": 0, "medium": 1, "high": 2, "critical": 3}
    threshold = rank.get(severity_min.lower(), 0)
    filtered = [a for a in anomalies if rank.get(a["severity"], 0) >= threshold]
    affected_vids = sorted({a["vehicle_id"] for a in filtered})

    summary_str = (
        f"{len(filtered)} anomalies at severity≥{severity_min}"
        if filtered
        else f"No anomalies at severity≥{severity_min}"
    )

    return Command(
        update={
            "anomalies": filtered,
            "highlightedVehicleIds": affected_vids,
            "view": "timeline",
            "header": {
                "title": "Active Anomalies",
                "subtitle": summary_str,
            },
            "messages": [
                ToolMessage(
                    content=json.dumps({
                        "ok": True,
                        "n_anomalies": len(filtered),
                        "affected_vehicles": affected_vids,
                        "anomalies": filtered,
                    }),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


@tool
def vehicle_detail(
    vehicle_id: Annotated[str, "Vehicle ID, e.g. WAY-003"],
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """Focus on one vehicle — load its sensor history and any anomalies.

    Switches view to ``drawer``. Use when the operator clicks a marker
    or asks "what's wrong with WAY-X?".
    """
    from .fleet_store import get_store
    store = get_store()
    detail = store.get_vehicle(vehicle_id)
    if detail is None:
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        content=json.dumps({
                            "ok": False,
                            "error": f"Vehicle {vehicle_id} not found",
                        }),
                        tool_call_id=tool_call_id,
                    )
                ],
            }
        )

    return Command(
        update={
            "selectedVehicleId": vehicle_id,
            "view": "drawer",
            "header": {
                "title": f"Vehicle {vehicle_id}",
                "subtitle": (
                    f"{detail['status']} · battery {detail['battery_pct']}% · "
                    f"{len(detail.get('anomalies', []))} active anomalies"
                ),
            },
            "messages": [
                ToolMessage(
                    content=json.dumps({"ok": True, "vehicle": detail}),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


# --- write tools --------------------------------------------------------


@tool
def recall_vehicle(
    vehicle_id: Annotated[str, "Vehicle ID to recall, e.g. WAY-003"],
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """Recall a vehicle to its nearest charging station.

    The agent should ALWAYS render a ConfirmActionCard before calling
    this — destructive actions require explicit operator confirmation.
    """
    from .fleet_store import get_store
    store = get_store()
    action = store.recall_vehicle(vehicle_id)
    if action is None:
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        content=json.dumps({
                            "ok": False,
                            "error": f"Vehicle {vehicle_id} not found",
                        }),
                        tool_call_id=tool_call_id,
                    )
                ],
            }
        )
    # Refresh vehicles so the canvas shows the new status
    vehicles = store.list_vehicles()
    return Command(
        update={
            "vehicles": vehicles,
            "header": {
                "title": "Recall Issued",
                "subtitle": (
                    f"{vehicle_id} → {action['destination_name']} "
                    f"({action['destination_station']})"
                ),
            },
            "messages": [
                ToolMessage(
                    content=json.dumps({"ok": True, "action": action}),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


@tool
def staged_rollout(
    version: Annotated[str, "Software version, e.g. v2.4.1"],
    percent: Annotated[int, "Rollout percentage, 1-100"] = 5,
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """Issue a staged software rollout to ``percent``% of the fleet.

    Returns the canary cohort. Operator can run again with a higher
    percent to expand. The UI should render this as a StagedRollout
    component with explicit approval to expand.
    """
    from .fleet_store import get_store
    store = get_store()
    pct = max(1, min(100, int(percent)))
    action = store.staged_rollout(version, pct)
    return Command(
        update={
            "header": {
                "title": "Staged Rollout",
                "subtitle": (
                    f"{action['version']} → {action['n_targets']} vehicles "
                    f"({action['percent']}% canary)"
                ),
            },
            "messages": [
                ToolMessage(
                    content=json.dumps({"ok": True, "action": action}),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


# --- view manipulation --------------------------------------------------


@tool
def set_view(
    view: Annotated[str, "One of: map | grid | drawer | timeline"],
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """Change the canvas layout. The 'post-designed dashboard' mechanic.

    - ``map``: full-bleed Leaflet map with vehicle markers
    - ``grid``: KPI cards + small map (default top-down view)
    - ``drawer``: vehicle detail open, map shrunk
    - ``timeline``: anomaly strip across the top, map below
    """
    valid = {"map", "grid", "drawer", "timeline"}
    if view not in valid:
        return Command(
            update={
                "messages": [
                    ToolMessage(
                        content=json.dumps({
                            "ok": False,
                            "error": f"Invalid view '{view}'. Use one of: {sorted(valid)}",
                        }),
                        tool_call_id=tool_call_id,
                    )
                ],
            }
        )
    return Command(
        update={
            "view": view,
            "messages": [
                ToolMessage(
                    content=json.dumps({"ok": True, "view": view}),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


@tool
def highlight_vehicles(
    vehicle_ids: Annotated[List[str], "Vehicle IDs to highlight on the map"],
    tool_call_id: Annotated[str, InjectedToolCallId] = "",
) -> Command:
    """Flash a subset of vehicles on the map. Use to draw attention to
    the answer of a query (e.g. 'these 12 need recall')."""
    return Command(
        update={
            "highlightedVehicleIds": list(vehicle_ids),
            "messages": [
                ToolMessage(
                    content=json.dumps({"ok": True, "highlighted": list(vehicle_ids)}),
                    tool_call_id=tool_call_id,
                ),
            ],
        }
    )


# --- loader (mirrors load_notion_tools shape) ---------------------------


def load_fleet_tools() -> List[Any]:
    """Return the agent's backend tool list."""
    return [
        fetch_fleet_state,
        find_anomalies,
        vehicle_detail,
        recall_vehicle,
        staged_rollout,
        set_view,
        highlight_vehicles,
    ]
