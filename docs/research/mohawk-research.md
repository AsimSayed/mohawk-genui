# Mohawk-Nexus — Technical Research Report

**Repo:** https://github.com/rwilliamspbg-ops/Mohawk-Nexus
**Researched:** 2026-05-09
**Author:** rwilliamspbg-ops (Ryan)
**License:** None (no LICENSE file in repo)

---

## TL;DR — what this repo actually is

Mohawk-Nexus is **a documentation site + a static HTML hackathon demo**, not a working backend. It is 29 files: ~20 markdown documents and 3 standalone HTML pages with embedded JavaScript. There is **no Python package, no Go module, no TypeScript SDK** in this repo, despite the API reference doc claiming `pip install mohawk-nexus`, `go get .../consensus`, and `npm install @mohawk-nexus/orchestration`. Those packages do not exist as code in this repository.

The repo's purpose is to *narrate* and *visualize* a federated-learning protocol whose actual code lives in a sibling repo (`Sovereign-Mohawk-Proto`). For hackathon partnership purposes, Mohawk-Nexus is the **storyboard, pitch deck, and demo shell**, not a runtime you can integrate against.

The "Waymo fleet monitoring" framing in `site/index.html` is also a fiction layer — vehicles, charging stations, and metrics are all hardcoded JS objects with `setInterval` random walks. There is no real fleet, no real telemetry source, no real backend.

---

## 1. Repo inventory (full)

| File | LOC | Real code? |
|---|---|---|
| `README.md` | 327 | Documentation index |
| `00-GETTING-STARTED.md` … `07-ROADMAP.md` | ~2700 total | Doc-only, references infra that doesn't exist in repo |
| `ARCHITECTURE.md`, `CONTRIBUTING.md`, `INDEX.md` | ~830 | Duplicate/older docs |
| `HACKATHON-*.md`, `PITCH.md`, `QUICK-REF.md`, `SAVED-FOR-TOMORROW.md` | ~1750 | Hackathon planning + pitch scripts |
| `site/index.html` | 2283 | **Real**: monolithic dashboard (two HTML docs concatenated in one file) |
| `site/index-agentic-console.html` | 1315 | Real: marketing console page |
| `site/minimal-ui.html` | 238 | Real: minimal Prometheus-querying UI |
| `.github/workflows/deploy-pages.yml` | 38 | Deploys `site/` to GitHub Pages |
| `hackathon-prep.sh`, `init-repo.sh`, `morning-launcher.sh` | small | Shell helpers |
| `docs`, `scripts` | empty | Zero-byte placeholder files |

No `package.json`, no `go.mod`, no `requirements.txt`, no `Dockerfile`, no `docker-compose.yml`, no `tests/`, no `examples/`, no `modules/`, no `config/`. The deployment doc references `docker/docker-compose.yml` and `kubectl rollout deployment/mohawk-core` — none of those manifests are in the repo.

---

## 2. Architecture (claimed vs. real)

### What the docs claim (`01-ARCHITECTURE.md`)

A 6-layer stack: Hardware (TPM 2.0 + XMSS) → Cryptographic (zk-SNARKs Groth16) → Consensus (BFT + Lean4 proofs) → Aggregation (Mohawk Protocol streaming, "224x memory reduction") → Orchestration (Sovereign-Map-V2, Prometheus/Grafana) → Application (Oncology, Agriculture, Climate, Supply Chain). Targets 10M–100M+ federated-learning nodes. None of this exists in this repo as code.

### What's actually implemented (in the HTML+JS)

