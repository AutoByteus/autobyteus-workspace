# Implementation Revision Record

Ticket: autobyteus-83 `turn-failure-error-and-continue`. Branch `codex/turn-failure-error-and-continue`, worktree
`/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`.

The current code and `implementation-handoff.md` remain authoritative. This record gives the initial baseline and, later,
one entry per implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, the approved package at `SR-008` (design review `ARCH-REV-005` Pass); first implementation handoff, resumed after the base refresh onto autobyteus-90 | N/A | `Initial Baseline` | `SR-001`..`SR-008`, `ARCH-REV-001`..`ARCH-REV-005`; `CRR-*`, `API-REV-*`, `DR-*`: N/A | The full approved SR-008 scope is implemented and checked locally; ready for source review (Large / High) |
| IR-002 | Solution Designer's design change `SR-009` (the user's decision `DEC-020`, 2026-12-11: the failure record moves into the run's raw traces) and the Architecture Reviewer's `ARCH-REV-008` Pass on `SR-011`, which released the held server storage work | N/A | `Design Change` (rework of the storage; behavior unchanged) | `SR-009`, `SR-010`, `SR-011`; `ARCH-REV-006`..`ARCH-REV-008`; `CRR-*`, `API-REV-*`, `DR-*`: N/A | A failed turn is a `turn_failure` raw trace written by the run's memory recorder and read back by turn id; the old file, recorder and store are removed; first handoff of the ticket to source review |
| IR-003 | Code Reviewer `CRR-001` (round 1 of source review; `Fail`) and Architecture Reviewer `ARCH-REV-009` (Pass on `SR-012`, the design answer to `CR-002`; it asked for the design moves and the Local Fixes in one round) | `CR-001`, `CR-002`, `CR-003`, `CR-004`, `CR-005` | `Local Fix` (`CR-001`, `CR-003`, `CR-004`, `CR-005`) and `Design Impact` answered by `SR-012` (`CR-002`) | `SR-012`; `ARCH-REV-009`; `CRR-001`; `API-REV-*`, `DR-*`: N/A | A not-live Team member or Organization unit continues (the claim takes the folder the stream handler resolved); the failure reader is a leaf module and the continuation sits with the roots (no new module pair at depth 1 or 2); `AgentRun`'s flag comes from its lifecycle state; `root-team-run.ts` is back at 500 lines; dead code removed; the Switch form stays open on a refusal; ready for a targeted delta review (Large / High) |
| IR-004 | API/E2E Engineer `API-REV-001` (round 1, `Fail`: TFC-04, 04b, 04d, 04e, 04f), through the Code Reviewer's failure-origin reviews `CRR-003` and `CRR-004`; Solution Designer's `SR-013` and `SR-014`; Architecture Reviewer's `ARCH-REV-010` Pass (on `SR-013`, with `CR-006`'s Local Fix) and `ARCH-REV-012` Pass (on `SR-014` as amended; `ARCH-REV-011` Fail answered first) | `CR-006`, `CR-007`, `CR-008` | `Design Impact` answered by `SR-013` (`CR-007`) and `SR-014` (`CR-008`, which resolves `CR-006`); `Local Fix` for the Org's unit root (`CR-006`, carried into the same design) | `SR-013`, `SR-014`; `ARCH-REV-010`..`ARCH-REV-012`; `CRR-003`, `CRR-004`; `API-REV-001`; `DR-*`: N/A | One owner per root kind of "admit and restore an input to agent X" (the message path's own), one per-kind translation to the agent the continuation acts on, `LiveAgentRoots` Model Routing's alone; the feed's Org list is its tree's agents; ready for the targeted delta source review of `CR-006`, `CR-007`, `CR-008`, then API/E2E reruns its suite |
| IR-005 | Code Reviewer `CRR-005` (the Full Re-Audit of `IR-004`; `Fail` 9.8/10: `CR-006`..`CR-008` resolved, `CR-009` open) | `CR-009` | `Local Fix` | `SR-*`, `ARCH-REV-*`, `API-REV-*`, `DR-*`: N/A (no design change); `CRR-005` | `LiveAgentRoots.postNotice` and the `postNotice` member of `LiveAgentRoot`, which no production code calls any more, are removed; ready for the targeted delta review of `CR-009`, then API/E2E reruns its suite |

