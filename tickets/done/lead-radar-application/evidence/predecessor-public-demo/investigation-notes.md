# Investigation Notes — public-demo

## Investigation Meta

- Package identifier: `public-demo` (Lead Radar public free hosting)
- Request / ticket: Project Task `ai-builders-commit-hack-day-berlin-2026-7` (Project `project_c34e85f0-88b9-46f3-b5cd-65611fd8af0a`)
- Workspace root: `/home/autobyteus/workspace/aibuilders-hackday-berlin-2026-11-20/lead-radar-public-demo`
- Repository mode: Git
- Task worktree / branch: `/home/autobyteus/workspace/aibuilders-hackday-berlin-2026-11-20/lead-radar-public-demo`, branch `ticket/public-demo`
- Resolved base remote / branch / revision: `origin` (`https://github.com/ryan-zheng-teki/lead-radar.git`) / `main` / `285850f` (fetched 2026-11-22)
- Finalization target remote / branch: `origin` / `main`, fast-forward per `RELEASE.md`
- Bootstrap result: worktree created from refreshed `origin/main`; the main checkout `lead-radar/` stays on `main`, clean. The older worktree `lead-radar-mvp/` (branch `sr005-release`, behind `origin/main`) belongs to the earlier ticket and is untouched.
- Bootstrap blocker: None
- Current solution revision ID: SR-001
- Authorities read (requirements reading gate; 2026-11-22): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/handoff.md`; project `DESIGN.md`, `RELEASE.md`, `TESTING.md`
- Investigation status: requirements investigation complete; architecture investigation not started (waits for approval)

## Initial Request And Clarifications

- Original request: Ryan wants Lead Radar on a free public address so people can use it and he can collect feedback. Vercel mentioned; any free host is fine. No domain. His own keys/credits may be used, but spending must be bounded. Keys must never be in the repo or visitors' browsers.
- Clarifications received (Task comments, 2026-11-22): **no paid spending, free credits only**. When free credits run out, the app may stop being useful or ask users for their own keys; storing users' keys on the server is dangerous and must be thought through; Ryan decides, from options and evidence. Manager: two keys from two companies (Nebius, Tavily), each with its own free credits; ask Ryan whether both came from the hack-day sponsors.
- User-supplied facts and constraints: no domain, no paid plan without asking, setup of Ryan's own hosting account needs Ryan.
- Initial ambiguity: hosting choice; spending bound mechanism; feedback channel; abuse protection; behavior when credits are gone; how to see what is left.

## Product And Domain Understanding

- Product area: Lead Radar web app (company URL in, sourced/scored leads and reply drafts out).
- Affected actors: public visitors (founders, marketers trying it); Ryan (owner, reads feedback, watches credits); Tavily and Nebius accounts (Ryan's).
- Existing purpose: hack-day demo, run locally from a clone with your own `.env`.

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-11-22 | Code | `server.js`, `src/config.js`, `src/pipeline.js`, `src/nebius.js`, `src/tavily.js`, `src/steps/*.js`, `public/*` at `285850f` | How the app runs, where keys and state live | Single `node:http` server, zero npm deps; keys read once from `.env`/env into a process-wide `config`; one `POST /api/run` streams NDJSON for the whole run; `GET /api/config` returns models + missing key *names* (not values); pipeline writes `runs/<ts>-<domain>.json` at the end; no rate limit, no auth, no concurrency control | Architecture |
| 2026-11-22 | Data | `lead-radar/runs/*.json` (14 runs, 2026-11-20) → `evidence/saved-runs-cost-time.txt` | Cost and duration per run | 27.2–83.0 s per run; Nebius cost $0.012–0.086, typically ~$0.03; every run used 6 search queries | — |
| 2026-11-22 | Code | `src/steps/profile.js`, `leads.js`, `companies.js` | Tavily credits per run | profile: 1 extract (basic) + 1 basic search; leads: 6 queries × 2 advanced searches (2 credits each) = 24; companies: 3 basic searches → **≈ 29 Tavily credits per run** | — |
| 2026-11-22 | Runtime | `GET https://api.tavily.com/usage` with the key in `lead-radar/.env` → `evidence/provider-credit-probe-2026-11-22.txt` | Remaining Tavily credit, whether a usage API exists | Works (no credits used). `account.current_plan: Researcher`, `plan_usage: 916`, `plan_limit: 1000`, `paygo_usage: 0`, `paygo_limit: null`, `key.limit: null`. **84 credits left this month ≈ 2 runs.** The hack-day key is still active (not yet revoked). | Ask Ryan about the 8,000 event credits |
| 2026-11-22 | Runtime | `GET https://api.tokenfactory.nebius.com/v1/models` with the Nebius key | Nebius key still valid? | HTTP 200: the hack-day Nebius key is still active | Rotation |
| 2026-11-22 | Doc | earlier ticket `tickets/done/lead-radar-mvp/investigation-notes.md` line 12; `lead-radar-terminal-result.md` line 30 | Where the keys/credits came from | Ryan redeemed a **$100 Nebius code** and **8,000 Tavily credits** at the event ("account now shows 9,000"); keys were pasted in chat → "revoke and recreate both after the event" | The API now reports plan_limit 1,000: ask Ryan whether the 8,000 still show in the dashboard |
| 2026-11-22 | Web | https://docs.tavily.com/documentation/api-reference/endpoint/usage | Usage API contract | `GET /usage` returns key and account usage/limit; `key.limit` null = no per-key limit (per-key limits exist) | — |
| 2026-11-22 | Web | https://docs.tavily.com/documentation/api-credits.md | Credit costs, free plan | basic search 1, advanced 2, extract basic 1 per 5 URLs; 1,000 free credits/month, no card; pay-as-you-go $0.008/credit only once enabled | — |
| 2026-11-22 | Web | https://help.tavily.com/articles/6846808029-understanding-api-credits-reset | Reset date | Free credits reset on the 1st of each calendar month | Next reset 2026-12-01 |
| 2026-11-22 | Web | https://docs.tavily.com/documentation/api-reference/endpoint/search | Error contract | 432 = key or plan limit exceeded; 433 = pay-as-you-go limit exceeded; 429 = rate limit | App can detect "out of credits" |
| 2026-11-22 | Web | https://docs.tokenfactory.nebius.com (billing pages), https://ideas.nebius.com/p/account-balance-api-endpoint-for-nebius-token-factory | Nebius balance API? spending limit? | **No balance API** (feature request "In Review"); balance shown only in the console; a negative balance makes the API return errors; auto top-up only with a bank card | Ryan reads the Nebius balance in the console |
| 2026-11-22 | Web | https://vercel.com/docs/plans/hobby, https://vercel.com/docs/limits/fair-use-guidelines | Vercel free tier limits | Hobby: free, function max duration 300 s, 1M invocations, 4 CPU-hrs active CPU, 360 GB-hrs memory, 100 GB transfer/month; over-limit = paused (no charges); runtime logs 1 h; **Hobby is for non-commercial personal use**; WAF IP blocking up to 10, custom rules up to 3 | Commercial use later needs Pro or another host |
| 2026-11-22 | Web | https://vercel.com/docs/functions/runtimes/node-js, https://vercel.com/changelog/deploy-node-servers-with-zero-configuration | Can the current server run on Vercel? | Vercel detects a root `server.js` that calls `listen()` and runs it as a function (zero config, Fluid compute); alternatively `api/` functions; Node APIs fully available; filesystem is not a durable store (only `/tmp`, per instance) | Architecture verifies streaming and static files |
| 2026-11-22 | Web | https://upstash.com/docs/redis/overall/pricing | Free shared store for limits/feedback | Upstash Redis free: 256 MB, 500K commands/month; offered through the Vercel Marketplace (Vercel KV was moved to Upstash) | Architecture confirms at setup |
| 2026-11-22 | Web | https://render.com/docs/free | Alternative host | Render free web service runs `npm start` as is, but spins down after 15 min idle and takes up to ~1 min to wake; ephemeral filesystem; 750 h/month | Compared below |
| 2026-11-30 | Runtime | `curl -X OPTIONS` with `Origin: https://example.vercel.app`, `Access-Control-Request-Method: POST`, `Access-Control-Request-Headers: authorization,content-type` on `https://api.tavily.com/search` and `https://api.tokenfactory.nebius.com/v1/chat/completions` | Can a browser call both providers directly with the visitor's own key (no server in the key path)? | Both allow it: Tavily 200 and Nebius 204, each with `access-control-allow-origin: *` and `authorization,content-type` allowed. A visitor-keys version can run fully in the browser on a static site, so the server never sees the keys | User question on visitor keys (2026-11-30) |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Visitor opens the app and enters a company URL | Only on a machine where someone ran `npm start` with a `.env`; no public URL (Tailscale and Cloudflare tunnel were switched off 2026-11-20) | Full run 27–83 s, streamed stages, leads, drafts, comparison | README "Try it"; Task facts | High |
| BEH-002 | Operational | Owner's keys | Keys from `.env`/env, process-wide; never sent to the browser (`/api/config` sends only missing key names) | Keys server-side only | `src/config.js`, `server.js`; TESTING.md leak checks | High (Read) |
| BEH-003 | System | Every run | No limit: any caller can start any number of runs in parallel; each spends ≈ 29 Tavily credits + ≈ $0.03 Nebius | Unbounded spend by anyone who can reach the URL | `server.js` (no limits) | High (Read) |
| BEH-004 | System | Provider out of credit | Tavily returns 432; `tavily.js` throws "Tavily search failed: HTTP 432 …"; the run shows a raw error. Nebius error on negative balance also surfaces raw | Raw technical error text to the visitor | `src/tavily.js`, `src/nebius.js`; Tavily error docs | Medium (Read; 432 not reproduced) |
| BEH-005 | System | Run end | Writes `runs/<ts>-<domain>.json` to local disk; `done` event carries `runFile` | On a host without a durable writable disk this write fails or is lost | `src/pipeline.js` | High (Read) |
| BEH-006 | User | Feedback | No current supported behavior | — | — | — |
| BEH-007 | Operational | Owner checks remaining credit | No current supported behavior in the app; Ryan would look at each provider's dashboard | — | — | — |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `server.js` | `node:http` server, routes `/`, `/app.js`, `/style.css`, `GET /api/config`, `POST /api/run` | A public run endpoint must be guarded | Where the limit check lives; how static files are served on the host |
| `src/config.js` | Process-wide keys and models from env | Host env vars carry the keys | No change needed for owner keys; visitor keys (if ever) would need per-run keys |
| `src/pipeline.js` | Run sequence, NDJSON events, writes `runs/` | Public run must finish without a writable disk; must end within the host's max duration | Skip or redirect the run file in hosted mode; overall run deadline |
| `src/tavily.js`, `src/nebius.js` | Only owners of provider calls | Detect out-of-credit errors (Tavily 432/433, Nebius balance errors) | Map to a typed "credits exhausted" signal |
| `public/app.js` | Renders streamed events; error box | Needs the out-of-credit / limit-reached state, samples, feedback | Replay a saved run into the same renderers |
| Nebius per-call timeout 120 s, one JSON retry; Kimi reference capped 75 s | Worst case can exceed 300 s in theory | QR on run duration | Overall deadline below 300 s |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- `runs/*.json` (gitignored) — full run records, usable as sample runs if curated into the repo. They contain public post URLs, short quotes from public posts and drafted openers.
- Feedback entries (new) — visitor text, optional contact.

### Structural Surfaces

- HTTP routes in `server.js`; process-wide `config`; NDJSON run stream contract (`stage`, `profile`, `candidates`, `leads`, `drafts`, `companies`, `reference`, `comparison`, `done`, `error`).
- Deployment configuration: none today (no host).

### Potential Structural Impacts To Investigate

- API change: new endpoints (feedback, status/samples, owner page) — present.
- Persistence: a shared store for counters and feedback (no durable disk on free hosts) — present.
- Security/privacy: public endpoint, owner-only page, visitor IP handling — present.
- Concurrency: concurrent runs and multiple function instances — present.
- Deployment: new host configuration — present.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| `curl https://api.tavily.com/usage` (key loaded from file, never echoed) | Remaining Tavily credit | 916/1,000 used, Researcher (free) plan, pay-as-you-go not used | Measured | ≈ 2 live runs left until 2026-12-01; then ≈ 34/month | `evidence/provider-credit-probe-2026-11-22.txt` |
| `curl .../v1/models` (Nebius) | Key valid | 200 | Measured | Hack-day keys still live → rotate before public use | same file |
| Saved run files | Cost/duration | see table | Measured | Duration fits 300 s; Tavily, not Nebius, is the binding budget | `evidence/saved-runs-cost-time.txt` |
| Key-leak count on the evidence file (`grep -c -F`) | Evidence safety | 0 and 0 | Measured | — | — |

- Temporary diagnostics: None.
- Reproduction for implementation: None (new behavior).

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (Task, 2026-11-22) | Public, free URL; feedback; keys safe; bounded spend | Explicit | REQ-001..REQ-008 | — |
| Ryan (comment) | No paid spending; free credits only; user keys only if safe | Explicit | REQ-003, DEC-003 | Whether visitor keys are worth it |
| Manager (comment) | Both providers can run out; cover both | Explicit | REQ-005, REQ-007 | Origin of both keys |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Tavily API | docs 2026-11 | 1,000 free credits/month, reset on the 1st; 432 at plan/key limit; `/usage` | above | Whether the 8,000 event credits still exist on Ryan's account |
| Nebius Token Factory | docs 2026-11 | No balance API; errors on negative balance; auto top-up only with a card | above | Exact error status on zero balance; whether promo credits expire |
| Vercel Hobby | docs updated 2026-11-12 | 300 s max duration; non-commercial; paused (not billed) on overuse | above | Streaming through the zero-config server (to verify in design/validation) |
| Upstash Redis free | docs 2026 | 500K commands/month, 256 MB | above | — |

## Persisted Data And State Facts

- Affected stored subject: new — usage counters (per visitor per day, global per day/month) and feedback entries; existing `runs/` files.
- Location and shape: none today.
- Volume: tiny (tens of runs and feedback entries per month).
- Readers/writers: new.
- Required semantics: feedback must survive restarts/redeploys until Ryan reads it; counters must be shared across instances for the bound to hold.
- Acceptable loss: counters may reset at period boundaries; run files on the host need not be kept.
- Privacy: visitor IP is personal data (GDPR, Ryan in Berlin) → keep only what abuse limiting needs, short-lived; feedback contact optional.
- Remaining gap: None for requirements.

## Product Design Request Context

- Product Design request in the current input: Not stated. No Product Team handoff.

## Product Design Findings

N/A — no Product Design request.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/provider-credit-probe-2026-11-22.txt` | Solution Designer | Tavily usage and Nebius key status | Evidence | REQ-003, REQ-007 | Current | Evidence, not behavior-defining |
| `evidence/saved-runs-cost-time.txt` | Solution Designer | Cost/duration per run | Evidence | REQ-003, QR-001 | Current | Evidence, not behavior-defining |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| UNK-001 | Unknown | Do the 8,000 Tavily event credits still exist (dashboard showed 9,000 on 2026-11-20; API now says plan_limit 1,000)? | 34 vs ~300 live runs | Ryan checks app.tavily.com | Open (question to Ryan) |
| UNK-002 | Unknown | Nebius balance left of the $100 promo, and whether it expires | Second budget; no API | Ryan checks the console | Open (question to Ryan) |
| UNK-003 | Unknown | Is a payment card attached at Nebius / pay-as-you-go enabled at Tavily? | "No paid spending" holds only if neither can charge | Ryan checks; `paygo_usage 0`, `paygo_limit null` suggests Tavily PAYG is off | Open (question to Ryan) |
| RSK-001 | Risk | Vercel Hobby is non-commercial | Fine for a free feedback demo; charging later needs Pro or another host | Recorded; follow-up when monetising | Accepted (inform Ryan) |
| RSK-002 | Risk | Streaming NDJSON through Vercel's zero-config server not yet observed | The page depends on streamed stages | Architecture/validation verify; fallback is an `api/` function | Open (design) |
| RSK-003 | Risk | Hack-day keys are still live and were pasted in chat | Using them publicly extends their exposure | New dedicated keys for the public app; revoke the old ones | Open (Ryan action) |

## Architecture Investigation Findings

Not started (waits for requirements approval).

## Requirement Implications

- The free Tavily plan is the binding budget: ≈ 29 credits per run → ≈ 34 live runs per month, and only ≈ 2 until 2026-12-01. A public URL without limits would be used up by the first few visitors (or one bot) and then show raw errors. So: a visitor must always get value without a live run (sample runs), live runs must be rationed (per visitor and globally), and the out-of-credit state must be a designed, friendly state, not an error.
- Provider-side free limits are the hard spending bound (no card / PAYG off); app limits distribute the free budget fairly and stop runs before a provider hard error.
- Nebius has no balance API; Tavily has one. "How much is left" can be automatic for Tavily and app-counted runs, and a console link for Nebius.
- Free hosts have no durable disk: counters and feedback need a small external store; the run file must not be required.

## Notes For Architecture Design

- Verify: Vercel zero-config `server.js` vs `api/` function; NDJSON streaming end to end; static files; env vars; `/tmp` only.
- Verify Upstash Redis via Vercel Marketplace free plan; client without adding heavy deps (REST API over `fetch` keeps zero deps).
- Map Tavily 432/433 and Nebius balance errors to an out-of-credit state.
- Overall run deadline below 300 s.
- Task `-6` (scorer deadline, steadier leads) may touch `src/pipeline.js`; keep this ticket's pipeline change minimal (run-file write, deadline, error mapping).