- **`site/index.html`** is two HTML documents concatenated. The first is a "Nexus Control Center" multi-user dashboard (role selector, settings modal, command audit). The second is a "Waymo Fleet Monitoring" dashboard with a Leaflet map. They share the same page namespace and tab system.
- **Frontend stack:** plain HTML+CSS+JS, Leaflet 1.9.4 from CDN, OpenStreetMap tiles. No frameworks.
- **Data:** in-browser arrays (`fleetRoster`, `chargingStations`, `areas`, `fleetMetrics`) updated by `setInterval` random walks every 3–5 seconds.
- **"Real-time" updates:** there is no WebSocket. The only `WebSocket` reference in the codebase is a comment that says `// WebSocket-style updates` above a `setInterval`. The `04-API-REFERENCE.md` doc shows a `ws://localhost:8080/stream/updates` endpoint, but no server in the repo serves it.
- **Crypto:** `crypto.subtle.digest('SHA-256', ...)` is used to hash `vehicleId|updateType|updateValue|timestamp|nonce` into what the UI labels as an "attestation proof." This is a SHA-256 of a string, not a TPM quote, not a zk-SNARK, not signed.
- **Prometheus integration:** the only real external integration. `connectPrometheus()` (line 2210) calls `GET {base}/api/v1/query?query=...` against a user-supplied Prometheus URL, defaulting to `http://localhost:9090`. The four queries are:
  - `consensus_rounds_total`
  - `nodes_participating`
  - `histogram_quantile(0.95, rate(aggregation_latency_ms_bucket[5m]))`
  - `update_verification_errors`
  The Prometheus server itself is **not** in this repo. You must run your own and expose those metric names.

---

## 3. Integration points for a generative-UI dashboard

If the partner is actually running `Sovereign-Mohawk-Proto` (the sibling repo) alongside, you have **one real integration surface and several mock surfaces**.

### Real integration: Prometheus

```
GET {prom_base}/api/v1/query?query=<promql>
```

This is the standard Prometheus HTTP API. Any PromQL works. For "are there sensor anomalies?" — you'd need Mohawk to actually export anomaly metrics, which neither repo does today. You'd either:

1. Add your own Prometheus exporter that surfaces fleet/sensor metrics under names you choose, then ask the GenUI to PromQL them.
2. Skip Prometheus and feed your dashboard from your own simulated fleet substrate.

### Mock surfaces (in-page JS) you can call from a GenUI

These are functions defined in `site/index.html`; they are not network endpoints, but if your GenUI lives in the same page or reuses the JS, you can drive them:

- `recallVehicle(vehicleId)` (line 1968) — animates a vehicle to nearest charging station, sets `battery=100`, `status='idle'`, fires an `alert()`.
- `sendSecureUpdate()` (line 2141) — reads form fields, generates SHA-256 "proof", appends to `auditLog`.
- `dispatchVehicles()` (line 2106) — alert-only stub.
- `fleetRoster`, `chargingStations`, `areas`, `fleetMetrics`, `vehicleLocations` — global mutable arrays you can read and mutate.

### Endpoints the docs *claim* but the repo doesn't implement

From `04-API-REFERENCE.md` (do not assume any of these exist):
- `GET /health`, `GET /api/v1/model/latest`, `POST /api/v1/update/submit`, `GET /metrics`, `WS /stream/updates`. No server code, no route definitions, no docker image to run.

### Mapping the partner's example questions to actually-callable surfaces

| Question | Today (this repo only) | What you'd need to add |
|---|---|---|
| "How many vehicles need to be called back to charging?" | Compute from JS array: `fleetRoster.filter(v => v.battery < 30).length`. There is also `idleVehicles` in `fleetMetrics`. | Trivial; already available client-side. |
| "Are there sensor anomalies?" | Nothing exists. No sensor data model, no anomaly metric, no detector. | You must invent the schema and detector. |
| "Are any vehicles in incident state?" | `fleetRoster.filter(v => v.status === 'incident')`, mirrored in `fleetMetrics.incidentCount`. | Already in JS, no API. |
| "What's the fleet utilization?" | `fleetMetrics.efficiency` (a hardcoded simulated number). | Already in JS. |

---

## 4. Noise / anomaly / guardrail / safe-deploy claims — verification

The user mentioned Mohawk handles "detecting noise in the network", "guardrails + compliance", and "safely deploying features to all end-nodes." Verifying each:

### "Detecting noise in the network"

**Not implemented.** The only `noise` token in the codebase is a CSS class for a visual grain overlay:
```css
.noise {  /* site/index-agentic-console.html line 40 */
  background-image: radial-gradient(rgba(255, 255, 255, 0.04) 0.7px, transparent 0.7px);
  ...
}
```
No signal processing, no statistical detection, no outlier detection in JS or docs. `07-ROADMAP.md` line 58 lists `[ ] Real-time anomaly detection` as a 2026-H2 unchecked roadmap item, and line 159 mentions "Anomaly detection (no human review needed)" as a future capability. **This is aspirational.**

