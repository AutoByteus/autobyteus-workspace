# Design Spec — Model Router leftovers (autobyteus-314)

- Revision `SR-002` (draft: data contract first, Principle 17; the rest follows the founder's answers D-1…D-4)
- Base `origin/personal` `fb5ee68322`; evidence `investigation-notes.md` C-01…C-06, D-01…D-07, F-01…F-07.

## Data Contract

| Record / Message | Stored Where / Boundary | Field | Change | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- | --- |
| `usage_limit_reached` run event | node run-event log (`<appData>` JSONL, read 31 days back) | `runtimeKind`, `llmModelIdentifier`, `resetAt` | unchanged | the failed model and its own reset | `UsageLimitDetector` | exhaustion view, switch listener, pending switch, switch request |
| same | same | `blockedModels: string[]` | **no longer written** (old records still read, D-2) | — | — | the view (old records only) |
| same | same | **`blocked: [{llmModelIdentifier, until: string\|null}]`** (new) | added | every model blocked at detection, **each with its own reset** (the limits read's per-model `blocked.until`); always includes the failed model | detector | exhaustion view, switch request ("also blocked") |
| **`usage_limit_cleared`** run event (new kind) | same log | `runtimeKind`, `llmModelIdentifier` | new | a turn on this model completed without error after the model was remembered exhausted | detector (watches `TURN_COMPLETED` of every run while Model Routing is on, the router's included) | exhaustion view |
| Runtime report (303), limit coverage | server → page, router tool, launch check | a scoped limit's covered models | **rule changes (D-1)** | a single-model limit matching no model covers **no** model (today: all) | `resolveLimitCoverage` | Runtimes tab, U4b, router's `list_available_agent_runtimes`, detector |
| `modelRoutingStatus` | server → page | `reasonCode` | **+ `ROUTER_TURN_FAILED`** with `reasonParams {message, at}`; `MODEL_BLOCKED` now also from the exhaustion memory (`limit: "usage limit"`) | why the router cannot answer | `ModelRouter.status` (from `ModelRouterAgent`'s last-turn state + the exhaustion view) | page problem line (en, zh-CN) |
| Router last-turn state | in memory (`ModelRouterAgent`) | `{failedAt, message}` or none | new, not stored | the router's last turn ended in a terminal error; cleared by its next completed turn or a launch change | `ModelRouterAgent.watch` | `ModelRouter.status` |

- Identities: an exhaustion is keyed by (runtime, model). It counts from a `usage_limit_reached` event that lists the model until the model's own `until` (or `at` + 1 h when none), unless a later `usage_limit_cleared` for the same (runtime, model) arrives.
- Old records (D-2): `blockedModels` without `blocked` → only `llmModelIdentifier` with `resetAt` counts.
- Messages carry the runtime's own error text as the run already shows it (redacted at the source; no secrets), cut to 300 characters.

### Examples

```json
{"at":"2026-12-02T10:00:00Z","kind":"usage_limit_reached","agentRunId":"run_a","data":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5","resetAt":"2026-12-06T00:00:00Z","blocked":[{"llmModelIdentifier":"claude-sonnet-5","until":"2026-12-06T00:00:00Z"}]}}
{"at":"2026-12-02T15:30:00Z","kind":"usage_limit_cleared","agentRunId":"run_b","data":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5"}}
```
Status: `{"enabled":true,"active":false,"reasonCode":"ROUTER_TURN_FAILED","reasonParams":{"message":"HTTP 429 … 617493/600000","at":"2026-12-02T10:01:12Z"}, …}`

### Data Contract Validation

| Case | Walk | Served? |
| --- | --- | --- |
| V1 "Fable" single-model limit at 100 %, Opus run starts | coverage: matches no model → no model blocked; Opus usable (D-1) | Yes |
| V2 all-models weekly limit at 100 %, a Sonnet turn fails | event `blocked` = every Claude model, each with the all-models reset | Yes |
| V3 a Sonnet-only limit matching "Sonnet 5", a Sonnet 5 turn fails | `blocked` = [sonnet-5 with its reset]; Opus not recorded | Yes |
| V4 later, a Sonnet 5 turn completes | `usage_limit_cleared` → Sonnet 5 usable again | Yes |
| V5 restart | view loads both kinds (31 days) → same answer | Yes |
| V6 a record written by beta.5 (`blockedModels` with Opus) | only the failed model counts → Opus usable | Yes (D-2) |
| V7 the router on Grok gets HTTP 429 (no usage-limit classification, D-04) | last-turn state → `ROUTER_TURN_FAILED` with the message; next completed turn clears | Yes |
| V8 the router's Claude model hits a classified limit | event recorded for the router's run (D-4) → `MODEL_BLOCKED` until reset; `FallbackChooser`'s "router exhausted" check now true | Yes |
| V9 the router's launch changes | old run's session terminated (history kept); last-turn state cleared | Yes |
| V10 Model Routing off | detector writes neither kind (675); status `OFF` | Yes |

- Check against the real dependency: F-05 (the live Claude usage answer names "Fable", matching no model). Old-record shape: F-03 (one shape since 646; no other writer).
- Contract changes the validation caused: `blocked` as a new field instead of retyping `blockedModels` (a field name keeps one meaning); the router's run included in recording (V8).

## Rest Of The Design

After the founder's answers: detector (per-model `until`, cleared events, router's run included), exhaustion view (two kinds, old-record reader), coverage rule, `ModelRouterAgent` (last-turn state, terminate replaced run), `ModelRouter.status`, page problem line (en, zh-CN), docs (`run_events.md`, `model_routing.md`, 303's `agent_runtimes.md` coverage rule), tests (V1…V10 with synthesized data; the coverage rule against the recorded "Fable" answer).
