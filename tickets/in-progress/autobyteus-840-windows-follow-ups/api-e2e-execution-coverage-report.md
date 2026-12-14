# API/E2E Execution Coverage Report — autobyteus-840 part 1 (FU-792-14 "Restart now")

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, implementation handoff (IR-001), direct API/E2E
- Prior round reviewed: none
- Base merged since the prior round: No. `origin/personal` was 13 commits ahead at handoff, all under `tickets/` (implementation handoff)
- Deviations from the plan: API-840-06 (a real restart) was added after the founder allowed the PC test; API-840-03 ran before the plan was written down
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups/tickets/in-progress/autobyteus-840-windows-follow-ups/evidence`

## Routing Classification

- Task size: Small
- Architectural risk: Low
- Input route: Direct Low-Risk
- Successful-output route: Delivery
- Proportional test-code review decision: Not Required — direct low-risk route

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `309b61f9e9` (source `ced93e8ea9`) | founder's PC, Windows 11 Home 10.0.22631 x64 | main-process code compiled with `tsc -p electron/tsconfig.json`, run by the installed v1.5.17-beta.2 (Electron 42.11.16) | logged-on user, not elevated; WSL just turned on by the app, restart pending |
| ENV-2 | same | founder's Mac, macOS 26.5.2 arm64 | same compiled code in Electron 42.11.16 | scratch HOME and userData, hidden window |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-840-01 | UC-1 / AC-1 | real `shutdown.exe`, unelevated | installed beta.2 `run('/r /t 600')`, then the fix's, then built `act('restartNow')` with 0 s turned into 600 s; `shutdown /a` after each accepted request | ENV-1 | Pass | `API-840-01-real-pc-shutdown.log`, `API-840-01-probe.js`, `API-840-01-run.ps1` | `A installed beta.2 \| run() failed: exit 203`; `B fix, AC-1 \| run() returned: Windows accepted the restart`; `G end \| shutdown /a: exit 1116` | System log shows each request (1074) and cancellation (1075) |
| API-840-02 | UC-1 / AC-2 | real Windows refusal in built main code | built `act('restartNow')` while a restart was already scheduled | ENV-1 | Pass | same log | `C fix, AC-2 ... RESTART_PENDING \| detail: "A system shutdown has already been scheduled.(1190)"` | |
| API-840-03 | UC-1 / AC-2 | real IPC, preload, state publish | two refused clicks through `window.electronAPI`; same on base code | ENV-2 | Pass | `API-840-03-electron-ipc.log`, `API-840-03-electron-ipc-probe.js` | fix: `"rejected": null` twice, two published states with `detail`, `window alive: true`; control: `Error invoking remote method`, `"published": []` | only the Windows command is replaced |
| API-840-04 | UC-1 / AC-2 | first-start screen | Reused `IMP-07`, `IMP-02` | — | Pass | — | — | same source; I opened `IMP-07-refused-en.png`: line, Restart now, Later, Copy details |
| API-840-05 | UC-1 / AC-3 | suites and gates | Reused `IMP-02`, `IMP-03`, `IMP-04`, `IMP-05`, `IMP-06`, `IMP-08` | — | Pass | — | — | head adds only `tickets/`; no line removed from any spec; `IMP-04`'s one failure is the known load flake (FU-749-06), 3/3 alone |
| API-840-06 | UC-1 / AC-1 | the real restart and continuation | built fix `act('restartNow')` unaltered (`/r /t 0`); the founder signs in | ENV-1 | Pass | `API-840-06-real-restart.log`, `API-840-06-restart.js`, `API-840-06-reopened-after-restart.png` | 1074 at `09:56:11`; sign-in `09:56:42`; `09:57:03 ... AutoByteus.exe" --resume-wsl=D` with parent `explorer`; screen "Welcome back. Setup continues." | replaces the button press only |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-1 | Yes | API-840-06, API-840-01 | Proven | The button was not pressed on a build containing the fix (none exists). Its path to `act` is API-840-03 and the component spec. The next beta's first start with WSL off presses it (FU-792-11 step 2, design spec). |
| AC-2 | Yes | API-840-02, API-840-03, API-840-04 | Proven | — |
| AC-3 | No | API-840-05 | Proven | — |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 98% | 01, 02, 03, 06 | button press on a fixed build | next beta |
| Changed-boundary execution directness | 75% | 98% | 01, 06 | caller was a second AutoByteus.exe process in the same session, not the app's own | next beta |
| Cross-boundary integration realism and mock gap | 75% | 95% | 03, 06 | button → IPC not run on Windows with the fix | next beta |
| Environment, configuration, identity, and fixture fidelity | 50% | 96% | 01, 06: the founder's PC, unelevated, the one real state | one Windows PC, one edition | FU-792-11 on more PCs |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 96% | 02, 03, 06 | a policy refusal not tried; same path | — |
| User-surface and desktop-shell confidence | 90% | 92% | 03, 04, 06 | the new line not seen inside a Windows build | next beta |
| Durable regression coverage quality and relevance | 95% | 95% | 05 | no test can show Windows accepts the command | — |

- Overall post-repository confidence: 78.6%
- Overall final confidence: **95.7%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: Yes
- Any final applicable category below 90%: No
- Default 95% target met: Yes
- Confidence-limiting residual risks: the button and the new line have not been used on an installed build with the fix

## Broader Validation Decision

- Decision: Required
- Execution mode: Project Desktop Validation (real Windows PC) and Lifecycle (real restart); Electron probe
- Gap addressed: unit tests fake both Windows and the IPC seam; the bug itself was one only real Windows shows
- Browser validation needed: No new run; the screen is covered by IMP-07

## Desktop Application Validation

- Approach executed: as planned, plus API-840-06
- Web-equivalent: API-840-04. Shell-specific and lifecycle: 01, 02, 03, 06
- Effect on a running application: the founder's beta.2 app on the PC was closed by the real restart, with his approval, and reopened by itself. None on the Mac.
- Not directly proven: see Scorecard

## Compatibility / Legacy Scope Check

- Backward compatibility in scope: No
- Compatibility-only behavior observed: No
- Durable coverage for compatibility-only behavior: No

## Durable Coverage Changed In The Codebase

- Added, updated, or removed by API/E2E this round: No

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Button press (01, 02, 06) | called `WindowsSetup.act` with the pending state set | no build with the fix | IPC proven separately |
| `shutdown.exe` (03) | real child process printing the P-1 message, exit 203 | Mac | real refusal proven by 02 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| PC: `D:\autobyteus-test\clean792\840`, tasks `ab-840-test`, `ab-840-restart` | Yes | removed | gone; no restart left scheduled |
| Mac scratch (compiled code, probe homes) | Yes | kept until FU-792-11 ends, then removed | — |

## Latest Authoritative Result

- Result: **Pass**
- Criteria not proven, user-only, or accepted risk: None
- Evidence decisions requested: None
- Next recipient: `/delivery_engineer`
- Notes: For the release: FU-792-11 step 2 on the next beta should press "Restart now" on a PC whose WSL is off. On the founder's PC that means turning WSL off again first.
