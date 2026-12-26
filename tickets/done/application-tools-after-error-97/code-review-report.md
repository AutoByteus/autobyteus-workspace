# Code Review Report (autobyteus-97)

**Latest result (`CRR-003`, API/E2E failure-origin review): API-25 is a defect of the Codex runtime from before this ticket, not of this change. It is follow-up FU-006, and API/E2E records it as out of scope.** The implementation review stays `Pass`, 10/10 (`CRR-002`); no finding is added or reopened.

## API/E2E Failure-Origin Review (`CRR-003`)

- Trigger: `API-REV-001` (`Fail`), case API-25 (first seen as API-13), commit `c0d8643381`; product code unchanged since `5ba1d1b9ba`. Failed outcome: AC-004, alternate "the run's program is gone: the next message starts it".
- **Reality check, my own answer:** the Codex program of a failed run crashes or is killed for memory, and the person writes again because he sees the failure. UC-004 names this. One coincidence: another process of the app-server's group must be alive at that moment (here the plugin download of the first seconds). Nothing was held or delayed. Passed.
- **Approved behavior:** yes, but UC-004 promises the restart "as today". What this ticket adds is that the run then counts as attached.
- **Origin** (log, code and a probe that shows it every time):
  1. The app-server ends. `CodexAppServerClient.isGone` still says no, because its process group is not empty yet.
  2. `codex-thread-manager.ts:131` therefore sends `thread/unsubscribe` to a process that has ended. The request throws, and the cleanup stops before the thread is taken out.
  3. The run still counts as active with its input closed (`observeRuntimeFailure`). Every message is refused before the start that would retry the cleanup (`retryLeftoverCleanup`).
- **Correction to the case's condition:** it also needs a second run on the same app-server, that is in the same folder (`lease.isShared()`). The probe's node had one: `runtime-host.mjs` starts `ab97-solo` in that folder first, and the log says `shared: true`. The variant with two runs that did not reproduce it had no other process in the group.

  | Runs in the folder | Other process alive | Messages refused | After a Stop |
  | --- | --- | --- | --- |
  | 1 | Yes | No, it recovers | — |
  | 2 | Yes | Yes, both runs | Cleared |
  | 2 | No | No, both recover | — |

  Evidence: `evidence/code-review/CRR-003-codex-dead-app-server-probe.*`. It proves the runs stay registered; that messages are then refused is API-25's log.
- **Not this change:** no file under `agent-execution/backends`, `runtime-management/codex` or `agent-execution/input` changes, and the base fails too. 4 of 6 against 2 of 6 is too few runs to show a difference, and no changed code takes part in the cleanup.
- **Scope:** follow-up, not a prerequisite. The ticket reaches its goal without it: with real Codex, whenever the program starts again, the message is answered, the tool works and the binding is `ATTACHED` with no error (API-13, first run; HEAD nodes 1 and 4 accepted the message). A Stop clears a stuck run. Not urgent: no data loss, no security risk, no red test. If the Solution Designer reads AC-004 as promising more than today's restart, it becomes a prerequisite of its own, not work in this ticket.
- **Review gap:** none. The path is outside the change, and the failure needs a process state that reading this change does not show.
- **Classification:** pre-existing problem, unrelated to this change. Recipient: `/api_e2e_engineer`, to record API-25 as out of scope with FU-006 and complete the round.

Asked by API/E2E as well:

- **AC-006, a single agent's failure without text (FU-005): not overruled.** The base does the same, and the reviewed design keeps it on purpose (`design-spec.md`, walk "UC-006, status before its `ERROR`"). Both reporters give the same result for the logged order. The requirements' "with the error text" says more than is true today for a single Claude Code agent; the Solution Designer can correct that wording with FU-005.
- **The Codex program ends at rest after a failed turn: a team is told, a single agent is not. No finding.** The binding reads `FAILED` in both and nothing is lost. The design tells a team every error that names no turn; the single agent did not work since its last failure, so it is the same failure.

