# A2UI Research Report
*For: hackathon team building an LLM-driven monitoring dashboard*
*Date: 2026-05-09*

---

## TL;DR

**A2UI (Agent-to-UI)** is a real, official Google open-source protocol — `github.com/google/A2UI`, hosted at `a2ui.org`, Apache 2.0. It is **not** the same as AG-UI (CopilotKit) or C1 (Thesys); those are different products at different layers. Current spec is **v0.9** (the production-ready release, December 2025), with v0.8 being the original "public preview." The user almost certainly means this — not "A2A + UI."

A2UI is a **declarative JSON UI protocol**: the agent streams a flat list of components plus a data model, the client maps each component to its native widgets (React, Lit, Flutter, Angular, SwiftUI, Jetpack Compose). No code is sent over the wire — the client owns a "catalog" of trusted, pre-approved component types and the agent can only request things from that catalog. This is the security thesis.

For a monitoring dashboard exposed as an MCP server, A2UI is a strong fit: it has a documented MCP integration story (both directions — A2UI rendering MCP apps, and MCP servers returning A2UI payloads via the `application/json+a2ui` MIME type).

---

## 1. What A2UI Is

**Origin.** Google. The repo is `github.com/google/A2UI`, `Copyright Google 2025`. Apache 2.0. Launched as a "public preview" at v0.8 around late 2025; v0.9 announced on Google Developers Blog as the production-ready milestone. CopilotKit was a launch partner.

**Problem it solves.** Agents are usually text-only. When the agent is remote (different server, different org, different trust boundary — exactly the multi-agent / MCP world), you can't just have it return HTML or executable code: that's a code-execution risk. A2UI lets agents "speak UI" via a declarative payload that the local client renders with components it already trusts.

**Three design principles:**
1. **Declarative, not executable** — JSON only, no code-eval surface.
2. **Native rendering** — the client picks the framework; same payload renders on web, mobile, desktop.
3. **LLM-friendly** — flat component list with ID references (adjacency list), so an LLM can stream it incrementally.

**Naming disambiguation (important):**

| Name | Who | What it is | Relation to A2UI |
|---|---|---|---|
| **A2UI** | Google | Declarative UI **payload format** | the thing |
| **A2A** | Google | Agent-to-Agent **transport** protocol | A2UI rides on top of A2A as one transport option |
| **AG-UI** | CopilotKit | Bi-directional event **transport** between agent backend and frontend | also a transport for A2UI; not a competitor |
| **MCP-UI / MCP Apps** | Anthropic ecosystem | HTML+JS UI delivered by MCP servers, sandboxed in iframes | A2UI integrates two ways (see §6) |
| **C1** | Thesys | Hosted **LLM API** that emits UI components, React SDK renders them | A competing product, vendor-coupled, not a protocol |
| **Vercel AI SDK RSC** | Vercel | React Server Components for streaming generative UI | React/Next-only framework, not a protocol |

If your user said "A2UI" and meant Google DeepMind, that's correct. The "DeepMind" attribution is loose — A2UI is from Google, not specifically the DeepMind brand, but Gemini (DeepMind's model line) is the primary first-party agent that emits A2UI in samples.

---

## 2. How It Works Technically

### Message types (server → client)

The protocol defines four envelope types, each tagged `version: "v0.9"`:

| Message | Purpose |
|---|---|
| `createSurface` | Start a new UI surface. Includes `surfaceId`, `catalogId`, optional `theme`, and `sendDataModel` flag. |
| `updateComponents` | Append/modify component definitions on a surface. |
| `updateDataModel` | Update the data model backing the UI (uses JSON Pointer paths). |
| `deleteSurface` | Remove a surface. |

### Component model

Components are a **flat list keyed by `id`**, not a nested tree. Parent → child references happen via ID strings. Exactly one component must have `id: "root"`. This is critical for streaming: an LLM can emit `Card → references "form_container"` before it has emitted `form_container`, and rendering can begin progressively.

```json
{ "id": "root", "component": "Card", "child": "form_container" }
```

`children` can be either a static array of IDs or a **template** that iterates over a data path:

```json
"children": { "path": "/employees", "componentId": "employeeRowTemplate" }
```

Inside a template, paths resolve relatively to the current iteration scope (so `name` inside the template means `/employees/{i}/name`).

### Data model & two-way binding

