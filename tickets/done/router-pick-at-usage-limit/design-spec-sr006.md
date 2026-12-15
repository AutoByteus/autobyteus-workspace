# Design Spec — the router's pick at a usage limit (autobyteus-771)

- Revision `SR-005` (SR-004 plus the autobyteus-844 coordination of 2026-12-15: application-owned runs only get a proposal; one recording step for a person's switch)
- Base `origin/personal` `a3492e07f0`; evidence `investigation-notes.md` G-01…G-05 and below (G-06…G-09).

## Use cases

- UC-001 A run hits its usage limit with Model Routing **on, auto-approve off**: its card proposes the router's launch, preselected; the person taps Switch (or picks another, or Continue).
- UC-002 The same with Model Routing **on, auto-approve on**: the router's launch is applied and the run switches by itself, with a note (today's 646/675 behaviour).
- UC-003 The same with Model Routing **off**: the card proposes today's history pick.
- UC-004 A delegation starts and an agent or Team member has no usable default: the router (while on) chooses and the launch is applied at once, as today; now with settings.
- UC-005 Any other failed turn: Switch model preselects today's history pick (unchanged).
- Runs covered: the person's runs, Team and Org members, delegated copies and their members, peer-started runs (on their node), and application-owned runs (autobyteus-844).

## Data Contract

