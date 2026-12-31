# API/E2E Coverage Investigation: autobyteus-1049 (Windows: the program in its own `App` folder)

The plan. Results, confidence scores and the broader-validation decision are in the execution coverage report.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004; DEC-007 added by SR-005)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-005)
- Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts: `evidence/control/`, `follow-ups.md`
- Design Review Report: `design-review-report.md`; Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002)
- Implementation Handoff and Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-002)
- Code Review Report and Revision Record: `code-review-report.md`, `code-review-revision-record.md` (CRR-002)
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md`, created after the first result
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: source review Pass (CRR-002, IR-002) from `/code_reviewer`
- Prior Investigation Reviewed: N/A
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The program goes into `<install folder>\App`; the data (`Linux`, `downloads`) stays beside it. For a copy of 1.5.22 or earlier in `X:\AutoByteus`, the new installer removes the old uninstall entry, so that the old uninstaller cannot run over the data, installs into `App`, and deletes the old program files by name. Nothing is moved. Proof on Windows is the point: no installer behaviour has been run there.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-013
- Real-use scenarios added from investigating the implemented behavior: WIN-08 (the person runs the downloaded installer while the app is open). The installer's entry section removes the old uninstall entry before the running-app question is asked (`installer.nsh`, `-abtOldCopy` runs before section "install", which holds `CHECK_APP_RUNNING`), so Cancel there is a real path that nothing upstream names
- Scenarios that fit no listed use case: none
- Scenarios the designer rejected as contrived, not tested: a folder typed inside `Linux`; an old installer run over the new layout by hand

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | REQ-001, REQ-009 | new installs by hand and silent on Windows (WIN-04) |
| UC-002 | Changed | REQ-002, REQ-003, REQ-010 | real first setup per kind of path (WIN-05) |
| UC-003 | Changed | REQ-004, REQ-005, REQ-013 | the released app updates itself (WIN-02); old against new installer on the same data (WIN-01, WIN-03) |
| UC-004 | Changed | REQ-004 | by hand through the pages, twice (WIN-07); with the app open (WIN-08) |
| UC-005 | Changed | REQ-004, REQ-006 | all-users copy from 1.5.17: update, by hand, refused permission (WIN-09, WIN-10) |
| UC-006, UC-007 | Changed | REQ-005, REQ-007 | uninstall with Keep, silent, and Yes (WIN-02, WIN-07, WIN-11) |
| UC-008 | Passing through | AC-016 | copy in another folder updated in place (WIN-14) |
| UC-009, UC-011, UC-013 | Passing through | existing tests | app tests (REU-01, TST-01); the app opens on existing data (WIN-02) |
| UC-010 | Changed | REQ-008 | unit tests (AC-012's intent), also on Windows (TST-01) |
| UC-012 | Changed | REQ-011 | a held file (WIN-12); the installer killed during the copy (WIN-13) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | no server source | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | first-start screen texts, drive list | component spec, rendered screenshots (IMP-04) | the packaged app | Windows runner (WIN-05) |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | Yes | Windows elevation for an all-users copy; folder rights | static spec | the whole of it | Windows runner |
| Desktop renderer / web-equivalent UI | Yes | as Frontend | as Frontend | — | — |
| Desktop shell / Electron integration | Yes | folder rule, registration reading, sharing | unit specs with fakes, on macOS | Windows path handling, real registry and WSL | Windows runner |
| Process / lifecycle | Yes | the NSIS installer and uninstaller; update while the Linux runs | source checks and a compile on macOS | every installer behaviour | Windows runner |
| Persisted-data transition | Yes | the WSL disk must stay where it is | none on Windows | loss of user data | Windows runner |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | `wsl.exe`, electron-updater, electron-builder's templates | spec reads the installed templates | real behaviour | Windows runner |

## Project Execution Discovery

- Assigned task worktree: the ticket worktree `autobyteus-1049-windows-app-folder`
- Project type: Electron 42 desktop app, electron-builder 25.1.8 NSIS installer, pnpm workspace
- Testing guideline: `TESTING.md`; catalog `TEST-CATALOG.md`
- Conflicting or unclear instructions: none
- Changed build-input paths: `autobyteus-web/build/**` (`installer.nsh`, `build.ts`). The fresh-start build for a change that a release path runs is the build-only Desktop Release on the ticket branch (BLD-01; `TESTING.md` "Fresh-start build", `RELEASE.md` "Build-only release run")
- Required secrets: N/A

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | test layers, catalog, build proof, installer refusals, evidence | `pnpm release:test --ref <branch>`; an installer refusal is judged by its dialog and by what stays on disk; committed evidence is public; `scripts/check_secrets.sh` |
| `RELEASE.md` | secret gate before the first push; build-only run | scan `origin/personal..HEAD` first |
| `evidence-decision` DEC-007 (requirements) | what may be pushed and run | ticket branch plus throwaway `e2e/1049-app-folder` (tests only, read permissions, no secret), deleted afterwards; old installers from the GitHub release; never `autobyteus.com/rest/download/…` or the China download server; wait for the disk to be released in AC-001, 002, 005; the old 1.5.21 to 1.5.22 update is the control |
| my note `windows-runner-published-app.md` | runner and app driving | `windows-2025` runs WSL 2; first setup 5 to 12 min; the first try may fail on a PowerShell limit, "Try again" continues; drive the window over CDP |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| GitHub `windows-2025` runners | throwaway branch | push to `e2e/1049-app-folder` | one job per case; each a fresh machine | job result and its artifact | delete branch, runs, artifacts, caches |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| released installers 1.5.17, 1.5.21, 1.5.22 | `gh release download` in the job | public files | the runner is discarded |
| the branch's installer | artifact `windows-x64` of BLD-01 | publishes nothing | expires |
| data as the criteria define it | a small real WSL 2 distribution named `AutoByteus` with a marker, plus a file in `downloads` | runner only | discarded |
| a person's real data | the released app's own first setup, then data made through the app | runner only, no account or key | discarded |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`
- References: design "Persisted Data / State Transition Decision"; handoff "Persisted Data Transition Check"
- Representative existing data and required behavior: the data of an installed released version, at `X:\AutoByteus`, stays byte for byte where it is and works with the new app
- Planned evidence: hashes of the disk file and `downloads` before and after (WIN-01, WIN-03, WIN-07, WIN-09); the released app's own data read by the new app (WIN-02)
- Upstream ambiguity: none

## Independent Group Pick

Written from `TEST-CATALOG.md` and a search of all tests, before the implementation handoff was opened.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `desktop-shell` | the Windows data folder rule, setup's drive preference and `folder`, `distribution()`, sharing, the first-start view | 3 (a default replaced), 6 (where data is stored) |
| `build-release` | `build/windows/installer.nsh`, `build.ts`, the installer specs | 3 |
| `updates` | the installer is what an app update runs; `windowsInstallerUpdate.spec.ts` reads its update hooks | 3 |
| `web-shell` | two first-start texts gained `{{folder}}`, unused ones removed; localization checks | — |
| `others` | every ticket | — |

Search hits outside these groups, found by me: `stores/__tests__/computers/windowsSharedFoldersStore.spec.ts` (`computers`; mocks the refusal, whose code `OURS` is unchanged: keep, run) and `ExtensionsManager.spec.ts` (`extensions`; only uses the Windows setup store: keep). Unaffected: every server group, `autobyteus-ts`, `phone`, `ios-app`, `android-app`.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `desktop-shell`, `build-release`, `updates`, `web-shell`, `others` | Both | results reused (REU-01, REU-02); app tests again on Windows (TST-01) |
| `computers` | Implementation only as a group (mine as one search hit) | its web tests are in IMP-02 (REU-02); nothing more: the page and the store are unchanged |

### Group Evaluation

Judged from the changed test files and the runs on Windows (TST-01). I added, changed and moved no test; these are the implementation's. `scripts/test-catalog/check.mjs` on `192aacc1e5`: 3807 files in 82 groups, OK.

| Group | Touched Test Files | Answer | Reason | Compared With The Plan |
| --- | --- | --- | --- | --- |
| `desktop-shell` | `windowsDistribution.spec.ts` (new), `WindowsSetup.spec.ts`, `windowsSetup.spec.ts`, `windowsStorage.spec.ts`, `wslHost.spec.ts`, `WindowsServerManagerShutdown.spec.ts` | Still one feature | all are about the Windows app's own AutoByteus in WSL or the launch profile, both named by the group's definition | Same |
| `build-release` | `windowsInstallerAppFolder.spec.ts` (new), `windowsInstallerPerUser.spec.ts` | Still one feature | both check the installer the release builds | Same |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `electron/launch-profile/__tests__/windowsDistribution.spec.ts` | install folder, other drive, not `App`, e2e | AC-007, AC-008 | Still Valid | read with `windowsDistribution.ts` | run on Windows (TST-01) |
| `electron/windows/__tests__/desktop-shell/{windowsSetup,wslHost,windowsStorage}.spec.ts` | drive preference, `…\Linux` accepted, sharing refusal | AC-007, AC-008, AC-012 | Still Valid | diff | run on Windows (TST-01) |
| `scripts/__tests__/build-release/windowsInstallerAppFolder.spec.ts`, `windowsInstallerPerUser.spec.ts` | the installer source keeps its invariants; template order | design Guidance | Still Valid (source checks only: they prove no behaviour) | IMP-06 breaks them one by one | keep |
| `electron/updater/__tests__/windowsInstallerUpdate.spec.ts` | update hooks of `customInit` | UC-003 | Still Valid | diff | keep |
| `components/windowsSetup/__tests__/desktop-shell/WindowsSetup.spec.ts` | the folder is named in both languages | AC-013 | Still Valid | diff | keep |

## Planned Cases

Runner cases run on a fresh `windows-2025` machine each. "New installer" is BLD-01's. "Tiny data" is the criteria's data: a small real WSL 2 distribution named `AutoByteus` with a marker, plus a file in `downloads`.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-002, UC-009 to UC-013; AC-007, 008, 012 | No user sequence | app tests | Reused | IMP-01 (772 tests) | no file under `electron/` or what it imports changed since `5324621805` except two unread web message keys |
| REU-02 | AC-012, 013 | No user sequence | web tests of the picked groups | Reused | IMP-02 (888 tests) | ran on `1abceaca61`; code unchanged since |
| REU-03 | AC-013 | No user sequence | rendered first-start screen, both languages | Reused | IMP-04 | same commit |
| REU-04 | — | No user sequence | typecheck, catalog, guards, test controls | Reused | IMP-05, IMP-06, IMP-07 | code unchanged since |
| BLD-01 | UC-003; fresh-start build | No user sequence | all desktop targets on fresh runners | Existing Test | `pnpm release:test --ref codex/autobyteus-1049-windows-app-folder` | build inputs changed; it also makes the installer the other cases run |
| PRB-01 | — (preparation) | No user sequence | the runner itself | Temporary Probe | UAC state, drives, desktop, what a standard account gets when it asks for elevation, a small WSL import into a path with a space and Chinese characters | decides how AC-009, AC-006 and the page cases can be driven; an early sign for U-1 |
| PRB-02 | — (preparation, added after PRB-01) | No user sequence | the runner's accounts | Temporary Probe | a second administrator with an ordinary token, and a standard account: what asking for administrator rights gives, and whether taking the prompt away refuses it | decides how AC-009 runs, granted and refused |
| PRB-03 | — (preparation, added after PRB-02) | No user sequence | Windows' permission prompt | Temporary Probe | a helper with system rights clicks No on a standard account's prompt | so that AC-009's refused step is the real answer a person gives, not only a prompt that was killed |
| TST-01 | AC-007, 008, 012 | No user sequence | app tests and installer specs on Windows' own file system | Existing Test | `pnpm test:electron --run windows/__tests__ launch-profile`; the two installer specs | the unit evidence so far is from macOS |
| WIN-01 | UC-003; AC-001 | UC-003, as written | control: released 1.5.21 updated to released 1.5.22 over tiny data in `D:\AutoByteus`, disk released | Temporary Probe | `--updated /S` | shows the checks can see the loss (DEC-007) |
| WIN-02 | UC-003, UC-006, UC-009; AC-001, 002, 005, 017 | UC-003, as written | the released 1.5.22 app, set up by itself in `D:\AutoByteus` and in `C:\AutoByteus`, updates itself to the new build | Journey | first setup, make data through the app, update from the app (feed address in `app-update.yml`), check; uninstall with Keep in Windows; install again by hand, open | the user's own sequence |
| WIN-03 | UC-003, UC-006; AC-001, 002, 003, 005, 017, 018 | UC-003, as written | tiny data; old 1.5.21 updated by the new installer with the disk released, with the Linux running, right after it stopped; then updated once more; silent uninstall | Journey | `--updated /S --force-run` | the timing variants, on `D:` and `C:` |
| WIN-04 | UC-001; AC-006 | UC-001, as written | new installs through the pages and silent: `D:\AutoByteus`, `D:\Program Files`, the proposed folder, a folder with space and Chinese characters, a folder without rights | Journey | wizard driven by UI Automation; `/S /D=` | — |
| WIN-05 | UC-002, UC-011; AC-007, 010 of REQ-010 | UC-002, as written | the new app's real first setup, one per kind of path | Journey | install, start, let it set up, read where the disk is; screenshot of the first-start screen | the real import is the only proof of U-1 |
| WIN-07 | UC-004, UC-006; AC-004, 005 | UC-004, as written | old copy and tiny data; the new installer by hand through the pages, twice; uninstall with Keep from Windows' entry | Journey | wizard driven by UI Automation | never `App\App` |
| WIN-08 | UC-004, UC-012; AC-004 | Passed | as WIN-07 while the released app is open: Cancel at the question, later run again and click OK | Journey | released 1.5.22 app running | — |
| WIN-09 | UC-005; AC-009 | UC-005, as written | all-users copy of 1.5.17 in `D:\AutoByteus` with tiny data, updated as the app does it; then the permission refused, with a standard account | Journey | `--updated /S --force-run` | — |
| WIN-09-asked | UC-005; AC-009 (added when the other cases were in: the runner lets administrators elevate without being asked, a Windows 11 PC does not) | UC-005, as written | the same copy and data, the runner set to ask administrators as Windows 11 does; the update; click "Yes" on Windows' prompt | Journey | `--updated /S --force-run`; a helper with system rights clicks "Yes" | the granted step as a person meets it |
| WIN-10 | UC-005; AC-010 | UC-005, as written | the same copy, the new installer by hand and silent; also an all-users copy elsewhere, and a per-user copy in `X:\AutoByteus` beside an all-users one | Journey | by hand, message read from the dialog | — |
| WIN-11 | UC-007; AC-011 | UC-007, as written | data in a chosen folder with a person's own file; uninstall, No first, then Yes | Journey | uninstaller driven by UI Automation | — |
| WIN-12 | UC-012; AC-014 | UC-012, as written | a program file of the old copy held open during the update | Journey | a handle on a program file | — |
| WIN-13 | UC-012; AC-015, 017 | UC-012, as written | the installer ended when `App\AutoByteus.exe` exists and the copy is not finished; run again; per user and all users | Journey | kill the installer's process tree | — |
| WIN-14 | UC-008; AC-016 | UC-008, as written | old copy in `D:\Program Files\AutoByteus`, data in `D:\AutoByteus`, updated | Journey | `--updated /S --force-run` | preserved path: the old uninstaller does run here |
| WIN-15 | UC-005; AC-009 (added after PRB-01) | Passed | a copy for all users and a second copy for one user in `D:\AutoByteus` with tiny data; the app of either updates itself | Journey | `--updated /S --force-run` | REQ-006 names this state; the run by hand is WIN-10's, the update is not named by a criterion |
| WIN-16 | UC-001 (added when WIN-03-C saw the installer crash once) | No user sequence | 40 fresh silent installs into the data folder, with this change's installer and with released 1.5.22 | Temporary Probe | repeat; read the Application log for the faulting module | tells whether the crash comes with this change |
| REV-01 | AC-019 | No user sequence | the packaging doc and the release text the design gives | Temporary Probe | read | review criterion |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| WIN-15 | Before 843 a person installed for all users and also only for himself into `D:\AutoByteus`. Later an installed app offers an update and he accepts | A person with both installs; the state REQ-006 names ("a second, per-user copy") | None: the update is offered to every copy | nothing held; the update is started as the app starts it (`--updated /S --force-run`) | Passed | — |
| WIN-08 | The app is open. The person downloads the newer installer and runs it. It says AutoByteus is running. Once he clicks Cancel, to finish what he is doing; later he runs it again and clicks OK | A person updating by hand, the normal way when the app's own update is slow (UC-004) | None: an open app is the usual state | nothing held; the clicks are scripted | Passed | — |

## Durable Coverage To Add

None planned. An installer journey on Windows needs a full build and several released installers (about an hour of runner time), which no release or merge path runs today; the source checks added by implementation guard the invariants and read the installed templates, so a change of electron-builder fails them.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron 42 with an NSIS assisted installer
- Guideline used: `TESTING.md` ("Choosing the path", installer refusals), `docs/electron_packaging.md`
- Web-equivalent behavior: the first-start screen (already rendered, IMP-04)
- Shell-specific behavior: installer, uninstaller, registry, shortcuts, elevation, WSL
- Approach: GitHub `windows-2025` runners only (DEC-007)
- How the run avoids disturbing a running application: nothing runs on any computer of the user

## Live Environment And Fixture Plan

- Startup order: BLD-01; meanwhile PRB-01; then the runner cases, the Chinese-path setup first
- Environment choices: hosted `windows-2025`; the China download domain mapped to `127.0.0.1` on jobs that run the app, so that it cannot be reached
- Health checks: the app's `getWindowsSetupState()`, the server's health, processes and registry
- Evidence: job logs, registry and file listings with hashes before and after, dialog texts, screenshots, the installer's exit codes
- Cleanup: branch, runs, artifacts, caches

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real Windows 11 home PC (antivirus, a second drive as users have it) | runners are Windows Server | a file held by a scanner; covered in kind by AC-014 | Yes | none planned; delivery's to mention |
| macOS and Linux | out of scope | — | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Notes: DEC-007 approved the pushes. PRB-01 showed that the permission step can run here: UAC is on, the standard account gets Windows' prompt, administrators elevate silently. So AC-009 is planned in full (granted: a second administrator with an ordinary token; refused: a standard account), and no further evidence decision is needed. PRB-03 then showed that "No" and "Yes" can really be clicked, so both runs do that.
