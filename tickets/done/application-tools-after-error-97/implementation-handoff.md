# Implementation Handoff (autobyteus-97)

## Upstream Artifact Package

Paths are relative to this ticket folder, `tickets/in-progress/application-tools-after-error-97/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (`Medium` / `High`); `Pass`, `ARCH-REV-004`, 10/10, no open finding.
- Requirements doc: `requirements-doc.md` (approved at `SR-005`)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (`SR-005`)
- Supplemental task artifacts: `evidence/reproduction.test.ts.txt`, `evidence/architecture-review/` (`review-r1`, `r3`, `r4`), `evidence/code-review/`, `evidence/internal-error-turn-probe.txt`, `evidence/paused-compaction-probe.test.ts.txt` (superseded), `follow-ups.md` (`FU-001` to `FU-003`)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` and `code-review-revision-record.md` (`CRR-001`, `CR-001`), corrected in the design by `SR-004`, then `SR-005` after `ARCH-REV-003`

## Current Implementation Summary

An error in an application's run no longer takes its application tools away, a failed run that works again is
`ATTACHED` again, and a real failure is told once, also when no turn ends with it.

1. **Tool gate:** admits a binding that is `ATTACHED` or `FAILED` (was `ATTACHED` only). All other checks stay. The
   refusal reads "Application run binding '<id>' is not live."
2. **One lifecycle rule** (`ObservedRunLifecycle`, new), used by both reporters: the run works while any agent is
   `running`; a failure is told and the report goes on; a failed run that works again is `ATTACHED` again.
3. **Team reporter** (moved out of `TeamRunService` into `team-run-lifecycle-observer.ts`): only a `diagnostic` `ERROR`
   is mended. Each turn of a member is told once (the last 32 told turns are remembered).
4. **New in IR-002, team reporter (`SR-004`, `CR-001`):** an `ERROR` that names no effect is a failure of its own (no turn
   counts as told by it; a declared failure stays declared); a paused compaction (`COMPACTION_BLOCKED`) is a failure,
   told once for each pause.
5. **New in IR-002, native runtime (`SR-005`):** the error that ends a turn after an internal error
   (`AgentTurnRunner.Recovered`) is sent as `terminal`, not `diagnostic`. The run shows a failed turn and status
   `error`, takes the next message, and a team and a single agent are told once. One value in `autobyteus-ts`.
6. **Single-agent reporter:** reports on after a failure, with the design's `worked` / `left` rule against repeats.
7. Documents and the test catalog.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-001` to `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-001` to `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001` (`AR-003` and `AR-004` were resolved in the design before this round)

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: seven source files changed and two added, in the owners the design named (plus one domain constant, below); the gate and the meaning of `FAILED` change for every runtime and application, and the `autobyteus-ts` value reaches every AutoByteus agent, in or outside an application.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Team member: a mended error changes nothing | `team-run-lifecycle-observer.ts` `failureToTell` | Real node TAE-3 (unknown tool): tool runs, `ATTACHED`, no `RUN_FAILED` |
| UC-002 | Single agent: the same | `agent-run-canonical-failure-observer.ts`, unchanged | Preserved; TAE-1 |
| UC-003 | Team: after a failed turn the run works again | `observed-run-lifecycle.ts` `update`; gate admits `FAILED` | TAE-4; Codex, native and late-classification sequences in unit tests |
| UC-004 | Single agent: the same, also after the run's program is gone | `agent-run-lifecycle-observer.ts` | TAE-2; program gone in the unit test only |
| UC-005 | One member fails while another works | `ObservedRunLifecycle.agentStatus` | TAE-5: `ATTACHED` while the other member's model call is held; one more `RUN_FAILED` |
| UC-006 | A failed run at rest stays `FAILED`, and a real failure is still told | unchanged paths; `team-run-lifecycle-observer.ts` `failureToTell` | Existing conversation, key-problem and single-stop tests |
| UC-007 | Calls for ended runs and unknown members are refused | `application-run-ownership-service.ts` | Unit: all five statuses, a non-live member while `FAILED` |
| UC-008 | A binding stored `FAILED` takes tool calls | gate | Unit |
| UC-009 | A team member stops with no turn ending: program ended, message not sent, paused compaction | `failureToTell`: the `ERROR` row without effect, the `COMPACTION_BLOCKED` row | Unit: the real Antigravity backend and unsent-input observer; the pauses through the real native agent, then `ATTACHED` after the retry |
| UC-010 | A native turn that an internal error ends, then the next message | `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | Unit through the real native agent, team and single agent: one `RUN_FAILED`, the next message answered, `ATTACHED` |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