The sections below are the implementation review of `CRR-002`, unchanged.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Upstream documents (this folder): `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `design-review-report.md`, `architecture-review-revision-record.md`, `implementation-handoff.md`, `implementation-revision-record.md`, `follow-ups.md`; supplement `evidence/reproduction.test.ts.txt`
- Relevant revision IDs: `SR-001` to `SR-005`, `ARCH-REV-001` to `ARCH-REV-004`, `IR-001`, `IR-002`; API/E2E and delivery `N/A`
- Code Review Revision Record: `code-review-revision-record.md`; this review `CRR-002`, current `CRR-003`
- Current Review Round: 2; prior round: 1 (`CRR-001`, `Fail`); latest authoritative round: 2
- Review Scope: `Full Re-Audit`. Evidence: IR-002 goes beyond CR-001's file. It changes one value in `autobyteus-ts` that reaches every AutoByteus agent, and adds rules to the team reporter. The other source files are the same as in round 1 (`git diff 27a851b1e5..HEAD`), so their checks were confirmed against the new behavior, not repeated line by line.
- Trigger: `IR-002`, HEAD `13180e40e5` (code `5ba1d1b9ba`), round delta `8d3a31b915..5ba1d1b9ba`, base `a7fef927d4`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`: confirmed. Source review required: `Yes`. No correction.

## Review Scope

- Reviewed: the round delta (two source files, five documents, five test files) and the whole branch as it now stands. The runtime value was traced into every reader of an error's effect in the server and the web: failed-turn rule, run status, input queue, segments, file changes, stream sequence, usage-limit detector, model router, application page stream, conversation.
- Not reviewed: the untracked SDK `dist/` folders; autobyteus-98's branch.

## Use Cases And Behavior Basis

- Requirements and design basis understood and confirmed against the code. Behavior-basis status: `Confirmed`, with UC-009 and UC-010 as approved at `SR-005`. No remaining ambiguity.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | A `diagnostic` member `ERROR` tells nothing (`team-run-lifecycle-observer.ts:47`); the gate reads `ATTACHED`. IMP-03, TAE-3 |
| UC-002 | Confirmed | Canonical observer unchanged. TAE-1 |
| UC-003 | Confirmed | Terminal `ERROR` or a native `TURN_FAILED` with status `error` → `WAITING`, `FAILED`; `running` → `ATTACHED`, `WORKING` (`observed-run-lifecycle.ts` `update`); `handleAttached` clears the error and sends nothing. TAE-4 |
| UC-004 | Confirmed | `worked` / `leftError`; `checkEnd` waits while `failed`; `followRun` gives the next `AgentRun`. TAE-2; program gone in the unit test |
| UC-005 | Confirmed | Gate admits `FAILED`; the other member's next `running` attaches. TAE-5 |
| UC-006 | Confirmed | A failed run at rest stays `FAILED`; every sender of a run `ERROR` ends in a row of the table |
| UC-007 | Confirmed | `LIVE_STATUSES`; application, binding, producer and live-member checks unchanged. Five statuses in the unit test |
| UC-008 | Confirmed | Gate admits a stored `FAILED`; no migration |
| UC-009 | Confirmed | `ERROR` without effect: told with its text, a declared failure stays declared (`:49`). `COMPACTION_BLOCKED`: told once for each `operationId:failureEpoch` (`:54-60`); the event is only sent in state `awaiting_user` (`notifiers.ts:239`). After a retry the member reads `running` → `ATTACHED` |
| UC-010 | Confirmed | `agent-turn-runner.ts:163` `terminal` → `AgentTurnFailures` makes one `TURN_FAILED`; `observeError` ends the turn, status `error`; the input queue settles that turn's input and goes on. A second error of the same turn (`RecoveryFailed`) is told no more (`toldTurns`) |

## Supported Product Scenario And Reachability Gate

