# Implementation Handoff (autobyteus-97)

## Upstream Artifact Package

Paths are relative to this ticket folder, `tickets/in-progress/application-tools-after-error-97/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (`Medium` / `High`); `Pass`, `ARCH-REV-002`, 10/10, no open finding.
- Requirements doc: `requirements-doc.md` (approved at `SR-001`)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (`SR-003`)
- Supplemental task artifacts: `evidence/reproduction.test.ts.txt`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A

## Current Implementation Summary

An error in an application's run no longer takes its application tools away, and a failed run that works again is
`ATTACHED` again.

1. **Tool gate:** admits a binding that is `ATTACHED` or `FAILED` (was `ATTACHED` only). All other checks stay. The
   refusal reads "Application run binding '<id>' is not live."
2. **One lifecycle rule** (`ObservedRunLifecycle`, new), used by both reporters: the run works while any agent is
   `running`; a failure is told and the report goes on; a failed run that works again is `ATTACHED` again.
3. **Team reporter** (moved out of `TeamRunService` into `team-run-lifecycle-observer.ts`): an `ERROR` the runtime mends is
   no failure; each turn of a member is told once (the last 32 told turns are remembered).
4. **Single-agent reporter:** reports on after a failure, with the design's `worked` / `left` rule against repeats.
5. Three documents and the test catalog.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: six source files changed and two added, in the owners the design named (plus one domain constant, below); the gate and the meaning of `FAILED` change for every runtime and application.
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
| UC-006 | A failed run at rest stays `FAILED` | unchanged paths | Existing conversation, key-problem and single-stop tests |
| UC-007 | Calls for ended runs and unknown members are refused | `application-run-ownership-service.ts` | Unit: all five statuses, a non-live member while `FAILED` |
| UC-008 | A binding stored `FAILED` takes tool calls | gate | Unit |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/`:

- `src/runtime-management/domain/observed-run-lifecycle.ts` (new)
- `src/agent-team-execution/services/team-run-lifecycle-observer.ts` (new); `team-run-service.ts` (now delegates)
- `src/agent-execution/services/agent-run-lifecycle-observer.ts`
- `src/application-orchestration/services/application-run-ownership-service.ts`
- `src/runtime-management/domain/observed-run-lifecycle-event.ts` (comment only)
- `src/agent-execution/domain/turn-failure-payload.ts`, `events/processors/lifecycle-status/agent-turn-failures.ts`:
  **one change the design's file list does not name** (second commit). `REMEMBERED_TURNS` moved to the failure's domain
  file, so the team reporter uses that number without a copy and without depending on an event processor.
- Tests: new `tests/helpers/observed-application-run.ts`; four new unit files; one new real-node file in the new folder
  `tests/e2e/applications/app-runtime/`; `tests/fixtures/codex-thread-event-harness.ts` gained `emitWithDerived` (additive).
