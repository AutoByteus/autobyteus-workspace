# API/E2E Execution Coverage Report — autobyteus-790

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1, implementation handoff IR-001 (direct low-risk route), 2026-12-11
- Prior round reviewed: none
- Base merged since the prior round: `No` (`origin/personal` = `de5fcf8d3b`, the ticket's base, at 18:37)
- Deviations from the investigation's plan, and why:
  - API-04 (whole `test:integration`) and API-05 (whole server E2E) not run: the founder's decision in this
    conversation (2026-12-11), see the investigation's Not Tested table.
  - WIN-01/WIN-02 second starts were judged from the logs, not from the workflow's verdict: the helper read app.log
    from a stale line offset (the shell rewrites app.log at each app start) and reported `timeout`; the logs show
    both starts listening and healthy. Not rerun: the logs are the direct proof the verdict would only restate.
- Evidence folder: `/private/tmp/api790/wt/tickets/in-progress/autobyteus-790-windows-start-failure/evidence/api-e2e/`
  (committed on `codex/autobyteus-790-api-e2e`; the same path under the ticket folder once fast-forwarded)

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `aa15f2f287` (+ the new E2E file, `6dc0a3e379`, test-only) | macOS arm64 (Darwin 25.5), load 15–85 | Node from PATH, built `autobyteus-server-ts/dist` in the clone `/private/tmp/api790/wt` | `env -i PATH HOME=<mktemp -d> TMPDIR` for E2E; test-owned temp data roots |
| ENV-2 | `aa15f2f287` | GitHub Actions (`windows-2022`, macOS, Linux runners) | `release-desktop.yml` build-only, run 48838638682 | `publish_release=false` |
| ENV-3 | `aa15f2f287` | GitHub `windows-latest`: Windows Server 2025 Datacenter 10.0.26100 x64, user `runneradmin`, fresh machine per job | installed fixed build, installer sha256 `51e6269f…aa34` (embedded server node v24.19.0, Electron 42.11.16) | per-user NSIS `/S`, default `%LOCALAPPDATA%\Programs\AutoByteus`, data `%USERPROFILE%\.autobyteus`; run 48842821394 |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-IMP-01 | AC-001, REQ-004 | unit | IMP-01 | — | Pass | (handoff) | (handoff) | ran on base source; still holds: test file unchanged since |
| R-IMP-02 | AC-001, AC-003, AC-004, AC-005 | unit, `tests/unit/shutdown` 32/32 | IMP-02 | — | Pass | (handoff) | (handoff) | `1232d78433`; `git diff --name-only 1232d78433 aa15f2f287` = ticket files only |
| R-IMP-03 | AC-005 (UC-002) | shell specs (mocked child) | IMP-03 | — | Pass | (handoff) | (handoff) | same |
| R-IMP-04/05 | — | both typechecks | IMP-04, IMP-05 | — | Pass | (handoff) | (handoff) | same; server typecheck rerun with the new test file as API-06 |
| R-IMP-06 | AC-001 | PRB-1 probe on the fixed module | IMP-06 | — | Pass | (handoff) | (handoff) | same |
| API-01 | UC-001, UC-002 (through the readiness wait), UC-003; AC-003, REQ-002, REQ-003 | built server over the real IPC wire, launched like `windowsServerManager.ts` | `env -i PATH HOME=<mktemp -d> TMPDIR pnpm -C autobyteus-server-ts exec vitest run tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts --no-watch`; red check: same with `server-process-shutdown.ts` from `de5fcf8d3b` built, then restored and rebuilt | ENV-1 | Pass | `API-01-embedded-ipc-e2e.log`, `API-01-red-on-base.log` | `✓ EIS-1 announces readiness, starts and listens, and a shell stop request ends it with complete and exit 0`; `✓ EIS-2 a channel the shell closes during start-up ends the server with exit 1 and one readiness failure line`; on base: `× EIS-2 …` `expected [] to have a length of 1 but got +0` and EIS-1 `✓` | EIS-2's line on macOS: `Shutdown IPC readiness failed: Error: write EPIPE` (3/3 runs) |
| API-02 | any change | web guards | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `API-02-guards.log` | `[guard:web-boundary] Passed.`, `[guard:localization-boundary] Passed.`, `[audit:localization-literals] Passed with zero unresolved findings.` | |
| API-03 | UC-001..005 regression | whole server unit suite | `pnpm -C autobyteus-server-ts exec vitest run tests/unit --no-watch` | ENV-1 (`6dc0a3e379`) | Pass | `API-03-server-unit-excerpt.log` | `Test Files  1099 passed \| 4 skipped (1103)`, `Tests  9243 passed \| 7 skipped (9250)` | implementation's suite, not run there |
| API-04 | — | whole `test:integration` | — | — | Not Tested | — | — | founder's decision (Round, Deviations) |
| API-05 | UC-002 POSIX, UC-005 | whole server E2E | — | — | Not Tested | — | — | founder's decision; UC-005 is covered by WIN-00's Linux packaged starts and API-03 |
| API-06 | — | server typecheck with the new E2E file | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 (`6dc0a3e379`) | Pass | `API-06-server-typecheck.log` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)` | the new file adds no error |
| WIN-00 | AC-002 build; UC-005 (Linux packaged server start) | the five desktop builds of the exact commit | `pnpm release:test --ref codex/autobyteus-790-windows-start-failure` | ENV-2 | Pass | `WIN-00-release-test-run.txt` | `run=48838638682 … sha=aa15f2f287… completed success`; `Build Windows x64: success` | the Linux jobs run `verify-packaged-server-startup.mjs` |
| WIN-01 | AC-002 (a); UC-001, UC-002 | installed Windows app, fresh data, two starts | job `a-fresh`: install fixed build; start; quit (taskkill without /F); start on the same data; quit | ENV-3 | Pass | `run-48842821394/README.txt`, `logs-a-fresh/summary.txt`, `logs-app.log`, `logs-server.log` | start 1: `START[a-fresh-start-1] outcome=listening after 22s`; quit 1: `mode=graceful … server_exit_code=0`; start 2: app.log l.136 `Server listening on 0.0.0.0:29695`, l.156 `Server health check successful, server is ready`; quit 2: l.319 `Server process exited with code 0` | job marked failed by the harness defect only (README) |
| WIN-02 | AC-002 (a), REQ-001; UC-001, UC-002 | same + IPC timing hook | job `a-fresh-hook` | ENV-3 | Pass | `logs-a-fresh-hook/autobyteus-790-diag.txt`, `summary.txt`, `logs-app.log` | `send callback after 5355 ms error=none` (start 1) and `send callback after 980 ms error=none` (start 2), no `a 250 ms timer fired`; quits: `send("…:complete") called`, `process.exit(0)` | both confirmations came later than the old 250 ms limit: the base code would have exited 1 on both starts |
| WIN-03 | AC-002 (b); UC-001, UC-002; data `Not Affected` | 1.5.15 then the fixed build over it, same data | job `b-upgrade` | ENV-3 | Pass | `logs-b-upgrade/summary.txt`, `logs-app.log`, `logs-server.log` | `START[b-1.5.15] outcome=exited` with `Server process exited with code 1`; `.env` sha256 `08210c27…` and `db\production.db` sha256 `5a7e1643…` equal before and after the fixed install; fixed start: no `first-run initialization`, l.42 `No pending migrations to apply.`, l.144 `Server listening on`, l.164 `Server health check successful`, l.1046 `Server process exited with code 0` | 5 health-check timeouts after the start, quit 14 s: FU-003 |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-Only / Accepted-Risk Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | R-IMP-01, R-IMP-02, R-IMP-06; WIN-02 (the real ordering: 5355 ms / 980 ms confirmations, no stop) | Proven | — |
| AC-002 (a) | Yes | WIN-00, WIN-01, WIN-02 | Proven | — |
| AC-002 (b) | Yes | WIN-00, WIN-03 | Proven | the user's own machine: only he can confirm after the release (delivery, DEC-003); the runner reproduces his failure line for line (RUN-2) |
| AC-003 | Yes | R-IMP-02; API-01 EIS-2 (real process, red on base) | Proven | — |
| AC-004 | No | R-IMP-02 | Proven | no real trigger for a send that never calls back |
| AC-005 | No | R-IMP-02, R-IMP-03, API-03; quit on Windows WIN-01..03 (`complete`, exit 0, no `Shutdown IPC` line: the design's escalation trigger did not fire) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 97% | all ACs; AC-002 on Windows | the user's own machine | his confirmation after release |
| Changed-boundary execution directness | 80% | 97% | WIN-02 measures the exact send/callback on Windows; API-01 real wire | — | — |
| Cross-boundary integration realism and mock gap | 80% | 96% | installed shell + server, real NSIS installer of the exact commit | runner is Windows Server, not Windows 11 | — (cause is platform-wide, RUN-2) |
| Environment, configuration, identity, and fixture fidelity | 70% | 95% | fresh and upgraded data folders, per-user install as the user | one machine image | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | EIS-2 (closed channel), AC-004 unit, quit ×5 on Windows | FU-003 unexplained once | — |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | the installed app reaches `running` and quits by window close | the window was not looked at (logs only) | — |
| Durable regression coverage quality and relevance | 90% | 92% | AC-001 unit (reproduces the ordering anywhere), EIS-1/2 E2E | no Windows start check in CI (FU-001) | FU-001 |

- Overall post-repository confidence: 76%
- Overall final confidence: 95% (simple average 95.3%)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no CI check starts the Windows app (FU-001); FU-003 seen once.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Project Desktop Validation` (installed app on a Windows runner) + `Lifecycle`
- Confidence gap it addresses: the bug exists only in Windows' pipe ordering; no Mac evidence can show it.
- Browser validation needed: No: no renderer change.

