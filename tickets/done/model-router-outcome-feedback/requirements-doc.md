# Requirements Document — Model Router leftovers (autobyteus-314)

## Document Status

- Status: `Approved` (SR-009)
- Current solution revision ID: `SR-009`
- Package identifier: `model-router-outcome-feedback`
- Request / ticket: Project Task **autobyteus-314** (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), retitled 2026-12-02. Earlier (paused) version: `requirements-doc-paused-20261027.md`.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Requirements owner: Solution Designer.
- Date: 2026-12-16.
- Approved by and reference: the product decisions are **the founder's**, in conversation 2026-12-15…16 (D-5', D-7, D-8, D-9, D-10, D-12, D-18, D-19, D-20, D-21, D-23, quoted below). The rest are **the Solution Designer's, within his direction** (D-1', D-3', D-11, D-13…D-17, D-22, D-24); the founder is told in the SR-004, SR-008 and SR-009 result messages.
- Exact approved requirements baseline: this document at SR-009 (REQ-008…REQ-023, AC-008…AC-029), with SR-013's wording refinements of REQ-023, AC-018 and AC-029 after ARCH-REV-001. Those refinements change no user-visible behaviour, and the Solution Designer made them within D-24. REQ-001…REQ-007 (SR-002) are superseded; see the Decision History.
- Behavior-defining supplements: `ui-brief.md` (the Solution Designer's proposal for the Product Team, D-12; **not** approved UI). The approved UI/UX spec is pending from the Product Team.
- Base: `origin/personal` `d3474a7b99` (moved 2026-12-16 after 771; it was `fb5ee68322`). Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback`, branch `codex/model-router-outcome-feedback`, target `origin/personal`.

## Problem And Desired Outcome

- **Problem.**
  - The node keeps its own memory of used-up models, kept in `run-events/events_*.jsonl` and read into `RuntimeExhaustionView`. It contradicts the live usage read: it is filled too broadly, nothing clears it early, and it lasts for days.
  - The founder cannot see why the Model Router failed, or what it did, except for delegation starts.
  - Two logs are written that nothing reads, and the router writes a "task kind" label nobody needs.
  - The failed turn's card learns the router's answer from a stored file that the picker re-reads every 3 seconds, and only once "Switch model" is opened; nothing says the router is working before that.
  - When the router's own turn fails, the page still says the router is active.
  - Changing the router's model leaves the old run's process running and starts a new run.
  - A Claude limit scoped to a model the node does not list ("Fable") marks every Claude model blocked.
- **Affected actors or systems.**
  - The founder: the Model Routing page, the conversation's usage-limit card, and delegations.
  - The Model Router agent.
  - The delegation launch layers.
  - The usage-limit switch.
- **Desired outcome.**
  - Whether a model is used up is known only from the live usage read.
  - Every router request is recorded with its answer or failure and shown on the page; nothing else is shown there.
  - Logs that nothing reads are removed.
  - The failed turn's card shows the router's progress as it happens (choosing, then its suggestion or its failure), pushed as conversation events; no file.
  - The status line says when the router's last request failed.
  - The router switches its model the way any agent switches.
- **Observable definition of success.** AC-008…AC-030 pass, including the live check AC-021 when a model on a classified runtime is blocked at test time (D-25).

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| The founder | Understand and trust Model Routing | Sees every router request and its answer or failure; honest status | No guessing: "not reported" / "unknown" (D-11) |
| Model Router agent | Choose launches | Sees only live facts; failed model never offered for that turn | Learns by itself; no code reads its knowledge file |
| Delegating agents / usage-limited runs | Keep working | Get a usable launch, or a clear refusal | Model Routing off: nothing of this runs (675) |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A root-held or application-owned run's turn ends on a usage limit while Model Routing is on | The router is asked (for the card or for auto-approve), then the agent's history, then the node fallback → a proposal; with auto-approve on, a root-held run switches | Router not active / failed / timed out → history or node pick, with the router's failure; nothing usable → no-fallback notice | Changed | Usable = live read minus the exhaustion memory; the failed model is excluded only because the memory just recorded it (I-04, I-05) | Usable = live read; the failed model is excluded explicitly for this turn; the router request is recorded | Supported Normal Scenario (646, 771) |
| UC-002 | System | A delegation whose agent default (or Team default) cannot be used, while Model Routing is on | The configured default is skipped → the router → (after a layer skipped as used up) the agent's history, then the node fallback when the inherited launch cannot run either → the inherited launch | The router fails → the next layer, with the failure in the launch note; nothing usable → refused | Changed | The history and node-fallback layers apply only after an *exhausted* skip; the inherited launch is checked against exhaustion only (I-06, I-07) | The same layers apply after a layer skipped because the **live read reports it blocked**; the inherited launch is checked against live `blocked`; the router request is recorded | Supported Normal Scenario (646 R-2, R-17; 675) |
| UC-003 | System | The Model Router answers a request | Lists runtimes (`list_available_agent_runtimes`) → proposes | Proposes an unusable model → the tool refuses, with the reason | Changed | A model can carry `exhausted: {until}`; skill step 4 explains it (I-03) | No `exhausted` field; step 4: `blocked` = not usable now; "not reported" / "unknown" = usage not known | Supported Normal Scenario |
| UC-004 | User | The founder opens Model Routing → Decisions | Sees every router request (delegation and usage limit): who asked and why, then the answer (the proposed models with the router's reasons) or the failure in short words, or why it was cancelled. Nothing that happened after the answer is shown | — | New (usage-limit part) / Changed (delegation part) | Only delegation decisions are listed, from the decision log; router failures appear only as a decision's `routerFailure` text (I-10) | As described; layout per the Product Team's approved spec (D-12, D-19) | Supported Normal Scenario (D-8, D-19) |
| UC-005 | User | The founder opens the Overview tab (period statistics: 7 days, 30 days, all time) | — | — | Removed | Counts delegated agents per launch source and task kind (I-10) | No Overview tab; Decisions is the one place to look (D-18) | The founder, 2026-12-16 |
| UC-006 | User | The founder looks at the status line | Live-read problems (blocked, signed out, model not offered, unreadable) as today; otherwise "The Model Router's last request failed: <failure words>." (followed by the runtime's own detail when there is one) when the newest request of the current router launch failed | — | Changed | Live read only (I-11) | Adds the last-request line (D-3') | Supported Normal Scenario (FU-011) |
| UC-007 | User | The founder changes the router's runtime, model or model settings on the Configuration tab | Open requests are cancelled → the router's run is stopped → the same run switches to the new launch (pending switch) → the next request restores it and it continues from its work journal | The switch cannot be committed (run missing, archived, never started on another runtime) → a new run starts and the old one is stopped | Changed | A new run replaces the old one; the old process keeps running (I-12) | As described (D-9) | Supported Normal Scenario (FU-004, D-9) |
| UC-008 | System | A runtime reports a limit scoped to a model family or model ID | The limit covers the matching models | It matches no model the node lists → it covers no model and stays listed with its percentage | Changed | Matches no model → covers every model (303 DEC-003; I-13) | Covers no model (D-1') | Supported Explicit Edge Scenario (real Claude answer, F-05) |
| UC-009 | Operational | The server starts after the update | The old `run-events/` log is removed once; nothing writes or reads one again | Removal fails → logged; the migration runner retries at the next start; the app works meanwhile | Removed | Written on every usage limit, read at startup (I-01, I-02) | No run-event file (D-5') | Supported Normal Scenario |
| UC-010 | System | Model Routing off (the default) | No router request is made or recorded; no runtime facts are read for delegation | — | Passing through | 675 W5 | Same as current | Supported Normal Scenario |
| UC-011 | System | A usage limit where nothing is usable | The run stays in Error with a notice that names what is used up and until when | — | Changed | The notice lists the exhaustion memory (I-08) | It lists the models the live read reports blocked, with their reset times | Supported Normal Scenario (646 REQ-007) |
| UC-012 | User | A person's failed-turn picker suggests a launch (autobyteus-83) | History pick among usable launches, excluding the failed launch | — | Passing through | `fallbackLaunch(…, exclude)`; exhaustion given as "none" (I-09) | Same as current | Supported Normal Scenario |
| UC-013 | User | The founder talks to the router ("Talk to the router") | His own conversation; a failed turn shows there | — | Passing through | I-12 | Same as current; not a router request, not recorded | Supported Normal Scenario |
| UC-014 | Operational | The server starts after the update | The decision log (`decisions_*.jsonl`), the switch records (`switches_*.jsonl`) and the switch proposals (`proposals_*.jsonl`) are removed once; nothing writes or reads them again | Removal fails → logged; retried at the next start; the app works meanwhile | Removed | Written on every routed delegation and every usage-limit switch; read only by the removed statistics and the old Decisions list (I-17) | No such files (D-20, D-23) | The founder, 2026-12-16 |
| UC-016 | User | A turn fails on a usage limit while Model Routing is on and auto-approve is off (or the run is application-owned and shown in the product) | The card appears with Continue / Switch model and says at once that the router is choosing (the agent's history pick is preselected meanwhile). When the router answers, the card shows its suggestion and reason, and Switch model preselects it. When the router fails, the card says so in short words and the history pick stays. Each change arrives as a conversation event; nothing is polled | A page reload, a second screen or a later visit reads the current state once and then follows the events. A server restart while asking: the card offers the history pick, with no router line. Continue / Switch model work in every state | Changed | The router's answer is stored in `proposals_*.jsonl`; the picker reads it only when opened and re-reads every 3 s while asking (I-20) | As described (D-23, D-24) | Supported Normal Scenario (the founder, 2026-12-16) |
| UC-017 | User | An application's own model picker for a failed turn (application SDK `switchOptions`) | It receives the suggestion, waiting up to 60 s while the router is choosing, as today | — | Passing through | `settledProposalFor` (autobyteus-771 DEC-031) reads the stored proposal | Same, from the server's memory | Supported Normal Scenario |
| UC-015 | User | The founder opens a run's Settings for an agent the router chose | Sees "Model Router" and the router's reason | — | Changed | Also a task-kind tag and a "View decision" link into the decision log (I-18) | No task kind (D-21); no "View decision" link (D-22) | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| Remember a failed model for a while because its provider reports no usage (e.g. Grok's free plan) | Technically Possible but Unsupported | The founder rejected any memory (D-5'): "if we don't get much information about it, we just assume that it's available" | D-5' |
| The person switches the router's run from the run's own Settings card | Technically Possible but Unsupported | 316 REQ-013 keeps system-owned runs locked for the person; the router's launch is set on the Model Routing page | `standalone-agent-run-eligibility.ts:15-17` |
| Record the router's failed turns while the founder talks to it | Unsupported | Not a router request; it shows in that conversation | D-3' |
| Cost or token tracking for API keys | Future capability | The founder's later direction; follow-up FU-001 | `follow-ups.md` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001…UC-009, UC-011, UC-014, UC-015 and UC-016.

### Out Of Scope

- Outcome learning: FU-001 of 32, delivered by 646 and 675.
- Failure kinds other than usage limits (675 DEC-007).
- Learning from history (autobyteus-683).
- Native-runtime usage reports and cost management (FU-001 of this ticket).
- Grok's billing reader (D-6': no change).

### Non-Goals

- No new limit readers.
- No change to the router's skills except step 4's wording.
- No change to auto-approve except that it no longer writes switch records. The card changes only in how it learns and shows the router's progress (UC-016).
- No change to the application SDK contract (UC-017).

### Preserved Behavior Boundary

- UC-010, UC-012, UC-013 and UC-017.
- The delegation layer order (646 DEC-004).
- One switch per runtime per turn (646 REQ-008).
- Model Routing off by default, with the existing rule unchanged (`readRoutingState`, autobyteus-771 DEC-007): off until a router runtime and model are configured, then on unless the switch is stored `false`. 314 changes nothing here.
- The person cannot switch a system-owned run (316 REQ-013).

### Prerequisites

None. The merge prerequisite (771) was cleared by the PM on 2026-12-15.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis. The Solution Designer must update the canonical requirements and obtain renewed user approval before a scope-changing proposal can govern design or implementation.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-008 | Whether a model is used up comes only from the live usage read. No usage-limit failure is remembered; no run-event file is written; the old `run-events/` log is removed once | UC-001, UC-002, UC-003, UC-009 | Must | The memory contradicts the live read and lasts too long | I-01, I-02: one writer and one reader | D-5' |
| REQ-009 | A model is unusable only when the live read reports it `blocked`; "not reported" and "unknown: <reason>" count as usable | UC-001, UC-002, UC-003 | Must | Report what is known; never guess | `available-agent-runtimes-report.ts` already words it (303 REQ-007) | D-7, D-11 |
| REQ-010 | At a usage limit, the failed runtime and model is never proposed for that turn, by the router, the history pick or the node pick | UC-001 | Must | Today only the memory excludes it (I-05) | `withoutLaunch` exists (`fallback-chooser.ts:39-44`) | D-13 |
| REQ-011 | While Model Routing is on, a delegation layer skipped because the live read reports its model blocked counts as a used-up skip. The inherited launch is checked the same way, and the agent's history and the node fallback follow as 646 R-2 and R-17 define | UC-002 | Must | Keeps the founder's 646 order for used-up defaults without the memory | I-06, I-07 | D-13; 646 DEC-004 |
| REQ-012 | While Model Routing is on, every router request is recorded once when it ends. The record holds: the kind; the agents; the router launch asked; when it opened and ended; the outcome (answered, failed or cancelled) with a reason code and, when there is one, this occurrence's own detail (e.g. the runtime's error text); for a usage limit, the launch that hit it; and the proposals with their reasons. It is kept 90 days | UC-001, UC-002, UC-004 | Must | The founder's telemetry | Prototype P-1 (`evidence/prototype/`) | D-8, D-14 |
| REQ-013 | Decisions shows every router request of both kinds: who asked and why, then the answer (proposed models with the router's reasons), the failure, or the cancel reason. It shows nothing that happened after the answer | UC-004 | Must | D-8; the founder: "what has been requested? What is answered? What model is being proposed? That's it" | Server data: REQ-012 alone; UI: Product spec | D-8, D-12, D-19 |
| REQ-014 | The Overview tab and its period statistics are removed from the Model Routing page | UC-005 | Must | Not needed; Decisions shows every request and its outcome | Nothing else reads the statistics (I-10) | D-18 |
| REQ-015 | While Model Routing is on and no live-read problem applies, the status line shows a short line "Router failed: <failure words>" (with the runtime's own detail, one line) when the newest request (cancelled and "not active" ones ignored) failed and was made to the current router launch. A cancelled request and a "not active" failure do not count. An answered request clears it, and so does a change of router launch | UC-006 | Must | FU-011 | P-1 status rule | D-3', D-16 |
| REQ-016 | Changing the router's launch cancels its open requests, stops its run and switches that same run to the new launch through the standard runtime switch with hand-over. No old process is left running. When the switch cannot be made, a new run starts and the old one is stopped | UC-007 | Must | FU-004 | The in-place switch already serves owned runs (I-14) | D-9, D-15 |
| REQ-017 | A model-family or model-ID limit that matches no model the runtime lists covers no model | UC-008 | Must | Wrong blocks on Opus and Sonnet | `usage-limit-model-matching.ts:33-56` | D-1' |
| REQ-018 | The no-fallback notice names the models the live read reports blocked, with their reset times | UC-011 | Must | No memory | — | D-5' |
| REQ-019 | With Model Routing off, nothing of REQ-010…REQ-016 runs: no request is recorded and no facts are read | UC-010 | Must | 675 | Preserved | 675 W5 |
| REQ-020 | The decision log and the switch records are no longer written or read, and their old files are removed once | UC-014 | Must | Nothing reads them once Decisions shows router requests | I-17 | D-20 |
| REQ-022 | While Model Routing is on, the router's progress for a failed turn (choosing; its suggestion with the reason; or its failure as a code with this occurrence's detail) is sent to the conversation as an event each time it changes, and the card shows it without being opened or polled. A screen that opens later reads the current state once, then follows the events; it never shows an older state after a newer one | UC-016 | Must | The founder: events step by step, no file | I-20, I-21 | D-23, D-24 |
| REQ-023 | The suggestion state is kept in the server's memory only, at most one per run (its latest failed turn). It is dropped when that turn is continued or switched, or found no longer open, and replaced by the run's next failure, so the memory is bounded by the runs (SR-013). The proposal file is no longer written or read, and its old files are removed once. After a server restart the card offers the history pick, with no router line. Applications receive the suggestion as today | UC-014, UC-016, UC-017 | Must | No file is needed for the hand-over | I-20 | D-23, D-24 |
| REQ-021 | The router's answer has no task kind: the tool, the request record, a run's launch source and run Settings carry none. Run Settings show no "View decision" link | UC-003, UC-015 | Must | Not needed; its only grouping (the Overview) is gone | I-18 | D-21, D-22 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-008 | REQ-008 | UC-009 | App data with `run-events/events_active.jsonl` and sealed files | After the start, the folder is gone and the migration is recorded completed; no code opens `run-events/` | Removal fails → FAILED item logged, retried next start; the app works | Migration unit test (synthetic folder) |
| AC-009 | REQ-008, REQ-009 | UC-003 | A usage limit has just happened on model M | `list_available_agent_runtimes` has no `exhausted` field. M is listed `blocked` only if the live read reports it | — | Service and tool unit tests; contract snapshot |
| AC-010 | REQ-010 | UC-001 | Usage limit on Grok · grok-5; the live read reports Grok "not reported" | The router's request offers no grok-5; the history and node picks skip it. Another Grok model stays usable | — | FallbackChooser unit test |
| AC-011 | REQ-011 | UC-002 | Routing on; agent default is Claude · Sonnet, live-read blocked; router not active; agent history has Codex | Starts on Codex (`agent_history`); the run's launch source lists the skipped layer and names the block | Inherited launch blocked too and no history → node fallback; nothing usable → refused | Resolver unit tests |
| AC-012 | REQ-011 | UC-002 | Routing on; inherited launch's model live-read blocked; nothing else covers | Not started on the inherited launch; history/node pick or refusal naming the block | Routing off → inherited as today (REQ-019) | Resolver unit test |
| AC-013 | REQ-012 | UC-001, UC-004 | The router answers a usage-limit request; the person takes it; the switch succeeds | One request record `answered` with the choice; no switch record is written; Decisions shows the request and the proposed model only | Auto-approve → the same one request record | Unit + built-server E2E with a scripted router |
| AC-014 | REQ-012 | UC-001, UC-002 | Each failure path: not active, start failed, busy, time limit, no answer, turn failed, not taken, stopped; and each cancel: turned off, router changed, no longer needed | One record each, with its code and message (≤300 characters) | A recording failure is logged and never changes the routing result | ModelRouter unit tests |
| AC-015 | REQ-012 | UC-002 | A delegation where the router chose two agents | One request record with two choices; no decision record is written | — | Unit |
| AC-016 | REQ-013 | UC-004 | Synthetic records of both kinds over 40 days | The GraphQL request page matches the records, newest first, with its filters; no `modelRoutingDecisions` query | — | GraphQL/unit; web tests per Product spec |
| AC-023 | REQ-014 | UC-005 | The Model Routing page | Tabs: Configuration, Decisions, Runtimes; no Overview tab; no `modelRoutingStatistics` query | — | Web test; GraphQL schema test |
| AC-017 | REQ-015 | UC-006 | Newest request of the current launch failed `TURN_FAILED` | Status `active: true` with `lastFailedRequest` (code, message, time, request ID); the page line in en and zh-CN | Next answered request → active; launch changed → cleared; live read blocked → `MODEL_BLOCKED` instead | Unit; web test |
| AC-018 | REQ-016 | UC-007 | Router on Claude · Fable with a stored started run; the founder sets Claude · Sonnet 5.5 | At the save, with no routing request needed and also with Model Routing off: open requests `cancelled` (`ROUTER_CHANGED`); the same `runId` now records Sonnet 5.5 with a pending switch; no old process; the next request (or Talk to the router) restores it with hand-over | A never-started run, or a second change before any restore → a new run starts and the old one is stopped | Unit; built-server E2E with scripted runtimes |
| AC-019 | REQ-017 | UC-008 | Claude reports weekly scoped "Fable" at 100 % and the node lists no Fable model | No Claude model blocked; the limit listed with 100 % | A scope that matches → those models blocked | Unit on `resolveLimitCoverage` |
| AC-020 | REQ-018 | UC-011 | Usage limit, every model live-read blocked | Notice names each blocked model and reset time | — | Listener unit test |
| AC-021 | REQ-010, REQ-012 | UC-001 | Live (D-10), with the test vault only. The limits are read first, read-only. A model the live read reports blocked **on a runtime whose usage-limit failures are classified** (Codex, Claude, Antigravity, ACP; e.g. Fable) is the working agent's; the router is on Claude · Sonnet 5.5 and Grok is the target | The turn fails with the provider's usage-limit message. It is classified; the router proposes Grok; the card shows the proposal, and auto-approve switches; one `answered` request record | If no such model is blocked at test time: `Not Tested`, and the simulated checks stand. A model blocked only on AutoByteus's native runtime does not meet the precondition (its failures are not classified, 646 scope; D-25, FU-004): `Not Tested` | Live E2E (API/E2E) |
| AC-022 | REQ-019 | UC-010 | Model Routing off; delegation and usage limit | No request record; no facts read | — | Existing 675 tests stay green |
| AC-024 | REQ-020, REQ-023 | UC-014 | App data with `model-routing/decisions_*.jsonl`, `switches_*.jsonl`, `proposals_*.jsonl` and `router-requests_*.jsonl` | After the start, the decision, switch and proposal files are gone; the request files are untouched; the migration is recorded; no code opens the removed names | Removal fails → FAILED item logged, retried next start | Migration unit test (synthetic files) |
| AC-026 | REQ-022 | UC-016 | Routing on, auto-approve off; a usage limit; a scripted router that answers after a delay | Without opening anything, the card shows "choosing" with the history pick preselected, then the router's suggestion and reason; Switch model preselects it. The web made no polling request | The scripted router fails (`TURN_FAILED`) → the card shows the short failure words and keeps the history pick | Server unit (state and events); web unit (handler, card); built-server E2E |
| AC-027 | REQ-022 | UC-016 | The page is reloaded, or a second screen opens, while the router is choosing; then it answers | The new screen shows "choosing", then the answer by event. A read that arrives after a newer event does not replace it (revision order) | — | Web unit; built-server E2E |
| AC-028 | REQ-023 | UC-016 | The server restarts while the router is choosing | The card shows the history pick, no router line, no "choosing"; Continue / Switch model work | — | Server unit |
| AC-030 | REQ-022 | UC-016 | A card shows "choosing" and no newer state reaches it: the listener failed before it made a state, an update was lost, or the server restarted while choosing | When the router's time has passed, the card reads the state once more, by itself, and shows the final state: the router's answer if one was made, else the history pick with no router line. It reads only once and shows no time | A newer `ready` arrives before then → no extra read | Web unit (fake timer); server unit (no-state read after the window); built-server E2E with the listener held back |
| AC-029 | REQ-023 | UC-017 | An application reads switch options for a failed turn while the router is choosing | It gets the router's suggestion when it arrives within 60 s, else the history pick, as today, also when its read comes before the server has started choosing | — | Existing application tests stay green |
| AC-025 | REQ-021 | UC-003, UC-015 | The router answers without `taskKind`; an old run whose launch source has `taskKind` | The tool accepts the answer; the new run's launch source has no `taskKind`; the old run reads and shows "Model Router" with its reason; no task-kind tag and no "View decision" link | — | Tool, schema and web unit tests |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`.
- Linked UI/UX or interaction supplement: `ui-brief.md` (the Solution Designer's brief to the Product Team, D-12); the approved Product spec below governs the layout and texts.
- Linked runnable UI reference, separate design repository or root, UI/UX specification and support artifacts: the Product Team (team run `product_team_0bf3386c4a8d4235ac94fd1c6b701202`), worktree `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/model-routing-telemetry-314`, branch `design/model-routing-telemetry-314`; spec `tickets/in-progress/model-routing-telemetry-314/ui-ux-spec.md`; runnable reference `prototype/model-routing/*` in that worktree.
- Product ticket record and folder (externally owned): `tickets/in-progress/model-routing-telemetry-314/` in the Product worktree (moves to the design repository's integrated tickets when Product integrates it).
- Design repository revision or commit: `bbbe7dc9` (approved), merged into the design repository's `personal` at `f23bac8d`. The integrated spec is at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/model-routing-telemetry-314/ui-ux-spec.md`, with its visual references VIS-001…027 in `visual-references/`. The runnable reference is the design repository root (`corepack pnpm dev --port 4314`). The Product worktree was removed.
- UI/UX user-confirmation reference: the founder delegated UI approval to the Solution Designer on 2026-12-16: "You will review the UI to check the logical flow, the consistencies, and are there any like, is it clean? ... if the logic is logical and it's consistent, it's okay. If it's not, then you should give feedback until you approve, and then it's one automatic Afterwards, you can send to architecture reviewer to reviewer." The Solution Designer reviewed rounds 6–8, the card rounds 1–2 and the SR-011 round, and **approved `bbbe7dc9` on 2026-12-16**.
- Approved visual-reference baseline: the spec's normative reference screenshots at `bbbe7dc9`, plus the SR-011 round's `/tmp/mr314/review-sr11/*.png` (null Task key, empty, blocked, off).
- Normative visual and interaction details: the Product spec at `bbbe7dc9` (Part 2 Decisions rows and opened rows, UXJ-001 strip words, UXJ-002, the card's four states, the texts table in English and zh-CN).
- Explicitly illustrative fixture content or permitted implementation variation: the prototype's agent, model and Task names are invented fixtures; the reference's own query code is illustrative, the GraphQL contract is the design spec's (`modelRoutingRequests` → `{requests, nextBefore}`, SR-011).
- Required screens, states, transitions, feedback, responsive behavior or accessibility outcomes: as the Product spec states (desktop and phone width, en and zh-CN; empty "No requests yet." / "Nothing matches."; "Show more" while `nextBefore` is not null).
- Product decisions that need the user: the Product Team's, with the founder.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-012 | Reliability | Recording a router request never changes, delays past its deadline or fails the request; a write failure is logged | Every settle path | Unit with a failing writer |
| QR-002 | REQ-012 | Privacy/Security | Records hold no secrets; messages are the existing reason texts (already redacted provider text), cut to 300 characters | — | Unit |
| QR-003 | REQ-012 | Operability | 90-day retention; 4 MB rotation; unreadable lines skipped with a warning (DESIGN.md rule 7) | — | Unit (P-1 shows the skip) |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`.
- Data or state that must be preserved:
  - `model-router-agent.json`;
  - the router run's history.
- Loss, reset, rebuild or regeneration that is acceptable:
  - The `run-events/` log is deleted (the founder, D-5'). Its failures stay in each run's raw trace; its only reader goes away.
  - The decision log and the switch records are deleted (the founder, D-20). Nothing reads them.
  - The switch proposals file is deleted (the founder, D-23); the card's state lives in memory. Losing it at a restart means the card offers the history pick.
  - Old runs' launch sources keep a `taskKind` key; it is ignored on read and dropped on the next ordinary save (migration guideline § 3).
- Retention, privacy, compliance, volume, downtime or operational constraints:
  - Router requests are kept 90 days.
  - No downtime.
- Unknowns requiring downstream investigation: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| `docs/model-routing-contract.md` | The one behaviour contract (the founder's rule); §§ 4, 6 and 7 are updated | Founder | — |
| Runtimes' usage reads (Claude `get_usage`, Codex `account/rateLimits/read`, Antigravity `/usage`, Grok `_x.ai/billing`, the AutoByteus providers) | Unchanged; the only source | 303, D-6' | A provider that reports nothing stays "not reported" |
| Cross-runtime resume (316) and the in-place switch (646 R-11) | The router's run uses them | I-14 | System-owned run hand-over: verified in AC-018 |

## Supplemental Artifacts

| Artifact Path | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- |
| `ui-brief.md` | The desired UI, for the Product Team | REQ-013…REQ-015 | Sent | A proposal; the Product spec governs |
| `evidence/prototype/router-request-contract.test.ts`, `run-20261216-sr008.log` (P-2); `router-request-contract-sr007.test.ts`, `run-20261216.log` (P-1) ; `switch-proposal-events.test.ts`, `run-20261216-sr009.log` (P-3) | Data-contract prototypes | REQ-012, REQ-013, REQ-015, REQ-022 | Passed | Evidence |
| `evidence/ui/founder-model-routing-page-before-beta4.png` | The founder's screenshot | UC-004…UC-007 | Evidence | — |
| `design-spec-sr002-superseded.md`, `requirements-doc-paused-20261027.md` | History | — | Superseded | — |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The router's run hands over across runtimes like any standalone run (its work journal) | REQ-016 | AC-018 (built-server E2E) | Open; escalation trigger in the design |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| D-5' | Keep any used-up-models memory? | It contradicts the live read | A file, a memory, or nothing | The founder (2026-12-15): "if it's recorded but for a very long time I don't use it, then how can you know the usage has returned … if we don't get much information about it, we just assume that it's available … in the future maybe we will set up some kind of token cost management … it's not coming from the event". **Nothing**: remove the log, the view and every reader; delete the old files | Founder | Decided |
| D-7 / D-11 | "Unknown" or "not reported"? | Honest words | — | Both, each with one meaning: **not reported** (the provider never gives the fact) and **unknown: <reason>** (the read failed now). Either way the model counts as usable; only `blocked` makes it unusable. The page words stay | Founder (D-7), SD (D-11) | Decided |
| D-8 | Model Routing telemetry | The founder's need | — | The founder (2026-12-16): "I want to have the statistics or the telemetry from the model routing, for example it failed … go to the model router page to look at … the decisions for the request and the decisions it made." Record every router request and its outcome, and show them | Founder | Decided |
| D-9 | Changing the router's launch | Old processes kept running | A new run, or the standard switch | The founder (2026-12-16): "it should follow the same process … it's one agent, the same like others … there's a new backend and there's a handoff" | Founder | Decided |
| D-10 | Verifying with a real limit | Proof | Wait for a real limit, or use a blocked model | The founder: "for testing, I think you can use any model which is blocked right? like fable". The router runs on Sonnet 5.5 and Grok is the target. Limits are read read-only first; if no model is blocked, the check is Not Tested | Founder | Decided |
| D-1' | A limit scoped to a model the node does not list | Wrong blocks | Covers all (303 DEC-003), or covers none | His direction, "report what is known, never guess": **covers none** | SD within direction | Decided |
| D-3' | Status text when the last request failed | FU-011 | — | Short and scannable (the founder, 2026-12-16: "Are you imagining people were reading the complete text? Of course not"): "⚠ Router failed: <short failure words>[: <detail, one line>] · <time> · See" (en and zh-CN); the full detail in the opened request. From the newest counting request record of the current launch. Live-read problems take precedence | SD within D-8; wording by the founder's direction | Decided |
| D-6' | Grok's usage | — | — | The reader already calls `_x.ai/billing`. On the founder's free plan there is no percentage: "not reported". No change | Founder / SD | Resolved |
| D-12 | UI | — | — | The founder: "please delegate to product team … you will propose desired ui". `ui-brief.md` went to the Product Team | Founder | Delegated |
| D-13 | What replaces the memory where it guarded a rule? (found in design: I-05…I-07) | Without a replacement, three 646 rules would silently change | (a) Drop the rules. (b) Key them to live `blocked`, and exclude the failed model explicitly | The 646 rules were the founder's (DEC-004: router, history, then the delegator's launch for a used-up default). The live read now says "used up", so (b) keeps his rules and only changes their source. **(b)**: the failed model is excluded for its turn (`withoutLaunch`); a live-`blocked` skip triggers R-2/R-17; the inherited launch is checked against live `blocked` while routing is on. Visible change: with Model Routing on, a blocked default now reaches the agent's history before the delegator's launch, as 646 intended | SD within D-5' and 646 DEC-004 (founder informed) | Decided |
| D-14 | How a request's end is classified | Telemetry must say why | Free text only, or a code plus text | A code lets the page say why in words; the text keeps the detail. Failed: `NOT_ACTIVE`, `START_FAILED`, `BUSY`, `TIME_LIMIT`, `NO_ANSWER`, `TURN_FAILED`, `NOT_TAKEN`, `STOPPED`, `REQUEST_ERROR`. Cancelled (the need ended): `TURNED_OFF`, `ROUTER_CHANGED`, `NO_LONGER_NEEDED`. A request refused before the router was asked, while routing is on, is recorded too (`NOT_ACTIVE`, or `TIME_LIMIT` when no time was left) | SD within D-8 | Decided |
| D-15 | Which "standard switch" the router's run uses | REQ-016 | The person's Settings Save (refuses system-owned runs, 316 REQ-013), or the owner's in-place switch (646 R-11, used by applications for their own runs) | The router's owner switches it, as an application switches its runs. The person's lock stays. **The owner's in-place switch**, with the owner's Stop first | SD within D-9 | Decided |
| D-16 | Which records count for the status line | Honesty | — | Ignore `cancelled` (not a failure) and `NOT_ACTIVE` (the live read already says why, and says it precisely); count the newest request only when it was made to the current launch (so after a router change the old router's failures never show; Product round 2). The router stays `active` while its last request failed; the failure is a separate status field. Previously: count only the current launch's records | SD within D-3' | Decided |
| D-18 | Keep the Overview tab's period statistics (7 days, 30 days, all time)? | Scope and page simplicity | Keep and extend it (SR-004), or remove it | The founder (2026-12-16), seeing the Product prototype's Overview: "So you think having model routing like 7 days 30 days this statistics functionality is really necessary … I think we could remove it right? I think this is really not necessary", then "I think let's remove this functionality". The Solution Designer agrees: at one person's volume, the Decisions list answers his questions (why a switch, is the router working, why it failed), and the counts add a second view of the same records. **Remove the Overview tab** (the existing delegation counts included); `refusedAnswers` leaves the record with it | Founder | Decided |
| D-19 | What Decisions shows | Page simplicity | Request, answer and what followed (switch lines); or the request and answer only | The founder (2026-12-16): "Why do we need to have the switch lines? … I just want to see okay, what has been requested? What is answered? What model is being proposed? That's it", and "You receive a model routing request, then you give your answer". **Only the request and its answer** (or failure, or cancel). The `requestId` links on the proposal, switch and decision records lose their reader and are dropped | Founder | Decided |
| D-20 | Delete the logs nothing reads? | Hard to undo (stored data) | Keep them, or remove them with their files | With D-19, the decision log's readers are gone (the statistics, D-18; the old Decisions list) and the switch records never had a reader outside their store (I-17). The founder (2026-12-16): "If for the ones which we don't need, then remove those." **Remove both, with their files**, by migration (as D-17). The proposal log stays: the usage-limit card needs it | Founder | Decided |
| D-21 | Keep the task kind? | Visible tag; tool field | Keep, or remove | Free text the router writes; its grouping use (Overview) is gone; it shows only as a tag in run Settings. The Solution Designer recommended removing it in the same message as D-20, and the founder answered "remove those" for the things not needed. **Remove** (if he meant only the logs, this is reversed at no cost before implementation) | Founder (on the SD's recommendation) | Decided |
| D-22 | The run Settings "View decision" link | Its target, the decision log, is removed (D-20) | Relink it to the router request (adds `requestId` to proposals, the switch cause and every launch source), or remove it | The run's card already shows "Model Router" and the router's reason; Decisions lists requests by agent and time. Relinking would add a field to three records for one link, against D-19's simplicity. **Remove the link** | SD within D-19/D-20 | Decided |
| D-23 | How the card learns the router's progress | The founder's understanding of the product; simplicity | A stored file read by the picker every 3 s (771), or events pushed as the router works | The founder (2026-12-16): "when the turn failed … the front end will show the card. Because the model router is starting to work … you first send one event … then you send back and send another event … if model router failed, you still can send the event … why do we need this?", then "not follow up … we'll do it right now in this ticket". **Events, no file**; the proposal file is removed with its old files | Founder | Decided |
| D-24 | The details of D-23 | A screen that opens late; restarts; ordering; applications; failure words | — | (a) The server keeps one state per open failed turn **in memory**, so a late screen reads it once (the same query as today) and then follows the events. (b) Each state has a `revision`; the web keeps the highest, so a slow read never overwrites a newer event. (c) After a restart there is no state: the card offers the history pick, no router line (nothing to recover; no file, D-23). (d) The router's failure reaches the card as `{code, detail}`, the same codes as the request record, so the card uses the page's short words. (e) Applications keep their `switchOptions` read (up to 60 s), now from memory: their contract does not change. (f) The state carries the history pick while the router is choosing, so the picker preselects it meanwhile | SD within D-23 | Decided |
| D-25 | AC-021 found only a native AutoByteus model blocked (kimi-k3, "no balance left"); its 429 is not classified as a usage limit, so nothing reaches the router (CRR-002, API-REV-001 F-314-01) | AC-021's precondition did not match the preserved classification boundary (646 put native provider rate limits out of scope; this design leaves classification alone) | (a) Narrow AC-021 to classified runtimes; a native-only block is `Not Tested`. (b) Classify native usage limits here or as a prerequisite | **(a)**. 314 removes the failure memory and records router requests; it never classified failures, and (b) reverses 646's scope and belongs with the founder's next step, native usage and cost management (FU-001). The gap is real for the founder's API-key models, so it is sent as FU-004 | SD within the direction (the founder told 2026-12-16) | Decided |
| D-26 (evidence decision DEC-001) | API-REV-002, API-06: the fresh-start desktop packaging (TESTING.md, Fresh-start build) is required because the contract packages and generated outputs changed, but this shared Mac's 1-minute load stayed at 30–62 (threshold 20) for more than 20 min | Is there another build host, or is the risk accepted? | Arrange a safe environment; use other evidence; accept the risk | **Arrange the same environment at a safe time, not accept the risk.** There is no other approved macOS ARM64 build host; the remote droplet is not one, and copying the repository there is not approved. (1) API/E2E runs the light part of the gate now, while the load rule allows narrow checks: a fresh `git clone --no-local` of the commit, `pnpm install --frozen-lockfile` alone, the contract packages' builds, and both typechecks. This proves there are no stale generated inputs and no missing workspace package at the type and build level. (2) The packaging, `Verify bundled Prisma` and `Verify packaged terminal runtime` stay a **required gate before merging into `personal`**, run on this Mac when the 1-minute load is under 20 with no other heavy run. API/E2E runs them if the load allows before it hands off, otherwise the delivery engineer does, before finalization. (3) Signing, notarization and other operating systems are Not Tested, as TESTING.md says. Nothing is waived: a broken package would block the release CI, so the gate keeps that failure before the merge | SD (no credentials, privileges, release or cost involved) | Decided |
| D-27 | A card can stay on "choosing" when no newer state reaches it (CRR-001 residual) | Robustness | (a) Keep the residual; (b) a one-time re-read when the router's time has passed; (c) polling | **(b)**. The card schedules one read at the end of the router's window (`ask_ms_left`, sent with every `asking` state; a duration, so device clocks do not matter). The no-state read past the window answers `ready`, so the card always settles. No polling, no file | The founder, 2026-12-16: "Yeah, if you can make it more robust, why not? … If it's improvement, why not?" | Decided |
| D-17 | How the old log is removed | Hard to undo; DESIGN rule 7, guideline § 4 | Delete at every start in current code, or a registered app-data migration | A migration keeps the old folder's name out of current code and records completion (precedent: `remove-external-messaging-data`). **A migration** | SD (the deletion itself: founder, D-5') | Decided |

### Decision History (kept as recorded)

| ID | Question | Decision | Status |
| --- | --- | --- | --- |
| D-1 (2026-12-02) | A single-model limit naming an unknown model | Re-checked on the merged base → D-1' | Superseded |
| D-2 (2026-12-02) | Old usage-limit records after the update | Dropped by D-5 | Superseded |
| D-3 (2026-12-02) | Page text when the router's last turn failed | → D-3' ("request", from the request records) | Superseded |
| D-4 (2026-12-02) | Remember the router's own usage limits | Dropped by D-5' (the live read and D-3' show it) | Superseded |
| D-5 (2026-12-15, option B) | A small in-memory note of the failed model | Replaced the same day by D-5' (option C) | Superseded |
| D-6 (2026-12-15) | Can Grok's live read say it is used up? | → D-6' | Resolved |
| SR-002 REQ-001…REQ-007 | Honest status; stop the replaced run; per-model reset; early clear; unknown scope; router's own limits; old events | Replaced by REQ-008…REQ-019 (D-5', D-8, D-9) | Superseded |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- |
| REQ-008 | UC-001, UC-002, UC-003, UC-009 | AC-008, AC-009 | — |
| REQ-009 | UC-001…UC-003 | AC-009, AC-010 | — |
| REQ-010 | UC-001 | AC-010, AC-021 | — |
| REQ-011 | UC-002 | AC-011, AC-012 | — |
| REQ-012 | UC-001, UC-002, UC-004 | AC-013, AC-014, AC-015, AC-021 | P-1 |
| REQ-013 | UC-004 | AC-016 | ui-brief § 2; Product spec (pending) |
| REQ-014 | UC-005 | AC-023 | ui-brief § 3 (withdrawn) |
| REQ-015 | UC-006 | AC-017 | ui-brief § 1 |
| REQ-016 | UC-007 | AC-018 | ui-brief § 4 |
| REQ-017 | UC-008 | AC-019 | — |
| REQ-018 | UC-011 | AC-020 | — |
| REQ-019 | UC-010 | AC-022 | — |
| REQ-020 | UC-014 | AC-024 | — |
| REQ-021 | UC-003, UC-015 | AC-025 | ui-brief § 2 |
| REQ-022 | UC-016 | AC-026, AC-027, AC-030 | ui-brief § 6 |
| REQ-023 | UC-014, UC-016, UC-017 | AC-024, AC-028, AC-029 | — |

## Architecture Phase Input

- Approved use cases: UC-001…UC-017.
- Constraints: one behaviour contract file; no code reads the router's knowledge; routing off → nothing runs; tests with synthesized data only; live keys only from the test vault.
- Deferred to design: the record's owner and store, the status read, the switch mechanism, the removal mechanism.
- Technical facts to verify: the router run's hand-over (ASM-001).
- Risks: the router's run is system-owned, so the switch path must not open the person's lock.

## Readiness Check

### Content Ready For Approval

- Every use case is listed with its status, current behavior and desired behavior: `Yes`.
- Scope and non-goals are clear: `Yes`.
- Requirements and acceptance criteria are testable and traceable: `Yes`.
- Each use case has a supported scenario basis, and rejected scenarios are recorded: `Yes`.
- Product design is integrated: `No` (pending). The server-side requirements do not depend on the layout.
- UI/UX approval: `N/A` until the Product Team returns.
- Decisions are visible, each with reasoning: `Yes`.
- Content ready for approval: `Yes`.
- Remaining content blocker: the Product spec for the web part of REQ-013…REQ-015.

### Approved Basis Ready For Design

- Approval recorded: `Yes`. The founder's decisions are quoted above; the Solution Designer's decisions are within his direction, and he is informed in the SR-004 result.
- Exact basis recorded: `Yes` (SR-009).
- Ready for architecture design: `Yes`. The web layout waits for the Product spec.
- Remaining blocker: none for the server design.
