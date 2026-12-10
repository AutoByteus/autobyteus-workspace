# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004` (design revised for requirements SR-004: the user's Product review decisions)
- Approved requirements baseline: `requirements-doc.md` at SR-004 (SR-001/SR-002 approved by the Solution Designer within the direction, user informed; SR-004 the user's own decisions in the Product review and in the Solution Designer's conversation, 2026-12-10)
- Behavior-defining supplement: the Product Team's approved `ui-ux-spec.md`, `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (design `0ac618ab`), the normative UI; its Implementation Fidelity Boundary says which visible details are normative (the card, buttons, form, status, the rows' texts and order) and that notice rows follow the product's current row
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task does not ask for it; no contract decision meets the Needs-user criteria: the data change is additive, no migration, no deletion)
- Design status: `Ready`
- Canonical investigation notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md` (section "Architecture Investigation Findings")
- Authorities read (design reading gate, 2026-12-10): `references/design-principles.md` (whole), `/DESIGN.md` (whole; Mandatory Design Rules 7, 9, 13 apply), `docs/design-cases.md` (cases 34 and 41: conversation-view rule changes and snapshot folds), `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2 (answered under Persisted Data)
- Project design-principle conflicts: none

Changed intended behavior requires renewed approval before affected design is authoritative.

## Current-State Read

A run's turn that fails without an answer (Codex's usage limit in the user's case) is visible only as live `ERROR` frames to clients connected at that moment: three of them for Codex (PRB-001), one row each in the web (`agentStatusHandler.ts:152-167`). Nothing stores it. When the turn ends, the stream sequence waits for the turn's records to be persisted and from then on serves the turn from stored history (`agent-stream-sequence.ts:113-118`), which holds the input and no error, so every later client, reload, phone and restarted server sees a completed-looking turn (PRB-001/PRB-002). The status of a run that is not live is `offline` ("Stopped") everywhere it is answered (Status census below), with nothing recording that its last turn failed.

To continue, the user types a message. A runtime switch is possible only through Settings on a stopped run (`standalone-stopped-run-selection-updater.ts:116-121`); live roots can already switch an agent in their gate and post a continue notice, but only for Model Routing's automatic switch (`standalone-agent-run-root.ts:187-218`, `team-member-runtime-switch.ts:30-59`), whose request type requires an automatic cause.

The owners that exist and are healthy for this change: `AgentTurnLifecycleState` decides each turn's end and the run's status (`agent-turn-lifecycle-state.ts`); `AgentRunResourceManager` attaches per-run recorders in order (`agent-run-resource-manager.ts:66-100`); the history provider turns stored traces into the run's own events (`history-run-events.ts`); the roots own switching and posting in their gates; the three view streams own admission and restore before input.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: about 45 files across the server (pipeline, a new turn-failure area, resources, history, streams, roots' switch request, GraphQL), three contracts packages, and the web (streaming handlers, a card and picker, three streaming services); docs.
- Architectural risk: `High`
- Risk rationale: a new stored record per run and its readers (history, status); new wire messages on three streams and the presentation contract; a change to turn-end rendering in the web that every runtime's turn shape passes through (regression lesson: autobyteus-681); a concurrency guarantee (one continue per failure across clients); a changed switch request shared with Model Routing.
- Escalation trigger: a status-census site that cannot know its agent's memory directory; a runtime whose failure does not match one of the three shapes in DS-002; native `ASSISTANT_COMPLETE` without its turn id or `is_error`; any change needed to Model Routing's behavior. Each goes back to the Solution Designer as a Design Impact. SR-004: a provider that refuses two adjacent user messages where merging them would change their meaning; a writer of an input trace that cannot see the input's metadata.

## Architecture Investigation Evidence

See the investigation notes, "Architecture Investigation Findings" (every row has its source). Key ones for decisions:

| Source | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `agent-stream-sequence.ts:113-118` | a turn's frames are dropped once it ends and `whenPersisted` resolves | the failure is stored before the turn end is confirmed (ordering in DS-002) | — |
| Code | `agent-run-resource-manager.ts:88-95` | memory recorder before stream sequence; sequence gets `whenPersisted` from the recorder | the failure recorder attaches before the sequence; `whenPersisted` covers both | — |
| Code | `agent-run.ts:231-235`, `default-agent-run-event-pipeline.ts:32-34` | published events go through the pipeline; lifecycle transformer is the last stage | TURN_FAILED is derived by the lifecycle state, in the pipeline | — |
| Code | `llm-phase.ts:311-341`, `stream-event-payload-assistant.ts:16,27` | native failure = diagnostic `ERROR` + `ASSISTANT_COMPLETE {is_error: true}` | third failure shape in DS-002 | implementation confirms the run event payload keeps `is_error` and the turn id (escalation trigger) |
| Code | `run-runtime-switcher.ts`, `standalone-agent-run-root.ts:193`, `team-member-runtime-switch.ts:30` | live roots switch in their gate, then post the request's notice | the in-place switch reuses this primitive with a nullable cause | — |
| Code | `agent-run-event-message-mapper.ts:180-185` | an unknown run event becomes an `ERROR UNKNOWN_AGENT_RUN_EVENT` frame | TURN_FAILED is mapped explicitly | — |
| Probe | PRB-001, PRB-002 | reproduce the gap on a built server | the start of implementation | — |

## Intended Change

1. **One failure per failed turn.** The run's turn lifecycle state decides that a turn failed (first turn-terminal error, a runtime-global error during an active turn, or the native error answer) and emits one `TURN_FAILED` run event for it, before the event that ends the turn; a later usage-limit classification re-emits it with the kind.
2. **Stored with the run.** A per-run recorder appends each `TURN_FAILED` to `<memoryDir>/turn_failures.jsonl`, and a `closed` record when the next turn starts. History replays each failure at the end of its turn; a run that is not live reads `error` while its latest failure is open.
3. **One card.** The web shows one failure card per failed turn, from `TURN_FAILED`; turn-terminal `ERROR` frames no longer add rows.
4. **Continue and Switch and continue.** A `CONTINUE_TURN` command on each view stream (agent, team, org) restores the run like a message, then one owner claims the open failure, optionally switches the agent in place (a person's switch through the roots' existing switch primitive), and posts the continue notice "Continue the task where it was left off." (SR-004).
5. **The full message.** A row whose input carried the hand-over keeps it as `preface` (live and stored), and the web shows it under "Show the full message" (REQ-011).
6. **The native runtime keeps a failed call's accepted input**, so the one-sentence continue works on every runtime (REQ-006).

## Change Scope (Mandatory)

- In scope: UC-001..UC-007, UC-009, UC-011..UC-015, the card in UC-008, the Continue removal in UC-010. Areas: server run-event pipeline (lifecycle status), a new `agent-execution/turn-failures/` area, per-run resources, history projection, status answers for agents that are not live, the three view streams' command handling, the live-root switch request (nullable cause, renamed in-place switch), GraphQL suggestion query, contracts packages, web streaming fold, conversation card and picker, run continuation action, docs.
- Derived consumers of changed structures: the run event stream (TURN_FAILED) → stream mapper, stream sequence, presentation adapter/projector, memory recorder (ignores it), work journal updater (ignores), token usage (ignores), usage-limit detector (ignores), application stream projector (not projected: application runs unchanged); `AgentRuntimeSwitchRequest` → standalone root, team member switch, usage-limit switch listener; `turn_failures.jsonl` → history provider, status census, continuation; web `ERROR` handling → AI message segments, event monitor latest row (census in Guidance).
- Deliberately left alone: Model Routing's detector, listener choices, exhaustion memory, switch records; Settings' stopped-run save; the hand-over builder; application-run streams; `RUN_EVENT_INPUT_FAILURE_CODES` and the unsent-input observer (DEC-011); autobyteus-44's key-error guidance.
- Follow-ups: FU-001 (sending agent not told), FU-002 (Continue on peer runs).