## Desktop Application Validation (When Applicable)

- Approach executed: build-only release run of the exact commit; its installer on three fresh `windows-latest`
  machines (fresh ×2 incl. timing hook, upgrade from published 1.5.15); quit by window close (taskkill without /F).
- Shell-specific / lifecycle cases: WIN-01..03.
- Effect on any already-running desktop application: `None` (nothing ran on the user's Mac).
- Behavior not directly proven: the app on Windows 11 desktops and on the user's machine (only he can confirm).

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: the data folder a failed published 1.5.15 start leaves (WIN-03).
- Approved transition followed without an unnecessary migration: `Yes` (`No pending migrations to apply.`, no
  first-run initialization, `.env` and database hashes unchanged by the install).
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the old construction-time bound
  is gone, not kept beside the new rule)
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` | Added | API-01 (EIS-1, EIS-2) | commit `6dc0a3e379` on `codex/autobyteus-790-api-e2e` |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The desktop shell (API-01) | the test process spawns the built server with the shell's spawn options and speaks `SHUTDOWN_WIRE` | the real shell runs in WIN-01..03 | none for the wire; macOS pipe ordering differs from Windows (that is WIN-*'s job) |
| A user closing the window (WIN-*) | `taskkill /PID <main>` without `/F` (WM_CLOSE) | no interactive desktop on the runner | the same Electron close path; not a mouse click |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Clone `/private/tmp/api790/wt`, diag worktree `/private/tmp/api790/diag`, `/private/tmp/api790/logs`, `/scripts` | Yes | kept until the branch is taken over; then remove (`git worktree remove /private/tmp/api790/diag`, `rm -rf /private/tmp/api790`) | pending hand-off |
| E2E data roots (`$TMPDIR/embedded-ipc-shutdown-*`, `eis2-show-*`) | Yes | removed by the test's `afterAll` / the script | removed |
| Local copy of the Windows installer | Yes | deleted after hashing | removed |
| Base-module swap in the clone (API-01 red check) | Yes | `git checkout --` the file, rebuilt `dist` | restored (`Shutdown IPC readiness unconfirmed` present in dist) |
| Ticket branch on origin `codex/autobyteus-790-windows-start-failure` | Yes (pushed for `release:test`) | kept for delivery | — |
| Diag branch commit `320e2712c9` and runs 48838638682 (build-only), 48842821394 (diag) | Yes | added to CLN-001 (Solution Designer) | open |
| Background processes and monitors | Yes | all ended (no task running at hand-off) | done |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-002 (b) on the user's own
  machine (Only The User Can Check, after the release; DEC-003)
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: follow-up FU-003 added (non-urgent). The diag runs add to CLN-001. Test changes and these documents are on
  `codex/autobyteus-790-api-e2e`, a fast-forward of the ticket branch.
