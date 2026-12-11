# Implementation Handoff

Ticket: autobyteus-83 `turn-failure-error-and-continue`.
Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`
(local only; nothing is pushed). Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/`.
Base: `origin/personal` `f527ea0a18`, merged into the branch by merge `d7f2015d3f` (it brings autobyteus-90).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was selected (Large / High) and passed: `ARCH-REV-005` Pass on the design at `SR-008`.
  The Solution Designer cancelled an earlier scope narrowing on 2026-12-11 (the user: "we are almost done right? If we are almost done, don't change"), so the scope is the whole of `SR-008`.
- Requirements doc: `tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (approved at `SR-004`; REQ-001..REQ-011, UC-001..UC-015, AC-001..AC-017)
- Investigation notes: `tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Solution revision record: `tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Design spec (required on every route): `tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (read with its `SR-005`..`SR-008` revision sections and the three `SR-008` notes at the end)
- Supplemental task artifacts: the Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md`;
  `tickets/in-progress/turn-failure-error-and-continue/product-design-request.md`; the probes `tickets/in-progress/turn-failure-error-and-continue/probes/` (PRB-001, PRB-002); `follow-ups.md` (FU-001..FU-005, none of them mine to add to)
- Design review report: `tickets/in-progress/turn-failure-error-and-continue/design-review-report.md`
- Architecture review revision record: `tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `N/A` (first implementation handoff)

All paths below are relative to the worktree unless they start with `/`.

## Current Implementation Summary

The full approved `SR-008` scope is implemented and checked locally. A turn that ends in an error and no answer now produces one failure that is part of the run's stored record,
shows as one card at the failed turn (live, after reload, on the phone, after a server restart), turns the run's status to **Error** everywhere a status shows, and can be **continued** or
**switched and continued** from the card, once per failure.

