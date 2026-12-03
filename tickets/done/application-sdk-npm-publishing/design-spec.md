# Design Spec — Build an application outside the AutoByteus repository (autobyteus-45)

## Solution And Approval Basis

- Current solution revision ID: `SR-006`
- Approved requirements baseline / revision, who approved, and approval reference: requirements at SR-004 (SR-003 basis; SR-004 corrects DEC-005/DEC-008 text and AC-009's verification intent, Solution Designer within the direction, Ryan informed). REQ-001..REQ-012 and the SR-003 refinements (REQ-003, REQ-007, DEC-008) approved by the Solution Designer within the direction, Ryan informed; REQ-013 / DEC-007 approved by Ryan, 2026-12-02 (his words in requirements-doc.md, Document Status).
- Behavior-defining supplements: none
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for it); the data contract was shown to Ryan first and DEC-007 decided by him
- Design status: `Ready` (SR-005: revised for ARCH-REV-001 AR-001..AR-005 and ARCH-REV-002 AR-006; SR-006: terminal close added to the stop rule for code review CRR-001 CR-003)
- Canonical investigation-notes path: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/investigation-notes.md`
- Authorities read (design reading gate, 2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `GLOSSARY.md` (checked: no "engine"/"installation" term in the Applications sections; "Managed Linux desktop installation" exists)
- Project design-principle conflicts or discrepancies: DESIGN.md rule 9 forbade the cross-version devkit ↔ engine boundary. Resolved by Ryan (DEC-007): this ticket adds the third exception to rule 9 (written in the worktree's `DESIGN.md`, committed with the ticket).

## Current-State Read

- The devkit calls the AutoByteus server in-process through four imports of `autobyteus-server-ts` (`validate.ts` l.7, `start.ts` l.2, `package-assembler.ts` l.12, `standalone-development-session.ts` l.2-5): `validateStandaloneApplicationPackage` and `startStandaloneApplicationHost`, both exported from the server's main entry (`autobyteus-server-ts/src/index.ts` l.8-17).
- The server is unpublishable as a devkit dependency (private, AGPL, 0.5–1.1 GB packaged, per-runtime native modules; investigation notes, source log).
- Every desktop installation carries the server at `resources/server` and starts it with its own executable in Node mode (`macOSServerManager.ts` l.24-59, `serverRuntimeEnv.ts` l.137).
- Studio mode already crosses a process boundary (HTTP GraphQL; `studio-application-client.ts`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: about 25 files across the devkit (a new engine area of four files, five changed commands/sessions, package metadata, tests), the three other packages' metadata, two in-repo sample apps' scripts, two new release scripts, one new release workflow, and five documents (docs guide, two READMEs, RELEASE.md, DESIGN.md/GLOSSARY.md). Two subsystems (devkit runtime, release process).
- Architectural risk: `High`
- Risk rationale: a new process boundary replacing in-process calls (lifecycle, orphan prevention); a new cross-version contract (DESIGN.md rule 9 exception); a new publishing workflow that handles a registry credential and publishes irreversibly; Windows/macOS install discovery not runnable here (DEC-006).
- Escalation trigger: the engine entry needs any change in the server (it must not, R2); the stop rule cannot close the host on some OS through IPC; the runner cannot run under an installation's Node mode on macOS/Windows; the workflow needs the credential outside the protected environment; any change to the application package format.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Engine probe, validate | investigation notes, Runtime findings (`/tmp/abx-probe/scripts/host-runner.mjs`, v1.5.14 arm64 extracted AppImage) | Released engine validated a manifest-5 package from outside any checkout | Engine Entry contract (R2) | macOS/Windows not run here |
| Engine probe, host | same, `start.log` | `READY http://127.0.0.1:18731`, `GET 200`, `CLOSED` | R2 `startStandaloneApplicationHost` usable from a released install | Restart as a child process not yet run |
| Version probe | `/tmp/abx-probe/scripts/appver.mjs` under `ELECTRON_RUN_AS_NODE=1` | `process.resourcesPath` set; `<resources>/app.asar/package.json` → `{"name":"autobyteus","version":"1.5.14"}`; Node 24.19.0 | AutoByteus version read inside the engine | macOS/Windows asar path same by Electron convention, not run here |
| Older-engine probe | manifest with `"configurationFields": []` on v1.5.14 | `Standalone application 'socratic-math-teacher' is invalid: Application manifest contains unsupported key 'configurationFields'.` | Old engines refuse newer packages with a clear manifest message; the devkit adds the version notice (REQ-007) | — |
| Engine entry stability | `git diff v1.5.14 origin/personal -- autobyteus-server-ts/src/index.ts …/standalone-application-host-config.ts` | No change since v1.5.14 | Freezing the existing exports breaks nothing | — |
| Host input type | `standalone-application-host-config.ts` l.12-19; handle l.86-91 of `start-standalone-application-host.ts` | Input `{packageRoot, localApplicationId, appDataDir, host?, port?, publicBaseUrl?}`; handle `{config, applicationId, url, close}` | R2 fields | — |

## Intended Change

The devkit stops importing the server. A small runner, shipped inside the devkit, runs in the engine of an AutoByteus installation (a separate process) and calls the installation's existing engine entry. `pack` needs no engine. The four packages are published to npm through a GitHub Actions workflow with a dry run, and the docs and starter show the outside-project path.

## Change Scope (Mandatory)