| Record / Message | Stored Where / Boundary | Field | Change | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- | --- |
| **Switch proposal** (new) | `<appData>/model-routing/proposals_*.jsonl` (append-only, sealed like the switch records, kept 90 days) | `at`, `agentRunId`, `turnId`, `agentDefinitionId` | new | which failed turn it is for | the usage-limit listener while Model Routing is on and auto-approve off, for every run kind including application-owned runs (G-10) | `SwitchProposals.proposalFor(agentRunId, turnId)` (server service) → `switchProposal` query and autobyteus-844's page route |
| same | same | `from {runtimeKind, llmModelIdentifier}` | new | the launch that hit the limit | same | the card, the router's later requests |
| same | same | **`need {kind: "usage_limit", resetAt}`** | new | why a launch is needed; one kind now, the follow-up FU-001 adds `not_configured` (DEC-014) | same | the card (its title), the router's requests |
| same | same | `proposal {runtimeKind, llmModelIdentifier, llmConfig \| null} \| null` | new | what the card preselects; null when nothing is usable | same | the card |
| same | same | `proposedBy` (`model_router` \| `agent_history` \| `node_fallback` \| null), `reason`, `routerFailure` | new | who proposed and why; why the router could not | same | the card (shows who and why) |
| **`switchProposal(agentRunId, turnId)`** query (new) | server → web (desktop and phone) | `status` (`asking` \| `ready` \| `none`), `proposal`, `proposedBy`, `reason`, `routerFailure` | new; **replaces `fallbackLaunchSuggestion`** (clean cut) | `asking` while the router is being asked (≤ 40 s); `ready` with the stored proposal, or, while Model Routing is off and for other failures, today's history pick computed on demand (not stored) | `SwitchProposals` service | `TurnFailureSwitchPicker` (polls every 3 s while `asking`, up to 45 s) |
| **Switch record** (646 C-2) | `<appData>/model-routing/switches_*.jsonl` | `chosenBy` | **+ `person`** | the person's tap switched | `FailedTurnContinuation` after a switch on a usage-limit card, while Model Routing is on | the router's next switch requests ("earlier switches") |
| same | same | **`proposedBy`, `accepted`** (new, optional) | new | who proposed; whether the person took the proposal unchanged | same | the router's requests ("you proposed X; the person chose Y") |
| **Router answer tool `propose_launches`** (new; replaces `submit_launch_choices` and `submit_runtime_switch`, clean cut) | Model Router → server | `requestId`, `launches[]` with `agent` (the address or member name the request lists), `runtime`, `model`, `settings` (**mandatory object, may be empty** `{}`; for a model with settings the router chooses each value, DEC-008), `taskKind` (1–40 chars), `reason` (one sentence) | new (DEC-005) | one launch per agent the request lists, whatever the case | the router | `ModelRoutingSessions` (checks every listed agent is covered, usable now, on its required runtime, settings valid for the model) |
| **Launch request** (system notice into the router's run) | server → router | "Launch request <id>": per agent its name, role, description and **why** it needs a launch (`no usable default` \| `usage limit on <runtime/model>, resets <time>`), any runtime it must stay on, the usable runtimes and models now **with each model's settings and allowed values** (DEC-008), this agent's recent launches and earlier switches with outcome, covered members as context, the Task when there is one (no knowledge: the router reads its own, DEC-010) | replaces "Routing request" and "Switch request" | one format for every case | `ModelRouter` | the router |
| **Setting `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE`** (new) | node `.env` | `"true"` / absent | new (DEC-004) | while Model Routing is on: switch by itself at a usage limit; off unless `"true"`; ignored while Model Routing is off | the Model Routing page (a toggle under the router) | the usage-limit listener |
| `modelRoutingStatus` | server → web | `autoApprove`; `enabled` = the effective state (false while no router runtime/model is set, DEC-012) | new / meaning narrowed | the toggles' states; the page disables the Model Routing switch while the router is not configured | `ModelRouter.status` | page |
| Router knowledge | not part of the contract (DEC-011) | — | **the code reads and names no knowledge file**: `readKnowledge`, the 16 KB cut and the knowledge lines of the request texts are removed | the router keeps its lessons in its semantic memory as it likes (instructions only) | the router | the router; the Memory page |
| Old `knowledge.md` | the router's internal workspace | — | not read by code (DEC-009, DEC-011); the instructions say the router may merge it into its semantic memory | — | the router | — |
| Run switch on `usage_limit_reached` | — | — | **only with auto-approve on** (DEC-004) | otherwise nothing switches without the person's tap | the listener | — |
| Router instructions and tools | built-in template | sections "Routing requests" + "Switch requests" → one "Launch requests" section; tool list `propose_launches` instead of the two | **rewritten** (DEC-005) | one job: suggest a launch per listed agent | template | router |

- Identities: a proposal is keyed by (agentRunId, turnId); the latest line wins. A switch record is written once per tap that switched.
- Lifecycle: `usage_limit_reached` (on) → asking (in memory) → proposal written (router answer, or history after 40 s / router failure) → the person taps (switch record) or Continues or ignores it. A restart while asking leaves no record: the card shows today's history pick (`ready`, computed), no re-ask.
- Model Routing off: nothing is written (675: off = before 646); the card's pick is computed on demand.

### Examples

```json
{"at":"2026-12-14T10:00:30Z","agentRunId":"run_a","turnId":"turn_7","agentDefinitionId":"computer-use-operator","from":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-6.1-terra"},"proposal":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5","llmConfig":{"reasoning_effort":"high"}},"proposedBy":"model_router","reason":"This agent ran well on Sonnet before and Claude has limit left.","routerFailure":null}
```
Query while asking: `{"status":"asking","proposal":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-opus-5","llmConfig":null},"proposedBy":"agent_history","reason":"most used by this agent in the last 30 days","routerFailure":null}` (today's pick shown meanwhile).
Switch record after the tap: `{…,"chosenBy":"person","proposedBy":"model_router","accepted":true,"to":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5"},"outcome":"switched"}`

### Data Contract Validation

| Case | Walk | Served? |
| --- | --- | --- |
| V1 on, router answers in 12 s | card opens `asking` (history preselected, "Asking the Model Router…") → proposal written → poll gets `ready` → router's pick preselected with its reason → tap → switch record `chosenBy: person, proposedBy: model_router, accepted: true` | Yes |
| V2 on, router silent 40 s | proposal `proposedBy: agent_history`, `routerFailure` → card shows history pick and "The Model Router didn't answer" | Yes |
| V3 on, the person picks another model | switch record `accepted: false`; the next switch request tells the router | Yes |
| V4 on, router proposes settings (thinking high) | settings checked like any launch; preselected with the model; switched with them | Yes (DEC-002) |
| V5 on, a delegated copy hits its limit while the person is away | it waits at its card (no automatic switch); proposal is ready when he opens it | Yes (DEC-001) |
| V6 desktop and phone open the same card | both read the stored proposal; the first tap claims; the second gets "already continued" (existing claim) | Yes |
| V7 server restarts while asking | no record, nothing pending → `ready` with the computed history pick | Yes |
| V8 off | nothing stored; Switch model preselects the history pick (today) | Yes |
| V9 a failure that is not a usage limit | history pick (today), no router call | Yes |
| V10 on, router not set / its own model exhausted | proposal `agent_history` with `routerFailure` | Yes |

- Checks against the code: G-02/G-03 (picker and suggestion), G-06 (`ContinueSwitchTo` already carries `llmConfig`), G-07 (the continuation claims the failure, shared with the automatic switch today), G-08 (switch record fields), G-09 (`ModelRouter.requestSwitch` exists).
- Contract changes the validation caused: the proposal is stored (V6: phone and desktop must show the same pick without asking the router twice); `accepted` added so the router learns from the person's choice (V3).

### Validation of the revision (DEC-002, 004, 005)

| Case | Walk | Served? |
| --- | --- | --- |
| V11 delegation of a Team, two members without defaults | one launch request listing both (why: no usable default), covered members as context → `propose_launches` with two launches (settings optional) → applied at once | Yes |
| V12 on, auto-approve on, a member hits its limit | launch request for that member (why: usage limit, reset) → applied: the run switches with a note; switch record `chosenBy: model_router` | Yes |
| V13 on, auto-approve off, the same | proposal stored → the member's card preselects it → tap | Yes |
| V14 an application-owned run hits its limit (844) | detector covers it (G-10) → **proposal only, even with auto-approve on** → proposal stored → 844's page route reads the same service | Yes |
| V15 the router omits `settings`, or gives a value the model does not have | refused with the reasons; corrected within 40 s; a model without settings takes `{}` | Yes (DEC-008) |
| V16 the router answers an agent the request did not list, or misses one | refused with the reasons; corrected within 40 s | Yes |
| V17 a node where the router already wrote `knowledge.md` | code reads nothing; the router, per its instructions, may merge it into its semantic memory; nothing is deleted | Yes (DEC-009, DEC-011) |
| V18 the person teaches the router | the router writes a document in its semantic memory; the Memory page shows it; the code depends on no file name | Yes (DEC-011) |

## Persisted Data / State Transition

| Subject | Decision |
| --- | --- |
| `proposals_*.jsonl` (new) | New store, append-only, 90 days, unreadable line skipped (DESIGN.md rule 7); no migration |
| Switch record: `chosenBy: person`, `proposedBy`, `accepted` | Optional additions; old records read as before (`Directly Usable — No Migration`) |
| `AUTOBYTEUS_MODEL_ROUTING_ENABLED` absent = on (DEC-007) | Meaning of an absent value changes; a stored `"false"` stays off; no rewrite of any `.env` |
| `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` (new) | absent = off |
| Router's old `knowledge.md` | untouched, unread by code (DEC-009, DEC-011) |

## Spines

- DS-A usage limit: `run ERROR (usage_limit) → UsageLimitDetector [Model Routing on; every run kind incl. application-owned, G-10] → hub usage_limit_reached → exhaustion view + UsageLimitListener → [auto-approve on **and the run has a collaboration root**: FallbackChooser.choose → ModelRouter.requestLaunches (launch request, propose_launches) | history → RunRuntimeSwitcher → notice; switch record] | [auto-approve off, **or an application-owned run (app Team members included), whatever the setting**: SwitchProposals.propose (asking) → ModelRouter.requestLaunches | history → proposal written]`. An application-owned run is never switched by Model Routing: it has no root (`agentInputTargetOf`), and a switch behind the app would stop the run under the app's binding (autobyteus-844 I-07, I-08, I-20); its automatic switch is 844's FU-002(a).
- DS-B the card: `TurnFailureSwitchPicker opens → switchProposal(agentRunId, turnId) → SwitchProposals.proposalFor → stored proposal | asking | computed history pick → preselect; poll while asking → tap → existing continueFailedTurn(switchTo with settings) → FailedTurnContinuation → root switch → SwitchRecords.write(chosenBy person, proposedBy, accepted)`.
- DS-C delegation start: unchanged order; `ModelRouter.openDelegation()` reads the runtime report only when a router runtime/model is set; the router's answer is `propose_launches` with mandatory `settings`, applied to the launch (`llmConfig`).

## Ownership

- `SwitchProposals` (`model-routing/services/switch-proposals.ts`, new): asking state per (run, turn), writing and reading proposals, computing the history pick when none is stored; the one source for the product card and autobyteus-844's page route.
- `ModelRouter`: one `requestLaunches(request)` for starts and switches (replaces `route` and `requestSwitch`), the queue, the 40 s budget.
- `ModelRoutingSessions`: validates `propose_launches` (every listed agent, usable now, required runtime, settings against the model's schema via `RunModelSelectionService`).
- `UsageLimitListener` (renamed from `UsageLimitSwitchListener`; it now proposes or switches): reads the two settings per event.
- `SwitchRecords.recordPersonSwitch({agentRunId, turnId, to: {runtimeKind, llmModelIdentifier, llmConfig}})` (model-routing, new): the one step that records a person's switch on a usage-limit card while Model Routing is on; it reads the stored proposal for (run, turn) to set `proposedBy` and `accepted`. Called by `FailedTurnContinuation` after its in-place switch, and by the application binding's card switch after a committed switch that carries a `turnId` (`ApplicationRunBindingContinuationService`, autobyteus-844: switch and continue are two calls there). A switch without a `turnId` (a header or Settings switch) records nothing.
- The web picker owns only presentation: preselect, "Asking the Model Router…", the reason, "The Model Router didn't answer".

## Change Scope

- Server: `model-routing/{model-routing-settings,services/model-router,services/model-routing-sessions,services/switch-proposals (new),services/launch-request-text (replaces routing-request-text and switch-request-text),stores/proposal-log (new),stores/switch-record-log,domain/*}.ts`; `agent-tools/model-routing/propose-launches-{contract,tool}.ts` (replace the two tools) + MCP provider; `run-events/{detectors/usage-limit-detector,listeners/usage-limit-listener}.ts`; `compositions/run-events-composition.ts`; `agent-collaboration/execution/services/failed-turn-continuation.ts`; `api/graphql/types/{model-routing,available-agent-runtimes}.ts` (`switchProposal` replaces `fallbackLaunchSuggestion`; `setModelRoutingAutoApprove`; status `autoApprove`); `services/server-settings-service.ts`; delegation apply of the router's settings (`collaborator-launch-resolver.ts`); built-in template `model-router/{agent.md,agent-config.json}` (one "Launch requests" section; `propose_launches`; knowledge in semantic memory; no file name).
- Web: `components/conversation/TurnFailureSwitchPicker.vue` (+ states), `graphql/queries` (switchProposal), `components/settings/model-routing/ModelRoutingSetup.vue` (auto-approve toggle under the router), types, i18n en + zh-CN.
- Docs: `docs/model_routing.md`, `docs/settings.md`, `run_events.md`, `GLOSSARY.md` (Launch request, Switch proposal, auto-approve).
- Not changed: delegation order (DEC-006); the card's Continue; 314's items (honest status, stopping the replaced run, exhaustion memory) — but 771 changes the files 314 would change (`model-router.ts`, the detector), so 314 rebases on 771 or is folded (to decide with the PM).

## Task Size And Architectural Risk

- Size `Large` (~40 files: a tool replaced, a new store and service, the usage-limit path, the delegation apply, GraphQL, web card and settings, template, docs).
- Risk `High`: it changes the default behaviour of every node with a router, the delegation launch path, the router's only contract and a stored record. → independent architecture review.

## Tests

- Server: launch requests for start and switch; `propose_launches` validation (missing agent, unknown agent, wrong runtime, settings missing / invalid / `{}` for a model without settings); proposal store and `proposalFor` (stored, asking, computed, restart); listener with auto-approve on and off; app-owned run covered; switch record on a tap with `accepted` true and false; default on with no router set (no report read); stored `false` stays off.
- Built-server: a usage limit with Model Routing on and auto-approve off produces a proposal the card reads, and a tap switches; with auto-approve on the run switches; the router silent 40 s.
- Web: picker states (asking, router's pick with reason, didn't answer, off); the toggle; en and zh-CN; desktop and phone widths.
- Live (test vault, `env -i` with an allowlist): one real router answering `propose_launches` with settings.
| V19 a person switches from an app card (844) | the app binding commits the switch (with `turnId`) → `recordPersonSwitch` → switch record with `proposedBy`, `accepted`; then the continue without `switchTo` | Yes |
| V20 a header or Settings switch | no `turnId` → no switch record | Yes |