- **One failure per failed turn** (REQ-001/002): `AgentTurnFailures` (`agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts`) derives one `TURN_FAILED` from the lifecycle state for all three failure shapes (Codex/Claude `ERROR`+`TURN_COMPLETED`, native `ASSISTANT_COMPLETE` with `is_error`); `TurnFailureRecorder` stores it in `<memoryDir>/turn_failures.jsonl` (`TurnFailureStore`: `failure`, `closed`, `continued` lines); replay puts the card at the failed turn (`run-history/projection/transformers/turn-failures-into-replay.ts`). The three live `ERROR` rows are gone (terminal `ERROR` adds no row).
- **Error status** (REQ-004): `last_turn_failed` travels beside `status` on every status that reaches a client (agent, member, Team, Org, run history, project task roots; contracts changed); the web's single `displayedRunStatus` (`utils/runStatusDisplay.ts`) reads Error when the flag is set and the status is not live-working.
- **Continue** (REQ-005/006/007): `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on the agent, Team and Org streams, one owner `FailedTurnContinuation` (`agent-execution/turn-failures/`), one claim per failure, the shared notice sentence "Continue the task where it was left off." (`continue-notice-text.ts`, sender `system.failed_turn_continue`). Works on a live and a stopped run. A failed native call keeps its accepted input (autobyteus-90's recovery rule after the merge; see Deviations).
- **Switch model** (REQ-009/010): the card's "Switch model" opens `TurnFailureSwitchPicker` over the product's `ChatModelMenu`, fed by the node's runtimes reading (`nodeReadingCatalog.ts`), with the suggestion from the `fallbackLaunchSuggestion` GraphQL query; "Switch and continue" posts `CONTINUE_TURN` with `switch_to` and runs the in-place runtime switch (`standalone-in-place-runtime-switch.ts`, `team-member-runtime-switch.ts`, cause `null`).
- **Show the full message** (REQ-011): `preface` on `USER_MESSAGE`, `INTER_AGENT_MESSAGE` and presented-as-notice `SYSTEM_TASK_NOTIFICATION` payloads and on the stored raw trace, computed by one rule in autobyteus-ts (`prefaceShownWithInput`), shown by one web component `FullMessageToggle.vue`.
- **Model Routing** (REQ-008): unchanged behavior except the shared continue sentence; its usage-limit switch listener writes its own `continued` line so Continue is not offered after an automatic continue.
- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/turn-failure-error-and-continue/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`..`SR-008`
- Related architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-005`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk (Mandatory)" (Large / High)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the diff against `origin/personal` is 478 files (192 server, 188 web, 19+23+16 contract-package files incl. tracked `dist/`, 9 autobyteus-ts, 26 ticket files; 11,564 insertions): a new stored record with its readers, new wire messages on three streams and two contracts, a concurrency guarantee (one continue per failure across clients and the Model Routing listener), a status field added to every client status contract, and a switch request shared with Model Routing. Nothing found that lowers either value.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review` (to be confirmed by `get_handoff_rules` when I send this)
- Lightweight implementation self-review completed for the direct route: `Not Applicable` (Large / High: independent source review)
- New design impact or escalation trigger: `None`. The design's four escalation triggers did not fire (a producer for a not-live agent that cannot know its memory directory: none, `team-member-memory-dirs.ts` and `agent-memory-location-service` answer it; no runtime with a fourth failure shape; native `ASSISTANT_COMPLETE` carries `is_error`; Model Routing unchanged beyond DEC-016).

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One stored error card at the failed turn, after reload, another client, phone, server restart | `agent-turn-failures.ts` derives `TURN_FAILED` (DS-002) → `turn-failure-recorder.ts` / `turn-failure-store.ts` write `turn_failures.jsonl` (DS-003) → `turn-failures-into-replay.ts`, `history-run-events.ts` put it at the failed turn (DS-004) → web `turnFailureHandler.ts`, `TurnFailureSegment.vue` | Done. PRB-001 rerun after step 3 (IMP-02) shows `TURN_FAILED` before `ERROR` live and `TURN_FAILED, TURN_COMPLETED` at the end of the later snapshot and history; desktop real-stack probe TF-D-01/TF-D-03 (IMP-22) shows the same single card after reload and restart |
| UC-002 | One card live; status Error; no second/third error row | same, live path: `lifecycle-status-event-transformer.ts` emits one `TURN_FAILED`; web `agentStatusHandler` no longer adds a row for terminal `ERROR` (`conversationCompletion.ts`) | Done; probe TF-D-01 |
| UC-003 | Any error ending a turn on any runtime (provider/key error, crash), same card | same spines; native shape from `ASSISTANT_COMPLETE` with `is_error` (`agent-turn-lifecycle-state.ts`, `agent-turn-failures.ts`); one stored card replaces the separate error row | Done; `turn-failures.test.ts`, `lazy-failure-flag.test.ts` (IMP-07); live Anthropic provider failure of the first call in IMP-16 |
| UC-004 | After a failure and a switch (Settings or picker), Continue starts a new turn with the continue notice only | `failed-turn-continuation.ts` + `continue-notice.ts` (DS-007); stream commands `continue-turn-command.ts` on `agent-stream-handler.ts`, `agent-team-stream-handler.ts`, `agent-org-stream-handler.ts`; web `continueFailedTurn.ts`; hand-over rides on the continue input (`prefaceShownWithInput`) | Done; probe TF-D-02/TF-D-05/TF-D-06; UL e2e UL-01 (IMP-17) |
| UC-005 | Same runtime Continue; a still-in-force limit gives a new card | same path without `switch_to`; the continue turn's failure is a new failure (DS-002) | Done; `failed-turn-continuation.test.ts`; probe TF-D-02 |
| UC-006 | Continue never replays the failed input as a new request and runs no tool; one sentence | the notice is one sentence; native working context keeps the failed call's accepted input (autobyteus-90's `LlmRequestRecovery.restore`); Codex/Claude keep their session; hand-over uses the work journal | Done for native with a live Anthropic request (IMP-16); scripted Codex/Claude only; see Not run |
| UC-007 | Status Error (dot and word) on run lists, header, member rows, desktop and phone, live or stopped | `last_turn_failed` carriers: `agent-run-status-projection-service.ts`, `configured-agent-status-overlay.ts`, `team-agent-status.ts`, `team-leaf-agent-statuses.ts`, `agent-org-agent-statuses.ts`, `org-unit-views.ts`, `project-task-views.ts`, `run-history` services; contracts `run-status-dtos.ts` etc.; web `runStatusDisplay.ts`, `runTreeDisplayRows`, `taskRootPresentation` | Done; web specs `runStatusDisplay`, `runTreeDisplayRowsTurnFailed`, `taskRootPresentationFailed`, `runStatusStoreTurnFailed`; probe TF-D-01 (Error read in the run list and header) |
| UC-008 | Model Routing: marker, automatic continue, card shown, no Continue | `usage-limit-switch-listener.ts` writes `continued` through the store; `continue-notice-text.ts` shared sentence | Done; UL built-server e2e (IMP-17), 15 passed, UL-16 live router gated |
| UC-009 | Model Routing nothing usable: card and R-18 notice; after the user switches, Continue works | the failure stays open (R-18 is a published notice, no new turn) | Done; UL suite |
| UC-010 | A new message runs; status leaves Error; old card loses its buttons | `TURN_STARTED` closes the open failure (`turn-failure-recorder.ts`); web `TurnFailureSegment.vue` shows buttons only on the latest open failure | Done; `turn-failure-recorder.test.ts`, `TurnFailureSegment.spec.ts`; probe TF-D-02 |
| UC-011 | One continue per failure across two clicks or clients | claim in `failed-turn-continuation.ts` (`continued` line, "already continued" result) | Done; `failed-turn-continuation.test.ts`, `continue-turn-command.test.ts`; the two-client case on a real stack is not run (see Not run) |
| UC-012 | A failed continue turn is a new card with Continue; old card has none | DS-002 on the new turn; `TurnFailureSegment.vue` latest-only rule | Done; unit/web specs; probe TF-D-02 |
| UC-013 | "Switch model" on the card (live or stopped; standalone, member, unit; desktop and phone): picker of usable models, suggestion, "Switch and continue" | `TurnFailureButton.vue`, `TurnFailureSwitchPicker.vue`, `ChatModelMenu` (`catalog`, `suggested` props), `nodeReadingCatalog.ts`, `fallbackSuggestionReading.ts`, `fallbackLaunchSuggestionQueries.ts`; server query `fallbackLaunchSuggestion` in `available-agent-runtimes.ts` via `launch-fallback-ports.ts` + `model-routing/fallback-chooser.ts`; `CONTINUE_TURN` with `switch_to` → `standalone-in-place-runtime-switch.ts` / `team-member-runtime-switch.ts` (cause `null`) | Done; picker/catalog/suggestion specs (IMP-11); desktop probe TF-D-05/TF-D-06 switches to AGY with the marker row before the notice; phone demo probe (IMP-20) |
| UC-014 | "No other model can run now; continue after the reset." and Continue stays | `TurnFailureSwitchPicker.vue` empty state from the runtimes reading | Done; `TurnFailureSwitchPicker.spec.ts`, `nodeReadingCatalog.spec.ts`; demo scenario; not on a built server with real blocked runtimes (API/E2E) |
| UC-015 | After a Settings switch the typed message row shows the typed text and a collapsed "Show the full message" | autobyteus-ts `prefaceShownWithInput` (`platform-input-preface-metadata.ts`); server `agent-run-input-rows.ts` (live), `runtime-memory-event-accumulator.ts` + `external-runtime-memory-writer.ts` (external recorder), autobyteus-ts `memory-ingest-input-processor.ts` (native), replay, presentation adapter/projector + contract; web `FullMessageToggle.vue`, `fullMessage.ts`, the three row components | Done for the standalone case on a real stack (probe TF-D-06: live, stored, reload, dark window); the team-member user message after a Settings switch is covered by unit/pipeline tests only |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

