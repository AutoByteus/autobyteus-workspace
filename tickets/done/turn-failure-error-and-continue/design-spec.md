# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-008` (SR-004, plus the answers to ARCH-REV-001..ARCH-REV-004 in the "SR-005".."SR-008 revision" sections at the end, authoritative where they differ; the later one wins)
- Approved requirements baseline: `requirements-doc.md` at SR-004 (SR-001/SR-002 approved by the Solution Designer within the direction, user informed; SR-004 the user's own decisions in the Product review and in the Solution Designer's conversation, 2026-12-10)
- Behavior-defining supplement: the Product Team's approved `ui-ux-spec.md`, `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (design `0ac618ab`), the normative UI; its Implementation Fidelity Boundary says which visible details are normative (the card, buttons, form, status, the rows' texts and order) and that notice rows follow the product's current row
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
- Escalation trigger: a producer of `last_turn_failed` for a not-live agent that cannot know its memory directory (SR-006); a runtime whose failure does not match one of the three shapes in DS-002; native `ASSISTANT_COMPLETE` without `is_error` on the run event (its missing turn id is decided in DS-002, SR-005); any change to Model Routing's behavior beyond DEC-016. Each goes back to the Solution Designer as a Design Impact. SR-004: a provider that refuses the merged message sequence (SR-005: one merge for all providers); a writer of an input trace that cannot see the input's preface.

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
| | | `code` | the code of the error that failed the turn (the first turn-terminal one: for a Codex limit `RUNTIME_ERROR`, PRB-001) | same | recorder; web card (removes the turn's error rows) |
| | | `message` | the source error's message, as on the wire today (QR-001) | same | card |
| | | `error_kind` | `"usage_limit"` or `null` | same (from the error, or a later `ERROR_CLASSIFIED`) | card text (REQ-003), recorder |
| | | `runtime_kind`, `llm_model_identifier` | the launch the turn failed on (run context at that moment) | same | card (reset lookup, runtime name); continuation (`from` of a switch, R-12) |
| | | `occurredAt` (event stamp) | when | delivery stamp | card position; recorder `occurredAt` |
| Agent stream / presentation frame `TURN_FAILED` | server → web (agent stream, team/org presentation messages) | `turn_id, code, message, error_kind, runtime_kind, llm_model_identifier, occurred_at` | as above | mapper / projector | web `handleTurnFailed` |
| Line `failure` in `turn_failures.jsonl` | `<run memoryDir>/turn_failures.jsonl` | `record: "failure"`, `turnId`, `occurredAt` (ISO), `code`, `message`, `errorKind`, `runtimeKind`, `llmModelIdentifier` | one TURN_FAILED; a later line for the same `turnId` replaces it (classification) | `TurnFailureRecorder` via `TurnFailureStore` | `readTurnFailures` → history, status, continuation |
| Line `closed` | same file | `record: "closed"`, `turnId` | the open failure of `turnId` ended: a newer turn started | `TurnFailureRecorder` via `TurnFailureStore` | `readTurnFailures` (open = latest failure without `closed`) |
| Client message `CONTINUE_TURN` | web → server: agent stream (`ClientMessageType`), team stream (`team-stream-client-message.ts`), org stream (`root-execution-view-dtos.ts`) | `agent_run_id` (team/org only; the agent stream's run is its own), `turn_id`, `switch_to: {runtime_kind, llm_model_identifier} \| null` | continue that failed turn, optionally after switching | web `continueFailedTurn` | stream handlers → `FailedTurnContinuation` |
| Server message `CONTINUE_TURN_RESULT` (SR-005, replaces the refusal-only error frame) | server → the client that sent `CONTINUE_TURN`, on the same stream (agent, team, org) | `agent_run_id`, `turn_id`, `outcome`: `accepted` \| `already_continued` \| `not_continuable` \| `already_switched` \| `switch_refused` \| `not_accepted` \| `switched_not_continued`; `reason` (the node's words, `switch_refused` only) | the click's result: `accepted` ends the pending state and removes the buttons; each other outcome is one approved text on the card: "Already continued.", "This turn can no longer be continued.", "The run was switched to another model in the meantime. Nothing changed.", "Couldn't switch: {reason} Nothing changed.", "Couldn't continue. Nothing changed; try again.", and DEC-017's "Switched the model, but couldn't continue; try Continue again." | stream handler from the continuation outcome | web `continueFailedTurn` |
| Line `continued` (SR-005) | `turn_failures.jsonl` | `record: "continued"`, `turnId` | this failure's one continue was accepted (by the user or by Model Routing, DEC-016) | `TurnFailureStore.markContinued` | `readTurnFailures`: a continued failure answers "Already continued." even after `closed`; `restingStatusOf`: not open |
| Row payloads `USER_MESSAGE`, `SYSTEM_TASK_NOTIFICATION` (run event, agent stream frame, presentation DTO) | server → web | `preface` (optional string) | the hand-over text the agent read in front of this input (REQ-011); absent otherwise | `inputRowEvents` (live), `historyRunEvents` (replay) | web `UserMessage`, `SystemTaskNotificationSegment` |
| Raw trace `user` / `system_task_notification` | `<memoryDir>/raw_traces_*.jsonl` | `preface` (optional string) | same | `RuntimeMemoryEventAccumulator` (external), `MemoryIngestInputProcessor` (native) | replay |
| GraphQL `fallbackLaunchSuggestion(agentDefinitionId, failedRuntimeKind, failedLlmModelIdentifier)` | web → server | returns `{runtimeKind, llmModelIdentifier} \| null` | REQ-010 | resolver over `PROCESS_FALLBACK_LAUNCH.fallbackLaunch(id, true, exclude: the failed launch)` (SR-005); `null` when nothing fits | picker |

Removed from the earlier draft for lack of a reader: `details`, provider fields (the card shows the message), a stored reset time (DEC-010), a `continuedAt` field (the claim is in memory; `closed` ends it).

- Identities and relationships: a failure is identified by `(run, turnId)`; the file belongs to the run's memory directory, so standalone runs, Team members and Org units are covered by one rule. `closed.turnId` refers to the failure it closes. At most one failure is open per run.
- Invariants and lifecycle: `failure` appended (open) → optional replacement `failure` (classification) → `closed` appended when a turn with another id starts. A claim (in memory, by `TurnFailureStore`) sits between open and continued while a continue is in flight; it is released on a refusal or a not-accepted post. When the continue is accepted, `continued` is appended (SR-005) and the claim dropped; `closed` follows when the continue's turn starts. A malformed line is skipped with a warning naming the run (DESIGN rule 7); the rest of the file is read.
- Examples:

```jsonl
{"record":"failure","turnId":"turn_8f2","occurredAt":"2026-12-09T13:05:25.120Z","code":"RUNTIME_ERROR","message":"You've hit your usage limit. Try again later.","errorKind":"usage_limit","runtimeKind":"codex_app_server","llmModelIdentifier":"gpt-5.5"}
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
| UC-004/005 | Continue | open failure, claim | `continued`; notice posted; on TURN_STARTED `closed` | Yes |
| UC-011 | a second click after the winner's turn started | `continued` | — | Yes (SR-005): "Already continued." |
| UC-011 | second click (claimed, or `continued`) | claim, `continued` | `CONTINUE_TURN_RESULT already_continued` | Yes |
| UC-010 | typed message | TURN_STARTED | `closed` | Yes |
| UC-012 | continue turn fails | new turn | new `failure` | Yes |
| UC-013 | Switch and continue | failure `runtimeKind/llmModelIdentifier` (= `from`) | pending switch (existing), notice | Yes |
| UC-013 | run already switched meanwhile | R-12 check | `CONTINUE_TURN_RESULT already_switched` | Yes |
| UC-014 | picker | `availableAgentRuntimes` (blocked), suggestion | — | Yes |
| UC-008 | Model Routing switch | its continue turn's TURN_STARTED | `closed` | Yes |
| QR-003 | old run without file | absent file | — | Yes: no failures, status as today |

- Checks run: PRB-001/PRB-002 output (`probes/*-output.json`) gave the real Codex error codes and messages used in the examples and the three-error shape; `history-run-events.ts` read to place the replayed event before `closeTurn`. No prototype of the new file was run: it is an append-only JSONL beside existing JSONL files of the same directory, read by one owner; the implementation's first unit test is its fold.
- Contract changes the validation caused: `runtimeKind/llmModelIdentifier` added (the switch's `from` and the reset lookup need them after a later switch); `closed` added (status of stopped runs in lists); provider detail fields dropped (no reader).

## Persisted Data / State Transition Decision

- Stored subject: a new file per run memory directory, `turn_failures.jsonl`, a few lines per run (one per failed turn).
- Change: additive file; no change to existing records.
- Readers/writers: one writer, `TurnFailureStore` (used by the recorder, the continuation and Model Routing's listener); readers through `turn-failure-records.ts` only. Memory sync exports it with the directory (no manifest); deletion of a run removes the directory.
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
| DS-005 | Primary | UC-007 | — | status question for an agent that is not live | `last_turn_failed` beside an unchanged `status` (SR-006) | display boundaries + `restingStatusOf` (SR-005) | "not a plain Stopped" |
| DS-006 | Bounded Local | UC-002, UC-010, UC-012 | DS-001 at web fold (`agentStreamMessageProjector`) | TURN_FAILED / ERROR frame | one card, buttons on the latest | web `turnFailureHandler` | one card, live = reload |
| DS-007 | Primary | UC-004..UC-006, UC-011, UC-013 | — | Continue / Switch and continue click | continue turn started | `FailedTurnContinuation` | one continue, safe for irreversible actions |
| DS-008 | Primary | UC-013, UC-014 | — | "Switch model" click | `CONTINUE_TURN` with `switch_to` | web picker | switch without Settings; lists only what can run now (RI-1) |
| DS-009 | Primary | UC-004, UC-008, UC-013, UC-015 | — | an input combined with the hand-over (`combinePreface`) | the row's "Show the full message" (live, reload, phone) | input preface rule | REQ-011 |

## Primary Execution Spine(s)

- DS-001: `Backend (Codex/Claude/AGY/Grok/native) ERROR event → AgentRun.publishSourceEvents → pipeline → LifecycleStatusEventTransformer (DS-002: TURN_FAILED before the ending ERROR) → AgentRun listeners [TurnFailureRecorder (DS-003), AgentStreamSequence] → mapper / presentation projector → view streams → web fold (DS-006) → failure card`
- DS-004: `Agent/Team/Org view connect or history page → LocalMemoryRunViewProjectionProvider.readHistory (traces + readTurnFailures) → historyRunEvents (TURN_FAILED before closing its turn) → mapper → snapshot/history frames → web fold (DS-006)`
- DS-005 (SR-006): `a status sent to a client → its producer → status unchanged + last_turn_failed = turnFailedOf(status, memoryDir) → client contract (frame, feed, list item) → web displayedRunStatus(status, lastTurnFailed) → status word`; a live agent: `activation → TurnFailureRecorder.attach (open failure) → AgentRun.restoreOpenTurnFailure → status error until the next TURN_STARTED`
- DS-007: `Card Continue (or picker) → continueFailedTurn (web) → CONTINUE_TURN on the run's view stream → stream handler: same admission and restore as its SEND_MESSAGE → FailedTurnContinuation.continueTurn → TurnFailureStore.claim → [switch_to: LiveAgentRoots.switchAgentRuntime(agentRunId, {from: failure launch, launch, cause: null, notice})] | [LiveAgentRoots.postNotice(agentRunId, notice)] → root gate → AgentRun.postUserMessage → accepted: TurnFailureStore.markContinued, CONTINUE_TURN_RESULT accepted → TURN_STARTED → TurnFailureRecorder appends closed`
- DS-008: `Card "Switch model" → TurnFailureSwitchPicker (hosts the product's ChatModelMenu with a catalog filtered to what can run now and the suggestion first): availableAgentRuntimes query + fallbackLaunchSuggestion query → user picks → DS-007 with switch_to`

## Return Or Event Spine(s)

- DS-003 (at AgentRun event publication): `TURN_FAILED → TurnFailureRecorder.enqueue(TurnFailureStore.appendFailure)`; `TURN_STARTED (turn ≠ open failure) → TurnFailureStore.appendClosed`. The recorder is subscribed before the stream sequence, and DS-002 emits TURN_FAILED before the event that ends the turn, so the write is queued when the sequence asks `whenPersisted` (which now waits for both recorders).
- Result return of DS-007: `FailedTurnContinuation outcome → stream handler → CONTINUE_TURN_RESULT (outcome, agent_run_id, turn_id) → web: accepted ends the pending state; any other outcome shows its text on the card`.

## Bounded Local / Internal Spines

- DS-002, attached at DS-001 `LifecycleStatusEventTransformer` (governing owner `AgentTurnLifecycleState`, which holds `AgentTurnFailures`): `observe(event) → ERROR with TURN_TERMINAL evidence (turn T not failed) → failure(T, code, message, error_kind) | ERROR TURN_DIAGNOSTIC → remember last diagnostic of T | ASSISTANT_COMPLETE is_error → T = the lifecycle's active identified turn (the native event carries no turn id, `notifiers.ts:138-151`; it is the turn of the preceding diagnostic `ERROR`); none active: no failure → (T not failed) → failure(T, last diagnostic of T, else the content) | ERROR RUNTIME_GLOBAL with an active turn → failure(active turn) | ERROR_CLASSIFIED usage_limit or a later terminal ERROR with usage_limit for a failed T with null kind → re-emit with usage_limit → status error until the next TURN_STARTED`. Remembered turns are bounded (the last 32, as `usage-limit-detector.ts` `HANDLED_TURNS_PER_RUN`).
- DS-006, attached at DS-001 and DS-004 web fold: `TURN_FAILED → findOrCreateAIMessage(turn) → upsert one turn_failure segment by turn id → remove that message's error segments with the failure's code → markConversationComplete`; `ERROR turn/terminal → terminalize tool segments, complete, no segment`; buttons shown iff the segment's message is the conversation's last turn, the run is not a peer or application run, and no continue is pending.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | A runtime's failure becomes one failure event and reaches every client as one card | backend, AgentRun, turn lifecycle, stream, web fold | AgentRun pipeline | redaction (backends), mapping |
| DS-002 | The turn lifecycle decides once per turn that it failed | turn, error evidence | AgentTurnLifecycleState | error evidence resolver |
| DS-003 | The failure is stored before its turn is confirmed | failure, log | TurnFailureRecorder | file append (TurnFailureStore) |
| DS-004 | History replays the failure at its turn | stored turn, failure | history provider | fold of the log |
| DS-005 | An agent that is not live shows Error while its failure is open | `last_turn_failed` | each producer (SR-006 table); the web status word | memory dir; `status` unchanged |
| DS-006 | The web keeps one card per failed turn | AI message, segment | web fold | i18n texts |
| DS-007 | Continue claims the failure, optionally switches, then posts the notice | failure, root, notice | FailedTurnContinuation | notice builder, live-root lookup |
| DS-008 | The picker offers what can run now and a suggestion | runtimes, models | web picker | runtime reading, chooser |

## Spine Actors / Main-Line Nodes

Backend converters; `AgentRun`; `AgentTurnLifecycleState`/`AgentTurnFailures`; `TurnFailureRecorder`; `TurnFailureStore`, `turn-failure-records.ts`; `AgentStreamSequence`; `AgentRunEventMessageMapper`; presentation adapter/projector; history provider; stream handlers (agent, team, org); `FailedTurnContinuation`; `LiveAgentRoots`; roots (standalone, team); web fold, card, picker, `continueFailedTurn`.

## Ownership Map

**`AgentTurnLifecycleState`** (`agent-turn-lifecycle-state.ts`) — Now: decides status and turn ends. After:
- Decides: as now, plus (through its `AgentTurnFailures`) whether and when a turn failed and its kind; status `error` on a failure.
- Holds: its ledger (as now); `AgentTurnFailures`: last diagnostic per open turn, failed turns (bounded 32) with their kind.
- Creates: none. Starts: none.
- Publishes to: TURN_FAILED (through `LifecycleStatusEventTransformer`, the pipeline's output).
- Used by: DS-002. Does not own: storing (recorder), rendering (web).

**`TurnFailureLog`** — superseded by SR-005: split into `turn-failure-records.ts` (stateless reads) and `TurnFailureStore` (writes and claims).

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

**Stream handlers** (agent, team, org) — After: `CONTINUE_TURN` gets the admission and restore of their `SEND_MESSAGE` (team: `postToMember` checks, `restoreForInput`, `showCurrentMode`; org: `agent-org-stream-handler.ts:152-184`; agent: `resolveCommandReadyAgentRun`), refuse peer rows (DEC-014), then `FailedTurnContinuation.continueTurn`, then send its `CONTINUE_TURN_RESULT`. Standalone's logic lives in `continue-turn-command.ts`.

**Status census owners** — superseded by SR-006 (one carrier per meaning; see the end of this document).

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
| Continue message | `CONTINUE_TEXT`, `presentAsNotice` | server src | `usage-limit-switch-listener.ts:43,119-132`, `post-as-notice.ts` | Reuse metadata/options; the text moves to one shared constant (SR-004, RI-7) | — |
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
| 1 | Not-live agent's open failure shown to a client | producers on the client contracts (SR-006 table) | One rule | `turnFailedOf` in `turn-failure-records.ts`; the web's `displayedRunStatus`; `status` unchanged | each producer adds `last_turn_failed` |
| 1 | Live root lookup for an agent | `RunRuntimeSwitcher` and the continuation | One owner | `LiveAgentRoots` | continuation uses it |
| 1 | Continue notice text | listener's `CONTINUE_TEXT`, new builder | One owner (SR-004) | the user decided one sentence for both (RI-7) | `CONTINUE_TEXT` moves to `continue-notice-text.ts`; both builders import it |
| 1 | One continue per failure | stream dedupe (`agent-run-command-registry.ts:30-37`, by message id, standalone only), the claim, Model Routing's listener (`usage-limit-switch-listener.ts:119-140`, found by ARCH-REV-001 AR-002) | One owner (SR-005) | `TurnFailureStore.claim` for the user's Continue and Model Routing's continue alike (DEC-016) | the listener claims before it asks for a model |
| 1 | Reset time | Model Routing's `noFallbackText` (UTC text), card (local time) | Separate owners | different readers and formats (DEC-006 local time); both read `blocked.until` from the one reading | none |
| 2 | re-check of the two "separate" verdicts | — | unchanged | reasons cite code | — |

## Ownership Boundaries / Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass |
| --- | --- | --- | --- |
| `turn-failure-records.ts` (read functions) and `TurnFailureStore` (writes, claims) | file format, fold, claims | readers: history provider, `last_turn_failed` producers; store: recorder, continuation, Model Routing listener | reading or writing `turn_failures.jsonl` elsewhere |
| `FailedTurnContinuation` | claim, notice, switch/post order | three stream handlers | a handler posting a notice or claiming itself |
| `LiveAgentRoots` | root lookup per kind | continuation, usage-limit listener | calling a root's internals (`memberSwitch`, handles) |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `agent-execution/events/processors/lifecycle-status/*` | `agent-execution/domain/agent-run-event.ts`, `agent-run-error-evidence.ts` | DS-002 | Allowed |
| `agent-execution/turn-failures/*` | `agent-execution/domain/*`, `agent-collaboration/execution/services/live-agent-roots.ts` (types) | DS-003, DS-007 | Allowed |
| `run-events/listeners/usage-limit-switch-listener.ts` | `agent-execution/turn-failures/turn-failure-store.ts` (type, passed in) | DS-007 (DEC-016) | Allowed (run-events already depends on agent-execution) |
| `agent-execution/services/agent-run-resource-manager.ts` | `agent-execution/turn-failures/turn-failure-recorder.ts` (type) | DS-003 | Allowed |
| `run-history/projection/providers/local-memory-run-view-projection-provider.ts` | `agent-execution/turn-failures/turn-failure-records.ts` | DS-004 | Allowed (run-history already depends on agent-execution, e.g. `history-run-events.ts:1`) |
| `last_turn_failed` producers (SR-006 table: agent-execution, run-history, agent-collaboration, agent-team-execution, agent-org-execution, services/agent-streaming, remote-collaboration, projects) | `agent-execution/turn-failures/turn-failure-records.ts` (plain functions) | DS-005 | Allowed |
| `services/agent-streaming/*` | `agent-execution/turn-failures/failed-turn-continuation.ts` | DS-007 | Allowed |
| `compositions/*` | all above | wiring | Allowed |
| `agent-execution/turn-failures/*` | `services/agent-streaming/*`, `agent-team-execution/*`, `standalone-agent-run-root/*` | — | Forbidden (roots reached only through `LiveAgentRoot`) |
| `agent-collaboration/execution/services/live-agent-roots.ts` | root implementations | — | Forbidden (the composition adapts them) |

Before handing implementation back, the implementer compares the base and branch module graphs (madge or the AST script used in autobyteus-80) for these edges; a new two-way module pair is a Design Impact.

| Contract | Owner | Importers | Spine |
| --- | --- | --- | --- |
| `AgentRunEventType.TURN_FAILED` and its payload type | `agent-run-event.ts` (+ `turn-failure-payload.ts` in domain) | lifecycle, recorder, mapper, presentation adapter, history | DS-001..DS-004 |
| `TurnFailure` record type | `turn-failure-records.ts` | recorder, store, history provider, continuation, status carriers | DS-003..DS-007 |
| `LiveAgentRoot` | `live-agent-roots.ts` | composition adapter, continuation, listener | DS-007 |
| Presentation `TURN_FAILED` DTO | `autobyteus-agent-presentation-contracts` | server projector, web | DS-001 |
| `CONTINUE_TURN` client messages | `autobyteus-team-stream-contracts`, `autobyteus-collaboration-stream-contracts`, server `models.ts` / web `agentCommandTypes.ts` | handlers, web | DS-007 |

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity Shape |
| --- | --- | --- | --- |
| `readTurnFailures(memoryDir)` / `restingStatusOf(memoryDir)` / `turnFailedOf(status, memoryDir)` (sync, plain functions); `TurnFailureStore.appendFailure` / `appendClosed` / `markContinued` / `claim(runId, turnId)` / `claimOpen(runId)` / `release` (instance) | one run's failures | reads; writes and claims | memory dir; run id (+ turn id) | SR-005 split (AR-009) |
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
| `agent-execution/turn-failures/turn-failure-records.ts` | Add | record types, sync fold, `restingStatusOf`, `turnFailedOf` (SR-006) |
| `agent-execution/turn-failures/turn-failure-store.ts` | Add | per-run write queue, appends, claims (SR-005) |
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
| `last_turn_failed` producers and contracts (SR-006 table) | Modify | `last_turn_failed` |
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

Observer (run events → recorder), Adapter (`live-agent-root-of.ts`), Repository-like store (`TurnFailureStore`).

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
3. `turn-failure-records.ts`, `TurnFailureStore`, recorder, resource order and `whenPersisted`; history replay. PRB-001/PRB-002 turn green for the snapshot and history.
4. `last_turn_failed` on the client contracts and `displayedRunStatus` on the web; activation restores an open failure (SR-006).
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
- Native `is_error` on the run event (escalation trigger); its turn is the lifecycle's active turn (DS-002, SR-005).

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
| UC-011 / AC-015 | Pass | claim or `continued`; the second click gets `already_continued` |
| UC-012 | Pass | new turn → new failure |
| UC-013 live/stopped, member | Pass | handler restores, `LiveAgentRoots` finds the root, switch with `cause: null` |
| UC-013 already switched | Pass | R-12 → `already_switched` |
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

## SR-005 revision: answers to architecture review ARCH-REV-001 (authoritative where it differs from the sections above, except its "Status" subsection, superseded by SR-006)

### Status: one rule, applied at the display boundaries (AR-001, AR-004, AR-009)

**The rule.** Internally, `offline` keeps meaning "not live". Every reader that acts on liveness stays unchanged: `ConfiguredAgentExecutionHandle.getStatusSnapshot` (`configured-agent-execution-handle.ts:128`), which `hasOpenExecutionWork` (`:122-125`) and `RunningAgents.statusesOf` (`running-agents.ts:47-48`) read; the command overlays (`configured-agent-status-overlay.ts:16`, `member-command-status-overlay-store.ts:24`); and `run-status-service.ts:49,51`. Only where a not-live agent's status is **sent to a client** does `offline` pass through `displayedAgentStatus(status, memoryDir)`: `status === "offline" ? restingStatusOf(memoryDir) : status`. `restingStatusOf` answers `error` while the latest failure is neither `continued` nor `closed`. This supersedes the SR-003 census, which changed internal handles and would have counted a stopped, failed member as open work (`hasOpenExecutionWork`) and as running (`running-agents.ts:48`).

**Display boundaries.** Census by the value `"offline"`, not only the literal; each with how it gets the memory directory. All reads are synchronous plain-function calls (`turn-failure-records.ts`, `fs.readFileSync` of a small file):

| Boundary | What reaches the client | Memory directory |
| --- | --- | --- |
| `AgentRunStatusProjectionService.fromMetadataFallback` (`agent-run-status-projection-service.ts:53-98`) | standalone run lists, stream connect status, command acks | the metadata's `memoryDir`; the synchronous catalog list: `AgentMemoryLocationService.getStandaloneLocation(runId)` |
| `agent-run-history-service.ts:216` (terminated, not live) | run list row | the same standalone location |
| `team-run-history-service.ts:222-223` (members of a stopped Team) | Team member rows | `AgentRunMemoryLocator.getMemoryDir(placement, agentRunId)` over the stored tree |
| the Team view's member status list (`team-leaf-agent-statuses.ts:20`, `stored-team-package-snapshot.ts:15`) | Team view snapshot (live or stopped Team) | the member's handle (its run config) or the locator |
| `org-view-composition.ts:46` | Org unit rows | the locator |
| `agent-stream-members.ts:43` | a not-live member's own stream | the member's location |
| a run's own `offline` status frame when it ends: `AgentStreamSequence` (agent stream) and `CollaborationAgentPresentationAdapter` (Team/Org member frames) | the live frame as the run stops | the run's `config.memoryDir` |
| `remote-run-view-provider.ts:140`, `team-run-agent-access.ts:87` | a peer node's view of this node's runs | the location on this node |
| `task-root-view-builder.ts:39` (open Task, worker not live) | Project task root views | the worker's root agent location (resolver); a closed Task stays `offline` (DEC-018) |

Live side (MP-001, restart-resume): when `AgentRunResourceManager.attach` attaches the `TurnFailureRecorder`, before the run takes input, the recorder returns the run's open failure (read at attach, as it already does). The resource manager then calls `AgentRun.restoreOpenTurnFailure(turnId)`. The lifecycle state marks that turn failed and answers `error` until the next `TURN_STARTED`.

Web: `runStatusOf` (`autobyteus-web/stores/runHistoryReadModel.ts:99-108`) no longer derives `isActive` from `Error`. `isActive` comes from liveness: the server's `isActive` on list items, the context's live stream for an open run. That holds at its callers `runHistoryReadModel.ts:234-262` and `utils/runListProjection.ts:63,99`. So a stopped failed run keeps Archive and Delete (`RunDefinitionGroups.vue:87-130`) and "archive older" (`useRunListArchiveOlder.ts:12`). The Settings badge gets its `error` state in `RunSubjectHeader.vue` and `ExistingRunSettings.vue:254-284` (VIS-015).

Cost: one small-file read per not-live agent row per status answer (a few lines per failed turn), so N reads for a list of N rows. Old runs have no file: one failed `stat`.

### Failure records: reads and the store (AR-009)

- `turn-failure-records.ts`: record types; `readTurnFailures(memoryDir)` (sync fold); `restingStatusOf(memoryDir)`; `turnFailedOf(status, memoryDir)` (SR-006; SR-005 had `displayedAgentStatus`). Imported by every reader; holds no state.
- `TurnFailureStore` (one instance, built in the composition root and passed to the `TurnFailureRecorder`, `FailedTurnContinuation` and `UsageLimitSwitchListener`): a per-run write queue; `appendFailure`, `appendClosed`, `markContinued`; claims `claim(runId, turnId)`, `claimOpen(runId)` (the run's open failure, for Model Routing, whose event carries no turn id) and `release`. A claim first awaits the run's write queue, so a just-emitted failure is visible to it.

### One continue per failure, two continuers (AR-002, DEC-016)

`UsageLimitSwitchListener.switchRun` calls `store.claimOpen(agentRunId)` before it asks the chooser.
- If the claim fails (the user's Continue already claimed), it does nothing for this failure and logs that.
- On a `switched` outcome its root's post was accepted: `markContinued`.
- On `not_quiet` it keeps the claim while it waits for the next idle.
- On `no_fallback` it releases (Continue works, R-18, UC-009); on `failed` or `already_switched` it releases.

A user click while the claim is held gets `already_continued`. Model Routing's choices, its switch and its texts are unchanged.

### Native failure turn (AR-003)

Decided in DS-002: the native `ASSISTANT_COMPLETE {is_error}` belongs to the lifecycle's active identified turn. That is the turn of the preceding diagnostic `ERROR`, which carries `turn_id`.

### The one rule covers inter-agent messages (AR-005)

- The rule lives in one function in autobyteus-ts, `prefaceShownWithInput(fields: { recordAsNotice?: boolean; originalContent: string | null })` (`platform-input-preface-metadata.ts`). Both input shapes call it: the server's live row with `AgentRunPreface` (`recordAsNotice`, row message present), and native ingest with `PlatformInputPreface`. The shown text is `AgentRunPreface.text`, or `PlatformInputPreface.content`.
- `INTER_AGENT_MESSAGE` is added to DS-009 everywhere `USER_MESSAGE` is: its row payload `preface` (`agent-run-input-rows.ts:51-56`), the accumulator's agent branch (`runtime-memory-event-accumulator.ts:79-103`), native `ingestUserMessage` with its sender (`memory-ingest-input-processor.ts:66-70`), replay, the presentation adapter and projector, and the web's inter-agent message row.

### Refusal and success contract (AR-006)

Covered in the Data Contract: one `CONTINUE_TURN_RESULT` with `outcome`, and the `continued` line. The continuation's outcomes map one to one:
- claim lost, or `continued` → `already_continued`;
- no open failure → `not_continuable`;
- R-12 → `already_switched`;
- switch refused → `switch_refused` with its reason;
- restore refused or post not accepted → `not_accepted` (claim released);
- switch committed but post not accepted → `switched_not_continued` (claim released; DEC-017).

### The suggestion (AR-007, AR-008)

- One chooser method, one binding: the resolver reads the existing `PROCESS_FALLBACK_LAUNCH` port (`launch-preferences/launch-fallback-ports.ts`), which `startSwitching` binds at every studio start before the server listens (`run-events-composition.ts:143-148`, `build-studio-server.ts:334`).
- The port adds `isFallbackLaunchConfigured()`. An unconfigured port makes the resolver throw "Model suggestions are not available on this server.", like `routing()` in `model-routing.ts`. So a missing binding fails loudly, and `null` keeps meaning "nothing fits". Principle 13's conditions hold: bound before listening, loud when missing, no cycle.
- `FallbackChooser.fallbackLaunch(agentDefinitionId, withNodeFallback, exclude: Launch | null)` removes `exclude` from `usable` before `historyPick` and `nodeFallbackPick`. The port forwards it. Delegation (`collaborator-launch-resolver.ts`) passes `null`. The resolver passes the failed launch.

### Native request with a kept input (residual risk)

The request rendering merges adjacent user messages in one place for every provider. `LlmRequestAssembler.buildRequestPackage` joins their text with a blank line and concatenates their media, in the request only; the working context is unchanged. Validation adds one real provider request with that sequence.

### Added and changed files (beyond the mapping above)

`turn-failure-records.ts`, `turn-failure-store.ts` (Add; they replace `turn-failure-log.ts`); `agent-run.ts`, `agent-turn-lifecycle-state.ts` (`restoreOpenTurnFailure`); `agent-run-resource-manager.ts` (attach order); the display boundaries in the table; `usage-limit-switch-listener.ts`, `run-events-composition.ts` (claim, store passed in); `model-routing/services/fallback-chooser.ts`, `launch-preferences/launch-fallback-ports.ts`, `agent-collaboration/collaborators/collaborator-launch-resolver.ts` (`exclude`); `agent-execution/input/agent-run-input-rows.ts` (`INTER_AGENT_MESSAGE` preface); autobyteus-ts `platform-input-preface-metadata.ts`, `llm-request-assembler.ts` (merge); web `stores/runHistoryReadModel.ts`, `utils/runListProjection.ts`, `components/run-settings/RunSubjectHeader.vue`, `ExistingRunSettings.vue`, the inter-agent message row, and `continueFailedTurn.ts` (`CONTINUE_TURN_RESULT`).

### SR-005 walk

| Walk | Result | What changed |
| --- | --- | --- |
| MP-001 restart: failed run restored live | Fixed | attach restores the open failure → `error` until the next turn |
| Stopped standalone run in the list (terminated) | Fixed | `agent-run-history-service.ts:216` uses the rule |
| Stopped Team, member rows; member stopped while its Team lives (U-001 candidate) | Fixed | team history and Team view statuses; the run's ending frame |
| Stopped failed member: open work, running agents, overlays | Pass | internal `offline` unchanged |
| Web: stopped failed run's actions | Fixed | `isActive` from liveness |
| MP-002 Continue during the router window | Fixed | listener claims first → user gets "Already continued."; `no_fallback` releases |
| Late classification: user clicked first | Pass | listener skips; a repeated limit is switched as a new failure |
| UC-011 loser after the winner's turn started | Fixed | `continued` → "Already continued." |
| Native provider failure | Fixed | the active turn is the failure's turn |
| MP-003 hand-over on a teammate's message | Fixed | `INTER_AGENT_MESSAGE` in DS-009 |
| MP-004 key error, Switch model suggestion | Fixed | `exclude` before the picks |
| Overlap: one continue | Pass | one claim for both continuers |
| Dependencies | Pass | superseded by the SR-006 walk |

## SR-006 revision: one carrier per meaning (answers to ARCH-REV-002 AR-001, AR-004, AR-011; supersedes SR-005's "Status" subsection)

### The rule

- **`status` keeps exactly its meaning today, everywhere, on the server and on every client contract.** `offline` means "not live"; any other value means live. Nothing converts it, so no liveness reader changes: `hasOpenExecutionWork`, `RunningAgents.statusesOf`, the overlays, `task-run-control.ts:52`, `team-run-agent-access.ts:109-116`, web `runStatusStore.isLive`/`isRunLive` (`runStatusStore.ts:55,62-63`), `useDelegatedRunRows.ts:53`, `delegatedRunLiveness.ts:9` and `agentRunOpenCoordinator.ts:94`. SR-005's display conversion (`displayedAgentStatus`) is dropped, and `team-leaf-agent-statuses.ts` is not touched.
- **The open failure has its own carrier: `last_turn_failed: boolean`** (`lastTurnFailed` in GraphQL and TypeScript). It means "this agent's latest turn failed, and the failure was neither continued nor followed by another turn". Its producer is `turnFailedOf(status, memoryDir)` in `turn-failure-records.ts`:
  - a live agent: `status === "error"` (the lifecycle state's answer; after a restart, set by `restoreOpenTurnFailure` at attach, SR-005);
  - an agent that is not live: `restingFailureOpen(memoryDir)`, read synchronously from the file.
- **The web's status word reads both, in one place:** `displayedRunStatus(status, lastTurnFailed)`, a new export of `autobyteus-web/utils/runStatusDisplay.ts`. It answers Error when `status === error`, or when `status === offline && lastTurnFailed`; otherwise it maps `status` as today. Liveness keeps reading `status`.

### Carriers: the client contracts that gain `last_turn_failed`

| Contract | Producer that sets it | Memory directory | Web reader (status word) |
| --- | --- | --- | --- |
| `AgentStatusPayload` (`agent-status-payload.ts`): `AGENT_STATUS` frames on the agent, team and org streams; peer view frames (`runAgentStatusFrame`) | `buildAgentStatusPayload({status, backgroundTasksRunning, lastTurnFailed})`, where `lastTurnFailed` is required. Live frames: `status === "error"`. Not-live frames: `agent-stream-members.ts:43`, the ending frame (`AgentStreamSequence`; `CollaborationAgentPresentationAdapter`), `team-run-agent-access.ts:87` (idle shutdown), `remote-run-view-provider.ts:140` (no live entry), `stored-team-package-snapshot.ts:15` | the run's `config.memoryDir`, else the member's stored location (`AgentRunMemoryLocator`) | the stream status handlers → the context's status word through `displayedRunStatus` |
| **Run status feed** (`/ws/run-status`, `run-status-service.ts` → `api/websocket/run-status.ts`): `RunAgentAnswer` gains `lastTurnFailed`; the serialized agent status message carries it | live answers (`answerOf`, `answerOfFrame`): `status === "error"`. Every `OFFLINE` answer (`:51,210,225,252,266`) becomes `offlineAnswerOf(memoryDir)`; `allOffline` recomputes it per agent | `RunStatusSources.agentsOf(root)` entries gain `memoryDir` (the stored run already lists its agents from their files); a peer run's agents: from the peer's own answer | `runStatusStore` keeps `turnFailed[agentRunId]` beside `statuses`; the status word of `useMobileRunTree.ts:79-84`, `WorkspaceTeamExecutionTree.vue:116`, `AgentRunTaskRows.vue:83`, `AgentOrgRunMemberTree.vue:160` goes through `displayedRunStatus`; `isLive`/`isRunLive` unchanged |
| GraphQL standalone run list item (`agent-run-history-service.ts:208-220`; `AgentRunStatusProjectionService` projections) | `lastTurnFailed: turnFailedOf(status, memoryDir)` | the metadata's `memoryDir`; the synchronous catalog list: `getStandaloneLocation(runId)` | `runStatusOf(status, lastTurnFailed)` (`runHistoryReadModel.ts:99-108`): `lastKnownStatus` ERROR when the status word is Error; `isActive` unchanged (Error from `status` still means live) |
| GraphQL Team member rows (`team-run-history-service.ts:222-223`) | the same | the locator over the stored tree | `runListProjection.ts:63,99` via `runStatusOf(status, lastTurnFailed)` |
| Org unit rows (`org-view-composition.ts:46`) | the same | the locator | the Org tree's status word |
| Project task root view (`task-root-view-builder.ts`, `TaskRootStatus` view) | an open Task's worker not live: from its memory directory; a closed Task: `false` (DEC-018) | the worker's root agent location | the task row's status word |

AR-004(c): an open run context's liveness stays as today. `runStatusOf` keeps `isActive: true` for `status === error`, because `error` in `status` now always means a live agent. A stopped run's context reads `status: offline` with `lastTurnFailed: true`, so it is not active: Archive and Delete stay, and Stop is hidden. The Settings badge (`RunSubjectHeader.vue`, `ExistingRunSettings.vue:254-284`) takes its `error` state from `displayedRunStatus`.

### Not changed (named so nobody converts them)

`team-leaf-agent-statuses.ts:20`, `flat-team-execution-manager.ts:385`, `flat-team-agent-execution-handle.ts:64`, `configured-agent-execution-handle.ts:128`, the overlays, `running-agents.ts:48`, `run-status-service.ts:49` (`toStatus`), `agent-status-payload.ts` normalization, `collaboration-agent-execution-event.ts:58`, `team-agent-status.ts:34`, `agentStatusHint`. These all carry or read liveness.

A live agent restored with its open failure reads `status: error`. That is the same as a live failed agent before a restart, so `hasOpenExecutionWork` and running agents treat it as they always have.

### Cost

The not-live producers do one small synchronous read per not-live agent per answer. The feed reads at `startLocal` and at each `allOffline`. Old runs have no file: one failed `stat`.

### Stale text (AR-011)

Lines fixed in place: the suggestion row (`exclude`); UC-011 in Data Contract Validation and the walk; DS-007's result return; the stream handlers (`CONTINUE_TURN_RESULT`); the history provider's dependency row; the record-type row. The web's inter-agent row is `autobyteus-web/components/conversation/segments/InterAgentMessageSegment.vue`.

### Residual risk accepted

If Model Routing releases its claim (`no_fallback`, R-18) after a user's click got "Already continued.", that client shows Continue again only after a reload or the next status change. Model Routing's own "no fallback" notice tells the user what happened. Recorded; no new push.

### SR-006 walk

| Walk | Result |
| --- | --- |
| Phone run list, stopped failed run; failed member under a stopped Team (VIS-016, VIS-021a) | Fixed: feed `offlineAnswerOf(memoryDir)` → `lastTurnFailed` → Error |
| Desktop Team, Task and Org trees (feed) | Fixed, same |
| Stopped failed member of a live Team (U-001 candidate) | Error shown through the feed and the ending frame; it is not counted as running (`status` offline) |
| Web liveness readers | Pass: `status` unchanged |
| Open context of a stopped failed run | Not active; status word Error; Archive and Delete stay |
| Restart, failed run restored live | `status: error`, live, as before the restart |
| Dependencies | New edges: the listener → `turn-failure-store.ts` (type); the producers → `turn-failure-records.ts`. `projects → agent-execution` is a new direct edge inside an existing strongly connected component (reviewer's note); it does not break the dependency direction |

## SR-007 revision: the web consumer side of `last_turn_failed` (answers to ARCH-REV-003 AR-012, AR-011)

### Reading rule

- `last_turn_failed` is read only when `status` is `offline`. For a live agent it repeats `status === "error"`, and no reader uses it there.
- The status word and dot shown to the user come from one function, `displayedRunStatus(status, lastTurnFailed)` in `autobyteus-web/utils/runStatusDisplay.ts`. It returns `AgentStatus.Error` when `status` is `offline` and `lastTurnFailed` is true; otherwise it returns `status`.
- Renderers receive that shown status. Every liveness reader keeps reading the raw status: `isActive`, `runStatusStore.isLive`/`isRunLive`, `useBackgroundTaskPanelView`, `ChatComposer`, `AgentUserInputTextArea`, `MobileActivity`, `useAgentRunCollaborationSync`, `useTokenUsageWorkspaceScope`, `activeContextStore.currentStatus`, `runHistoryNavigationPatches`, `useDelegatedRunRows`, `delegatedRunLiveness`, `agentRunOpenCoordinator`.

### Where the web keeps the flag (one place per status source)

| Status source | Raw status today | Flag kept in | Set by |
| --- | --- | --- | --- |
| An open run's context (agent, Team member, Org unit) | `context.state.currentStatus` (`types/agent/AgentRunState.ts:44`) | `context.state.lastTurnFailed: boolean` (new, default `false`, beside `currentStatus`) | the agent, team and org stream status handlers, from `AGENT_STATUS.last_turn_failed`, wherever they set `currentStatus` (connect snapshot and every frame) |
| Run list items (GraphQL) | `RunTreeRow.currentStatus` (`utils/runTreeProjection.ts:22,57`), from `runHistoryReadModel.ts:234-239` and `runListProjection.ts:57-63` | `RunTreeRow.lastTurnFailed` (new), from the list item's `lastTurnFailed` | the read model and `runListProjection`; `mergeHistoryRowWithContext` (`runTreeLiveStatusMerge.ts:39-58`) overlays it from `context.state.lastTurnFailed` together with `currentStatus` |
| Run status feed | `runStatusStore.statuses[agentRunId]` | `runStatusStore.turnFailed[agentRunId]` (new), getter `lastTurnFailedOf(id)` | `runStatusStore.apply` from the feed's agent answer |
| Project task roots | the root view's status | the root view's `lastTurnFailed` | the server's task root view (SR-006) |

### Renderers and their change (found by searching for `currentStatus`, `<StatusDot`, `AgentStatusDisplay`, `mobileRunSubjectLine`, `mobileRunActivityLabel`)

| Renderer | Source | Change |
| --- | --- | --- |
| `components/workspace/agent/AgentWorkspaceSurface.vue:15`, `components/workspace/team/TeamWorkspaceSurface.vue:15` (desktop run header, `AgentStatusDisplay`) | context | `:status="displayedRunStatus(state.currentStatus, state.lastTurnFailed)"` |
| `components/mobile/runScreen/MobileRunTargetView.vue:75-76`, `components/mobile/views/MobileRunSettings.vue:80-81` (phone header and Settings line, `mobileRunSubjectLine`; the user's reported "Stopped · in job application team") | context | `status: displayedRunStatus(state.currentStatus, state.lastTurnFailed)` |
| Settings badge `RunSubjectHeader.vue`, `ExistingRunSettings.vue:254-284` | context | badge `error` state when the shown status is Error (VIS-015); its active/stopped part keeps reading liveness |
| `components/workspace/running/TeamMemberRow.vue:47` (desktop Team member row) | the member context, else `memberStatus` | shown status from `memberContext.state` with its flag; `memberStatus` comes with `memberLastTurnFailed` from the same source (the team context's member) |
| `components/workspace/history/RunDefinitionGroups.vue:81`, `components/runList/RunListRow.vue:37` (desktop run list rows) | `RunTreeRow` | `:status="displayedRunStatus(run.currentStatus, run.lastTurnFailed)"` |
| `components/workspace/history/WorkspaceStableExecutionRow.vue:61` (a Team's or Org's own member rows in the run tree) | `RunTreeRow` (`row.row`, the read model's row merged with context) | the same, from `row.row.lastTurnFailed` |
| `components/workspace/history/WorkspaceDelegatedRunRow.vue:66-70` (delegated and task rows) | the feed, through `runTreeDisplayRows.ts:62,73` (`input.statusOf`) | `runTreeDisplayRows` takes `turnFailedOf(row, id)` beside `statusOf` (agent rows: `runStatus.lastTurnFailedOf(id)`; team rows: `false`); `RunHistoryDelegatedRunRow` gains `lastTurnFailed`; the dot shows the shown status. Its callers (`WorkspaceTeamExecutionTree.vue:112-116`, `AgentRunTaskRows.vue:80-83`, `useMobileRunTree.ts:79-84`) pass `turnFailedOf` |
| `components/workspace/history/AgentOrgRunMemberTree.vue:21,160` | feed `statusOf` | adds `shownStatusOf(id) = displayedRunStatus(statusOf(id), runStatus.lastTurnFailedOf(id))` for the dot |
| `utils/mobile/mobileRunListRows.ts:98,115` → `MobileRunRow.vue:96` (phone run list rows; `mobileRunActivityLabel`) | `:98` the feed display row, `:115` `RunTreeRow` | `activityOf(…)` receives the shown status (`displayedRunStatus(row.currentStatus, row.lastTurnFailed)`), so the row's `status` and label are the shown ones; the phone row has no liveness reader of `row.status` |
| `components/projects/ProjectTaskWorkers.vue:36` (`taskRootPresentation.ts`) | task root view | `presentation.state` is `error` when the root's status is `offline` and `lastTurnFailed` (label `projects.root.status.error` exists) |
| `TeamAggregateStatusDot.vue` (a Team's own aggregate dot), `resolveTeamStatus` for `org_team` | team status | superseded by SR-008: the Team rule applies to the members' shown statuses |

### `runStatusOf` row corrected

`runStatusOf(status)` (`runHistoryReadModel.ts:99-108`) is unchanged; SR-006's `runStatusOf(status, lastTurnFailed)` is withdrawn. `isActive` and `lastKnownStatus` keep their meaning. No component renders `lastKnownStatus`. The shown status comes only from `displayedRunStatus` at the renderers above.

### Files (web, beyond SR-004..SR-006)

`utils/runStatusDisplay.ts` (Add `displayedRunStatus`); `types/agent/AgentRunState.ts`; the agent, team and org stream status handlers; `utils/runTreeProjection.ts`, `stores/runHistoryReadModel.ts`, `utils/runListProjection.ts`, `utils/runTreeLiveStatusMerge.ts`; `stores/runStatusStore.ts`; `utils/runTree/runTreeDisplayRows.ts`; `utils/mobile/mobileRunListRows.ts`; `utils/projects/taskRootPresentation.ts`; and the renderers in the table.

### SR-007 walk

| Walk | Result |
| --- | --- |
| Phone header of a stopped failed member ("Stopped · in job application team", the user's report) | Fixed: "Error · in job application team" via the context flag |
| Phone run list row, delegated row, Org row | Fixed: feed or list flag → shown status |
| Desktop header, run list rows, Team member row, Team/Org/Task tree rows, task roots | Fixed |
| A stopped failed run's actions, background panel, composer | Pass: they read the raw status |
| A Team's aggregate dot | Superseded by SR-008 |

## SR-008 revision: a Team row follows the Team rule over its members' shown statuses (answers to ARCH-REV-004 AR-013)

SR-007 left a Team's own dot unchanged. That contradicted the approved UI spec:
- UXJ-001: "a Team member's row reads Error and its Team row follows the Team rule";
- VIS-016: red dots on the failed runs and on the Release Team;
- the runnable reference: `mobile-world.mjs:59-66`.

The Solution Designer judged the spec right and SR-007's decision wrong, for three reasons:
- a collapsed Team row is where the user first sees a member's failure on the phone, the user's own case;
- a live Team already turns red when a member fails;
- the same failure should not stop showing when the member or the Team stops.

SR-007's Team-dot row is withdrawn.

### The rule

- The Team rule stays as it is (`busy > background > error > idle > offline`, `workspaceTeamAggregateStatus.ts`, autobyteus-448 DEC-004). For display only, it now applies to the members' shown statuses.
- One web function, `displayedTeamStatus(teamStatus, anyMemberLastTurnFailed)` in `utils/workspaceTeamAggregateStatus.ts`. It returns `AgentStatus.Error` when the flag is true and `teamStatus` is `idle` or `offline`; otherwise it returns `teamStatus`. That equals folding Error into the members' statuses, because Error ranks above idle and offline and below running.
- Background tasks keep their existing precedence: `teamActivityOf` runs after it, unchanged.
- A Team's liveness keeps reading its raw run state (`isRunLive`, `team.isActive`).

### Where the Team's flag comes from (one carrier per source)

| Source | Flag | Producer |
| --- | --- | --- |
| Run status feed, a Team or Org run's own state (`RunState`, `run-status-service.ts:140-150`) | `RunState.lastTurnFailed` (new): `answers.some(a => a.status === "offline" && a.lastTurnFailed)`; for an agent run, its own answer's flag when offline | the server's `state` getter, beside the unchanged `foldTeamAggregateStatus`. `tellState`'s equality check (`:196`) includes the flag, and the serialized run state carries it. A stopped Team still has its members' answers from `agentsOf` with their memory directories (SR-006) |
| An Org's mounted team (`org_team`) and a delegated team's rows in a Team run tree | the member rows' flags already on the web (SR-007: `runStatusStore.lastTurnFailedOf`, `RunTreeRow.lastTurnFailed`, delegated rows' `lastTurnFailed`) | folded on the web where these rows are folded today |

### Team-row renderers and their change

| Renderer | Today | Change |
| --- | --- | --- |
| `teamRunStatus(team)` (`workspaceHistoryTeamBranchStatus.ts:40-43`). Read only for display: `RunListRow.vue:38`, `RunDefinitionGroups.vue:248`, `mobileRunListRows.ts:120` (the phone's collapsed Team row), and through `teamDefinitionGroupStatus` (`:46-47`) `RunDefinitionGroups.vue:176` (the definition group row) | feed run state `status` | returns `displayedTeamStatus(state.status, state.lastTurnFailed)`; the group row folds those shown statuses with `resolveTeamStatus` as today |
| `teamBranchStatus(rows, teamRow, runAlive)` (`:20-34`) → `WorkspaceTeamExecutionTree.vue:181` | `resolveTeamStatus(rows' raw statuses, runAlive)` | `displayedTeamStatus(resolveTeamStatus(raw, runAlive), rows' agent rows .some(lastTurnFailed && status offline))` |
| Delegated Team rows: `runTreeDisplayRows.ts:87` `teamStatus` → `WorkspaceDelegatedRunRow.vue:73-77,267-275`. Callers: `WorkspaceTeamExecutionTree.vue:112-116`, `AgentRunTaskRows.vue:80-83`, `useMobileRunTree.ts:79-84` | the team row's run state `status` | `turnFailedOf(row, id)` (SR-007) answers `runStateOf(team).lastTurnFailed` for team rows, not `false`; `teamStatus = displayedTeamStatus(status, turnFailedOf(...))` |
| Org mounted team: `AgentOrgRunMemberTree.vue:174` → `:62`; `useMobileRunTree.ts:82` | `resolveTeamStatus(statusIds.map(statusOf), true)` | `displayedTeamStatus(that, statusIds.some(runStatus.lastTurnFailedOf))` |

Unchanged: `resolveTeamStatus`, `foldTeamAggregateStatus` and `foldSharedTeamAggregateStatus` (they stay the raw fold for every other reader), `teamActivityOf`, and `TeamAggregateStatusDot` (it shows the status it is given).

### SR-008 walk

| Walk | Result |
| --- | --- |
| Phone, collapsed Team row of a live Team whose member's turn failed and whose run then stopped (the user's case) | Error: the feed's `RunState.lastTurnFailed` → `teamRunStatus` → `displayedTeamStatus` |
| Phone and desktop: a stopped Team with a failed member (VIS-016, "Release Team") | Error |
| A live Team with a busy member and another failed member | Running (busy ranks first), as in the Team rule |
| A Team with a failed member and background tasks running | background, as `teamActivityOf` already does |
| Desktop definition group row; delegated Team rows; Org mounted team | Error by the same function |
| The Team's Stop button and liveness | Unchanged: they read the raw run state |

## SR-008 note: media in a failed call's kept input (DEC-019, implementation question)

In `LlmRequestAssembler`, when the failed call restores its recovery snapshot, the kept user message stays but loses its media (`image_urls`, `audio_urls`, `video_urls`). That keeps the text for Continue and never asks a provider for media it refused. This is one rule, in that one place. The raw trace keeps the media for history. `llm-phase-tool-protocol-recovery.test.ts` "rolls back one failed image request…" changes to: the working context keeps the text without the image, and the next text-only turn works without the image.

## SR-008 note: adjacent user messages are merged by the existing finalizer (implementation deviation, accepted)

The design said `LlmRequestAssembler.buildRequestPackage` would merge adjacent user messages for every provider. The implementation found that the working context's existing finalizer already does this: `autobyteus-ts/src/memory/working-context-finalizer.ts`, `mergeUserMessages`, which records `composed_user` provenance. It keeps one user message wherever two follow each other, so no new merge code was added.

The media rule (DEC-019) uses that provenance: a merged message loses only the media its failed input added (`withoutAcceptedInputMedia`, commit `1d8ea66ca6`).

Evidence:
- `tests/unit/agent/llm-request-assembler.test.ts`;
- `tests/unit/agent/loop/llm-phase-tool-protocol-recovery.test.ts`;
- a live Anthropic request, `tests/integration/agent/failed-call-keeps-input-live.test.ts` (red without the change, green with it).

The architecture reviewer accepted it as a deviation recorded in the implementation handoff. There is one owner of the merge: the finalizer.

## SR-008 note: base refresh onto autobyteus-90 (2026-12-11); the native kept-input rule now comes from 90

`origin/personal` (`f527ea0a18`) was merged into this branch. It includes autobyteus-90 (merge `b8bd6d6a35`), which implemented the same rule as REQ-006 + DEC-019 in its own, more general form (90's REQ-013, commit `d4a5aea418`). There:
- `LLMRequestAssembler.assembleRequest(inputs, …)` appends every accepted input before the recovery snapshot;
- the snapshot records each input's position (`memory/accepted-input-media.ts`);
- `LlmRequestRecovery.restore` removes those inputs' media, unless `acceptedInputMedia: 'keep'`, and persists the working context.

Resolution: in `autobyteus-ts/src/agent/llm-request-assembler.ts` and its two unit tests (`tests/unit/agent/llm-request-assembler.test.ts`, `tests/unit/agent/loop/llm-phase-tool-protocol-recovery.test.ts`), personal's version is taken as is. 83's `withoutAcceptedInputMedia` (commit `1d8ea66ca6`) is dropped: it was the same rule with a second owner. REQ-006 and DEC-019 are unchanged as behavior; their one owner is now 90's recovery restore. 83's live check `tests/integration/agent/failed-call-keeps-input-live.test.ts` stays, as the evidence for REQ-006 on the merged code. Rebuilt contract `dist` maps were regenerated from the merged source.

## SR-009 revision: a failure is a raw trace record of the run's own traces (the user's decision, 2026-12-11; authoritative where it differs from the sections above)

The user decided on 2026-12-11 that a failed turn is recorded in the run's raw traces, not in a separate `turn_failures.jsonl`. This reverses the choice to keep the separate file (ARCH-REV-003 round, SR-007). His reasoning: the raw traces are the run's one source; each raw trace file belongs to one runtime (a runtime switch archives the old file and starts a new one), so a failure is written where it happened, and each consumer reads only the record types it needs. Intended behavior is unchanged (REQ-001..REQ-013 and every UC). This is a Design Impact.

What stays: the failure rule (`AgentTurnFailures`, DS-002), the run event and wire `TURN_FAILED`, `last_turn_failed` on every carrier and the web's display functions (SR-006..SR-008), `CONTINUE_TURN` / `CONTINUE_TURN_RESULT`, the claims (DEC-016), the continuation's sequence, the picker, the suggestion and the preface. Only where the failure is kept, and how "closed" and "continued" are known, change.

### Data contract: the `turn_failure` raw trace

| Record | Stored Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Raw trace `turn_failure` | the run's active raw trace file (`<memoryDir>/raw_traces_active.jsonl`); later archived with its turn like any record | `id`, `ts`, `turn_id`, `seq`, `source_event` (`"TURN_FAILED"`) | the common raw trace fields; `turn_id` is the failed turn | `AgentRunMemoryRecorder` (server), for every runtime (below) | history replay; the open-failure reader; the continuation (`from` of a switch); the work journal shows it as a plain record line |
| | | `trace_type` | `"turn_failure"` (`TURN_FAILURE_TRACE_TYPE`, autobyteus-ts `memory/turn-failure-trace.ts`, beside `OUTPUT_LIMIT_RECOVERY_TRACE_TYPE`) | | |
| | | `content` | the error message, as on the wire (QR-001) | | card |
| | | `error_code` | as the old `code` | | card (removes the turn's error rows) |
| | | `error_kind` | `"usage_limit"` or `null` | | card text (REQ-003) |
| | | `runtime_kind`, `llm_model_identifier` | the launch the turn failed on | | card; continuation (`from`) |

- A later classification (usage limit found afterwards) appends a second `turn_failure` record for the same `turn_id`; a reader takes the latest record of a turn. The same rule the old file had, append-only.
- `RawTraceItem` gains the four fields on `turn_failure` only, the way `preface` is kept on `user` and `system_task_notification` only (`toDict`, `fromDict`, `RawTraceItemOptions`); `ExternalRuntimeMemoryWriter.buildRawTrace` and `RuntimeMemoryTraceInput` gain the branch; `raw-trace-record-normalizer.ts` reads them.
- Not stored any more: the `closed` and `continued` lines. Both are read from the traces themselves (below).
- Example (a Claude failure, classified later; the Continue notice of the next turn follows):

```jsonl
{"id":"rt_1765292926002_…","ts":1765292926.002,"turn_id":"turn_c41","seq":7,"trace_type":"turn_failure","content":"Claude AI usage limit reached","source_event":"TURN_FAILED","error_code":"CLAUDE_TURN_FAILED","error_kind":null,"runtime_kind":"claude_agent_sdk","llm_model_identifier":"opus"}
{"id":"rt_1765292927410_…","ts":1765292927.41,"turn_id":"turn_c41","seq":8,"trace_type":"turn_failure","content":"Claude AI usage limit reached","source_event":"TURN_FAILED","error_code":"CLAUDE_TURN_FAILED","error_kind":"usage_limit","runtime_kind":"claude_agent_sdk","llm_model_identifier":"opus"}
{"id":"rt_1765293100000_…","ts":1765293100.0,"turn_id":"turn_d07","seq":1,"trace_type":"system_task_notification","content":"Continue the task where it was left off.","source_event":"SYSTEM_TASK_NOTIFICATION","sender_id":"system.failed_turn_continue","message_id":"…"}
```

### Derived facts (one reader: `turn-failure-records.ts`, rewritten over raw traces)

- **Open failure.** The run's latest turn ended with a `turn_failure` record, and no record of a newer turn follows it. "Newer turn" means a record with another real turn id; the runtime-switch marker (turn id `runtime_switch`), `system_instruction` records and the turn's own later records do not count.
- **Continued.** The first record of the newer turn is a `system_task_notification` from a continue sender: `FAILED_TURN_CONTINUE_SENDER_ID` (the user's Continue) or `USAGE_LIMIT_NOTICE_SENDER_ID` (Model Routing's continue). Both runtimes already record these notices with their sender: the server's accumulator for Codex and Claude (`RECORDED_SYSTEM_NOTICE_SENDER_IDS`), and the native input ingest for the native runtime. Model Routing's no-fallback notice (R-18) is not a turn record: it is published with no turn and, after the turn ended, recorded under no newer turn, so it does not close the failure.
- **Closed, not continued.** The newer turn began with anything else, such as a typed message.
- **After a runtime switch.** The old runtime's failure is the last turn record of the archived file, and the new active file starts with the marker. When the active file holds no turn record (marker and `system_instruction` only), the reader reads the end of the latest archive segment (the manifest names it). A switch with Continue writes the Continue notice into the new file, which closes the failure. A switch without one leaves it open, as before, since nothing ran since it failed.

The reader keeps its signatures, so the ~11 not-live status callers (`turnFailedOf(status, memoryDir)`, `openTurnFailureOf(memoryDir)`, `flagOnFirstRead`) do not change:
- `openTurnFailureOf(memoryDir)` reads the active file **backwards from its end**. It stops at a `turn_failure` (open), at a record of another turn, or at a `user`, `assistant`, `reasoning` or `tool_call` record of the latest turn (not open: the failure record is written after these, see the writer's ordering). It never parses the whole file.
- `readTurnFailures(rawTraces)` takes the trace list history already reads (archives and the active file) and folds the latest record per turn.
- Cost, measured on this node's 707 active files (`/tmp/tailprobe2.mjs`, investigation notes): reading the last turn record takes 0.56 ms median and 1.94 ms p99 per file. It reads 64 KB at most (one chunk), all 707 together in 430 ms. A whole-file parse of the largest file (30 MB) takes 160 ms; a scan of its whole last turn takes 120 ms. The stop rule above keeps the read to the tail.

### Writers: one decider, one writer of this record, every runtime

- The decider stays `AgentTurnFailures` (server) for every runtime. The native runtime has no `TURN_FAILED` of its own: the rule derives it from the native diagnostic `ERROR` and the error answer, and the usage-limit classification is found on the server.
- The writer is `AgentRunMemoryRecorder`, in its existing per-run queue. Its `whenPersisted(runId)` already orders the stream sequence and the claim:
  - **Codex and Claude:** `RuntimeMemoryEventAccumulator.recordRunEvent` gains `TURN_FAILED`. It first flushes the turn's open segments, then appends the `turn_failure` record, so the record follows every assistant and reasoning record of its turn.
  - **Native:** the recorder today skips native runs (`isRecordable`), since the native runtime writes its own traces. For a native run it attaches a failure-only listener that appends `turn_failure` on `TURN_FAILED` through an `ExternalRuntimeMemoryWriter`. The writer is created on the first failure, so attaching a run reads nothing. Its writes go into the same per-run queue, so `whenPersisted(runId)` now covers a native run's failure record too (today it resolves at once for a native run). The native runtime has written the turn's records by then: it writes a call when the call settles, before it reports the error answer (`agent-run-memory-recorder.ts` comment on `whenPersisted`, `llm-phase.ts` restore before the notify).
- Why the server appends into the native runtime's file, rather than the native runtime writing it, is a correction to what the Solution Designer told the user in conversation. The fact is decided on the server, including the later classification, which the native runtime never sees. The server already writes into native files: `RuntimeSwitchRecorder` writes the marker and rotates them. Every native store operation is synchronous in the same process, and its rewrites (`pruneRawTracesById`, `prunePreparedCompactionArchive`, `rewriteActiveWithoutTraceIds`) re-read the file from disk and remove by id. An appended record is therefore kept: never lost, never selected by compaction (selection comes from working-context message ids). The record belongs to the file's runtime, written once, in order.
- The native request builder never reads it: working-context messages are built from inputs and answers, not from raw trace types, and compaction selects by message raw trace ids. This is the same as `llm_request_recovery`.

### Claims, restore and the continuation

- `TurnFailureStore` becomes `TurnFailureClaims` (`turn-failure-claims.ts`): memory only, no file. It keeps:
  - `claim(runId, turnId)` and `claimOpen(runId)`, which first await `AgentRunMemoryRecorder.whenPersisted(runId)` so that a just-emitted failure is visible, then read the open failure through the reader;
  - `release`;
  - `markContinued(runId, turnId)`, which moves the turn into a small per-run set of continued turns. A second click in this process answers "Already continued." even before the Continue notice's record is written. After a restart it is answered from the traces ("Continued", above).
  `bind`, `appendFailure`, `appendClosed` and the file queue are removed.
- `TurnFailureRecorder` is removed. Writing moves to the memory recorder; `closed` is derived; and `attachToRun`'s open turn (lifecycle `error` restored after a restart) becomes a call to `openTurnFailureOf(memoryDir)` at attach, in `agent-run-resource-manager.ts` where the recorder was attached.
- `FailedTurnContinuation.failureOf` reads the failure record of the turn from the run's traces (default: `readTurnFailures` over the active file, then the latest archive segment). Its sequence and outcomes are unchanged.
- History: `turn-failures-into-replay.ts` and the merge in `local-memory-run-view-projection-provider.ts` are removed. `raw-trace-to-historical-replay-events.ts` turns each turn's latest `turn_failure` record into the existing `HistoricalReplayTurnFailureEvent` where it stands in the traces: after the turn's rows, since it is written after them. `history-run-events.ts` is unchanged. `team-run-history-service.ts` keeps its `turnFailedOf` call.
- `AgentMemoryService`'s doc comment loses `turn_failures.jsonl`.

### Persisted data

- Additive record type in existing files. Old traces have no `turn_failure` and read as "no failures" (tolerant reader); readers that do not know the type skip it (checked: replay, hand-over reader, activity inspector and native selection pick by type; the work journal shows unknown types as "Record (type)").
- `turn_failures.jsonl` never shipped (83 is unmerged and unpushed), so there is nothing to migrate and no reader of it is kept. Decision: `Directly Usable — No Migration`.

### Files

| File | Change |
| --- | --- |
| `autobyteus-ts/src/memory/turn-failure-trace.ts` | new: `TURN_FAILURE_TRACE_TYPE` |
| `autobyteus-ts/src/memory/models/raw-trace-item.ts` | the four fields on `turn_failure` |
| `autobyteus-server-ts/src/agent-memory/domain/memory-recording-models.ts`, `store/external-runtime-memory-writer.ts`, `services/raw-trace-record-normalizer.ts` | the trace input branch and the normalized fields |
| `autobyteus-server-ts/src/agent-memory/services/runtime-memory-event-accumulator.ts` | `TURN_FAILED`: flush the turn's segments, append the record |
| `autobyteus-server-ts/src/agent-memory/services/agent-run-memory-recorder.ts` | the native failure-only listener |
| `autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-records.ts` | rewritten over raw traces; same exported readers, plus the trace fold |
| `.../turn-failures/turn-failure-store.ts` → `turn-failure-claims.ts` | memory only |
| `.../turn-failures/turn-failure-recorder.ts` | removed |
| `.../turn-failures/failed-turn-continuation.ts` | `failureOf` default over the traces |
| `autobyteus-server-ts/src/run-history/projection/transformers/turn-failures-into-replay.ts` | removed |
| `.../transformers/raw-trace-to-historical-replay-events.ts`, `providers/local-memory-run-view-projection-provider.ts` | the `turn_failure` case; the merge removed |
| `agent-run-resource-manager.ts`, `compositions/{failed-turn-continuation,collaboration,run-events,build-studio-server}-composition.ts`, `usage-limit-switch-listener.ts`, `standalone-application-host/start-standalone-application-host.ts` | wiring: claims instead of store and recorder; restore through the reader |
| `tests/integration/run-history/application-run-visibility.integration.test.ts` | the fixture's `statusPayload` (IMP-08) |

### SR-009 walk

| UC | Path | Result |
| --- | --- | --- |
| UC-001/002 (Codex limit) | ERROR → `TURN_FAILED` → accumulator flushes, appends `turn_failure` → stream confirms after `whenPersisted` | the card live; on reload the replay places it after the turn's rows |
| UC-003 (native) | diagnostic ERROR + error answer → `TURN_FAILED` → failure-only listener appends to the native file | the same; the native request never contains it |
| UC-007 (stopped run in a list) | `turnFailedOf("offline", dir)` → tail read | Error while open; ≤ 64 KB read |
| UC-004/005, UC-011 | claim after `whenPersisted` → notice posted → `markContinued` (memory) → the notice's record opens a newer turn | a second click: "Already continued." from memory; after a restart, from the notice's sender |
| UC-010 (typed message) | the `user` record of a newer turn | closed; Continue answers "This turn can no longer be continued." |
| UC-012 (continue fails again) | a new `turn_failure` of the continue's turn | that one is open |
| UC-013 (Switch and continue) | `failureOf` reads `runtime_kind`/`llm_model_identifier` from the active file → switch archives it → the Continue notice in the new file | the card stays where it was (replay reads archive then active); closed by the notice |
| Switch without Continue | active holds only the marker → the reader reads the latest archive segment's end | still open, as before |
| UC-008 (Model Routing) | `claimOpen` → switch → its continue notice (`USAGE_LIMIT_NOTICE_SENDER_ID`) in the new file | continued; R-18's no-fallback notice closes nothing |
| Restart | `openTurnFailureOf(dir)` at attach → lifecycle `error` | as before |
| QR-003 (old run) | no `turn_failure` records | no failures |

- Classification: unchanged, `Large` / `High`, since the scope of the ticket is the same. This round shrinks the server's storage by one file format, one writer class and one merge.

## SR-010 revision: the derived facts by turn identity, and the archive walk (answers to ARCH-REV-006 AR-014, AR-015; authoritative where it differs from SR-009's "Derived facts")

Both findings were verified against the code:
- AR-014: `AgentTurnFailures.classify` re-emits a turn's failure with no check for a newer turn (`agent-turn-failures.ts:113-120`). A late classification of turn T is therefore appended after a newer turn's records, possibly into the next runtime's active file after a switch.
- AR-015: the switch rotation archives everything through the watermark as one segment (`run-memory-file-store.ts:300-312`), so a second switch with no turn in between leaves a newest segment that holds only the first marker.

Decision: keep the late classification, so the stored card keeps its usage-limit text (REQ-003), and define every derived fact by turn id, not by position in the file. The reviewer's alternative, dropping a classification once a newer turn started, was not chosen: it loses `usage_limit` on the card, and it still leaves the after-a-switch case, where no newer turn exists but the record lands in the next file.

### The rules (`turn-failure-records.ts`, the one reader)

The reader works over the run's trace records in order: the archive segments in manifest order, then the active file. A **turn record** is any record except a `turn_failure`, a switch marker (turn id `runtime_switch`) or a `system_instruction`.

- **The latest turn L** is the turn of the last turn record.
- **The open failure** is L's latest `turn_failure` record, if L has one. A `turn_failure` of another turn, wherever it stands, never makes that turn open. It only updates that turn's fields (the old fold's sticky `closed`, now implied by the turn's identity).
- **The turn after T** is the turn of the first turn record after T's last turn record.
- **Continued (T)**: T is not L, and the turn after T has, *among its records*, a `system_task_notification` from a continue sender (`FAILED_TURN_CONTINUE_SENDER_ID` or `USAGE_LIMIT_NOTICE_SENDER_ID`). It need not be the turn's first record, because a recorded preface such as the restart notice can come first (MP-011).
- **Closed, not continued (T)**: T is not L, and the turn after T has no such notice.
- **A turn's failure fields** come from its latest `turn_failure` record (a classification replaces the first).

### The backward read (open failure, `turnFailedOf`, restore at attach)

`openTurnFailureOf(memoryDir)` reads backwards, chunk by chunk, with no size cap. It first reads the active file. When the active file has no turn record, it reads the archive segments from newest to oldest, in the manifest's order. On the way back it:
1. collects `turn_failure` records by turn id, and skips markers and `system_instruction` records;
2. takes the first turn record it meets as L's;
3. keeps reading L's records until it meets L's `turn_failure` (open, with the latest such record's fields, collected or found later on the way back), a record of another turn, or a `user`, `assistant`, `reasoning` or `tool_call` record of L. L's first `turn_failure` is written after all of these (the writer flushes the turn first), so meeting one before any of L's `turn_failure` records means L did not fail.

The 64 KB from the measurement is what the read takes on this node's files, not a cap. The read is bounded by L's records after its last conversation record, plus any segments that hold only markers.

The archive read uses autobyteus-ts `RunMemoryFileStore`'s public methods, which delegate to `RawTraceArchiveManager`:
- `listCompleteRawTraceArchiveSegments()` gives the manifest's complete segments in order;
- `getCompleteRawTraceArchiveSegmentPathByFileName(fileName)` gives each segment's path for the same backward read;
- a pending segment is skipped, as every reader of the archive does today.
That adds a new edge: `agent-execution/turn-failures` → `autobyteus-ts/memory/store`, already imported by `agent-memory/store` and `agent-memory/services`. A small backward-line reader (`readJsonlRecordsBackwards(filePath)`, a generator of parsed records, last line first, skipping a damaged end line under `jsonl-log-file.ts`'s line rule) was planned beside the reader in `agent-execution/turn-failures/`. **Withdrawn by SR-011:** `jsonl-log-file.ts` already owns backward reading; the scan is added there and exposed by `RunMemoryFileStore`.

### Claims after a restart, and the replay

- `claim(runId, T)`, with nothing in memory for T: open if T is L's open failure; `already_continued` if Continued (T); otherwise `not_continuable`. In-process, the memory set from `markContinued` answers first, as in SR-009.
- The replay folds `turn_failure` records by turn id first. It emits one `HistoricalReplayTurnFailureEvent` per failed turn, with the latest record's fields, in that turn's group (`buildReplayTurnGroupId(turnId)`) after its last turn record. A late record, even in a later segment or the next runtime's file, never opens a second group and never moves the card. A turn with no turn record (none written before it failed) is placed at its first `turn_failure` record.

### Walk rows added (the SR-009 walk stays; these are the AR-014/AR-015 cases)

| Case | Records (in file order) | Reader | Result |
| --- | --- | --- | --- |
| Late classification after a newer turn, T2 succeeds | T…, `turn_failure(T)`, Continue notice (T2), T2…, `turn_failure(T, usage_limit)`, T2… | L = T2, no failure | not Error; T's card shows the usage-limit text in T's group; after a restart, `claim(T)` → `already_continued` (the notice is among T2's records) |
| UC-012, T2 fails, then T is classified | …, `turn_failure(T2)`, `turn_failure(T, usage_limit)` | L = T2 (T's record is skipped as another turn's) | T2 open; `claim(T2)` claimed; `claim(T)` → `already_continued` |
| UC-012, T classified before the Continue | `turn_failure(T)`, `turn_failure(T, usage_limit)`, Continue (T2) …, `turn_failure(T2)` | L = T2 | T2 open |
| Restart preface before Continue | `turn_failure(T)`, restart notice (T2), Continue notice (T2), T2… | turn after T = T2; a continue sender among its records | `already_continued` |
| A typed message after the failure | `turn_failure(T)`, `user` (T2) … | turn after T has no continue sender | `not_continuable` ("This turn can no longer be continued.") |
| Two switches after `switched_not_continued` | segment k: T…, `turn_failure(T)`; segment k+1: marker 1 (+ `system_instruction`); active: marker 2 (+ `system_instruction`) | active and segment k+1 have no turn record → segment k → L = T | T open: Error, and Continue works |
| Late classification after a switch, no newer turn | segment: T…, `turn_failure(T)`; active: marker, `turn_failure(T, usage_limit)` | the active record is collected; L = T from the segment | T open with `usage_limit` |

## SR-011 revision: the backward read belongs to the JSONL owner (answers to ARCH-REV-007 AR-016; authoritative where it differs from SR-010)

AR-016 was verified, and SR-010's sentence "Nothing else reads backwards today" was wrong. autobyteus-ts `memory/store/jsonl-log-file.ts` owns chunked JSONL reading, and it already reads backwards in `readLastJsonlRecord` (`:212-235`, used by `RunMemoryFileStore.readLastActiveRawTraceId`, `:252`). Its line rule's helpers (`splitLines`, `parseCompleteRecord`) are private to it. SR-010's server-side `readJsonlRecordsBackwards` would have been a second owner of that rule, so it is withdrawn.

- `jsonl-log-file.ts` gains `scanJsonlRecordsFromEnd(filePath, visit)`, beside `scanJsonlRecordsFromStart` (`:167`) and with the same contract mirrored:
  - read-only, in 64 KB chunks from the end, and bounded by the visitor: it visits the complete records last first until `visit` returns `false` or the file's start is reached;
  - a line split across a chunk edge is joined before it is parsed;
  - a damaged end is skipped, as `readLastJsonlRecord` does; damage before it ends the scan, as the forward scan does;
  - a missing file visits nothing.
  `readLastJsonlRecord` may be re-expressed over it; that is the implementation's choice, with no change in behavior.
- `RunMemoryFileStore` exposes it as `scanActiveRawTracesFromEnd(visit)` (beside `scanActiveRawTraces`, `:260`) and `scanCompleteArchiveSegmentFromEnd(fileName, visit)` (a complete segment only; a name that is not a complete segment visits nothing). The archive walk keeps `listCompleteRawTraceArchiveSegments()` for the order.
- `turn-failure-records.ts` reads only through `RunMemoryFileStore`. The edge stays `agent-execution/turn-failures` → `autobyteus-ts/memory/store`, and no file reader is added on the server.
- File table: the server backward reader is removed. These rows are added:
  - `autobyteus-ts/src/memory/store/jsonl-log-file.ts`: `scanJsonlRecordsFromEnd`;
  - `autobyteus-ts/src/memory/store/run-memory-file-store.ts`: the two store methods.
  
  Tests: the line-rule cases of the forward scan, mirrored (a split line, a damaged end, damage before it, an empty or missing file, and the visitor stopping).
- The rules, the walk and every other part of SR-010 are unchanged.

### Residual accepted (the reviewer's note, not a finding)

R-18's no-fallback notice carries no turn id (`usage-limit-switch-listener.ts:138`). If a typed message has started T2 at that moment, the notice is recorded under T2 with `USAGE_LIMIT_NOTICE_SENDER_ID`. After a restart, Continued(T) then answers "Already continued." instead of "This turn can no longer be continued." Both texts refuse the click, and only a client left open across the restart can click the old card. Telling the two notices of one sender apart would add a field for a refusal-text difference, so the rule is left as it is.

## SR-012 revision: the reader is a leaf, the continuation sits with the roots (answers to CRR-001 CR-002; authoritative where it differs from the Dependency Rules above)

CR-002 was verified (`evidence/code-review/CRR-001-module-graph-result.txt`): at depth 2 the branch adds `agent-execution/domain ↔ agent-execution/turn-failures` and `agent-collaboration/execution ↔ agent-execution/turn-failures`. Both come from this design's Dependency Rules, which allowed each direction for different owners:
- **domain pair:** `agent-run.ts` (domain) imports `turnFailedOf` from the reader, and the reader imports domain constants;
- **collaboration pair:** the status carriers in `agent-collaboration/execution` import the reader, and `failed-turn-continuation.ts` (in `turn-failures`) imports `LiveAgentRoots` from `agent-collaboration/execution/services`.

This is the case DESIGN's Case 45 describes. The direct pairs are this change's to remove.

### The fix: two moves, no new structure

1. **`AgentRun` no longer reads the traces.** A live run's lifecycle state already holds its open failure: `openFailureTurnId`, set by `TURN_FAILED`, cleared by a newer turn, and restored at attach from the traces (`agent-turn-lifecycle-state.ts:53,307-326,367`). `agent-run.ts` (`getStatusSnapshot` `:213`, `dispatchCanonicalStatus` `:511`) builds the flag from it, `lastTurnFailed: status === "offline" ? this.lifecycleState.openTurnFailureId !== null : status === "error"`. That is the same answer `turnFailedOf` gives for a live status, and the run's own memory instead of a file read once it has stopped. `agent-execution/domain` stops importing `turn-failures`, so the domain pair is gone. The getter `openTurnFailureId` gets its production reader, so CR-004's item on it is withdrawn: keep the getter.
2. **`FailedTurnContinuation` moves to `agent-collaboration/execution/services/failed-turn-continuation.ts`**, beside `LiveAgentRoots`, the roots it drives. `agent-execution/turn-failures` then holds only the reader, the claims and the continue notice. It imports `agent-execution/domain`, `agent-execution/input` and `autobyteus-ts`, and nothing in `agent-collaboration`, so the collaboration pair is gone. Its importers (compositions, `services/agent-streaming`) change their import path only.

### Dependency Rules (replacing the `turn-failures` rows above)

| From | To | Rule |
| --- | --- | --- |
| `agent-execution/turn-failures/*` (reader, claims, continue notice) | `agent-execution/domain/*`, `agent-execution/input/*`, `autobyteus-ts/memory/*`, `autobyteus-ts/agent/message/*` | Allowed: a leaf; it imports no other server module |
| `agent-execution/domain/*` | `agent-execution/turn-failures/*` | **Forbidden**: the run's flag comes from its lifecycle state |
| `agent-collaboration/execution/services/failed-turn-continuation.ts` | `agent-execution/turn-failures/*`, `live-agent-roots.ts` | Allowed (one way) |
| `agent-execution/turn-failures/*` | `agent-collaboration/*`, `services/agent-streaming/*`, `agent-team-execution/*`, `standalone-agent-run-root/*` | **Forbidden** |
| status carriers in `agent-collaboration`, `agent-team-execution`, `agent-org-execution`, `run-history`, `remote-collaboration`, `services/agent-streaming`, `agent-execution/services` | `turn-failure-records.ts` | Allowed (into the leaf) |
| `run-events/listeners/usage-limit-switch-listener.ts` | `turn-failure-claims.ts` (type) | Allowed |

Verification by the implementer: the reviewer's depth-2 module-graph comparison (base `5fb7eccc55` against the branch) shows no new two-way pair, and `agent-execution/turn-failures` enters no cycle. If a longer cycle through edges that already existed still contains it, record that path under FU-005; it is not this change's to break.

### The rest of CRR-001 (Local Fixes, implementation)

- **CR-001:** one source for a member's or unit's memory directory along the continuation. The claim takes the directory the handler already resolved for the restored root's agent, not `AgentRunMemoryRecorder.memoryDirOf`, which is null for a member that has not started. The implementer chooses between passing it or `ensureAgentReady` before the claim. Add a test through the real claim for a stopped Team member and an Org unit.
- **CR-003:** keep `root-team-run.ts` at 500 non-empty lines or fewer.
- **CR-004:** remove the `failureOf?` dependency, `AgentMemoryService.getRunDir` and the unused `TaskRootStatus` import. Keep `openTurnFailureId` (item 1 above).
- **CR-005:** a refused switch keeps the Switch form open (UXJ-005, TR-008, VIS-014). Close it on accept only, and correct `TurnFailureSegment.spec.ts:147-160`.

## SR-013 revision: a stopped Org's rows read their units' agents from the run-status feed (answers to CRR-003 CR-007; authoritative where it differs from the carrier tables above)

CR-007 was verified. The run tree holds only the Org run in `/ws/run-status` (every Org row's `openTarget.runKind` is `agent_org`; `runTreeStore.ts:37,160`), so the feed answers the Org's rows:
- **Live Org:** the feed reports its units' agents. `AgentOrgAgentStatuses.runAgentStatuses` maps the live container's `getAgentStatusSnapshots()` with `lastTurnFailed`.
- **Stopped Org:** the feed's offline enumeration `RunStatusSources.agentsOf` goes through `DelegationIndex.agentsOf` → `RunOwnAgentsReader.partsOf`, which returns no agents for `agent_org` ("An Org container hosts no agent", `run-own-agents-reader.ts:82-85`). So the feed answers `not_found` and no row can carry the flag.

The design's carrier row "Org unit rows (`org-view-composition.ts:46`)" named where the flag is computed, not where the rows read it. That composition feeds only a composed Org's own stream. The two enumerations of one run disagreed before this ticket; 83 is the first reader that needs the stopped one.

### Decision: the feed's offline enumeration of an Org is its own tree's agents; the delegation census stays as it is

- `RunOwnAgentsReader` gains `orgUnitAgentsOf(orgRunId)`, built from the same `ownTreeOf` parts the Org's tree rows come from (`containerTreeOf`). It returns each `agent` part's `agentRunId` with its unit root `{agent, agentRunId}`, and each `team` part's members' `agentRunId`s with their unit root `{agent_team, teamRunId}`, leaving parts included as the rows show them. It returns `[]` for an Org that is not a container.
- The feed's source `agentsOf` (`collaboration-composition.ts:337`), for an `agent_org` run, uses `orgUnitAgentsOf`. Each agent's memory directory comes from `memoryLocations.listRootAgentMemoryDirs` of its unit root (one listing per unit). Other kinds are unchanged (`tree.agentsOf`).
- So a stopped Org's feed lists the same agent ids its live feed reports and its rows show. Each answer is `offline` with `lastTurnFailed` from that agent's traces; the Org's `RunState.lastTurnFailed` folds them (SR-008); and the unit rows and the Org row read Error through the web's existing `displayedRunStatus` / `displayedTeamStatus`. The web does not change.
- **Not changed:** `RunOwnAgentsReader.partsOf` and `DelegationIndex.agentsOf`. "An Org container hosts no agent" stays the delegation census rule: each unit's agents belong to their own unit runs for delegation, standing and `list_running_agents`. Listing them under the Org there would give each unit agent two owners. The feed's question, "which agents' statuses do this run's rows show", is a different one, and it gets its own reader method.
- Carrier tables: the rows "Org unit rows (`org-view-composition.ts:46`)" at the mapping (`:558`) and the SR-006 table (`:654`) now read "the run-status feed for the Org run (`RunStatusService`, offline agents from `RunOwnAgentsReader.orgUnitAgentsOf`), and the Org's own stream while composed (`org-view-composition.ts:46`)".
- Dependencies: `compositions` → `run-history/store` (an existing edge: `ownFiles` is already built there). No new module pair.

### Walk

| Case | Path | Result |
| --- | --- | --- |
| TFC-04b: a stopped Org after a restart, a unit agent's latest turn failed | tree rows → feed (Org run) → `agentsOf(agent_org)` → `orgUnitAgentsOf` → offline answers, the unit's flag from its traces | the unit row and the Org row read Error |
| The same Org, live | `AgentOrgAgentStatuses` (unchanged) | same ids; Error while the unit is in `error` |
| A Team unit's member failed | the member listed under its Team unit root; its memory directory from that unit's listing | the member's row and the Team unit's row read Error |
| The Org stops (registration ends) | `allOffline()` over the same ids (memory dirs kept) | offline answers with their flags, no `not_found` |
| A released (non-container) Org | `orgUnitAgentsOf` → `[]` | as before |
| Delegation and `list_running_agents` | `partsOf` (unchanged) | unit agents still belong to their own unit runs |

### CR-006 (Local Fix, implementation, the same round)

The Org handler (`agent-org-stream-handler.ts:250-256`) restores the target's unit root through the container before `continueTurn`, as `LiveAgentOrgContainer.executeAgentCommandWithExecutionKind` (`live-agent-org-container.ts:84-97`) does for a typed message. That is the restore design-spec `:51` and `:286` name. Add an Org handler test with real `LiveAgentRoots`. TFC-04, 04d, 04e and 04f pass unedited.

## SR-014 revision: Continue delivers through the root its handler restored (answers to CRR-004 CR-008; replaces CR-006's container method; authoritative where it differs from DS-007 above)

CR-008 was verified, and the cause is this design's: DS-007 had `FailedTurnContinuation` post and switch through `LiveAgentRoots`. That is Model Routing's global lookup (`placeOf`, autobyteus-646), whose premise is that the run is already live. The user's Continue targets stopped runs. So each handler had to restore by hand whatever that lookup would then find:
- standalone: `continue-turn-command.ts:31-38`;
- Team: `agent-team-stream-handler.ts:253-273`, a third copy of the restore chain beside `memberCommand` `:170-190` and `postToMember` `:277-300`;
- Org: `agent-org-stream-handler.ts:244-256`, with `restoreUnitRootOf` added for CR-006 only to satisfy the lookup.

CR-001 and CR-006 are that mismatch twice.

### The rule

- **Admit and restore** an input to agent X: one owner per root kind, the one its message path already uses.
- **Deliver** to X through the root that restore returned. No second lookup.
- `LiveAgentRoots` stays Model Routing's alone (its event always comes from a live run).

### Contract: `AgentInputTarget` (in `agent-collaboration/execution/services/failed-turn-continuation.ts`)

```ts
type AgentInputTarget = Readonly<{
  agentRunId: string;
  memoryDir: string;                     // where the agent's traces are: the claims read its failure there
  postNotice(notice: AgentInputUserMessage): Promise<NoticePostOutcome>;
  switchAgentRuntime(request: AgentRuntimeSwitchRequest): Promise<AgentRuntimeSwitchOutcome>;
}>;
```

- One agent of one live root, bound by `agentInputTargetOf(root, agentRunId)` in `compositions/live-agent-root-of.ts`. That file stays the one translation per root kind:
  - `agent` (a `StandaloneAgentRunRoot`): its own agent only; the memory directory is its run's;
  - `agent_team` (a `RootTeamRun`): a member; `memberMemoryDirOf`.
  It returns `null` when the root does not hold the agent or names no memory directory. `liveAgentRootOf` (Model Routing's) is built on the same per-kind post and switch code, so both use one translation.
- `FailedTurnContinuation.continueTurn({ target, turnId, switchTo })`:
  - It keeps its rules: the claim (by `target.agentRunId` and `target.memoryDir`), the notice, switch-then-post, `markContinued` and `release`, and the outcomes.
  - Its `roots: LiveAgentRoots` dependency is removed.

### Per root kind: the message path's owner, unchanged in its decisions

| Stream | Admission and restore (shared with `SEND_MESSAGE`) | Root handed to `agentInputTargetOf` |
| --- | --- | --- |
| Agent | `inputRefusal`, then `resolveRootAndEnsureAgent` (already the message's) | the resolved `StandaloneAgentRunRoot` |
| Team | one private `admitForInput(view)` in `agent-team-stream-handler.ts`, extracted from `memberCommand`'s `post_message` branch: the closed-Task refusal; for a stopped run, `restoreRefusal` then `restorability.refusal`; then `getActiveTeamRun ?? restoreForInput`; then `view.showCurrentMode()`. `memberCommand` (post), `postToMember` (mentions) and Continue all call it, so the three copies become one | the `RootTeamRun` |
| Org | `getActive ?? restoreForInput` (already the message's), then `LiveAgentOrgContainer.unitRootOf(agentRunId, { restore: true })` | the unit's `RootTeamRun` or `StandaloneAgentRunRoot` |

- `LiveAgentOrgContainer.unitRootOf(agentRunId, { restore })` replaces CR-006's `restoreUnitRootOf` and the private `unitRoot`. It is the one owner of "which unit root holds this Org agent, restored when asked". `executeAgentCommandWithExecutionKind` uses it with `restore: command.kind === "post_message"`, so its behavior is unchanged.
- An Org agent's memory directory comes from its unit root through `agentInputTargetOf`. The handler's `orgMemberMemoryDir` locator (composed in `failed-turn-continuation-composition.ts`) is removed.

### What the message path's admission refuses, and Continue

- A closed Task's run: refused for both (DEC-018).
- A run its admission cannot restore: refused for both (nothing can be posted).
- A peer row: refused before admission (DEC-014), as now.
- Mentions are not part of a Continue.
- A notice-only input: the notice is a `post_message` with present-as-notice options, the same command the Team root runs for a message. A not-started member starts on it, as on a message (`RootTeamRun.executeAgentCommand`).
- Switch before post: the switch goes to the restored root. A not-started Team member's switch is the root's own `switchAgentRuntime` (its gate, its pending switch), unchanged. The implementation proves it with the built-server case for a stopped Team member's "Switch and continue".

### CR-007's question: one owner for "a run's agents and their failure flags"?

Considered, and not taken in this ticket:
- **The flag already has one owner.** `turn-failure-records.ts` (`turnFailedOf` / `openTurnFailureOf`) answers it for any agent's memory directory, and every carrier asks it.
- **The census does not.** Each carrier lists agents through the census its own view already uses for liveness: the feed, a Team's members, an Org view's composition. SR-013 fixed the one census whose premise was wrong for this question (the feed's offline Org, now from the Org's own tree), and the walks cover the others.
- **Why not unify the census here.** One census owner for every status carrier would restructure pre-existing liveness code that 83 does not otherwise change.
- **Follow-up.** It is recorded as FU-008 (not urgent), so the next change that adds a per-agent fact to the carriers starts from one census.

### Files

| File | Change |
| --- | --- |
| `agent-collaboration/execution/services/failed-turn-continuation.ts` | `AgentInputTarget`; `continueTurn({ target, turnId, switchTo })`; no `LiveAgentRoots` |
| `compositions/live-agent-root-of.ts` | `agentInputTargetOf(root, agentRunId)` beside `liveAgentRootOf`, sharing the per-kind post and switch |
| `compositions/failed-turn-continuation-composition.ts` | no `LiveAgentRoots`; no `orgMemberMemoryDir` |
| `services/agent-streaming/continue-turn-command.ts` | the target from the resolved root |
| `services/agent-streaming/agent-team-stream-handler.ts` | `admitForInput(view)` shared by the message, mention and Continue paths; Continue binds the target to the restored root |
| `services/agent-streaming/agent-org-stream-handler.ts` | Continue: restore the Org, `unitRootOf(target, { restore: true })`, bind the target |
| `agent-org-execution/container/live-agent-org-container.ts` | `unitRootOf` replaces `restoreUnitRootOf` and `unitRoot` |
| tests | the handler tests use real roots for delivery (a fake `postNotice` hid CR-001 and CR-006): a stopped standalone run, a stopped Team's not-started member, and a stopped Org's agent unit and Team unit, each Continue and Switch-and-continue. The built-server cases TFC-04, 04d, 04e and 04f pass unedited |

Dependencies: `agent-collaboration/execution/services/failed-turn-continuation.ts` loses its import of `live-agent-roots.ts`. The handlers already import their roots' services. No new module pair; the implementer reruns the depth-2 comparison.

### Walk

| Case | Path | Result |
| --- | --- | --- |
| Stopped standalone run, Continue | `inputRefusal` → `resolveRootAndEnsureAgent` → target (own agent, run dir) → claim → `postNotice` on that root | accepted |
| Stopped Team, member not started, Continue (CR-001) | `admitForInput` → restored `RootTeamRun` → target (`memberMemoryDirOf`) → `post_message` starts the member | accepted |
| The same, Switch and continue | target `switchAgentRuntime` on the restored root → post | accepted or the existing outcomes |
| Stopped Org, agent unit (CR-006) | `restoreForInput` → `unitRootOf(…, restore)` → the unit's `StandaloneAgentRunRoot` → target | accepted; switch on that unit root |
| Stopped Org, Team unit member | `unitRootOf` → the unit's `RootTeamRun` → target | accepted |
| Closed Task's worker | admission refuses | `not_continuable` (DEC-018) |
| Model Routing's usage-limit switch | `LiveAgentRoots` (unchanged), its claim (DEC-016) | unchanged |
| Two clicks | the claims (unchanged) | "Already continued." |

### SR-014 answers to ARCH-REV-011 (AR-017, AR-018 and the residuals; authoritative over the SR-014 text above where they differ)

**AR-017 (a): the `agent` kind's memory folder before its agent is ready.**
- The binder takes a standalone agent's folder from its stored location: `AgentMemoryLocationService.getStandaloneLocation({ agentRunId, storedMemoryDir: metadata.memoryDir })`, with the metadata read by `agentServices.readMetadata(agentRunId)`. That is the folder the run writes its traces to, and it holds before `ensureAgentReady`, as `memberMemoryDirOf` does for a Team member.
- It serves a standalone run and an Org agent unit alike, because both are `StandaloneAgentRunRoot`s. So the walk row "Stopped Org, agent unit" is accepted without readying the agent. The removed `orgMemberMemoryDir` locator is not needed.

**AR-017 (b): the standalone restore that returns the root.**
- The Agent stream's Continue uses the message path's own steps: `inputRefusal(agentRunId)`, then `StandaloneAgentRunRootManager.resolveRoot(agentRunId)`, the call `postUserMessage` makes (`standalone-agent-run-root-manager.ts:173-187`). `resolveRootAndEnsureAgent` is no longer used by Continue.
- Corrected Agent row of the per-kind table:

| Stream | Admission and restore (shared with `SEND_MESSAGE`) | Root handed to the binder |
| --- | --- | --- |
| Agent | `inputRefusal`, then `resolveRoot` (as `postUserMessage`) | the `StandaloneAgentRunRoot` it returns |

- **Continue no longer readies the agent or sets the inherited launch first. A message does neither, and Continue does what a message does:**
  - the post (`postAgentUserMessage`) readies the agent in the root's gate, as for a message;
  - `resolveRoot` builds a loaded root with the stored launch (`load`: `rootLaunchConfiguration: launchConfigurationOf(metadata)`), and a saved edit reaches a registered root through `refreshInheritedLaunch`;
  - a switch runs on the root as it is: `switchAgentRuntime` stops a live agent quietly, skips that step when none is live, commits from the stored metadata, sets the inherited launch (R-15), then posts, which readies the agent (`standalone-agent-run-root.ts:193-217`).
- Corrected walk rows:

| Case | Path | Result |
| --- | --- | --- |
| Stopped standalone run, Continue | `inputRefusal` → `resolveRoot` → binder (stored folder) → claim → `postAgentUserMessage` (readies, posts) | accepted |
| Stopped standalone run, Switch and continue | … → `switchAgentRuntime` on the loaded root (no live agent: no stop; commit; launch; post) | accepted, or the existing outcomes |
| Stopped Org, agent unit (CR-006) | `restoreForInput` → `unitRootOf(…, { restore: true })` → `{ kind: "agent", root }` → binder (stored folder) → claim → post | accepted |

**AR-018: how the handlers reach the binder.**
- The composition injects it, as it injects `continuation` today. `services/agent-streaming` imports nothing from `compositions`.
- `failed-turn-continuation-composition.ts` builds and passes:
  - to `ContinueTurnCommand`: `standaloneInputTarget(agentRunId)`, which is `manager.resolveRoot` then the binder;
  - to the Team handler: `teamInputTarget(root: RootTeamRun, agentRunId)`;
  - to the Org handler: `unitInputTarget(unit: OrgUnitRoot, agentRunId)`.
  Each returns `Promise<AgentInputTarget | null>`. All three call the one per-kind translation `agentInputTargetOf({ kind, root }, agentRunId)` in `compositions/live-agent-root-of.ts`.
- `OrgUnitRoot` is the shape `unitRootOf` returns (residual 3): `{ kind: "agent"; root: StandaloneAgentRunRoot } | { kind: "agent_team"; root: RootTeamRun }`. It is declared in `agent-org-execution/container/live-agent-org-container.ts` and matches the `agent` and `agent_team` members of `ResolvedRoot`, so the translation stays one.
- Edges, by their existing directions:
  - `compositions` → `services/agent-streaming`, `agent-org-execution`, `agent-team-execution`, `standalone-agent-run-root`, `agent-memory`;
  - `services/agent-streaming` → `agent-org-execution` (`OrgUnitRoot`), `agent-team-execution` and `agent-collaboration/execution/services` (`AgentInputTarget`).
  Checked at `2f2abb80cd`: each of these directions already has imports. `services/agent-streaming` ↔ `agent-org-execution` is a pre-existing two-way pair (1 reverse import, listed in FU-005), and the `OrgUnitRoot` type import sits inside it. None of the others has a reverse import. No new pair. The implementer reruns the depth-2 comparison.

**Residuals.**
- `NoticePostOutcome` moves to `agent-collaboration/execution/domain/agent-runtime-switch-request.ts`, beside `AgentRuntimeSwitchOutcome`, the other result of a root's action. `live-agent-roots.ts`, `failed-turn-continuation.ts` and `live-agent-root-of.ts` import it from there.
- The Team handler calls `admitForInput` once per input. `postToMember` admits once, uses the root for its mentions, and passes the same root to `memberCommand`'s `post_message` branch, which takes the admitted root and does not admit again.
- `unitRootOf` returns `OrgUnitRoot | null` (above).

## SR-015 revision: a contained unit's standing comes from its Org; the phone holds every listed run; the Org row shows Error (answers to CRR-007 CR-010, CR-011; DEC-021)

### CR-010: an Org agent unit's in-place switch

Verified:
- An Org's direct agent unit is a `StandaloneAgentRunRoot`, so its switch is `StandaloneInPlaceRuntimeSwitch`.
- `plan()` refuses without the run's agent-catalog row (`standalone-in-place-runtime-switch.ts:92-93`), and the commit treats no row as `not_found` (`agent-run-history-catalog-service.ts:214` → `agent-run-runtime-switch-commit.ts:57`).
- A contained unit never has a row: `recordPreparedUnit` writes its file only, because "it is listed under its Org" (`agent-run-history-catalog-service.ts:150-161`; `agent-run-provisioning-service.ts:135-145`).

So "Switch and continue" on a stopped or live Org agent unit is refused. Model Routing's switch of one has been refused since 646, although 646's DEC-003 covers "every run, Team and Org members included". The SR-014 walk row "switch on that unit root" was traced only to the root's method, not into `plan()` and the commit.

**Decision: who answers "this run exists and is not archived".**
- `AgentRunHistoryCatalogService` gains `standingOf(runId): Promise<"absent" | "present" | "archived">`, the one answer:
  - a run with its own row: that row (as today);
  - a run without one whose metadata has `containedIn`: its Org's catalog row (`AgentOrgRunHistoryCatalogService.getCatalogRow(containedIn.orgRunId)`, `archivedAt` for archived), because a unit is listed, archived and deleted with its Org;
  - otherwise `absent`.
  The Org catalog service is passed to it where both are built (same module, `run-history/services`).
- `plan()` asks `standingOf` instead of `getCatalogRow`. `commitRunRuntimeSwitch` computes `cataloged` and `archived` from the same answer (`present` / `archived`) inside its queue.
- `StandaloneStoppedRunSelectionUpdater` (a person's Settings save of a stopped run) keeps its own `getCatalogRow` check in its plan, so its behavior is unchanged. Only the shared commit's answer changes, and that plan never reaches the commit for a unit.
- **Scope, my decision within the direction:** this turns on Model Routing's automatic switch for Org agent units. That is 646's approved scope (DEC-003); the refusal was a defect, not a decision, and REQ-009 needs the same path. A Team unit's members already switch (`TeamMemberRuntimeSwitch`). Model Routing still runs only when it is on.

**The recurring cause.** CR-006, CR-007 and CR-010 are each a contained unit meeting a source that knows only top-level runs. The sources on the Continue, Switch and Status paths, and what each answers for a contained unit:

| Path step | Source | Contained unit's answer | Where settled |
| --- | --- | --- | --- |
| Continue: restore and deliver | the message path's owner per root kind; the Org container's `unitRootOf` | the unit root itself | SR-014 |
| Continue: the memory folder | `getStandaloneLocation` with the stored folder (agent unit); `memberMemoryDirOf` (Team unit) | the unit's own folder | SR-014 (AR-017) |
| Switch: plan and commit | `standingOf` | the Org's catalog row | this revision |
| Switch: Model Routing's lookup | `LiveAgentRoots.placeOf` | unit roots are roots of their own, so a live unit is found | 646, unchanged |
| Status: live | `AgentOrgAgentStatuses` | the container's unit statuses | unchanged |
| Status: stopped feed | `RunOwnAgentsReader.orgUnitAgentsOf` | the Org's own tree | SR-013 |
| Status: the open failure | `turn-failure-records.ts` over the unit's traces | its own traces | SR-009..SR-012 |

I read each in source. No other source on these paths reads a top-level-only record.

### CR-011 (Local Fix, web): the phone holds each listed run's state

The phone's collapsed Team row reads `runStateOf` → offline, because the phone holds run states only for unfolded trees (`useMobileRunTree.ts:59-67`). The desktop holds every listed row's run (`RunListRow.vue:183`, `useHeldRunStates`). The phone now holds each shown top-level entry's run by the same rule. Add a unit test that fails without it. MSP-83-2 passes unedited.

### The Org's own row: DEC-021 (Needs user)

The desktop's and the phone's Org row show a liveness dot only, Running or Stopped (`RunListRow.vue:39`, the phone's `topLevelRow`), never a status word. Neither REQ-004 nor the approved UI spec names the Org row: the spec mentions an Org only as where a unit lives. SR-013's sentence "the Org row reads Error" was wrong about the web. With no change, a collapsed Org whose unit failed reads Stopped, the user's own complaint, until it is unfolded. DEC-021 was first marked for the user. On 2026-12-11 the user gave the decision back to the Solution Designer ("you are the solution designer right? ... you can propose reasonable solution"), which decided **(B)**.

**DEC-021 (B): the Org row shows Error while a unit's failure is open.**
- Rule: the Org row's shown state is `displayedTeamStatus(state.status, state.lastTurnFailed)` over the Org run's feed `RunState`. When that is `error`, the row shows the error dot and the word "Error"; otherwise it shows Running or Stopped from `isActive`, as today. The fold is the existing Team rule (busy > background > error > idle > offline, SR-008): a working unit keeps the row Running; a failed unit with nothing working makes it Error, live or stopped.
- The feed already answers it: the live Org's `status` is the fold of its units' statuses (a live failed unit is `error`), and the stopped Org's `lastTurnFailed` comes from `orgUnitAgentsOf` (SR-013). No server change.
- Desktop: `RunListRow.vue:39`, the Org branch; its run state is held already (`useHeldRunStates`).
- Phone: the `topLevelRow` Org branch in `utils/mobile/mobileRunListRows.ts`; its run state is held by CR-011's rule.
- The aria-label reads "Error" when shown, with an i18n key beside `workspace.agentOrg.history.running`/`stopped`.
- Tests: a unit test per row (desktop, phone): a stopped Org with a unit's open failure reads Error; with a working unit, Running; with none, Stopped. API/E2E: MSP-83-3 asserts the Org row (it was recorded as ambiguous).

### Walk (SR-015)

| Case | Path | Result |
| --- | --- | --- |
| TFC-04h: stopped Org, agent unit, Switch and continue | `unitRootOf` → the unit's root → `switchAgentRuntime` → `plan()`: `standingOf` → the Org's row (present) → commit (`present`) → post | `accepted` |
| TFC-04k: the same, Org live | the same; the live agent is stopped quietly first | `accepted` |
| An archived Org's unit | `standingOf` → `archived` | refused, "the run was archived", as for any archived run |
| A Team unit's member | `TeamMemberRuntimeSwitch` (unchanged) | as before |
| Model Routing on, an Org agent unit hits its limit | `LiveAgentRoots` → the unit root → the same switch | switched (646 DEC-003, now working) |
| Settings save of a stopped run | `StandaloneStoppedRunSelectionUpdater`, its own `getCatalogRow` plan | unchanged |
| MSP-83-2: phone, collapsed Team with a failed member | the entry's run is held → `teamRunStatus` | Error |
| MSP-83-3: phone and desktop, collapsed Org with a failed unit | the Org run is held → `displayedTeamStatus(status, lastTurnFailed)` | Error |
| A live Org with one unit working and another failed | the fold → running | Running |

### Files

| File | Change |
| --- | --- |
| `autobyteus-server-ts/src/run-history/services/agent-run-history-catalog-service.ts` | `standingOf`; `commitRunRuntimeSwitch` uses it; the Org catalog service injected |
| its construction site(s) | pass `AgentOrgRunHistoryCatalogService` |
| `autobyteus-server-ts/src/agent-execution/services/standalone-in-place-runtime-switch.ts` | `plan()` asks `standingOf` |
| `autobyteus-web/composables/mobile/useMobileRunTree.ts` (or where the phone's list holds runs) | hold each shown top-level entry's run (CR-011) |
| `autobyteus-web/components/runList/RunListRow.vue`, `autobyteus-web/utils/mobile/mobileRunListRows.ts` | the Org row's Error (DEC-021) |
| tests | the switch traced into `plan()` and the commit for an Org agent unit, with no double of the root's switch; the phone hold; the Org row |

Classification: unchanged, `Large` / `High`.
