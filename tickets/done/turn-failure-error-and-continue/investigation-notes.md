# Investigation Notes

## Investigation Meta

- Package identifier: `turn-failure-error-and-continue`
- Request / ticket: Project Task `autobyteus-83` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`)
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`
- Repository mode: `Git`
- Task worktree / branch: the workspace root above, branch `codex/turn-failure-error-and-continue`
- Resolved base remote / branch / revision: `origin/personal` at `211d405d3e` (fetched 2026-12-09)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from the fetched base; no blocker
- Bootstrap blocker: None
- Current solution revision ID: `SR-008`
- Authorities read (requirements reading gate; 2026-12-09): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/project-documents.md`, `references/handoff.md`; my semantic memory (lessons, regression causes, node-8001 diagnostics)
- Authorities read (design reading gate; 2026-12-10): `references/design-principles.md` (whole), `/DESIGN.md` (whole), `references/requirements-engineering.md` again for SR-002, `references/ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`
- Investigation status: requirements (SR-002) and architecture investigation complete; U-001 left to a reproduction in implementation (see below)

## Initial Request And Clarifications

- Original request: Task autobyteus-83 (the user, Ryan, 2026-12-09). The Job Application Team's Computer Use Operator (Codex) hit Codex's usage limit and stopped; desktop and phone showed "Stopped · in job application team" and no error. After switching a run to a runtime with quota he must type a filler message to make it continue; he wants the UI to resend automatically or give him something to click.
- His views, to verify: (1) one error event reaching every client; (2) continue the failed turn without typing.
- Constraints: reproduce on my own node; do not resume, message or change the user's Job Application Team run (it holds an approved one-time X DM).
- Related: autobyteus-44 (runtime-switch reliability, holding for the user's decisions): its FU-001 (keeping a failed turn's input) is taken over here (its follow-ups file already says so, commit `3120f750b9`); its REQ-005 (key-error guidance) shares the error path.

## Product And Domain Understanding

- Product area: agent run conversation view and run status, desktop app (`autobyteus-web` in Electron) and phone (`autobyteus-web` `/mobile`, shown in the Android/iOS WebView shells; the shells own no chat or status code: `autobyteus-android/README.md`).
- Affected actors: the user watching or opening a run; any agent run (standalone, Team member, Org unit) on any runtime; Model Routing (autobyteus-646/675).
- Terms: *turn* (one input's processing until the run is idle again); *usage limit* (`error_kind: usage_limit`, run_events.md R-13/R-16); *continue notice* ("Continue the task where you left off.", the automatic switch's SYSTEM input presented as a notice, run_events.md R-9/R-10).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-09 | User | Task autobyteus-83 and its screenshot `ctx_d3e05372c848__13.jpg` | Report | Phone header "Stopped · in job application team"; last row is the operator request; no error | Find why "Stopped" (U-001) |
| 2026-12-09 | Runtime | `/home/autobyteus/data/logs/server.log` lines 907575-6 (~13:05:25 UTC, epoch 1796821525) and 910223-4 (~15:08) | Failure evidence | "Usage limit reached by agent run 'computer_use_operator_3ac5…'; Model Routing is off, so it stays in Error." twice per failure; no server restart between 13:05 and the phone view | — |
| 2026-12-09 | Data | `memory/agent_teams/job_application_team_6d8c…/computer_use_operator_3ac5…/raw_traces_active.jsonl` (read only) | What was stored | The last two traces are the incoming messages from `/job_application_agent` at 13:05:25 and 15:08:45; no assistant output and no error trace after either | The failure is not part of the stored run |
| 2026-12-09 | Code | `autobyteus-server-ts/src/run-events/detectors/usage-limit-detector.ts` | Where the log line comes from | Off: logs one line per classified error and returns; publishes nothing | — |
| 2026-12-09 | Doc | `autobyteus-server-ts/docs/modules/model_routing.md`, `docs/modules/run_events.md` | Documented behavior | Off: "a run that reaches its usage limit stops in Error with the runtime's message"; run_events.md: "An error is a live row only, as for every run." | The documented message reaches only a client connected at that moment |
| 2026-12-09 | Code | `autobyteus-server-ts/src/agent-execution/backends/codex/events/codex-turn-event-converter.ts`, `codex-status-projector.ts` | Codex failure events | A failed `turn/completed` becomes `ERROR CODEX_TURN_FAILED` (turn, terminal) with the error's message and `error_kind`; status hint `ERROR` | — |
| 2026-12-09 | Code | `autobyteus-server-ts/src/agent-execution/services/agent-run-status-projection-service.ts` | Status of a run that is not live | Not in the run manager and no overlay: status `offline` from metadata ("Stopped" on the phone); nothing records that the last turn failed | U-001 |
| 2026-12-09 | Code | `autobyteus-web/utils/mobile/mobileRunStatusLabel.ts`, `utils/mobile/mobileRunSubjectLine.ts`, `components/mobile/runScreen/MobileRunTargetView.vue` | Phone status words | `offline` → "Stopped", `error` → "Error"; the header reads the run context's `currentStatus` | U-001 |
| 2026-12-09 | Code | `autobyteus-web/services/agentStreaming/handlers/agentStatusHandler.ts` `handleError` | Live error rendering | Each terminal `ERROR` frame pushes an error segment into the turn's AI message and completes it; each diagnostic one pushes a segment too | Three frames per Codex failure (PRB-001) |
| 2026-12-09 | Code | `autobyteus-server-ts/src/agent-team-execution/domain/team-agent-status.ts` | Team member status shape | `TeamAgentStatusDetails` has `errorMessage`/`errorDetails`; PRB-002 shows them `null` after a usage-limit failure | — |
| 2026-12-09 | Code | `autobyteus-ts/src/agent/loop/llm-phase.ts` `settleFailed`, `src/agent/llm-request-assembler.ts`, `src/memory/llm-request-recovery.ts` | Native runtime's memory after a failure | A failed LLM call restores the working context to the snapshot taken before that call's new user message was added: a failure on the turn's first call removes the input (autobyteus-44 FU-001); a failure on a later call (after tools ran) keeps the earlier calls' tool calls and results, which were in the context before that call's snapshot. Native provider failures are classified `diagnostic` (turn scope), and the turn ends with an error response | Continue must not depend on the runtime still holding the request (REQ-006) |
| 2026-12-09 | Code | `autobyteus-server-ts/src/agent-execution/input/unsent-input-failure-observer.ts` | Input that failed before it was sent | Published as a run `ERROR` without evidence, not recorded | Another failure shape (UC-003) |
| 2026-12-09 | Doc | `autobyteus-android/README.md` | Phone surface | The Android app is a WebView shell around the node's `/mobile` page; chat and status are the web code | One client code base for desktop and phone |
| 2026-12-09 | Doc | autobyteus-44 `requirements-doc.md`, `follow-ups.md` (worktree `runtime-switch-reliability`, `3120f750b9`) | Related ticket | REQ-005: key-error guidance in the chat; FU-001 taken over by autobyteus-83 | Coordinate (DEC-008) |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System → User | A run's turn fails on its runtime's usage limit, Model Routing off; the user opens the run later (desktop or phone) | Codex sends its terminal errors; the server streams them live to connected clients only; history replays the turn as `TURN_STARTED, USER_MESSAGE, TURN_COMPLETED` | The later client shows the request as the last row, no error; status `error` while the run is live, `offline` ("Stopped") otherwise | PRB-001, PRB-002, user screenshot | U-001: why the user's run read "Stopped" |
| UC-002 | User | The user watches the run while the turn fails | Live client receives three `ERROR` frames for one Codex failure: `RUNTIME_ERROR` "You've hit your usage limit…", `CODEX_THREAD_STATUS_FAILED` "Codex thread status changed to error.", `CODEX_TURN_FAILED` (same message) | Up to three error rows for one failure (read from `handleError`; not rendered in a browser yet) | PRB-001 | Rendered row count to confirm in design |
| UC-003 | System → User | Other turn failures without an answer: provider/key errors on AutoByteus (diagnostic), Claude/AGY/Grok runtime errors, an input that failed before it was sent | Live `ERROR` only; never in history | Same gap as UC-001 | run_events.md; `llm-phase.ts`; `unsent-input-failure-observer.ts` | Per-runtime shapes to inventory in design |
| UC-004 | User | After a failure, the user switches the run's runtime/model in Settings or waits for the reset, and wants the work to continue | Only by typing a message; on a switched run the hand-over preface rides on that message | Filler message required | User report; run_events.md | — |
| UC-005 | System | Model Routing on: the run is switched and continued automatically | Marker row, continue notice (not a user row); the failed input is not sent again, the hand-over journal carries it | Works; R-18 notice when nothing is usable | run_events.md; UL-01..UL-16 | — |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `services/agent-streaming/agent-stream-sequence.ts`, history page (`agentRunHistoryPage`) | Snapshot and history frames come from the stored run (raw traces) | A failure must be stored to reach later clients (REQ-002) | Which store (raw trace kind or run metadata) and how the replay maps it |
| `run-events/` (`RunEventHub`, detector) | Usage-limit event only while Model Routing is on | Off must not publish the run event (autobyteus-675 W1 preserved) but the failure must still be visible (REQ-001) | Keep the run event and the failure record separate |
| `available-agent-runtimes-service.readRuntime` | Gives a model's `blocked.until` (reset) | Reset time for the card (REQ-003) | Read while off too, without publishing |
| `agent-execution/input/post-as-notice.ts` (`presentAsNoticePostOptions`) | Posts a SYSTEM input shown once as a notice (continue notice, work packets) | Continue can reuse the notice path (REQ-005) | One owner for "continue a failed turn" on standalone and team roots |
| `TeamAgentStatusDetails.errorMessage` | Exists, `null` in PRB-002 | Team rows can carry the failure | — |
| Web `handleError`, `findOrCreateAIMessage`, `markConversationComplete` | Live error segment per frame | One card per failed turn (REQ-001) | Dedupe on the server (one record) vs the client |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Run raw traces (`raw_traces_*.jsonl`), run metadata (`run_metadata.json`), the team execution tree, stream snapshot and history frames, `ERROR` frames.
- Readers: the stream sequence/snapshot, history page, work journal renderer, memory search index, application stream projector (narrows `ERROR`).

### Structural Surfaces

- Agent stream protocol (`agent_websocket_streaming_protocol.md`), team stream protocol, standalone and team roots' input paths, status projection, web streaming handlers and mobile run screen.

### Potential Structural Impacts To Investigate

- API or external-contract change: new stored/replayed failure frame and a Continue command or mutation (`Present`).
- Persistence schema or invariant change: a stored failure per failed turn (`Present`, additive).
- Security or privacy boundary change: the runtime's message is already redacted on the wire; storing it must keep the redaction (`Present`, to verify).
- Concurrency or lifecycle change: Continue racing a typed message or a second client; Continue on a stopped run (`Present`).
- Deployment/migration: none expected (absent record = no failure).

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| PRB-001: `node probes/prb-001-usage-limit-what-clients-see.mjs /home/autobyteus/server-packages/packages/1.5.16-beta.2 <worktree>/autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs /home/autobyteus/workspace/autobyteus-workspace/autobyteus-server-ts` | Built server 1.5.16-beta.2 (the deployed package), fresh data dir, scripted Codex in `limit` mode, Model Routing off; a standalone run gets one message on a live socket, then a second client connects | Live: three `ERROR` frames (`RUNTIME_ERROR`, `CODEX_THREAD_STATUS_FAILED`, `CODEX_TURN_FAILED`), status `error`. Later client: status `error`, snapshot `SYSTEM_INSTRUCTIONS_SUPPLIED, TURN_STARTED, USER_MESSAGE, TURN_COMPLETED`: no error. History page: the same four frames, no error | Reproduced | REQ-001, REQ-002 | `probes/prb-001-output.json` |
| PRB-002: `node probes/prb-002-team-member-usage-limit.mjs <same three arguments>` | Same server; a two-member team on Codex; the user's case: a message to the non-coordinator member fails on the limit; then clients open the member and the team | Team stream: member `AGENT_STATUS` `error`, no error text (`teamStreamCarriesUsageLimitText: false`). Member stream opened at 0 s and 20 s after: status `error`, snapshot ends `TURN_COMPLETED`, no error. Later team snapshot: member status `error`, `error_message: null` | Reproduced | REQ-001, REQ-002, REQ-004 | `probes/prb-002-output.json`, `probes/prb-002-later-team-snapshot.json` |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: PRB-001 and PRB-002 (paths above; built server package dir as first argument). Both run against any built `autobyteus-server-ts` package (`dist/app.js` with `node_modules`).

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (Task text, screenshot) | Know why a run stalled, on phone and desktop | Direct report | REQ-001..REQ-004 | — |
| Ryan | "either the UI resends automatically, or gives me some functionality that I can click resend" | Direct quote | REQ-005 (DEC-001) | — |
| Task | Continuing must not repeat an irreversible action | Direction | REQ-006 | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Codex app-server | CLI 0.171.0 on this node | A used-up limit sends `error` (codexErrorInfo `usageLimitExceeded`), thread status failed, and a failed `turn/completed`; its rate-limit read gives the reset | Fixture header (modeled on recorded Codex), `codex-error-kind.ts` | The real message text may name the reset itself |
| Claude Agent SDK, Antigravity, Grok | — | No structured usage-limit signal; late classification by limits read | run_events.md | Whether each keeps the failed turn's request and tool results in its session (U-003) |

## Persisted Data And State Facts

- Affected stored subject: each run's stored history (raw traces / replay) and the status shown for a run that is not live.
- Current: a failed turn leaves its input trace and no error; status of a non-live run is `offline` with nothing recording the failure.
- Required: keep every existing record; add the failure; older runs have none (no backfill).
- Privacy: the stored message must be the same redacted text the wire carries today (no keys, no raw stack).
- Remaining evidence gap: the store and its readers (design).

## Product Design Request Context

- Product Design request in the current input: `Stated` by the user, 2026-12-10, in the Solution Designer's conversation: "i think we should first work on UI right? you can delegate a ui design task to @Product Team to work on UI design". Brief: `product-design-request.md`; delegated to `/product_team` (team run `product_team_64b81000ee384f92a4a13f3219c6ef37`).

## Product Design Findings

- N/A — not requested.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/prb-001-usage-limit-what-clients-see.mjs`, `probes/prb-001-output.json` | Solution Designer | Reproduction, standalone run | UC-001, UC-002 | REQ-001, REQ-002; AC-001, AC-002 | Current | Evidence; no approval |
| `probes/prb-002-team-member-usage-limit.mjs`, `probes/prb-002-output.json`, `probes/prb-002-later-team-snapshot.json` | Solution Designer | Reproduction, Team member | UC-001 | REQ-002, REQ-004; AC-003 | Current | Evidence; no approval |
| `follow-ups.md` | All roles | Follow-ups | — | — | Current | — |
| `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (+ `visual-references/`, `product-ticket.md`) | Product Team | Approved UI/UX specification | UI of UC-001..UC-007, UC-010..UC-015 | REQ-003..REQ-005, REQ-007, REQ-009..REQ-011 | Approved 2026-12-10, design `0ac618ab` | Behavior-defining supplement, in the approval basis (SR-004) |
| `product-design-request.md` | Solution Designer | Product Design brief (New Request) | UI of UC-001..UC-007, UC-010..UC-014 | REQ-003..REQ-005, REQ-007, REQ-009, REQ-010 | Sent 2026-12-10 | Context only; the Product result needs the user's approval |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | Why the user's phone showed "Stopped" (offline) while PRB-002 shows a live failed member as `error`. Read since: every place that answers for an agent run that is not live says `offline` (census in design-spec "Status census"); a member whose own AgentRun is gone while its team stays live reads `offline` from its handle (`configured-agent-execution-handle.ts:128`); the server log has no stop or idle-shutdown line for the team or the operator between 13:05 and 15:08 (`grep -a` over lines 907560-916265, no match) | REQ-004 | The design makes every one of those places answer `error` for an open failure, so REQ-004 holds whichever produced it; implementation reproduces it in `/mobile` first (design-spec Guidance) and records which place it was | Narrowed; reproduction in implementation |
| U-002 | Unknown | How many rows the desktop shows for Codex's three frames today | UC-002 current behavior | Read: `handleError` pushes one segment per terminal frame (`agentStatusHandler.ts:152-167`), so three rows; the design removes rows for turn-terminal errors, so the count no longer matters; API/E2E takes the before screenshot | Closed by design |
| U-003 | Unknown | Per runtime, whether the runtime still holds the failed turn's request and tool results when it continues | REQ-006 | DEC-013: the continue notice always quotes the failed turn's request, read from the run's raw traces; the user trace stays after a native rollback (`memory-manager.ts:204` appends it; `llm-request-recovery.ts` `restore` resets only the working context and appends an `llm_request_recovery` trace) | Closed by decision |
| R-001 | Risk | The agent decides whether an action already happened; the platform cannot know which tool calls are irreversible | REQ-006 states what the platform guarantees | Stated to the user (DEC-002) | Accepted |

## Architecture Investigation Findings

All `Read` unless marked. Line numbers on base `211d405d3e` (the worktree).

| Area | Finding | Source |
| --- | --- | --- |
| Turn lifecycle and status | One per-run `AgentTurnLifecycleState` (held by `AgentRun`, `agent-run.ts:66`) decides status; `LifecycleStatusEventTransformer` (last pipeline stage, `default-agent-run-event-pipeline.ts:32-34`) emits `AGENT_STATUS` from it. A `TURN_TERMINAL` error ends its turn and sets `error`; a new turn sets `running` | `agent-turn-lifecycle-state.ts:94,254-261,322-337`; `agent-run-error-evidence.ts` |
| Error shapes per runtime | Codex: three turn-terminal `ERROR`s per used-up limit (PRB-001), `error_kind: usage_limit` on the converter's; Claude/AGY/ACP: turn-terminal `ERROR`, later `ERROR_CLASSIFIED {turn_id, error_kind}`; native AutoByteus: a turn-diagnostic `ERROR` then `ASSISTANT_COMPLETE` with `is_error: true` and the message as content; runtime-global terminal `ERROR` (ACP session, follower) has no turn | `codex-turn-event-converter.ts:78`, `late-usage-limit-classification.ts`, `llm-phase.ts:311-341`, `stream-event-payload-assistant.ts:16,27`, `acp-agent-session.ts:439`, `agent-run-follower.ts:177` |
| Published events go through the pipeline | `AgentRun.publishEvent` → `publishSourceEvents` | `agent-run.ts:231-235` |
| Per-run resources | `AgentRunResourceManager.attach` attaches the memory recorder, then the stream sequence (which asks `whenPersisted` at a turn end), then the work journal, for every AgentRun (standalone, member, unit) | `agent-run-resource-manager.ts:66-100`; `process-run-supervisor.ts:165` |
| Memory recorder | Records external runtimes only; native writes its own traces | `agent-run-memory-recorder.ts:117-120` |
| Stream snapshot | Frames of a turn are buffered until the turn ends and `whenPersisted` resolves; after that the snapshot reads the stored history. A failure that is not stored by then is lost from every later snapshot | `agent-stream-sequence.ts:89-118,143-147` |
| History | `LocalMemoryRunViewProjectionProvider.readHistory` → `buildHistoricalReplayEvents` → `historyRunEvents` opens/closes each stored turn | `local-memory-run-view-projection-provider.ts:26-35`; `history-run-events.ts:14-104` |
| Status of a run that is not live | `offline` in the projection service and in every member/unit handle and snapshot (census in the design) | `agent-run-status-projection-service.ts:53-98`; grep `status: "offline"` |
| Switching a live agent | `StandaloneAgentRunRoot.switchAgentRuntime` and `RootTeamRun.switchAgentRuntime` (→ `TeamMemberRuntimeSwitch.run`) run in the root's gate: checks (still on the `from` launch, no pending switch), quiet stop, commit of the pending switch, then post the request's notice. Request type requires a `RuntimeSwitchCause`; the stored pending switch already allows no cause ("absent for a person's switch"), whose marker is "Model changed from X to Y." | `standalone-agent-run-root.ts:187-218`; `root-team-run.ts:387-390`; `team-member-runtime-switch.ts:30-59`; `agent-run-metadata-types.ts:54-59`; `runtime-switch.ts:47-57` |
| Live root lookup | `RunRuntimeSwitcher` finds the live root holding an agent (`placeOf` + `liveRoot`; an Org container claims no unit, units are roots) | `run-runtime-switcher.ts`; `run-events-composition.ts:121-126` |
| Settings on a live run | Refused: "Stop it, reopen Settings, and try again." | `standalone-stopped-run-selection-updater.ts:116-121` |
| Continue notice | Model Routing's continue: SYSTEM `AgentInputUserMessage` with `present_as_notice`, a `message_id`, suppression key; posted with `presentAsNoticePostOptions` | `usage-limit-switch-listener.ts:43,119-132`; `post-as-notice.ts` |
| Restore before a message | Team: `restoreForInput` after closed-Task and restore admission; Org: `restoreForInput`; standalone: `resolveCommandReadyAgentRun` | `agent-team-stream-handler.ts:164-183,229-244`; `agent-org-stream-handler.ts:152-184`; `agent-run-command-coordinator.ts:147` |
| Choices for the picker | `availableAgentRuntimes` (GraphQL) lists the node's runtimes and models with `blocked {until, by}`; `FallbackChooser.fallbackLaunch(agentDefinitionId, withNodeFallback)` picks history, then the node fallback, with no router; the chooser is built at every start | `available-agent-runtimes-report.ts:8-20`; `fallback-chooser.ts:131-139`; `build-studio-server.ts:334` |
| Contracts packages | Member conversations reach team/org views as presentation messages (`autobyteus-agent-presentation-contracts`), client commands as `autobyteus-team-stream-contracts` and `autobyteus-collaboration-stream-contracts` messages | `agent-presentation-message-dtos.ts:156-163`; `team-stream-client-message.ts:10`; `agent-org-stream-handler.ts:3-8` |
| Files over the size limit | `agent-stream-handler.ts` 538, `root-team-run.ts` 538, `process-run-supervisor.ts` 511 lines: the change adds no logic to them | `wc -l` |
| Native input on a failed first call (RI-5, 2026-12-10) | `LlmRequestAssembler` captures the recovery snapshot (`llm-request-assembler.ts:71`, via `captureRecoverySnapshot`) BEFORE it appends the turn's new user message (`appendWorkingContextUserMessage`, same method), and `LlmPhase.settleFailed` restores it (`llm-phase.ts:324-326`): the input leaves the working context; the raw trace keeps it. With RI-5's one-sentence continue, the design keeps the turn's accepted input on a failed call (only the call's output rolls back); retries that re-assemble must not append it twice | `llm-request-assembler.ts:60-90`, `llm-phase.ts:311-341`, `memory/llm-request-recovery.ts` |
| Input preface on rows (SR-004) | `combinePreface` (`agent-run-input-preface-dispatch.ts:21-45`) keeps the preface text, sender, original content and `record_as_notice` in `platform_input_preface` metadata (`autobyteus-ts/src/agent/message/platform-input-preface-metadata.ts`); the hand-over has `recordAsNotice: false` and presentation = the marker text (`runtime-handover-notice-service.ts:76-82`); `inputRowEvents` publishes the row, then the preface's presentation as a notice (`agent-run-input-rows.ts:35-68`); external runtimes' user traces are written from the row event (`runtime-memory-event-accumulator.ts:79-113`); native writes its own (`memory-ingest-input-processor.ts:74-90`). The hand-over text is stored nowhere today | `agent-run-input-rows.ts`, `memory-ingest-input-processor.ts`, `runtime-memory-event-accumulator.ts` |
| Native error answer and alternation (SR-004) | A failed native call's error response is not ingested into the working context (`agent-turn-runner.ts:277-284`, processors skipped on `isError`); no provider-alternation merge found (`grep consecutive` in llm/memory/agent) | `agent-turn-runner.ts`, `llm/utils/messages.ts` |
| Memory directory readers | No strict file manifest in an agent's memory directory; memory sync exports every file | `memory-sync/source/local-memory-export-scanner.ts:55-80`; `root-run-package-current-validator.ts` validates root packages only |
| Failure record in raw traces (SR-009, 2026-12-11, base `47653034fd`) | `TURN_FAILED` is decided on the server for every runtime (`agent-turn-failures.ts`), including the native runtime's error answer and the later usage-limit classification. The native runtime writes no failure today: its error answer is not ingested (`llm-response-pipeline.ts:38`); it writes `llm_request_recovery` on the rollback before it notifies the error (`llm-phase.ts` failure path; `llm-request-recovery.ts:97`). The server already writes into every runtime's file (`runtime-switch-recorder.ts`: marker and rotation). Native store operations are synchronous and its rewrites re-read the file and remove by id (`run-memory-file-store.ts:334-415`); compaction selects by working-context message ids (`accepted-compaction-committer.ts:26`). The accumulator flushes a turn's open segments at `TURN_COMPLETED` (`runtime-memory-event-accumulator.ts:203-213`) and records continue notices by sender (`:30-45,284-301`); native records them with their sender (`memory-ingest-input-processor.ts:72`). Model Routing's no-fallback notice is published with no turn (`run-events-composition.ts:143`, `run-notice-publication.ts`), and the accumulator records a notice with no turn only while a turn is active (`:288`). The replay reads archives and the active file (`getChatRawTraceSnapshot`) and branches by type (`raw-trace-to-historical-replay-events.ts:220-270`). Readers by type: replay, `runtime-handover-reader.ts:8,26`, `agent-conversation-activity-inspector.ts:73-75`, `recent-raw-trace-selector.ts:12`; the work journal shows an unknown type as "Record (type)" (`non-tool-record-lines.ts:78`) | Read |
| Tail read cost (SR-009) | `/tmp/tailprobe2.mjs` over this node's 707 `raw_traces_active.jsonl`: the last turn record read backwards takes 0.56 ms median, 1.94 ms p99, 4.81 ms max per file; at most 64 KB read; 430 ms for all 707. `/tmp/tailprobe.mjs`: the largest file (30.2 MB, 590 records) takes 160 ms to parse whole, and a scan of its whole last turn (103 records, 8 MB) takes 120 ms. So the reader stops at the latest turn's own conversation records | Measured |

## Requirement Implications

- The documented "stops in Error with the runtime's message" holds only for a client connected at that moment; a later client, a reload or the phone sees no error and a completed-looking turn (PRB-001/002). This is the first problem's cause, and it is the same with Model Routing off or on (on adds a marker only when it switches).
- Codex sends three errors per failure, so "one error per failed turn" is a real requirement (the user's view 1), not only a persistence question.
- Continue cannot rely on the runtime still holding the request (native drops it; others unknown), and must never replay the request as a new instruction (irreversible actions).

## Notes For Architecture Design

- Map UC-001..UC-010 onto: the failure record's store and replay, the status for live and non-live runs (standalone, Team member, Org unit), the Continue command on both roots (one owner), the web card on desktop and `/mobile`.
- Keep Model Routing's run event, exhaustion memory and switch exactly as they are (REQ-008); off still publishes nothing.
- Resolve U-001..U-003 before fixing the design.