(New files are marked **new**; the whole diff is `git diff origin/personal..HEAD`.)

- **autobyteus-server-ts, failure area**: `agent-execution/turn-failures/` (**new**: `turn-failure-records.ts`, `turn-failure-store.ts`, `turn-failure-recorder.ts`, `failed-turn-continuation.ts`, `continue-notice.ts`); `agent-execution/domain/turn-failure-payload.ts`, `continue-notice-text.ts` (**new**), `agent-status-payload.ts`, `agent-run-event.ts`; `agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts` (**new**), `agent-turn-lifecycle-state.ts`, `lifecycle-status-event-transformer.ts`; `agent-execution/runtime/process-run-supervisor*.ts`; `agent-execution/services/*` (status overlay, projection, resource manager).
- **Continue/Switch over the streams**: `services/agent-streaming/continue-turn-command.ts`, `continue-turn-result.ts` (**new**), the three stream handlers, `models.ts`; `compositions/failed-turn-continuation-composition.ts`, `live-agent-root-of.ts` (**new**), `build-studio-server.ts`; `agent-collaboration/execution/services/live-agent-roots.ts` (renamed from the run runtime switcher), `standalone-in-place-runtime-switch.ts` (renamed), `agent-team-execution/services/team-member-runtime-switch*.ts`; `run-events/listeners/usage-limit-switch-listener.ts`; GraphQL `available-agent-runtimes.ts`.
- **Status carrier (`last_turn_failed`)**: `agent-collaboration/execution/...status...`, `agent-team-execution/domain/team-agent-status.ts`, `team-leaf-agent-statuses.ts`, `agent-org-execution/container/*`, `projects/*`, `run-history/*`; contracts `autobyteus-collaboration-stream-contracts/src/run-status-dtos.ts`, `root-execution-view-dtos.ts`, `agent-org-execution-dtos.ts`, `autobyteus-team-stream-contracts`, `autobyteus-agent-presentation-contracts/src/continue-turn-dtos.ts` (**new**), `agent-presentation-message-dtos.ts` (and their tracked `dist/`).
- **Preface**: autobyteus-ts `agent/platform-input-preface-metadata.ts`, `memory/...raw-trace-ingestion.ts`, `memory-manager.ts`, `agent/.../memory-ingest-input-processor.ts`, `memory/models/raw-trace-item.ts`; server `agent-execution/input/agent-run-input-rows.ts`, `agent-run-input-row-payloads.ts`, `agent-memory/*`, `run-history/projection/*`, `agent-collaboration/execution/events/*`.
- **autobyteus-web**: `components/conversation/segments/TurnFailureSegment.vue`, `TurnFailureButton.vue`, `TurnFailureSwitchPicker.vue`, `FullMessageToggle.vue` (**new**); `services/agentStreaming/handlers/turnFailureHandler.ts`, `conversationCompletion.ts` (**new**), `userMessageProjection.ts`, `systemTaskNotificationHandler.ts`, `teamHandler.ts`; `services/runContinuation/` (`continueFailedTurn.ts`, `nodeReadingCatalog.ts`, `nodeRuntimeReading.ts`, `fallbackSuggestionReading.ts`, `continueTurnTypes.ts`, **new**); `utils/runStatusDisplay.ts`, `utils/conversation/fullMessage.ts` (**new**); `graphql/queries/fallbackLaunchSuggestionQueries.ts` + `generated/graphql.ts`; `localization/messages/{en,zh-CN}/turnFailure.ts`; `assets/css/phone-conversation.css`; demo (`demo/runtime.ts`, `demo/world/*`).
- **Docs**: `GLOSSARY.md` (Shown preface; turn failure terms), `autobyteus-server-ts/docs/{agent_execution,agent_memory,run_history,agent_websocket_streaming_protocol}.md`, `autobyteus-ts/docs/agent_memory_design.md`, web docs.
- **Tests added**: see "Checks Run"; server `tests/unit/agent-execution/turn-failures/*`, `input-shown-preface.test.ts`, `run-history/projection/turn-failure-replay.test.ts`, `services/agent-streaming/continue-turn-command.test.ts`, `compositions/live-agent-root-of.test.ts`, `tests/helpers/turn-failure-fakes.ts`; web specs for the card, picker, handlers, status display and preface; the desktop and phone probes `autobyteus-web/tests/e2e/turn-failure-{desktop,demo}-probe.mjs`.
- **Source-size guardrail**: no changed source file has more than 220 changed lines; no file was taken above 500 effective (non-comment) non-empty lines. Two touched server files exceed 500 non-empty lines raw but not effective: `process-run-supervisor.ts` 502 raw / 485 effective (base 500 / 483) and `root-team-run.ts` 503 / 433 (base 500 / 431). The design (Task Design Health Assessment) decided these deliberate 1-3 line growths (one constructor argument; dispatch lines), so they are not follow-ups. No TODO or `console.log` was left in the diff.

