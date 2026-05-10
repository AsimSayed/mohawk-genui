"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CopilotChatConfigurationProvider,
  CopilotSidebar,
  useAgent,
  useConfigureSuggestions,
  useCopilotKit,
} from "@copilotkit/react-core/v2";
import { Toaster } from "sonner";

import { FleetMap } from "@/components/fleet/FleetMap";
import { MetricCard } from "@/components/fleet/MetricCard";
import { AnomalyStrip } from "@/components/fleet/AnomalyStrip";
import { VehicleDrawer } from "@/components/fleet/VehicleDrawer";
import {
  initialFleetState,
  type FleetCanvasState,
  type Vehicle,
} from "@/lib/fleet/types";

function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <>{children}</>;
}

function mergeFleetState(raw: unknown): FleetCanvasState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<FleetCanvasState>;
  return {
    ...initialFleetState,
    ...r,
    summary: { ...initialFleetState.summary, ...(r.summary ?? {}) },
    header: { ...initialFleetState.header, ...(r.header ?? {}) },
    vehicles: r.vehicles ?? [],
    anomalies: r.anomalies ?? [],
    stations: r.stations ?? [],
    highlightedVehicleIds: r.highlightedVehicleIds ?? [],
  };
}

function useLiveFleetState() {
  const { agent } = useAgent();
  const state = mergeFleetState(agent?.state);
  return { agent, state };
}

function CanvasInner() {
  const { agent, state } = useLiveFleetState();
  const { copilotkit } = useCopilotKit();
  const [pendingRecall, setPendingRecall] = useState<string | null>(null);

  useConfigureSuggestions({
    available: "before-first-message",
    suggestions: [
      { title: "Show me the fleet", message: "Show me the current fleet in SF." },
      { title: "Any anomalies?", message: "Are there any sensor anomalies right now?" },
      { title: "Who needs recall?", message: "How many vehicles need to come back to charge?" },
      { title: "Tell me about WAY-003", message: "What's wrong with WAY-003?" },
    ],
  });

  const injectPrompt = useCallback(
    (prompt: string) => {
      if (!agent) return;
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `msg-${Date.now()}`;
      agent.addMessage({ id, role: "user", content: prompt });
      void copilotkit.runAgent({ agent }).catch((err: unknown) => {
        console.error("runAgent failed:", err);
      });
    },
    [agent, copilotkit]
  );

  const onSelectVehicle = useCallback(
    (id: string) => {
      injectPrompt(`Tell me about vehicle ${id}.`);
    },
    [injectPrompt]
  );

  const onRecall = useCallback(
    (id: string) => {
      // Two-step confirm: first click sets pending, second click sends the message.
      if (pendingRecall === id) {
        injectPrompt(`Yes, recall ${id} to its nearest charging station.`);
        setPendingRecall(null);
      } else {
        setPendingRecall(id);
      }
    },
    [injectPrompt, pendingRecall]
  );

  const selectedVehicle: Vehicle | null = useMemo(() => {
    if (!state.selectedVehicleId) return null;
    return state.vehicles.find((v) => v.id === state.selectedVehicleId) ?? null;
  }, [state.selectedVehicleId, state.vehicles]);

  const showDrawer = state.view === "drawer" && selectedVehicle;
  const showTimeline = state.view === "timeline" || state.anomalies.length > 0;
  const summary = state.summary;
  const isEmpty = state.vehicles.length === 0;

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        background: "#070a12",
        color: "#e2e8f0",
        fontFamily: "var(--font-jakarta), system-ui, sans-serif",
      }}
    >
      {/* Main canvas */}
      <main style={{ flex: 1, padding: 24, overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Header */}
        <header>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0, color: "#f1f5f9" }}>{state.header.title}</h1>
          <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>{state.header.subtitle}</div>
        </header>

        {/* Empty-state hint */}
        {isEmpty && (
          <div
            style={{
              padding: 20,
              background: "#0e1726",
              border: "1px solid #1f2a3d",
              borderRadius: 10,
              color: "#94a3b8",
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            Empty canvas. Ask the agent something like <em>"show me the SF fleet"</em> in the chat to your right.
            The dashboard will generate the right components to answer your question — no pre-built panels.
          </div>
        )}

        {/* KPI strip */}
        {!isEmpty && (
          <div style={{ display: "flex", gap: 10 }}>
            <MetricCard label="Active vehicles" value={summary.by_status?.active ?? 0} hint={`of ${summary.total} total`} tone="neutral" />
            <MetricCard label="Low battery" value={summary.low_battery_count} tone={summary.low_battery_count > 0 ? "warning" : "good"} />
            <MetricCard label="Anomalies" value={summary.anomaly_count} tone={summary.anomaly_count > 0 ? "warning" : "good"} />
            <MetricCard label="Critical" value={summary.critical_count} tone={summary.critical_count > 0 ? "critical" : "good"} />
          </div>
        )}

        {/* Anomaly strip — appears when view=timeline OR anomalies exist */}
        {showTimeline && state.anomalies.length > 0 && (
          <AnomalyStrip anomalies={state.anomalies} onSelectVehicle={onSelectVehicle} />
        )}

        {/* Map + optional drawer */}
        <div style={{ display: "grid", gridTemplateColumns: showDrawer ? "1fr 380px" : "1fr", gap: 16, alignItems: "start" }}>
          {!isEmpty && (
            <FleetMap
              vehicles={state.vehicles}
              stations={state.stations}
              anomalies={state.anomalies}
              highlightedVehicleIds={state.highlightedVehicleIds}
              selectedVehicleId={state.selectedVehicleId}
              onSelectVehicle={onSelectVehicle}
              height={showTimeline ? 380 : 460}
            />
          )}
          {showDrawer && (
            <VehicleDrawer
              vehicle={selectedVehicle}
              anomalies={state.anomalies}
              onRecall={onRecall}
              onClose={() => injectPrompt("Close the vehicle drawer and show me the map.")}
            />
          )}
        </div>

        {/* Recall confirmation banner (lightweight) */}
        {pendingRecall && (
          <div
            style={{
              position: "fixed",
              bottom: 24,
              left: 24,
              background: "#1e3a5f",
              border: "1px solid #3b82f6",
              borderRadius: 10,
              padding: "12px 16px",
              fontSize: 13,
              color: "#bfdbfe",
              display: "flex",
              gap: 10,
              alignItems: "center",
              zIndex: 50,
            }}
          >
            Confirm recall of <strong>{pendingRecall}</strong>?
            <button
              onClick={() => onRecall(pendingRecall)}
              style={{
                background: "#3b82f6",
                color: "white",
                border: "none",
                borderRadius: 6,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Confirm
            </button>
            <button
              onClick={() => setPendingRecall(null)}
              style={{
                background: "transparent",
                color: "#94a3b8",
                border: "1px solid #475569",
                borderRadius: 6,
                padding: "6px 12px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        )}
      </main>

      {/* Chat sidebar */}
      <aside style={{ width: 380, borderLeft: "1px solid #1f2a3d", background: "#0a0e16" }}>
        <CopilotSidebar
          defaultOpen={true}
          clickOutsideToClose={false}
          labels={{
            title: "Fleet operator",
            initial: "Ask me anything about the fleet — anomalies, vehicles, recalls, rollouts.",
          }}
        />
      </aside>
    </div>
  );
}

export default function FleetPage() {
  return (
    <ClientOnly>
      <Toaster theme="dark" />
      <CopilotChatConfigurationProvider>
        <CanvasInner />
      </CopilotChatConfigurationProvider>
    </ClientOnly>
  );
}
