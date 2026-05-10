# Alignment Brief — Mohawk Agentic Sovereignty Console

**For:** Asim, Ryan, anyone joining the team mid-sprint
**Read time:** 5 min
**Last updated:** 2026-05-09 (build day)

---

## What we're building (one sentence)

**A generative-UI fleet operator console that turns Mohawk's sovereign monitoring backend into a tangible product judges can feel — anomalies, recalls, and OTA rollouts that are visibly verified by Byzantine consensus and viewable both as live UI and via a Prometheus `:9090` mirror.**

## Why this framing

Ryan's Mohawk is a strong infrastructure thesis (decentralized aggregation, zk-SNARK proofs, O(d log n) memory, 30x water savings) but the existing demo is abstract — it's hard for a judge to feel why sovereignty matters. The Generative UI Global Hackathon's stated definition of generative UI is *"any AI-driven interface that the agent chooses, composes, or writes at runtime."* We use that surface to make the sovereignty story tangible: an autonomous fleet operator's console where every signal is live, every action is verified, and the layout post-designs itself around what's anomalous right now.

This is **Ryan's Sovereignty Console framing**, not a competing demo. Fleet ops is the concrete use case that makes Mohawk's abstract claims demoable.

## Pitch beats (carry verbatim)

From `mohawk-genui-reference/PITCH.md`:
- O(d log n) memory scaling vs O(n)
- 224x RAM reduction, <60MB edge runtime
- <10ms zk-SNARK proof verification
- 1/3 Byzantine tolerance
- 30x water savings at scale
- Closer: *"Infrastructure — not UI — is the frontier of AI. While everyone else is building prettier ChatGPT wrappers, we're solving the systems problem."* (We add: "and here's what it looks like when an operator actually uses it.")

## Demo arc (3–5 min)

1. **Cold open (0:00).** Console is already showing 3 anomalies in the SF Waymo fleet. Map is zoomed to the anomaly cluster. KPIs are hidden because nothing else is interesting. **Proof badges visible**: "verified across 7 sovereign nodes • 8ms • 0x4e7a…" Operator hasn't asked anything yet — the layout post-designed itself. *"This isn't a dashboard someone pre-built. It's generated for the situation that exists."*
2. **Operator question (0:30).** Operator asks "How many vehicles need to be called back to the charging station?" Layout recomposes — map shrinks, a list appears, a confirmation card slides in. *"Same data, different layout. The agent picked components from an A2UI catalog."*
3. **Anomaly drill (1:30).** Operator clicks one anomaly. Vehicle drawer opens with sensor time series, a `StateTransition` pill goes idle → analyzing → verified. *"The proof state isn't a vibe. Verification is mathematical."*
4. **Sovereignty proof (2:30).** Open a terminal, `curl localhost:9090/metrics`. Same `consensus_rounds_total` and `nodes_participating` numbers visible there. *"The proof signal is mirrored outside the page. A judge could verify this from their own laptop."*
5. **Recall action (3:30).** Operator clicks "Recall WAY-003 to charging station." Confirmation card with proof preview. Confirm → `StagedRollout` component shows 5% canary → expand. *"Every destructive action is signed. Every rollout is a canary."*
6. **Close (4:30).** *"This is what infrastructure-grade AI looks like with a real interface. 30x less water, mathematically verifiable, and an operator can use it without reading a paper. Ship it."*

Optional H4 stretch tab: same UI generates over **OpenSky live aircraft** — proves protocol-not-product, kills the "is this real" objection.

## Who owns what

| Owner | Surface |
|---|---|
| **Ryan** | Pitch + Mohawk narrative (sovereignty, sustainability, Byzantine consensus, zk-SNARK, O(d log n)). Pitch deck + spoken delivery. Mohawk-Nexus repo, Prometheus integration story. |
| **Asim** | Generative UI build: A2UI catalog, custom React host, agent prompts, fleet sim + anomaly detector, proof-badge wiring, Prometheus :9090 mock endpoint. Branch `feature/fleet-genui` on the starter kit fork. |
| **Joint** | Demo rehearsal, narration handoffs, submission package. |

