# API/E2E Coverage Investigation — autobyteus-790

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence
scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002, Approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec (required on every route): `design-spec.md` (SR-001, Ready)
- Supplemental Task Artifacts: `evidence/probe/windows-ipc-ordering-probe.mjs` (PRB-1), `evidence/diag-windows-desktop-start.yml`, `evidence/diag-hook.mjs`
- Design Review Report: `N/A — not applicable` (architecture review not selected, Small / Low)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (IR-001; code `1232d78433`, documents `aa15f2f287`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `N/A — not applicable` (direct low-risk route)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001 (direct API/E2E route), 2026-12-11
- Prior Investigation Reviewed: none (first round)
- Latest Authoritative Investigation: this file

All paths are relative to the ticket folder `tickets/in-progress/autobyteus-790-windows-start-failure/` unless absolute.

## Current Requirement And Design Basis

Since 1.5.9 the Windows desktop app never starts: the embedded server's shutdown owner sent its IPC `ready` with a
250 ms limit right before the synchronous Prisma migrations; on Windows the pipe confirms the send only in a later
event-loop phase than the overdue timer, so the server judged its IPC broken and exited 1 without a reason. The fix
(`autobyteus-server-ts/src/shutdown/server-process-shutdown.ts`) removes the limit from the readiness send (only a send
error fails the transport, logged as `Shutdown IPC readiness failed: <error>`) and moves a 250 ms bound to stop time
(`Shutdown IPC readiness unconfirmed after 250ms`, exit 1, `failed`). To prove: AC-001 (unit, Windows ordering),
AC-002 (the built Windows app on a Windows runner: (a) fresh install, two starts; (b) published 1.5.15 then the fixed
build over it on the same data), AC-003 (send error → one line, exit 1, `failed`), AC-004 (no callback → bounded stop,
exit 1), AC-005 (existing shutdown and shell tests unchanged). The handoff also asks for one quit on Windows: `complete`,
exit 0, no `Shutdown IPC readiness` line (UC-002 through the new readiness wait; the design's escalation trigger).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-005.
- Real-use scenarios added from investigating the implemented behavior:
  - UC-002: the user quits the app by closing its window on Windows (`window-all-closed` → `app.quit()` →
    `will-quit` → `WindowsServerManager.requestGracefulStop` → `ManagedBackendShutdownClient` sends `request`).
    Trigger used on the runner: `taskkill /PID <main>` without `/F`, which posts WM_CLOSE to the app's windows as
    closing them does.
  - UC-001 (b): the user's path is a second install over a failed one; the per-user NSIS installer keeps
    `%USERPROFILE%\.autobyteus` (data used as is: no first-run initialization, no new database, `.env` unchanged).
  - UC-003: the shell's end of the channel closes while the server starts (the shell crashed or was killed); the
    server's `ready` write gets EPIPE / `ERR_IPC_CHANNEL_CLOSED`. Reproduced with the real built server by the parent
    closing its end right after spawn.
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): a server tolerating
  a shell of another version. The rejected clues (D: drive, Administrator, antivirus) are not causes (RUN-2).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 Windows start | Changed | RUN-2/RUN-4, PRB-1, IMP-01/02/06 | Unit ordering test (reused IMP-01/02) + the built Windows app on a runner, fresh and upgrade (WIN-01..03) |
| UC-002 shell stop request | Passing through (now through the readiness wait) | handoff Downstream hints | Real-process E2E on macOS (EIS-1) + a real quit on Windows (WIN-01..03) |
| UC-003 readiness send error | Changed (reason line) | AC-003 unit (IMP-02) | Real-process E2E (EIS-2), red on base |
| UC-004 no callback, stop bounded | Passing through | unit "bounds missing send flush callbacks" (IMP-02) | Reused IMP-02; no real trigger exists for a channel that never calls back |
| UC-005 macOS/Linux start | Passing through | macOS/Linux managers spawn without `ipc` (`runtime.send` undefined: the owner sends nothing) | The whole server E2E (every suite starts the server, no IPC) + the release run's Linux packaged-start checks (WIN-00) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `ServerProcessShutdown` readiness and stop bounds | unit file (15 cases) | real IPC pipe ordering on Windows | Windows runner |
| API / transport / contract | Yes | Node IPC between shell and server, `SHUTDOWN_WIRE` unchanged | pairing unit test; shell specs mock the child | no test drives the real wire with the real server | real-process E2E (EIS-1/2) |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | Yes (passing through) | Windows server manager + shutdown client against the changed server | IMP-03 (mocked child) | the packaged app on Windows | Windows runner, installed app |
| Process / lifecycle | Yes | start-up and stop of the embedded server process | unit + E2E | Windows event-loop ordering | Windows runner |
| Persisted-data transition | No (`Not Affected`) | existing data folder used as is | — | the user's upgrade over a failed 1.5.15 start | WIN-03 |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree / workspace: ticket worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-790-windows-start-failure`
  (not run in, OWN WORKTREE rule); validation clone `/private/tmp/api790/wt` (`git clone --no-local`, branch
  `codex/autobyteus-790-api-e2e` from `aa15f2f287`); diag branch sparse worktree `/private/tmp/api790/diag`.
- Project type and runtime stack: pnpm monorepo; Node 22 server (`autobyteus-server-ts`), Electron desktop shell
  (`autobyteus-web/electron`), NSIS Windows installer built by `.github/workflows/release-desktop.yml`.
- Project testing guideline path(s): `TESTING.md` (root); no closer `TESTING*.md` under `autobyteus-server-ts`.
- Conflicting, missing, or unclear project instructions: none. TESTING.md places the whole server unit and
  `test:integration` on implementation; they were not run there (load), so this round runs them (API-03/04).
- Changed build-input paths: `None` (`git diff --name-only de5fcf8d3b...aa15f2f287`: one server source file, its unit
  test, one doc, ticket files). No fresh-start build case.
- Required environment variables or secrets available: `N/A` (no provider keys needed; the runner uses the workflow's
  own `GITHUB_TOKEN` with `actions: read` to download the release run's artifact).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Choosing the path, Cheap gates and whole suites, Machine load | layers and suites | server source → whole server unit + `test:integration` (implementation), whole server E2E under `env -i` (API/E2E); guards for any change; one heavy run at a time, no wait loops |
| `RELEASE.md` Build-only release run | the Windows build | `pnpm release:test --ref <branch>` → `release-desktop.yml` workflow_dispatch, publishes nothing; artifact `windows-x64` |
| `AGENTS.md` | repo rules | test vault not needed |
| `autobyteus-web/electron/server/windowsServerManager.ts` | the real launch shape | `spawn(execPath, [dist/app.js, --port, N, --data-dir, D], stdio ignore,pipe,pipe,ipc)` |
| `autobyteus-web/electron/application/electronApplication.ts` | quit path | `window-all-closed` → `app.quit()` on win32; `will-quit` → `ApplicationShutdown` → `stopServer()` |
| `evidence/diag-windows-desktop-start.yml` | the designer's runner diagnostic | silent NSIS install `/S`, per-user `%LOCALAPPDATA%\Programs\AutoByteus`, logs at `%USERPROFILE%\.autobyteus\logs\app.log`, `server-data\logs\server.log` (both append) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server (local) | `/private/tmp/api790/wt` | `pnpm install --frozen-lockfile --offline`; `pnpm -C autobyteus-server-ts build` | test-owned temp data roots | `Server listening on` | the test's IPC `request` / SIGKILL fallback in `afterAll`; roots removed |
| Build-only release run | GitHub | `pnpm release:test --ref codex/autobyteus-790-windows-start-failure` | ~25 min, five targets | run conclusion | nothing published; the ticket branch on origin stays for delivery |
| Windows runner diagnostic | GitHub `diag/autobyteus-790-windows-start` | push the revised workflow | ephemeral `windows-latest` runners | `Server listening on` + `Server health check successful` | runner discarded; branch and runs are CLN-001 (Solution Designer) |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Server data roots for EIS-1/2 | `mkdtemp` + `.env` (`APP_ENV=test`), `builtServerLaunchEnvironment()` | test-owned, under `$TMPDIR` | removed in `afterAll` |
| 1.5.15 installer | published release asset, SHA-256 pinned (`719923a6…`) | downloaded only on the runner | runner discarded |
| Fixed installer | artifact `windows-x64` of run 48838638682, SHA-256 pinned in the workflow | downloaded only on the runner (and once locally to hash it) | local copy removed |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design spec), data used as is.
- Representative existing-data setup and required behavior: the data folder a failed published 1.5.15 start leaves
  (migrated database, generated `.env`), then the fixed build installed over it starts on it.
- Evidence planned: WIN-03 data-folder snapshots before/after (names, sizes, `.env` hash), no `Performing first-run
  initialization`, no `SQLite database … created`, `No pending migrations` on the fixed start.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/shutdown/server-process-shutdown.test.ts` "keeps starting when the ready confirmation arrives as an I/O completion after a long synchronous block" (new) | real timers, `fs.stat` completion, 400 ms block → no stop | AC-001, REQ-004 | Still Valid | red on base (IMP-01), green (IMP-02) | reuse |
| same file, "names the readiness failure in one error line and exits 1 …" ×2 (new) | callback error / throw → one line, `failed`, exit 1 | AC-003 | Still Valid | IMP-02 | reuse |
| same file, "bounds missing send flush callbacks" | no callback → stop exits 1 within 501 ms fake time | AC-004 | Still Valid | IMP-02 | reuse |
| same file, other cases incl. "pairs the separately packaged exact shutdown literals" | wire literals, barrier, cleanup bound, sweep | AC-005 | Still Valid | IMP-02 | reuse |
| `autobyteus-web/electron/server/__tests__/ManagedBackendShutdown.spec.ts`, `WindowsServerManagerShutdown.spec.ts`, `BaseServerManager.spec.ts` | shell client and Windows manager with a mocked child | AC-005 (UC-002) | Still Valid | IMP-03 | reuse |
| `autobyteus-server-ts/tests/e2e/shutdown/busy-run-stop-now.e2e.test.ts` | SIGTERM stop of a busy server (no IPC) | UC-002 (POSIX) | Still Valid | runs in the whole E2E | whole E2E (API-05) |
| Other server E2E suites (`startBuiltStudio`, fixtures) | start the built server without IPC | UC-005 | Still Valid | — | whole E2E (API-05) |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| R-IMP-01..06 | AC-001, AC-003, AC-004, AC-005 | unit, shell specs, typechecks, PRB-1 | Reused | IMP-01 … IMP-06 | ran on `1232d78433`; `git diff --name-only 1232d78433 aa15f2f287` touches only ticket files |
| API-01 | UC-001/002/003; AC-003, REQ-002/003; UC-002 through the readiness wait | real built server over the real IPC wire (macOS) | Durable | `env -i … pnpm -C autobyteus-server-ts exec vitest run tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts --no-watch`; red check with the base module built | no test drives the server's real IPC wire; the shell specs mock the child |
| API-02 | any change | web guards | Existing Test | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | TESTING.md: anything |
| API-03 | UC-001..005 regression | whole server unit suite | Existing Test | `pnpm -C autobyteus-server-ts exec vitest run tests/unit --no-watch` | TESTING.md (implementation's, not run there) |
| API-04 | UC-001..005 regression | whole `test:integration` | Existing Test | `pnpm -C autobyteus-server-ts test:integration` | same |
| API-05 | UC-002 (POSIX), UC-005 | whole server E2E | Existing Test | `env -i PATH HOME=<mktemp> TMPDIR pnpm test:e2e` | TESTING.md: API/E2E's for server source |
| API-06 | — | server typecheck with the new E2E file | Existing Test | `pnpm -C autobyteus-server-ts typecheck` | the new test file must not add test-file errors over the baseline |
| WIN-00 | AC-002 build input; UC-005 (Linux packaged start) | the five desktop builds | Journey | `pnpm release:test --ref codex/autobyteus-790-windows-start-failure` → run 48838638682 | the Windows installer of the exact commit |
| WIN-01 | AC-002 (a), UC-001, UC-002 | installed Windows app | Journey | diag workflow job `a-fresh`: install, start (listening), quit, second start on the same data, quit | the only proof on the affected platform |
| WIN-02 | AC-002 (a), UC-001, UC-002, REQ-001 | installed Windows app + IPC timing hook | Journey | job `a-fresh-hook`: as WIN-01 with `diag-hook.mjs` in the installed server | shows the confirmation's timing and that no 250 ms timer fires at start |
| WIN-03 | AC-002 (b), UC-001, UC-002 | installed Windows app, upgrade | Journey | job `b-upgrade`: published 1.5.15 install + start (exits), quit, fixed build over it, start (listening), quit | the user's path |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-01 (EIS-1, EIS-2) | `autobyteus-server-ts/tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` | The built server launched as the Windows shell launches it (stdio with `ipc`): EIS-1 ready → listening → `request` → `complete`, exit 0, no readiness line (UC-002 through the new readiness wait); EIS-2 the shell's end closed during start-up → exit 1 with exactly one `Shutdown IPC readiness failed: Error…` line (REQ-003; red on base). The Windows-only ordering stays with the unit test (macOS confirms first). |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan (When Applicable)

- Desktop framework / shell: Electron; per-user NSIS installer.
- Testing guideline, README, or development instructions used: TESTING.md (desktop-shell row: Electron main tests +
  an isolated desktop instance), RELEASE.md (build-only run), the designer's diagnostic workflow.
- Web-equivalent behavior: none changed.
- Shell-specific or lifecycle behavior: the embedded server's start and stop on Windows (IPC pipe ordering).
- Chosen validation approach and why: a Mac cannot run the Windows app; a GitHub `windows-latest` runner installs the
  installer the release workflow built from the exact commit, starts it, quits it by closing its windows, reads
  `app.log` / `server.log` (DEC-001, AC-002 verification intent).
- How the run avoids disturbing an already-running desktop application: nothing runs on the user's Mac; runners are
  ephemeral.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Whole `test:integration` (API-04) and whole server E2E (API-05) | The founder's decision in this conversation, 2026-12-11 ("you decide"), after asking what the suites add: macOS/Linux start the server without an IPC channel (`runtime.send` undefined, the owner sends nothing), and no other test constructs `ServerProcessShutdown` (implementation's search, rechecked: only the shutdown unit file and the shell specs), so neither suite can fail because of this change. Deviates from TESTING.md "Cheap gates and whole suites" (server source row) | Low | No | none; the whole server unit suite (API-03) had already started and ran |
| UC-004 with a real channel that never calls back | no real trigger produces a send without callback; the unit test proves the bound | Low | No | none |
| Windows on ARM, other Windows editions, the user's own machine | runner is x64 Windows Server; the cause is platform-wide (RUN-2) | Low | His own machine: Yes (after the release) | delivery / DEC-003 |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one E2E file added)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: test changes are commits on `codex/autobyteus-790-api-e2e` (from the ticket head `aa15f2f287`), a
  fast-forward of the ticket branch.