`autobyteus-ts/src/agent/loop/agent-turn-runner.ts` (IR-002, the one runtime value; its test in
`tests/unit/agent/loop/agent-turn-runner.test.ts`; `docs/agent_runtime_loop_and_interrupt.md`). The rest under
`autobyteus-server-ts/`:

- `src/runtime-management/domain/observed-run-lifecycle.ts` (new)
- `src/agent-team-execution/services/team-run-lifecycle-observer.ts` (new); `team-run-service.ts` (now delegates)
- `src/agent-execution/services/agent-run-lifecycle-observer.ts`
- `src/application-orchestration/services/application-run-ownership-service.ts`
- `src/runtime-management/domain/observed-run-lifecycle-event.ts` (comment only)
- `src/agent-execution/domain/turn-failure-payload.ts`, `events/processors/lifecycle-status/agent-turn-failures.ts`:
  **one change the design's file list does not name** (second commit). `REMEMBERED_TURNS` moved to the failure's domain
  file, so the team reporter uses that number without a copy and without depending on an event processor.
- Tests: new `tests/helpers/observed-application-run.ts`; five new unit files; one new real-node file in the new folder
  `tests/e2e/applications/app-runtime/`; `tests/fixtures/codex-thread-event-harness.ts` gained `emitWithDerived` (additive).
  IR-002 moved the bound-run setup of `application-tools-after-error.test.ts` into the helper (`createBoundRun`), for the
  new `application-native-run-failure-reporting.test.ts` too.
