# Generative UI for Ops/Fleet Monitoring — Research

For a hackathon: LLM-driven dashboard exposing a Waymo-style or aircraft fleet monitor as an MCP server. Target user actions: "How many vehicles need to be called back?", "Any sensor anomalies?", "Show me the SF fleet" (rendered as map + KPI overlays).

---

## 1) Generative UI patterns for ops dashboards — state of the art

### The frameworks worth knowing
- **Vercel AI SDK 3.0** — pioneered streaming React Server Components from tool calls. The shape is: tool returns data + a React component reference; SDK streams the rendered component into the chat. (`vercel.com/blog/ai-sdk-3-generative-ui`, template at `vercel.com/templates/next.js/rsc-genui`)
- **Thesys C1** — OpenAI-compatible endpoint that returns *structured UI* instead of text. Has built-in components: tables, charts (Vega-Lite native), forms, layouts. The C1 React SDK renders the spec. This is the closest off-the-shelf "give me a generative dashboard backend" you'll find. (`thesys.dev`)
- **CopilotKit** — names the design space best. Three patterns on a control-vs-flexibility spectrum:
  - **Controlled GenUI** — pre-built React components, agent picks which one + passes data (`useFrontendTool` / `useCoAgentStateRender`). This is what production apps actually ship.
  - **Declarative GenUI** — agent emits JSON spec → renderer decides layout. Components are predetermined.
  - **Open-ended GenUI** — agent emits raw HTML rendered in a sandboxed iframe. Cool demo, terrible for ops.
  - (`copilotkit.ai/blog/generative-ui-explained-how-agents-now-ship-their-own-interfaces`)
- **AG-UI / A2UI / Open-JSON-UI** — emerging protocols for agent-rendered UI. Worth name-dropping but immature.

### The component vocabulary that shows up in every demo
KPI cards (single-number tiles), tables with row actions, line/area charts (time-series), maps with point overlays, status badges, alert lists, action buttons (with confirmation), filter chips. **For ops specifically**: the additional vocabulary is "incident timeline," "vehicle detail drawer," "comparison view," "geospatial heatmap."

### What works vs falls flat
- **Works**: Controlled GenUI (typed React components selected by tool calls). Reliable, accessible, fast. Streaming reduces TTFB perception.
- **Falls flat**: Open-ended HTML generation for production data. Looks like AI slop, breaks design system, security risk, slow.
- **Falls flat**: Forcing the LLM to design layout from scratch every time. Pre-canned layout primitives (one-up, two-up, grid, drawer) selected by the LLM beats free-form composition every time.

---

## 2) Real public data sources

### Aircraft (recommended — easiest by a mile)
**OpenSky Network REST API** — free, real-time(ish), no infra:
- Endpoint: `https://opensky-network.org/api/states/all`
- Bounding box param: `?lamin=37.6&lomin=-122.5&lamax=37.85&lomax=-122.35` (SF Bay Area)
- Returns array of state vectors: `[icao24, callsign, country, time_position, last_contact, lon, lat, baro_altitude, on_ground, velocity, heading, vertical_rate, sensors, geo_altitude, squawk, spi, position_source]`
- Free tier: anonymous = 100 calls/day @ 10s resolution, authenticated = 4000/day, feeders = 8000/day.
- Docs: `openskynetwork.github.io/opensky-api/rest.html`

**ADS-B Exchange** — also free for non-commercial via RapidAPI but more friction. OpenSky wins for hackathon.

### Waymo / autonomous vehicles
- **Waymo Open Dataset** is *historical only* — perception + motion + end-to-end driving segments (1000 × 20s clips, 103k motion scenes). Non-commercial license. Not real-time. (`waymo.com/open`)
- **No public Waymo fleet telemetry feed exists.** The app shows you available cars but not position data.

### Mock fleet recommendation
If you want a Waymo-style demo, you have two paths:
1. **Cheat with OpenSky in SF bbox** + relabel "aircraft" as "vehicles" with a UI conceit (works, but a judge who knows might call it).
2. **Generate a synthetic fleet**: 50–200 vehicles on SF road network. Use OSRM or Mapbox for routing, simulate position/SoC/sensor health with simple physics. ~150 lines of Python. This is the cleanest demo because *you control the anomalies you want to demo*.

**Open simulators (skip for a 24h hackathon)**: CARLA, SUMO, OpenCAMS — all great for AV research but heavy install. Not hackathon-scoped.

