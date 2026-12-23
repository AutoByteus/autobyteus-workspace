# Implementation Handoff · autobyteus-153 · red-and-gated-tests

Branch `codex/red-and-gated-tests`, base origin/personal `9705dc1c2d` (unchanged at handoff). Code commits `7c20afa84e`, `0b6b57aca8`, `130c528580`, `1d1162f245` and `0d37f9639f`. Test code and two module documents only. S = `autobyteus-server-ts`, T = `tickets/in-progress/red-and-gated-tests`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Architecture review was selected by the standing user rule and passed (`ARCH-REV-002`, 10/10, no open finding). The same rule requires code review before merge, so this goes to `/code_reviewer` although Medium/Low alone would go direct.
- Requirements doc: `T/requirements-doc.md` (SR-001, Approved)
- Investigation notes: `T/investigation-notes.md`
- Solution revision record: `T/solution-revision-record.md`
- Design spec: `T/design-spec.md` (SR-003)
- Supplemental task artifacts: `T/solution-handoff.md`, `T/follow-ups.md` (FU-001–FU-004), `T/evidence/SD-01-trial.diff`, `SD-02-base.md`, `SD-03-outside-lookups.md`, `SD-04-results.md`, `AR-01-probe-fix.diff`
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report: `T/code-review-report.md` and `T/code-review-revision-record.md` (CRR-001, Local Fix: CR-001, CR-002). Earlier, after the architecture handoff the Solution Designer sent a message (not a file) listing five leftovers to remove; all five are listed under Removals below.

## Current Implementation Summary