### "Guardrails + compliance"

**Aspirational/documentation-only.** `06-SECURITY.md` describes HIPAA, GDPR Article 32, DPIA generation, RBAC, MFA, mTLS, key rotation, AES-256-GCM at rest, TLS 1.3 in transit, retention policies. **None of these are enforced anywhere in this repo's code.** The "DPIA generation" example invokes `kubectl exec ... ./generate-dpia.sh` — that script is not in this repo.

The only "guardrail" actually in the JS is `if (!vehicleId || !updateType || !updateValue) { alert('Please fill in all fields'); }` — a form-validation alert in `sendSecureUpdate()`.

The "compliance audit trail" in the UI is `auditLog.unshift({...})` — pushed into an in-memory JS array, not persisted, not signed by anything but a SHA-256 of a concatenated string.

### "Safely deploying features to all end-nodes"

**Not implemented.** `02-DEPLOYMENT.md` shows `kubectl rollout` commands for `deployment/mohawk-core` — those manifests don't exist in the repo. There is no canary controller, no feature flag system, no rollout orchestrator, no rollback mechanism. The "Send Secure Update" button in the dashboard targets a single vehicle in JS state and changes its `status` to `'idle'` — that's the entire "deployment" path.

**Bottom line:** noise detection, compliance enforcement, and safe rollout are **pitch-narrative and roadmap items**, not features. If the hackathon needs to *demo* these, you and Ryan will be building them, not consuming them.

---

## 5. Tech stack

- **Frontend:** vanilla HTML/CSS/JS, no build step, no framework. Leaflet 1.9.4 (CDN) for maps, OpenStreetMap tiles. Web Crypto API for SHA-256.
- **Backend:** none in this repo.
- **Hosting:** GitHub Pages via `.github/workflows/deploy-pages.yml`, publishing the `site/` directory.
- **External dependencies (runtime, optional):** a Prometheus server at `http://localhost:9090` exposing four custom metric names (`consensus_rounds_total`, `nodes_participating`, `aggregation_latency_ms_bucket`, `update_verification_errors`).
- **Languages claimed in docs but absent from repo:** Go, Python, TypeScript, Lean4. The sibling `Sovereign-Mohawk-Proto` repo has the actual Go (612KB), Python (458KB), Lean (105KB), and Rust code. If Ryan plans to lean on real Mohawk code, that's the repo to integrate against.

---

## 6. Maturity

- **Created:** 2026-05-04 (5 days before research date)
- **Last push:** 2026-05-09 (today)
- **Total commits:** 24
- **Stars / forks / issues:** 1 / 0 / 0 open issues, no PRs open, 1 closed PR
- **Tests:** zero. No `test/`, `tests/`, `*.test.*`, `*.spec.*` files anywhere.
- **CI:** one GitHub Actions workflow that just deploys static HTML to Pages. No lint, no typecheck, no tests.
- **Verdict:** **prototype/demo-grade**, written for a hackathon. The commit messages tell the story: "Add Prometheus live integration", "Wire frontend to live Prometheus", "Add files via upload", "Align hackathon demo with Prometheus proof flow". The repo was visibly authored as a one-week sprint to produce a judge-facing demo.

---

## 7. Sample data / fixtures available

You can use the in-page JS state as a starting fleet substrate. Defined in `site/index.html` lines ~1858–1910:

- **8 vehicles** (`fleetRoster`): IDs `WAY-001` through `WAY-008`, with fields `{ id, area, status: 'active'|'idle'|'incident', miles, battery, time }`.
- **6 SF neighborhoods** (`areas`): `{ name, vehicles, active, idle, lastUpdate }`.
- **6 charging stations** (`chargingStations`): `{ name, lat, lng, slots }` clustered around SF lat/lng.
- **10 fleet-level KPIs** (`fleetMetrics`): totalVehicles=847, activeVehicles=624, idleVehicles=156, incidentCount=3, efficiency=94.2, milesDriven=127400, etc.
- **Vehicle positions** (`vehicleLocations`): generated at page load by jittering each vehicle near a station, then random-walked.