- Docs: `docs/custom-application-development.md`, `docs/modules/application_orchestration.md` (new section "Run failure and
  recovery"), `docs/modules/application_communication_model.md`; `TEST-CATALOG.md` (one folder line).

## Important Assumptions

- As the design: while another member works, a status event of the run follows the failure. Without one the binding
  stays `FAILED` until the next; tools work either way.

## Known Risks

- `FAILED` can now last a very short time: with another member at work it turns back to `ATTACHED` at the run's next
  status event (on the real node, while the other member's model call was still held). A test or an application that
  polls `status` can miss it; `RUN_FAILED` is journalled either way.
- A single agent on the AutoByteus runtime has `FAILED` without an error text (TAE-2 reads `lastErrorMessage: null`), as
  on the base code. Recorded before implementation as FU-001.
- The sample applications treat `FAILED` as final (FU-002).
- autobyteus-98 builds on `ObservedRunLifecycle` and lands after this ticket. Its branch (`91d6daa465`) changes no
  source file of this one, but a trial merge conflicts in `docs/custom-application-development.md` (both add text there;
  its other two shared documents merge cleanly). autobyteus-87's branch (`bd19c8cbd4`) shares no changed file.
- `origin/personal` moved to `402992cdf6` (26 commits past the base); only `TEST-CATALOG.md` changed on both sides and a
  trial merge is clean. The base is not merged into this branch.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix.
- Reviewed root-cause classification: as in `design-spec.md` (the gate reads a last-event status as liveness; neither reporter says a failed run works again; the team's takes every `ERROR` as a failure).
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the shared lifecycle owner; the team reporter's own file).
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the reproduction failed 3 of 4 on the base code and passes 4 of 4 (IMP-01).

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
| `autobyteus-runtime` | Its application-tool e2e goes through the changed gate on a real host | — |
| `others` | Always; `tests/architecture` lists `team-run-service.ts` by path | — |

Unaffected areas:

- `ObservedRunLifecycleEvent` has one consumer, application orchestration (searched `observeAgentRunLifecycle`,
  `observeTeamRunLifecycle`), so no run stream, history, Org, collaboration or phone behavior changes:
  `streaming`, `run-history`, `orgs`, `collaboration`, `phone`, `conversation-view` (kind 4 names them).
- The new domain file sits in `runtime-management/` beside its event type and changes no availability, model list or
  install: `runtime-management`.
- No runtime backend, error classification, contract, stored shape or web code changes: every other group.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `observeTeamRunLifecycle`, `observeAgentRunLifecycle` | `git grep -l -E … -- autobyteus-server-ts/tests` | `agent-run-lifecycle-observation`, `team-run-service`, `application-agent-account-move`, `application-key-problem` |
| `requireLiveApplicationToolProducer`, refusal text `not currently attached` | same | `application-run-ownership-service`, `application-agent-tool-gateway` and the MCP route and native tool tests (they fake the gate's reader) |
| Binding `FAILED` / `RUN_FAILED` | `git grep -l -E 'RUN_FAILED\|"FAILED"' -- application test folders` | the `app-pages` conversation e2e files, `application-run-single-stop`, activity, conversation, continuation, store and terminal-transition units |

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

- Selected to run: IMP-01 to IMP-08

## Checks Run

Environment for all rows: Linux 7.0.0-48, Node 22.23.2, clean `env -i`, 2026-12-26. Evidence files are under
`evidence/implementation/`. Commits: `9d6efcf0d5` (the change), `afae71d2d9` (the constant moved to its domain file).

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

IMP-07's one module finding, disposition: the new `team-run-lifecycle-observer.ts` joins the existing file cycle group of
`autobyteus-server-ts/src` (437 files). It was moved out of `TeamRunService`, which is in that group, its edge back to the
root team run is type-only, and no folder pair is new. Accepted.

- Base merged this round: `No`

- Not run, and why:
  - Web tests of `app-pages` and `others`: no web file changed and they run no server code.
  - Server real-node files of `agent-runs`, `teams` and `others`: the reporters' only consumer is application
    orchestration; the changed import is covered by IMP-02 and IMP-05.
  - `app-pages` files that start no run (listing contract cut, owner actions and link trust, removed-never-started
    restart, required extensions).
  - Live-provider tests (Codex failure, Claude background task and other gated files), packaged desktop, macOS, Windows.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: server only; no rendered surface changes.

## Downstream Coverage Hints / Suggested Scenarios

- A Codex run whose connection drops and recovers mid-turn, then an application tool call (the Task's situation; the event
  form is covered by unit rows only, no live provider was used).
- A usage-limit or failed turn on Claude or Codex, then Continue, then a tool call.
- A single agent whose run's program ended after a failure, then a new message (UC-004's side path; not producible on the
  native runtime, unit only).
- A node updated with a binding already stored `FAILED` (UC-008).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks above are implementation-scoped. No live provider, no packaged desktop node and no macOS or Windows run.