- `7c20afa84e`: `SD-01-trial.diff`, then `AR-01-probe-fix.diff`, applied unchanged (IMP-01: 44 files, +340/−241).
- `0b6b57aca8`: leftover removals in 8 of those files (+31/−33). No assertion, limit value or production file changes.
- `130c528580`: the review fix, CR-001 (four unused items) and CR-002 (the timing suite's header).
- `1d1162f245`: four more unused items of the same kind, found while fixing CR-001. `130c528580` and this together: 6 files, +13/−15.
- `0d37f9639f`: `search-memory-owners` no longer depends on the length of `TMPDIR` (below). It is one file beyond the design's 44.
- Total against base: 45 files, +387/−290, no file under `src/`.

- Implementation cycle: `Rework`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-001–SR-003
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E / delivery revision IDs: N/A
- Triggering finding IDs: CR-001, CR-002

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: `T/design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 45 files (the design's 44 and one test file), all test code except two module documents; no production file, contract, stored data, security or deployment surface.
- Selected route: `Code Review` (standing user rule)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | `pnpm test:integration` passes | `team-agent-tools-mcp-lifecycle.integration`: the stand-in answers `processAccount: () => null` | IMP-06 |
| UC-002 | Tests behind scripted gates pass | `memberStreamPath` in `S/tests/e2e/helpers/agent-stream-frames.ts`; `AgyRuntimeErrorFixture.connect()` returns `agentFrames`; the other repairs of design §2 | SD-04 runs 4, 7; IMP-05 |
| UC-003 | Root-only and missing-program failures pass | `withoutComputersFolder`, EC-04 file in place, `maxBuffer`, `node:sqlite` | IMP-08, IMP-05, SD-04 run 8. The two E17 cases stay red as root and pass as `nobody` (design review, DEC-004) |
| UC-004 | A started server is an ordinary computer's node | `builtTestServerProcessEnvironment` in `test-support/live-e2e/test-runtime-bootstrap.mjs`, used by `startBuiltTestServer` and `builtServerLaunchEnvironment` | SD-04 runs 4, 8; IMP-05 |
| UC-005 | Prisma's version service is not asked | `CHECKPOINT_DISABLE=1` in the same place and in `prisma-global-setup.ts` | SD-03 |
| UC-006 | Live suites unchanged | Same starters; their own code changes only by `isLoopbackHost` | Typecheck only (IMP-02); not run |
| UC-007 | TPS probe and shutdown suite pass | `token-meter-tps-probe.mjs`, `busy-run-stop-now-fixture.mjs` | SD-04 runs 8–10 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `test-support/live-e2e/test-runtime-bootstrap.mjs` (+ `.d.mts`), `test-support/test-vault/live-server-vault.ts`
- `S/tests/e2e/helpers/`: `built-server-launch-credential.ts`, `agent-stream-frames.ts`, `agy-runtime-error-fixture.ts`, `collaboration-root-harness.ts`, `built-studio-roots.ts`, `native-runtime-live-harness.ts`
- `S/tests/fixtures/`, `S/tests/setup/prisma-global-setup.ts`, `S/tests/unit/computers/`
- `S/docs/modules/credential_proxy.md`, `deepseek_harness_runtime.md`

## Removals (evidence: IMP-07)

The Solution Designer's five. None had a reader:

1. `episodic-catalog`: `expectedEntry`'s parameter `recordedStart`.
2. `controlled-org-publication-http`: `send`'s parameter `extra` and its spread.
3. `collaboration-root-harness.ts`: the field `thrown` of `mcpCall`'s result.
4. `read-file-large-built-server`: `ModelRequest.at` and `.lastUser`. `textOf` stays.
5. `agy-runtime-error-fixture.ts`: `Run.address`, and the two writes of it in `controlled-org-publication-http`. The evidence JSON that suite saves holds `run` without it now.

Found by me, same kind, in edited files:

6. `read-file-large-built-server`: `Session.output`, never called. The local `output` stays.
7. `on-demand-stored-models-startup`: `Chat.at`.
8. `episodic-catalog`: the `text` that `catalogUntil` returned, and the local that only fed it.
9. Four wait limits that no call passes, each value unchanged and now written where it is used: `waitConnected` (30 s), `tracesOf` (6 lines), `settled` (120 s), the inner `until` of `agy-interrupt-resend-transport` (20 s). This is my reading of Core Principle 17 ("options with only one value still in use"); the designer did not list these four.

Review fix (`130c528580`, CRR-001):

10. CR-001: the getter `runningRuns`; the limit of `openRun`'s `until` (20 s, written in place) and the `from` of `replyText`; the returned key `containers` of the fake Docker.
11. CR-002: the header of `history-list-read-timing` now says what it measures: the web's two list reads without and with many delegated runs, which those reads no longer carry; no time limit is asserted.

Same kind, not listed by the review (`1d1162f245`; evidence IMP-12):

12. `collaboration-root-harness.ts`: the parameter `mentions` of `calls`, passed by none of its calls.
13. `agy-interrupt-resend-transport`: the returned key `runId` of `openRun`.
14. `runtime-switch-members-extended`: the returned keys `requests` (the recorder) and `messages` (`attempt`).

## Repair Outside The Review's Findings (`0d37f9639f`, evidence IMP-13)

Please check this one as new code: it is in neither CR-001/CR-002 nor the design's 44 files.

- **Found by:** my rerun after the review fix (IMP-11): `search-memory-owners` OW-01 failed.
- **Cause, not from this ticket:** it expects a shortened agent folder name, which needs a definition ID over 255 bytes. The application agent's ID holds its package path in hex, so under a short `TMPDIR` it is too short. It fails the same way on the base's test files; under `TMPDIR=/tmp`, the default in TESTING.md's commands, all three of its cases fail.
- **Why in this ticket:** it is behind `RUN_AGY_FAILURE_E2E`, so AC-002 did not hold under `/tmp`, and REQ-009 covers a failure found by an acceptance run with a small, clear cause.
- **Repair:** the test puts its package in a folder long enough on any computer, and takes the application's folder from the builder's return value. No assertion changes. 3 of 3 pass with `/tmp` and with my scratch `TMPDIR`.

## Important Assumptions

- SD-04's recorded runs were made with the built server of the same source; I relied on their table, not their logs.
- SD-04 run 7 passed `search-memory-owners`, so its `TMPDIR` was at least 22 bytes long.

## Known Risks

- **The 107-file Antigravity run was not repeated after the removals** (code review accepted this for `0b6b57aca8`), although three changed helpers are shared by many of those files. Grounds: the typecheck error list is the same with and without them (IMP-07), no untyped read of a dropped field, no matcher takes a whole `Run`, and the default values are unchanged. SD-04 run 7 is taken to stand.
- No recorded run of the whole Antigravity set used `TMPDIR=/tmp`. I searched for other assertions on a shortened folder name and found none; other length dependence is not ruled out.
- Live suites were not run. On an image host they now start ordinary nodes (design, Risks).
- C14-01 finds two web queries by constant name (design, Risks).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: cleanup of tests.
- Reviewed root-cause classification: Local Implementation Defect per test.
- Reviewed refactor decision: `No Refactor Needed` beyond one owner each for the started server's environment and the member stream address.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the applied change is the reviewed one (IMP-01).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (Removals; design §5). My first claim here was wrong: the review found four items my two scans could not see (accessors, functions handed out on an object, a returned key masked by a local of the same name). Checked now with a type-aware scan that was first made to find those four on the old code, plus the compiler's unused-name check. Its remaining leads are traced in IMP-12. It does not cover the six changed `.mjs` files, which have only the compiler check.
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Source-file size guardrails: `Yes` (no source implementation file changed)

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design, Task Design Health Assessment). Implementation follows it: `Yes`.

## Environment Or Dependency Notes

- AutoByteus image host, as root, Linux aarch64, Node v22.23.5, pnpm 10.28.2. Every run under `env -i` with a scratch HOME and a 19-byte scratch `TMPDIR` (IMP-13 also used others), one server test run at a time.
- Built-server suites used the server `dist/` built on 2026-12-23; no file under `S/src` is newer.
- Untracked `dist/` folders are not committed.

## Test Impact Plan

Written on `d0348be661` before the change; rows marked (removals) were added with `0b6b57aca8`.

Picked groups: every group with a changed test, and the groups the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `teams`, `computers`, `build-release`, `migrations` | Changed tests (integration case, root-only failures, package contents, stored names) | — |
| `antigravity-runtime`, `orgs`, `agent-runs`, `llm-providers`, `runtime-switch` | The member-stream suites and the other suites of the Antigravity gate | — |
| `background-tasks`, `autobyteus-runtime`, `run-history`, `deepseek-runtime`, `agent-tools`, `collaboration`, `token-usage` | Out-of-date expectations behind their gates, and the TPS probe | — |
| `memory`, `restart-resume`, `runtime-management` | EC-04, one harness caller, the suite that drops its own preload | — |
| Every group with tests built on the changed helpers: `tests/e2e/helpers/`, `test-support/live-e2e`, `test-support/test-vault`, the scripted `agy` fixture | Shared test infrastructure. It reaches far (156 files name the scripted `agy`, 84 the built-server bootstrap) | 7 |
| `others` | Every ticket; it also holds `test-support/` and `tests/unit/e2e-helpers/` | — |

Unaffected areas:

- No web source, web test or contract change; one web probe changes and is picked with `token-usage`: web unit groups, stream contracts, phone, iOS, Android, desktop shell.
- No change under `src/`, `autobyteus-ts/` or a build input: `autobyteus-ts` groups.

Search, over all tracked tests, gated files included:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `builtServerLaunchEnvironment` (now also sets `NODE_OPTIONS`, `CHECKPOINT_DISABLE`) | `git grep -lE 'builtServerLaunchEnvironment\('` | 51 files |
| `startBuiltTestServer` (same) | `git grep -lE 'startBuiltTestServer\('` | 73 files |
| Suites with their own `NODE_OPTIONS`, which must be kept | `git grep -l NODE_OPTIONS` on `S/tests`, each start path read | All start through `startBuiltTestServer` or `startBuiltStudio`, which pass them on; `EngineTestNode` included |
| `AgyRuntimeErrorFixture` (`projected` removed, `agentFrames` added) | `git grep -l AgyRuntimeErrorFixture` | `agy-failure-transport`, `controlled-org-publication-http`; both in the diff |
| `projected(`, `contentDeltas`, `rowsIn` | `git grep -lE` | Users are in the diff; the migration test's `projected(` is its own function |
| `LiveServerVaultTarget`, the value of `initializeLiveServerVault` | `git grep` | No user outside the module |
| `conversationOf` (loses its `address` argument) | `git grep -lE 'conversationOf\('` | 32 files; callers that pass it are in the two diffs, and the typecheck gate shows any other |
| (removals) `Run.address`, `thrown` | `tsc` with and without; `grep` for untyped reads and whole-`Run` matchers over the 72 fixture users | No reader |
| (review fix) `calls` without `mentions` | `git grep` for `.calls(` among the harness users | 17 suites; all rerun in IMP-11 |
| (review fix) `runningRuns`, `containers`, `runId`, `requests`, `messages`, `replyText(from)` | the type-aware scan, `tsc` | Each used only in its own file, or, for the fake Docker, in `tests/unit/computers` |
| (removals) `waitConnected` without its limit | `git grep` for calls and bare references | No call passes a limit, no bare callback; `team-stream-clients-wait-for-connected` reads suite sources for the call |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `team-agent-tools-mcp-lifecycle.integration` | teams | Needs Update | UC-001, AC-001 | Stand-in backend lacks `processAccount` |
| `agy-failure-transport`, `agy-interrupt-resend-transport`, `agy-native-image-multi-artifact-preview` | antigravity-runtime | Needs Update | UC-002, AC-002 | A member's turn is on its own stream |
| `stop-nothing-to-stop`, `controlled-org-publication-http`, `lost-session-renewal-built-server`, `runtime-switch-members-extended`, `on-demand-stored-models-startup` | agent-runs, orgs, runtime-switch, llm-providers | Needs Update | UC-002, AC-002 | Same cause |
| `background-task-status-count`, `native-application-tool-search`, `history-list-read-timing`, `deepseek-harness-standalone-host`, `read-file-large-built-server`, `collaboration-prompt-wording`, `token-meter-tps-transport` and its probe | background-tasks, autobyteus-runtime, run-history, deepseek-runtime, agent-tools, collaboration, token-usage | Needs Update | UC-002, UC-007, AC-002, AC-003 | Out-of-date expectation or stand-in |
| `computer-kept`, `computer-agent-kept`, `episodic-catalog`, `server-package-contents`, `node-vocabulary-stored-names-startup` | computers, memory, build-release, migrations | Needs Update | UC-003, AC-004, AC-008 | Failures of this computer only |
| `runtime-account-switch-restart-built-server` | runtime-management | Needs Update | UC-004, AC-005 | The starter gives the preload now |
| `hand-started-run-refusal`, `daily-assistant-collaborator`, `delegation-runtime-choice`, `delegation-forest-restore` | agent-runs, collaboration, restart-resume | Needs Update | REQ-008 | Argument dropped from a helper (AR-001); nothing else |
| `search-memory-owners` | memory | Needs Update | UC-002, REQ-009, AC-002 | Depended on the length of `TMPDIR` |
| `team-stream-clients-wait-for-connected` (removals) | others | Still Valid | UC-002 | Reads the suites' sources for `waitConnected(` |
| `read-file-large-built-server`, `agy-interrupt-resend-transport`, `tests/unit/computers` (review fix) | agent-tools, antigravity-runtime, computers | Still Valid | CR-001 | Only unused items removed; rerun |
| The 17 suites that call `calls` (review fix) | agent-definitions, agent-runs, collaboration, memory, orgs, projects, restart-resume, run-history, teams, user-files | Still Valid | — | The argument they never passed is gone; rerun |
| Other users of the changed helpers | as above | Still Valid | UC-006, AC-005 | They keep their code; run behind their gates where no live provider is needed |

- Selected to run: IMP-01 to IMP-14, with the recorded runs reused below.

## Checks Run

Evidence files are in `T/evidence/`; full logs stayed in `/tmp/i153-BcK1/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Base plus the two diffs in a temporary index, compared with the commit | `7c20afa84e` | as above | the whole change | AC-007 | Pass | `IMP-01-applied-change.txt` | `files that differ from 7c20afa84e outside tickets/: 0` |
| IMP-02 | Server and web `typecheck` | server `0b6b57aca8`, web `7c20afa84e` (no web file changed since) | as above | all TypeScript | AC-007 | Pass | `IMP-02-typechecks.log` | `test-file errors: 773 in 265 files (baseline 773 in 265 files)`, production 0; web 85 in 35, production 0 |
| IMP-03 | Licensing, artifact hygiene, test catalog, secret gate, module cycles, web guards | `0b6b57aca8`; web guards `7c20afa84e` | as above | the diff | — | Pass | `IMP-03-gates.log` | `secret gate: PASS`, `no new reciprocal folder pair` |
| IMP-04 | Group `others`: server, web, conversation order, native input history, scripts, `autobyteus-ts` | `7c20afa84e`; the web timeout rerun alone on `0b6b57aca8` | as above | whole-code-base checks | — | Fail (2 known, not from this change) | `IMP-04-others-group.log` | See below |
| IMP-05 | Nine suites that exercise the removals, scripted gates and `RUN_READ_FILE_E2E=1` | `0b6b57aca8` | as above | the 8 files of the removals | UC-002, UC-004, AC-002 | Pass | `IMP-05-suites-after-removals.log` | `57 passed \| 1 skipped` (the browser case) |
| IMP-06 | `pnpm -C autobyteus-server-ts test:integration --maxWorkers=2` | `0b6b57aca8` | as above | server integration | UC-001, AC-001 | Pass | `IMP-06-integration.log` | `621 passed \| 73 skipped`, 0 failed; `processAccount is not a function` 0 times |
| IMP-07 | `tsc --noUnusedLocals` with and without the removals; searches | `0b6b57aca8` against `7c20afa84e` | as above | the removals | REQ-007 | Pass | `IMP-07-removals.txt` | `before: 773; after: 773; lines that differ: 0` |
| IMP-08 | Server `tests/architecture`, `unit/e2e-helpers`, `unit/setup`, `unit/computers` and the server folders of `others`, rerun because several of these read other tests' sources | `0b6b57aca8` | as above, server built | those folders and the sources they read | UC-003, AC-004 | Fail (NAS-86 only) | `IMP-08-scan-and-helper-tests.log` | `378 passed (379)`; the one failure is NAS-86 |
| IMP-09 | Server typecheck and the gates | `0d37f9639f` | as above | all server TypeScript, the diff | AC-007 | Pass | `IMP-09-typecheck-and-gates.log` | `test-file errors: 773 in 265 files (baseline 773 in 265 files)`, production 0; `secret gate: PASS` |
| IMP-10 | The suites code review named, and `unit/e2e-helpers` | `130c528580` | as above | CR-001 files | CR-001 | Pass | `IMP-10-review-suites.log` | `237 passed (237)` |
| IMP-11 | The 17 suites that call the harness `calls`, the two edited suites, `unit/e2e-helpers` | `1d1162f245` | as above | the four further removals | AC-002 | Fail (OW-01; repaired, IMP-13) | `IMP-11-suites-after-review-fix.log` | `1 failed \| 153 passed \| 2 skipped` |
| IMP-12 | Type-aware scan for unread members and keys, never-passed parameters, unused exports | `1d1162f245`, before state `81077cc7d5` | as above | the changed TypeScript files | REQ-007 | Pass | `IMP-12-unused-scan.txt` | before: the four CR-001 items are listed; head: no `param` lead, ten `key` leads traced |
| IMP-13 | `search-memory-owners` under short, long and `/tmp` temporary folders, before and after the repair | base files, `1d1162f245`, `0d37f9639f` | as above | that suite | AC-002 | Pass | `IMP-13-owner-names-short-tmpdir.log` | repaired, `TMPDIR=/tmp`: `3 passed (3)` |
| IMP-14 | `tests/architecture`, `unit/e2e-helpers`, server `integration/others` | `0d37f9639f` | as above, server built | those folders and the sources they read | AC-004 | Fail (NAS-86 only) | `IMP-14-final-scan-and-helper-tests.log` | `127 passed (128)` |

The failures that stand:

- `node-access-boundaries`, NAS-86 (IMP-04, IMP-08, IMP-14): fails on `personal`, already recorded (autobyteus-910 FU-910-06, autobyteus-49 FU-002).
- `test:native-input-history` does not load: it imports a module that base `9705dc1c2d` does not have (neither the test nor web source is changed here). Already tracked as autobyteus-827.
- The third failure, `demoImportBoundary` `Test timed out in 5000ms`, was load from my own parallel check runs: alone it passes in 0.8 s.

Reused, not rerun (recorded in `SD-04-results.md` and the design review's Design Walk):

| Recorded Run | Covers | Why it stands |
| --- | --- | --- |
| SD-04 runs 4–6, 8 | Gated suites and every suite that starts a built server without a live gate (AC-005, AC-008) | The removals change no runtime behavior (IMP-07); changed suites rerun in IMP-05 |
| SD-04 run 7 | 107 files behind `RUN_AGY_FAILURE_E2E` (AC-002) | Same; see Known Risks. Edited files rerun in IMP-10, IMP-11 and IMP-13 |
| SD-04 runs 9, 10 | Token meter suite and probe (AC-003) | Untouched by the removals |
| SD-04 runs 12–14 | The AR-01 suites | Same as runs 4–8 |
| SD-03 | Outside lookups (AC-006) | The starters are unchanged since |
| Design review, Design Walk | Root-only cases as `nobody` | `computer-kept` and `computer-agent-kept` use the harness that lost an unused key, `episodic-catalog` had removals; all were rerun as root (IMP-05, IMP-10, IMP-11), not as `nobody` |

SD-04 run 1 (full integration, on `0b243f0d3e`) is not reused: autobyteus-49 changed `src/` after it. IMP-06 replaces it.

- Base merged this round: `No`
- Not run, and why: live suites (provider keys, not this ticket's change); the Antigravity run, the built-server set and the token meter after the removals (reused, above).

## Frontend Rendered-Result Check

`Not Applicable`: no rendered frontend changes. The one web file is a test probe.

## Downstream Coverage Hints / Suggested Scenarios

- A live built-server suite with its gate and the vault on an image host (UC-006). Reason: people run these, and every started server now gets the preload; no recorded run has done it.
- The Antigravity-gated set with `TMPDIR=/tmp` on Linux. Reason: TESTING.md's commands fall back to it, one file failed only there, and no recorded run of the whole set used it.
- A scripted-gate suite on an ordinary computer (for example a developer's Mac). Reason: the team runs tests there, and every recorded run was on an image host.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Executable validation after code review is owned by `api_e2e_engineer`.