## Important Assumptions

- The node's runtimes reading (`availableAgentRuntimes`) is the one authority for "can run now"; the picker offers models only from it, never the failed or blocked one.
- A failed turn is a turn that ended with an error and no answer; a turn with an answer and a later error is not a failure (the design's three shapes).
- `turn_failures.jsonl` lines are append-only and readers are tolerant of a missing file or a trailing partial line; an old run (no file) reads as "no failures".
- Team members' rows are their own stream's `USER_MESSAGE` (not `MEMBER_INPUT_MESSAGE`), so one `preface` field covers them.
- The hand-over (`[System: runtime hand-over]` text) is the only platform preface with `recordAsNotice === false` today; the rule is data-driven so other prefaces would follow it.

## Known Risks

- **Concurrency of Continue** (REQ-007) is covered by unit tests of the claim and by the single-process stream handlers; the true two-client case (desktop plus phone at once) and the Switch-vs-Continue race (AC-015) have not been run on a real stack (API/E2E).
- **Regression surface of the turn-end rendering** (the autobyteus-681 lesson): every runtime's turn shape passes through `conversationCompletion.ts`; `test:conversation-order` (IMP-12, 85 tests incl. the failed-turn history) passes; the real-stack desktop probe covers Codex-shaped scripted runs only (scripted fakes, no real Codex/Claude CLI).
- **The base merge**: `origin/personal` brought autobyteus-90's native recovery; the kept-input behavior now lives in 90's code (see Deviations). A later change there changes REQ-006 for native runs; `failed-call-keeps-input-live.test.ts` (IMP-16) is the guard.
- **The team-member user message after a Settings switch** (AC-016 b for members) has unit and pipeline coverage but no real-stack run.
- **Picker presentation**: the phone sheet and the product `ChatModelMenu` reuse were inspected in the demo build and the desktop real stack; a real phone with a real node's runtime list was not exercised.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement` (bug fix plus feature)
- Reviewed root-cause classification: `Missing Invariant` (a failed turn is not part of the run's record)
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`, bounded (the switch request's cause nullable, the primitive renamed in place, `RunRuntimeSwitcher` → `LiveAgentRoots`)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: one deriving owner (`AgentTurnFailures`), one continuation owner (`FailedTurnContinuation`) behind three stream facades, one display rule (`displayedRunStatus`), one preface rule (`prefaceShownWithInput`) and one web component (`FullMessageToggle`). The module graph (IMP-18, rerun at the final commit against `origin/personal`) shows no new two-way module pair at depth 1 (82 before and after) and two at depth 2, both between the new `agent-execution/turn-failures` folder and the `agent-execution` / `agent-collaboration` modules it belongs with (as accepted in `ARCH-REV-001` and IMP-04).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No` (the three live `ERROR` rows, the old "where you left off" sentence and the "automatic" switch name are replaced, not kept)
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: `None` found by this work (FU-001..FU-005 were added by the design roles)
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (the optional `preface` is added only to the three payloads and the two trace kinds that can carry it; `last_turn_failed` is a required boolean beside `status` in each contract)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: see "Deviations And Notes" below (each is a design-spec note accepted by the architecture reviewer, or a UI label detail)
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes` (see Key Files)
- Notes: I dropped, in the 90 merge, 83's own `withoutAcceptedInputMedia` (see below), so no duplicate owner of the kept-input media rule remains.

### Deviations And Notes

1. **Finalizer merge (accepted, `design-spec.md` SR-008 note)**: adjacent user messages are merged by the existing `autobyteus-ts` `working-context-finalizer.ts` `mergeUserMessages`; no new merge code was added in `LlmRequestAssembler`.
2. **90 merge resolution (merge `d7f2015d3f`; `design-spec.md` SR-008 note "base refresh")**: personal's `llm-request-assembler.ts` and its two unit tests were taken as is; 83's duplicate `withoutAcceptedInputMedia` was dropped (REQ-006/DEC-019 are satisfied by autobyteus-90's REQ-013 recovery restore; do not re-add it); rebuilt contract `dist` maps were regenerated; `failed-call-keeps-input-live.test.ts` gained `inputRawTraceIds` for the merged recovery API.
3. **Claude Agent SDK model labels**: the picker lists them by identifier, the product's label policy for that runtime (not a label the UI/UX spec names).
4. **"Show the full message" is a 12 px text toggle** (like the existing "Show the runtime's message"), not a 44 px touch target; the Continue and Switch buttons are 44 px on the phone.
5. **Native kept-input code is autobyteus-90's version**, not 83's (see 2): 83 has no copy of it in `autobyteus-ts/src/agent/llm-request-assembler.ts`.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Directly Usable — No Migration`
- Design-spec decision reference: `design-spec.md`, "Persisted Data / State Transition Decision" (new additive file `turn_failures.jsonl`; optional `preface` on two raw-trace kinds, SR-004)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: the readers treat a missing file and an absent `preface` as "none" (`turn-failure-records.test.ts`, `turn-failure-store.test.ts`; `raw-trace-to-historical-replay-events` tests; `input-shown-preface.test.ts`); no startup gate or migration code exists
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- The container runs as root with `NODE_ENV=production` in the shell; my checks use `env -u NODE_ENV` and `env -i PATH=… HOME=<temp>` so a stray user config cannot reach a test. Anything that needs a provider key reads it from the test vault (`AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`); no key was read from a file or the environment and none is in an evidence file.
- The server resolves `autobyteus-ts` through its built `dist/`; after changing autobyteus-ts exports run `env -u NODE_ENV pnpm -C autobyteus-ts build` before the server typecheck. `pnpm test-vault status` rebuilds both; do not run it during a suite that reads `dist/`.
- Contract packages' `dist/` is tracked: `pnpm check:contract-dist` must pass after a contract source change (IMP-09).
- Environment-caused failures that are not this change's (root user ignores `chmod 0o600`, read-only key and private-network cases): listed in IMP-05 and IMP-07 below.

## Checks Run

Evidence files are in `tickets/in-progress/turn-failure-error-and-continue/evidence/` (committed on the ticket branch; the commit is given at the end of this handoff). Full logs of long runs are in `/tmp/t83-full/` (not committed; each evidence file holds the matching lines and the last 25 lines). "Commit Tested" `aec61ee5c5` = the last commit with a product-source change; the three commits after it (`664679f5fc`, `98fc5966b5`) changed only tests, fixtures and the probe, so a result at `aec61ee5c5` stands for the product code at `98fc5966b5` (HEAD at the time of the checks).

CHECKS-TABLE-PLACEHOLDER

## Frontend Rendered-Result Check (When Applicable)

FRONTEND-PLACEHOLDER

## Downstream Coverage Hints / Suggested Scenarios

- **Two-client Continue (AC-008, AC-015)**: open one failed run on two clients (desktop and phone) and click Continue on both, and Continue on one with "Switch and continue" on the other; expect exactly one continue turn and "already continued" for the other. Only the claim's unit tests cover it today.
- **Team member (AC-003, AC-012 b, AC-016 b)**: the PRB-002 setup (a Team member on Codex fails on the usage limit): the member row and header read Error on the phone, "Switch and continue" on the member's card, and a member's typed message after a Settings switch shows "Show the full message".
- **No usable model (AC-014)**: block every other runtime or sign it out and open "Switch model": "No other model can run now; continue after the reset." and Continue still offered.
- **Stopped run after a server restart (AC-002, AC-013)**: the card, Error and Continue/Switch all return after a restart; the desktop probe TF-D-03 covers the restart for a scripted Codex run.
- **Real Codex and Claude (AC-006, AC-017)**: Continue on a turn that already ran a send-type tool; the continue request must carry the earlier tool result and not resend the failed input. My runs use scripted fakes for both.
- **Model Routing on (AC-010)**: the UL suite's live-router case UL-16 (`RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER` plus the vault) was skipped by my run.
- **Memory sync**: `turn_failures.jsonl` travels with the run's memory directory; a sync run on a failed run is untested.
- **Read cost**: run lists read `turn_failures.jsonl` per run (a few lines); confirm with `test:e2e:run-history-read-budget` if the API/E2E plan has it.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Everything in the Downstream Coverage Hints above, plus the acceptance criteria that the requirements doc names as "Built server" with two clients or real runtimes (AC-003, AC-008, AC-010 live router, AC-012 b, AC-013, AC-014, AC-015, AC-016 b, AC-017 on Codex and Claude). My real-stack coverage is the desktop probe (scripted Codex, one standalone run, one switch to the AGY runtime) and the usage-limit built-server suite (scripted fakes).