**What's missing for a credible fleet substrate:**
- No sensor data model (no temperature/vibration/lidar/camera fields). You'd invent these.
- No event log of any kind beyond the in-memory `auditLog` (commands sent in this session only).
- No historical/time-series data — every reload starts from the same hardcoded state.
- No vehicle telemetry beyond `miles`, `battery`, `status`. No speed, heading, route, occupancy, fault codes.
- No real geospatial routing — `recallVehicle` does a straight-line interpolation, not actual routing.
- No multi-tenant or fleet-of-fleets concept; everything is one Waymo-flavored fleet in SF.

**Recommendation for hackathon:** generate a synthetic fleet substrate yourself (something like 50–500 vehicles with richer telemetry: GPS, battery, speed, sensor health, last-seen, fault codes, software version) and either (a) push it to a Prometheus exporter so the existing dashboard can display real-looking metrics, or (b) build your GenUI directly on top of your synthetic store and use Mohawk-Nexus only as the *visual style reference* and *narrative wrapping* for the demo.

---

## 8. Sibling repo: `Sovereign-Mohawk-Proto` (relevant context)

If Ryan plans to demo "real" Mohawk code, this sibling repo (https://github.com/rwilliamspbg-ops/Sovereign-Mohawk-Proto) is where it lives:

- **Created:** 2026-02-10, last push 2026-05-09. 8 stars, 1 fork, Apache 2.0.
- **Language mix:** Go 612KB, Python 458KB, Shell 162KB, Lean 105KB, HTML 81KB, Rust 4.5KB.
- **Top-level dirs:** `.github/`, `cmd/`, `node/`, `sdk/`, `internal/`, `host/`, `proofs/`, `wasm-modules/`, `helm/`, `deploy/`, `docker/`, `monitoring/`, `grafana/`, `tests/`, `test/`, `test-results/`, `chaos-reports/`, `captured_artifacts/`, `results/`, `assets/`, `docs/`, `scripts/`, `src/`.
- **Description:** "High-scale Federated Learning (10M nodes) with formal BFT verification. Features 10ms zk-SNARKs and a 2026 PQC Overhaul... Includes Go node agent + Python SDK v2."
- **Significance:** this is the repo whose existence makes Mohawk-Nexus's claims partially defensible. If you plan to call into "real Mohawk", you call into Sovereign-Mohawk-Proto — its `sdk/` and `cmd/` directories are where the actual binaries live. I did not deep-read this repo for this report; if needed, do a follow-up pass focused on `sdk/`, `cmd/`, and `monitoring/` to see what HTTP/gRPC surface it exposes and what Prometheus metrics it actually emits.

---

## 9. Recommendation for the partnership

Treat Mohawk-Nexus as **a brand, a pitch, and a Leaflet-based demo shell** — not as a backend you integrate against. Concretely:

1. **For the GenUI dashboard:** don't try to "call Mohawk APIs" — there are none in this repo. Either (a) build a thin Prometheus exporter under your control and surface fleet/anomaly metrics from there (matches the existing dashboard's only real integration), or (b) ignore Prometheus entirely and let the GenUI read from your own simulated fleet store.
2. **For "noise / guardrails / safe rollout":** these are pitch-narrative, not features. You and Ryan will be building any of them you want to demo. Decide early which one is worth implementing for real vs. faking convincingly.
3. **For sample data:** the 8-vehicle SF Waymo dataset in `site/index.html` is too thin to anchor a hackathon demo. Generate a richer synthetic fleet (with explicit sensor channels and a scriptable anomaly injector) and feed both the existing UI and your GenUI from it.
4. **For the actual Mohawk runtime:** if Ryan wants to demo real federated-learning aggregation, the sibling `Sovereign-Mohawk-Proto` repo is the integration target. Plan an explicit follow-up to map its real surface area before committing your dashboard to call into it.
5. **For the demo narrative:** Ryan has invested heavily in the "agentic sovereignty / sustainability / verification" framing across `PITCH.md`, `HACKATHON-*.md`. If your GenUI keeps that framing, you inherit a fully-rehearsed pitch deck. Diverging from that framing means rebuilding the story.