## Terminology

Project glossary: `/GLOSSARY.md`. Words this design uses; the ones marked *new* are added to the glossary in this change.

- *Failed turn* (new): a turn that ended with an error and without an answer (DEC-004). Its record is a **turn failure**.
- *Open failure* (new): the run's latest turn failure while no newer turn has started. Continue and Switch are offered only for it; it makes the run's status Error.
- *Continue notice* (existing word, run_events.md R-10): the SYSTEM input shown as a notice that tells an agent to continue. Both Model Routing's and the failed-turn continue notice read the one shared sentence "Continue the task where it was left off." (SR-004, RI-7).
- *Input preface* (existing, `platform_input_preface`): platform text combined in front of an input. Its *shown preface* (new) is the one kept on the input's row and shown under "Show the full message" (REQ-011).
- *In-place runtime switch* (new, replaces "automatic runtime switch" as the name of the primitive): a live root switching one of its agents in its gate (quiet stop, pending switch, continue notice). Automatic when it carries a `RuntimeSwitchCause` (Model Routing), a person's when it carries none.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | backend `ERROR`s → pipeline → live frames only; history has no error (PRB-001) | DS-002 derives one failure; DS-003 stores it; DS-004 replays it; DS-005 status | DS-001, DS-002, DS-003, DS-004, DS-005 |
| UC-002 | Changed | three `ERROR` rows (`agentStatusHandler.ts:152-167`) | one card from TURN_FAILED; terminal `ERROR` adds no row | DS-001, DS-006 |
| UC-003 | Changed | as UC-001 for other runtimes/errors | same spines; native shape in DS-002 | DS-001..DS-006 |
| UC-004 | New | typed message | DS-007 without `switch_to` (after a Settings switch) or with it (UC-013) | DS-007, DS-008 |
| UC-005 | New | typed message | DS-007 without `switch_to` | DS-007 |
| UC-006 | New | — | DS-007: one-sentence continue notice; the agent's own record (session, or the hand-over's journal); platform runs no tool; one continue per failure | DS-007 |
| UC-015 | Changed | the hand-over rides on the next typed message and is shown nowhere | DS-009: the input's `preface` stored with its user trace and shown under "Show the full message" | DS-009 |
| UC-007 | Changed | `offline` when not live | DS-005 | DS-005 |
| UC-008 | Changed (card) | Model Routing switch, error live only | DS-001..DS-004 unchanged path for Model Routing; its continue turn closes the failure (DS-003) | DS-002, DS-003 |
| UC-009 | Changed | R-18 notice | card with Continue/Switch (failure stays open: R-18 notice is a published notice, no new turn: `run-notice-publication.ts:12-18`) | DS-002..DS-008 |
| UC-010 | Passing through (Continue removal new) | message runs | TURN_STARTED closes the open failure (DS-003); card loses buttons (DS-006 rule) | DS-003, DS-006 |
| UC-011 | New | — | claim in DS-007 | DS-007 |
| UC-012 | New | — | the continue turn's failure is a new failure (DS-002) | DS-002 |
| UC-013 | New | Settings only, stopped runs | DS-008 picker → DS-007 with `switch_to` | DS-007, DS-008 |
| UC-014 | New | — | DS-008 empty state | DS-008 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/prb-001-*`, `probes/prb-002-*` | reproductions on a built server | REQ-001, REQ-002, REQ-004; AC-001..AC-003 | implementation starts from them failing | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (bug fix plus feature)
- Current design issue found: `Yes`
- Structural triggers that fire:
  - *Several kinds or forms* (P1): three failure shapes (DS-002), three subject kinds (standalone, member, unit) and three view streams. Response: one deriving owner (`AgentTurnFailures`) for all shapes; one continuation owner for all streams; each stream keeps only its own admission/restore (existing).
  - *Data contract* (P3): new run event, stored record, two wire messages, a GraphQL query. Response: Data Contract section, validated.
  - *Persisted-data transition* (P4): new file; decision `Directly Usable — No Migration`.
  - *Capability-area reuse* (P7): status, persistence, streaming, switching. Response: reuse table.
  - *Ownership overlap* (P10): "turn ended by error" (lifecycle state vs a new owner); "status of a not-live agent" (nine sites); "live root of an agent" (switcher vs continuation). Response: overlap check.
  - *Vocabulary drift* (P9): "automatic" switch primitive used for a person's switch. Response: rename to in-place (see Removal plan).
  - *Hidden dependency* (P13): the GraphQL suggestion resolver reaches the chooser through a startup binding, like `findAvailableAgentRuntimesService()` (`run-events-composition.ts:106`). Response: bound in `startSwitching` (called at every start, `build-studio-server.ts:334`, before the server listens); a missing binding throws at the call (no fallback).
  - *Responsibility overload* (P15): `agent-stream-handler.ts` (538), `root-team-run.ts` (538), `process-run-supervisor.ts` (511) are over 500 lines. Response: the command logic goes into new files; the first gets a two-line dispatch, the third one constructor argument, the second nothing (deviation below).
- Deliberate deviations:
  - `agent-stream-handler.ts` and `process-run-supervisor.ts` grow by 1–3 lines (a dispatch to the new handler file; passing the recorder to the resource manager). Following the rule would mean splitting both files here; the lines carry no logic, so the file's concerns do not grow. Their size stays an existing follow-up-level debt.
  - The failure log stores `closed`, a fact also visible in raw traces (a newer turn exists). Reading raw traces per row in run lists (Status census) costs a full trace read per run; `closed` is the failure's own lifecycle state, written by its one owner.
- Root cause classification: `Missing Invariant` (a turn's failure is not part of the run's record, so every reader after the live moment loses it) plus `Legacy Or Compatibility Pressure`-free naming fix (the switch primitive's name).
- Refactor needed now: `Yes`, bounded: the switch request's cause becomes nullable and the primitive is renamed; `RunRuntimeSwitcher` becomes `LiveAgentRoots` with a post method.
- Evidence: Current-State Read.
- Design response: Intended Change.
- Intentional deferrals: FU-001, FU-002.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; the wire messages are also written into `agent_websocket_streaming_protocol.md` and the contracts packages.
- Shown to the user: summarized in the Solution Designer's message of 2026-12-10 (the result of this round); no answer needed.

| Record / Message | Stored Where / Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Run event `TURN_FAILED` | in-process run event stream | `turn_id` | the failed turn | `AgentTurnFailures` via `LifecycleStatusEventTransformer` | recorder, mapper, presentation adapter, lifecycle state (status) |
| | | `code` | the source error's code (e.g. `CODEX_TURN_FAILED`) | same | recorder; web card (removes the turn's same-code error rows) |
| | | `message` | the source error's message, as on the wire today (QR-001) | same | card; continue notice |
| | | `error_kind` | `"usage_limit"` or `null` | same (from the error, or a later `ERROR_CLASSIFIED`) | card text (REQ-003), recorder |
| | | `runtime_kind`, `llm_model_identifier` | the launch the turn failed on (run context at that moment) | same | card (reset lookup, runtime name); continuation (`from` of a switch, R-12) |
| | | `occurredAt` (event stamp) | when | delivery stamp | card position; recorder `occurredAt` |
| Agent stream / presentation frame `TURN_FAILED` | server → web (agent stream, team/org presentation messages) | `turn_id, code, message, error_kind, runtime_kind, llm_model_identifier, occurred_at` | as above | mapper / projector | web `handleTurnFailed` |
| Line `failure` in `turn_failures.jsonl` | `<run memoryDir>/turn_failures.jsonl` | `record: "failure"`, `turnId`, `occurredAt` (ISO), `code`, `message`, `errorKind`, `runtimeKind`, `llmModelIdentifier` | one TURN_FAILED; a later line for the same `turnId` replaces it (classification) | `TurnFailureRecorder` | `TurnFailureLog.read` → history, status, continuation |
| Line `closed` | same file | `record: "closed"`, `turnId` | the open failure of `turnId` ended: a newer turn started | `TurnFailureRecorder` | `TurnFailureLog.read` (open = latest failure without `closed`) |
| Client message `CONTINUE_TURN` | web → server: agent stream (`ClientMessageType`), team stream (`team-stream-client-message.ts`), org stream (`root-execution-view-dtos.ts`) | `agent_run_id` (team/org only; the agent stream's run is its own), `turn_id`, `switch_to: {runtime_kind, llm_model_identifier} \| null` | continue that failed turn, optionally after switching | web `continueFailedTurn` | stream handlers → `FailedTurnContinuation` |
| Refusal | existing error frame of each stream (`createErrorMessage` / team `errorMessage` / org outcome) | `code`: `TURN_NOT_CONTINUABLE` (no open failure for that turn), `TURN_ALREADY_CONTINUING`, `TURN_SWITCH_REFUSED`, `TURN_ALREADY_SWITCHED`; `message`; `agent_run_id` | why nothing changed | stream handler from the continuation outcome | web card (refusal text, pending ends) |
| Row payloads `USER_MESSAGE`, `SYSTEM_TASK_NOTIFICATION` (run event, agent stream frame, presentation DTO) | server → web | `preface` (optional string) | the hand-over text the agent read in front of this input (REQ-011); absent otherwise | `inputRowEvents` (live), `historyRunEvents` (replay) | web `UserMessage`, `SystemTaskNotificationSegment` |
| Raw trace `user` / `system_task_notification` | `<memoryDir>/raw_traces_*.jsonl` | `preface` (optional string) | same | `RuntimeMemoryEventAccumulator` (external), `MemoryIngestInputProcessor` (native) | replay |
| GraphQL `fallbackLaunchSuggestion(agentDefinitionId, failedRuntimeKind, failedLlmModelIdentifier)` | web → server | returns `{runtimeKind, llmModelIdentifier} \| null` | REQ-010 | resolver over `FallbackChooser.fallbackLaunch(id, true)`; `null` when it is the failed launch | picker |

Removed from the earlier draft for lack of a reader: `details`, provider fields (the card shows the message), a stored reset time (DEC-010), a `continuedAt` field (the claim is in memory; `closed` ends it).

- Identities and relationships: a failure is identified by `(run, turnId)`; the file belongs to the run's memory directory, so standalone runs, Team members and Org units are covered by one rule. `closed.turnId` refers to the failure it closes. At most one failure is open per run.
- Invariants and lifecycle: `failure` appended (open) → optional replacement `failure` (classification) → `closed` appended when a turn with another id starts. A claim (in memory, by `TurnFailureLog`) sits between open and closed while a continue is in flight; it is released on refusal or a not-accepted post, and dropped with `closed`. A malformed line is skipped with a warning naming the run (DESIGN rule 7); the rest of the file is read.
- Examples:

```jsonl
{"record":"failure","turnId":"turn_8f2","occurredAt":"2026-12-09T13:05:25.120Z","code":"CODEX_TURN_FAILED","message":"You've hit your usage limit. Try again later.","errorKind":"usage_limit","runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-5.5"}
{"record":"closed","turnId":"turn_8f2"}
{"record":"failure","turnId":"turn_c41","occurredAt":"2026-12-09T15:08:46.002Z","code":"CLAUDE_TURN_FAILED","message":"Claude AI usage limit reached","errorKind":null,"runtimeKind":"claude_agent_sdk","llmModelIdentifier":"opus"}
{"record":"failure","turnId":"turn_c41","occurredAt":"2026-12-09T15:08:46.002Z","code":"CLAUDE_TURN_FAILED","message":"Claude AI usage limit reached","errorKind":"usage_limit","runtimeKind":"claude_agent_sdk","llmModelIdentifier":"opus"}
```
The second failure is open (no `closed`), late-classified. `CONTINUE_TURN` on the team stream:
```json
{"type":"CONTINUE_TURN","payload":{"agent_run_id":"computer_use_operator_3ac5…","turn_id":"turn_c41","switch_to":{"runtime_kind":"codex_app_server","llm_model_identifier":"gpt-5.5"}}}
```

### Data Contract Validation

| UC ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001/002 | Codex limit: first terminal `ERROR` | lifecycle per-turn state | TURN_FAILED (before the ERROR); `failure` line | Yes |
| UC-001 | later client / reload / restart | `turn_failures.jsonl` + traces | — | Yes: history places TURN_FAILED at its turn |
| UC-002 | second and third Codex errors | turn already failed | nothing (`usage_limit` already set) | Yes |
| UC-003 | native: diagnostic `ERROR` then `ASSISTANT_COMPLETE is_error` | last diagnostic of the turn | TURN_FAILED with that code/message | Yes |
| UC-003 | runtime-global error during an active turn | active turn id | TURN_FAILED for it | Yes |
| UC-007 | stopped run, list row | latest failure, `closed` | — | Yes: open → `error` |
| UC-004/005 | Continue | open failure, claim; failed turn's request from traces | notice posted; on TURN_STARTED `closed` | Yes |
| UC-011 | second click (claimed) | claim | refusal `TURN_ALREADY_CONTINUING` | Yes |
| UC-010 | typed message | TURN_STARTED | `closed` | Yes |
| UC-012 | continue turn fails | new turn | new `failure` | Yes |
| UC-013 | Switch and continue | failure `runtimeKind/llmModelIdentifier` (= `from`) | pending switch (existing), notice | Yes |
| UC-013 | run already switched meanwhile | R-12 check | refusal `TURN_ALREADY_SWITCHED` | Yes |
| UC-014 | picker | `availableAgentRuntimes` (blocked), suggestion | — | Yes |
| UC-008 | Model Routing switch | its continue turn's TURN_STARTED | `closed` | Yes |
| QR-003 | old run without file | absent file | — | Yes: no failures, status as today |

- Checks run: PRB-001/PRB-002 output (`probes/*-output.json`) gave the real Codex error codes and messages used in the examples and the three-error shape; `history-run-events.ts` read to place the replayed event before `closeTurn`. No prototype of the new file was run: it is an append-only JSONL beside existing JSONL files of the same directory, read by one owner; the implementation's first unit test is its fold.
- Contract changes the validation caused: `runtimeKind/llmModelIdentifier` added (the switch's `from` and the reset lookup need them after a later switch); `closed` added (status of stopped runs in lists); provider detail fields dropped (no reader).

## Persisted Data / State Transition Decision

- Stored subject: a new file per run memory directory, `turn_failures.jsonl`, a few lines per run (one per failed turn).
- Change: additive file; no change to existing records.
- Readers/writers: one writer (`TurnFailureRecorder` through `TurnFailureLog`); readers through `TurnFailureLog` only. Memory sync exports it with the directory (no manifest); deletion of a run removes the directory.
- Data Migration Guideline §2: no schema version field; no renamed or reused field; old runs have no file and read as "no failures" (tolerant reader); no startup gate.
- Decision: `Directly Usable — No Migration` (existing data is not affected; absent = none; QR-003).
- SR-004: raw traces gain an optional `preface` on `user` and `system_task_notification` traces; old traces have none and show no toggle (tolerant reader, no migration).
- Privacy: the stored message is the wire message, already redacted where the backends redact (QR-001); no stack, details or provider payload is stored.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001..UC-003, UC-008, UC-012 | — | backend error event | card in every client | run event pipeline / AgentRun | the failure's path from runtime to the user |
| DS-002 | Bounded Local | UC-001..UC-003, UC-012 | DS-001 at `LifecycleStatusEventTransformer` | one processed event | zero or one TURN_FAILED | `AgentTurnLifecycleState` (`AgentTurnFailures`) | the one-failure-per-turn rule |
| DS-003 | Return-Event | UC-001, UC-007, UC-010 | DS-001 at `AgentRun` event publication | TURN_FAILED / TURN_STARTED | line in the log | `TurnFailureRecorder` | storing before the turn is confirmed |
| DS-004 | Primary | UC-001 | — | client connect / history page | TURN_FAILED frame at its turn | history provider | reload, phone, restart |
| DS-005 | Primary | UC-007 | — | status question for an agent that is not live | `error` / `offline` | `TurnFailureLog.restingStatus` | "not a plain Stopped" |
| DS-006 | Bounded Local | UC-002, UC-010, UC-012 | DS-001 at web fold (`agentStreamMessageProjector`) | TURN_FAILED / ERROR frame | one card, buttons on the latest | web `turnFailureHandler` | one card, live = reload |
| DS-007 | Primary | UC-004..UC-006, UC-011, UC-013 | — | Continue / Switch and continue click | continue turn started | `FailedTurnContinuation` | one continue, safe for irreversible actions |
| DS-008 | Primary | UC-013, UC-014 | — | "Switch model" click | `CONTINUE_TURN` with `switch_to` | web picker | switch without Settings; lists only what can run now (RI-1) |
| DS-009 | Primary | UC-004, UC-008, UC-013, UC-015 | — | an input combined with the hand-over (`combinePreface`) | the row's "Show the full message" (live, reload, phone) | input preface rule | REQ-011 |

## Primary Execution Spine(s)

- DS-001: `Backend (Codex/Claude/AGY/Grok/native) ERROR event → AgentRun.publishSourceEvents → pipeline → LifecycleStatusEventTransformer (DS-002: TURN_FAILED before the ending ERROR) → AgentRun listeners [TurnFailureRecorder (DS-003), AgentStreamSequence] → mapper / presentation projector → view streams → web fold (DS-006) → failure card`
- DS-004: `Agent/Team/Org view connect or history page → LocalMemoryRunViewProjectionProvider.readHistory (traces + TurnFailureLog.read) → historyRunEvents (TURN_FAILED before closing its turn) → mapper → snapshot/history frames → web fold (DS-006)`
- DS-005: `Run list / member row / header status question → owner of that answer (Status census) → TurnFailureLog.restingStatus(memoryDir) → "error" | "offline" → status payload → web status word`
- DS-007: `Card Continue (or picker) → continueFailedTurn (web) → CONTINUE_TURN on the run's view stream → stream handler: same admission and restore as its SEND_MESSAGE → FailedTurnContinuation.continueTurn → TurnFailureLog.claim → [switch_to: LiveAgentRoots.switchAgentRuntime(agentRunId, {from: failure launch, launch, cause: null, notice})] | [LiveAgentRoots.postNotice(agentRunId, notice)] → root gate → AgentRun.postUserMessage → TURN_STARTED → TurnFailureRecorder appends closed`
- DS-008: `Card "Switch model" → TurnFailureSwitchPicker: availableAgentRuntimes query + fallbackLaunchSuggestion query → user picks → DS-007 with switch_to`

## Return Or Event Spine(s)

- DS-003 (at AgentRun event publication): `TURN_FAILED → TurnFailureRecorder.enqueue(TurnFailureLog.appendFailure)`; `TURN_STARTED (turn ≠ open failure) → TurnFailureLog.appendClosed`. The recorder is subscribed before the stream sequence, and DS-002 emits TURN_FAILED before the event that ends the turn, so the write is queued when the sequence asks `whenPersisted` (which now waits for both recorders).
- Refusal return of DS-007: `FailedTurnContinuation outcome → stream handler → error frame (code, agent_run_id) → web card shows the text, pending ends`.

## Bounded Local / Internal Spines

- DS-002, attached at DS-001 `LifecycleStatusEventTransformer` (governing owner `AgentTurnLifecycleState`, which holds `AgentTurnFailures`): `observe(event) → ERROR with TURN_TERMINAL evidence (turn T not failed) → failure(T, code, message, error_kind) | ERROR TURN_DIAGNOSTIC → remember last diagnostic of T | ASSISTANT_COMPLETE is_error (T not failed) → failure(T, last diagnostic or content) | ERROR RUNTIME_GLOBAL with an active turn → failure(active turn) | ERROR_CLASSIFIED usage_limit or a later terminal ERROR with usage_limit for a failed T with null kind → re-emit with usage_limit → status error until the next TURN_STARTED`. Remembered turns are bounded (the last 32, as `usage-limit-detector.ts` `HANDLED_TURNS_PER_RUN`).
- DS-006, attached at DS-001 and DS-004 web fold: `TURN_FAILED → findOrCreateAIMessage(turn) → upsert one turn_failure segment by turn id → remove that message's error segments with the failure's code → markConversationComplete`; `ERROR turn/terminal → terminalize tool segments, complete, no segment`; buttons shown iff the segment's message is the conversation's last turn, the run is not a peer or application run, and no continue is pending.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | A runtime's failure becomes one failure event and reaches every client as one card | backend, AgentRun, turn lifecycle, stream, web fold | AgentRun pipeline | redaction (backends), mapping |
| DS-002 | The turn lifecycle decides once per turn that it failed | turn, error evidence | AgentTurnLifecycleState | error evidence resolver |
| DS-003 | The failure is stored before its turn is confirmed | failure, log | TurnFailureRecorder | file append (TurnFailureLog) |
| DS-004 | History replays the failure at its turn | stored turn, failure | history provider | fold of the log |
| DS-005 | An agent that is not live says Error while its failure is open | status answer | each census owner, rule in TurnFailureLog | memory directory of the agent |
| DS-006 | The web keeps one card per failed turn | AI message, segment | web fold | i18n texts |
| DS-007 | Continue claims the failure, optionally switches, then posts the notice | failure, root, notice | FailedTurnContinuation | notice builder, live-root lookup |
| DS-008 | The picker offers what can run now and a suggestion | runtimes, models | web picker | runtime reading, chooser |

## Spine Actors / Main-Line Nodes

Backend converters; `AgentRun`; `AgentTurnLifecycleState`/`AgentTurnFailures`; `TurnFailureRecorder`; `TurnFailureLog`; `AgentStreamSequence`; `AgentRunEventMessageMapper`; presentation adapter/projector; history provider; stream handlers (agent, team, org); `FailedTurnContinuation`; `LiveAgentRoots`; roots (standalone, team); web fold, card, picker, `continueFailedTurn`.

## Ownership Map

**`AgentTurnLifecycleState`** (`agent-turn-lifecycle-state.ts`) — Now: decides status and turn ends. After:
- Decides: as now, plus (through its `AgentTurnFailures`) whether and when a turn failed and its kind; status `error` on a failure.
- Holds: its ledger (as now); `AgentTurnFailures`: last diagnostic per open turn, failed turns (bounded 32) with their kind.
- Creates: none. Starts: none.
- Publishes to: TURN_FAILED (through `LifecycleStatusEventTransformer`, the pipeline's output).
- Used by: DS-002. Does not own: storing (recorder), rendering (web).

**`TurnFailureLog`** (new, `agent-execution/turn-failures/turn-failure-log.ts`, one per process from the composition root)
- Decides: the fold (latest line per turn; open = latest failure without `closed`); `restingStatus(memoryDir)`; claims (`claim(runId, turnId)` true once while open and unclaimed; `release`).
- Holds or writes: `<memoryDir>/turn_failures.jsonl` (append, per-run serialized); in-memory claims keyed `runId:turnId`.
- Creates/Starts: none.
- Publishes to: none.
- Used by: DS-003, DS-004, DS-005, DS-007. Does not own: when a turn fails (lifecycle state), what the notice says (notice builder).

**`TurnFailureRecorder`** (new, `turn-failure-recorder.ts`) — a run resource like the memory recorder.
- Decides: which run events are written (TURN_FAILED; TURN_STARTED of another turn while one is open).
- Holds: per-run write queue; the open turn id (read once from the log at attach).
- Publishes to: none. Used by: DS-003; `whenPersisted(runId)` for the stream sequence.
- Does not own: the file format (log).

**`FailedTurnContinuation`** (new, `failed-turn-continuation.ts`)
- Decides: the continue sequence: claim → build the notice (`continue-notice.ts`) → switch-and-post or post → release on refusal; maps outcomes to the four refusal codes. (SR-004: it no longer reads the failed turn's request.)
- Holds: none. Publishes to: returns the outcome to the stream handler.
- Used by: DS-007. Does not own: admission/restore (stream handlers), the switch itself (roots), the notice text (`continue-notice.ts`).

**`continue-notice.ts`** (new): builds the SYSTEM `AgentInputUserMessage` with `present_as_notice`, `message_id`, the suppression key and sender `FAILED_TURN_CONTINUE_SENDER_ID = "system.failed_turn_continue"` (new constant in `system-task-notification-senders.ts`), as `usage-limit-switch-listener.ts:120-125` does. Its text is the one shared continue sentence `CONTINUE_TEXT = "Continue the task where it was left off."` (SR-004, RI-5, RI-7), which moves from `usage-limit-switch-listener.ts:43` to `agent-execution/domain/continue-notice-text.ts`, read by both builders. Memory records the notice as a `system_task_notification` from its sender, so the row is in the run's history (reload, phone, restart). After a switch the hand-over preface combines in front of it (`combinePreface`); the agent reads the hand-over, a blank line, the sentence.

**What the chat shows after Continue** (answered to the Product Team, 2026-12-10; RI-5, RI-6, RI-7; the user's "one rule"):
- Continue on the same runtime and model: one notice row, label "Continued after an error" (new key in `SystemTaskNotificationSegment` for `system.failed_turn_continue`), text "Continue the task where it was left off.". No toggle (no preface).
- Switch and continue: two rows, in this order, as after Model Routing's switch today: the runtime switch marker (label "Agent runtime changed"; text "Agent runtime changed from <Runtime> (<model>) to <Runtime> (<model>)." or "Model changed from <model> to <model>.", `runtime-switch.ts:47-57`), then the "Continued after an error" row with a collapsed "Show the full message" (REQ-011).
- One rule for "Show the full message" (REQ-011): a row whose stored input carries a `preface` shows it; expanded: preface, a blank line, the row's text. The three rows: the continue row after a switch, Model Routing's continue row (sender `system.usage_limit`), the user's message after a Settings switch.

**Input preface on the row (new, REQ-011).** Owner of the fact: the input message's platform-preface metadata (`platform_input_preface`, `autobyteus-ts/src/agent/message/platform-input-preface-metadata.ts`), written by `combinePreface`. Rule (one place, `prefaceShownWithInput(preface)` beside `readPlatformInputPreface`): an input carries a shown preface when its preface has `recordAsNotice === false` (the text is not its own row; today only the runtime hand-over) and the input has its own content (`originalContent !== null`); the value is `preface.content`. Readers and writers:
- live: `inputRowEvents` (`agent-run-input-rows.ts:35-68`) adds `preface` to the `USER_MESSAGE` row payload and to the presented-as-notice `SYSTEM_TASK_NOTIFICATION` payload of that input;
- stored, external runtimes: `RuntimeMemoryEventAccumulator` writes the `preface` of those two row events onto the user trace / notice trace it writes from them;
- stored, native: `MemoryIngestInputProcessor` (`memory-ingest-input-processor.ts:74-90`) writes it onto the user trace (or the present-as-notice trace) it already writes;
- `RawTraceItem` gains optional `preface` (serialized `preface`, read back), only on `user` and `system_task_notification` traces;
- replay: `raw-trace-to-historical-replay-events.ts` and `history-run-events.ts` pass it into the same two payloads; the mapper and the team/org presentation adapter and projector pass it through; the web `UserMessage` and `SystemTaskNotificationSegment` hold it and show the toggle.
Not stored twice: the row's own text stays as today; the full text is assembled by the component.

**Native runtime keeps a failed call's accepted input (new, REQ-006).** Now: `LlmRequestAssembler` captures the recovery snapshot (`llm-request-assembler.ts:71`) before it appends the turn's new user message, and `LlmPhase.settleFailed` restores it (`llm-phase.ts:324-326`), so the input leaves the working context. After: the assembler appends the turn's new user message, persists it, and then captures the snapshot, so a restore discards only what the call itself added (tool-protocol repair, partial output). A request-assembly failure also keeps the input. Consequence to handle in the same owner: the next input then follows a user message with no assistant reply in between; the native request rendering must give every provider an accepted message sequence (merge two adjacent user messages into one where a provider requires alternation). The implementation checks each provider formatter with a test of that sequence (escalation trigger if a provider refuses it and merging changes meaning).

**`LiveAgentRoots`** (renamed from `RunRuntimeSwitcher`, `live-agent-roots.ts`) — Now: finds the live root holding an agent and asks it to switch. After: the same lookup serves `switchAgentRuntime` and `postNotice(agentRunId, notice)`. A `LiveAgentRoot` is `{ switchAgentRuntime, postNotice }`; the composition builds it per root kind in `compositions/live-agent-root-of.ts` (standalone: `postAgentUserMessage({message, postOptions: presentAsNoticePostOptions(message)})`; team: `executeAgentCommand(agentRunId, {kind: "post_message", message})`).

**Roots' in-place switch** — Now: `request.cause: RuntimeSwitchCause`. After: `RuntimeSwitchCause | null`; null stores the pending switch without cause (marker "Model changed …", `runtime-switch.ts:47-57`) and the standalone launch source `settings` (`inPlaceSwitchLaunchSource`).

**Stream handlers** (agent, team, org) — After: `CONTINUE_TURN` gets the admission and restore of their `SEND_MESSAGE` (team: `postToMember` checks, `restoreForInput`, `showCurrentMode`; org: `agent-org-stream-handler.ts:152-184`; agent: `resolveCommandReadyAgentRun`), refuse peer rows (DEC-014), then `FailedTurnContinuation.continueTurn`, then send the refusal frame if any. Standalone's logic lives in `continue-turn-command.ts`.

**Status census owners** — After: where each answered `offline` for an agent that is not live, it answers `TurnFailureLog.restingStatus(memoryDir)`: `agent-run-status-projection-service.ts:53-98` (memory dir: metadata's, or `getStandaloneLocation` for the sync list), `configured-agent-execution-handle.ts:128`, `flat-team-agent-execution-handle.ts:64`, `flat-team-execution-manager.ts:385`, `team-leaf-agent-statuses.ts:20`, `stored-team-package-snapshot.ts:15`, `org-view-composition.ts:46`, `agent-stream-members.ts:43`. `run-status-service.ts:51` (`OFFLINE` for an agent nobody answered) is left: it is the answer for a run no root answers, read for peer runs.

**Web** — `turnFailureHandler.ts` (DS-006), `TurnFailureSegment.vue` (card), `TurnFailureSwitchPicker.vue` (DS-008), `continueFailedTurn.ts` (send on the run's stream; pending state by turn id; refusal text).

## Thin Entry Facades / Public Wrappers

| Facade | Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `fallbackLaunchSuggestion` resolver | `FallbackChooser.fallbackLaunch` | GraphQL boundary | which layer to use (the chooser's) |
| `continue-turn-command.ts` | `FailedTurnContinuation` | agent stream's restore + frame | the continue sequence |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Error evidence (`resolveAgentRunErrorEvidence`) | DS-002 | lifecycle state | classify an ERROR | existing one owner | a second classifier |
| Notice builder | DS-007 | continuation | metadata; the shared `CONTINUE_TEXT` | one text for Model Routing's and this continue | text duplicated per owner |
| Input preface rule (`prefaceShownWithInput`) | DS-009 | input rows, recorder, native ingest | which preface is shown with its input | one rule, three writers | the rule repeated per writer |
| Runtime reading (`availableAgentRuntimes`) | DS-008, DS-006 | picker, card | blocked and reset | existing | a second reading |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places Searched | Found | Decision | Why New |
| --- | --- | --- | --- | --- | --- |
| Decide a turn ended by error | `TURN_TERMINAL`, `observeTurnTerminal`, `is_error` | server src | `agent-turn-lifecycle-state.ts:322-337` | Extend | — |
| Store per-run records | `attachToRun`, `whenPersisted`, `ExternalRuntimeMemoryWriter` | server src | memory recorder (external runtimes only), work journal | Create New (recorder beside them) | the memory recorder writes the agent's memory for external runtimes only; a failure is a platform record for every runtime and must stay out of the agent's memory and its readers (search, journal, hand-over) |
| Status of a not-live agent | `status: "offline"`, `lastKnownStatus` | server src | census list | Extend each site with one rule | — |
| Continue message | `CONTINUE_TEXT`, `presentAsNotice` | server src | `usage-limit-switch-listener.ts:43,119-132`, `post-as-notice.ts` | Reuse metadata/options; own text | Model Routing's text stays (REQ-008) |
| Switch a live agent | `switchAgentRuntime`, `placeOf` | server src | `run-runtime-switcher.ts`, roots | Extend (nullable cause, post) | — |
| Choices and suggestion | `blocked`, `fallbackLaunch`, `availableAgentRuntimes` | server, web | report, chooser, web query | Reuse; one new query | — |
| Error card UI | `ErrorSegment`, `type === 'error'` | web components | `ErrorSegment.vue` | Create `TurnFailureSegment.vue` with ErrorSegment's styles | buttons, guidance, picker |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Meaning Everywhere? |
| --- | --- | --- | --- |
| run event | `TURN_FAILED` | Yes | Yes (beside `TURN_COMPLETED`, `TURN_INTERRUPTED`) |
| stored file | `turn_failures.jsonl` | Yes | Yes |
| command | `CONTINUE_TURN` | Yes | Yes |
| primitive | in-place runtime switch | Yes | replaces "automatic" for the primitive; Model Routing's choice stays "automatic switch" |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | "A turn ended by an error" | `AgentTurnLifecycleState` (status, turn end); a new recorder could also decide it from ERRORs | One owner | lifecycle state; the recorder only stores TURN_FAILED | recorder reads events, decides nothing about failure |
| 1 | "Which errors are terminal" | `resolveAgentRunErrorEvidence` | One owner | reused | — |
| 1 | Not-live agent status | nine sites | One rule | `TurnFailureLog.restingStatus`; sites call it | each site's literal `offline` becomes the call |
| 1 | Live root lookup for an agent | `RunRuntimeSwitcher` and the continuation | One owner | `LiveAgentRoots` | continuation uses it |
| 1 | Continue notice text | listener's `CONTINUE_TEXT`, new builder | Separate owners | Model Routing's text is preserved behavior (REQ-008, `usage-limit-switch-listener.ts:43`); ours adds the error and request (REQ-006). A change to Model Routing's wording must not change ours | none |
| 1 | One continue per failure | stream dedupe (`agent-run-command-registry.ts:30-37`, by message id, standalone only), the claim | One owner | the claim in `TurnFailureLog` | the continue uses a fresh message id |
| 1 | Reset time | Model Routing's `noFallbackText` (UTC text), card (local time) | Separate owners | different readers and formats (DEC-006 local time); both read `blocked.until` from the one reading | none |
| 2 | re-check of the two "separate" verdicts | — | unchanged | reasons cite code | — |

## Ownership Boundaries / Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| `TurnFailureLog` | file format, fold, claims | recorder, history provider, census sites, continuation | reading `turn_failures.jsonl` elsewhere |
| `FailedTurnContinuation` | claim, notice, switch/post order | three stream handlers | a handler posting a notice or claiming itself |
| `LiveAgentRoots` | root lookup per kind | continuation, usage-limit listener | calling a root's internals (`memberSwitch`, handles) |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `agent-execution/events/processors/lifecycle-status/*` | `agent-execution/domain/agent-run-event.ts`, `agent-run-error-evidence.ts` | DS-002 | Allowed |
| `agent-execution/turn-failures/*` | `agent-execution/domain/*`, `agent-memory/services/agent-memory-service.ts` (turn traces), `agent-collaboration/execution/services/live-agent-roots.ts` (types) | DS-003, DS-007 | Allowed |
| `agent-execution/services/agent-run-resource-manager.ts` | `agent-execution/turn-failures/turn-failure-recorder.ts` (type) | DS-003 | Allowed |
| `run-history/projection/providers/local-memory-run-view-projection-provider.ts` | `agent-execution/turn-failures/turn-failure-log.ts` | DS-004 | Allowed (run-history already depends on agent-execution, e.g. `history-run-events.ts:1`) |
| census sites (agent-team-execution, agent-collaboration, agent-org-execution, services/agent-streaming) | `turn-failure-log.ts` | DS-005 | Allowed |
| `services/agent-streaming/*` | `agent-execution/turn-failures/failed-turn-continuation.ts` | DS-007 | Allowed |
| `compositions/*` | all above | wiring | Allowed |
| `agent-execution/turn-failures/*` | `services/agent-streaming/*`, `agent-team-execution/*`, `standalone-agent-run-root/*` | — | Forbidden (roots reached only through `LiveAgentRoot`) |
| `agent-collaboration/execution/services/live-agent-roots.ts` | root implementations | — | Forbidden (the composition adapts them) |

Before handing implementation back, the implementer compares the base and branch module graphs (madge or the AST script used in autobyteus-80) for these edges; a new two-way module pair is a Design Impact.

| Contract | Owner | Importers | Spine |
| --- | --- | --- | --- |
| `AgentRunEventType.TURN_FAILED` and its payload type | `agent-run-event.ts` (+ `turn-failure-payload.ts` in domain) | lifecycle, recorder, mapper, presentation adapter, history | DS-001..DS-004 |
| `TurnFailure` record type | `turn-failure-log.ts` | recorder, history provider, continuation | DS-003..DS-007 |
| `LiveAgentRoot` | `live-agent-roots.ts` | composition adapter, continuation, listener | DS-007 |
| Presentation `TURN_FAILED` DTO | `autobyteus-agent-presentation-contracts` | server projector, web | DS-001 |
| `CONTINUE_TURN` client messages | `autobyteus-team-stream-contracts`, `autobyteus-collaboration-stream-contracts`, server `models.ts` / web `agentCommandTypes.ts` | handlers, web | DS-007 |

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape |
| --- | --- | --- | --- |
| `TurnFailureLog.read(memoryDir)` / `appendFailure(memoryDir, f)` / `appendClosed(memoryDir, turnId)` / `restingStatus(memoryDir)` / `claim(runId, memoryDir, turnId)` / `release(runId, turnId)` | one run's failures | store and rules | memory dir (+ run id for claims) |
| `FailedTurnContinuation.continueTurn({agentRunId, memoryDir, turnId, switchTo})` | one agent run | continue | agent run id + turn id |
| `LiveAgentRoots.switchAgentRuntime(agentRunId, request)`, `postNotice(agentRunId, notice)` | the agent's live root | act in its gate | agent run id |
| `CONTINUE_TURN` | agent run in the stream's view | command | `agent_run_id` (team/org) + `turn_id` |
| `fallbackLaunchSuggestion(agentDefinitionId, failedRuntimeKind, failedLlmModelIdentifier)` | an agent definition | suggestion | definition id |

`LiveAgentRoot` adds a translation per root kind (two implementations), so it is not an empty indirection. Where the stream handler gets `memoryDir`: agent stream from the restored run's config; team/org from the restored root's member handle (the same place the census reads it).

## Subsystem / Capability-Area Allocation

| Area | Owns | Decision |
| --- | --- | --- |
| `agent-execution/events/processors/lifecycle-status` | turn failure decision | Extend |
| `agent-execution/turn-failures` (new folder) | log, recorder, continuation, notice | Create New |
| `run-history/projection` | replay | Extend |
| `services/agent-streaming` | CONTINUE_TURN entry, mapping | Extend |
| `agent-collaboration/execution/services` | live roots | Extend (rename) |
| `agent-execution/services`, `standalone-agent-run-root`, `agent-team-execution/services` | in-place switch with nullable cause | Modify |
| web `services/agentStreaming`, `components/conversation`, `services/runContinuation` | fold, card, picker, action | Extend / Create |

## Final File Responsibility Mapping / Target Subsystem / Folder / File Mapping

Server (`autobyteus-server-ts/src/`):

| Path | Change | Responsibility |
| --- | --- | --- |
| `agent-execution/domain/agent-run-event.ts` | Modify | `TURN_FAILED`; `ERROR_CLASSIFIED` doc: also read by the lifecycle state |
| `agent-execution/domain/turn-failure-payload.ts` | Add | TURN_FAILED payload type and reader |
| `agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts` | Add | DS-002 rules |
| `agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state.ts` | Modify | hold `AgentTurnFailures`; status error on failure |
| `agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer.ts` | Modify | emit TURN_FAILED before its triggering event |
| `agent-execution/turn-failures/turn-failure-log.ts` | Add | file, fold, resting status, claims |
| `agent-execution/turn-failures/turn-failure-recorder.ts` | Add | per-run writer |
| `agent-execution/turn-failures/failed-turn-continuation.ts` | Add | DS-007 |
| `agent-execution/turn-failures/continue-notice.ts` | Add | notice |
| `agent-execution/domain/system-task-notification-senders.ts` | Modify | `FAILED_TURN_CONTINUE_SENDER_ID` |
| `agent-execution/services/agent-run-resource-manager.ts` | Modify | attach the recorder before the sequence; combined `whenPersisted` |
| `agent-execution/runtime/process-run-supervisor.ts` | Modify (1 line) | pass the recorder |
| `run-history/projection/providers/local-memory-run-view-projection-provider.ts` | Modify | read the log with the traces |
| `run-history/projection/history-run-events.ts` | Modify | TURN_FAILED before closing its turn |
| `services/agent-streaming/agent-run-event-message-mapper.ts` | Modify | map TURN_FAILED |
| `services/agent-streaming/models.ts` | Modify | `CONTINUE_TURN`, `TURN_FAILED` types |
| `services/agent-streaming/continue-turn-command.ts` | Add | agent stream's CONTINUE_TURN |
| `services/agent-streaming/agent-stream-handler.ts` | Modify (2-line dispatch) | — |
| `services/agent-streaming/agent-team-stream-handler.ts`, `agent-org-stream-handler.ts` | Modify | CONTINUE_TURN |
| `agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts`, `agent-presentation-event.ts`, `agent-presentation-message-projector.ts` | Modify | TURN_FAILED for member conversations |
| `agent-collaboration/execution/services/run-runtime-switcher.ts` → `live-agent-roots.ts` | Rename/Move | `LiveAgentRoots` |
| `compositions/live-agent-root-of.ts` | Add | per-kind adapter |
| `compositions/run-events-composition.ts`, `compositions/build-studio-server.ts` | Modify | wiring (log, recorder, continuation, live roots, suggestion binding) |
| `agent-collaboration/execution/domain/agent-runtime-switch-request.ts` | Modify | nullable cause |
| `agent-execution/services/standalone-automatic-runtime-switch.ts` → `standalone-in-place-runtime-switch.ts` | Rename/Move | `StandaloneInPlaceRuntimeSwitch`, `InPlaceRuntimeSwitchInput` with nullable cause |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `standalone-agent-run-root/domain/standalone-agent-run-root.ts`, `standalone-run-agent-handle.ts` | Modify | renamed methods `checkInPlaceRuntimeSwitch`, `switchRuntimeInPlace` |
| `run-history/domain/runtime-selection-rule.ts` | Modify | `inPlaceSwitchLaunchSource(cause \| null)` |
| `agent-team-execution/services/team-member-runtime-switch.ts`, `team-member-runtime-switch-committer.ts` | Modify | nullable cause passes through |
| `run-events/listeners/usage-limit-switch-listener.ts` | Modify (types only) | — |
| census sites (8 files listed in Ownership Map) | Modify | resting status |
| `api/graphql/types/fallback-launch-suggestion.ts` (+ schema registration) | Add | suggestion query |
| `agent-execution/domain/continue-notice-text.ts` | Add | shared `CONTINUE_TEXT` (SR-004) |
| `run-events/listeners/usage-limit-switch-listener.ts` | Modify | reads the shared `CONTINUE_TEXT` |
| `agent-execution/input/agent-run-input-rows.ts`, `agent-execution/input/agent-run-input-row-payloads.ts` | Modify | `preface` on the input's row payloads |
| `agent-memory/services/runtime-memory-event-accumulator.ts`, `agent-memory/domain/memory-recording-models.ts` | Modify | store `preface` on the user / notice trace |
| `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts`, `historical-replay-event-types.ts`, `history-run-events.ts` | Modify | replay `preface` |
| `agent-collaboration/execution/events/collaboration-agent-presentation-adapter.ts`, `agent-presentation-event.ts`, `agent-presentation-message-projector.ts` | Modify | pass `preface` |
| autobyteus-ts `agent/message/platform-input-preface-metadata.ts` | Modify | `prefaceShownWithInput` rule |
| autobyteus-ts `agent/input-processor/memory-ingest-input-processor.ts`, `memory/models/raw-trace-item.ts` | Modify | native trace `preface` |
| autobyteus-ts `agent/llm-request-assembler.ts` (+ the provider message rendering where alternation is required) | Modify | keep the accepted input on a failed call |

Contracts: `autobyteus-agent-presentation-contracts/src/agent-presentation-message-dtos.ts` (TURN_FAILED), `autobyteus-team-stream-contracts/src/team-stream-client-message.ts` (CONTINUE_TURN), `autobyteus-collaboration-stream-contracts/src/root-execution-view-dtos.ts` (CONTINUE_TURN). They are existing packages already built by the consumers' prepare scripts (DESIGN rule 12: no new package or gate input).

Web (`autobyteus-web/`): `services/agentStreaming/protocol/messageTypes.ts`, `protocol/agentCommandTypes.ts` (Modify); `services/agentStreaming/handlers/turnFailureHandler.ts` (Add); `handlers/agentStatusHandler.ts` (Modify: `handleError` turn-terminal adds no segment); `agentStreamMessageProjector.ts` (Modify: TURN_FAILED case); `types/segments.ts` (Modify: `TurnFailureSegment`); `components/conversation/segments/TurnFailureSegment.vue`, `components/conversation/TurnFailureSwitchPicker.vue` (Add); `components/conversation/AIMessage.vue` (Modify); `services/runContinuation/continueFailedTurn.ts` (Add); `services/agentStreaming/AgentStreamingService.ts`, `teamClientMessageFactory.ts` and the team streaming service, `services/agentOrgExecution/agentOrgStreamingService.ts` (Modify: send CONTINUE_TURN, route its refusal); `graphql/queries/fallbackLaunchSuggestionQueries.ts` (Add); locale catalogs (Modify: card, picker, refusal texts).

Web additions (SR-004): `components/conversation/UserMessage.vue` and `segments/SystemTaskNotificationSegment.vue` (Modify: `preface` and the collapsed toggle, one shared toggle component), `types/segments.ts` / conversation types (`preface`), the Model menu filtered to what can run now (the product's `ChatModelMenu` with a catalog and a suggestion, per the Product spec); presentation contracts: `preface` on the user-message and notice DTOs.

Docs: `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md`, `docs/modules/run_events.md` ("An error is a live row only" replaced; R-10's continue sentence), `docs/modules/model_routing.md` (off: the Error and message now show everywhere; switch from the card), `docs/modules/agent_memory.md` (the new file), `GLOSSARY.md`.

## Applied Patterns

Observer (run events → recorder), Adapter (`live-agent-root-of.ts`), Repository-like store (`TurnFailureLog`).

## Legacy Removal Policy (Mandatory)

- Obsolete paths: web rows for turn-terminal `ERROR` frames; the names `StandaloneAutomaticRuntimeSwitch`, `AutomaticRuntimeSwitchInput`, `checkAutomaticRuntimeSwitch`, `switchRuntimeAutomatically`, `automaticSwitchLaunchSource`, `RunRuntimeSwitcher`, `RuntimeSwitchableRoot`.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By |
| --- | --- | --- |
| turn-terminal ERROR row (`agentStatusHandler.ts:154-166`) | the card shows the failure | `turnFailureHandler.ts` |
| old switch names (above) and their test helpers (`tests/helpers/runtime-switch-fakes.ts`, `tests/unit/agent-execution/standalone-automatic-runtime-switch.test.ts` renamed) | renamed primitive | in-place names |
| `run-runtime-switcher.ts` | renamed | `live-agent-roots.ts` |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| keep old switch names as aliases | fewer edits | Rejected | rename everywhere |
| backfill failures from logs | old runs | Rejected (out of scope) | none |
| keep ERROR rows and hide them with CSS | smaller web change | Rejected | handler change |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| order in DS-002 output | `[TURN_FAILED, ERROR(terminal)]` | `[ERROR, TURN_FAILED]` | the sequence asks `whenPersisted` at the ERROR; the write must already be queued |
| continue entry | handler: admission/restore → `continuation.continueTurn(...)` | handler claims, builds the notice and posts | one owner of the sequence for three streams |
| status site | `status: failures.restingStatus(memoryDir)` | `status: "offline"` | REQ-004 for every kind |

## Change / Refactor Sequence

1. Rename the switch primitive and `LiveAgentRoots`; nullable cause; tests renamed and green (no behavior change; UL suite).
2. Domain event and `AgentTurnFailures` + transformer; unit tests per shape (Codex three errors, Claude late classification, native diagnostic + `is_error`, runtime-global).
3. `TurnFailureLog`, recorder, resource order and `whenPersisted`; history replay. PRB-001/PRB-002 turn green for the snapshot and history.
4. Census sites → resting status.
5. Continuation, notice (shared `CONTINUE_TEXT`; Model Routing's tests and run_events.md R-10 updated), `CONTINUE_TURN` on three streams, suggestion query.
5a. Native runtime keeps a failed call's input (assembler order; provider sequence tests); AC-007, AC-017.
5b. Input `preface`: rule, row payloads, both trace writers, `RawTraceItem`, replay, presentation pass-through, web toggle on `UserMessage` and `SystemTaskNotificationSegment`; AC-016.
6. Web fold, card, picker, action; contracts packages.
7. Docs and glossary.

## Key Tradeoffs

- Separate file instead of a raw-trace type: keeps the failure out of the agent's memory and its readers (search, journal, hand-over); costs a second source in the history provider.
- One-sentence continue (RI-5) instead of quoting the request: the agent relies on its own record; the native runtime is changed to keep the input instead (REQ-006), which also makes a typed follow-up after a failure see the original request.
- Claim in memory: simple and atomic in one process; a continue in flight is forgotten on a restart (the failure stays open, Continue is offered again: no duplicate, since no continue turn started).

## Risks

- Turn-end rendering change in the web for every runtime (regression lesson): walk Claude (same turn across compaction), Codex (new turn id) and native, live and after reload (Guidance).
- A census site whose memory directory is not at hand (escalation trigger).
- Native `is_error` and turn id on the run event (escalation trigger).

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001/UC-002 Codex | Fixed | first draft emitted TURN_FAILED after the ending ERROR; the sequence would confirm the turn before the write was queued → order reversed (DS-002) |
| UC-003 native | Fixed | the diagnostic row would stay beside the card live but not after reload → the card removes the turn's same-code error rows (DS-006) |
| UC-003 runtime-global | Pass | lifecycle state knows the active turn |
| UC-007 stopped, member live-team | Fixed | census found eight `offline` sites, not one; all take the rule |
| UC-008 Model Routing | Pass | its continue turn's TURN_STARTED closes the failure; its listener's request now has `cause` non-null, unchanged behavior |
| UC-009 R-18 | Pass | notice is published, no turn: failure stays open |
| UC-010 | Pass | TURN_STARTED → closed; web rule hides buttons |
| UC-011 / AC-015 | Pass | claim; second gets `TURN_ALREADY_CONTINUING` |
| UC-012 | Pass | new turn → new failure |
| UC-013 live/stopped, member | Pass | handler restores, `LiveAgentRoots` finds the root, switch with `cause: null` |
| UC-013 already switched | Pass | R-12 → `TURN_ALREADY_SWITCHED` |
| UC-014 | Pass | picker empty text; Continue stays |
| UC-006 (SR-004) | Fixed | the notice no longer quotes the request; a native first-call failure would leave nothing to continue → the native runtime keeps the input |
| UC-015 / REQ-011 | Pass | Settings switch → next typed input carries the hand-over (`recordAsNotice: false`) → `USER_MESSAGE` row payload `preface` → recorder/native ingest store it → replay → `UserMessage` toggle; the same rule serves the continue row and Model Routing's continue row |
| UC-008 continue text | Pass | Model Routing's continue reads the shared sentence; its switching unchanged |
| A restart/skill/tool notice preface | Pass | `recordAsNotice` true: its own row as today; no `preface` on the input (rule) |
| Overlap check | Pass | settled in two passes |
| Dependencies | Pass | each row used by a spine; forbidden edges named |
| Change inventory | Pass | every file in the area listed; removals with replacements |

## Guidance For Implementation

- Reproduction to start from: PRB-001 and PRB-002 (`probes/`; `node probes/prb-00N-*.mjs <built server package dir> <worktree>/autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs <worktree>/autobyteus-server-ts`). They must show the failure in the later client's snapshot, the history page and the member snapshot after the fix.
- First, reproduce U-001 in `/mobile` against PRB-002's server (open the member on the phone view after the failure, and again after the member's run is stopped) and record which census site answered `offline`.
- Census before changing the web rule (design-cases 34/41): `grep -rn "type === 'error'\|handleError\|markConversationComplete\|isComplete = true" autobyteus-web` and walk each reader with Codex, Claude (compaction mid-turn) and native shapes, live and after a reload; `grep foldAgentFrames(` for folds into an open context.
- Confirm the memory recorder, work journal updater, token usage transformers, usage-limit detector and the application projector ignore `TURN_FAILED` (switch statements without effect on unknown types).
- Each new owner gets unit tests; the built-server E2E (UL suite style) covers AC-001..AC-015 with scripted Codex and a scripted fallback model.
