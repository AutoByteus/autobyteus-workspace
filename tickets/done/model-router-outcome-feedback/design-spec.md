# Design Spec — Model Router leftovers (autobyteus-314)

## Solution And Approval Basis

- Current solution revision ID: `SR-017` (2026-12-16; SR-017 makes revisions comparable across restarts; SR-016 adds the card's one settling re-read (the founder, D-27); SR-015 takes the router's `TURN_FAILED` from the turn's owner (CRR-003); SR-014 narrows AC-021 (D-25) and records the evidence decision D-26; SR-013 resolves ARCH-REV-001 AR-001…AR-007 and the ASM-001 residual; SR-012 the Product UI approval; SR-010 `taskKey` and the team count, SR-011 cursor paging without totals; before them: SR-004, plus the founder's removal of the Overview tab (SR-005, D-18), the Product round-2 and round-3 contract answers (SR-006, SR-007), the founder's "request and answer only" with the removal of the unread logs and the task kind (SR-008: D-19…D-22), and the founder's event-driven card with no proposal file (SR-009: D-23, D-24)). It completes SR-003, which held the data contract only. SR-002 is kept as `design-spec-sr002-superseded.md`.
- Approved requirements baseline: `requirements-doc.md` at SR-009 (UI section updated at SR-012 with the Product approval; no intended behaviour changed) (REQ-008…REQ-023, AC-008…AC-029).
  - The founder made the product decisions (D-5', D-7…D-10, D-12, D-18…D-21, D-23).
  - The Solution Designer decided within his direction: D-1', D-3', D-11, D-13…D-17, D-22, D-24.
- Behavior-defining supplements: the Product Team's `ui-ux-spec.md` at design commit `bbbe7dc9`, approved by the Solution Designer on the founder's delegation (requirements doc, UI section). The web layout and texts follow it; this design fixes the server contract and the web data it reads.
- User approval of the design: the founder reviewed how the design was done in conversation (the data model, the flow, the four files, the card) and directed D-18…D-21 and D-23; on 2026-12-16 he said that after the UI approval "you can send to architecture reviewer". Given.
- Design status: `Ready` for architecture review.
- Canonical investigation notes: `investigation-notes.md` (F-*, D-*, I-01…I-22, P-1…P-4).
- Authorities read (2026-12-16):
  - `.claude/skills/solution-designer/references/design-principles.md` (full);
  - `DESIGN.md` (rules 1–13, anti-patterns, "Start simple");
  - `autobyteus-server-ts/docs/design/data_migration_guideline.md` §§ 1–4;
  - `docs/model-routing-contract.md`;
  - design-examples: not used.
- Project design-principle conflicts: none.

## Current-State Read

Model Routing (`autobyteus-server-ts/src/model-routing/`) has four parts:

- **Asking.** One owner, `ModelRouter`, asks the router agent. It serves two callers:
  - delegation starts, through `openDelegation().route`;
  - usage limits, through `FallbackChooser.choose`, which `SwitchProposals` (the card) and `UsageLimitListener` (auto-approve) call.
- **Answering.** `ModelRoutingSessions` checks the answers given through `propose_runtime_and_model`.
- **Records.** Three append-only logs sit beside each other in `<appData>/model-routing/`: decisions (delegated agents), proposals (cards) and switches. Only the proposals have a reader that still matters (the card's picker, which re-reads them every 3 s once opened, I-20); the decisions feed the statistics and the old Decisions list, and the switches have no reader (I-17).
- **The router's run.** `ModelRouterAgent` owns it.

Next to them, `run-events/` holds a used-up-models memory (I-01, I-02). Model Routing reads it in seven places:

- the router's tool;
- the usable set;
- the router-exhausted check;
- delegation candidates and the inherited launch;
- the no-fallback notice;
- the tool's refusal text.

Three 646 rules lean on it without saying so:

- the failed model's exclusion (I-05);
- the history and node layers after a used-up skip (I-07);
- the inherited launch's used-up check (I-06).

The router's request outcome is a text that never leaves the router (I-10). A launch change starts a new run and leaves the old process running (I-12). The structure is otherwise healthy: one owner per log, `ModelRouter` as the only asker, and a clean in-place switch already used by run owners (I-14).

## Task Size And Architectural Risk (Mandatory)

- **Task size: `Large`.**
  - About 55 production files across `model-routing`, `run-events`, `launch-preferences`, `agent-collaboration` (resolver, admission, delegation), `remote-collaboration` (receiver), `application-orchestration` (one dependency), `run-history` (launch source schema), `available-agent-runtimes`, `agent-tools`, `agent-execution` (one owner method), `app-data-migrations`, GraphQL, the web Model Routing page and run Settings. Most of the added count is deletion.
  - Stored formats: one new log; one optional-field removal (`taskKind` in launch sources, no migration).
  - Four stored logs are removed (the used-up log, the decision log, the switch records, the switch proposals).
  - One new conversation event (`SWITCH_PROPOSAL_UPDATED`) through the standalone, team and org streams; the card stops polling.
  - About 15 test files change.
- **Architectural risk: `High`.**
  - It removes a cross-cutting memory read in seven places.
  - It re-keys three 646 rules to a new source.
  - It adds a persisted record.
  - It deletes app data (by a migration): four logs.
  - It adds a stream event that crosses every conversation stream.
  - It switches a system-owned run through the owner's switch path.
- **Escalation trigger.**
  - The router's run does not hand over on a switch (ASM-001), or the in-place switch refuses it for a reason not in I-14 → back to design (D-15).
  - A reader of the removed logs or of `taskKind` that I-17/I-18 missed → back to the removal plan.
  - Any rule of 646 or 675 whose behaviour changes beyond D-13 → Requirement Gap.

## Architecture Investigation Evidence

| Source | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| I-01, I-02 | `run-event-log.ts`, `runtime-exhaustion-view.ts`, consumers | One writer, one reader, seven consumers | Removal plan; data contract A | — |
| I-04, I-05 | `fallback-chooser.ts:110-126` | The failed model is excluded only through the memory | D-13 (a): `withoutLaunch` in `choose` | — |
| I-06, I-07 | `launch-usability-check.ts:204-224`; `collaborator-launch-resolver.ts:319-400` | The R-2/R-17 layers are keyed to `exhausted` | D-13 (b), (c) | — |
| I-10 | `runtime-request.ts:58-60`; `model-routing-sessions.ts:84-113` | The outcome is text only; the request ID is internal | Contract B; outcome codes (D-14) | — |
| I-12, I-14 | `model-router-agent.ts:84-114`; `standalone-in-place-runtime-switch.ts`; `application-execution-scope.ts:67-78` | Owner Stop plus in-place switch is the established owner path | D-15 | ASM-001 (hand-over of the router's run) |
| I-13 | `usage-limit-model-matching.ts:33-56` | Matches no model → covers all | D-1' | — |
| I-15 | `app-data-migrations/` | Removal migrations precedent | D-17 | — |
| P-1 | `evidence/prototype/` | Contract round-trip; the status rule | Contract B; status | — |
| I-17 | grep of the three logs' readers and writers | Decisions: readers gone with D-18/D-19; switches: no reader; proposals: the card | D-20 removal; proposals replaced by memory state in SR-009 (D-23) | — |
| I-18, I-19 | grep of `taskKind`; migration guideline § 3 | The task kind's places; an obsolete field needs no migration | D-21, D-22 | — |
| I-20, I-21 | `switch-proposals.ts`, the picker, the stream mappers and adapters | The card reads a file every 3 s once opened; events reach every stream through three mappers; applications ignore unknown types | D-23, D-24: contract F, DS-008, DS-009 | — |

## Intended Change

- Remove the used-up memory and its log.
- Key the three 646 rules to the live `blocked` and an explicit exclusion.
- Record every router request in one new log.
- Serve it to Decisions (request and answer only, D-19) and the status line.
- Remove the decision log and the switch records, which nothing reads (D-20), and the task kind (D-21) with the run Settings "View decision" link (D-22).
- Send the router's progress for a failed turn to the conversation as events, from a state held in memory; remove the proposal file and the picker's polling (D-23, D-24).
- Remove the Overview tab and its period statistics (the founder, D-18).
- Switch the router's run through the owner's in-place switch.
- Make an unmatched scoped limit cover no model.

## Change Scope (Mandatory)

- **In scope:** UC-001…UC-009, UC-011, UC-014, UC-015 and UC-016. The areas:
  - `model-routing` (router, sessions, chooser, agent, stores; `RoutingStatistics`, `RoutingDecisionLog`, `SwitchRecordLog`, `PersonSwitchRecorder` and the decision recorder binding removed);
  - `run-events` (hub without a log; the view and the log removed);
  - `launch-preferences` (usability check, ports);
  - `agent-collaboration` (the resolver's used-up layers; the decision draft and its recording removed; the person-switch dependency removed from `FailedTurnContinuation`);
  - `remote-collaboration` (the receiver's held decisions removed);
  - `application-orchestration` (the continuation service's switch recorder removed);
  - `run-history` and `agent-collaboration/domain` (`taskKind` and the automatic-switch marker removed from launch sources);
  - `available-agent-runtimes` (`exhausted` removed; coverage rule);
  - `agent-tools` (the tool texts);
  - `agent-execution` (`AgentRunService.switchRuntimeInPlaceAsOwner`);
  - `app-data-migrations` (removal);
  - GraphQL `model-routing`;
  - the web Model Routing page (data and texts; layout per the Product spec) and run Settings (task-kind tag and "View decision" removed);
  - `@autobyteus/collaboration-stream-contracts` (`AUTOMATIC_SWITCH_TASK_KIND` removed);
  - the conversation streams: `agent-execution/domain/agent-run-event.ts`, `services/agent-streaming/*`, `agent-collaboration/execution/events/*`, `agent-team-execution/domain/team-agent-event.ts` (the new event);
  - the web conversation: the stream protocol and a handler, the `turn_failure` segment, `TurnFailureSegment.vue`, `TurnFailureSwitchPicker.vue`, `switchProposalReading.ts` (no polling);
  - the router's skill step 4;
  - docs.
- **Derived consumers:**
  - `RoutingStatistics` and the GraphQL `modelRoutingStatistics` query: removed with the Overview tab (D-18); nothing else reads them (`model-routing-composition.ts:32`, `model-routing-binding.ts:15`, `api/graphql/types/model-routing.ts:46-51`).
  - The page's Decisions list: the new request query replaces `modelRoutingDecisions` (removed with the decision log).
  - The status: it reads the new log.
  - `list_available_agent_runtimes` output: it loses `exhausted`.
  - The tool refusal text (`model-routing-sessions.ts:64`): the exhausted branch is removed.
- **Deliberately left alone:**
  - the limit readers;
  - `UsageLimit.exhausted` (a live limit at 100 %; it stays);
  - the classification of usage limits (646 R-16, which reads the live read);
  - auto-approve (it only stops writing switch records);
  - the application SDK contract and application streams (UC-017: `switchOptions` reads the same view, now from memory);
  - Continue and the switch itself (the card's buttons work as today).
  - the person's Settings switch lock (316 REQ-013);
- **Follow-ups:**
  - FU-001 (native usage reports and cost management; already recorded).
  - FU-002 is withdrawn: the decision log it was about is removed (D-20).

## Terminology

- **Router request:** one runtime request that Model Routing makes, or had to refuse, while it is on. It has one `requestId`.
- **Live read:** the node's runtime report with sign-in and usage limits (303), read when used.
- **Used-up skip:** a launch layer skipped because the live read reports its model `blocked`.
- **Owner's switch:** the in-place runtime switch made by a run's owner, after the owner's Stop (I-14).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path (Evidence) | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Detector → hub (+ log) → listener / `SwitchProposals` → `FallbackChooser.choose` (usable minus exhaustion) → `ModelRouter.requestRuntimeChoices` → history/node → switch or card; records: proposal, switch (I-04) | Detector → hub (no log) → listener / proposals → `choose` (usable = live, `withoutLaunch(failed)`) → `ModelRouter` (records the request) → history/node → switch or card; records: the request, the proposal (no switch record) | DS-001, DS-003 |
| UC-002 | Changed | Resolver → `LaunchUsabilityCheck` (facts + exhaustion) → `route` → `fallbackLaunches` after an exhausted skip → inherited (I-06, I-07); decision records | Resolver → check (facts; `blocked` marks used-up skips and the inherited launch) → `route` (records the request) → `fallbackLaunches` after a used-up skip → inherited; no decision record | DS-002, DS-003 |
| UC-003 | Changed | `AvailableAgentRuntimesService.withExhaustion` → tool (I-03) | Service without exhaustion → tool | DS-002 (facts) |
| UC-004 | New/Changed | GraphQL `modelRoutingDecisions` → decision log (I-10) | GraphQL `modelRoutingRequests` → `RouterRequestLog.page` (no joins, D-19) | DS-004 |
| UC-005 | Removed | `modelRoutingStatistics` → `RoutingStatistics` → decision log; web `ModelRoutingOverview.vue` | Removed (D-18) | — |
| UC-006 | Changed | `ModelRouter.status` → live read (I-11) | Live read sets `active` and `reasonCode` as today; `lastFailedRequest` from the request log's newest counting record when it is on the current launch | DS-005 |
| UC-007 | Changed | `setRouterLaunch` → cancel → the next `ensureRun` creates a new run (I-12) | `setRouterLaunch` → cancel (`ROUTER_CHANGED`) → `ModelRouterAgent.switchStoredRun(launch)` at once: owner's Stop → owner's switch → state; the next `ensureRun` restores (hand-over) (SR-013, AR-003) | DS-006 |
| UC-008 | Changed | `resolveLimitCoverage` → all (I-13) | → none | DS-002 (facts) |
| UC-009 | Removed | Startup `RunEventLog`, `RuntimeExhaustionView.load()` | App-data migration removes `run-events/` once | DS-007 |
| UC-014 | Removed | Decision log written per routed delegation; switch records per usage-limit switch (I-17) | Not written; the same migration removes their files | DS-007 |
| UC-015 | Changed | Run Settings show the task kind and "View decision" (I-18) | "Model Router" and the reason only | — (web projection) |
| UC-016 | Changed | Listener → `SwitchProposals.propose` → `ProposalLog` (asking, ready); the picker reads on open and every 3 s (I-20) | Listener → `SwitchProposals.propose` → memory state (asking) → `SWITCH_PROPOSAL_UPDATED` → chooser → memory state (ready) → event → web handler → the card; a late screen reads `switchProposal` once | DS-008, DS-009 |
| UC-017 | Passing through | `ConversationSwitchOptions` → `settledProposalFor` → file | Same, from memory | DS-009 |
| UC-010 | Passing through | Mode off → nothing | Same | — |
| UC-011 | Changed | Listener `noFallbackText(exhaustedNow())` | `choose` returns `no_fallback` with the live-read blocked models | DS-001 |
| UC-012 | Passing through | `fallbackLaunch(…, exclude)` | Same, without the exhaustion argument | — |
| UC-013 | Passing through | `openModelRouterAgent` | Same | — |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related | Relationship | Status |
| --- | --- | --- | --- | --- |
| `ui-brief.md` | Desired UI | REQ-013…REQ-015, REQ-022 | The server data serves §§ 1, 2, 4, 5, 6 (§ 3 withdrawn) | Proposal |
| Product `ui-ux-spec.md` (approved at design commit `bbbe7dc9`; integrated into `personal` at `f23bac8d`: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/model-routing-telemetry-314/ui-ux-spec.md`, visual references beside it) | The Product Team's UI | REQ-013…REQ-015, REQ-021, REQ-022 | Reads only contracts B, C and F | Approved (SD, founder's delegation) |
| `evidence/prototype/*` | P-1 (SR-007), P-2 (SR-008) | REQ-012, REQ-013, REQ-015 | Validates contract B, the page and the status rule | Passed |

## Task Design Health Assessment (Mandatory)

- **Change posture:** `Behavior Change` + `Cleanup`.
- **Current design issue found:** `Yes`.
- **Structural triggers:**
  - **One fact, two owners.** "Is model M usable now" is answered by the live read *and* by the memory (I-02). Response: one owner, the live read (Principle 10).
  - **Hidden dependency.** Three 646 rules depend on the memory implicitly (I-05…I-07). Response: make each explicit (D-13).
  - **A fact that never leaves its owner.** The router request's outcome exists only as text inside `ModelRouter` (I-10). Response: one record owned by `ModelRouter`'s request recording, with a code.
  - **Lifecycle leak.** The replaced router run keeps its process (I-12). Response: the owner's Stop and switch.
- **Deliberate deviations:** none.
- **Root cause classification:** `Duplicated Policy Or Coordination` (two sources of "used up") and `Missing Invariant` (the failed-model exclusion).
- **Refactor needed now:** `Yes`. Remove the memory and re-key the rules.
- **Evidence:** I-01…I-07.
- **Design response:** sections below.
- **Refactor rationale:** the founder removed the memory (D-5'). Leaving its readers would break three rules silently.
- **Intentional deferrals:** none (FU-002 withdrawn, D-20).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- **Contract location:** this section. The behaviour words go into `docs/model-routing-contract.md` § 7.
- **Shown to the user:** SR-003's contract was shown in conversation on 2026-12-16, and the stored files were explained to the founder again on 2026-12-16 (request log, proposals, decisions, switches). SR-008 leaves one record for the page and removes the rest; it goes to the founder in the SR-008 result.

### A. Removed

| Record / Field | Where | Change |
| --- | --- | --- |
| `usage_limit_reached` run events | `<appData>/run-events/events_*.jsonl` | No longer written. The folder is removed once by app-data migration `20261216_remove_run_event_log` (D-17). `RunEventHub` stays in-process (detector → listener) |
| Used-up view | `RuntimeExhaustionView`, `PROCESS_RUNTIME_EXHAUSTION`, `RuntimeExhaustionPort`, `ExhaustionReading` | Removed |
| `AvailableModel.exhausted?: {until}` | runtime report, `list_available_agent_runtimes` | Removed; only `blocked` (live) makes a model unusable |
| `LaunchVerdict.exhausted?: true`, `InheritedLaunchVerdict.exhausted?: true` | in memory (`launch-usability-check.ts:40,48`) | Replaced (D-13): a candidate verdict already says `reason: "blocked"` when the live read reports its model blocked, which is the used-up skip; `InheritedLaunchVerdict`, which has no reason, gets `usedUp: true` (SR-013, the reviewer's suggestion: no second field for the same fact) |
| `RoutingDecisionRecord` (decision log) | `<appData>/model-routing/decisions_*.jsonl`; `RoutingDecisionDraft`, `decisionRecordsOf`; GraphQL `modelRoutingDecisions` | No longer written or read; files removed by the same migration (D-20) |
| `SwitchRecord` (switch records) | `<appData>/model-routing/switches_*.jsonl` | No longer written; files removed by the same migration (D-20) |
| `SwitchProposalRecord` (switch proposals) | `<appData>/model-routing/proposals_*.jsonl`; `ProposalLog`; `repairAfterRestart` | No longer written or read; the state is in memory (contract F); files removed by the same migration (D-23) |
| `taskKind` | `propose_runtime_and_model` parameter; `RouterChoice`; `model_router` launch source in run metadata; `AUTOMATIC_SWITCH_TASK_KIND` | Removed (D-21). Old run metadata keeps the key; the reader ignores it and the next ordinary save drops it (I-19) |

### B. Router request records (new)

`RouterRequestRecord` is stored in `<appData>/model-routing/router-requests_*.jsonl` (`SealedJsonlLog`, 4 MB rotation, 90-day retention). It is written once per router request, when the request ends, by `ModelRouter`.

| Field | Type | Meaning | Read By |
| --- | --- | --- | --- |
| `requestId` | `rq_` + 8 hex | The request's ID, as the router saw it ("Runtime request rq_…") | Decisions (row identity), status ("See" opens it) |
| `openedAt`, `endedAt` | ISO time | When it was opened and ended | Decisions (time; paging by `endedAt`) |
| `kind` | `start` \| `usage_limit` | A delegation start, or a usage limit | Decisions (filter; "who asked and why") |
| `routerRunId` | string \| null | The router run that carried the request; null when it never reached a run (e.g. `NOT_ACTIVE`, `TIME_LIMIT` before asking) | Decisions ("Router conversation") |
| `routerLaunch` | `{runtimeKind, llmModelIdentifier}` | The router launch asked (no settings) | Status (current launch only) |
| `agents` | `[{agent, agentDefinitionId}]` | Who needed a launch (`agent` is the request's key: address or agent name) | Decisions |
| `subject` | `{kind:"usage_limit", from: {runtimeKind, llmModelIdentifier}}` \| `{kind:"start", taskKey \| null, taskTitle, target}` | What it served. `from` is the launch that hit its limit ("writer · Opus limit"). `target` is the delegated agent or team's name; `taskKey` is the Project Task's key (e.g. `autobyteus-31`; null for a Task with no Project); `taskTitle` names the Task (a refused delegation has no run). The row's "(n)" is `agents.length` when it is above 1 (no extra field) | Decisions |
| `outcome` | `answered` \| `failed` \| `cancelled` | `cancelled`: the need ended before an answer | Decisions, status |
| `outcomeReason` | `{code, detail}` \| null | Null iff `answered`. `code` says what happened; the page words it in its own language. `detail` is what only this occurrence knows (the table below), as given, never repeating the code's words; null when the code says everything. Cut to 300 characters | Decisions, status |
| `choices` | `[{agent, runtimeKind, llmModelIdentifier, llmConfig, reason}]` | The accepted answer; `[]` unless `answered` | Decisions (the proposed models; the reason when opened) |

Codes (D-14):

| Outcome | Code | Raised where (today's text) → `detail` |
| --- | --- | --- |
| failed | `NOT_ACTIVE` | `requestRuntimeChoices` / `route` refusal: the router's launch is not usable in the live read → the live-read reason text, e.g. "claude-fable-5-2 is blocked until 2026-12-18 00:00 UTC (weekly)" |
| failed | `START_FAILED` | "the Model Router agent could not start (…)" → the start error |
| failed | `BUSY` | "the Model Router was busy" (another request held it until the deadline) → null |
| failed | `TIME_LIMIT` | "did not start in time", "could not be prepared in time", "no valid answer by the … deadline", "not enough time for Model Routing before the delegation must start" → the step that ran out: `starting`, `waiting`, `answering` or `before asking` |
| failed | `NO_ANSWER` | "the Model Router's turn ended without a decision" (the carrying turn completed and published no `TURN_FAILED`) → null |
| failed | `TURN_FAILED` | "the Model Router's turn failed (<runtime message>)" → the runtime's message, e.g. "The model is overloaded. Try again in a moment.". **Source (SR-015):** the router run's `TURN_FAILED` event for the carrying turn, published by `AgentTurnFailures`, the one owner of "the turn failed", which covers every runtime's failure shape (the native runtime's diagnostic `ERROR` + `ASSISTANT_COMPLETE is_error` + `TURN_COMPLETED` included). The input lifecycle's `failed` fact is the same failure where the runtime sends a terminal `ERROR`; whichever comes first settles, with the same code and message |
| failed | `NOT_TAKEN` | "the Model Router agent did not take the request (…)" → the run's refusal text |
| failed | `STOPPED` | "the Model Router agent stopped", "the Model Router's turn was interrupted" → null |
| failed | `REQUEST_ERROR` | An unexpected error while asking (today: `fallback-chooser.ts` catch "the runtime request failed (…)") → the error text |
| cancelled | `TURNED_OFF` | "Model Routing was turned off" → null |
| cancelled | `ROUTER_CHANGED` | "the Model Router was replaced" → null |
| cancelled | `NO_LONGER_NEEDED` | "the failed turn is no longer open" → null |

**Identities and relationships.**
- `requestId` identifies one router request. No other record refers to it (D-19: nothing on the page follows the answer).
- The request record owns what the router was asked and how it ended. The card's live suggestion is contract F (memory only, SR-009); it is not shown on the page.
- The usage-limit subject holds no run or turn ID: with no join and no "Open run" link, nothing would read them (DESIGN.md rule 13).

**Invariants and lifecycle.**
- Written once, when the request ends; never changed.
- `outcome = answered` ⇔ `outcomeReason = null` ⇔ `choices` is non-empty.
- `outcomeReason.code` belongs to its outcome's set.
- No record while Model Routing is off (REQ-019).
- Removed by retention after 90 days.
- A write failure is logged and changes nothing else (QR-001).

**Examples.**

```json
{"requestId":"rq_1a2b3c4d","openedAt":"2026-12-16T10:00:00.000Z","endedAt":"2026-12-16T10:01:12.000Z","kind":"usage_limit","routerRunId":"run_router","routerLaunch":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5-5"},"agents":[{"agent":"writer","agentDefinitionId":"writer"}],"subject":{"kind":"usage_limit","from":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5-5"}},"outcome":"answered","outcomeReason":null,"choices":[{"agent":"writer","runtimeKind":"grok_build","llmModelIdentifier":"grok-5","llmConfig":{},"reason":"Grok is usable and reports no limit."}]}
{"requestId":"rq_5e6f7a8b","openedAt":"2026-12-16T11:00:00.000Z","endedAt":"2026-12-16T11:00:04.000Z","kind":"start","routerRunId":"run_router","routerLaunch":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-sonnet-5-5"},"agents":[{"agent":"/review_team/reviewer","agentDefinitionId":"reviewer"}],"subject":{"kind":"start","taskKey":"autobyteus-9","taskTitle":"Review the parser","target":"review_team"},"outcome":"failed","outcomeReason":{"code":"TURN_FAILED","detail":"429 Too Many Requests"},"choices":[]}
{"requestId":"rq_9c0d1e2f","openedAt":"2026-12-16T12:00:00.000Z","endedAt":"2026-12-16T12:00:20.000Z","kind":"usage_limit","routerRunId":"run_router","routerLaunch":{"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"claude-fable-5-2"},"agents":[{"agent":"writer","agentDefinitionId":"writer"}],"subject":{"kind":"usage_limit","from":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-6"}},"outcome":"cancelled","outcomeReason":{"code":"ROUTER_CHANGED","detail":null},"choices":[]}
```

### C. Status

`modelRoutingStatus` gains `lastFailedRequest: {requestId, code, detail, at} | null`. `active`, `reasonCode` and `reasonParams` keep their one meaning (whether the router can be asked now, and why not). So a router whose last request failed is still `active: true`. `lastFailedRequest` is set only when:
- Model Routing is on;
- no live-read reason applies;
- the newest record of **any** launch, ignoring `cancelled` and `NOT_ACTIVE`, is `failed`;
- that record's `routerLaunch` is the current router launch (D-16): its runtime and model, not its model settings (SR-013, AR-007 b). A request failure belongs to the model the router ran on, so a settings-only change (for example the thinking level) does not make it untrue; the next request on the new settings decides, as after any launch change. `sameRouterLaunch` (settings included) still decides the run's switch and the `ROUTER_CHANGED` cancel; the record carries no settings because no reader needs them.

After a router change, the previous router's requests are therefore never shown; the first request on the new router decides. The page shows it as one short line, "Router failed: <failure words for `code`> · <time> · See", only when no live-read reason applies (D-3'); "See" opens the request in Decisions.

### D. Router state

`model-router-agent.json` `{runId, runtimeKind, llmModelIdentifier, llmConfig}` keeps its shape. After an owner's switch, `runId` stays and the launch fields are updated. The run's metadata is written by the standard commit (`commitRunRuntimeSwitch`: launch, `pendingRuntimeSwitch`, `launchSource: settings`).

### E. Live read rule

`resolveLimitCoverage`: a model-family or model-ID limit that matches no listed model covers no model. It stays listed with its percentage (D-1').

### F. The failed turn's suggestion: memory state and event (D-23, D-24)

At most one state per run, for its latest failed turn (a run has at most one open failure, `openFailureOf`), held by `SwitchProposals` in memory (`Map` keyed by `agentRunId`; the state carries its `turnId`). It is never written to disk.

| Field | Type | Meaning | Read By |
| --- | --- | --- | --- |
| `turnId` | string | The failed turn | The card (which card) |
| `status` | `asking` \| `ready` | `asking`: the router is choosing; `ready`: final for this turn | The card |
| `askUntil` | epoch ms \| null | When the router's time ends; set while `asking` | The server: `settledProposalFor`'s wait and the no-state read (AR-001). Not on the wire as a time (SR-013, AR-007 a) |
| `ask_ms_left` (wire only) | integer ms \| null | `askUntil − now` when this state is sent (event or read), at least 0; null when `ready`. A duration, so the device's clock does not matter (SR-016, D-27) | The web card: one re-read timer, never shown (the approved card shows no time) |
| `proposal` | `{runtimeKind, llmModelIdentifier, llmConfig}` \| null | What Switch model preselects: the history pick while `asking`; the router's pick, or the history/node pick after a router failure, when `ready`; null when nothing is usable | The picker |
| `proposedBy` | `model_router` \| `agent_history` \| `node_fallback` \| null | Who chose `proposal` | The card ("Router suggests …" only for `model_router`) |
| `reason` | string \| null | The chooser's one-sentence reason | The card |
| `routerFailure` | `{code, detail}` \| null | The router request's end when it did not answer: the same codes and `detail` as `RouterRequestRecord.outcomeReason` (contract B; `failed` codes only) | The card (the page's short words) |
| `revision` | safe integer | `startedAt × 1000 + n` (SR-017). `startedAt` is this `SwitchProposals`' creation time in ms, the process start. `n` counts the state changes in this process, from 1. A no-state answer (the read's no-state rule) uses `n = 0`. A later process starts with a larger base, so revisions stay comparable across a restart. It is under 2^53, and GraphQL uses `Float` (GraphQL `Int` is 32-bit) | The web (keep the highest; on a tie, `ready` replaces `asking`) |

**Event.** `SWITCH_PROPOSAL_UPDATED` (a new `AgentRunEventType`), published on the failed run each time its state changes, with the state above as its payload (`turn_id`, `status`, `ask_ms_left`, `proposal`, `proposed_by`, `reason`, `router_failure`, `revision`; no `ask_until`). The payload type `agent-execution/domain/switch-proposal-payload.ts` is self-contained (string codes, string `proposed_by`, a plain launch object; no model-routing import); the run-events composition maps the `SwitchProposals` state into it (AR-005). Its member-stream schema is `SWITCH_PROPOSAL_UPDATED` in `@autobyteus/agent-presentation-contracts` (`agentPresentationPayloadSchemas`, strict, snake_case as above, with its tracked `dist` rebuilt), beside `TURN_FAILED` (AR-002). It is a client event: the standalone stream maps it to a `ServerMessage` of the same name; the collaboration adapter maps it to a team/org presentation event; the application projector ignores it (its `default`). The memory recorder does not store it (it stores only `TURN_FAILED`), so a reload never replays it.

**Read.** The existing GraphQL `switchProposal(root, agentRunId, turnId)` returns the run's state when it is for `turnId`, as on the wire. With no such state (SR-013, AR-001) it answers, with the history pick computed now and `revision: 0`:
- `asking` ("not made yet"), when the turn's failure is a usage limit, the run's action is `propose` (`usageLimitAction`), the failure happened after this `SwitchProposals` was created (`failure.ts` ≥ its `startedAt`, the process start) and its window is still open (`now < askUntil` from `usageLimitWindow`). The listener has not made the state yet; it will, and its events carry higher revisions. This is today's early-read rule (`switch-proposals.ts:122-129`), so an application's `settledProposalFor` waits as today;
- `ready` otherwise: Model Routing off or auto-approve; not a usage limit; a failure from before this process started (a restart, D-24 c: no router line); or the window passed with no state (`routerFailure: null`: nothing says the router was asked).

Applications read through `settledProposalFor` as today (UC-017): it loops while `asking`, up to the window or 60 s.

**Lifecycle and invariants.**
- `propose` creates the state (`asking`, the history pick, `revision` base + 1) and publishes it **before** asking the router; the chooser's result sets `ready` and publishes again. At most these two events per failed turn (a late re-classification of the same turn replaces the state with a new `asking`, higher `revision`).
- `status = ready` ⇒ `askUntil = null`, `ask_ms_left = null`. `routerFailure ≠ null` ⇒ `proposedBy ≠ model_router`.
- **Settling re-read (SR-016, D-27, AC-030).** When the card holds an `asking` state, it starts one timer for `ask_ms_left` + 3 s. If the card still holds `asking` when the timer fires, it reads `switchProposal` once. Past the window, the server answers `ready`: the router's answer if it made one, otherwise the history pick, or the no-state rule. The card keeps the higher revision, as always. A newer state cancels the timer, and the read is never repeated. This covers a listener that failed before making a state, a lost event (an inactive run, a dropped connection) and a restart while choosing. It is not polling: at most one extra read per failed turn.
- Drop points (SR-013, AR-004). The run's state is dropped when:
  - the person's Continue or Switch model on that turn is accepted: `TurnFailureClaims.markContinued` notifies its `onContinued` subscribers, and the run-events composition subscribes `SwitchProposals.dropFor(agentRunId, turnId)` (agent-execution owns the notification; it imports nothing from model-routing);
  - the chooser's `stillNeeded` is false at the end (no event);
  - a read finds the turn's failure no longer open;
  - the run's next failure replaces it (`propose` sets the run's one entry).
- A turn closed by a new message, with no Continue, keeps its state until one of the last two happens or the process ends. That is one small state per run that hit a usage limit, which bounds the map by the runs, not the failures; REQ-023 says so.
- A restart loses every state: by D-24 (c) the card then offers the history pick.
- The web keeps, per card, the state with the highest `revision`, and that is its only merge rule (SR-017). A tie happens only between two no-state answers of one process; then `ready` replaces `asking`, because a final answer wins. So:
  - an early read (base, `asking`) loses to the listener's events (base + n);
  - a late read never undoes a newer event;
  - after a restart, the new process's no-state `ready` (new base) replaces the old process's `asking` (old base + n), which is what AC-030's settling re-read needs.
- The server returns its stored state while it has one. It makes no timeout answer of its own: a re-read that still finds `asking` (a chooser finishing late) gets `asking`, and the chooser's `ready` event follows. The chooser's deadline is 5 s before `askUntil`.

**Examples.**

```json
{"turn_id":"turn_7","status":"asking","proposal":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-5.5","llmConfig":{}},"proposed_by":"agent_history","reason":"writer's most used","router_failure":null,"revision":1}
{"turn_id":"turn_7","status":"ready","proposal":{"runtimeKind":"grok_build","llmModelIdentifier":"grok-5","llmConfig":{}},"proposed_by":"model_router","reason":"Grok is usable and reports no limit.","router_failure":null,"revision":2}
{"turn_id":"turn_9","status":"ready","proposal":{"runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-5.5","llmConfig":{}},"proposed_by":"agent_history","reason":"writer's most used","router_failure":{"code":"TURN_FAILED","detail":"The model is overloaded. Try again in a moment."},"revision":2}
```

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | Usage limit; the router answers; the person takes it; switched | live facts | request `answered`; proposal (card) | Yes |
| UC-001 | Auto-approve; the router answers | live facts | request `answered`; the run's launch source `model_router` with the reason | Yes |
| UC-001 | The router's model is blocked (Fable) | live facts | request `failed NOT_ACTIVE`; proposal (history pick) with the failure text for the card | Yes |
| UC-001 | The router's turn errors (Grok 429) | — | request `failed TURN_FAILED`; status `lastFailedRequest` | Yes |
| UC-001 | The router runs on the native runtime and its provider answers HTTP 400 (diagnostic `ERROR`, error answer, then `TURN_COMPLETED`) | the router run's `TURN_FAILED` event | request `failed TURN_FAILED` with the provider message (not `NO_ANSWER`); status and card `routerFailure` carry it | Yes (SR-015, CRR-003) |
| UC-001 | The router proposes a blocked model twice, then a usable one | — | `answered` with the usable choice (refusals are the router's own conversation) | Yes |
| UC-001 | The person closes the failed turn while waiting | — | `cancelled NO_LONGER_NEEDED` | Yes (needs `cancelled`) |
| UC-001 | Model Routing turned off mid-request | — | `cancelled TURNED_OFF` | Yes |
| UC-002 | The router chose two agents | — | one request, two choices | Yes |
| UC-002 | The router failed; the delegation refused | — | request `failed` with `subject.taskTitle` and `target` | Yes (needs the title on the request) |
| UC-002 | No time left before the start deadline | — | request `failed TIME_LIMIT` | Yes |
| UC-004 | List page, filters by kind and outcome; one row per request; opened row: choices with reasons, or the detail; "Router conversation" | request log only | — | Yes (Product round 7 reads only B and C) |
| UC-006 | Status after `TURN_FAILED`, then an answered request, then a launch change | request log newest | — | Yes (needs `routerLaunch`) |
| UC-007 | The launch changes Fable → Sonnet 5.5 (no request follows; or Model Routing is off) | state; metadata | at the save: state (same `runId`); metadata (standard commit, pending switch); open requests `cancelled ROUTER_CHANGED`; the old process stopped | Yes (SR-013, AR-003) |
| UC-009, UC-014 | Upgrade with `run-events/`, `decisions_*`, `switches_*` and `proposals_*` present | — | migration record; `router-requests_*` untouched | Yes |
| UC-015 | Old run whose launch source has `taskKind`; new router-chosen run | launch source | new source without `taskKind` | Yes (I-19) |
| UC-016 | Usage limit; the router answers after a delay; nothing is opened | live facts | state asking → event; state ready (router) → event | Yes (F) |
| UC-016 | The router fails | — | state ready (history pick, `routerFailure {code, detail}`) → event | Yes (needs the code: the outcome to callers keeps it) |
| UC-016 | Reload while asking; the read's answer arrives after the ready event | memory state | — | Yes (`revision`; P-3) |
| UC-016 | The card reads before the listener has made a state | — | read: `asking` + history pick, `revision` base; then the listener's events (base + n) win | Yes (P-3, P-4) |
| UC-016 | The server restarts while the card shows `asking`; the settling re-read | — | read: `ready` + history pick, `revision` = the new base, which is higher than the old `asking` → the card settles | Yes (SR-017, AC-030) |
| UC-016 | Restart while asking | — | — | Yes: no state → history pick (D-24 c) |
| UC-016 | The person continues the turn while the router is choosing | — | the chooser's `stillNeeded` is false: state dropped, no event | Yes |
| UC-016 | The person continues or switches after `ready`; or sends a new message, then the run fails again | — | `onContinued` drops the state; the next failure replaces it | Yes (P-4, AR-004) |
| UC-016 | A Team or Org member's card | member stream | the member message validated by the contracts schema | Yes (AR-002) |
| UC-017 | An application reads while asking | memory state | — | Yes (`settledProposalFor` unchanged) |
| UC-017 | An application reads before the listener has made the state | failure record | — | Yes: `asking` (rev 0), so it waits and gets the router's pick (P-4, AR-001) |
| UC-010 | Model Routing off | — | nothing | Yes |

- Checks run: P-1 (`evidence/prototype/run-20261216.log`, SR-007 contract) and P-2 (`evidence/prototype/run-20261216-sr008.log`, this contract: exact key set, tolerant read, the page and the status rule from the one record) and P-3 (`evidence/prototype/run-20261216-sr009.log`, contract F: event order, the late read, the early read, a router failure, continue and restart) and P-4 (`evidence/prototype/run-20261216-sr013.log`, `switch-proposal-state-sr013.test.ts`: the no-state read rule, the drop points, one state per run, no `ask_until` on the wire; 5 passed). Synthetic data only; real `SealedJsonlLog` for P-1/P-2; read-only for every real dependency. All passed.
- Contract changes the validation caused:
  1. `failure` became `outcomeReason`, with codes per outcome. `cancelled` needs its own reasons, and a "failure" field on a cancelled request would carry a second meaning.
  2. Two codes were added after walking every end point in `model-router.ts`: `NO_ANSWER` and `REQUEST_ERROR`.
  3. `subject` for a start carries `taskTitle` and `target`. A refused delegation writes no decision, so without them its row would be nameless.
  4. `subject.turnId` is nullable. (SR-008: `agentRunId` and `turnId` leave the subject; no reader.)
  5. The old folder is removed by a migration, not deleted at every startup (D-17).
  6. ~~The three readers must be extended to keep `requestId`~~ (P-1 showed they drop it). Withdrawn by SR-008: no join is left (D-19).
  8. Product round 2 (2026-12-16): `routerRunId` added (the link must open the run that carried the request, which can differ after a fallback new run). The status keeps `active`/`reasonCode` for "can it be asked" and adds `lastFailedRequest`; it counts only the newest record when that record is on the current launch. Not added: `routerTurnId` (the web cannot open a run at a turn; that would be a new feature) and `cancelReason` (`outcomeReason.code` already says `TURNED_OFF` / `ROUTER_CHANGED` / `NO_LONGER_NEEDED`).
  9. Product round 3 (2026-12-16): `message` became `detail` (only what this occurrence knows; the page words the code in its language, so nothing is repeated or left in English); `subject.from` added for usage limits. The A → B → A case (an old failure of A shows again after switching back, until A's next request) is kept as the rule: it is still the last request that router got, and the next request decides.
  7. After the founder removed the Overview tab (D-18), `refusedAnswers` had no reader left and was dropped (DESIGN.md rule 13: no field that nothing reads).
  12. Product round 8 (2026-12-16): the start subject's `taskId` (no reader) is replaced by `taskKey` (the closed row shows it). A team's "(n)" comes from `agents.length`; `targetIsTeam` was not added.
  11. SR-009 (the founder, D-23; D-24): the proposal file is replaced by contract F. `routerFailure` becomes `{code, detail}` (it was text), so the outcome the router returns to its callers keeps the code: `failed{code, detail, reason}` (`reason` stays the existing text for logs). `revision` was added after walking the late-read race (P-3). `askUntil` stays (the card shows how long the router may take).
  13. SR-013 (ARCH-REV-001): the map is keyed by run (one state per run); the no-state read answers `asking` for a failure of this process within its window (today's early-read rule kept); `ask_until` leaves the wire (no web reader; the server keeps `askUntil`); the member message gets its contracts schema; the status's launch is runtime and model.
  10. SR-008 (the founder, D-19…D-21): the `requestId` joins on the proposal, switch and decision records are dropped; `choices[].taskKind` is dropped; the decision log and switch records are removed. `routerLaunch` stays (status), `openedAt` stays (it is the request's own time; the page shows `endedAt`). Product round 7 was checked against this: it reads only contract B and C.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- **Stored subjects.**
  1. `run-events/events_*.jsonl`: usage-limit events. Small, a few KB to MB.
  2. `model-routing/decisions_*.jsonl` (decision log) and `model-routing/switches_*.jsonl` (switch records).
  3. `model-routing/proposals_*.jsonl`: the card's proposals (replaced by memory state, contract F).
  4. New: `model-routing/router-requests_*.jsonl`.
  5. Run metadata launch sources (`launchSource`, `defaultLaunchSource`) of origin `model_router`: the `taskKind` key.
- **Change.**
  - (1), (2) and (3) are no longer read or written.
  - (4) is new.
  - (5) loses `taskKind`: the writer stops writing it; the reader stops requiring it.
- **Semantics under direct use.** (5): an old source with `taskKind` reads as a source without it; nothing shows the value (migration guideline § 3, removing an obsolete field).
- **Decision.**
  - (1), (2) and (3) `Discard or Rebuild`. (1): the authoritative source is the live read; the founder approved the deletion (D-5'). (2): nothing reads them; the founder approved the deletion (D-20). (3): replaced by memory state; the founder approved it (D-23). One registered migration, `20261216_remove_old_model_routing_logs`, deletes `run-events/events_*.jsonl` and then that folder if it is empty, and `model-routing/decisions_*.jsonl`, `model-routing/switches_*.jsonl` and `model-routing/proposals_*.jsonl` (only those names; the folder stays, it holds (4)). It records each item. A failure is retried at the next start and never blocks the app.
  - (4) New.
  - (5) `Directly Usable — No Migration` (I-19).
- **Rationale.**
  - Migration checklist answers: the need is a deletion of obsolete, unread files, not a reshaping; the app stays available; one source shape each (I-01, I-17, I-20).
  - The disposition is: removed, or failed-and-retried.
  - No other consumer exists (I-17, I-20).
- **Supports:** AC-008, AC-024, AC-025, AC-028.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-011 | - | A turn ends on a usage limit | A switch or card proposal; records | `FallbackChooser` (proposal), listener / `SwitchProposals` (what follows) | The failed-model exclusion; live-only usable set |
| DS-002 | Primary | UC-002, UC-003, UC-008 | - | A delegation is resolved | Launch per agent (with its launch source) | `CollaboratorLaunchResolver` | Used-up skips and the inherited launch on live `blocked` |
| DS-003 | Bounded Local | UC-001, UC-002 | DS-001 at `ModelRouter`; DS-002 at `ModelRouter` (route) | Request opened | Outcome returned; record appended | `ModelRouter` | The one place a request ends |
| DS-004 | Primary | UC-004 | - | The page queries | One row per request | `RouterRequestLog` | Telemetry |
| DS-005 | Primary | UC-006 | - | Status query | Status | `ModelRouter.status` | Honest status |
| DS-006 | Primary | UC-007 | - | `setRouterLaunch` | Same run on the new launch | `ModelRouterAgent` | No old process; hand-over |
| DS-008 | Primary | UC-016 | - | A usage limit with action `propose` | The card shows each state | `SwitchProposals` | The founder's event-driven card |
| DS-009 | Primary | UC-016, UC-017 | - | A card or an application reads | The current state | `SwitchProposals` | Late screens, restarts, applications |
| DS-007 | Primary | UC-009, UC-014 | - | Server start | `run-events/`, `decisions_*`, `switches_*`, `proposals_*` removed | App-data migration runner | Clean removal |

**Area:**
- `fallback-chooser.ts`, `usage-limit-listener.ts`, `switch-proposals.ts`, `person-switch-recorder.ts` (removed), `switch-proposals-binding.ts`, `conversation-switch-options.ts`, `failed-turn-continuation.ts`, `application-run-binding-continuation-service.ts`, `usage-limit-detector.ts`, `run-event-hub.ts`;
- `model-router.ts`, `model-routing-sessions.ts`, `runtime-request.ts`, `model-routing-types.ts`, `model-routing-settings.ts`, `model-router-agent.ts`;
- the stores (`proposal-log.ts` unchanged; `switch-record-log.ts`, `routing-decision-log.ts` removed; new `router-request-log.ts`), `routing-statistics.ts` (removed), `routing-decision-recorder-binding.ts` (removed);
- `routing-decision-draft.ts`, `collaborator-admission.ts`, `catalog-delegation.ts`, `task-delegation.ts`, `task-delegation-command.ts`, `remote-delegation-receiver.ts`, `peer-started-run-decisions.ts`;
- `router-choice.ts`, `launch-configuration-source.ts`, `launch-configuration-source-schema.ts`, `run-tree-records.ts`, `runtime-selection-rule.ts`, `launch-configuration-notes.ts`, `discovery-tool-converters.ts`;
- `launch-usability-check.ts`, `launch-fallback-ports.ts`, `collaborator-launch-resolver.ts`, `collaborator-definition-catalog.ts`;
- `available-agent-runtimes-service.ts`, `available-agent-runtimes-report.ts`, `usage-limit-model-matching.ts`;
- the tool contracts;
- `agent-run-service.ts`;
- the compositions (`run-events`, `model-routing`, `agent-runtime-status`, `conversation-switch-sources`, `build-studio-server`);
- GraphQL `model-routing.ts`;
- the migration registry;
- the web `components/settings/model-routing/*`, `graphql/queries/modelRoutingQueries.ts`, `types/modelRouting.ts`, `components/run-settings/*` (`RunSubjectCard.vue`, `RunMemberRow.vue`, `useRunMemberFacts.ts`), `utils/runSettings/{runMemberTree,delegatedLaunchRows}.ts`, localization.

## Primary Execution Spine(s)

- **DS-001:**
  `Backend error → UsageLimitDetector → RunEventHub → UsageLimitListener | SwitchProposals → FallbackChooser.choose (live facts → usableRuntimesNow → withoutLaunch(failed)) → ModelRouter.requestRuntimeChoices [DS-003] → historyPick → nodeFallbackPick → (listener) LiveAgentRoots.switchAgentRuntime | (proposals) SwitchProposals state ready → publish [DS-008]`
- **DS-002:**
  `CollaboratorLaunchResolver.resolve → ModelRouter.openDelegation (facts) → LaunchUsabilityCheck.check (facts: blocked → usedUp; inherited checked too) → DelegationRouting.route [DS-003] → fallbackLaunches (after a usedUp skip) → inherited → launch with its launch source`
- **DS-004:**
  `GraphQL modelRoutingRequests → ModelRouting.requests → RouterRequestLog.page({before, limit, kind, outcome}) → {requests, nextBefore}`
- **DS-005:**
  `GraphQL modelRoutingStatus → ModelRouter.status → mode → live facts → inactiveReason → RouterRequestLog.latestCounting() → lastFailedRequest when on the current launch`
- **DS-006:**
  `GraphQL setModelRouterLaunch → ModelRoutingSettings.setRouterLaunch (validate, write) → [launch changed (sameRouterLaunch)] ModelRouter.cancelRequests(ROUTER_CHANGED) → ModelRouterAgent.switchStoredRun(launch) (single-flight with ensureRun): read state → AgentRunService.terminateAgentRunAsOwner(runId) → AgentRunService.switchRuntimeInPlaceAsOwner({agentRunId, from: stored launch, launch, cause: null}) → writeState(same runId, new launch) | refused / already_switched → createAgentRun(new launch) → writeState(new runId) → (later) ModelRouterAgent.ensureRun(launch): stored = launch → resolveCommandReadyAgentRun(runId) (activateSwitched: hand-over) → watch`
- **DS-008:**
  `UsageLimitListener (action propose) → SwitchProposals.propose: history pick → state asking (rev 1) → publish → AgentRun.publishEvent(SWITCH_PROPOSAL_UPDATED) → stream mapper | collaboration adapter → web parser → switchProposalHandler (keep the highest revision on the turn_failure segment) → TurnFailureSegment / picker; → FallbackChooser.choose [DS-001, DS-003] → state ready (rev 2) → publish → … → the card`
- **DS-009:**
  `TurnFailureSegment (usage-limit card, open, no state) → GraphQL switchProposal → SwitchProposals.proposalFor (the run's state for this turn, or the no-state rule: asking or ready + history pick, rev 0) → the segment (if higher)`; applications: `switchOptions → ConversationSwitchOptions → settledProposalFor (memory) → choice`
- **DS-007:**
  `Server start → AppDataMigrationRunner → RemoveOldModelRoutingLogsMigration → rm run-events/events_*.jsonl, rmdir run-events; rm model-routing/decisions_*.jsonl, model-routing/switches_*.jsonl, model-routing/proposals_*.jsonl → migration record`

## Return Or Event Spine(s) (If Applicable)

DS-003 return, at `ModelRouter`:
`sessions settle (chosen | failed{code, reason}) → ModelRouter.finish → RouterRequestLog.append → outcome → caller`

## Bounded Local / Internal Spines (If Applicable)

- **DS-003** (attached to DS-001 and DS-002 at `ModelRouter`):
  `open (requestId, openedAt) → [refuse: NOT_ACTIVE | TIME_LIMIT | TURNED_OFF/ROUTER_CHANGED] | ask → session (submit: accepted | refused++) → settle {code} → record → return`.
  It matters because there is exactly one end per request, whichever path ends it.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | A usage limit triggers the chooser. It reads the live facts once and drops the failed launch. It asks the router and, failing that, picks from history or the node. The listener switches or the card proposes | Chooser, router, listener, proposals | `FallbackChooser` | — |
| DS-002 | A delegation checks its layers with the live facts. A layer whose model is blocked is a used-up skip, so after the router come history and the node fallback before the inherited launch, which is checked the same way | Resolver, check, router | `CollaboratorLaunchResolver` | Launch notes |
| DS-003 | Every request ends once, with a code. The router records it, then returns the outcome with its ID | `ModelRouter`, sessions | `ModelRouter` | Log write never blocks |
| DS-004 | The page reads one page of requests | Log | `RouterRequestLog` | — |
| DS-005 | Live-read reasons first, then the last counting request | `ModelRouter.status` | `ModelRouter` | — |
| DS-006 | A launch change cancels the open requests and, at once, the owner stops the run, switches it in place and keeps its ID, whether or not a request follows and whether Model Routing is on. The next request (or Talk to the router) restores it with a hand-over | Settings, agent, run service, lifecycle | `ModelRouterAgent` | Fallback to a new run; a failed step is retried by the next `ensureRun` |
| DS-008 | The listener's call makes the state, publishes it, asks the chooser, and publishes the result. The web keeps the newest state on the card, which shows it without being opened | `SwitchProposals`, stream, web handler | `SwitchProposals` | Publishing never blocks or fails the proposal |
| DS-009 | A screen with no state reads once; an application waits up to 60 s, as today | `SwitchProposals` | `SwitchProposals` | — |
| DS-007 | A one-time migration removes the four old logs | Runner, migration | Migration | — |

## Spine Actors / Main-Line Nodes

- `FallbackChooser`
- `ModelRouter`
- `ModelRoutingSessions`
- `CollaboratorLaunchResolver`
- `LaunchUsabilityCheck`
- `UsageLimitListener`
- `SwitchProposals`
- `ModelRouterAgent`
- `RouterRequestLog`
- `RemoveOldModelRoutingLogsMigration`

## Ownership Map

```text
ModelRouter (model-routing/services/model-router.ts; existing, modified)
- Decides: whether a request can be asked; Now: outcome text only. After: each request's end code (with the sessions' code), its record, and the status's last-request line.
- Reads (SR-015): while a request's message is posted, the router run's `TURN_FAILED` events (`run.subscribeToEvents`, `readTurnFailedPayload`), unsubscribed when the request ends. A `TURN_FAILED` for the carrying turn (the turn the input lifecycle associated) settles the session `TURN_FAILED` with its message. The input lifecycle's facts settle the rest: `completed` → `NO_ANSWER`, `interrupted`/`cancelled` → `STOPPED`, `failed` → `TURN_FAILED`. The session settles once, so a later fact for the same turn changes nothing. `run.publish` delivers each canonical event to subscribers before the input lifecycle observes the batch (`dispatch-processed-agent-run-events.ts:45-46`), and `TURN_FAILED` comes before that turn's `TURN_COMPLETED`, so the failure is seen first. It never derives a failure from raw `ERROR` or answer events: `AgentTurnFailures` owns that.
- Holds or writes: After: RouterRequestLog.append (one per request).
- Creates: After: requestId (moved from ModelRoutingSessions; a refused request needs one too).
- Starts: sessions via ModelRoutingSessions.openSession(requestId, …).
- Publishes to: callers (the outcome, as today).
- Used by: DS-001, DS-002 (DS-003), DS-005.
- Does not own: answer checking (sessions); what is done with the answer (callers); the router's run (ModelRouterAgent).

TurnFailureClaims (agent-execution/turn-failures/turn-failure-claims.ts; existing, modified)
- After: `onContinued(listener): unsubscribe`; `markContinued` notifies the listeners after it records the turn (SR-013, AR-004). It knows nothing of who listens.

ModelRoutingSettings (model-routing/model-routing-settings.ts; existing, modified)
- After: on a changed launch, `cancelRequests(ROUTER_CHANGED)` then awaits `routerLaunchChanged(launch)` (= `ModelRouterAgent.switchStoredRun`, wired in `composeModelRouting`). The mutation waits for the Stop and the switch, so its answer means the old process is gone. A failure of that step is logged and does not fail the mutation: the setting is saved, and the next `ensureRun` finds the stored launch different and runs the same switch (or the fallback).

ModelRoutingSessions (model-routing/services/model-routing-sessions.ts; existing, modified)
- Decides: whether an answer is valid. After: each settle carries a code.
- Holds: open sessions. Creates: Now: requestId. After: receives it.
- Used by: DS-003. Does not own: recording.

FallbackChooser (model-routing/services/fallback-chooser.ts; existing, modified)
- Decides: the usage-limit proposal. Now: usable = live minus exhaustion; router-exhausted check. After: usable = live; withoutLaunch(failed) for router, history and node; no_fallback carries the live-read blocked models.
- Used by: DS-001, UC-012 (fallbackLaunch, unchanged apart from the exhaustion argument). Does not own: switching, records.

UsageLimitListener (run-events/listeners/usage-limit-listener.ts; existing, modified)
- After: passes the failed launch (`from`) into the request; writes no switch record (D-20); the notice from choice.blockedNow. Loses the exhaustion and switch-record dependencies.

SwitchProposals (model-routing/services/switch-proposals.ts; existing, modified)
- Decides: the failed turn's suggestion state (contract F). Now: appends to ProposalLog; the picker polls it. After: holds the state in memory, publishes each change through `publish(agentRunId, state)` (its own state type), answers reads from memory with the no-state rule (AR-001), drops the run's state at the drop points (`dropFor`, AR-004).
- Holds: Map<agentRunId, state>; a revision counter; `startedAt` (its creation, the process start). Publishes to: the failed run (injected `publish`). Used by: DS-008, DS-009. Does not own: choosing (FallbackChooser), stream mapping (the mappers), how the card looks (web).

PersonSwitchRecorder (model-routing/services/person-switch-recorder.ts; existing, removed, D-20)
- Its only output was the switch record. Its callers (`FailedTurnContinuation`, the application continuation service, `ConversationSwitchOptions`) lose the dependency; `switch-proposals-binding.ts` keeps only the proposals.

LaunchUsabilityCheck (launch-preferences/launch-usability-check.ts; existing, modified)
- Decides: usability. Now: facts + exhaustion; inherited only against exhaustion. After: facts only; a candidate whose model the facts report blocked is `reason: "blocked"` (the used-up skip); `usedUp: true` only on the inherited verdict; the inherited launch is checked against facts while they are given.

CollaboratorLaunchResolver (agent-collaboration/collaborators/collaborator-launch-resolver.ts; existing, modified)
- After: R-2/R-17 layers after a usedUp skip. Loses the exhaustion dependency and the decision draft (`routingDecisionDraftOf`).

ModelRouterAgent (model-routing/services/model-router-agent.ts; existing, modified)
- Decides: which run is the router's. Now: a new run on a launch change, made at the next request. After: `switchStoredRun(launch)`, called by the settings at the change (SR-013, AR-003), and by `ensureRun` when the stored launch still differs (the retry): the owner's Stop, then the owner's in-place switch with `from` = the stored launch (`model-router-agent.json`, which this owner writes at every switch), then `writeState` with the same `runId`. It does not restore; `ensureRun` restores later.
- Fallback: when the switch answers `refused` or `already_switched` (the metadata differs from the stored launch, or a switch is already pending, `standalone-in-place-runtime-switch.ts:92-93`; or any other refusal), the old run is already stopped, a new run is created on the new launch and its `runId` written (the old one stays in history).
- Serialization: `switchStoredRun` and `ensureRun` share the single-flight, so a request never restores a run mid-switch; a request that waits for it is already cancelled (`ROUTER_CHANGED`).
- No stored run (never used): nothing to switch; the next `ensureRun` creates one.
- Does not own: the switch rules (lifecycle) or hand-over (activation).

AgentRunService (agent-execution/services/agent-run-service.ts; existing, modified)
- After: `switchRuntimeInPlaceAsOwner(input)` — the owner's entry to the lifecycle's in-place switch, beside `terminateAgentRunAsOwner`.

RouterRequestLog (model-routing/stores/router-request-log.ts; planned)
- Holds: the router-request file; parse/write; retention; `page({before, limit, kind, outcome})` → `{requests, nextBefore}` (newest first; `nextBefore` is null when no older record matches), `latestCounting()`. It serves the Decisions page directly (no joins). No totals (SR-011): counting every match would read all retained files on each page, and the page only needs "Show more"; an empty unfiltered page is "no requests yet", an empty filtered page is "nothing matches".

RoutingStatistics (model-routing/services/routing-statistics.ts; existing, removed with the Overview tab, D-18).

ProposalLog (store; existing, removed, D-23).
SwitchRecordLog, RoutingDecisionLog, routing-decision-recorder-binding, RoutingDecisionDraft/decisionRecordsOf, peer-started-run decisions (existing, removed, D-20).
Launch sources (agent-collaboration/domain, run-history store; existing, modified): no `taskKind`; no automatic-switch marker (D-21).

AvailableAgentRuntimesService (existing, modified): `withExhaustion` and its dependency removed.
resolveLimitCoverage (existing, modified): unmatched → no model.
RunEventHub (existing, modified): no log. RuntimeExhaustionView, RunEventLog: removed.
RemoveOldModelRoutingLogsMigration (app-data-migrations/migrations/remove-old-model-routing-logs/; planned).
```

`AgentRunService.switchRuntimeInPlaceAsOwner` is a thin boundary. It is the public run service's owner entry, as `terminateAgentRunAsOwner` is; the lifecycle stays the governing owner.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade | Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| GraphQL `ModelRoutingResolver` | `ModelRouter`, `RouterRequestLog` (through `ModelRouting`) | Transport | Rules |
| `AgentRunService.switchRuntimeInPlaceAsOwner` | `StandaloneAgentRunLifecycleService.switchRuntimeInPlace` | The one public run boundary that Model Routing already uses | Eligibility rules |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Recording a request | DS-003 | `ModelRouter` | Append; log a write failure | Telemetry | Must not delay or fail routing (QR-001) |
| Message cut to 300 characters | DS-003 | `RouterRequestLog` | Bound size | Volume | — |
| Retention | DS-004 | `RouterRequestLog` | 90 days at startup | Operability | — |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Found | Decision | Why New |
| --- | --- | --- | --- | --- | --- |
| Append-only log with rotation and retention | jsonl, SealedJsonlLog | `utils/`, model-routing stores | `utils/sealed-jsonl-log.ts` | Reuse | — |
| Request ID | `rq_`, randomBytes | `model-routing-sessions.ts:84` | Sessions' generator | Extend (moved to `ModelRouter`, same format) | — |
| Owner's switch | switchRuntimeInPlace, AsOwner | agent-execution, application-platform | Lifecycle `switchRuntimeInPlace`; `terminateAgentRunAsOwner` | Reuse | — |
| Exclude a launch | withoutLaunch | `fallback-chooser.ts:39` | Yes | Reuse | — |
| Removing old app data | remove-*, migration | `app-data-migrations/` | Removal migrations | Reuse the pattern | — |
| A page of requests | page, TaskGroups | `routing-decision-log.ts:126` | Task-group paging (decisions only; removed) | `RouterRequestLog.page` | One store, one record kind |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Consistent? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Router request record | `RouterRequestRecord`, file `router-requests_*` | Yes | Yes ("Runtime request rq_…" stays the router's text) | Low | — |
| End reason | `outcomeReason {code, detail}` | Yes | Yes | Low | Not "failure" (cancelled too) |
| Used-up skip | `usedUp` | Yes | Yes (D-11 words: blocked = used up) | Low | Replaces `exhausted` |
| Owner switch | `switchRuntimeInPlaceAsOwner` | Yes | Matches `terminateAgentRunAsOwner` | Low | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "Is model M usable now" | Live read (`available-agent-runtimes-service.ts`) and `RuntimeExhaustionView` | One owner | Live read (D-5') | View removed |
| 1 | Router failure | Request record (`outcomeReason`), card state (`routerFailure`), delegation launch notes (text) | Separate owners, one code set | The request record is the history; the card state is this turn's live view (memory only); the launch note is what the delegating agent reads. Card and record share `RouterRequestEndCode`, so the words match | — |
| 1 | Request ID | `ModelRoutingSessions` (today) and `ModelRouter` | One owner | `ModelRouter` (it ends refused requests too) | Moved |
| 1 | Task title | Request record (`subject.taskTitle`) | One owner | The decision log is removed | — |
| 2 | "Used up" in the delegation | `LaunchVerdict.reason: blocked` and `usedUp` | One owner | SR-013: candidates carry only `reason: "blocked"`; `usedUp` exists only on `InheritedLaunchVerdict` (no reason field). The check owns both | — |
| 3 | — | No new item | — | — | Settled |

## Ownership Boundaries

- `ModelRouter` is the only entry for asking the router and the only writer of request records.
- The stores are written only by their owners:
  - request log: `ModelRouter`.
- The suggestion state is changed and published only by `SwitchProposals`.
- GraphQL reads the request log only through `ModelRouting`.
- The router's run changes runtime only through `ModelRouterAgent` → `AgentRunService` owner methods.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `ModelRouter` | Sessions, queue, request log | `FallbackChooser`, resolver (via `DelegationRouting`) | Callers writing request records | — |
| `AgentRunService` owner methods | Lifecycle | `ModelRouterAgent` | Reaching the lifecycle or `commitRunRuntimeSwitch` directly | — |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `model-routing/services/model-router.ts` | `model-routing/stores/router-request-log.ts` (type `Pick<…,"append"\|"latestCounting">`) | DS-003, DS-005 | Allowed |
| `model-routing/services/model-router.ts` | `agent-execution/domain/agent-run-event.ts` (`AgentRunEventType.TURN_FAILED`), `agent-execution/domain/turn-failure-payload.ts` (`readTurnFailedPayload`) | DS-003 (SR-015) | Allowed (model-routing → agent-execution, the existing direction); `agent-execution/events/processors/**` (re-deriving a failure): Forbidden |
| `api/graphql/types/model-routing.ts` | `model-routing-binding.ts` (`ModelRouting` with `requests`) | DS-004 | Allowed; stores directly: Forbidden |
| `model-routing/services/model-router-agent.ts` | `AgentRunService` (`terminateAgentRunAsOwner`, `switchRuntimeInPlaceAsOwner`, existing three) | DS-006 | Allowed; the lifecycle or history catalog directly: Forbidden |
| `run-events/listeners/usage-limit-listener.ts` | `model-routing` chooser (structural) | DS-001 | Allowed (unchanged) |
| any | `run-events/listeners/runtime-exhaustion-view.ts`, `launch-fallback-ports.ts` exhaustion | — | Removed |
| `launch-preferences/launch-usability-check.ts` | `model-routing` | — | Forbidden (unchanged) |
| `model-routing/domain/router-request.ts` (types, codes) | — | Imported by the router, sessions, stores, GraphQL types | Allowed |
| `model-routing/model-routing-settings.ts` | `routerLaunchChanged(launch)` (injected; `ModelRouterAgent.switchStoredRun` from `composeModelRouting`) | DS-006 | Allowed; importing `ModelRouterAgent` directly: not needed |
| `model-routing/services/switch-proposals.ts` | its own state type; an injected `publish(agentRunId, state)` | DS-008 | Allowed; importing `agent-execution/domain/switch-proposal-payload.ts` or `AgentRunManager`: Forbidden (the composition maps) |
| `compositions/run-events-composition.ts` | `SwitchProposals` (state type), `agent-execution/domain/switch-proposal-payload.ts`, `AgentRunEventType`, `AgentRunManager.getActiveRun(id)?.publishEvent`, `TurnFailureClaims.onContinued` | DS-008, AR-004 | Allowed (compositions wire both sides) |
| `agent-execution/domain/switch-proposal-payload.ts`, `agent-run-event.ts` | — (string codes; no model-routing import) | DS-008 | **`agent-execution/**` → `model-routing/**`: Forbidden** (AR-005) |
| `agent-execution/turn-failures/turn-failure-claims.ts` | — (a listener set of its own) | AR-004 | Same: no model-routing import |
| `services/agent-streaming/agent-run-event-message-mapper.ts`, `models.ts` | `agent-execution/domain` (existing edge) | DS-008 | Allowed |
| `agent-collaboration/execution/events/*`, `agent-team-execution/domain/team-agent-event.ts` | `agent-execution/domain` and `@autobyteus/agent-presentation-contracts` (existing edges) | DS-008 | Allowed |
| `@autobyteus/agent-presentation-contracts` | `zod` only | DS-008 | No server or web import (unchanged) |
| `autobyteus-web/services/agentStreaming/handlers/switchProposalHandler.ts` | the web protocol types, the segment types | DS-008 | Allowed; no server import |

| Contract | Owner: Path | Importers | Spine |
| --- | --- | --- | --- |
| `RouterRequestRecord`, `RouterRequestEndCode`, `outcomeOf(code)` | `model-routing/domain/router-request.ts` | router, sessions, settings, store, GraphQL | DS-003, DS-004 |
| `usage_limit_reached` (in-process) | `run-events/run-event-types.ts` | detector, hub, listener | DS-001 |
| `SwitchProposalPayload` (the wire shape) | `agent-execution/domain/switch-proposal-payload.ts` | run-events composition, stream mapper, collaboration adapter | DS-008 |
| `SWITCH_PROPOSAL_UPDATED` member schema | `@autobyteus/agent-presentation-contracts` `agent-presentation-message-dtos.ts` | projector, peer frames | DS-008 |

**Collaborators** are passed by constructor from the compositions:
- `RouterRequestLog` is created in `composeModelRouting`, given to `ModelRouter`, and exposed to GraphQL through `ModelRouting.requests`.
- The switch-record and proposal logs are no longer created. The run-events composition gives `SwitchProposals` a `publish` that maps its state to `SwitchProposalPayload` and reaches the failed run's `publishEvent` (as `publishRunNotice` does), and subscribes `SwitchProposals.dropFor` to `TurnFailureClaims.onContinued`.
- `composeModelRouting` gives `ModelRoutingSettings` `routerLaunchChanged = (launch) => agent.switchStoredRun(launch)`.
- `PROCESS_RUNTIME_EXHAUSTION` with `configureRuntimeExhaustion`, and `configureRoutingDecisionRecorder` with `findRoutingDecisionRecorder`, are removed. No new process-wide binding is added.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ModelRouter.requestRuntimeChoices(request)` | Usage-limit request | Ask and record | `RuntimeRequest` + `subject` | Returns the outcome, as today |
| `DelegationRouting.route(request)` | Start request | Same | `RoutingRequest` (+ the Task title and target for `subject`) | Returns `ModelRoutingOutcome`, as today |
| `ModelRouter.cancelRequests(code, reason)` | Open requests | Cancel or stop | code ∈ `TURNED_OFF`, `ROUTER_CHANGED`, `STOPPED` | — |
| GraphQL `modelRoutingRequests(limit, before, kind, outcome)` | Request page | `{requests, nextBefore}`: request records, newest first; `nextBefore` null at the end | `before` = the previous page's `nextBefore`, an opaque cursor of the last row's `endedAt` and `requestId` (ties on `endedAt` are not skipped) | New; JSON like its neighbours; no totals (SR-011) |
| GraphQL `modelRoutingStatistics(period)` | Statistics | Removed (D-18) | — | — |
| GraphQL `modelRoutingStatus` | Status | + `lastFailedRequest` | — | Extended |
| GraphQL `switchProposal(root, agentRunId, turnId)` | One failed turn's state | Read once by a late screen | `agentRunId` + `turnId` | + `revision`; `routerFailure {code, detail}` |
| Run event `SWITCH_PROPOSAL_UPDATED` | One failed turn's state | Push each change | `turn_id` in the run's stream | New; not stored |
| GraphQL `modelRoutingDecisions` | Task groups | Removed with the decision log (D-20) | — | — |
| `AgentRunService.switchRuntimeInPlaceAsOwner(input)` | One owned run | Owner's switch | `agentRunId` | Adds the public-boundary entry for owners; no rule of its own |
| `RouterRequestLog.latestCounting()` | Request log | Status read | — | Reads newest files first |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Selector Risk | Action |
| --- | --- | --- | --- | --- |
| `modelRoutingRequests` | Yes | Yes | Low | — |
| `switchRuntimeInPlaceAsOwner` | Yes | Yes | Low | — |
| `cancelRequests(code, reason)` | Yes | Yes | Low | Codes typed |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spines | Owners | Decision |
| --- | --- | --- | --- | --- |
| `model-routing` | Asking, recording, history, router run | DS-001…DS-006 | `ModelRouter`, stores | Extend |
| `run-events` | In-process usage-limit trigger | DS-001 | Detector, hub, listener | Reduce |
| `launch-preferences` | Usability | DS-002 | Check | Modify |
| `app-data-migrations` | Removal | DS-007 | Migration | Extend |

## Draft File Responsibility Mapping

See the final mapping. The draft and final mappings agree: no structure was extracted beyond `domain/router-request.ts`.

## Reusable Owned Structures Check

| Repeated Structure | Shared File | Owner | Why | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Request record type, end codes, `outcomeOf` | `model-routing/domain/router-request.ts` | model-routing | Router, sessions, settings, stores, GraphQL | Yes | Yes | A bag of routing types |

## Shared Structure Tightness Check

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `RouterRequestRecord` | Yes (`outcomeReason` covers failed and cancelled; codes are partitioned) | Yes | Low | — |

## Final File Responsibility Mapping

| File | Area | Owner | Concern |
| --- | --- | --- | --- |
| `model-routing/domain/router-request.ts` | model-routing | Contract | Record type, codes, `outcomeOf`, `MESSAGE_MAX = 300` |
| `model-routing/stores/router-request-log.ts` | model-routing | `RouterRequestLog` | Store |

## Applied Patterns (If Any)

- The append-only sealed log, as for the neighbouring logs.
- An owner's method on the public run service, as with the owner's Stop.

## Target Subsystem / Folder / File Mapping

Paths are under `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`, `docs/` or `tests/`.

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `model-routing/domain/router-request.ts` | File | Add | Contract | Above | Logic beyond `outcomeOf` | — |
| `model-routing/stores/router-request-log.ts` | File | Add | Store | Append, tolerant parse, retention 90 d, page, `latestCounting` | Joins | — |
| `model-routing/services/model-router.ts` | File | Modify | `ModelRouter` | requestId; end codes (the carrying turn's `TURN_FAILED` event settles `TURN_FAILED`, SR-015); record at the end; refused requests recorded while on; status `lastFailedRequest`; `usableRuntimesNow(facts)`; `cancelRequests(code, reason)` | Exhaustion | — |
| `model-routing/services/model-routing-sessions.ts` | File | Modify | Sessions | `openSession(requestId, …)`; coded settles; refused count; exhausted refusal text removed | ID creation | — |
| `model-routing/domain/runtime-request.ts` | File | Modify | Contract | `RuntimeRequest.subject`; the outcome to callers is `chosen{choices}` / `failed{code, detail, reason}` (`code` and `detail` for the card's `routerFailure`, `reason` the existing text for delegation notes and logs; no `requestId`: no caller reads it) | — | — |
| `model-routing/domain/model-routing-types.ts` | File | Modify | Contract | `RoutingDecisionRecord`, `RoutingDecisionAgent`, `RoutingDecisionRecorder`, `RoutingDecisionDraft`, `decisionRecordsOf` removed | — | — |
| `model-routing/domain/router-choice.ts` | File | Modify | Contract | `taskKind` removed | — | — |
| `model-routing/domain/routing-decision-recorder-binding.ts` | File | Remove | — | — | — | Nothing (D-20) |
| `model-routing/domain/runtime-switch-types.ts` | File | Modify | Contract | `SwitchRecord` and its parts removed; `UsableRuntime` comment | — | — |
| `model-routing/services/fallback-chooser.ts` | File | Modify | Chooser | No `ExhaustionReading`; `withoutLaunch(failed)` in `choose`; router-exhausted check removed; `FallbackRequest` carries the subject (`from`); choice + `requestId`; `no_fallback.blockedNow` | — | — |
| `model-routing/services/switch-proposals.ts` | File | Modify | `SwitchProposals` | Contract F: one memory state per run; publish through an injected `publish(agentRunId, state)` (its own state type); `proposalFor` with the no-state rule (`startedAt`, AR-001) / `settledProposalFor` read memory; `dropFor(agentRunId, turnId)`; `repairAfterRestart` removed; the chooser's request carries the subject | A file; polling; agent-execution payload imports | — |
| `model-routing/stores/proposal-log.ts` | File | Remove | — | — | — | Memory state (D-23); files removed by the migration |
| `model-routing/domain/router-request.ts` (`RouterFailure = {code, detail}`), `model-routing/services/fallback-chooser.ts` | Files | Modify | Contract | `FallbackChoice.routerFailure: RouterFailure \| null` | — | — |
| `agent-execution/domain/agent-run-event.ts`, a new `agent-execution/domain/switch-proposal-payload.ts` (payload type and reader, like `turn-failure-payload.ts`; self-contained) | Files | Modify / Add | Run events | `SWITCH_PROPOSAL_UPDATED` | Rules; model-routing imports | — |
| `services/agent-streaming/agent-run-event-message-mapper.ts`, `models.ts` | Files | Modify | Stream | Map the event to the client message | — | — |
| `agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts`, `agent-presentation-event.ts`, `agent-presentation-message-projector.ts`, `agent-team-execution/domain/team-agent-event.ts` | Files | Modify | Team/org streams | The same event for members | — | — |
| `api/graphql/types/switch-proposal.ts` | File | Modify | GraphQL | + `revision` (`Float`, SR-017); `routerFailure` as `{code, detail}`; `askUntil` replaced by `askMsLeft` (SR-016) | — | — |
| `model-routing/services/person-switch-recorder.ts` | File | Remove | — | — | — | Nothing (D-20) |
| `model-routing/services/switch-proposals-binding.ts`, `conversation-switch-options.ts` | Files | Modify | Binding | Proposals only; no person recorder | — | — |
| `agent-collaboration/execution/services/failed-turn-continuation.ts`, `application-orchestration/services/application-run-binding-continuation-service.ts`, `agent-execution/runtime/application-conversation-runs.ts`, `compositions/failed-turn-continuation-composition.ts` | Files | Modify | Continuation | The person-switch dependency removed | — | — |
| `model-routing/services/model-router-agent.ts` | File | Modify | Agent | `switchStoredRun(launch)` (owner's Stop + switch with `from` = stored launch; same `runId`; fallback to a new run with the old one stopped), single-flight with `ensureRun`, which calls it when the stored launch differs | Switch rules; restore inside `switchStoredRun` | — |
| `model-routing/model-routing-settings.ts`, `compositions/model-routing-composition.ts` | Files | Modify | Settings | `cancelRequests(TURNED_OFF…)`, `(ROUTER_CHANGED…)`; on a changed launch, await `routerLaunchChanged(launch)` (log a failure, keep the saved setting) | — | — |
| `agent-execution/turn-failures/turn-failure-claims.ts` | File | Modify | Claims | `onContinued(listener)`; `markContinued` notifies | Model-routing imports | — |
| `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts` and its tracked `dist/` (rebuilt with `pnpm build`), its tests | Package | Modify | Contracts | The `SWITCH_PROPOSAL_UPDATED` payload schema (strict; `turn_id`, `status`, `ask_ms_left` (SR-016), `proposal`, `proposed_by`, `reason`, `router_failure {code, detail}`, `revision`) | — | — |
| `application-platform/runtime/create-application-orchestration-services.ts`, `agent-collaboration/runtime-choice/runtime-choice-check.ts`, `agent-team-execution/membership/team-membership-planner.ts` | Files | Modify | Callers | Stop passing removed inputs: `switchRecorder` (`:252`), `exhaustion: null` (`:115`, `:122`) (AR-006) | — | — |
| `model-routing/services/routing-statistics.ts` | File | Remove | — | — | — | Nothing (D-18) |
| `model-routing/services/model-routing-binding.ts` | File | Modify | Binding | `requests` (the request log's page) replaces `log` | — | — |
| `model-routing/stores/switch-record-log.ts`, `routing-decision-log.ts` | Files | Remove | — | — | — | Nothing (D-20); files removed by the migration |
| `run-events/listeners/runtime-exhaustion-view.ts` | File | Remove | — | — | — | Live read |
| `run-events/run-event-log.ts` | File | Remove | — | — | — | — |
| `run-events/run-event-hub.ts` | File | Modify | Hub | In-process only | A log | — |
| `run-events/listeners/usage-limit-listener.ts` | File | Modify | Listener | No exhaustion; no switch record; notice from `blockedNow`; logs `routerFailure` from its code and detail | — | — |
| `compositions/run-events-composition.ts` | File | Modify | Composition | `SwitchProposals` without a log, with `publish` = map the state to `SwitchProposalPayload`, then the failed run's `publishEvent` (as `publishRunNotice`); `turnFailures.onContinued(dropFor)`; no `repairAfterRestart` | — | — |
| `run-events/detectors/usage-limit-detector.ts`, `run-event-types.ts` | Files | Keep | — | — | — | — |
| `launch-preferences/launch-fallback-ports.ts` | File | Modify | Ports | Exhaustion port and binding removed; `FallbackLaunchPort` kept | — | — |
| `launch-preferences/launch-usability-check.ts` | File | Modify | Check | `exhaustion` input removed; candidates: `reason: "blocked"` is the used-up skip; inherited: `usedUp` on blocked and checked against facts; `exhaustedDetail` removed | — | — |
| `agent-collaboration/collaborators/collaborator-launch-resolver.ts` | File | Modify | Resolver | used-up skip read from `reason === "blocked"` (candidates) and `usedUp` (inherited); no exhaustion | — | — |
| `agent-collaboration/collaborators/routing-decision-draft.ts` | File | Remove | — | — | — | Nothing (D-20) |
| `agent-collaboration/collaborators/collaborator-admission.ts`, `catalog-delegation.ts`, `agent-collaboration/execution/task/task-delegation.ts`, `task-delegation-command.ts`, `remote-collaboration/inbound/remote-delegation-receiver.ts`, `peer-started-run-decisions.ts` | Files | Modify / Remove (`peer-started-run-decisions.ts`) | Delegation | `routingDecision` and its recording removed | — | — |
| `agent-collaboration/domain/launch-configuration-source.ts`, `run-history/store/launch-configuration-source-schema.ts`, `agent-collaboration/delegation/run-tree-records.ts`, `run-history/domain/runtime-selection-rule.ts`, `agent-collaboration/collaborators/launch-configuration-notes.ts`, `agent-work-journal/rendering/platform/discovery-tool-converters.ts` | Files | Modify | Launch source | `taskKind` removed from the type, writer and reader (the reader ignores an old key); no automatic-switch marker; note and journal texts without it | — | — |
| `@autobyteus/collaboration-stream-contracts` (`AUTOMATIC_SWITCH_TASK_KIND`) | Package export | Remove | — | — | — | Nothing (its one reader hid "View decision") |
| `agent-collaboration/collaborators/collaborator-definition-catalog.ts`, `agent-collaboration/domain/launch-configuration-source.ts` | Files | Modify | — | Exhaustion wiring and comments | — | — |
| `available-agent-runtimes/available-agent-runtimes-service.ts`, `available-agent-runtimes-report.ts` | Files | Modify | Service | `withExhaustion` and `exhausted` removed | — | — |
| `available-agent-runtimes/usage-limit-model-matching.ts` | File | Modify | Coverage | Unmatched → none | — | — |
| `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts`, `agent-tools/model-routing/propose-runtime-and-model-contract.ts` | Files | Modify | Tools | Texts: blocked / not reported / unknown; the `taskKind` parameter removed | — | — |
| `built-in-agents/templates/model-router/skills/answer-runtime-request/SKILL.md` | File | Modify | Skill | Step 4 (D-7); step 8 without `taskKind` | — | — |
| `agent-execution/services/agent-run-service.ts` | File | Modify | Run service | `switchRuntimeInPlaceAsOwner` | Rules | — |
| `compositions/run-events-composition.ts`, `model-routing-composition.ts`, `agent-runtime-status-composition.ts`, `conversation-switch-sources-composition.ts`, `build-studio-server.ts` | Files | Modify | Compositions | Wiring | — | — |
| `api/graphql/types/model-routing.ts` | File | Modify | GraphQL | `modelRoutingRequests`; `modelRoutingStatistics` and `modelRoutingDecisions` removed; status passes through | Rules | — |
| `app-data-migrations/migrations/remove-old-model-routing-logs/remove-old-model-routing-logs-migration.ts`, registry, `released-migration-order.json` | Files | Add/Modify | Migration | Remove `run-events/`, `model-routing/decisions_*.jsonl`, `switches_*.jsonl`, `proposals_*.jsonl` | Current-code knowledge | — |
| `autobyteus-web/components/settings/model-routing/*`, `graphql/queries/modelRoutingQueries.ts`, `types/modelRouting.ts`, `localization/messages/{en,zh-CN}/modelRoutingSettings.ts` | Files | Modify | Web | Status line, requests list (replaces the Task-grouped decisions), Overview removed, words: per the Product spec | Server rules | — |
| `autobyteus-web/services/agentStreaming/protocol/{messageTypes,messageParser}.ts`, a new `services/agentStreaming/handlers/switchProposalHandler.ts`, `agentStreamMessageProjector.ts`, `types/segments.ts` (`turn_failure` segment + `switchProposal` state), `components/conversation/segments/TurnFailureSegment.vue`, `TurnFailureSwitchPicker.vue`, `services/runContinuation/switchProposalReading.ts`, `graphql/queries/switchProposalQueries.ts`, localization, demo frames | Files | Modify / Add | Web | The handler keeps the highest `revision` on the card's segment; while the card holds `asking`, one settling re-read at `ask_ms_left` + 3 s, cancelled by a newer state (SR-016); the card reads once when a usage-limit card of an open failure appears with no state; the picker preselects from the segment; polling removed; layout per the Product spec | Server rules | — |
| `autobyteus-web/components/run-settings/RunSubjectCard.vue`, `RunMemberRow.vue`, `useRunMemberFacts.ts`, `utils/runSettings/runMemberTree.ts`, `delegatedLaunchRows.ts`, `localization/messages/{en,zh-CN}/runSettings.ts` | Files | Modify | Web | Task-kind tag, "View decision" and the decision locator removed | — | — |
| `docs/model-routing-contract.md` (§§ 4, 6, 7), `autobyteus-server-ts/docs/modules/model_routing.md`, `agent_runtimes.md`, `run_events.md`, `README.md`, `docs/design-cases.md` | Docs | Modify | Docs | Truth after the change | — | — |
| `tests/unit/run-events/runtime-exhaustion-view.test.ts`, `tests/unit/agent-collaboration/collaborators/collaborator-launch-resolver-exhaustion.test.ts` | Tests | Remove / rewrite as `…-used-up` | — | — | — | — |
| Tests of the decision log, switch records, `PersonSwitchRecorder`, `routingDecisionDraftOf`, peer-started decisions, `ModelRoutingDecisions.vue` (Task groups) and "View decision" (`RunMemberRowModelRouting.spec.ts`, `ModelRoutingManager.spec.ts` TR-013) | Tests | Remove or rewrite to the new behaviour | — | — | — | — |
| Other tests listed in I-02 and the e2e `usage-limit-switch-*`, `turn-failure-continue-built-server` | Tests | Modify | — | — | — | — |

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `model-routing/domain`, `stores`, `services` | As today | Yes | Low | The new files follow the existing split |

## Derived Layering (If Useful)

N/A: the layering is the existing `domain` / `stores` / `services` split.

## Legacy Removal Policy (Mandatory)

- Obsolete paths:
  - the run-event log;
  - the used-up view and its ports;
  - `AvailableModel.exhausted`;
  - the `exhausted` verdict flags;
  - `exhaustedDetail`;
  - the router-exhausted check;
  - `noFallbackText(exhaustedNow())`;
  - the tool texts;
  - skill step 4's `exhausted`;
  - the decision log, the switch records and their writers;
  - `taskKind` and the automatic-switch marker;
  - run Settings "View decision".
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `RunEventLog`, `run-events/` | D-5' | Migration removal | — |
| `RuntimeExhaustionView` | D-5' | Live read | — |
| `RuntimeExhaustionPort`, `PROCESS_RUNTIME_EXHAUSTION`, `configureRuntimeExhaustion`, `ExhaustionReading` | Dead once the view goes | — | — |
| `AvailableModel.exhausted`, `withExhaustion` | D-5' | `blocked` | — |
| `exhaustedDetail`, `exhaustedUntil`, the verdicts' `exhausted` | D-13 | `usedUp`, `blockedDetail` | — |
| `fallback-chooser.ts:162` router-exhausted check | Live `MODEL_BLOCKED` covers it (`model-router.ts:68`) | `NOT_ACTIVE` | — |
| `model-routing-sessions.ts:64` exhausted branch | Dead | — | — |
| The request ID generator in sessions | Moved | `ModelRouter` | — |
| The Overview tab: `RoutingStatistics`, GraphQL `modelRoutingStatistics`, web `ModelRoutingOverview.vue`, its query, type, texts (en, zh-CN) and tests | The founder (D-18): not needed | Decisions (every request, with its outcome) | — |
| Decision log: `RoutingDecisionLog`, its binding, `RoutingDecisionDraft`, `decisionRecordsOf`, `routingDecisionDraftOf`, peer-started decisions, GraphQL `modelRoutingDecisions`, the web Task-group list | The founder (D-19, D-20): nothing reads it | The request log | Files removed by the migration |
| Switch records: `SwitchRecordLog`, `SwitchRecord`, `PersonSwitchRecorder` and its three callers' dependency, the listener's `record` | The founder (D-20): no reader (I-17) | Nothing | Files removed by the migration |
| `taskKind` (tool parameter, `RouterChoice`, launch source, notes, journal text, web tag), `AUTOMATIC_SWITCH_TASK_KIND` | The founder (D-21) | Nothing | Old run metadata: ignored on read (I-19) |
| `ProposalLog`, `SwitchProposalRecord`, `repairAfterRestart`, the picker's 3-second polling | The founder (D-23): events, no file | Contract F; DS-008, DS-009 | Files removed by the migration |
| Run Settings "View decision" and its locator | Its target is removed (D-22) | "Model Router" with the reason, as today | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep reading old `run-events` files for a while | Upgrade continuity | Rejected (D-5') | Removal migration |
| Map old decision lines into request records | Older history in Decisions | Rejected (D-20) | Decisions starts with the first recorded request |
| Relink "View decision" to the router request | Keep the link | Rejected (D-22) | The run card's reason |
| Keep reading `taskKind` into memory for old runs | Show the old tag | Rejected (D-21) | Ignored on read |
| Keep the proposal file for restarts | The router's answer survives a restart | Rejected (D-23, D-24 c) | The history pick after a restart |
| Keep polling as a fallback beside events | Robustness | Rejected | One read for late screens, then events |
| Keep `exhausted` in the tool output as always-absent | Tool stability | Rejected | Field removed |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Recording | `ModelRouter` records once at its single end, with the code from the settle | Each caller records its own view of the failure | One owner per fact |
| Exclusion | `usable = withoutLaunch(usableRuntimesNow(facts), failed)` | Relying on the live read to report the failed model blocked | Grok reports nothing (I-05) |
| Router switch | Owner's Stop → `switchRuntimeInPlaceAsOwner` → restore | Opening `canSwitchRuntime` to system-owned runs | Keeps 316 REQ-013 for the person |

## Change / Refactor Sequence

1. `domain/router-request.ts`, `RouterRequestLog` with tests (synthetic).
2. Outcome codes through sessions, `ModelRouter`, settings; `requestId` moved; recording; status.
3. Remove the decision log and the switch records with their writers, bindings, GraphQL query and tests (D-20); remove `taskKind` and the automatic-switch marker (D-21).
4. D-13: `withoutLaunch` in `choose`; the usability check's `usedUp` and inherited check; the resolver's layers.
5. Remove the exhaustion view, ports, `AvailableModel.exhausted`, the router-exhausted check and the texts; the hub without a log; the compositions.
6. The removal migration (four logs).
7. D-1' coverage.
8. `ModelRouterAgent.switchStoredRun` (owner's Stop and switch, fallback) driven by `ModelRoutingSettings` at the change, and the `ensureRun` retry; `AgentRunService.switchRuntimeInPlaceAsOwner`.
9. GraphQL `modelRoutingRequests`; remove `RoutingStatistics`, `modelRoutingStatistics`, `ModelRoutingOverview.vue` and their tests and texts.
10. Contract F: `SwitchProposals` in memory with `publish`, the no-state rule and `dropFor`; `TurnFailureClaims.onContinued`; the run event and its self-contained payload; the `@autobyteus/agent-presentation-contracts` schema with its `dist` rebuilt; the three stream mappers; GraphQL `switchProposal` (no `askUntil`); remove `ProposalLog`.
11. Web, per the Product spec: the stream handler and the card (no polling); the page; run Settings without the task kind and "View decision" (D-22).
12. Docs and skill step 4.
13. Tests: unit per AC; built-server E2E for AC-013, AC-018, AC-026 and AC-027; live AC-021 (API/E2E).

## Key Tradeoffs

- **A separate request log instead of widening the decision log.** The decision log is per delegated agent, and usage-limit requests have no delegated agent. Mixing them would give one record two meanings.
- **No joins (SR-008).** The page shows only the request and its answer (D-19), so it reads one log. What happened after the answer stays in the run's own conversation and launch source.
- **The status reads the newest file per status query.** It holds no cache (start simple).

## Risks

- ASM-001: the router run's hand-over (AC-018 proves it). The fallback is a new run. The in-place switch's R-12 guard can answer `already_switched` (the metadata differs from `from`, or a switch is pending, for example two launch changes before any restore); `from` is the stored launch, and `already_switched` takes the fallback, so the router's switch is never silently skipped.
- A request still running when its launch changes: the owner's Stop interrupts its turn. That request is already cancelled.
- The founder's node will lose its old exhaustion entries at once. That is intended.
- (CRR-001, closed by SR-016 / D-27: the settling re-read) If the usage-limit listener fails before it makes a state, an early card stayed on "choosing" until a reload. The read then answers `ready` once the window has passed. This is accepted as rare (the run is live when it fails). The event reaches only active runs; an inactive or remote member's card relies on the read on open.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 answered / taken / auto | Pass | — |
| UC-001 Grok limit with no usage report | Fixed | The failed model would have been offered again once the memory was gone → `withoutLaunch` (D-13 a) |
| UC-001 router blocked, router turn failed, time limit, closed turn | Pass | — |
| UC-001 router on the native runtime, provider HTTP 400 | Fixed (SR-015, CRR-003 / API-REV-002 F-314-02) | The code came from the input lifecycle, which reports this runtime's failed turn as `completed` → `NO_ANSWER`; now from the run's `TURN_FAILED` (its owner), so `TURN_FAILED` with the message. The input lifecycle's own gap is FU-005 |
| UC-002 blocked default, router inactive | Fixed | The history layer would never have run again → `usedUp` (D-13 b) |
| UC-002 inherited launch blocked | Fixed | It was unchecked against live `blocked` → checked (D-13 c) |
| UC-002 refused delegation's row | Fixed | It had no name → `subject.taskTitle`, `target` |
| UC-003 tool output | Pass | — |
| UC-004 joins | Removed | SR-007 had joins (the readers dropped `requestId`, P-1). SR-008: no joins (D-19) |
| UC-004 request-only rows (SR-008) | Pass | Each row's content (who and why; the models with reasons; the failure words and detail; "Router conversation") comes from one record; checked against Product round 7 |
| UC-014 removal | Pass | Readers and writers listed in I-17 and I-20 all removed; the card reads memory state (contract F) |
| UC-015 old run with `taskKind` | Pass | The schema stops requiring it; the reader ignores it (I-19) |
| UC-016 asking → answered, nothing opened | Pass | Two events; the card shows both |
| UC-016 a late read after the ready event | Fixed | It would have shown "choosing" again → `revision` (P-3) |
| UC-016 the card read before the listener | Fixed (SR-013) | `asking` at the base revision, then the listener's events win (P-3, P-4) |
| UC-016 restart while choosing, then the settling re-read | Fixed (SR-017) | Revisions restarted at 0 in the new process, so its `ready` (rev 0) lost to the old `asking` (rev 1+) and the card would never settle (found by the implementation engineer) → a process-based revision base; one merge rule, no exception |
| UC-016 Continue or Switch after `ready`; a new message, then another failure | Fixed (SR-013, AR-004) | The state was never dropped → `onContinued` drop; one state per run, replaced by the next failure (P-4) |
| UC-016 router failure words on the card | Fixed | Text only → `{code, detail}`; the outcome keeps the code |
| UC-016 restart; continue while choosing | Pass | History pick; state dropped without an event |
| UC-016 a card left on "choosing" (the listener failed before it made a state; a lost event; a restart while choosing) | Fixed (SR-016, D-27) | It stayed on "choosing" until a reload → one settling re-read when the window ends; the server answers `ready` |
| UC-016 team member's card | Fixed (SR-013, AR-002) | The adapter maps the event, but the projector's strict contracts schema had no such type (`parse` throws; peer `safeParse` drops) → schema added to `@autobyteus/agent-presentation-contracts` with `dist` |
| UC-017 application | Pass | `settledProposalFor` from memory; the projector ignores the event |
| UC-017 application reads before the listener | Fixed (SR-013, AR-001) | The no-state read answered `ready` → `settledProposalFor` returned the history pick at once; now `asking` (rev 0) for a failure of this process within its window, so it waits (today's rule) |
| UC-001 auto-approve after D-20 | Pass | No switch record; the run's launch source `model_router` with the reason still says who chose it |
| UC-006 status after a launch change | Pass | `routerLaunch` per record; a settings-only change keeps the last failure until the next request (runtime and model, AR-007 b) |
| UC-007 launch change | Fixed | The person's Save refuses system-owned runs → owner's in-place switch (D-15); SR-013 (AR-003): the switch ran only at the next request, so the old process could run on (Model Routing off: forever) → driven by the save |
| UC-007 two changes before any request; settings-only change | Pass (SR-013) | The second switch sees a pending switch → `already_switched` → a new run; a settings-only change commits on the same `runId` with the new settings (ARCH-REV-002 AR-009). The old process is stopped either way |
| UC-013 Talk to the router after a change | Pass (SR-013) | The stored `runId` already records the new launch; opening it restores with the hand-over |
| UC-007 never-started run | Pass | A new run, the old one stopped |
| UC-008, UC-009, UC-010, UC-011, UC-012, UC-013 | Pass | UC-009 moved to a migration (D-17); SR-008 extends it to UC-014 |
| Overlap check settled | Pass | Three passes |
| Every dependency used by a spine step | Pass | — |
| Change inventory covers the area; every removal has a replacement | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `None` (behaviour change). The prototype `evidence/prototype/router-request-contract.test.ts` shows the record shape and the status rule.
- Write exactly the record's key set (migration guideline § 3); test it.
- No real provider keys in unit or E2E tests. AC-021 uses the test vault, read-only first (TESTING.md).
