# Mohawk GenUI — Generative UI Global Hackathon (May 9 2026)

## What this is
Hackathon project: LLM-driven monitoring dashboard for autonomous fleets, built on top of [Mohawk-Nexus](https://github.com/rwilliamspbg-ops/Mohawk-Nexus) (partner: Ryan Williams). Forked from the [official starter kit](https://github.com/jerelvelarde/Generative-UI-Global-Hackathon-Starter-Kit). Branch: `feature/fleet-genui`.

**Hackathon window:** Sat May 9 2026, 12:00 PM – 6:00 PM PT. 6 hours synchronous build. Submission by 6:00 PM. Results May 15.

## The thesis (use this in the pitch)
**Generative UI for fleet querying.** An operator types a question about an autonomous fleet — *"how many vehicles need to come back to charge?"*, *"show me sensor anomalies in SF"*, *"what's wrong with WAY-003?"* — and the dashboard **generates the right UI to answer**, not a pre-built panel.

Same data, different layout per question. No defaults. The point is that there is no default — the layout is *post-designed* for the question being asked and the situation that exists.

This is judged on its merits as generative UI. Mohawk's sovereignty / Byzantine / Lean4 narrative stays in Ryan's deck if he wants it; the demo we present doesn't carry technical claims we can't back. (Why: the audit at `docs/research/` found that most of Ryan's specific pitch numbers — 224x RAM, <10ms zk-SNARK, 1/3 BFT, Lean4-verified theorems — don't reproduce from his code. The demo lives or dies on its own UI/UX merits.)

Demo arc: cold open with an empty canvas + a prompt → operator asks "show me the SF fleet" → map + KPIs render → "any anomalies?" → layout recomposes, anomaly strip + zoomed map + drawer → "recall WAY-003" → confirmation card → staged rollout component. ~3 min.

## Stack (vs starter kit defaults)
- **Runtime:** Gemini 3.1 Flash-Lite (`AGENT_RUNTIME=gemini-flash-deep`, the kit's default). Using Google's $25 hackathon credits — sponsor-aligned, fast, well-paved path
- **Mode:** Docker-free (no persistent threads — not load-bearing for the demo)
- **Domain:** Synthetic Waymo-style SF fleet (50 vehicles, choreographed anomalies). Stretch: OpenSky live aircraft as second tab to prove protocol-not-product.
- **Protocol:** A2UI declarative components from agent → custom React renderer
- **Mohawk's role:** narrative shell + brand. Real backend is our synthetic fleet store.

## Build phases (see TaskList for live status)
- **H0 (12:00–12:45)** env + docker-free + npm install + scaffold fleet domain
- **H1 (12:45–2:00)** fleet generator + anomaly detector + MCP tools
- **H2 (2:00–3:30)** A2UI custom catalog + custom React host
- **H3 (3:30–4:30)** post-designed layout behavior + demo script lock
- **H4 (4:30–5:15)** stretch: OpenSky tab + compliance polish
- **H5 (5:15–6:00)** rehearsal + recording fallback + submit

## File swaps (Notion → Fleet)
| Old | New |
|---|---|
| `apps/agent/src/notion_mcp.py` | `apps/agent/src/fleet_mcp.py` (or remove — synthetic fleet has no external MCP) |
| `apps/agent/src/notion_tools.py` | `apps/agent/src/fleet_tools.py` |
| `apps/agent/src/notion_integration.py` | `apps/agent/src/fleet_integration.py` |
| `apps/agent/src/lead_state.py` | `apps/agent/src/fleet_state.py` |
| `apps/agent/src/lead_store.py` | `apps/agent/src/fleet_store.py` |
| `apps/agent/src/prompts.py` | rewrite for fleet ops |
| `apps/frontend/src/app/leads/` | `apps/frontend/src/app/fleet/` |
| `apps/frontend/src/components/leads/` | `apps/frontend/src/components/fleet/` |

## A2UI custom catalog (target components)
- `MetricCard` — KPI tile (active vehicles, low battery count, anomaly count)
- `FleetMap` — Leaflet map with vehicle markers, status-colored, charging stations
- `VehicleDrawer` — selected vehicle detail (sensor channels, history, action buttons)
- `AnomalyStrip` — horizontal scroll of current anomalies, click to focus
- `ConfirmActionCard` — destructive actions (recall vehicle, OTA update) require explicit confirm
- `StagedRollout` — canary rollout UI (5% → approve → expand)
- `LineChart` — per-vehicle sensor time series (Recharts)
- `AnswerCard` — text answer to a query ("12 vehicles need recall")
- `ListView` — scannable list of fleet entities

A2UI's basic catalog has no chart/table/map — all custom. Bind in renderer.

## Reference repo
`~/Development/mohawk-genui-reference/` — Ryan's Mohawk-Nexus repo. `site/index.html` lines 1855–2283 have Waymo fleet styling (vehicle markers, SF charging stations, status colors) we can lift. `PITCH.md`, `QUICK-REF.md`, `HACKATHON-GENUI-PLAN.md` are Ryan's pitch material.

## Honest reality checks (don't oversell at demo)
- **"Accessible from any LLM chat window"** — Claude Desktop and ChatGPT don't natively render A2UI today. The live demo is *our host* rendering A2UI from our MCP server. Pitch portability as forward-looking.
- **Mohawk-Nexus repo** is mostly narrative + Leaflet demo, not production code. The "noise detection / guardrails / safe deploy" claims in its docs aren't enforced in code. Ryan's deck does the storytelling; we don't claim Mohawk's code does what it says.
- **Synthetic fleet** is choreographed for demo control. OpenSky stretch (if H4 is on schedule) kills the "is this real" objection.

## Demoables for the original problem statement
- **Noise detection** → rolling z-score + IsolationForest on stacked feature vector (~50 lines). Surfaced as anomalies the operator can query.
- **Guardrails / compliance** → pydantic schema-validate every A2UI payload before render; reject malformed → fallback card. Confirmation cards on destructive actions.
- **Safe deploy to end-nodes** → `staged_rollout` MCP tool: 5% canary → approve → expand. Visible in UI as a staged rollout component.
- **Circuit breaker** → wrap noisy tools with `pybreaker` (~20 lines), surfaces as "degraded mode" card if tools get noisy.

## Run locally (after H0)
```bash
cd ~/Development/mohawk-genui
npm install        # also runs uv sync for the Python agent
npm run dev        # boots ui (3010), bff (4000), agent (8133)
# open http://localhost:3010
```

Docker-free mods (apply at H0):
- `apps/bff/src/server.ts` — remove `intelligence`, `identifyUser`, `licenseToken` from `CopilotRuntime` constructor + remove `CopilotKitIntelligence` import/instantiation
- Remove `<ThreadsDrawer>` wrapper from the fleet page (don't bother fixing the leads page — we're replacing it)
- `npm run dev` runs `scripts/check-env.sh` first — may need to relax NOTION_TOKEN check when we rip Notion out

## Asim's prefs (project-specific reminders)
- ADHD-friendly: 2-hour blocks, one output per block. Don't pile up parallel surprises.
- Just do it: don't ask Asim to run commands he can run; if I can run it, I do.
- Feedback in writing, direct. No clever-but-vague closer phrases.
- Map the space first; don't pre-optimize until he asks for a recommendation.