| ID | Related | Kind | Initiator And Event | Forward Path | Expected | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-001 | UC-006, REQ-004 | System | The Antigravity program of a team member ends by itself in the middle of a turn (a crash, killed for memory) | `AgyAgentRunBackend.handleClose` → `ERROR` `AGY_PROCESS_ERROR` with neither scope nor effect (`agy-agent-run-backend.ts:378-384`), then `TURN_INTERRUPTED` → member event with `errorEffect: null` → team reporter | `FAILED` with its text, one `RUN_FAILED` | The product has its own code and text for it; probe | Supported Normal Scenario | Use |
| SC-002 | UC-006, REQ-004 | System | A member's message fails before it was sent: its runtime session cannot be opened again (Codex or Grok after its tools changed, Antigravity after a Stop) | `ConfiguredAgentExecutionHandle.postMessage` → `createUnsentInputFailureObserver` → `ERROR` "without error evidence" on the team's stream → team reporter | The same | `docs/modules/agent_execution.md:805-809`; `unsent-input-failure-observer.ts` | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario / Contract | Reality Check | Path / Consequence | Evidence | Disposition | Response |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | (round 1) An error without an effect was taken for mended | SC-001, SC-002 | Passed in round 1 | — | — | Promoted as CR-001; now resolved | — |
| C-3 | (round 1) Paused compaction of a team member not told | UC-009, DEC-005 | — | Decided: told once per pause | IMP-09, run again here | Closed | — |
| C-6 | A `terminal` error after `TURN_COMPLETED` would report a finished turn as failed | UC-010 | — | `notifyAgentTurnCompleted` is the last step before the return (`agent-turn-runner.ts:312-313`); nothing after it can reach the catch | Read | `Reject`: not reachable | None |
| C-7 | A message waiting in the failing turn could be lost | UC-010 | A user writes while the agent works; the turn then fails | `TurnInputIntake.close` refuses it, the server starts the next turn with it | Read; `review-r4` ran it: answered | `Reject` | None |
| C-8 | An unsent message fails while the member is in another turn: `FAILED` until its next `running` | UC-009 | — | Accepted by the design's walk; tools work, `RUN_FAILED` is journalled | Read | `Reject` | None |
| C-9 | The failure card's text says "recovered after an execution failure" | UC-010 | — | Kept on purpose (DEC-006) | Design | `Reject` | None |