- Docs: `docs/custom-application-development.md`, `docs/modules/application_orchestration.md` (new section "Run failure and
  recovery"), `docs/modules/application_communication_model.md`, `docs/modules/agent_execution.md`; `TEST-CATALOG.md`
  (one folder line).

## Important Assumptions

- As the design: while another member works, a status event of the run follows the failure. Without one the binding
  stays `FAILED` until the next; tools work either way.

## Known Risks

- `FAILED` can now last a very short time: with another member at work it turns back to `ATTACHED` at the run's next
  status event (on the real node, while the other member's model call was still held). A test or an application that
  polls `status` can miss it; `RUN_FAILED` is journalled either way.
- A single agent on the AutoByteus runtime has `FAILED` without an error text after a failed model call and at a paused
  compaction, as on the base code (FU-001). Its turn ended by an internal error has the text.
- A paused compaction of a team member now reads "Compaction failed — send a message to retry"; before this ticket the
  text was the runtime's own error.
- A turn ended by an internal error shows its text "Agent turn '…' recovered after an execution failure: …" on a card
  that reports a failure. Kept on purpose by the design.
- A Stop whose record cannot be written still leaves a native agent "working" (FU-003, unchanged).
- The sample applications treat `FAILED` as final (FU-002).
- autobyteus-98 builds on `ObservedRunLifecycle` and lands after this ticket. Its branch (`637a28b237`) changes no source file of this one; a trial merge conflicts in
  `docs/custom-application-development.md` (both add text there). autobyteus-87's branch (`1663cd02c6`) shares no source
  file either, but has added its own Case 80 to `docs/design-cases.md`, where this ticket has Cases 80 to 82: whichever
  lands second renumbers.
- `origin/personal` is at `402992cdf6` (26 commits past the ticket's base); only `TEST-CATALOG.md` changed on both sides and a trial
  merge is clean. The base is not merged into this branch.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix.
- Reviewed root-cause classification: as in `design-spec.md` (the gate reads a last-event status as liveness; neither reporter says a failed run works again; the team's takes every `ERROR` as a failure; the native runtime names a turn-ending error as one the turn survives).
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the shared lifecycle owner; the team reporter's own file).
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the reproduction failed 3 of 4 on the base code (IMP-01) and passes 4 of 4 on this round's code (IMP-14).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`
- Notes: `team-run-service.ts` got smaller; no changed file is above 500 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: no field or value is added; the unit tests admit a tool call for a binding stored `FAILED`.
- Migration implementation and focused checks: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Node 22.23.2; no dependency added. Checks ran with `env -i`, a scratch `HOME`, a short `TMPDIR` and `umask 022`.
- The server runs the built `autobyteus-ts/dist`: build that package (or `test:integration:prepare`) before any server
  test, or it still has the old value.
- Two test processes of `autobyteus-server-ts` at once collide on the shared test database (`prisma migrate reset`,
  `P3016`): run one at a time.
- Untracked build output, not committed: the two application SDK `dist/` folders from the start, and
  `applications/brief-studio/dist/` with the devkit and frontend SDK `dist/` from `test:integration:prepare`.
- The worktree is on a spinning disk. A built test server needs more than the 120 s start limit of
  `test-support/live-e2e` when other work uses that disk (IMP-04, missing-key file: passed with that limit raised for
  the one run, then restored).
- A shared test database left group-writable makes the secret vault refuse to open (`SECRET_VAULT_UNAVAILABLE`).
- The application restart on 2026-12-26 stopped the first base-code run part way; its sources were restored and checked
  against `HEAD`, and the run was repeated (IMP-08).

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change
(kind 4, "Run status, turn ends, stop or failure", and kind 3, "a behavior removed or replaced").

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | The tool gate, the binding's status and `RUN_FAILED`, application orchestration | 3, 4 |
| `agent-runs` | The single agent's lifecycle reporter (`agent-execution`) | 4 |
| `teams` | The team's reporter, moved out of `TeamRunService` | 4 |
| `app-pages` | Pages and the running feed read the binding's status (conversation `ended`, activity) | 3 |
| `autobyteus-runtime` | Its application-tool e2e goes through the changed gate on a real host; IR-002 changes what the native runtime reports | — |
| `others` | Always; `tests/architecture` lists `team-run-service.ts` by path | — |
| `ts-agent` (IR-002) | `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` | — |
| `ts-memory` (IR-002) | The changed path repairs the working context of the turn it ends | — |
| `streaming`, `run-history`, `orgs`, `collaboration`, `conversation-view`, `phone` (IR-002) | A native turn ended by an internal error is now a failed turn: its events, status and record | 4 |

Unaffected areas:

- The web code is unchanged and its tests run on fixtures, so no `web-*` or phone-case file can see the native value:
  `conversation-view`, `phone` and the web files of the other groups.
- IR-001's reporter and gate changes reach only application orchestration, the one consumer of
  `ObservedRunLifecycleEvent` (searched `observeAgentRunLifecycle`, `observeTeamRunLifecycle`).
- The new domain file sits in `runtime-management/` beside its event type and changes no availability, model list or
  install: `runtime-management`.
- No other runtime's error classification, no contract, stored shape or compaction code changes: `codex-runtime`,
  `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `compaction`, and every
  group not named above.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `observeTeamRunLifecycle`, `observeAgentRunLifecycle` | `git grep -l -E … -- autobyteus-server-ts/tests` | `agent-run-lifecycle-observation`, `team-run-service`, `application-agent-account-move`, `application-key-problem` |
| `requireLiveApplicationToolProducer`, refusal text `not currently attached` | same | `application-run-ownership-service`, `application-agent-tool-gateway` and the MCP route and native tool tests (they fake the gate's reader) |
| Binding `FAILED` / `RUN_FAILED` | `git grep -l -E 'RUN_FAILED\|"FAILED"' -- application test folders` | the `app-pages` conversation e2e files, `application-run-single-stop`, activity, conversation, continuation, store and terminal-transition units |
| IR-002: `AgentTurnRunner.Recovered`, its text | `git grep -l -E … -- '*.test.*' '*.snap'` | `agent-turn-runner.test.ts` (the new case) only; the loop's event snapshot names other codes |
| IR-002: shared helper `observed-application-run.ts` | `git grep -l 'createObservedRunSources\|createBoundRun' -- autobyteus-server-ts/tests` | the four application and team reporter unit files; all run |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/application-agent-streaming/application-agent-account-move` "ends the lifecycle report at FAILED…" | `app-runtime` | `Needs Update` | AC-004 | Asserted the fault: the report now goes on |
| `unit/application-orchestration/application-key-problem` last block | `app-runtime` | `Needs Update` | AC-006 | Team rows stopped at the `ERROR`; a native failure is now told when its turn has ended |
| `unit/application-orchestration/application-run-ownership-service` | `app-runtime` | `Needs Update` | AC-007, AC-008 | Refusal text; all five statuses |
| `unit/agent-execution/agent-runs/agent-run-lifecycle-observation` | `agent-runs` | `Add` | AC-004, AC-006 | Repeats, reopened failed run, program gone |
| `unit/agent-team-execution/teams/team-run-service` (lifecycle cases) | `teams` | `Still Valid` | REQ-004 | A `runtime/terminal` error still fails; working/waiting unchanged |
| new `unit/agent-team-execution/teams/team-run-lifecycle-observer` | `teams` | `Add` | AC-001, AC-006 | Every row of the team table, events from the real transformer |
| new `unit/application-orchestration/observed-run-lifecycle` | `app-runtime` | `Add` | REQ-003, AC-005 | The shared rule |
| new `unit/application-orchestration/application-run-failure-reporting` | `app-runtime` | `Add` | AC-003, AC-005, AC-006 | One `FAILED` per turn: Codex's notifications through its real thread and converter, native, late classification |
| new `unit/application-orchestration/application-tools-after-error` | `app-runtime` | `Add` | AC-001 to AC-005, AC-008 | The reproduction, grown: real observers, binding observer and gate |
| new `e2e/applications/app-runtime/application-tools-after-error` (folder line added to the catalog) | `app-runtime` | `Add` | AC-001 to AC-005 | Real node, scripted model, team and single agent |
| `integration/application-orchestration/*`, `unit/application-*`, `unit/standalone-application-host` | `app-runtime` | `Still Valid` | UC-006, UC-007 | Assert stored statuses and terminal records; unchanged |
| `e2e/applications/app-pages` files that start a run or read its binding (conversation, both switch files, key-problem, run control, run deletion, run request, runs outside collaboration, page isolation) | `app-pages` | `Still Valid` | AC-006 | A failed turn at rest stays `FAILED` |
| `e2e/applications/app-pages` listing contract cut, owner actions and link trust, removed-never-started restart, required extensions | `app-pages` | `Still Valid`, not run | — | They start no run and read no binding (searched) |
| `e2e/applications/autobyteus-runtime/native-application-tool-search` | `autobyteus-runtime` | `Still Valid` | REQ-005 | Application tools through the gate |
| `tests/architecture` | `others` | `Still Valid` | — | Rerun because files move |
| `unit/agent-team-execution/teams/team-run-lifecycle-observer`, the line that asserted "no effect = mended" | `teams` | `Replace` (IR-002) | AC-010 | Asserted the row `CR-001` corrects; three cases for an error without effect added |
| new `unit/application-orchestration/application-native-run-failure-reporting` | `app-runtime` | `Add` (IR-002) | AC-010, AC-011 | Paused compaction and internal-error turn through the real native agent, team and single agent |
| `autobyteus-ts/tests/unit/agent/loop/agent-turn-runner` | `ts-agent` | `Add` (IR-002) | AC-011 | The value the runtime sends |
| `unit/application-orchestration/application-tools-after-error` | `app-runtime` | `Still Valid` (IR-002: setup moved to the helper, no case changed) | AC-001 to AC-005 | — |
| `integration/application-computers/run-binding-deletion-computers` | `computers` | `Still Valid` | — | A search hit; it fakes the observe calls |

- Selected to run: IMP-09 to IMP-17

## Checks Run

Environment for all rows: Linux 7.0.0-48, Node 22.23.2, clean `env -i`, 2026-12-26. Evidence files are under
`evidence/implementation/`. Commits: `9d6efcf0d5` (the change), `afae71d2d9` (the constant moved to its domain file),
`5ba1d1b9ba` (IR-002). IR-002 reached the team reporter and the runtime package; which earlier rows still hold is below
the table.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The reproduction, copied into `tests/unit/application-orchestration/` and removed after | base `a7fef927d4`, then the source of `9d6efcf0d5` | as above | gate, both reporters, binding observer | AC-001 to AC-004 | `Pass` | `IMP-01-reproduction.log` | before `3 failed \| 1 passed (4)`, after `4 passed (4)` |
| IMP-02 | Server and web `typecheck` | server `afae71d2d9`; web the tree of `9d6efcf0d5` (no web file changed) | as above | all TypeScript | — | `Pass` | `IMP-02-typecheck.log` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)`; web `84 in 34 files (baseline 84 in 34 files)` |
| IMP-03 | Server `build`, then `tests/e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts` | `afae71d2d9` | built standalone host, scripted model on loopback | reporters, binding, journal, tool gate, application backend | AC-001 to AC-005 | `Pass` | `IMP-03-real-node.log` | `TAE-1` to `TAE-5` passed; `TAE-5: RUN_FAILED journalled; while the helper's model call is held the binding reads {"status":"ATTACHED",...}` |
| IMP-04 | Existing application real-node files (`app-pages`, `autobyteus-runtime` with `RUN_NATIVE_APP_TOOL_SEARCH_E2E=1`) | source of `9d6efcf0d5` | built server, scripted models and runtimes | pages, conversation, run control, deletion, tool search | AC-006, REQ-005 | `Pass` | `IMP-04-application-real-node.log` | 50 tests in 10 files passed (36 + 4 + 6 in three batches, 4 in the missing-key file, run with raised server start limits) |
| IMP-05 | The 307 server unit, integration and architecture files of the picked groups | source and tests of `9d6efcf0d5` | as above | the picked groups | AC-001 to AC-008 | `Pass` | `IMP-05-group-unit-integration.log` | `306 passed \| 1 skipped (307)`, `2271 passed \| 4 skipped` |
| IMP-06 | Rerun of what the constant move reaches: agent-execution events, team, application orchestration and streaming units, `tests/architecture`, the new real-node file | `afae71d2d9` | as above | the three files of the second commit and their users | REQ-004, AC-001 to AC-006 | `Pass` | `IMP-06-after-constant-move.log` | `104 passed (104)`, `698 passed (698)` |
| IMP-07 | Licensing, hygiene, test catalog, secret gate, `check:module-cycles --ticket` | `afae71d2d9` (untracked build output and draft documents excluded for the module check) | as above | the whole tree | — | `Pass` | `IMP-07-gates.log` | four `-> exit 0`; `no new reciprocal folder pair (exit 0)` |
| IMP-08 | Control: the new tests on the base source (unit, and a server built from it) | tests of `9d6efcf0d5` on source `a7fef927d4` | as above | shows the tests catch the reported fault | AC-001, AC-003 to AC-005 | `Pass` (they fail there) | `IMP-08-base-control.log` | unit `28 failed \| 27 passed (55)`; real node `4 failed \| 1 passed (5)` with `ApplicationAgentToolError: Application tool execution failed.` |

| IMP-09 | IR-002's new and changed unit tests: the native-agent file, the team reporter, tools after error, failure reporting; the turn runner in `autobyteus-ts` | `5ba1d1b9ba` | as above; real native agent with a scripted model | the two changed source files | AC-010, AC-011, AC-001 to AC-006 | `Pass` | `IMP-09-focused.log` | `34 passed (34)`; runtime `9 passed (9)` |
| IMP-10 | Controls: the new tests on each half of IR-002 alone | tests of `5ba1d1b9ba` | as above | shows the tests need both halves | AC-010, AC-011 | `Pass` (they fail there) | `IMP-10-controls.log` | SR-003 reporter `4 failed \| 14 passed`; value `diagnostic`: `2 failed \| 2 passed` and runtime `1 failed \| 8 passed` |
| IMP-11 | `autobyteus-ts`: `ts-agent`, `ts-memory` (178 files) | `5ba1d1b9ba` | as above | the runtime package's agent loop and memory | AC-011 | `Pass` | `IMP-11-runtime-package.log` | `161 passed \| 17 skipped (178)`, `1144 passed \| 26 skipped` |
| IMP-12 | 526 server unit, integration and architecture files of the picked groups; the failed file again with the two architecture files outside them | `5ba1d1b9ba` | as above | the picked groups | AC-001 to AC-011 | `Pass` | `IMP-12-server-groups.log` | `524 passed \| 1 skipped`, `1 failed` (two `EMFILE` watcher cases); rerun `10 passed (10)` |
| IMP-13 | `autobyteus-ts` build, server build (`test:integration:prepare`), server typecheck | `5ba1d1b9ba` | as above | all server TypeScript | — | `Pass` | `IMP-13-typecheck.log` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` |
| IMP-14 | The reproduction on IR-002's code, and `run-binding-deletion-computers` | `5ba1d1b9ba` | as above | gate, both reporters, binding observer | AC-001 to AC-004 | `Pass` | `IMP-14-reproduction.log` | `11 passed (11)` |
| IMP-15 | Server real-node files with team bindings, the new one and native tool search (`RUN_NATIVE_APP_TOOL_SEARCH_E2E=1`) | `5ba1d1b9ba` | built server and runtime, scripted models and runtimes | reporters, binding, journal, gate, pages, native runtime | AC-001 to AC-006, REQ-005 | `Pass` | `IMP-15-real-node.log` | `9 passed (9)`, `46 passed (46)`; no limit raised this time |
| IMP-16 | Licensing, hygiene, test catalog, secret gate, `check:module-cycles --ticket` | `5ba1d1b9ba` | as above (untracked build output and draft documents excluded for the module check) | the whole tree | — | `Pass` | `IMP-16-gates.log` | four `-> exit 0`; `no new reciprocal folder pair (exit 0)` |
| IMP-17 | The scripted `autobyteus-runtime` e2e files: native tool search, stored-config edit and launch, busy-agent message (`RUN_NATIVE_BUSY_MESSAGE_E2E=1`) | `5ba1d1b9ba` | built server and runtime, scripted models | the native runtime through the server | REQ-002 | `Pass` | `IMP-17-native-runtime-e2e.log` | `11`, `1` and `7` tests passed; in one process the last two fail at setup (`SECRET_VAULT_LOCKED`, shared test database) |

Earlier rows after IR-002:

- Still hold: the web half of IMP-02 (no web file or type changed); IMP-04 for `application-page-isolation` and
  `standalone-conversation-switch` (they bind no team, and the single agent's reporter did not change); IMP-08 as the
  control for the reported fault (the base source and the real-node test are the same; the unit cases are the same, with
  their setup now in the helper).
- Replaced: IMP-01 by IMP-14; IMP-02 (server) by IMP-13; IMP-03 and the rest of IMP-04 by IMP-15; IMP-05 and IMP-06 by
  IMP-12; IMP-07 by IMP-16.

IMP-07's and IMP-16's one module finding, disposition: the new `team-run-lifecycle-observer.ts` joins the existing file cycle group of
`autobyteus-server-ts/src` (437 files). It was moved out of `TeamRunService`, which is in that group, its edge back to the
root team run is type-only, and no folder pair is new. Accepted.

- Base merged this round: `No`

- Not run, and why:
  - Web tests: no web file changed and they run no server code.
  - Server real-node files of the other groups: none can reach the changed rows or the runtime's internal-error path
    with their scripted or live runtimes; the two `app-pages` files that bind no team stand (above).
  - A real node whose native turn stops on an internal error: AC-011 asks for the real native agent, which IMP-09 does.
  - Live-provider tests (Codex failure, Claude background task, the other gated `autobyteus-runtime` files and LM Studio
    team GraphQL), packaged desktop, macOS, Windows.

## Frontend Rendered-Result Check (When Applicable)

No web file changed. One thing a user can see does change (IR-002): a native agent's turn stopped by an internal error
now shows as any failed turn does (failure card, status Error) where it showed an error row under an agent that stayed
"working". Not rendered in a browser here; the design and architecture review read the web's readers of that effect.

## Downstream Coverage Hints / Suggested Scenarios

- A Codex run whose connection drops and recovers mid-turn, then an application tool call (the Task's situation; the event
  form is covered by unit rows only, no live provider was used).
- A usage-limit or failed turn on Claude or Codex, then Continue, then a tool call.
- A single agent whose run's program ended after a failure, then a new message (UC-004's side path; not producible on the
  native runtime, unit only).
- A node updated with a binding already stored `FAILED` (UC-008).
- On a real node, a native agent whose memory folder cannot be written during a turn (the reviewer's `review-r3` way):
  the failure card in the conversation, one `RUN_FAILED`, and the next message answered (UC-010).
- On a real node, a compaction that pauses a team member and is retried (UC-009).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks above are implementation-scoped. No live provider, no packaged desktop node and no macOS or Windows run.