**Compromise**: Generate one JSON file with 200 vehicles + simulated tick updates. Replay it in real time. Done in 30 minutes.

---

## 3) "Good enough" anomaly detection (50-line tier)

What looks like anomaly detection without a day of work:

**Tier 1 (most demoable)** — rolling z-score over the last N ticks per vehicle per metric:
```
mean = rolling_mean(window=60)
std = rolling_std(window=60)
z = (current - mean) / std
if abs(z) > 3: flag
```
Add hysteresis: stay flagged for K consecutive ticks before alerting; clear after K consecutive normal ticks. This single addition makes it look mature.

**Tier 2** — Isolation Forest from `sklearn.ensemble`. Fit once on first 5 minutes of telemetry per vehicle, then `predict()` each tick. Score < threshold = anomaly. ~10 lines including imports. Genuinely good. (`scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html`)

**Tier 3 (bonus polish)** — multivariate: combine battery drop rate + speed + sensor variance into one feature vector, run IF on that. Demoable line: "we're catching anomalies that don't trigger any single-metric threshold."

**Judge-impressing line**: "We use a layered detector — thresholds for known faults, z-score for drift, Isolation Forest for novel anomalies. The LLM picks which alerts to surface based on the operator's current question." That's 3 hours of work and sounds like 3 weeks.

---

## 4) MCP-as-dashboard angle — precedents

**This space is brand new and the user is well-timed.**

- **MCP Apps Extension (SEP-1865)** — official MCP extension co-developed by Anthropic, OpenAI, and the MCP-UI team, ratified late 2025/early 2026. Tools can include `_meta.ui.resourceUri` pointing at a UI resource. Host fetches the UI and renders it next to the tool result. (`blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/`)
- **MCP-UI** — the project that pioneered this. Three delivery methods: inline HTML (srcDoc-embedded sandboxed iframe), remote URL (sandboxed iframe), or "remote DOM." Components emit *intents* up to the agent rather than mutating state directly. Repo: `github.com/idosal/mcp-ui`, docs: `mcpui.dev`.
- **Shopify** shipped MCP-UI for product carousels in agent chat — the highest-profile production deployment. Good narrative reference: chat returns swipeable cards with Add-to-Cart, not a paragraph describing the product. (`shopify.engineering/mcp-ui-breaking-the-text-wall`)
- **CopilotKit's MCP Apps repo**: `github.com/CopilotKit/generative-ui` — runnable examples of AG-UI, A2UI, and MCP Apps patterns.

**Two architectural shapes to choose between:**
1. **MCP returns data, host owns rendering** — simpler. Tools return typed JSON (`fleet_state`, `anomaly_list`). The host LLM client picks components from its own library. Works in Claude Desktop today via tool-result formatting.
2. **MCP returns UI specs / iframes** — MCP-UI / MCP Apps. Server is the source of truth for both data and visualization. More portable across hosts, but requires an MCP Apps-aware host (Claude Code, ChatGPT Apps SDK, etc.).

**Hackathon recommendation**: Build (2) for the demo wow factor, with (1) as fallback. The MCP-UI iframe approach demos in literally any client — you can show the same MCP server rendering in Claude Desktop, ChatGPT, Cursor.

---

## 5) Compliance / guardrails / "safe deploy to end nodes"

These are buzzwords, but each has a concrete demoable mapping:

- **Output validator on UI specs** — Use `guardrails-ai` or just `pydantic` + `instructor` to validate every UI spec the LLM emits against a JSON schema before rendering. Demo move: show a malformed spec getting rejected with a fallback UI. (`github.com/guardrails-ai/guardrails`)
- **Action confirmation gate** — Any "destructive" tool (recall vehicle, ground aircraft) returns a *confirmation card*, not an action. The user has to click. Frame this as "human-in-the-loop guardrail." Trivial to implement, looks responsible.
- **Feature-flag gate before render** — Tag UI components as `experimental` / `safe`. The host won't render `experimental` unless a flag is on. One-pager line for the judges, half-day to build.
- **Circuit breaker on noisy tools** — If the same tool returns errors >3x in 60s, MCP server shuts it off and surfaces a degraded-mode card. Library: `pybreaker`. 20 lines. Demoable failure-mode story.
- **Audit log card** — Every action the LLM took is queryable as a tool: "show me what the agent did in the last hour." Self-explanatory + compliance theater.
- **"Safe deploy to end nodes"** — if your fleet is the "end nodes," this means: any command sent to a vehicle is staged, validated, and rolled out gradually. Map it to: stage commands in a queue → LLM emits "deploy to canary 5%" card → operator approves → expand. This is what the user almost certainly means.