C-2, C-4 and C-5 of round 1 were rejected; the code they rest on did not change.

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case | 1 | `Pass` | All paths traced above; CR-001 resolved |
| Behavior-defining supplements | 1 | `N/A` | None |
| Data contract | 2 | `Pass` | No shape changes; `ATTACHED` gets one more occasion, documented at its type |
| Persisted-data decision | 2 | `Pass` | Directly usable; no version branch |
| Reusable structures; tightness | 2 | `Pass` | One lifecycle class for both reporters; `MemberFailures` holds three facts, each read by one rule |
| Spines preserved | 3 | `Pass` | DS-001 to DS-003 as designed; the binding queue still orders the phases |
| Off-spine concerns | 3 | `Pass` | Key texts through `applicationErrorText` |
| Design health assessment preserved | 4 | `Pass` | Shared rule and move done as decided |
| Ownership; reuse; coordination; duplication | 4 | `Pass` | "Works / failed / works again" only in `ObservedRunLifecycle`; no other builder of the event. "This error ends the turn" is said by its sender; the reporter has no branch on a runtime's error code |
| Empty indirection | 4 | `Pass` | `ObservedRunLifecycle` holds state and rules |
| Authoritative Boundary Rule | 4 | `Pass` | `TeamRunService` gives the reporter the root and its lifecycle subscription |
| Dependency graph | 5 | `Pass` | `check:module-cycles --ticket`, IMP-16 on `5ba1d1b9ba`: 0 new folder pairs, the same single finding as in round 1; IR-002 adds no import. The new file joins the existing file cycle of the server (437 to 438) because it was moved out of a member of it; its edge back to the root is type-only. Disposition accepted. Imports match the design's rules |
| Visible dependencies | 5 | `Pass` | All passed in |
| Interface clarity | 6 | `Pass` | `agentStatus` / `agentFailed` take the agent's run ID; the run ID is fixed at construction |
| Separation of concerns; placement; layout | 7 | `Pass` | `team-run-service.ts` got smaller |
| Naming | 8 | `Pass` | — |
| Patch-on-patch | 9 | `Pass` | The wrong rule is replaced, not worked around; the native fault is corrected at its sender |
| Test scenarios and assertions | 11 | `Pass` | Real transformer, adapter, Codex thread and converter; the base control fails as it should (IMP-08). The line that asserted the wrong row is gone. The new cases use the real Antigravity backend, the real unsent-input observer and the real native agent, and fail with either half of IR-002 left out (IMP-10) |
| Fixtures and helpers; stale tests | 11 | `Pass` | One shared helper, now with the bound-run setup of two files; no case lost in the move |
| Test plan: tests outside the picked groups | 11 | `Pass` | None. The groups added for IR-002 fit its reach; `conversation-view` and `phone` hold only web files, on fixtures, so leaving them unrun is right |
| Test placement and names | 11 | `Pass` | `app-runtime`, `agent-runs`, `teams`; the shared rule's unit test sits with its only consumer |
| Catalog | 11 | `Pass` | One folder line; `check:test-catalog` run in this review: OK (3803 files) |
| API/E2E readiness | 11 | `Pass` | Ready |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` delta | SoC, Placement | Action |
| --- | --- | --- | --- | --- | --- | --- |
| `agent-execution/domain/turn-failure-payload.ts` | 51 | 53 | `Pass` | `Pass` | `Pass` | None |
| `…/lifecycle-status/agent-turn-failures.ts` | 122 | 120 | `Pass` | `Pass` | `Pass` | None |
| `agent-execution/services/agent-run-lifecycle-observer.ts` | 78 | 83 | `Pass` | `Pass` | `Pass` | None |
| `agent-team-execution/services/team-run-lifecycle-observer.ts` | 0 | 106 | `Pass` | `Pass` | `Pass` | None |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | 371 | 372 | `Pass` | `Pass` | `Pass` | None |
| `agent-team-execution/services/team-run-service.ts` | 413 | 385 | `Pass` | `Pass` | `Pass` | None |
| `application-orchestration/services/application-run-ownership-service.ts` | 157 | 165 | `Pass` | `Pass` | `Pass` | None |
| `runtime-management/domain/observed-run-lifecycle-event.ts` | 14 | 17 | `Pass` | `Pass` | `Pass` | None |
| `runtime-management/domain/observed-run-lifecycle.ts` | 0 | 59 | `Pass` | `Pass` | `Pass` | None |

## Legacy / Backward-Compatibility Verdict

No compatibility mechanism, no old behavior kept, no dead code left in the touched files: all `Pass`. Items requiring removal: none.

## Docs-Impact Verdict

Yes, and done: `docs/custom-application-development.md`, `application_orchestration.md`, `application_communication_model.md`, `agent_execution.md`, `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md`, design cases 80 to 82. Each matches the code.

## Additional Material Premise Validation

Upstream `MP-001` and `MP-002`: `Confirmed` (unit tests through the real Codex thread, and the late classification). `MP-003` (a native turn stops on an internal error): `Confirmed` by the real native agent, `review-r3` and the new test. New premises: none.

## Findings

No open finding.

| ID | Severity | Status | Verified |
| --- | --- | --- | --- |
| CR-001, a team member's real failure without a named effect was no longer told | High | `Resolved` | `team-run-lifecycle-observer.ts:47-49`: only `diagnostic` is mended. Both senders are covered through their real code in `team-run-lifecycle-observer.test.ts`; these cases pass here and fail on the round 1 reporter (IMP-10, control A). `application_orchestration.md` names them |

Full text of CR-001: this report at commit `27a851b1e5`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 10/10.

## Follow-ups

Added by `CRR-003`: FU-006.

## Classification And Recipient

`Pass` → `/api_e2e_engineer`.

## Residual Risks

- `FAILED` can be too short to be seen by a poll while another member works (accepted by the design).
- Not run yet, both reachable in ordinary use and seen only with the real agent in unit tests: on a real node, a native agent whose memory folder cannot be written in a turn (failure card, one `RUN_FAILED`, next message answered), and a team member's compaction that pauses and is retried.
- No live provider, packaged desktop, macOS or Windows run yet.
- A single agent's `FAILED` at a paused compaction has no text (FU-001), and a Stop that cannot be recorded leaves a native agent "working" (FU-003); both as before this ticket.
- The server uses the built `autobyteus-ts/dist`: an old build still sends the old value.
- `origin/personal` is still at `402992cdf6`; a trial merge is clean. autobyteus-87 also has a Case 80 in `docs/design-cases.md`.

## Latest Authoritative Result

- Review Entry Point: `API/E2E Failure-Origin Review` (`CRR-003`)
- Review Decision: implementation review stays `Pass` (`CRR-002`, 10/10); API-25 is pre-existing and out of scope (FU-006)
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the durable tests TAE-6 to TAE-8 are not reviewed yet; that review follows the passed round.
