# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-790-windows-start-failure`
- Request / ticket: Project Task `autobyteus-790`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-790-windows-start-failure`
- Repository mode: `Git`
- Task worktree / branch: the root above, `codex/autobyteus-790-windows-start-failure`
- Resolved base remote / branch / revision: `origin/personal` @ `de5fcf8d3b` (fetched 2026-12-11)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created
- Bootstrap blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; file and date): `references/requirements-engineering.md`,
  `references/finding-the-cause.md`, `references/ticket-scope.md` (2026-12-11); design gate:
  `references/design-principles.md`, `references/project-documents.md`, `references/handoff.md`, `DESIGN.md` (2026-12-11)
- Investigation status: cause proven (Reproduced on native x64 Windows, Measured, control run); requirements approved SR-001

## Initial Request And Clarifications

- Original request: the Task text (founder's voice transcript, 2026-12-11) and the user's `app.log` (Task context file).
- The founder's direction on testing: a Windows VM on his Mac if that works; otherwise say so and he finds a Windows
  machine. A one-off GitHub Actions Windows run is offered by the Task "if the team thinks it helps".
- The founder asks the user for the server's own logs; the user is never contacted by an agent.

## Source Log

| ID | Date | Source Type | Exact Source / Command | Why Consulted | Relevant Finding |
| --- | --- | --- | --- | --- | --- |
| SRC-001 | 2026-12-11 | Runtime | The user's `app.log` (Task context file, 64 lines) | The failure | Win32, stable 1.5.15; install dir `D:\Users\Administrator\AppData\Local\Programs\AutoByteus`, data dir `C:\Users\Administrator\.autobyteus\server-data`; `.env` with 2 values exists; 27 migrations, none pending (an existing, already migrated database); "Starting a sqlite pool with 13 connections" at 10.950, "Server process exited with code 1" at 10.984; no platform-fatal line, no other server line after the pool |
| SRC-002 | 2026-12-11 | Code | `git show v1.5.15:autobyteus-server-ts/src/server-runtime.ts`, `src/app.ts` | Which paths exit 1 | Every start-up step after logging set-up is in try/catch; each failure calls `fatal()`: `logger.error(summary)` then `exitWithEmbeddedServerPlatformFatal` (one JSON line on stderr, then `process.exit(1)`). `app.ts` wraps `startServer()` the same way. No other `process.exit(1)` on the server's start-up path (grep of `process.exit(` in `autobyteus-server-ts/src`) |
| SRC-003 | 2026-12-11 | Code | `v1.5.15:.../src/startup/embedded-server-platform-fatal.ts` | Why the fatal line can be missing | Writes with `fs.writeSync(process.stderr.fd, line)` inside `try { } catch { }` that swallows any error, then exits |
| SRC-004 | 2026-12-11 | Code | `v1.5.15:.../src/logging/runtime-logger-bootstrap.ts` | Where the reason is written | Console output goes to `process.stdout`/`stderr` (stream) AND, with `fs.writeSync`, to `<data>/logs/server.log` opened in append mode. So the user's `C:\Users\Administrator\.autobyteus\server-data\logs\server.log` should hold the reason of every failed start |
| SRC-005 | 2026-12-11 | Code | `v1.5.15:autobyteus-web/electron/logger.ts` (`initLogStream`, flag `'w'`), `electron/appDataPaths.ts` | What the user's `app.log` covers | `app.log` (`%USERPROFILE%\.autobyteus\logs\app.log`) is truncated at every launch: it shows only the latest attempt. `server.log` keeps all attempts |
| SRC-006 | 2026-12-11 | Code | `v1.5.15:autobyteus-web/electron/server/baseServerManager.ts` `setupProcessHandlers`, `serverOutputLogging.ts` | Is a received fatal line dropped by the shell? | No: every complete line is logged, also after `exit`. A fatal line the shell received would be in `app.log`. So the server did not deliver it |
| SRC-007 | 2026-12-11 | Code | `v1.5.15:autobyteus-server-ts/src/startup/migrations.ts:215-238` | The "Unable to resolve Prisma engine override paths" line | A `logger.warn` (stderr, so the shell labels it ERROR) when no bundled/cached engine pair is found; the Prisma CLI then uses its default resolution, and the migrations succeeded. Harmless for this failure unless the runner shows otherwise |
| SRC-008 | 2026-12-11 | Code | `autobyteus-web/build/scripts/build.ts` nsis block | How the user got a D: path | NSIS assisted installer, per-user, `allowToChangeInstallationDirectory: true`; the default is `%LOCALAPPDATA%\Programs\AutoByteus`. A default path on D: means his `%LOCALAPPDATA%` is on D: while `%USERPROFILE%` (`os.homedir()`) is on C:, or he chose that folder |
| SRC-009 | 2026-12-11 | Command | `gh release view v1.5.15 / v1.5.16-beta.4 --json assets` | Installer identity | `AutoByteus_personal_windows-1.5.15.exe` 275,147,667 B sha256 `719923a6…e55e`; `AutoByteus_personal_windows-1.5.16-beta.4.exe` 274,980,417 B sha256 `fdecfbae…2e7e` |

## Runtime, Probe, Or Reproduction Findings

| ID | Method / Command | Scenario | Observation | Established | Artifact |
| --- | --- | --- | --- | --- | --- |
| RUN-1 | GitHub Actions run `48830628625` on throwaway branch `diag/autobyteus-790-windows-start` | Same matrix as below | Cancelled by me after ~2 min of the install step, wrongly judged stuck (the installers finish in ~2–3 min). Gave machine facts only: Windows Server 2025 Datacenter 10.0.26100, user `runneradmin`, Defender service on, real-time protection off; both installers' size and SHA-256 equal the release assets | Measured | `evidence/run-48830628625/run.log` |
| RUN-2 | Run `48831179244` (branch head `65ce2f46ee`; workflow copy `evidence/diag-windows-desktop-start.yml`) | Published installers 1.5.15 and 1.5.16-beta.4 (SHA-256 checked), silent per-user install to the default folder and to `D:\Users\Administrator\AppData\Local\Programs\AutoByteus` (`/D=`), data on C:, fresh data folder, one app start | **All four fail like the user's**: migrations applied (27), "prisma:info Starting a sqlite pool with 5 connections", then 25–40 ms later "Server process exited with code 1" and "exited before health was available"; no platform-fatal line in `app.log`, and `server.log` also ends at the pool line. The "Unable to resolve Prisma engine override paths" line appears here too | **Reproduced** (native x64 Windows) | `evidence/run-48831179244/logs-*/` |
| RUN-3 | Run `48832397311` (head `85eec43961`): the same, default folder, with `evidence/diag-hook.mjs` prepended to the installed `dist/app.js` (temporary, runner only) | 1.5.15 and 1.5.16-beta.4 | Both: `process.exit(1)` called from `dist/shutdown/server-process-shutdown.js:94` (the shutdown owner's `this.runtime.exit(code)`), not from a start-up failure; no fatal line was ever written | Reproduced | `evidence/run-48832397311/` |
| RUN-4 | Run `48833898422` (head `57a04fb731`): hook extended to time `process.send` callbacks and 250 ms timers; one job with only the 250 ms literal raised to 60000 in the installed `server-process-shutdown.js`; published 1.5.14, 1.5.9, 1.5.8 unmodified | 1.5.15 as published: "ready" sent 17:17:53.203; "a 250 ms timer fired after 4213 ms"; "send callback after 4214 ms error=none"; then "failed" sent, `process.exit(1)`. **1.5.15 with the limit raised: listening** (callback after 4474 ms). **1.5.8: listening. 1.5.9 and 1.5.14: exit 1** | **Measured + control** | `evidence/run-48833898422/` |
| PRB-1 | `node evidence/probe/windows-ipc-ordering-probe.mjs <main checkout dist/shutdown/server-process-shutdown.js> <ms>` (macOS, the real built module; its source is unchanged since 2026-10-30, `git log` on the file) | Fake IPC confirms "ready" through `fs.stat` (an I/O completion, as a Windows pipe does); synchronous block before the first await | 100 ms: requested=false; 400 ms: requested=true, exit(1) | Reproduced (any OS) | `evidence/probe/probe-on-current-code.txt` |

- Temporary diagnostics: the hook and the raised limit were applied only to installed copies on GitHub runners
  (throwaway branch `diag/autobyteus-790-windows-start`, never merged); nothing in product code. The branch is deleted
  at the end of the ticket (after AC-002 reuses the workflow).
- Reproduction for implementation to start from: PRB-1 (as a unit test: REQ-004).

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| UNK-001 | Unknown | The failing step | Names the cause | Resolved by RUN-3/RUN-4: the shutdown owner's self-requested stop | Closed |
| UNK-002 | Unknown | Why the fatal line never reached the shell | — | Resolved: there was no fatal line; the exit was a silent shutdown path (REQ-003 adds a reason line) | Closed |
| UNK-003 | Unknown | The user's Windows edition, antivirus, and whether 1.5.14 ever started | Clues only | Not needed for the cause: the failure needs none of them (RUN-2), and published 1.5.14 fails the same way (RUN-4). His `server.log`, if it arrives, should end at the pool line like RUN-2 | Closed for the cause |

## Cause (established)

`ServerProcessShutdown`'s constructor sends `SHUTDOWN_WIRE.ready` and gives the send 250 ms
(`autobyteus-server-ts/src/shutdown/server-process-shutdown.ts:46-48` → `send()` at `:90-96`). The constructor runs in
`startConfiguredServer` (`src/server-runtime.ts:47`) right before `runMigrations()` (`:112`), which runs the
Prisma CLI with `execFileSync` (`src/startup/migrations.ts` `runPrismaCommand`) and blocks the event loop for 0.8 s
(nothing to apply, the user's log) to ~10–12 s (fresh install, RUN-2). The first await after that is
`shutdown.stage(initializePrisma)` (`server-runtime.ts:149`). In the next event-loop turn the overdue timer fires
in the timers phase. On Windows the pipe write's completion is delivered later (poll phase), so the timer wins:
`.catch` sets `transportFailed` and calls `request()` (`:46-48`), `requested=true`; the stage's checkpoint after the
pool opens throws `StartupCancelled`; the start-up catch returns silently on it (`server-runtime.ts:278`, in
`initializeConfiguredServer`); `request()` cleans up, sweeps, and because `transportFailed` sets `code = 1` (`:74`,
no log line), sends "failed" and exits 1. On macOS/Linux the confirmation of a pipe write that completes at once is
delivered before the timers phase, so it never failed there (the founder's app; RUN-4 shows the callback itself is
error-free on Windows, only late).

Introduced in 1.5.9 (first stable containing `f34ad8749f`/`54bd74c837`, 2026-10-24; `git tag --contains`); 1.5.8 is
the last Windows release that starts (RUN-4).

## Licensing and the VM route (for the founder)

| ID | Source | Finding |
| --- | --- | --- |
| LIC-001 | Microsoft "Windows 11 Licensing for Virtual Desktops" (microsoft.com/licensing/guidance/Windows-11-Licensing-for-Virtual-Desktops); Microsoft licensing FAQ; web search 2026-12-11 | Windows 11 in a VM needs a licence for that instance; for a Mac, Microsoft's guidance says commercial users generally first buy a Windows 11 Pro full packaged (retail) licence. I found no Microsoft term that grants use without activation; the ISO itself is free (microsoft.com/software-download/windows11arm64, official ARM64 ISO, "mainly for virtual machines"). The exact retail terms page (aka.ms/useterms) did not load for me |
| VM-001 | DEC-001 | The VM was not built: the runner reproduced on native x64, which a Windows 11 ARM VM (x64 emulated) could not show better. Nothing was installed or downloaded on the founder's Mac |
