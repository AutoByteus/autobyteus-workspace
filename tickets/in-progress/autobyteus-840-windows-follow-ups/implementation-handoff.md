# Implementation handoff — autobyteus-840 part 1 (FU-792-14: "Restart now") • IR-001

**Ready for direct API/E2E validation (Small / Low). Not proven on a real Windows PC: AC-1 is API/E2E's.** Source and tests at `ced93e8ea9` on `codex/autobyteus-840-windows-follow-ups`, base `origin/personal` `960f5cdd2f`. Not pushed.

## Upstream artifact package

All in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups/tickets/in-progress/autobyteus-840-windows-follow-ups`: `requirements-doc.md` (part 1 Approved), `investigation-notes.md` (P-1…P-3), `design-spec.md`, `solution-revision-record.md` (SR-001), `handoff-design.md`, `evidence/P-1-shutdown-probe.log`. Design and architecture review: N/A, not selected.

- Implementation cycle: Initial. Revision record: [implementation-revision-record.md](implementation-revision-record.md), IR-001. CRR, API-REV, DR: N/A.

## Routing classification

- Task size **Small**, architectural risk **Low** (design spec, Classification): **confirmed**. Three source files and one line in each of two locale files; no contract, data or setup-order change; C-W5's shape unchanged.
- Route: direct API/E2E. Lightweight implementation self-review: **Yes** (the whole source diff against the design). No design impact or escalation.

## Behavior trace

| UC / AC | Implemented path | Result |
| --- | --- | --- |
| UC-1, REQ-1, AC-1 | `WindowsFirstStartView` → `windows-setup:act` → `WindowsSetup.act('restartNow')` → `WslHost.run('shutdown.exe', ['/r','/t','0'])`; `wslHost.ts` `environment()` now carries `COMPUTERNAME`, not named in `WSLENV` | The cause P-1 measured is removed. **Not run on Windows.** |
| REQ-2, AC-2 | `windowsSetup.ts` `restartWindows()` catches a refusal, logs it, keeps `RESTART_PENDING` with the command's text as `detail`, and returns the state. `WindowsFirstStartView.vue` then shows `windowsFirstStart.restartFailed` (en, zh-CN, the DEC-2 text) and Copy details; Restart now and Later stay | Unit and component tests; clicked through in a browser preview |
| REQ-3, AC-3 | No other setup step, the RunOnce entry and the IPC contract unchanged | Existing setup tests pass unchanged |

Changes stayed within the requirements' Scope Guardrail: **Yes**.

## Assumptions, risks, design health

- `environment()` also serves `wsl.exe`, `reg.exe`, `powershell`, `netstat` and `tasklist`; adding one variable changes nothing for them (P-3). Checked in unit tests only.
- The detail is `shutdown.exe`'s own message. On a Windows with a non-UTF-8 console code page it may copy garbled, as other command errors here would; it is never shown on screen.
- Design assessment matched. No compatibility path, no dead code, no shared structure widened. Nonempty lines: `windowsSetup.ts` 185, `wslHost.ts` 73, `WindowsFirstStartView.vue` 160. B.7 / persisted data: **Not Affected**.

## Test Impact Plan

Written before any code change (at `fd2dddec5e`); it did not grow.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `desktop-shell` | The change is in the Windows node's program runner and setup state (`electron/windows`) and its first-start screen (`components/windowsSetup`) | 3: `restartNow` returns the state instead of rejecting |
| `others` | Runs on every ticket; holds the localization and web boundary guards | — |

Unaffected areas: every other group. The change touches one Windows desktop command, the setup state it leaves behind and one screen; no server code, shared type, GraphQL field, stored data or run behavior.

| Name or owner | Command | Tests found |
| --- | --- | --- |
| `restartNow` | `git grep -l restartNow -- '*.spec.ts' '*.test.ts' '*.test.mjs' '*-probe.mjs' '*e2e*'` | `windowsSetup.spec.ts` |
| first-start test IDs and `windowsFirstStart.*` keys | same, for `windows-restart-now\|windows-first-start\|windowsFirstStart\.` | `WindowsSetup.spec.ts` |
| `WslHost` | same, for `WslHost\b` | `wslHost.spec.ts`, `windowsPortHolder.spec.ts` |
| `COMPUTERNAME` | same | none |

| Test path or case | Group | Decision | AC |
| --- | --- | --- | --- |
| `electron/windows/__tests__/desktop-shell/wslHost.spec.ts`: `run` and `hold` carry `COMPUTERNAME`, not in `WSLENV` | `desktop-shell` | Add | AC-1 |
| `electron/windows/__tests__/desktop-shell/windowsSetup.spec.ts`: a refused restart does not throw, stays pending, keeps the text, can be retried | `desktop-shell` | Add | AC-2 |
| same file, the existing Later / Restart now case | `desktop-shell` | Still Valid | AC-3 |
| `components/windowsSetup/__tests__/desktop-shell/WindowsSetup.spec.ts`: the line and Copy details only with `detail`, en and zh-CN | `desktop-shell` | Add | AC-2 |
| `windowsPortHolder.spec.ts` (fakes `run`) | `desktop-shell` | Still Valid | — |

No file added or moved, so the catalog is unchanged.

## Checks Run

macOS 26.5.2 arm64, Node 22.23.1, `env -i` with scratch HOME/TMPDIR, one heavy run at a time; load 40–70. Commands, time, load, HEAD and uncommitted source files are in each log.

| Check and evidence | Commit | Code exercised | Result and locator |
| --- | --- | --- | --- |
| [IMP-01](evidence/IMP-01-red.log) | `fd2dddec5e` + the new cases | `electron/windows/`, `components/windowsSetup/` before the fix | Expected Fail: the 3 new cases only ("2 failed \| 61 passed (63)", "1 failed \| 26 passed (27)") |
| [IMP-02](evidence/IMP-02-green.log) | `fd2dddec5e` + changes (as `ced93e8ea9`) | `electron/windows/`, `electron/application/`, setup, Extensions and shared-folders store specs | Pass, "123 passed (123)", "63 passed (63)" |
| [IMP-03](evidence/IMP-03-gates.log) | `ced93e8ea9` | Web type gate, web and localization boundaries and literals, module cycles (`--ticket`), catalog, licensing, hygiene | Pass: "85 in 35 files (baseline 85 in 35 files)", "no new reciprocal folder pair", "review: no finding", "OK" |
| [IMP-04](evidence/IMP-04-web-groups.log) | `ced93e8ea9` | The **whole** Electron suite; the web specs of `desktop-shell` and `others` | Web pass, "71 passed \| 1 skipped (72)". Electron **1 failed \| 689 passed (690)**: `PortOwnerInspectorFaults.spec.ts` deadline case, see IMP-05 |
| [IMP-05](evidence/IMP-05-inspector-rerun.log) | `ced93e8ea9` | That file alone, three times | Pass, "11 passed (11)" three times. A known load flake in code this change does not touch (first recorded as FU-749-06), so no new follow-up |
| [IMP-06](evidence/IMP-06-others.log) | `ced93e8ea9` | `others` outside the web: server (35 files), scripts, `autobyteus-ts`, both harnesses | Server "162 passed (162)", scripts "# pass 116", `autobyteus-ts` "4 passed (4)", conversation order "85 passed (85)". **`native-input-history` cannot load**, as on the base (recorded and sent as autobyteus-823 FU-001) |
| [IMP-07](evidence/IMP-07-restart-view.log) · [script](evidence/IMP-07-restart-view.mjs) | `ced93e8ea9` | Real `WindowsSetup.vue`, first-start view and stores in headless Chrome; the desktop side refuses Restart now | Pass: `[ 'pending-en', 'refused-en', 'refused-zh', 'later-zh' ]`, `errors: []` |
| [IMP-08](evidence/IMP-08-server-typecheck.log) | `ced93e8ea9` | Server type gate (both gates are required by TESTING.md) | Pass: "848 in 275 files (baseline 848 in 275 files)" |

- Base merged this round: **No.** `origin/personal` (`a84038fd56` at handoff) is 13 commits ahead; they change nothing outside `tickets/`.
- Fresh-start build: **not required** by TESTING.md (no changed path is a build input; no new workspace import).
- **Not run:** anything on a real Windows PC (AC-1), the four web probes of the two groups (they drive other surfaces), packaging, CI, the desktop app, Docker, live tests.

## Rendered result

- Surface: the Windows first start, step 1 with a pending restart. States: before a refusal, after it, after Later; 1024×640 en and 440×640 zh-CN.
- [before](evidence/IMP-07-pending-en.png) (unchanged screen), [refused, en](evidence/IMP-07-refused-en.png), [refused, zh-CN narrow](evidence/IMP-07-refused-zh.png), [then Later](evidence/IMP-07-later-zh.png). The line sits above the buttons in the step's problem color, is announced as an alert, wraps without clipping; Copy details works from the keyboard; the command's raw text is not on screen.
- A component preview with a faked desktop side, not the Windows app.

## For API/E2E

The founder's PC is in the middle of 792's FU-792-11 run: coordinate PC checks with it, and install or change nothing there without his word.

- **AC-1:** from the built Electron main code in his unelevated session, `WslHost.run('shutdown.exe', ['/r','/t','600'])` returns 0, then `shutdown /a`. The real click and restart belongs to the next beta's first start with WSL off (FU-792-11 step 2), as the design says.
- **AC-2:** on a build, make the restart call fail and check the line, Copy details and that the app keeps running.
- **AC-3:** the setup specs above.
