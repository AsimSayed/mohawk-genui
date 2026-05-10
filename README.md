# Mohawk GenUI — Fleet Operations Console

Generative UI for autonomous fleet operations. An operator types questions in chat — *"how many vehicles need to come back to charge?"*, *"any sensor anomalies?"*, *"what's wrong with WAY-003?"* — and the dashboard generates the right components to answer. Same data, different layout per question. No pre-built panels.

Built for the [Generative UI Global Hackathon: Agentic Interfaces](https://seattle.aitinkerers.org/hackathons/h_x_n9rN2gpzc/handbook), Sat May 9 2026.

## Stack

- **Next.js 15** + React 19 (Turbopack, port 3010)
- **CopilotKit v2** (chat sidebar + reactive agent state)
- **LangGraph Deep Agent** (Python, port 8133) running **Gemini 3.1 Flash-Lite**
- **A2UI** declarative payloads from agent → custom React renderer
- **Hono BFF** (port 4000) bridging frontend ↔ agent
- Synthetic SF Waymo fleet (50 vehicles, choreographed anomaly timeline)

Forked from [`jerelvelarde/Generative-UI-Global-Hackathon-Starter-Kit`](https://github.com/jerelvelarde/Generative-UI-Global-Hackathon-Starter-Kit) — original starter docs preserved at `STARTER-KIT-README.md`.

## Run locally

Prerequisites: **Node.js 20+**, **Python 3.10+**, **[uv](https://docs.astral.sh/uv/)**. Docker not needed (we run in lean mode without persistent threads).

```bash
cp .env.example .env
cp apps/agent/.env.example apps/agent/.env
# Paste a Gemini API key (https://aistudio.google.com → Get API key)
# into BOTH .env files at GEMINI_API_KEY=

npm install      # also runs uv sync for the Python agent
npm run dev:lean # boots ui (3010) + bff (4000) + agent (8133), no docker
```

Open http://localhost:3010, type *"show me the SF fleet"* in the chat sidebar.

## Project docs

- [`CLAUDE.md`](CLAUDE.md) — project rules, build phases, file swap map
- [`docs/00-ALIGNMENT-BRIEF.md`](docs/00-ALIGNMENT-BRIEF.md) — 5-min onboarding
- [`docs/01-ELEVATOR.md`](docs/01-ELEVATOR.md) — 30-second elevator
- [`docs/research/`](docs/research/) — A2UI / Mohawk / hackathon / GenUI deep-dive research

## Demo flow

1. Cold open with empty canvas
2. *"Show me the SF fleet"* → KPI strip + map populate
3. *"Any anomalies?"* → layout recomposes, anomaly strip + zoomed map
4. *"What's wrong with WAY-003?"* → vehicle drawer slides in with sensor cells + telemetry chart
5. *"Recall WAY-003 to charging station"* → confirmation card → staged rollout

The choreographed anomaly script fires at t=15s (WAY-003 lidar spike), t=30s (WAY-017 low battery), t=45s (WAY-009 IMU incident), t=60s (WAY-024 offline drift), t=75s (WAY-031 thermal warning), t=90s (WAY-042 second lidar cluster).

## Partnership

Built with Ryan Williams ([@rwilliamspbg-ops](https://github.com/rwilliamspbg-ops)). Ryan owns the [Mohawk-Nexus](https://github.com/rwilliamspbg-ops/Mohawk-Nexus) infrastructure narrative; this repo owns the operator-facing generative UI.

## License

MIT (matching the starter kit upstream).
