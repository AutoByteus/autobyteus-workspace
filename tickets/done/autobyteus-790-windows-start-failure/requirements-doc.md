# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002`
- Package identifier: `autobyteus-790-windows-start-failure`
- Request / ticket: Project Task `autobyteus-790` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by (the user, or the delegating agent's address): `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word of 2026-12-11
- Requirements owner: Solution Designer
- Date: 2026-12-11
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Task's "Then the fix, in this ticket if small (L50)" and my message to the founder in this conversation, 2026-12-11 (SR-001)
- Exact approved requirements baseline / solution revision: this document at SR-002 (SR-001 plus the PM's delivery items of 2026-12-11: AC-002 upgrade path, DEC-003 delivery route, DEC-004, cleanup CLN-001)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: since release 1.5.9 (2026-10-28) the Windows desktop app does not start on any Windows machine. Its embedded
  server sends the desktop shell a "ready" message over the process IPC channel and starts a 250 ms timer for the
  confirmation; then start-up runs the database migrations synchronously (0.8 s with nothing to apply, ~10 s on a
  first start). On Windows the confirmation of a pipe write arrives only in a later event-loop phase than the overdue
  timer, so the server judges its IPC broken, cancels its own start-up and exits with code 1, without writing any
  reason. Reproduced on native x64 Windows with the published installers and proven by a control (investigation
  notes, RUN-3/RUN-4).
- Affected actors or systems: every Windows desktop user of 1.5.9 to 1.5.16-beta.4; the embedded server's shutdown
  owner (`autobyteus-server-ts/src/shutdown/server-process-shutdown.ts`).
- Desired outcome: the Windows desktop app starts again; a server that ends itself because its IPC really failed says
  why; a test catches this ordering on any machine.
- Observable definition of success: AC-001 to AC-005.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Windows desktop user | Open AutoByteus | The app starts; existing data is kept | Must not need to delete his data folder |
| The founder | Decide release; know which versions are affected | Clear statement: 1.5.8 starts, 1.5.9–1.5.16-beta.4 do not | Any release needs his word |
| Desktop shell (Electron) | Start the server, ask it to stop, read its result | The shutdown IPC contract unchanged | Same release as the server (DESIGN.md rule 9) |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A Windows user opens the installed desktop app (fresh or existing data folder) | The shell starts the embedded server; the server sends "ready", runs migrations (blocking), opens the database, vault and app data, listens; the app opens | — | Changed | Server exits 1 after the database opens, every start (RUN-2, RUN-4; the user's `app.log`) | The server starts however long the synchronous start-up work takes | Supported Normal Scenario: the published Windows installer (`RELEASE.md` Desktop Release) |
| UC-002 | System | The shell asks a running (or still starting) server to stop: app quit, update restart | Server receives the "request" message, cleans up (bounded), sweeps its process tree, sends "complete" (or "failed"), exits 0 (or 1) | Cleanup fails or overruns: "failed", exit 1, a reason line | Passing through | `server-process-shutdown.ts:57-87`; unit tests `tests/unit/shutdown/server-process-shutdown.test.ts` | Same as current | Supported: the shutdown wire contract shared with `autobyteus-web/electron/server/managedBackendShutdownClient.ts` |
| UC-003 | System | The IPC channel to the shell really fails (the "ready" send returns an error: shell gone or channel closed) | The server ends itself, bounded: cleanup, sweep, "failed" if it can, exit 1 | — | Changed (adds a reason line) | Ends with exit 1 and no reason line (`server-process-shutdown.ts:46-48, 74`) | Same end, and it writes one reason line to its log (server.log and stderr) | Supported: the existing readiness contract (autobyteus-284 lineage, commit `54bd74c837`) |
| UC-004 | System | The server stops while the "ready" confirmation never arrived (no callback at all) | Shutdown still ends, bounded, with exit 1 and "failed" | — | Passing through | Bounded by the 250 ms send limit (unit test "bounds missing send flush callbacks") | Same end: bounded, exit 1 | Supported: the same unit-test contract |
| UC-005 | System | macOS and Linux desktop start | As UC-001 | — | Passing through | Starts (the founder's daily app; the macOS ordering delivers the confirmation first) | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| The clues in the Task (install on D: with data on C:, the Administrator account, a redirected profile, antivirus, Windows Server) as causes | Rejected | The failure happens on a fresh default install as `runneradmin` with real-time protection off, on C: and on D: alike | RUN-2 (four jobs) |
| Making the server tolerate a shell of another version | `Technically Possible but Unsupported/Contrived` | Shell and server are one release (DESIGN.md rule 9) | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 and UC-003; the regression check for UC-001's ordering (REQ-004).

### Out Of Scope

- A Windows start check in the release workflow (proposed as follow-up FU-001, as the Task says).
- A release (the founder's word; DEC-003).
- The shell's start-up error message and its handling of a server that exits before health (unchanged; the reason now
  comes from the server's own log).
- The "Unable to resolve Prisma engine override paths" warning (harmless: the migrations succeed with the default
  engine resolution on the runner too; FU-002).
- Project rule files `TESTING.md`, `DESIGN.md`, `RELEASE.md`: not changed by this ticket.

### Non-Goals

- Making start-up asynchronous (the synchronous migrations stay; the fix must not depend on how long they take).

### Preserved Behavior Boundary

UC-002, UC-004, UC-005; the shutdown wire literals (`SHUTDOWN_WIRE`) and their pairing test.

### Prerequisites

None.

### Review Authority

Blocking findings cite a UC/REQ/AC ID; new behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A delayed confirmation of the server's "ready" IPC message never counts as an IPC failure, whatever the synchronous start-up work before the first event-loop turn costs. Only a send error does. | UC-001, UC-003 | Critical | The timer measured event-loop blocking, not the IPC | RUN-4 control: the same 1.5.15 with only the limit raised starts; the confirmation took 4.2–4.5 s with no error | The Task, "the fix" |
| REQ-002 | A stop while the "ready" confirmation is still missing stays bounded and ends with exit 1 and "failed", as today | UC-004 | High | Shutdown must never hang on a silent channel | Existing unit test | Preserved |
| REQ-003 | When the server ends itself because the "ready" send failed, it writes one error line naming the IPC failure before it exits | UC-003 | High | The user's failure left no reason anywhere; nobody could tell why | Read: the code=1 path for a transport failure logs nothing (`server-process-shutdown.ts:74`) | Solution Designer, DEC-002 |
| REQ-004 | A server unit test reproduces the Windows ordering on any OS: the "ready" confirmation is delivered as an I/O completion after a synchronous block longer than 250 ms; it fails on the current code and passes with the fix | UC-001 | High | The stage that let it through has no Windows start test; the earliest stage that can reproduce the ordering is a unit test (project-documents.md, a later stage caught it) | Probe `evidence/probe/windows-ipc-ordering-probe.mjs`: requested=true after a 400 ms block, false after 100 ms, on macOS with the real module | Solution Designer |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 | UC-001 | Unit test: fake IPC confirms "ready" as an I/O completion; a synchronous block > 250 ms before the first await | No shutdown is requested; start-up continues; no exit | — | New unit test, red on the base commit, green with the fix |
| AC-002 | REQ-001 | UC-001 | The Windows desktop app built from the fix, on a Windows runner: (a) fresh install, fresh data folder, then a second start on that data; (b) the user's path: published 1.5.15 installed and started (fails), then the fixed build installed over it with the same data folder, then started | The embedded server listens on every start ("Server listening on" in `server.log`; the app reaches "running"); in (b) the data folder from the failed 1.5.15 start is used as is | — | A build of the ticket branch (`pnpm release:test --ref <branch>`, RELEASE.md) installed and started on a Windows runner with the diagnostic workflow of this ticket; DEC-001, DEC-003 |
| AC-003 | REQ-003 | UC-003 | Unit test: the "ready" send calls back with an error during start-up | Shutdown is requested, exit 1, "failed" sent if possible, and one error line names the readiness failure | — | Unit test |
| AC-004 | REQ-002 | UC-004 | Unit test: send never calls back; a stop is requested | Ends bounded (well under 1 s of fake time), exit 1 | — | Existing unit test kept |
| AC-005 | — | UC-002, UC-005 | Existing shutdown and desktop server-manager tests | Pass unchanged | — | Existing suites |

## UI, Interaction, And Experience Requirements

- Applicable: `No` (N/A — not applicable)

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. The fix changes no stored data; the user's existing data folder (an
  already migrated database, `.env`) is used as is. The failed starts wrote nothing harmful (they applied migrations,
  which are complete and current).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Node.js IPC (`process.send` with callback) on Windows named pipes | The callback can arrive after timers that were due during a synchronous block | RUN-4 measurement (callback 4214 ms after send, 1 ms after the 250 ms timer fired) | None for the fix: it no longer races a timer |
| Shutdown wire (`SHUTDOWN_WIRE`) shared with the shell | Unchanged | `server-process-shutdown.ts:2-7`, pairing unit test | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `evidence/diag-windows-desktop-start.yml`, `evidence/diag-hook.mjs` | The diagnostic workflow and hook used on the throwaway branch | AC-002 | Evidence | Not behavior-defining |
| `evidence/probe/windows-ipc-ordering-probe.mjs` | Reproduction on any OS | REQ-004, AC-001 | Evidence | Not behavior-defining |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The user ran the published stable 1.5.15 Windows installer | The reproduction uses it | His `app.log` updater line; RUN-2 shows the identical signature | Confirmed |
| ASM-002 | The user's failure is this cause | His log matches the reproduction line for line (migrations, pool, exit 1 25–40 ms later, no reason) | His `server.log`, if it arrives, will end at the same pool line | Supported (not his log) |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Where to reproduce: the Windows 11 ARM VM on the founder's Mac, or a one-off GitHub Actions Windows runner | The Task orders the VM first and offers the runner "if the team thinks it helps" | Runner: native x64 Windows, a D: drive, no cost on the Mac, minutes. VM: ARM emulating x64, hours to set up, a Windows licence question (investigation notes, LIC-001), Mac load 80 at 17:54 | Runner first on a throwaway branch (never merged, deleted after), founder told before the push. It reproduced and proved the cause, so the VM was not built; nothing was installed on the Mac. The runner also serves AC-002 | Solution Designer | Decided |
| DEC-002 | Should a self-ended server log a reason line (REQ-003) | Without it this failure was invisible | The code=1 transport path is the only silent exit | Yes: one error line, no new protocol; the shell already logs the server's stderr and `server.log` keeps it | Solution Designer | Decided |
| DEC-003 | Release of the fix, and how it reaches the user who wrote the log | Windows has not started since 1.5.9; his app is stable 1.5.15 | (1) Channel: his app follows the stable channel (default `stable`; `allowPrerelease` only on the beta channel, `autobyteus-web/electron/updater/appUpdater.ts:394`, `appUpdateChannelStore.ts:7`), so a beta never reaches him. (2) In-app update cannot help a user whose app does not start (Read, v1.5.15 code, not run): the updater does check and finds a newer stable (his log lines 63-64), but it never downloads by itself (`autoDownload = false`, `appUpdater.ts:115`) and the only controls are behind the full-window start-up error screen (`ServerLoading.vue`, `z-index: 9999`, buttons: restart server, health check, reset data); the notification panel (`z-[90]`) and its sidebar entry are under it or not rendered (`app.vue` `isAppReady` false). (3) So he reinstalls: download the fixed stable installer from the website or the GitHub release and install it over 1.5.15; the per-user installer keeps his data folder (`%USERPROFILE%\.autobyteus`), which AC-002 (b) proves | Recommend a **stable** patch release (1.5.16, or the next stable number delivery's release guide gives) as soon as AC-002 passes: only a stable release reaches him and the website (DEC-004), and the change is one owner's bounded fix. Tell him through the founder: "download the new version from the website and install it over the old one; your data stays". The founder decides when | The founder | Needs user (asked at delivery) |
| DEC-004 | Should the website's Windows download say something until the fixed release is out | Fact: the website offers the newest stable release's installers (`autobyteus-com-workspace/server/downloads/download-catalog.ts:223-229`), which is 1.5.15 today (published 2026-12-07T19:45Z), and that Windows installer does not start on any Windows machine (RUN-2, RUN-4); the same holds for every Windows download since 1.5.9 | — | No recommendation beyond the fact; a note is the founder's call and belongs to the website repository | The founder | Needs user (information) |

## Cleanup Owed By This Ticket

| ID | Item | Where | Owner | When | Status |
| --- | --- | --- | --- | --- | --- |
| CLN-001 | Throwaway branch `diag/autobyteus-790-windows-start` (pushed to origin 2026-12-11 after telling the founder in the conversation), its workflow runs 48830628625, 48831179244, 48832397311, 48833898422 and any later AC-002 runs, and their uploaded artifacts (logs; no installer was uploaded: the 1.5.15 and 1.5.16-beta.4, 1.5.14, 1.5.9, 1.5.8 installers were downloaded only on the ephemeral runners) | GitHub AutoByteus/autobyteus-workspace | Solution Designer | After AC-002 passes, before Terminal | Open; verify with `git ls-remote origin diag/autobyteus-790-windows-start` (empty), `gh run list --branch diag/autobyteus-790-windows-start` (empty) |
| CLN-002 | Nothing installed or downloaded on the founder's Mac (no VM, no UTM, no ISO) | founder's Mac | — | — | Nothing to remove (DEC-001) |

The logs the ticket keeps are copied into `evidence/run-*/` (runner paths only, no private data).

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-003 | AC-001, AC-002 | RUN-4 |
| REQ-002 | UC-004 | AC-004 | — |
| REQ-003 | UC-003 | AC-003 | — |
| REQ-004 | UC-001 | AC-001 | probe |

## Architecture Phase Input

- Approved use cases: UC-001 to UC-005.
- Constraints: shutdown wire literals unchanged; bounded shutdown preserved; no change to start-up order.
- Technical facts verified: see investigation notes RUN-2 to RUN-4 and the probe.

## Readiness Check

### Content Ready For Approval

- Every use case listed with status, current and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Each use case has a supported scenario basis, rejected scenarios recorded: `Yes`
- Product design and supplemental evidence integrated: `N/A`
- UI/UX approval basis: `N/A`
- Material assumptions and decisions visible: `Yes`
- Content ready for approval: `Yes`

### Approved Basis Ready For Design

- Approval recorded: `Yes` (within the direction; founder informed)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