## Revision Entries

### IR-001 — The failed turn: one card, Error status, Continue, Switch model, "Show the full message"

- Triggering role, report path, and round: Solution Designer (`solution_designer`), the approved design package
  (`design-spec.md` at `SR-008`, `design-review-report.md` `ARCH-REV-005` Pass). Round 1. The Solution Designer cancelled an
  earlier scope narrowing on 2026-12-11 ("we are almost done right? If we are almost done, don't change"): the scope is the full SR-008.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-001`..`SR-008` (the design is `SR-008`; the requirements are at `SR-004`)
- Related architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-005` (the implementation follows the answers to ARCH-REV-001..004 as recorded in the design spec's SR-005..SR-008 sections)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: it is the first implementation handoff. The implementation was done by an earlier run of this role
  (steps 1-6 core, native kept input, Continue on three streams, the card), interrupted by a request to pause and then to
  resume on a refreshed base; this run carried it to the full scope: the merged base (`d7f2015d3f`, autobyteus-90), the picker,
  the shown preface, the checks and these documents.
- Approved behavior or requirement IDs affected: REQ-001..REQ-011; UC-001..UC-015; AC-001..AC-017.
- Implementation delta:
  - Step 1: the in-place runtime switch primitive and `LiveAgentRoots` (cause nullable).
  - Steps 2-3: one `TURN_FAILED` per failed turn from the lifecycle state; `turn_failures.jsonl` (`failure`, `closed`, `continued`) with its recorder and store; replay at the failed turn.
  - Step 4: `last_turn_failed` beside `status` on every status that reaches a client; the web's `displayedRunStatus`.
  - Step 5: `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on the agent, Team and Org streams (`FailedTurnContinuation`, one continue per failure), the shared continue sentence, the `fallbackLaunchSuggestion` query; step 5a: a failed native call keeps its accepted input.
  - Step 5b (this run): `preface` on the input's row (`prefaceShownWithInput` rule in autobyteus-ts; live row, external-runtime recorder, native writer, replay, presentation and contract; the web's one `FullMessageToggle` on the person's message, notice rows and an agent's message).
  - Step 6: the web fold (`TurnFailureSegment`, `turnFailureHandler`), `TurnFailureSwitchPicker` over the product's `ChatModelMenu` fed by the node's runtimes reading, `continueFailedTurn`, phone rules, the demo build's failed-turn scenario, probes.
  - Step 7: glossary and module docs.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas".
- Local validation and result: see `implementation-handoff.md`, "Checks Run" (each row names its commit and evidence file in `evidence/`).
- Next recipient or routing: `Code Review` (Large / High), by the route `get_handoff_rules` returns.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks" and "Not run".

### IR-002 — A failed turn is a `turn_failure` raw trace (SR-009..SR-011)

- Triggering role, report path, and round: Solution Designer (`solution_designer`), the design change `SR-009` after the user's decision `DEC-020` (2026-12-11), revised by `SR-010` and `SR-011` after the architecture review (`design-review-report.md`, `architecture-review-revision-record.md`); released by the Architecture Reviewer's `ARCH-REV-008` Pass on `SR-011`. Round 2 of implementation (the first handoff of the ticket to review).
- Triggering finding IDs: N/A (design change; the review findings `AR-014`..`AR-016` were answered in the design, and their rows are covered by tests, below)
- Classification: `Design Change`
- Prior authoritative result: `IR-001`: the failure was stored in `turn_failures.jsonl` beside the raw traces (`TurnFailureRecorder`, `TurnFailureStore`), with `failure`, `closed` and `continued` lines.
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-009`, `SR-010`, `SR-011` (over `SR-001`..`SR-008`)
- Related architecture-review revision IDs: `ARCH-REV-006`, `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the user decided the failure belongs with the run's raw traces, not in a file of its own. The server storage work was held while the design was revised and reviewed, then rebuilt on the reviewed design. Intended behavior, scope, wire contracts, the web and the outcomes of Continue are unchanged.
- Approved behavior or requirement IDs affected: REQ-001..REQ-005, REQ-007, REQ-008 (storage and reading of the failure only; the observable behavior is the same); UC-001, UC-002, UC-003, UC-007, UC-008, UC-010, UC-011, UC-012; AC-001, AC-002, AC-013.
- Implementation delta:
  - autobyteus-ts (`2b711fa092`): the `turn_failure` trace type (`memory/turn-failure-trace.ts`), its four fields on `RawTraceItem` (only on that type), `scanJsonlRecordsFromEnd` in `jsonl-log-file.ts` (the JSONL owner's backward scan; `readLastJsonlRecord` is re-expressed over it), `RunMemoryFileStore.scanActiveRawTracesFromEnd` and `scanCompleteArchiveSegmentFromEnd`.
  - Writing (`aa64de5dba`): `AgentRunMemoryRecorder` is the only writer, in its per-run queue; `RuntimeMemoryEventAccumulator` flushes the turn's segments and then appends the record (`ExternalRuntimeMemoryWriter.appendTurnFailure`, the one place the record's shape is built); a native run gets a failure-only listener (silent without a memory directory); `memoryDirOf` names an attached run's directory; the supervisor takes the memory recorder (input `memoryRecorder`, replacing `turnFailureStore`).
  - Reading: `turn-failure-records.ts` rewritten as the one reader over `RunMemoryFileStore`'s backward scans (active file, then complete archive segments newest to oldest), every fact by turn id (latest turn, open failure, continued, closed, late classification, switch markers and `system_instruction` skipped); `turnFailedOf`, `flagOnFirstRead` and the restore at attach (`agent-run-resource-manager.ts`) use it.
  - Claims: `turn-failure-store.ts` became `turn-failure-claims.ts` (`TurnFailureClaims`: memory only, waits for `whenPersisted`, answers from the traces after a restart); `failed-turn-continuation.ts`, the usage-limit listener and the compositions follow.
  - Replay: `turn-failures-into-replay.ts` and the provider's merge removed; `turn-failure-replay-placement.ts` folds the records by turn id inside `raw-trace-to-historical-replay-events.ts`.
  - Removed: `turn_failures.jsonl`, `TurnFailureRecorder`, `TurnFailureStore`, `turn-failures-into-replay.ts`, `readTurnFailures`.
  - Tests: the three old-format test files were deleted or rewritten (see the handoff, Deviations And Notes 13); new tests over `RunTraceFixture` cover the SR-010 walk rows (late classification after a newer turn, UC-012 in both orders, restart preface before Continue, typed message after a failure, two switches after `switched_not_continued`, late classification after a switch), the recorder (native failure listener, `whenPersisted`, `memoryDirOf`, native-to-external switch), the accumulator (flush order, classification), the writer, the normalizer, the replay fold, the journal line and the hand-over reader. The `application-run-visibility` integration fixture was given the `statusPayload` the run history now reads.
  - Docs, glossary, the `conversation-order` harness and the desktop probe follow the new storage.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas" (storage of a failure).
- Local validation and result: see `implementation-handoff.md`, "Checks Run" (each row names its commit and evidence file in `evidence/`; checks that the change did not reach are marked as reused).
- Next recipient or routing: `Code Review` (Large / High), by the route `get_handoff_rules` returns.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks" and "Deviations And Notes" (the native record's order and `seq`, the journal line, R-18's refusal text after a restart, tail reads on Team snapshots, the module-graph comparison).

### IR-003 — Review fixes and the leaf module (CRR-001, SR-012)

- Triggering role, report path, and round: Code Reviewer (`code_reviewer`), `CRR-001` (`code-review-report.md` and `code-review-revision-record.md` in this ticket folder), round 1 of source review, result `Fail`; and Architecture Reviewer (`architecture_reviewer`), `ARCH-REV-009` Pass on `SR-012` (`design-review-report.md`, `architecture-review-revision-record.md`), which names the two design moves and asks for them with the four Local Fixes in one round. Round 3 of implementation.
- Triggering finding IDs: `CR-001` (High, `Local Fix`), `CR-002` (`Design Impact`, answered by `SR-012`), `CR-003` (`Local Fix`), `CR-004` (`Local Fix`), `CR-005` (High, `Local Fix`)
- Classification: `Local Fix` for `CR-001`, `CR-003`, `CR-004`, `CR-005`; `CR-002` was a `Design Impact` that `SR-012` answered, so the work on it follows the design as revised.
- Prior authoritative result: `IR-002` (head `4b86a3293a` when `CRR-001` ran).
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-012` (over `SR-001`..`SR-011`)
- Related architecture-review revision IDs: `ARCH-REV-009`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: code review failed `IR-002` on one behavior bug (a Team member or Organization unit that is not live could not be continued), two new module pairs at depth 2, one file one line over the limit, dead code and one UI rule (a refused switch closed the form). The architecture review accepted the design answer, so all of it is one round.
- Approved behavior or requirement IDs affected: REQ-004, REQ-007 (Continue for a member or unit that is not live: UC-003, UC-011; AC-003, AC-012 b, AC-013), REQ-009 and REQ-011 (the Switch form: UC-006; AC-014; UI spec TR-008, UXJ-005, VIS-014), REQ-005 (`AgentRun`'s `last_turn_failed`: unchanged wire value; AC-002).
- Implementation delta:
  - `CR-001` (`e95b0a074d`): `TurnFailureClaims.claim(runId, turnId, memoryDir)` takes the folder the caller names; `FailedTurnContinuation.continueTurn` passes `input.memoryDir` on, and the stream handlers pass what they resolved (standalone: `activated.run.config.memoryDir`; Team: `root.memberMemoryDirOf(agentRunId)`; Organization: `memberMemoryDir(orgRunId, target)`). `claimOpen` (the Model Routing listener, a live agent) still asks the recorder. Tests: the claims test "a run the recorder has not attached… is claimed by the folder the caller names"; new fake `continuationOverUnattachedRecorder()` (the real recorder attached to nothing, the real claims, the real continuation); the Team and the Organization handler tests each drive a stopped member or unit through it (the second click answers `already_continued`, `postNotice` runs once, the recorder stays unattached).
  - `CR-002` / `SR-012` (`e95b0a074d`): `AgentRun` no longer imports the failure reader: `lastTurnFailedOf(status)` answers `openTurnFailureId !== null` from its own lifecycle state when the frame is `offline` and `status === "error"` otherwise; `failed-turn-continuation.ts` moved to `agent-collaboration/execution/services/` beside `live-agent-roots.ts` (importers changed their path only); `agent-execution/turn-failures/` is a leaf of the failure reader, the claims and the notice text. Module graph IMP-33: no new two-way pair at depth 1 (82/82) or depth 2 (114/114); the cycle paths that remain are recorded under FU-005. Tests: `agent-run.test.ts` "AgentRun last_turn_failed (autobyteus-83 SR-012)" (three tests), the moved continuation test, the split `continue-notice.test.ts`.
  - `CR-003` (`e95b0a074d`): `root-team-run.ts` imports merged (three duplicate import pairs) to 500 non-empty lines (it was 503).
  - `CR-004` (`e95b0a074d`): removed `failureOf?` from the continuation input, `AgentMemoryService.getRunDir` (and the mock that stubbed it), and the unused `TaskRootStatus` import in `project-task-service.ts`; `openTurnFailureId` stays (the flag above reads it).
  - `CR-005` (`ab42c4f080`): `TurnFailureSegment.vue` no longer closes the form when an answer arrives; it closes on an accepted switch or Cancel; the spec at `:147-160` was corrected and a second test added; the demo node refuses `demo/sample-codex-fast` with "… is not available on this node right now." and the probe asserts the refusal, the open form and the enabled buttons (screenshot `IMP-42-switch-refused-form-open-iphone-440x956.png`).
  - Docs: `autobyteus-server-ts/docs/modules/run_events.md` (the flag's source, the continuation path and its folder), `agent_execution.md`; `follow-ups.md` FU-005 evidence names the two remaining cycles.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas".
- Local validation and result: see `implementation-handoff.md`, "Checks Run", rows IMP-33..IMP-45 (every row names its commit and evidence file in `evidence/`).
- Next recipient or routing: `Code Review` (Large / High), the targeted delta review `CRR-001` asked for, by the route `get_handoff_rules` returns.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks": `AgentRun`'s ending offline frame and the not-live carriers can differ only for a turn that started and was stopped before it wrote any record (`ARCH-REV-009` names it); a Team member's Continue after a restart is proven through the handler tests with the real claim, not through a built server; the leftover cycle path (FU-005) is not chased, as `SR-012` says; the not-run list under Checks Run.

### IR-004 — Continue admits, restores and delivers through the message path's own root; a stopped Org's rows read Error (CRR-003/CRR-004, SR-013, SR-014)

- Triggering role, report path, and round: API/E2E Engineer (`api_e2e_engineer`), `api-e2e-execution-coverage-report.md` and `api-e2e-revision-record.md`, `API-REV-001` (round 1, `Fail`, commit `7b60c7b3c4`: five of 18 built-server cases failed); then the Code Reviewer (`code_reviewer`), `code-review-report.md` and `code-review-revision-record.md`, `CRR-003` (failure origin) and `CRR-004` (its amendment: the design-level root cause); the Solution Designer's `SR-013` and `SR-014` (`solution-revision-record.md`, `design-spec.md`); the Architecture Reviewer's `ARCH-REV-010` Pass on `SR-013` and `ARCH-REV-012` Pass (10/10) on `SR-014` as amended by its answers to `ARCH-REV-011` (`design-review-report.md`, `architecture-review-revision-record.md`).
- Triggering finding IDs: `CR-006` (High, Local Fix: the Org's Continue did not restore the unit's root), `CR-007` (High, Design Impact: the feed's offline list for an Org is empty, so a stopped Org's unit rows never read Error), `CR-008` (Medium, Design Impact: Continue is a second owner of admit, restore and deliver; it delivers through Model Routing's `LiveAgentRoots` lookup, whose premise is "already live").
- Classification: `Design Impact` answered by the design (`SR-013`, `SR-014`); `CR-006` resolved through `SR-014`, so the work follows the design as revised.
- Prior authoritative result: `IR-003` (head `2ce75157db`; `CRR-002` Pass 10/10), then API/E2E round 1 `Fail`.
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-013`, `SR-014` (over `SR-001`..`SR-012`)
- Related architecture-review revision IDs: `ARCH-REV-010`, `ARCH-REV-011` (Fail, answered), `ARCH-REV-012`
- Related code-review revision IDs: `CRR-003`, `CRR-004` (after `CRR-001`, `CRR-002`)
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the built-server suite showed that a stopped Organization's units could not be continued or switched and continued (TFC-04, 04d, 04e, 04f: "no live run on this node holds the agent") and its unit rows never read Error (TFC-04b). The failure-origin review found the cause was not a missing restore call in one handler but two owners of one fact: Continue hand-copied each root kind's message-path admission and restore (three handlers), then delivered through a global live-root lookup built for Model Routing. The design now makes the message path the one owner and Continue deliver through the root it restored. My unreviewed local commit `859062b7a7` (a per-unit restore method on the container) is replaced by that design, with its feed fix kept.
- Approved behavior or requirement IDs affected: REQ-004 (Error status for a stopped Org's unit rows: UC-007; AC-003), REQ-005, REQ-007 (Continue and the claim for a stopped standalone run, Team member and Org unit: UC-003, UC-004, UC-011; AC-003, AC-012 b, AC-013), REQ-009 (Switch and continue for the same runs: UC-013; AC-014). Behavior for a live run and for the wire contracts is unchanged.
- Implementation delta:
  - `SR-014`, the continuation (`failed-turn-continuation.ts`): `AgentInputTarget` (`{ agentRunId, memoryDir, postNotice, switchAgentRuntime }`); `continueTurn({ target, turnId, switchTo })` claims with `target.memoryDir`, posts through `target.postNotice`, switches through `target.switchAgentRuntime`; it no longer takes or imports `LiveAgentRoots`, which stays Model Routing's alone (`live-agent-roots.ts` keeps its doc; `NoticePostOutcome` moved to `agent-collaboration/execution/domain/agent-runtime-switch-request.ts`).
  - `SR-014`, the one translation: `compositions/live-agent-root-of.ts` shares `agentRootActions` and `teamRootActions` (post a notice, switch in place) between `liveAgentRootOf` (Model Routing) and `agentInputTargetOf(resolved, agentRunId, standaloneMemoryDir)`; an agent root binds only its own agent, to the run's stored folder (before the agent is ready); a Team root binds a member by `memberMemoryDirOf`; none when no folder. `failed-turn-continuation-composition.ts` builds the continuation and hands the three binders (`standaloneInputTarget`, `teamInputTarget`, `unitInputTarget`) to the handlers (`build-studio-server.ts`, `api/websocket/index.ts`); `services/agent-streaming` imports nothing from `compositions`.
  - `SR-014`, the handlers: agent stream `inputRefusal`, then the manager's `resolveRoot` (as `postUserMessage`), no `resolveRootAndEnsureAgent`; Team stream one `admitForInput(view)` (closed-Task fence, restore refusal, restore, view live) per input, `postToMember` admits once and passes the root to `memberCommand`, `continueMemberTurn` admits the same way; Org stream `getActive ?? restoreForInput`, then `run.unitRootOf(target, { restore: true })`, then `unitInputTarget`.
  - `SR-014`, the Org container: `LiveAgentOrgContainer.unitRootOf(agentRunId, { restore })` returns an `OrgUnitRoot` (`{ kind: "agent", root } | { kind: "agent_team", root }`) and is the one owner for a command (restore only for `post_message`), an `@` mention and a Continue; it replaces `restoreUnitRootOf` and the private `unitRoot` of `859062b7a7` (never delivered); `orgMemberMemoryDir` and the composition's `rootResolver` input are removed.
  - `SR-013` (kept from `859062b7a7`, reviewed by `ARCH-REV-010`): `RunOwnAgentsReader.orgUnitAgentsOf` (the Org's own tree: agent unit, Team unit members, leaving units included); `compositions/run-status-agents.ts` (`createRunStatusAgentsOf`) is the run status feed's `agentsOf` (Org: the tree's agents with the folder of each unit run, one listing per unit root; other kinds: the delegation census, unchanged), wired in `collaboration-composition.ts`.
  - Tests: Continue and Switch and continue through the real handler, binder, claims and continuation for a stopped standalone run (`continue-turn-command.test.ts`), a stopped Team's not-started member (`agent-team-stream-handler.test.ts`), a stopped Org's agent unit and Team unit (`agent-org-stream-handler.test.ts`), plus refusals (unit root not restorable, no placement, agent not in the Org: not continuable and the failure not claimed); the Team handler's one admission per input; `unitRootOf` and the command's restore rule (`live-agent-org-container-unit-root.test.ts`); `agentInputTargetOf` and the composition's binders against a real metadata store (`live-agent-root-of.test.ts`, `failed-turn-continuation-composition.test.ts`); the feed's Org list over real stores and a real `RunStatusService` (`run-status-agents.test.ts`, `run-own-agents-reader.test.ts`); the root doubles in `tests/helpers/turn-failure-fakes.ts`. API/E2E's suite `tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` is not edited.
  - Docs: `autobyteus-server-ts/docs/modules/run_events.md` (the Continue paragraph and the feed's Org list).
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas" (the Continue/Switch bullet and the feed's Org list).
- Local validation and result: see `implementation-handoff.md`, "Checks Run", rows IMP-46..IMP-55 (each names its commit and evidence file in `evidence/`; IMP-52 runs API/E2E's own built-server suite, unedited, on this code).
- Next recipient or routing: `Code Review` (Large / High), the targeted delta review of `CR-006`, `CR-007`, `CR-008`, by the route `get_handoff_rules` returns; then API/E2E reruns its suite.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks" (the Team view goes live before a message's mentions are resolved; Continue no longer readies the standalone agent itself; the Org's Continue restores the unit before the claim answers) and "Not run".

### IR-005 — Remove the dead notice post of `LiveAgentRoots` (CRR-005 CR-009)

- Triggering role, report path, and round: Code Reviewer (`code_reviewer`), `CRR-005` (`code-review-report.md`, `code-review-revision-record.md`, `evidence/code-review/CRR-005-module-graph-result.txt`), the Full Re-Audit of `IR-004` (server change `ab42c4f080..2ea5768bcb`), result `Fail` 9.8/10 (category 10 scores 8 because of `CR-009`; every other category 10); `CR-006`, `CR-007`, `CR-008` and Deviations 18..22 and Known Risks 1..3 are accepted.
- Triggering finding IDs: `CR-009` (Medium, category 10 Cleanup, `Local Fix`)
- Classification: `Local Fix`
- Prior authoritative result: `IR-004` (product code `2ea5768bcb`; `CRR-005` `Fail` 9.8)
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: N/A (no design change)
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: `CRR-005`
- Related API/E2E revision IDs: N/A (`API-REV-001` is the trigger of `IR-004`)
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: `SR-014` made Continue deliver through the root its handler restored, so the `postNotice` that autobyteus-83 added to `LiveAgentRoot` and `LiveAgentRoots` for Continue had no production caller left (Model Routing only calls `switchAgentRuntime`, `run-events-composition.ts`): dead code in files this ticket touches (Core Principle 17).
- Approved behavior or requirement IDs affected: none (no behavior change); the Model Routing switch (REQ-008) and the user's Continue (REQ-007, REQ-009) keep their paths.
- Implementation delta (commit `5515538c62`):
  - `agent-collaboration/execution/services/live-agent-roots.ts`: `LiveAgentRoots.postNotice` and the `postNotice` member of the `LiveAgentRoot` type are removed, with the imports they alone used; the doc comments say it is Model Routing's switch lookup and Continue acts through `AgentInputTarget`.
  - `compositions/live-agent-root-of.ts`: the per-kind actions (`agentRootActions`, `teamRootActions`, type `RootActions`: switch and post) are private to the file; `liveAgentRootOf` returns a root that only switches; `agentInputTargetOf` uses both, unchanged. The agent root's "it is not this run's agent" guard in its post was unreachable (`agentInputTargetOf` binds only the root's own agent) and went with it: no behavior change.
  - `tests/unit/compositions/live-agent-root-of.test.ts`: the post cases of the standalone and Team roots (accepted, the four refusal reasons, the `post_message` command, a member that does not take it) moved onto `agentInputTargetOf`; `liveAgentRootOf` is tested for the switch and that it posts nothing; the removed `LiveAgentRoots.postNotice` tests are replaced by `LiveAgentRoots.switchAgentRuntime` ones (a live root, no live root, a root that cannot switch), which had no direct test.
  - No docs change (as `CRR-005` says: `run_events.md` already describes Continue through `AgentInputTarget`).
- Changed files or areas: the three files above; no other.
- Local validation and result: see `implementation-handoff.md`, "Checks Run", rows IMP-56..IMP-62 (each names its commit and evidence file; the checks the change did not reach are reused from `IR-004`).
- Next recipient or routing: `Code Review` (Large / High), the targeted delta review of `CR-009` `CRR-005` asked for, by the route `get_handoff_rules` returns; then API/E2E reruns its suite.
- Remaining limitations or risks: none new; see `implementation-handoff.md`, "Known Risks" (unchanged from `IR-004`).