The data model is a separate JSON object addressed via JSON Pointer (RFC 6901, with relative-path extension). Component props use `Dynamic*` types that accept either a literal, a `{"path": "..."}` reference, or a `{"call": fnName, "args": {...}}` function call.

Input components (`TextField`, `CheckBox`, `Slider`, `ChoicePicker`, `DateTimeInput`) are bidirectionally bound. Typing into a `TextField` updates the local data model **immediately** but only sends to the server when an action fires. This is the part that makes forms feel responsive.

### Actions (client → server)

Two flavors:

- **Server action** — fires an event back to the agent:
  ```json
  "action": {
    "event": {
      "name": "submitForm",
      "context": { "email": {"path": "/formData/email"} }
    }
  }
  ```
- **Local action** — invokes a client-side function from the catalog:
  ```json
  "action": { "functionCall": { "call": "openUrl", "args": {...} } }
  ```

Client → server messages:

```json
{ "action": {
    "name": "submitContact",
    "surfaceId": "contact_form_1",
    "sourceComponentId": "submit_button",
    "timestamp": "2026-05-09T12:00:00Z",
    "context": { "email": "x@y.com" }
}}
```

There's also a structured `error` message for client-side validation failures (path + code + message), explicitly designed for the agent to self-correct in a loop.

### Validation

Input components carry a `checks` array. Built-in validators: `required`, `regex`, `length`, `numeric`, `email`. Buttons can carry `checks` to gate enable/disable state. Validation runs client-side and the form blocks submission locally.

### Data sync

If `createSurface.sendDataModel: true`, the client appends `a2uiClientDataModel` to the metadata of every server-bound message — i.e., the agent always sees the live UI state alongside the action. This is the "collaborative editing" feature added in v0.9.

### Component vocabulary (Basic Catalog)

`Text` (Markdown), `Image`, `Icon`, `Video`, `AudioPlayer`, `Row`, `Column`, `List`, `Card`, `Tabs`, `Divider`, `Modal`, `Button`, `CheckBox`, `TextField`, `DateTimeInput`, `ChoicePicker`, `Slider`.

**Key v0.9 philosophy shift:** the catalog was renamed from "Standard" to "Basic" because *"frontend developers don't want new components — they already have a design system."* The catalog is meant to be a starting point; you're expected to define your own.

### Function vocabulary

`required`, `regex`, `length`, `numeric`, `email`, `formatString` (with `${}` interpolation), `formatNumber`, `formatCurrency`, `formatDate`, `pluralize`, `openUrl`, `and`/`or`/`not`. Catalogs can declare additional client-defined functions.

### Transport bindings

A2UI is transport-agnostic. Documented bindings:

- **A2A 1.0** (the natural pairing — Google's agent-to-agent protocol)
- **AG-UI** ("any agent that already speaks AG-UI can drive A2UI v0.9 on day zero")
- **MCP**
- **WebSockets / SSE+JSON-RPC / REST**

Requirements: ordered delivery, message framing, metadata support. Optional bidirectional channel (needed for actions).

### Complete minimal example (JSONL)

```jsonl
{"version":"v0.9","createSurface":{"surfaceId":"contact_form_1","catalogId":"https://a2ui.org/specification/v0_9/basic_catalog.json","sendDataModel":true}}
{"version":"v0.9","updateComponents":{"surfaceId":"contact_form_1","components":[{"id":"root","component":"Card","child":"form_container"},{"id":"form_container","component":"Column","children":["header","email_field","submit_button"]},{"id":"header","component":"Text","text":"# Contact","variant":"h2"},{"id":"email_field","component":"TextField","label":"Email","value":{"path":"/contact/email"},"checks":[{"call":"email","args":{"value":{"path":"/contact/email"}},"message":"Valid email required"}]},{"id":"submit_button","component":"Button","text":"Send","action":{"event":{"name":"submitContact","context":{"email":{"path":"/contact/email"}}}}}]}}
{"version":"v0.9","updateDataModel":{"surfaceId":"contact_form_1","path":"/contact","value":{"email":""}}}
```

---

## 3. Reference Implementations

### Official SDKs (in `google/A2UI`)

**Client renderers:**
- **Lit** (web) — most mature, the demo target
- **Angular** — first-class, used in MCP samples
- **Flutter** — via the GenUI SDK (Personal Health Companion, Life Goal Simulator are public open-source apps)
- **React** — via AG-UI/CopilotKit integration (`A2UIMessageRenderer`)
- **Jetpack Compose** — planned
- **SwiftUI** — planned

**Agent SDKs:**
- **Python**: `pip install a2ui-agent-sdk` — handles catalog registration, schema management, system prompt generation, and stream parsing/validation
- **Gemini** + **ADK** (Agent Development Kit) — first-party
- **AG2 / AutoGen** — native `A2UIAgent`
- **LangGraph**, **CrewAI** — supported via AG-UI middleware
- **Go**, **Kotlin** — coming soon

### Sample apps
- Restaurant Finder (Lit + Gemini)
- A2UI Theater — pre-built streaming scenarios for testing renderers
- A2UI Composer — visual editor
- Widget Builder
- MCP Apps Calculator (Angular client + Python MCP server + ADK proxy agent)

### Quickstart

```bash
git clone https://github.com/google/A2UI.git
cd A2UI
export GEMINI_API_KEY="..."
cd samples/client/lit
npm run demo:restaurant
```

### CopilotKit's repo
`github.com/CopilotKit/generative-ui` — examples for AG-UI, A2UI, and MCP Apps side by side. Best place to study the full-stack React integration.

---

## 4. Comparison to Alternatives

| Feature | **A2UI** | **AG-UI** (CopilotKit) | **Vercel AI SDK (RSC)** | **Thesys C1** | **OpenAI structured outputs + custom render** |
|---|---|---|---|---|---|
| Layer | Payload format | Transport / event protocol | Framework | Hosted LLM API | DIY |
| Transport agnostic | Yes (A2A, AG-UI, MCP, WS, REST) | Is the transport | No (Next.js + SSE) | No (proprietary API) | DIY |
| Cross-platform | Yes — web, mobile, desktop | Web SDKs primarily | React only | React only | Whatever you build |
| Streaming | Yes, progressive component-by-component | Yes, event stream | Yes (RSC) | Yes | DIY |
| Security model | Catalog of pre-approved components, no code over wire | Transport only — security is downstream | Server-rendered React (sandboxed by SSR) | Vendor-controlled component set | DIY |
| Vendor coupling | Open standard, Apache 2.0 | Open standard, MIT | Tied to Vercel/Next | Hosted SaaS, proprietary | None |
| Agent-side state sync | Built-in (`sendDataModel`) | Strong (state events) | Weak (server-side state) | Built-in | DIY |
| Two-way input binding | Yes | Via app code | Via React state | Yes | DIY |
| Form validation | Built-in (`checks` + functions) | App-level | App-level | Built-in | DIY |
| Best at | Multi-platform, multi-agent, cross-trust-boundary UIs | Real-time bidirectional agent ↔ frontend wiring | Fast Next.js generative UI prototypes | Fastest path if you're OK with vendor lock | Total control |
| Worst at | Single-stack web hackathons (overhead vs gain) | Defining what to render — that's not its job | Anything non-React, anything cross-platform | Self-hosting, customization | Everything is on you |

**A2UI and AG-UI are complementary, not competitors.** AG-UI is the pipe; A2UI is the payload. CopilotKit ships them together. If you're doing a hackathon and want maximum framework leverage in React, the practical pattern is: agent emits A2UI JSON → AG-UI transports it → CopilotKit's `A2UIMessageRenderer` renders it.

**When to pick A2UI** for the user's case (LLM-driven monitoring dashboard, exposed via MCP):
- You want the agent to emit the dashboard layout, not just its data
- You want the dashboard to be consumable from any LLM chat surface (Claude, ChatGPT, etc.) via MCP — A2UI is the only protocol on this list with a documented MCP MIME type
- You don't want to ship HTML across trust boundaries
- You want the client to own the design system and you to be able to swap renderers later

**When to skip A2UI:**
- You only care about Next.js + your own LLM → Vercel RSC is faster
- You want a hosted "just works" solution and accept lock-in → Thesys C1
- Your dashboard is not LLM-driven; it's a regular dashboard with LLM data → don't bother

---

## 5. Known Limitations / Gotchas (24-48h hackathon lens)

1. **v0.9 is still pre-1.0.** Spec is described as "production-ready" but explicitly evolving. Expect to pin versions.
2. **The Basic Catalog is intentionally minimal.** No native chart, table, or graph component. For a monitoring dashboard you will need to define custom catalog entries (e.g., `LineChart`, `Sparkline`, `MetricCard`) and bind them to your renderer (Recharts / D3 / etc.). Plan for ~3-4 hours on this.
3. **MCP App sandbox cannot use storage.** The double-iframe pattern strips `allow-same-origin`, so localStorage / sessionStorage / IndexedDB / cookies are all blocked inside the sandbox. State must round-trip through the host or the MCP server.
4. **Two MIME-type modes for MCP.** A2UI-over-MCP can mean either (a) MCP server returns an `application/json+a2ui` resource (clean, what you probably want), or (b) MCP App is HTML embedded in a sandbox that *itself* renders A2UI. These are different architectures — pick before you build.
5. **Adjacency-list IDs make debugging harder.** Components reference each other by string ID; a typo gives you a silent missing-child. Validate your output against the schema during dev.
6. **LLM JSON drift.** Even Gemini occasionally emits invalid A2UI; the spec assumes a "prompt-generate-validate-correct" loop. Budget for at least one retry path.
7. **Streaming order matters.** Transport must guarantee ordered delivery. If you use REST batches, you lose progressive rendering.
8. **No SwiftUI / Compose renderers yet** (planned, not shipped). Web (Lit, Angular, React) and Flutter are the safe bets right now.
9. **React renderer goes through AG-UI / CopilotKit.** There isn't a stand-alone "official Google React" renderer; the path is CopilotKit's `A2UIMessageRenderer`. That's another dep to add.
10. **Theme is shallow.** `theme` only carries `primaryColor`, `iconUrl`, `agentDisplayName`. Design depth comes from your renderer, not the protocol.
11. **Action context shape.** `context` is whatever the agent writes — there's no schema enforcement on the way back. You'll want a server-side validator.
12. **Documentation gaps on v0.9.** Some pages on a2ui.org still describe v0.8 patterns. When in doubt, check the v0.9 spec page directly.

---

## 6. MCP Integration Story

This is the most relevant section for the user's plan. There are **two distinct integration shapes** and they're easy to confuse.

### Shape A: MCP server returns A2UI payload (recommended for the dashboard use case)

The MCP server returns a tool call result containing a resource with MIME type `application/json+a2ui`. The host app extracts the JSON and feeds it to its A2UI MessageProcessor. Code from the official guide:

```typescript
const result = await callHostMethod('ui/fetch_dashboard_a2ui');
const a2uiResource = result.find(
  c => c.type === 'resource' && c.resource?.mimeType === 'application/json+a2ui'
);
if (a2uiResource?.resource?.text) {
  const messages = JSON.parse(a2uiResource.resource.text);
  this.processor.processMessages(messages);
}
```

User actions flow back via `ui/{actionName}` MCP tool calls:

```typescript
this.processor.events.subscribe(async event => {
  if (!event.message.userAction) return;
  const method = `ui/${event.message.userAction.name}`;
  const params = event.message.userAction.context;
  const result = await callHostMethod(method, params);
  // Parse and render returned A2UI updates
});
```

**This is the architecture the user wants** for "expose this as an MCP server accessible from any LLM chat window." The MCP server emits A2UI; any host that knows A2UI renders it. Hosts that *don't* know A2UI will at minimum see structured JSON.

### Shape B: A2UI hosts MCP Apps (third-party HTML in sandbox)

The flip side. Used when you want to embed an existing MCP App (HTML/JS) inside an A2UI surface. Uses a double-iframe sandbox (intermediate proxy iframe + inner `srcdoc` iframe with `sandbox="allow-scripts allow-forms allow-popups allow-modals"` *without* `allow-same-origin`). JSON-RPC over `postMessage` bridges them. Tools called via `bridge.callTool()`.

A2UI message that mounts an MCP app:
```json
{ "type": "custom", "name": "McpApp",
  "properties": { "content": "<h1>Hello</h1>", "title": "My MCP App" } }
```

Probably **not** what the user wants for the hackathon — adds a sandbox layer for code that he controls.

### Reality check on "any LLM chat window"

- **Claude Desktop / Claude Code MCP**: today these don't natively render A2UI. They'll get structured JSON. Two ways to win: (i) ship a web companion app the MCP server points the user to, where the actual A2UI rendering happens; (ii) wait for / build a renderer host that wraps Claude. Don't expect Claude Desktop to render dashboards out of the box.
- **ChatGPT MCP / Apps SDK**: ChatGPT has a separate "Apps SDK" with its own HTML-iframe rendering model (closer to MCP Apps, Shape B above). A2UI works there but as embedded content, not native widgets.
- **CopilotKit + AG-UI host**: this is the path of least resistance — your own React app embeds an AG-UI host and an `A2UIMessageRenderer`, and your MCP server is consumed by an agent inside that app. This is what most launch-partner demos actually look like.

So the honest framing for the hackathon: A2UI gives you a **portable payload** that works today inside an AG-UI/CopilotKit host you control, and is **forward-compatible** with whatever native rendering shows up in Claude / ChatGPT / Gemini chat surfaces. If "render natively in any LLM chat window today" is the hard requirement, A2UI alone doesn't solve that — no protocol does. If "render natively in our app today, and be portable when chat surfaces catch up" is the goal, A2UI is the best bet on the table.

---

## 7. Recommended Hackathon Architecture

For an LLM-driven monitoring dashboard exposed as MCP:

```
   Monitoring data sources (Prometheus / cloud APIs / logs)
              │
              ▼
   ┌──────────────────────────────────────┐
   │  MCP Server (Python or TS)            │
   │  - tools/list: query_metric, etc.     │
   │  - tools/call returns:                │
   │      application/json+a2ui resource   │
   │  - LLM-side: agent uses Gemini /      │
   │      Claude to compose A2UI from data │
   └──────────────────────────────────────┘
              │  A2UI JSONL stream
              ▼
   ┌──────────────────────────────────────┐
   │  Host app (React + CopilotKit +       │
   │  AG-UI runtime + A2UIMessageRenderer) │
   │  - Custom catalog: MetricCard,        │
   │    LineChart, AlertBanner, etc.       │
   │  - Bound to Recharts                  │
   └──────────────────────────────────────┘
```

**Time budget:**
- 4h — define custom catalog (`MetricCard`, `LineChart`, `AlertBanner`, `LogTail`) + bind to Recharts/your chart lib
- 4h — wire MCP server with Python A2UI agent SDK + Gemini for layout generation
- 4h — host app: scaffold from CopilotKit's `generative-ui` example
- 4h — prompt engineering for the agent to compose dashboards from metrics
- 4-8h — polish, demo data, edge cases

Skip if tight: SwiftUI/Compose renderers, full theme system, MCP App sandboxing.

---

## Sources

- [a2ui.org — What is A2UI](https://a2ui.org/introduction/what-is-a2ui/)
- [a2ui.org — v0.9 Specification](https://a2ui.org/specification/v0.9-a2ui/)
- [a2ui.org — v0.8 Specification](https://a2ui.org/specification/v0.8-a2ui/)
- [a2ui.org — MCP Apps in A2UI](https://a2ui.org/guides/mcp-apps-in-a2ui/)
- [a2ui.org — A2UI in MCP Apps](https://a2ui.org/guides/a2ui-in-mcp-apps/)
- [github.com/google/A2UI](https://github.com/google/A2UI)
- [Google Developers Blog — Introducing A2UI](https://developers.googleblog.com/introducing-a2ui-an-open-project-for-agent-driven-interfaces/)
- [Google Developers Blog — A2UI v0.9](https://developers.googleblog.com/a2ui-v0-9-generative-ui/)
- [CopilotKit — Build with A2UI + AG-UI](https://www.copilotkit.ai/blog/build-with-googles-new-a2ui-spec-agent-user-interfaces-with-a2ui-ag-ui)
- [CopilotKit — AG-UI and A2UI Differences](https://www.copilotkit.ai/ag-ui-and-a2ui)
- [CopilotKit — State of Agentic UI](https://www.copilotkit.ai/blog/the-state-of-agentic-ui-comparing-ag-ui-mcp-ui-and-a2ui-protocols)
- [CopilotKit/generative-ui examples](https://github.com/CopilotKit/generative-ui)
- [Google Workspace — Build a Chat app with Agent2UI](https://developers.google.com/workspace/add-ons/chat/quickstart-a2ui-agent)
- [QubitTool — A2UI vs AG-UI vs Vercel](https://qubittool.com/blog/a2ui-vs-ag-ui-vercel-agent-ui-comparison)
- [Thesys C1 (for comparison)](https://www.thesys.dev/)
