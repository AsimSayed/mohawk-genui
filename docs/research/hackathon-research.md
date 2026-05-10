# Hackathon Research: Generative UI Global Hackathon — Agentic Interfaces

Researched 2026-05-09. The Seattle handbook URL (https://seattle.aitinkerers.org/hackathons/h_x_n9rN2gpzc/handbook) returns **HTTP 403 Forbidden** — gated to registered participants. The SF mirror (`h_FZX7ihFWcHA`) and the Seattle root (`/hackathons/h_x_n9rN2gpzc`) also 403. Information below is reconstructed from the public landing pages, Luma listing, the AI Tinkerers SF/Hyderabad event pages, the Meetup mirror, and the public starter kit README.

---

## 1. Hackathon

### Event identity
- **Name (verbatim):** "Generative UI Global Hackathon: Agentic Interfaces"
- **Theme confirmed:** Yes — "Generative UI" + "Agentic Interfaces" subtitle. The starter kit's tagline reads: *"Built for the Generative UI Global Hackathon: Agentic Interfaces."*
- **Format:** Synchronized 6-hour build session running simultaneously across 18 AI Tinkerers cities on 4 continents, plus a virtual track.

### Dates / duration
- **Date:** Saturday, May 9, 2026 (today).
- **Local block:** 12:00 PM – 6:00 PM PT (Seattle), 6 hours.
- **Submissions due:** 6:00 PM local, via the global hackathon portal.
- **Results announced:** Friday, May 15, 2026.
- **Materials drop:** Starter kits + boilerplate shared in portal Message Center at 12:30 PM.

### Sponsors / partners
- **Presenting sponsors:** Google DeepMind, CopilotKit
- **Supporting:** Manufact, LangChain, AI Tinkerers
- **Tooling provided:** API credits, starter kits, "global prize pool plus city-level awards"
- No evidence of sponsor-specific *separate* tracks in public materials — sponsors are bundled into the unified theme.

### Prizes (publicly stated)
- **1st place (winning team):** Mac Minis for the whole team
- **2nd place (runner-up team):** Meta Ray-Ban Glasses for the whole team
- City-level awards plus a global prize pool (details only visible inside the gated handbook).

### Required protocols / frameworks
The public messaging is explicit that the hackathon is built around **three named generative UI protocols**:
1. **A2UI** (Google's open protocol — "agents send fully interactive UI components instead of plain text")
2. **AG-UI** (CopilotKit's protocol)
3. **MCP Apps** (Anthropic's MCP extended for runtime UI surfaces, e.g. Claude / ChatGPT app-mode)

These are presented as the supported palette — not all required, but at least one is expected. The starter kit also bundles a fourth tier ("Controlled" — `useComponent` direct React).

### Definition of "generative UI" (verbatim from the starter kit README — same author/sponsor)
> "'Generative UI' describes any AI-driven interface that the agent **chooses, composes, or writes at runtime**. Approaches sit on a spectrum — from **more control** on one end to **more flexibility** on the other — and most real apps mix several tiers."

The spectrum:
- **Controlled** (`useComponent`): predefined React components, agent picks + supplies props.
- **Declarative** (`A2UI`): agent emits a schema, renderer maps it to a catalog. "Balance of control + flexibility… particularly effective for the long tail of user interactions."
- **Open-ended** (`MCP Apps`, `openGenerativeUI`): agent generates raw HTML in a sandboxed double-iframe. "Wild West… most flexible… hardest to style consistently."

### Judging criteria (synthesized from public sources — *not* the gated handbook)
The public SF and Hyderabad pages frame evaluation around **working code, originality, and effective use of generative UI**. The pitch lists four capabilities judges reward:
- **Dynamic Component Generation**
- **Agentic Feedback Loops**
- **Latency-Optimized Rendering**
- **Tool-Enabled Interfaces**

Caveat: precise rubric weights are inside the gated handbook.

### Submission requirements (publicly visible)
- Submit through the **global hackathon portal** by 6:00 PM local.
- "Working code" expected (functional prototype).
- Demo video, deployed URL, and exact GitHub-repo requirements are **not visible publicly** — they live behind the handbook gate.
- The Luma page notes "Registration limited. Proven builders only" — registration on the AI Tinkerers platform is required (not just Luma).

### Rules
Beyond the 6-hour synchronous window and portal submission, no rules are publicly visible. The handbook gate hides anything stricter.

---

## 2. Starter Kit — `jerelvelarde/Generative-UI-Global-Hackathon-Starter-Kit`

Public, MIT-licensed, TypeScript-primary. 32 stars, 35 forks, last pushed 2026-05-09 21:26 UTC (actively updated up to event start).

### Pre-wired stack (verbatim from README)
| Layer | Choice |
|---|---|
| LLM (default) | **Gemini 3.1 Flash-Lite** (`gemini-3.1-flash-lite`) — swappable to Gemini 3 Pro Preview / Flash / Claude / OpenAI via one-line edit in `apps/agent/src/runtime.py` (`_gemini_llm`) |
| UI framework | Next.js 15 + React 19 (App Router, port **3010**) |
| Agent runtime | **LangChain Deep Agents** (Python, LangGraph) — `apps/agent/`, port 8133 |
| Generative UI rendering | **All three tiers wired**: Controlled (`useComponent`), Declarative (**A2UI**), Open-ended (MCP Apps via `openGenerativeUI`) |
| Chat/runtime layer | **CopilotKit v2** + CopilotKit Intelligence (Postgres-backed durable threads) |
| BFF | Hono runtime, port 4010 (separate from Next because CopilotKit v2 runtime bundles express transitively and breaks turbopack) |
| MCP server (deployable) | `apps/mcp/` built on **mcp-use** (Manufact), port 3011, deploy with `npm run -w mcp deploy` to Manufact Cloud |
| External MCP integration | Notion MCP via `npx -y @notionhq/notion-mcp-server` (swap-in pattern documented for Linear / Slack / GitHub / Drive) |
| Code-execution sandbox | **Daytona** (sub-90ms sandboxes for AI-generated Python/TS) |
| Local infra | Docker Compose: Postgres (5436), Redis (6382), Intelligence composite (4213/4413) |
| Vibe-coding skills | 11 skills pre-installed in `.agent/`, `.claude/`, `.cursor/`: 8 CopilotKit + 3 MCP (`mcp-builder`, `mcp-apps-builder`, `chatgpt-app-builder`) |

### Architecture (mermaid summary from `dev-docs/architecture.md`)

```
Browser (Canvas + Chat, Threads Drawer)
  ↓
Next.js :3010 (App Router; proxies /api/copilotkit → BFF)
  ↓
BFF :4010 — Hono (CopilotRuntime v2 + Intelligence + LangGraphAgent + mcpApps)
  ↓
├── Deep Agent :8133 (langgraph dev, Gemini Flash-Lite)
│     └── Notion MCP server (npx) → Notion Leads DB
├── Manufact MCP :3011 (mcp-use)
└── Intelligence composite :4213/4413 → Postgres :5436 + Redis :6382
```

Event flow uses **AG-UI streaming** between Runtime and Deep Agent. Intelligence persists every thread.

### Example domain
The opinionated demo is an **"AI Workshop Provider Community" lead-form** — agent reads a Notion DB, renders lead cards on a canvas, drafts outreach emails (HITL via `EmailDraftCard.tsx`), shows pipeline charts. Trigger phrase: *"Import the workshop leads and draft outreach to the top 5."*

### Opinionated protocol stance
The kit is wired for all three generative UI tiers, but commits to **A2UI as the declarative layer**. From the README:
> "Utilizing the A2UI specification, this method uses a schema to map agent outputs to a catalog of renderers. It offers a balance between control and flexibility… particularly effective for the long tail of user interactions."

A2UI components stream from Gemini through CopilotKit's renderer. Browse the **custom catalog** at `https://a2ui-composer.ag-ui.com/custom-catalog`. Vercel AI SDK and C1 are **not used** anywhere in this kit.

### Top-level file structure
```
.
├── .agent/skills/       # 11 vendored skills (CopilotKit + MCP)
├── .claude/skills/      # mirror for Claude Code
├── .cursor/skills/      # mirror for Cursor
├── .env.example         # Gemini, Anthropic, CopilotKit license, Notion, ports
├── apps/
│   ├── frontend/        # Next.js 15 + React 19 (port 3010)
│   │   └── src/app/leads/page.tsx        # the canvas
│   │   └── src/components/leads/         # LeadCard, PipelineBoard, QuickStats…
│   │   └── src/components/leads/inline/  # EmailDraftCard, LeadMiniCard
│   │   └── src/components/copilot/       # CopilotKitProviderShell, ToolFallbackCard
│   ├── bff/             # Hono runtime (port 4010)
│   │   └── src/server.ts
│   ├── agent/           # Python LangGraph Deep Agent (port 8133)
│   │   ├── main.py
│   │   ├── pyproject.toml
│   │   └── src/{canvas, lead_state, lead_store, notion_integration,
│   │              notion_mcp, notion_tools, prompts, runtime, timing}.py
│   └── mcp/             # mcp-use TypeScript MCP server (port 3011)
│       ├── index.ts
│       └── resources/{canvas-dashboard, email-draft, lead-demand,
│                       lead-list, lead-pipeline}/widget.tsx
├── data/notion-leads-sample/    # CSV + ZIP of seed Notion data
├── deployment/docker-compose.yml
├── dev-docs/            # architecture.md, customization.md, model-switching.md,
│                          mcp-server.md, threads.md, demo-prompts.md, troubleshooting.md
├── scripts/check-env.sh, seed-default-user.sh
└── package.json         # npm workspaces: apps/*
```

### Key dependencies
**Frontend (`apps/frontend/package.json`):**
- `@copilotkit/react-core@latest`, `@copilotkit/react-ui@latest`, `@copilotkit/runtime@latest`
- Next 15.5.15, React 19.1.1
- Full Radix UI primitive set, `motion@12`, `recharts@3`, `cmdk`, `sonner`, `vaul`, `embla-carousel`
- `@dnd-kit/core` + `@dnd-kit/sortable` for the canvas
- Tailwind 4, `tw-animate-css`, `react-shiki`, `geist` font, `zod@3`

**Agent (`apps/agent/pyproject.toml`):**
- `deepagents>=0.0.1`, `langgraph>=0.2.0`, `langchain-google-genai>=2.0.0`, `langchain-anthropic>=0.3.0`
- `copilotkit>=0.1.0`, `mcp-use>=1.7.0`, `psycopg[binary]>=3.2.0`
- `langgraph-cli[inmem]>=0.2.0`

**Notable absent:** Vercel AI SDK, C1, OpenAI SDK (Anthropic + Google only).

### Required env vars (`.env.example`)
- `GEMINI_API_KEY` (required) — from aistudio.google.com
- `AGENT_RUNTIME` ∈ `gemini-flash-deep | gemini-flash-react | claude-sonnet-4-6-react`
- `ANTHROPIC_API_KEY` (only if using Claude runtime)
- `COPILOTKIT_LICENSE_TOKEN` (run `npm run license`)
- `NOTION_TOKEN` + `NOTION_LEADS_DATABASE_ID` (per-database share required)
- Intelligence stack: `INTELLIGENCE_API_URL`, `INTELLIGENCE_GATEWAY_WS_URL`, `INTELLIGENCE_API_KEY`
- Port remaps: Postgres 5433, Redis 6381, App API 4203, Realtime Gateway 4403 (note the architecture doc uses 5436/6382/4213/4413 — discrepancy)
- `LANGGRAPH_DEPLOYMENT_URL=http://localhost:8133`
- `MCP_SERVER_URL=http://localhost:3011/mcp`

### Prerequisites
Node.js 20+, Python 3.10+, `uv` (required — `npm install` post-install runs `uv sync`), Docker Desktop running.

---

## 3. Verdict for the user's stated plan

**User's plan:** Use **A2UI**, build on **Mohawk**, **MCP-accessible**, **fleet monitoring** use case.

### What aligns
- **A2UI is a first-class supported protocol** in this hackathon — explicitly named alongside AG-UI and MCP Apps. The starter kit literally hard-wires A2UI as its declarative tier and points at the A2UI custom catalog (`a2ui-composer.ag-ui.com/custom-catalog`).
- **MCP-accessible** is dead-on. The kit ships *two* MCP surfaces (the Notion-integration MCP via `mcp-use`, and a deployable MCP App server in `apps/mcp/` for Claude/ChatGPT). The "Tool-Enabled Interfaces" judging dimension explicitly rewards this. There's a vendored `mcp-builder` + `mcp-apps-builder` + `chatgpt-app-builder` skill set.
- **Fleet monitoring** maps cleanly onto the canvas pattern (cards + pipeline + charts the agent mutates). The lead-card + pipeline-board + status-donut + recharts-driven dashboards in `apps/frontend/src/components/leads/` are 80% of what a fleet-monitoring dashboard needs — just rename the entity.

### What contradicts / constrains
- **"Mohawk" is unrecognized** in any hackathon material or the starter kit. Not a CopilotKit, A2UI, AG-UI, or MCP Apps term. If Mohawk is a separate framework or component library, it does **not** appear in the official tooling palette. **Confirm with the user what Mohawk refers to** — it may be a personal naming choice or a less-known library; if so, plan how it interoperates with A2UI's renderer model.
- **Default LLM is Gemini, not Claude.** Claude is supported but secondary. If the user wants Claude (Anthropic), set `AGENT_RUNTIME=claude-sonnet-4-6-react`. Note the README mentions `claude-sonnet-4-6-react` (older Claude) — may want to update to current Sonnet/Opus.
- **The kit is opinionated about CopilotKit + LangGraph Deep Agents.** Going pure A2UI without CopilotKit is technically possible (A2UI is its own open spec), but you lose the durable threads, the Hono BFF wiring, and the AG-UI streaming. Building from scratch means re-implementing the BFF + thread persistence + agent streaming yourself in <6 hours.
- **6-hour build window.** Submission is at 6:00 PM the same day. The starter kit boots in ~10 min once env keys are pasted; from-scratch is hostile to the timebox.
- **Daytona + sandboxing is built in.** If the fleet-monitoring demo needs to run user code or simulate fleet telemetry, Daytona is already wired.
- **Notion is the default integration** — for fleet monitoring you'll want to swap to a different MCP server (Slack/GitHub/Linear/custom). The swap procedure is one config dict in `apps/agent/src/notion_mcp.py` + prompt update.

### Recommendation framing (not a directive — user wanted exploration)
The starter kit is **strongly aligned** with three of the four user constraints (A2UI, MCP, agent-driven canvas). It removes ~4 hours of plumbing. The cost is adopting CopilotKit's runtime opinions. The single open question is what "Mohawk" means and how it fits — that's worth resolving before coding starts.

---

## Sources
- AI Tinkerers Seattle root: https://seattle.aitinkerers.org/ (handbook itself: 403)
- AI Tinkerers SF mirror page: https://sf.aitinkerers.org/p/generative-ui-global-hackathon-agentic-interfaces-sf
- AI Tinkerers Hyderabad mirror: https://hyderabad.aitinkerers.org/p/generative-ui-global-hackathon-agentic-interfaces-hyderabad (403)
- Luma virtual track: https://luma.com/29s9hkqd
- Meetup mirror: https://www.meetup.com/ai-tinkerers-portland-or/events/314447776/
- Starter kit: https://github.com/jerelvelarde/Generative-UI-Global-Hackathon-Starter-Kit
- A2UI: https://a2ui.org / https://github.com/google/A2UI
- A2UI custom catalog: https://a2ui-composer.ag-ui.com/custom-catalog