**The judge-nodding sentence**: "Every UI spec is schema-validated. Every destructive action is staged as a confirmation card. Every tool has a circuit breaker. Every command to a vehicle is a canary rollout."

---

## 6) Differentiation — the angle that actually wins

Every team will build "chat to dashboard." The angle that wins is **the dashboard restructures itself around what's anomalous *right now*.** A static Grafana clone doesn't do this. A generative UI can.

### Concrete differentiating demos

**Demo A — Self-prioritizing layout.** Operator opens the app cold. The LLM has already queried fleet state, found 3 anomalies, and rendered: top half is a map zoomed to the cluster of anomalous vehicles, bottom half is a comparison strip of those 3 vehicles' telemetry. *No KPIs are shown* because nothing else is interesting. This is generative UI doing what dashboards can't: **designing the view around the situation, not the schema.**

**Demo B — Question-shaped layout.** "How many need to be called back?" → returns a count card + a "send recall" button + a small list. "Show me the SF fleet" → returns full map + KPI strip. Same data, totally different layouts, no human pre-built either one.

**Demo C — Layout-as-conversation-state.** As operator drills in, the layout *recomposes* — map shrinks, vehicle detail drawer expands, anomaly timeline appears. The LLM is shown the current layout state and decides what to add/remove next.

**Demo D — Cross-host portability.** Same MCP server in Claude Desktop, ChatGPT, Cursor — judges see it once and immediately get the "this is infrastructure, not a product" vibe.

**Demo E — Operator memory.** "Last week you asked about battery anomalies on weekends. We saw 4 today, here they are." Generative UI surfaces a custom card pre-built around their recurring query.

### The pitch
"Existing fleet dashboards are pre-designed for problems someone anticipated. Ours is *post-designed* — the layout is generated for the question being asked and the situation that exists. Operators stop hunting for the panel that has the answer; the panel arrives."

### What to skip
- Building a beautiful default static dashboard. The point is to have *no* default.
- Heavy 3D viz / fancy globe. KPIs + a clean map > Cesium globe with z-fighting.
- Predictive ML. "Anomaly detection" is the right ceiling for the demo.

---

## Recommended hackathon stack

- **Data**: OpenSky in SF bbox, polled every 10s. Optionally synthetic fleet generator alongside.
- **Anomaly**: rolling z-score per metric + IsolationForest on `[velocity, altitude_delta, last_contact_gap]`.
- **MCP server**: Python MCP SDK exposing tools: `get_fleet_state`, `get_anomalies`, `get_vehicle_detail`, `recall_vehicle` (staged), `query_history`.
- **UI delivery**: MCP-UI inline HTML for each tool. Components: map (Leaflet/MapLibre), KPI card, vehicle drawer, anomaly list, confirmation modal.
- **Guardrails**: pydantic schemas on all UI specs + confirmation cards on destructive actions + circuit breaker decorator.
- **Demo client**: Claude Desktop primarily, ChatGPT secondarily to show portability.

---

## Sources

- [Vercel AI SDK 3.0 announcement](https://vercel.com/blog/ai-sdk-3-generative-ui)
- [Thesys C1 (Generative UI as an OpenAI-compatible API)](https://www.thesys.dev/)
- [CopilotKit GenUI spectrum](https://www.copilotkit.ai/blog/generative-ui-explained-how-agents-now-ship-their-own-interfaces)
- [CopilotKit generative-ui examples (AG-UI/A2UI/MCP Apps)](https://github.com/CopilotKit/generative-ui)
- [MCP Apps blog post (Jan 2026)](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)
- [MCP-UI repo](https://github.com/idosal/mcp-ui) and [docs](https://mcpui.dev/)
- [Shopify on MCP-UI](https://shopify.engineering/mcp-ui-breaking-the-text-wall)
- [OpenSky REST API](https://openskynetwork.github.io/opensky-api/rest.html)
- [ADS-B Exchange API](https://www.adsbexchange.com/api-lite/)
- [Waymo Open Dataset](https://waymo.com/open/)
- [Guardrails AI](https://github.com/guardrails-ai/guardrails)
- [scikit-learn IsolationForest](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html)
- [CARLA simulator](https://carla.org/) and [Eclipse SDV hack-challenge simulation](https://github.com/Eclipse-SDV-Hackathon-BCX/hackchallenge-simulation)
