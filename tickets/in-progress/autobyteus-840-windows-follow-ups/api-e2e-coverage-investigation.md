# API/E2E Coverage Investigation — autobyteus-840 part 1 (FU-792-14 "Restart now")

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (part 1 Approved, SR-001); all paths here are in this ticket folder
- Investigation Notes: `investigation-notes.md` (P-1…P-3)
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (Small / Low)
- Supplemental Task Artifacts: `evidence/P-1-shutdown-probe.log`, `source-follow-ups-792.md`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable` (not selected)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable` (direct route)
- API/E2E Revision Record: created with the first completed result
- Current Investigation Round: 1
- Trigger: implementation handoff, direct API/E2E; source `ced93e8ea9`, head `309b61f9e9`, base `origin/personal` `960f5cdd2f`
- Prior Investigation Reviewed: none
- Written: 2026-12-14, after case API-840-03 had already run (a probe on the Mac; it changes no test or plan below)

## Current Requirement And Design Basis

On Windows, "Restart now" must restart the PC from the unelevated app (REQ-1, AC-1). A refused restart shows a plain line and Copy details, keeps Restart now and Later, and the app keeps running (REQ-2, AC-2). Nothing else in setup changes (REQ-3, AC-3). Cause measured on the founder's PC: the app left `COMPUTERNAME` out of the environment of Windows programs, so `shutdown.exe` exited 203 (P-1).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-1 (WSL was off, the app turned it on, the user clicks "Restart now").
- Real-use scenarios added: Windows refuses the restart and the user clicks again (UC-1; real refusals: a restart is already scheduled, a policy forbids it).
- Scenarios that fit no listed use case: None.
- Scenarios rejected as contrived: None recorded by the designer.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-1 restart | Changed | P-1, design change 1 | Prove the real `shutdown.exe` accepts the built code's request on a real PC |
| UC-1 refused restart | New | design changes 2–4, DEC-2 | Prove main code, IPC, screen |
| Other setup steps | Passing through | REQ-3 | Existing tests unchanged |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | `windows-setup:act` shape unchanged | — | — | — |
| Frontend component / state | Yes | first-start view, two locale lines | component spec, IMP-07 | none material | reuse |
| Desktop shell / Electron-specific | Yes | `WslHost` environment, `WindowsSetup` catch | unit specs with fakes | real Windows `shutdown.exe`; real IPC and preload | real PC probe; Electron probe on the Mac |
| Process / lifecycle | Yes | the PC restart itself | — | full click → restart → RunOnce resume | next beta's first start with WSL off (FU-792-11 step 2) |
| Other rows of the template | No | — | — | — | — |

## Project Execution Discovery

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups`
- Stack: Electron desktop app (TypeScript main process, Nuxt renderer)
- Project testing guideline: `TESTING.md` (repository root), catalog `TEST-CATALOG.md`
- Changed build-input paths: None (implementation handoff, confirmed against `git diff --stat`); no fresh-start build
- Secrets needed: N/A

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project rules | evidence named by case ID with header; `env -i` with scratch HOME for test runs |
| implementation handoff, "For API/E2E" | ticket | founder's PC is in the FU-792-11 run: install or change nothing there without his word |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Compiled main process | `autobyteus-web` | `tsc -p electron/tsconfig.json --outDir <scratch>/840/built` | outside the worktree | exit 0 | delete scratch |
| Electron 42.11.16 (Mac probe) | scratch | `env -i … Electron main.js <built> <scratch>` | hidden window, own userData | probe prints result | exits itself |
| Installed beta.2 runtime (PC probe) | `D:\autobyteus-test\clean792\840` | `AutoByteus.exe` with `ELECTRON_RUN_AS_NODE=1`, unelevated `/it` scheduled task | founder's logged-on session | `done.txt` | delete folder and task |

| Data / Fixture / Identity Need | Existing Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Founder's unelevated Windows session | scheduled task, RunLevel Limited | every restart asked for is 600 s ahead and cancelled with `shutdown /a`, also by the launcher script if the probe dies | none left |

## Independent Group Pick

The implementation handoff's plan had already been read when this pick was written.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `desktop-shell` | Windows program runner, setup state, first-start screen | 3 (rejecting replaced by a returned state) |
| `others` | every ticket | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `desktop-shell` | Both | reuses the implementation's runs; adds real-surface probes |
| `others` | Both | reuses IMP-04, IMP-06 |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `electron/windows/__tests__/desktop-shell/wslHost.spec.ts` | programs get `COMPUTERNAME`, not in `WSLENV` | AC-1 | Still Valid | added by IR-001 | reuse |
| `electron/windows/__tests__/desktop-shell/windowsSetup.spec.ts` | Later / Restart now; refused restart stays pending and retries | AC-2, AC-3 | Still Valid | diff only adds | reuse |
| `components/windowsSetup/__tests__/desktop-shell/WindowsSetup.spec.ts` | line and Copy details only with `detail`, en and zh-CN | AC-2 | Still Valid | diff only adds | reuse |
| `electron/windows/__tests__/desktop-shell/windowsPortHolder.spec.ts` | fakes `run` | — | Still Valid | untouched boundary | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-840-01 | UC-1 / AC-1 | real Windows, unelevated session | Temporary Probe | installed beta.2 `run('/r /t 600')` (control, expect 203); built fix `run('/r /t 600')` (expect accepted), `/a`; built `act('restartNow')` with its 0 s turned into 600 s, `/a` | needs a real PC; not durable |
| API-840-02 | UC-1 / AC-2 | real Windows refusal in built main code | Temporary Probe | while a restart is scheduled, built `act('restartNow')`: expect refusal, `RESTART_PENDING` with Windows' text | a natural refusal, same PC run |
| API-840-03 | UC-1 / AC-2 | real Electron IPC, preload, publish | Temporary Probe | two refused clicks through `window.electronAPI`; control on base code | the seam unit tests fake; Windows services only compose on win32 |
| API-840-04 | UC-1 / AC-2 | first-start screen | Reused | IMP-07, `WindowsSetup.spec.ts` in IMP-02 | ran at `ced93e8ea9` / same files; unchanged since |
| API-840-05 | UC-1 / AC-3 and all | repository suites and gates | Reused | IMP-02, IMP-03, IMP-04, IMP-05, IMP-06, IMP-08 | head adds only `tickets/` |
| API-840-06 | UC-1 / AC-1 | the real restart and the continuation after sign-in | Journey | from the unelevated session, the built fix's `act('restartNow')` unaltered (`/r /t 0`); the PC restarts; the founder signs in; AutoByteus reopens from RunOnce and continues | added when the founder allowed the PC test ("you can do whatever you want"): the PC is now in the one state AC-1 describes; only the button press is replaced (its path to `act` is API-840-03) |

- Test progress log needed: Yes

## Durable Coverage To Add / Update / Remove

None. The implementation's added cases cover the changed boundaries that can be tested without Windows.

## Desktop Application Validation Plan

- Shell: Electron. Web-equivalent behavior: the first-start screen (IMP-07). Shell-specific: the environment given to Windows programs, the catch in the main process, IPC.
- The founder's app and data on the Mac are not touched; on the PC nothing is installed or changed, and the app he has open is not stopped.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Click "Restart now" → PC restarts → app reopens and continues | needs a build with the fix and a first start with WSL off | resume step (RunOnce) unchanged; restart command proven by API-840-01 | No (I run FU-792-11 step 2 with him) | next beta, FU-792-11 step 2 (design spec, Tests) |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes (API-840-01/02 wait for the founder's OK)
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: No
- Reroute Required Before Validation Execution: No