- In scope: UC-001..UC-007. The devkit's engine boundary (new `src/engine/`), its commands and sessions that used the server in-process, the shared process lifetime `development-process-lifetime.ts` (SR-006: terminal close), the four packages' publish metadata, the in-repo samples' scripts, the SDK release scripts and workflow, and the docs (`docs/custom-application-development.md`, devkit and starter READMEs, `RELEASE.md`, `DESIGN.md` rule 9 and one anti-pattern case (SR-006), `GLOSSARY.md`, `TESTING.md` lines on the devkit build order).
- Derived consumers: the server's exported entry (R2) gains a second kind of consumer (published devkits); its current consumers (none other than the devkit) are unchanged. The package format and its validators are unchanged.
- Deliberately left alone: the AutoByteus server (no change; R2 already exists), the desktop and Docker builds, the `v*` release workflows, Studio mode, the application package format and contract versions, autobyteus-39's `config` command (RSK-002), FW-012 (FU-001), managed Linux discovery (FU-002).
- Follow-ups: FU-001, FU-002.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Production Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002 | Contract / User | REQ-001, REQ-008, REQ-010 / AC-001, AC-011 | `npx -p @autobyteus/application-devkit autobyteus-app create`; `npm install` | Not on npm | Published, one version, no `workspace:` or server dependency | DS-005 (publish), then npm |
| BEH-003 | User | REQ-004 / AC-002 | `autobyteus-app pack` | In-process server check (`package-assembler.ts` l.98-103) | No engine; devkit checks only | DS-004 |
| BEH-004 | User | REQ-003, REQ-005, REQ-007, REQ-013 / AC-003, AC-004, AC-007 | `autobyteus-app validate` | In-process server check (`validate.ts` l.28-33) | Same checks; engine check in the installation's engine | DS-001 |
| BEH-005, BEH-007 | User | REQ-006 / AC-005 | `autobyteus-app dev`, `start` | In-process host | Host in the engine process; restart per rebuild; clean stop | DS-002, DS-003, DS-006 |
| BEH-006 | User | REQ-006 / AC-006 | `dev --host studio` | HTTP to Studio | Unchanged | unchanged |
| BEH-008 | Operational | REQ-011 / AC-008 | in-repo `pnpm validate/dev/start` | workspace server in-process | `--autobyteus ../../autobyteus-server-ts` (server folder, developer's Node) | DS-001..DS-003 with `serverFolder` |
| BEH-009, BEH-010 | Operational / Contract | REQ-008, REQ-009, REQ-012 / AC-009, AC-011 | tag `application-sdk-vX.Y.Z`; branch push (verify only); dry-run dispatch after merge | none | Workflow publishes verified tarballs | DS-005 |
| BEH-011 | User | REQ-007 / AC-007 | any engine command | none | "Using AutoByteus …" line; refusal below the minimum | DS-001..DS-003 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (feature plus a boundary refactor in the devkit)
- Current design issue found: `Yes`
- Structural triggers that fire:
  - Data contract (17): R1–R4; designed and validated first (above).
  - Backward dependency / Ownership (9, 3): a published tool depends on an unpublishable server at build and run time. Response: a process boundary; the devkit depends only on R2, at run time, in another process.
  - Capability-area reuse (4): process lifetime and shutdown already have an owner (`development-process-lifetime.ts`); the engine controller reuses `closeWithinTimeout` and `waitForDevelopmentShutdown`. Atomic pack, watch and browser session are reused unchanged.
  - Repeated coordination (13): engine use is needed by `validate`, `start` and `dev`; one owner (`autobyteus-engine-controller.ts`) drives every engine-process lifecycle and the minimum check, so no command repeats spawn/stop logic.
  - Empty indirection (13): checked for the engine controller: it owns a real I/O boundary (child process, IPC, lifecycle, refusal policy); not empty. No interface/port is added for it (one implementation; tests use a fake server folder at the real process boundary instead of a port).
  - Several kinds or forms (1): the engine location has kinds (macOS app bundle, Windows install folder, extracted Linux AppImage folder, an executable path, a built server folder, a packed `.AppImage` refused). Each is a row in the location rules and a unit test.
  - Behavior by absence (13): no installation found is an explicit refusal with its own message, never a silent skip of the engine check. `--target package` is an explicit choice, not a fallback.
  - Vocabulary drift (15): new words "AutoByteus installation" and "engine"; added to GLOSSARY (Applications) in this change.
  - Hidden dependency (16): none added; commands pass the location and inputs explicitly.
- Deliberate deviations: none.
- Root cause classification: `Boundary Or Ownership Issue` (the devkit reached into the server's code in-process, which ties a public tool to an unpublishable package).
- Refactor needed now: `Yes`
- Evidence: four server imports (investigation notes); server package facts; probes.
- Design response: move every engine use behind one devkit owner talking to a runner in the engine process; remove the server dependency.
- Refactor rationale: without it nothing can be published (REQ-001).
- Intentional deferrals and residual risk: FU-001, FU-002; RSK-002 (autobyteus-39 `config` will also need to run through the engine controller when both land).

## Terminology

- **AutoByteus installation:** a place on the developer's machine that carries a built AutoByteus server the devkit can run: a desktop install (macOS `.app`, Windows install folder, extracted Linux AppImage) or a built server folder (a repository checkout's `autobyteus-server-ts`).
- **Engine:** the AutoByteus server code of an installation as the devkit runs it, in a separate process, through the engine entry (R2).
- **Engine entry:** R2; the cross-version part (DESIGN.md rule 9, third exception).
- **Engine process:** the child OS process the devkit starts in an installation to run the engine.
- **Engine controller:** the devkit owner that starts, talks to and stops engine processes (`autobyteus-engine-controller.ts`).
- **Runner:** the devkit's script that runs inside the engine process (R3 in, R4 out).
- **Minimum AutoByteus version:** per devkit version (DEC-008).

## Data Contract

- Contract location: this section; the cross-version part (R2) is also named in DESIGN.md rule 9, third exception.
- Shown to the user: the Solution Designer's message to Ryan, 2026-12-02 (DEC-007). Answer: Ryan approved (a), 2026-12-02, with the condition recorded in REQ-013.
- Names (AR-004): the **engine process** is the child OS process the devkit starts in an installation; the **runner** is the devkit script that runs in it; the **engine controller** (`autobyteus-engine-controller.ts`) is the devkit owner that starts, talks to and stops engine processes.

Four shapes cross a boundary. Only **R2** crosses between separately released software (the npm devkit and the installed AutoByteus); R1, R3 and R4 stay inside one devkit version.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| R1 AutoByteus installation | In memory: installation locator → engine controller | `kind` | `installation` (a desktop install, run in Node mode, has a version) or `serverFolder` (a built `autobyteus-server-ts`, run by the developer's Node, no version) | Installation locator | Engine controller (spawn mode, minimum check, "Using …" line); runner (via `--kind`) |
| | | `location` | The path as the developer gave it or as found (e.g. `/Applications/AutoByteus.app`) | Installation locator | Engine controller ("Using … at <location>" line, messages) |
| | | `executable` | Program that runs the engine process: the installation's app executable, or `process.execPath` for a server folder | Installation locator | Engine controller (spawns it) |
| | | `serverRoot` | Folder containing the engine's `dist/index.js` (`<resources>/server`, or the server folder) | Installation locator | Runner (imports it) |
| R2 Engine entry (**cross-version**) | Installed AutoByteus ↔ runner, inside the engine process | `<serverRoot>/dist/index.js` export `validateStandaloneApplicationPackage(input)` | Run the engine's standalone package check; resolves when valid, rejects with an `Error` whose `message` is the diagnostic | AutoByteus server | Runner |
| | | input `packageRoot`, `localApplicationId` | The importable package root and the application's local id | Runner | Engine |
| | | export `startStandaloneApplicationHost(input)` → `{ url, close() }` | Start the standalone host; `url` is where it serves; `close()` stops it in order (runs, workers, MCP host, Prisma, vault) | AutoByteus server | Runner |
| | | input `packageRoot`, `localApplicationId`, `appDataDir`, `host?`, `port?`, `publicBaseUrl?` | As today's in-process call (`standalone-development-session.ts` l.55-62) | Runner | Engine |
| | | `<resources>/app.asar/package.json` `version`, found via `process.resourcesPath` in Node mode (kind `installation` only) | The installation's AutoByteus version | Desktop build | Runner |
| | | `ELECTRON_RUN_AS_NODE=1` | Runs the installation's executable as Node (how the desktop starts its own server) | Engine controller | Installation executable |
| R3 Runner start | Engine controller → engine process: spawn arguments `<runner.js> --kind <kind>`; `stdio: ['ignore','inherit','inherit','ipc']`, not detached | `--kind` | R1 `kind`: whether the runner reads the asar version | Engine controller | Runner |
| R3 Commands | Engine controller → runner, IPC messages (no command-line JSON, so no Windows quoting issue) | `{"command":"run","operation":"validate","serverRoot","packageRoot","localApplicationId"}` | Run the check; sent only after the minimum check passed | Engine controller | Runner |
| | | `{"command":"run","operation":"host","serverRoot","packageRoot","localApplicationId","appDataDir","host","port","publicBaseUrl"}` | Start the host; same rule | Engine controller | Runner |
| | | `{"command":"stop"}` | Close the host and exit (the stop that works on every OS, including Windows where signals cannot run handlers) | Engine controller | Runner |
| R4 Runner events | Runner → engine controller, IPC; the engine's own stdout/stderr logs pass through to the terminal as today | `{"event":"engine","autobyteusVersion"}` | Which AutoByteus runs the work (`null` for a server folder); sent first | Runner | Engine controller (prints; minimum check, REQ-007) |
| | | `{"event":"valid"}` | The check passed (terminal for `validate`) | Runner | Engine controller → `validate` |
| | | `{"event":"ready","url"}` | The host serves at `url` | Runner | Engine controller → `dev`, `start` |
| | | `{"event":"failed","message"}` | The engine refused or failed; `message` is the engine's text (terminal) | Runner | Engine controller (error; exit 1) |
| | | `{"event":"closed"}` | The host's `close()` finished (terminal for `host`) | Runner | Engine controller (stop complete) |

- Identities and relationships: one engine process per operation; one host per engine process; the host's identity is the package root + local application id, as today.
- **Stop rule (AR-001).** The runner has one idempotent `closeOnce()`. Any of these start it: IPC `stop`, SIGINT, SIGTERM, SIGHUP (terminal close, SR-006), IPC disconnect. It runs `close()` within **10 s** (the server's own shutdown budget, `SERVER_SHUTDOWN_TIMEOUT_MS`, `server-process-shutdown.ts` l.8), sends `closed` when the channel is still open, and exits (0 after a clean close, 1 after a close error or its timeout). A stop that arrives while the host is still starting waits for the start to settle, then closes (no half-started host is left). The engine controller stops by sending IPC `stop` and waiting for the process to exit within **15 s** (`closeWithinTimeout`'s default, `development-process-lifetime.ts` l.11); only after that does it force-kill (`SIGKILL`; on Windows `kill()`, which is a forced termination). It never uses a signal as the graceful stop. Same pattern as the repository's own server child (`server-process-shutdown.ts` l.45, `managedBackendShutdownClient.ts` l.50).
- **Output never ends a stop (SR-006, CR-003).** The runner's stdout and stderr are the developer's terminal (inherited). When the terminal is gone, every write fails (`EIO`; `EPIPE` for a closed pipe) and Node raises it as an unhandled `error` event on `process.stdout`, which ends the process. The host logs through `process.stdout` (`runtime-logger-bootstrap.ts` l.39, `FanoutWritable`), so its first log line during `close()` would end the runner mid-close. Rule: the runner ignores write errors on its own stdout and stderr from its start (the engine process's lifetime is owned by the stop rule, never by its output); the devkit ignores them on its own stdout and stderr from the moment its stop starts, so it can finish waiting and force-kill. Measured, investigation notes "Terminal close probe".
- **Ctrl-C (AR-001).** The terminal sends SIGINT to the whole foreground group: the devkit and the engine process. The runner starts `closeOnce()` itself; the devkit's `waitForDevelopmentShutdown` runs the session's close, which calls `host.stop()`: the controller sends IPC `stop` (ignored by the already-closing runner, or skipped when the channel is gone) and waits for the exit. On Windows a console Ctrl-C reaches both processes the same way; the runner's SIGINT handler and the IPC `stop` give the same result.
- **Terminal close (SR-006, CR-003).** Closing the terminal sends SIGHUP to the foreground group: the devkit and the engine process (the shell forwards it to its jobs; the kernel sends it when the session leader goes). It is the same stop as Ctrl-C: the runner starts `closeOnce()`; the devkit's process lifetime (`development-process-lifetime.ts`, shared by `dev` and `start`) runs the same shutdown as for SIGINT/SIGTERM. SIGHUP can arrive more than once (measured: twice in one run), so both processes keep their SIGHUP listener until they exit; a repeated SIGHUP never falls back to the default action, which kills. On Windows, Node emits SIGHUP when the console window closes and Windows ends the process about 10 s later (Node `process` signal events documentation), which the runner's 10 s close budget fits; there the devkit's 15 s wait may be cut short by Windows, which also ends the engine process attached to the same console (DEC-006: unit tests only).
- **Unexpected exit (AR-001).** The controller treats an engine-process exit before its terminal event as a failure: before `engine`/`valid`/`ready`/`failed`, it rejects with `The AutoByteus engine at <location> exited before it was ready (exit code N).` (wrong executable, crash on import), exit 1, never a hang or a pass. After `ready` and without a requested stop (engine crash): the controller reports `The AutoByteus engine stopped unexpectedly (exit code N).`; `start` exits 1; `dev` prints it and keeps watching, so the next change starts a new host.
- Lifecycle: `validate`: spawn → `engine` → (minimum check; too old → kill, refuse) → `run` → `valid` | `failed` → exit. `host`: spawn → `engine` → (check) → `run` → `ready` → … → `stop` (or SIGINT/SIGTERM/SIGHUP/disconnect) → `closed` → exit. `dev` repeats the host cycle after each rebuild (stop, wait exit, start new), as today it closes before repacking (`standalone-development-session.ts` l.50-54). An engine process never outlives its devkit command.
- Examples:
  - R3 start: `<Electron exe> <devkit>/dist/engine/autobyteus-engine-runner.js --kind installation` with `ELECTRON_RUN_AS_NODE=1`
  - R3 run: `{"command":"run","operation":"host","serverRoot":"/Applications/AutoByteus.app/Contents/Resources/server","packageRoot":"/work/lead-radar/.autobyteus/dev/package","localApplicationId":"lead-radar","appDataDir":"/work/lead-radar/.autobyteus/dev/data","host":"127.0.0.1","port":5174,"publicBaseUrl":null}`
  - R4: `{"event":"engine","autobyteusVersion":"1.5.15-beta.8"}` · `{"event":"ready","url":"http://127.0.0.1:5174"}` · `{"event":"closed"}` · `{"event":"failed","message":"Standalone application 'lead-radar' is invalid: …"}`

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-003 / SCN-003 | validate a valid package on a released install | R1, R3, R2 validate | R4 `engine`, `valid` | Yes (probe: `VALID`) |
| UC-003 / SCN-003 | engine refuses the package | R2 validate | R4 `failed` with the engine's message | Yes (probe: `unsupported key 'configurationFields'`) |
| UC-003/UC-004 | installation older than the devkit's minimum | R4 `engine` version vs minimum | kill, refusal before `run` | Yes (version probe; refusal is controller logic) |
| UC-004 / SCN-004 | host start, page served, close | R2 start/close | R4 `ready`, `closed` | Yes (probe: `READY`, `GET 200`, `CLOSED`) |
| UC-004 / SCN-004 | which AutoByteus runs it | `process.resourcesPath` → asar version | R4 `engine` | Yes (probe: `1.5.14`) |
| UC-004 / REQ-006 | stop by IPC (every stop and rebuild restart; the only graceful path on Windows) | R3 `stop` | close once → `closed` → exit 0 | Yes (probe with the released executable: `closing (ipc stop)`, `host close() ran`, `closed`, exit 0) |
| UC-004 / REQ-006 | Ctrl-C: SIGINT to the whole process group | SIGINT in runner + R3 `stop` from the devkit | close once → exit 0 | Yes (probe: group `kill -INT`: `closing (SIGINT)`, `host close() ran` once, `closed`, exit 0, no process left) |
| UC-004 / QR-003 | devkit killed outright | IPC disconnect | close once → exit | Yes (probe: parent `kill -9` → child closed and exited) |
| UC-004 / REQ-006, QR-003 | terminal close: SIGHUP to the whole process group; the terminal is gone, so writes fail with `EIO` (SR-006, CR-003) | SIGHUP in runner and devkit + R3 `stop` from the devkit; write errors ignored | close once → exit 0; devkit exits after the engine process | Yes (pty probe: bash job in a pseudo-terminal, master closed. Without a SIGHUP handler: runner dies, no close. With the handler only: `closing SIGHUP`, then `uncaught EIO` ends it mid-close. With the handler and ignored write errors in both: `closing SIGHUP`, close completes, `exit 0`, devkit `exit 0`, no process left) |
| UC-004 / QR-003 | runner does not finish closing | controller timeout 15 s > runner 10 s | force-kill | Yes by rule (timeouts ordered) |
| UC-003/UC-004 | engine process exits before its terminal event | exit without event | failure, exit 1 | Yes by rule |
| UC-004 / SCN-004 | engine crashes after `ready` | exit without `closed`, no stop requested | `start` exit 1; `dev` reports and keeps watching | Yes by rule |
| UC-003/UC-004 | no installation found | locator fails before any spawn | message, exit 1 | Yes (no R2 needed) |
| UC-006 / SCN-006 | in-repo app | R1 `serverFolder` from `--autobyteus ../../autobyteus-server-ts` (developer's Node) | as above, `autobyteusVersion: null`, no minimum check | Yes by construction; run in implementation |

- Checks run against real dependencies: on the released v1.5.14 Linux arm64 desktop (extracted; scratch under `/tmp/abx-probe/`): engine validate, engine host, version read, old-engine refusal, IPC in Node mode, disconnect on parent `kill -9`, IPC stop and group SIGINT with a prototype runner (`stop-child.mjs`/`stop-parent.mjs`, content in the investigation notes). SR-006: terminal close in a real pseudo-terminal with an interactive bash (system Node 22, `/tmp/abx-sighup/`; the signal and tty-write behavior is Node's and the kernel's, not Electron's). Windows not run here: its stop uses only the IPC path measured above (DEC-006).
- Contract changes the validation and review caused: version read added; events on IPC; R1 `kind`/`location` instead of `source` (AR-003); R3 request moved from argv JSON to an IPC `run` command (replaces `proceed`); IPC `stop` command, `closed` event, stop rule, unexpected-exit rule (AR-001).

## Legacy Removal Policy (Mandatory)

- Obsolete paths in this scope: every in-process import of `autobyteus-server-ts` in the devkit; the server dependency in the devkit's `package.json`; the engine check inside `pack`.
- Compatibility wrappers, dual paths or fallbacks kept: `None`. No in-process mode remains; the repository case uses the same process path with a server folder.

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. The standalone data dirs (`.autobyteus/dev/data`, `.autobyteus/standalone-data`) keep their location and are written by the same server code (now in the installation's engine). No stored shape changes.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-004, BEH-011 | `autobyteus-app validate` | exit code + diagnostics | `commands/validate.ts` | Engine check from outside the repository |
| DS-002 | Primary End-to-End | BEH-005, BEH-011 | `autobyteus-app dev` | app served, rebuilt, stopped | `standalone-development-session.ts` | Main developer loop |
| DS-003 | Primary End-to-End | BEH-007 | `autobyteus-app start` | app served until stop | `commands/start.ts` | Run a build |
| DS-004 | Primary End-to-End | BEH-003 | `autobyteus-app pack` | `dist/importable-package` | `package-assembler.ts` | Engine-free build |
| DS-005 | Primary End-to-End | BEH-001, BEH-009 | release owner tags `application-sdk-vX.Y.Z` | packages on npm | `release-application-sdk.yml` | Publishing |
| DS-006 | Bounded Local | BEH-004, BEH-005, BEH-007 | runner start | runner exit | runner | Engine-side lifecycle |
| DS-007 | Return-Event | BEH-004, BEH-005, BEH-011 | runner event or engine-process exit | devkit reaction | `autobyteus-engine-controller.ts` | `engine`/`valid`/`ready`/`failed`/`closed`, unexpected exit |

## Primary Execution Spine(s)

- DS-001: `validate command → devkit package validator → installation locator → engine controller (spawn engine process, event engine, minimum check, command run) → runner → engine entry validateStandaloneApplicationPackage → event valid/failed → exit code`
- DS-002: `dev command → standalone development session → atomic pack → engine controller startEngineHost → runner → engine entry startStandaloneApplicationHost → event ready → browser session`; on change: `watcher → session → host.stop (IPC stop → runner closeOnce → close() → closed → exit) → atomic pack → engine controller startEngineHost → … → browser reload` (stop before repack, as today); on Ctrl-C (and the same on terminal close, SIGHUP): the terminal's SIGINT reaches both processes: `runner closeOnce → close() → exit` and, in the devkit, `process lifetime → session close → host.stop (IPC stop, ignored or skipped) → wait for exit (15 s, then force-kill) → command ends`; on an unexpected engine exit: `engine controller → session reports → keeps watching`
- DS-003: `start command → devkit package validator → installation locator → engine controller startEngineHost → … → ready → process lifetime waits → host.stop` (Ctrl-C as DS-002; an unexpected engine exit ends `start` with exit 1)
- DS-004: `pack command → package assembler → frontend/backend builders + resource copier → devkit package validator → atomic publication`
- DS-005: `application-sdk:version script (versions + minimum) → commit → tag → workflow verify job (install → build → tests → application-sdk:verify → pack → leak check → empty-folder install smoke) → publish job (environment npm-publish) → npm publish ×4 with provenance → registry`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The command runs the devkit's own checks; when the engine check applies it finds the installation, starts a runner in it, and turns its event into the result | package, installation, runner | validate command | location rules, minimum check |
| DS-002 | The session packs, asks the engine controller for a host, prints the URL and opens the browser; each change repacks and replaces the host; stop closes it | package, host | development session | watch, browser, process lifetime |
| DS-003 | Like DS-002 without watching | host | start command | process lifetime |
| DS-004 | Pack builds and checks with the devkit only | package | assembler | — |
| DS-005 | A tag publishes the exact tarballs the verify job built and checked | SDK version, tarballs | workflow | version/minimum check, leak check, smoke |
| DS-006 | The runner reports the version, waits for `run`, imports the entry, calls it, reports, and on IPC stop, SIGINT, SIGTERM, SIGHUP or lost IPC closes the host once and exits | command, entry, host | runner | — |

## Spine Actors / Main-Line Nodes

Commands (`validate`, `start`, `dev`→session, `pack`), installation locator, engine controller, runner (in the engine process), engine entry (R2, in AutoByteus), release workflow.

## Ownership Map

- **Commands / session:** user-facing sequencing, flags, messages, exit codes (as today).
- **Installation locator** (`autobyteus-installation.ts`): the location rules (REQ-003) and their refusal messages; returns R1.
- **Engine controller** (`autobyteus-engine-controller.ts`): each engine process's lifecycle (spawn in Node mode or with the developer's Node, with IPC; events; `run` after the minimum check; stop by IPC `stop`, wait 15 s, then force-kill; unexpected-exit rule; stdout/stderr pass-through), the minimum check (REQ-007), and turning `failed` into an error. Public API: `validateWithEngine(installation, input)`, `startEngineHost(installation, input) → EngineHost { url, autobyteusVersion, stop(), exited }` where `exited` resolves with the unexpected-exit error when the engine stops without a requested stop.
- **Runner** (`autobyteus-engine-runner.ts`): R3 → R2 → R4 inside the engine process; owns `closeOnce()` (IPC stop, SIGINT, SIGTERM, SIGHUP, disconnect; 10 s) and ignores write errors on its stdout/stderr. Imports only Node built-ins and the engine entry.
- **Minimum version** (`minimum-autobyteus-version.ts`): the constant written by the release script; the comparison lives in the engine controller.
- **Release script** (`scripts/application-sdk/application-sdk-release.mjs`): sets the shared version, template ranges and the minimum; verifies them for a tag.
- **Packed-package check** (`scripts/application-sdk/verify-packed-packages.mjs`): packs the four, rejects `workspace:` or `autobyteus-server-ts` in packed manifests, installs them in an empty temp folder, creates a starter, runs `pack` and `validate --target package`.
- **Workflow** (`release-application-sdk.yml`): orders verify and publish; the publish job is the only place the credential exists.

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `cli.ts` | commands | CLI dispatch (as today) | engine logic |

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `import … from 'autobyteus-server-ts'` in `validate.ts` l.7, `start.ts` l.2, `package-assembler.ts` l.12, `standalone-development-session.ts` l.2-5 | Engine runs in another process | `autobyteus-engine-controller.ts` | — |
| Standalone check in `package-assembler.ts` l.98-103 | REQ-004 | `validate` (DS-001) | — |
| `"autobyteus-server-ts": "workspace:*"` in devkit `package.json` | No import left | — | lockfile updated |
| Docs sentence "Publishing/release automation for those packages may still be handled separately" | Process exists | RELEASE.md section | — |

## Return Or Event Spine(s)

DS-007: `runner → IPC message (R4) → engine controller → (engine: print + minimum check; valid/ready: resolve; failed: reject with the engine's message; closed: stop complete) → command`; `engine-process exit without terminal event → engine controller → reject (before ready) | EngineHost.exited (after ready)`.

## Bounded Local / Internal Spines

- Parent owner: runner. `read --kind → (installation: read asar version) → send engine → wait for run (too old: the controller kills it) → import <serverRoot>/dist/index.js → call validate | start → send valid | ready | failed → (host) wait for IPC stop, SIGINT, SIGTERM, SIGHUP or disconnect → closeOnce: settle start, close() within 10 s → send closed → exit`.
- Why: it is the only code running in the engine; its lifecycle guarantees QR-003.
- Ordering note: the controller performs the minimum check on the `engine` event and sends `run` only when it passes; otherwise it kills the engine process before the entry is imported. This keeps the refusal ahead of any engine work.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Location rules | DS-001..DS-003 | commands | R1 | REQ-003 | Copies per command |
| Minimum check | DS-001..DS-003 | engine controller | REQ-007 | refuse old installations | Each command decides differently |
| Process lifetime (existing) | DS-002, DS-003 | session/start | signals, timeouts | QR-003 | — |

## Ownership Boundaries

The engine controller is the only devkit owner that spawns or talks to the runner; commands never spawn it. The runner is the only devkit code that imports the engine entry. The engine entry is AutoByteus's; the devkit never imports any other server path.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| Engine controller (`validateWithEngine`, `startEngineHost`) | spawn, IPC, minimum check, stop/kill, unexpected exit | validate, start, dev session (and later autobyteus-39 `config`) | a command spawning the runner or reading R4 itself | add an operation to the engine controller |
| Engine entry (R2) | all server internals | runner only | importing any other server module path | an optional field on R2 (DESIGN.md rule 9) |

## Dependency Rules

- Devkit → Node built-ins, its npm dependencies, `@autobyteus/application-sdk-contracts`. Forbidden: any import of `autobyteus-server-ts` or any path inside an installation except, at run time in the runner, `<serverRoot>/dist/index.js`.
- Commands → installation locator, engine controller. Engine controller → runner (by path, `dist/engine/autobyteus-engine-runner.js`).
- Collaborators are passed as arguments (location and inputs); no process-wide bindings added.
- Release scripts and workflow depend on the four packages' files and git tags only.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `resolveAutoByteusInstallation({ explicitPath, environment, platform, homeDirectory })` → R1 `{ kind, location, executable, serverRoot }` | installation | REQ-003 | a path or none | throws `AutoByteusInstallationNotFoundError` with fix text |
| `validateWithEngine(installation, { packageRoot, localApplicationId })` | engine check | DS-001 | package root + local id | resolves or throws with the engine's message |
| `startEngineHost(installation, { packageRoot, localApplicationId, appDataDir, host, port, publicBaseUrl })` → `EngineHost` | host | DS-002/003 | as R2 | `stop()` idempotent |
| CLI `--autobyteus <path>` on `validate`, `dev`, `start`; env `AUTOBYTEUS_INSTALLATION` | installation | REQ-003 | path | `dev --host studio` ignores it |

Each addition owns a real boundary (filesystem rules, a child process); no forwarding-only layer.

## Interface Boundary Check

| Interface | Singular | Explicit Identity | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| location resolver | Yes | Yes | Low (kinds decided by rules table) | — |
| validateWithEngine / startEngineHost | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| installation | `AutoByteusInstallation` (R1 type) | Yes | Yes (GLOSSARY addition) | "Managed Linux desktop installation" is one kind of it | GLOSSARY entry says so |
| engine | `engine` in file and function names | Yes | Yes (GLOSSARY addition) | "workflow engine" in GLOSSARY l.284 is unrelated prose | Entry scoped to Applications |
| runner | `autobyteus-engine-runner` | Yes | Yes | — | — |
| engine process / engine controller | the child process / `autobyteus-engine-controller.ts` | Yes | Yes (AR-004: "engine process" means only the child) | was one name for both | renamed the devkit owner |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Capability | Decision | Why |
| --- | --- | --- | --- |
| Signals, shutdown timeout | `development-process-lifetime.ts` | Reuse and extend (SR-006: SIGHUP, write errors during a stop) | Same lifetime rules; terminal close is one more stop signal of the same owner |
| Pack, watch, browser | `atomic-application-pack.ts`, `application-project-watch.ts`, `development-browser-session.ts` | Reuse unchanged | — |
| Finding an installed app | `isolated-app` launcher (repository script, AGPL, not published) | Create new (same rules) | The devkit is Apache and published; it cannot import repository scripts |
| Semver comparison | `semver` npm package | Reuse (new dependency) | Beta versions need prerelease ordering |
| Release workflows | `release-*.yml` patterns (`pnpm/action-setup@v4`, `setup-node@v4` Node 22) | Reuse patterns, new file | Different trigger and credential |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| devkit `src/engine/` | installation locator, engine controller, runner, minimum constant | DS-001..DS-003, DS-006, DS-007 | Create New |
| devkit commands/development/package | sequencing (modified) | DS-001..DS-004 | Extend |
| `scripts/application-sdk/` | version, verify, packed-package check | DS-005 | Create New |
| `.github/workflows/` | publishing | DS-005 | Extend |

## Final File Responsibility Mapping

| File | Kind | Concern |
| --- | --- | --- |
| `autobyteus-application-devkit/src/engine/autobyteus-installation.ts` (new) | Add | R1 type and location rules: option → env → standard locations (`/Applications/AutoByteus.app`, `~/Applications/AutoByteus.app`, `%LOCALAPPDATA%\Programs\AutoByteus\AutoByteus.exe` per electron-builder's per-user NSIS default; `productName: 'AutoByteus'`, `perMachine: false` in `autobyteus-web/build/scripts/build.ts` l.224, 273); path kinds (`.app` → `Contents/MacOS/AutoByteus` + `Contents/Resources/server`; folder with `AutoByteus.exe` or `autobyteus` + `resources/server`; an executable path; a folder whose `package.json` name is `autobyteus-server-ts` with `dist/index.js` → server folder run by `process.execPath`; a `*.AppImage` file → refusal "extract it first: <file> --appimage-extract, then pass squashfs-root"; server folder without `dist` → "build the server first") |
| `…/src/engine/autobyteus-engine-controller.ts` (new) | Add | spawn by R1 `kind` (installation: executable with `ELECTRON_RUN_AS_NODE=1`; server folder: `process.execPath`), `--kind`, IPC events, `run` after the minimum check, prints `Using AutoByteus <version> at <location>` (or `Using the AutoByteus server at <location>`), `validateWithEngine`, `startEngineHost`, stop (IPC `stop` → wait exit with `closeWithinTimeout` 15 s → force-kill), unexpected-exit rule |
| `…/src/engine/autobyteus-engine-runner.ts` (new) | Add | runner (DS-006): `closeOnce()` on IPC stop/SIGINT/SIGTERM/SIGHUP/disconnect, 10 s; SIGHUP listener kept until exit; write errors on its stdout/stderr ignored from its start; Node built-ins only |
| `…/src/engine/minimum-autobyteus-version.ts` (new) | Add | `MINIMUM_AUTOBYTEUS_VERSION` (written by the release script) |
| `…/src/commands/validate.ts` | Modify | engine via engine controller; `--target package` engine-free; `--autobyteus` |
| `…/src/commands/start.ts` | Modify | `startEngineHost`; `--autobyteus` |
| `…/src/commands/dev.ts` | Modify | pass `--autobyteus` to the standalone session |
| `…/src/development/standalone-development-session.ts` | Modify | `startEngineHost` / `stop` instead of the in-process handle |
| `…/src/development/development-process-lifetime.ts` | Modify (SR-006) | `waitForDevelopmentShutdown`: SIGHUP starts the same shutdown as SIGINT/SIGTERM; the SIGHUP listener stays until the process exits; once a shutdown starts, write errors on the devkit's stdout/stderr are ignored. Shared by `dev`, `start` and `dev --host studio` (studio's terminal close then closes its watcher instead of dying; the command ends either way) |
| `…/src/package/package-assembler.ts` | Modify | remove the standalone check |
| `…/src/cli.ts` | Modify | help text: `--autobyteus <path>` on validate/dev/start; `AUTOBYTEUS_INSTALLATION` |
| `…/package.json` | Modify | drop server dep; add `semver`, `@types/semver`; `repository` (with `directory`), `homepage`, `publishConfig.access: public`, `engines.node: >=22` |
| `…/tests/` | Add/Modify | location rules per kind/OS (temp folders, injected platform/home), runner protocol against a fake server folder (`dist/index.js` exporting stub functions: a real process boundary), minimum refusal, stop by IPC (clean close and exit), Ctrl-C (SIGINT to the process group of the devkit and the engine process: close runs once, no process left), terminal close (SR-006: SIGHUP to the process group with the terminal gone, e.g. a pseudo-terminal whose master is closed: close runs once, the engine process and the devkit exit, no process left; and a unit check that a write error on stdout during close does not end the runner), devkit killed outright (disconnect), engine exits before `ready` (failure, exit 1), engine crash after `ready` (`start` exit 1; `dev` keeps watching), `--target package` without installation |
| `…/README.md`, `…/templates/basic/README.md` | Modify | outside-project path (REQ-010) |
| `autobyteus-application-{sdk-contracts,frontend-sdk,backend-sdk}/package.json` | Modify | `repository` (with `directory`), `homepage`, `publishConfig.access: public`, `engines.node` (provenance needs `repository.url` to match the GitHub repository) |
| `applications/brief-studio/package.json`, `applications/socratic-math-teacher/package.json` | Modify | `--autobyteus ../../autobyteus-server-ts` on `validate`, `dev`, `start` |
| `scripts/application-sdk/application-sdk-release.mjs` (new) | Add | `version <X.Y.Z>` (release only): sets the four versions, the template ranges (`^X.Y.Z`) and `MINIMUM_AUTOBYTEUS_VERSION` = the earliest `v*` tag (ancestor of HEAD) from which `autobyteus-application-{sdk-contracts,frontend-sdk,backend-sdk}/src` are unchanged (DEC-008; the devkit's `src` is excluded because its own changes do not change what the engine must understand, and the release commit writes the constant into it); fails, writing nothing, when no such release exists yet ("release AutoByteus first"). `verify` (every run): the four versions are equal and the template ranges match them. `verify --tag application-sdk-vX.Y.Z` (tag push only): also the tag version equals the package version and the committed `MINIMUM_AUTOBYTEUS_VERSION` equals the recomputed minimum (AR-006: the minimum is checked only when releasing, because before an AutoByteus release carries a branch's SDK changes no minimum exists) |
| `scripts/application-sdk/verify-packed-packages.mjs` (new) | Add | packed-package check (Ownership Map) |
| root `package.json` | Modify | scripts `application-sdk:version`, `application-sdk:verify`, `application-sdk:verify-packed` |
| `.github/workflows/release-application-sdk.yml` (new) | Add | DS-005 (below) |
| `docs/custom-application-development.md` | Modify | REQ-010 sections: install and versions with the compatibility table, prerequisites, create, pack, validate, dev (standalone, Studio), start, choosing the AutoByteus installation, CI recipe (Linux x64: download the release AppImage, `--appimage-extract`, `validate --autobyteus squashfs-root`), import |
| `RELEASE.md` | Modify | new section "Application SDK packages (npm)" (below) |
| `DESIGN.md` | Modify (done by the Solution Designer) | rule 9 third exception |
| `GLOSSARY.md` | Modify | Applications: "AutoByteus installation", "Engine (devkit)" |
| `TESTING.md` | Modify (API/E2E owns the rules) | the devkit no longer needs the server built first; the packed-package check command |
| `pnpm-lock.yaml` | Modify | dependency changes |

### Publishing workflow (`release-application-sdk.yml`)

- Triggers (AR-005): one `push` key with `tags: ['application-sdk-v*']`, `branches: ['**']` and `paths` (GitHub ignores `paths` for tag pushes, so the tag always runs). Tag push: verify, then publish. Branch push with path filters (the four packages, `scripts/application-sdk/**`, the workflow file, `pnpm-lock.yaml`), which runs **only `verify`**: this is the dry run before merge (GitHub runs a `push` workflow from the pushed commit's own file, so it works on a ticket branch before the file is on `personal`; `workflow_dispatch` would not, as it must exist on the default branch); `workflow_dispatch` with `dry_run` (default `true`) for runs after merge. Never `v*`. Own concurrency group per ref. The publish job runs only for a tag push, and the `npm-publish` environment admits only `application-sdk-v*` tags, so branch runs never see the credential.
- Job `verify` (ubuntu-latest, `contents: read`): checkout with tags (`fetch-depth: 0`); pnpm 10 + Node 22; `pnpm install --frozen-lockfile`; build the four in order (contracts → frontend, backend → devkit) with their own build scripts; run their tests; `pnpm application-sdk:verify` (versions and template ranges; on a tag push `--tag <tag>`, which also checks the minimum, AR-006); `pnpm application-sdk:verify-packed` (keeps the four tarballs); `npm publish --dry-run` on each tarball; upload the tarballs as the run's artifact. Starts from `pnpm install` alone (DESIGN.md rule 12).
- Job `publish` (needs `verify`; only on a tag push): `environment: npm-publish`; `permissions: { contents: read, id-token: write }`; Node 22 with `registry-url: https://registry.npmjs.org`; npm ≥ 11.5.1; download the verified tarballs; for each in dependency order: skip when `npm view <name>@<version>` exists (rerun-safe), else `npm publish <tarball> --access public --provenance` with `NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}`. No step prints the token; no other job sees it.

### RELEASE.md section (content)

- Versioning: one shared semver version for the four; a contract version change, or a break of the engine entry, is a breaking change (a new major, or minor while `0.x`); the compatibility table (SDK version → manifest, frontend SDK, backend definition, backend bundle versions → minimum AutoByteus) lives in `docs/custom-application-development.md`.
- When: the release owner decides; independent of `v*` releases. The minimum AutoByteus version must be an existing `v*` release, so SDK changes ship after an AutoByteus release that carries them.
- Steps: on a finalize branch from `origin/personal`, `pnpm application-sdk:version X.Y.Z`, add the table row, commit, merge as RELEASE.md's Finalization Target says, then tag `application-sdk-vX.Y.Z` on that commit and push it; watch the run.
- Dry run: before merging a change to the four packages, `scripts/application-sdk/`, the workflow or the lockfile, push the ticket branch (after the Secret Gate) and confirm its `verify` run passed: `gh run list --workflow release-application-sdk.yml --branch <ticket-branch>`; `gh run watch <id> --exit-status`. After merge, `gh workflow run release-application-sdk.yml --ref personal -f dry_run=true` checks `personal` before a tag.
- Minimum AutoByteus version (DEC-008): the earliest `v*` release from which the three SDK packages' `src` (contracts, frontend SDK, backend SDK) are unchanged. `pnpm application-sdk:version` writes it and refuses when no such release exists (release AutoByteus first); only the tag run checks it. Between releases the committed constant keeps the value the last release wrote (the initial value is below); branch and dispatch runs do not check it. The devkit writes the package format only through the contracts' types and versions, so a format change is a contracts change; a devkit change that would alter the generated package without a contracts change is not allowed (change the contract types first). The devkit ↔ engine boundary is covered by the DESIGN.md rule 9 exception.
- Credential: an npm granular access token with publish rights to `@autobyteus/*` only, stored by the owner as the secret `NPM_TOKEN` of the GitHub environment `npm-publish` (deployment tags `application-sdk-v*` only). Never printed, committed or sent to anyone. After the first publish the owner may switch to npm trusted publishing for the four packages and delete the token (the workflow already has `id-token: write`).
- Owner setup (once): create the npm organization `autobyteus`; create the environment and the secret.
- Recovery: a failed publish job is rerun (it skips published versions); a bad version is deprecated (`npm deprecate`) and fixed by a new version; never unpublish.
- Secret Gate and licensing checks apply as for any change.

## Applied Patterns

None beyond a child-process boundary.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping; the new devkit folder is `src/engine/` (one capability: running the AutoByteus engine), beside `src/development/`, `src/package/`, `src/validation/`.

## Folder Boundary Check

| Path | Depth | Clear | Risk | Justification |
| --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/src/engine/` | Off-Spine Concern (process boundary) | Yes | Low | Matches the devkit's per-capability folders |
| `scripts/application-sdk/` | Release tooling | Yes | Low | Matches `scripts/server-package/`, `scripts/desktop-package/` |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Engine use | `const host = await startEngineHost(installation, input); … await host.stop();` | `import { startStandaloneApplicationHost } from 'autobyteus-server-ts'` | The import makes the devkit unpublishable |
| Missing installation | `No AutoByteus installation found. Install AutoByteus (https://…/releases) or pass --autobyteus <path> (Linux: extract the AppImage with --appimage-extract and pass squashfs-root).` exit 1 | skip the engine check and print "valid" | Behavior by absence |
| Too old | `This devkit needs AutoByteus 1.5.15-beta.8 or later; /Applications/AutoByteus.app is 1.5.14. Update AutoByteus.` exit 1 | let the engine fail with "unsupported key" | REQ-007 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep an in-process path when the server package is resolvable (repository) | Familiar for in-repo apps | Rejected | in-repo apps use the same process path with `--autobyteus ../../autobyteus-server-ts` |
| Repository auto-detection in the published devkit | Zero-config for in-repo apps | Rejected | explicit script flag; the published tool stays free of one repository's layout |
| Version negotiation with older engines | Wider support | Rejected | DEC-008 minimum refusal; R2 stable by DESIGN.md rule 9 exception |

## Change / Refactor Sequence

1. Devkit `src/engine/` (installation locator, runner, engine controller, minimum constant) with tests against a fake server folder. The constant's initial value is `1.5.15-beta.7`, the newest AutoByteus release when this was designed: a development value until the first release step replaces it with the computed minimum (enforced by `verify --tag`). Tests that need a different minimum pass it to the engine controller's check function, not through the constant.
2. Switch `validate`, `start`, the standalone session to the engine controller; remove the standalone check from `pack`; remove the server dependency; update `cli.ts` help; in-repo samples' scripts.
3. Package metadata for the four; release scripts; root scripts; workflow.
4. Docs, READMEs, RELEASE.md, GLOSSARY.md.
5. Validation: in-repo apps (AC-008); empty-folder starter from locally packed tarballs against the released Linux AppImage extracted (AC-001..AC-005, AC-007); Studio mode (AC-006); the `verify` run of the pushed ticket branch (AC-009).
6. After merge: an AutoByteus release that carries the merged contracts (Ryan's release decision; the next beta suffices), then `pnpm application-sdk:version 0.1.0` and the tag, once Ryan has done the owner actions; then AC-011 against the registry.

## Key Tradeoffs

- Developers need AutoByteus installed for validate/dev/start (accepted: they build for it; `pack` and `validate --target package` stay engine-free for CI).
- A minimum version refuses some older installations that might work for a simple app (accepted for clarity; AutoByteus updates itself).
- The first publish waits for an AutoByteus release that carries the current contracts.

## Risks

- RSK-002: autobyteus-39 Round B's `config` command imports the server in-process; when both land, it must become an engine-controller operation (a third runner operation and an optional R2 export `openStandaloneApplicationConfiguration`, which then falls under the rule 9 exception).
- DEC-006: macOS/Windows default discovery and the Windows IPC stop unverified here (the IPC stop path was measured on Linux with the released executable; Windows uses only that path); explicit path always works.
- Detached descendants of the host (Codex app-server, anchored commands) are stopped by the host's own `close()`, as today in-process; the stop rule now guarantees `close()` runs on every stop, terminal close included (SR-006). Its limit: a stop that is not a signal or IPC (the machine loses power, `kill -9` of the engine process itself) skips `close()`, as it did in-process.
- Each `dev` rebuild starts a new engine process plus a host composition (today: the same host startup in-process). Accepted (ARCH-REV-001).
- Windows per-user NSIS path assumed `%LOCALAPPDATA%\Programs\AutoByteus`; unit-tested only.
- npm stage-publish rules may change; the token path works regardless.

## Guidance For Implementation

- Reproduction to start from: `/tmp/abx-probe/scripts/host-runner.mjs`, `ipc-parent.mjs`/`ipc-child.mjs`, `appver.mjs` (investigation notes); the released AppImage: `gh release download v1.5.14 --repo AutoByteus/autobyteus-workspace --pattern 'AutoByteus_personal_linux-arm64-1.5.14.AppImage'` then `--appimage-extract`. Scratch files may be gone; the notes contain their content.
- The runner file must stay runnable by Node 22 and Electron's Node 24 (plain ESM, Node built-ins only).
- Do not change the server. If R2 seems to need a change, stop and return a Design Impact.
- The minimum check takes the minimum as an argument (the controller passes the constant), so tests set their own value. For AC-005/AC-007 the extracted v1.5.14 is useful as an "older" installation; a "current" installation for AC-003/AC-005 is the extracted latest beta, or a server folder built from the ticket branch, with the minimum constant set accordingly in the test build.