Asim works in isolation on a feature branch and pings Ryan when stuck. Pitch language stays Ryan's; technical claims defer to Ryan's deck.

## Tech stack (decided)

- **Foundation:** Forked [Generative UI Global Hackathon Starter Kit](https://github.com/jerelvelarde/Generative-UI-Global-Hackathon-Starter-Kit) at `~/Development/mohawk-genui`. Hybrid: keep its MCP layer + LangGraph agent + BFF, write a custom React host for the fleet visual story.
- **Runtime:** Gemini 3.1 Flash-Lite (`AGENT_RUNTIME=gemini-flash-deep`, kit default). Using Google's $25 hackathon credits — sponsor-aligned and on the well-paved path.
- **Mode:** Docker-free (no Postgres/Redis Intelligence — persistent thread history not load-bearing for this demo).
- **Protocol:** A2UI declarative payloads from agent → custom React renderer with custom catalog (no chart/table/map in A2UI's Basic Catalog, all custom).
- **Data:** Synthetic SF fleet of 50 vehicles, choreographed anomaly script. OpenSky live aircraft as H4 stretch tab.
- **Sovereignty hooks:** `ProofBadge` component on every anomaly + action result (`verified_by_nodes`, `proof_hash`, `verification_ms`). `StateTransition` pills. `NodeHealthStrip`. Prometheus `:9090` mock endpoint exposing `consensus_rounds_total`, `nodes_participating`, `aggregation_latency_ms_bucket`, `update_verification_errors` — same metrics Ryan's existing Mohawk-Nexus integration uses.

## What's NOT in scope

- Real Byzantine consensus implementation. Proof badges are visual signals; Ryan's deck makes the technical claim. Any judge asking "show me the consensus" gets pointed at `Sovereign-Mohawk-Proto` (sibling repo with real Go/Python code).
- Multi-protocol comparison demos (the hackathon allows AG-UI / A2UI / MCP Apps as protocols; we commit to A2UI declarative + AG-UI transport).
- A pretty default dashboard. The **point** is no default — layout is generated per-situation.
- Cross-host MCP demos in Claude Desktop / ChatGPT during the live pitch. Those hosts don't natively render A2UI yet. Mention as forward-looking; demo in our host.

## Honest reality checks (don't oversell)

- **Mohawk-Nexus repo (the public site Ryan ships) is mostly narrative + a static Leaflet demo.** "Noise detection / guardrails / safe-deploy" claims live in docs, not code. Ryan's deck does the storytelling; we don't claim Mohawk's code does what its README says.
- **Synthetic fleet is choreographed.** The OpenSky stretch tab (H4) is the answer to a judge probing for real data.
- **MCP-from-any-chat-window is forward-looking.** Live demo runs in our host; portability is a future-tense pitch line.

## Where to find things

| Doc | Where |
|---|---|
| Project rules + build phases | `CLAUDE.md` (root) |
| This brief | `docs/00-ALIGNMENT-BRIEF.md` |
| A2UI protocol deep-dive | `docs/research/a2ui-research.md` |
| Mohawk-Nexus repo audit | `docs/research/mohawk-research.md` |
| Hackathon + starter kit details | `docs/research/hackathon-research.md` |
| GenUI for monitoring landscape | `docs/research/genui-monitoring-research.md` |
| Ryan's pitch + plan | `~/Development/mohawk-genui-reference/PITCH.md`, `HACKATHON-GENUI-PLAN.md` |
| Live task status | `TaskList` in the active Claude Code session |

## How to start helping (60 seconds)

1. Read this brief. Skim `CLAUDE.md`.
2. Read your relevant research doc — A2UI if you're touching the renderer, Mohawk if you're touching the pitch, hackathon if you want the rules.
3. Check `TaskList` for the current build phase.
4. `cd ~/Development/mohawk-genui && git status` — confirm you're on `feature/fleet-genui`.
5. Ask Asim or Ryan in Slack/whatever before starting a phase someone else owns.

---

> Hackathon submission deadline: **6:00 PM PT, Sat May 9 2026**. Results May 15.
