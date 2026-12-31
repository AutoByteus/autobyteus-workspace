# API/E2E Execution Coverage Report: autobyteus-1049 (Windows: the program in its own `App` folder)

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review Pass (CRR-002, IR-002) from `/code_reviewer`; evidence decision DEC-007 from the Solution Designer
- Prior round reviewed: N/A
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: WIN-09-asked added, because the runners let administrators elevate without being asked. AC-009's refused step is a real click on "No" (planned: the prompt taken away). WIN-02-D, WIN-05-chinese, WIN-05-progfiles and WIN-09-refused ran more than once; each row says why.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `tickets/in-progress/autobyteus-1049-windows-app-folder/evidence` (repository path)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` by the reviewed route. API/E2E added, changed, moved and removed no durable test, so there is no test code to read.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `192aacc1e5d9acd4bdcf1bde3bbb8e131a9accbd` | GitHub-hosted `windows-2025` runners (Windows Server 2025, 10.0.26100), WSL 2, C: and D: | the installer built by BLD-01 (144346062 bytes, sha256 `858FAFCE…D4DA9`); released installers 1.5.17, 1.5.21, 1.5.22 from the GitHub releases | one fresh machine per case; job account is an elevated administrator; `autobyteus.com` mapped to `127.0.0.1` on the jobs that run the app |
| ENV-2 | same; base control `f942368f1d` | same runners | repository app tests and installer specs | pnpm workspace installed on the runner |
| ENV-3 | same | repository release workflow, build-only | all desktop targets | nothing published, nothing signed |
| ENV-4 | ticket worktree | review of files | — | — |

## Cases

Evidence files are inside `evidence/`. "New installer" is BLD-01's. "Small Linux" is a small real WSL 2 distribution named `AutoByteus` with a marker, plus a file in `downloads`. "Data kept" means: same disk file, same content hash where nothing ran in between, same `downloads` file, same registered folder, marker reads back.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-007, 008, 012 | app tests | IMP-01 | — | Pass | handoff's IMP-01 row | — | no file it exercises changed since, except two unread web message keys |
| REU-02 | AC-012, 013 | web tests | IMP-02 | — | Pass | handoff's IMP-02 row | — | code unchanged since |
| REU-03 | AC-013 | rendered first screen, both languages | IMP-04 | — | Pass | handoff's IMP-04 row | — | same commit |
| REU-04 | — | typecheck, catalog, guards, test controls | IMP-05, IMP-06, IMP-07 | — | Pass | handoff's rows | — | code unchanged since |
| BLD-01 | fresh-start build | release workflow | `pnpm release:test --ref codex/autobyteus-1049-windows-app-folder` (run 52919485170) | ENV-3 | Pass | `BLD-01-build-run.log` | `run status=completed conclusion=success` | Windows, macOS ARM64 and Intel, Linux x64 and ARM64 built; signing and publishing skipped |
| PRB-01 | preparation | the runner | `probe.ps1` | ENV-1 | Pass | `PRB-01-runner-facts.log` | `checks: 4 passed, 0 failed` | early sign for U-1: a WSL import into a space-and-Chinese path worked |
| PRB-02 | preparation | accounts | `accounts.ps1` | ENV-1 | Pass | `PRB-02-second-account.log` | `checks: 2 passed, 0 failed` | |
| PRB-03 | preparation | Windows' permission prompt | `refuse.ps1` | ENV-1 | Pass | `PRB-03-click-no.log` | `PASS No reaches the program that asked as "cancelled by the user"` | |
| TST-01 | AC-007, 008, 012 | app tests on Windows | job `TST-01` | ENV-2 | Pass | `TST-01-windows-tests.log` | `Tests  1 failed \| 154 passed (155)`; installer specs `21 passed (21)` | the one failure is outside this ticket and fails on the base too (TST-02, FU-1049-05) |
| TST-02 | control | the same test on the base commit | job `TST-02` | ENV-2 | Pass | `TST-02-base-commit.log` | `Tests  1 failed \| 5 passed (6)` | same assertion fails on `f942368f1d` |
| WIN-01 | UC-003; AC-001 | control: released 1.5.21 → released 1.5.22 | `control.ps1` | ENV-1 | Pass | `WIN-01-released-update-control.log` | `PASS control: the released update deletes the Linux disk (True -> False)` | the checks can see the loss |
| WIN-02-D | UC-003, 006, 009; AC-001, 005, 017 | released 1.5.22 app updates itself, `D:\AutoByteus` | `endtoend.ps1 d`: released app sets itself up, data made in it, update from the app, open, uninstall with Keep, install by hand, open | ENV-1 | Pass | `WIN-02-D-end-to-end-on-d.log`, `-opened-after-update.png`, `-opened-after-reinstall.png` | `checks: 35 passed, 0 failed`; `the new install starts with the same data, no new setup` | first run (`WIN-02-D-end-to-end-first-run-crash-on-reinstall.log`) was 30/35: the reinstall hit the known start crash (FU-1049-04), my script had no retry there and wrongly passed its "installed again" line; both fixed, rerun whole |
| WIN-02-C | UC-003, 006; AC-002, 005, 017 | the same in `C:\AutoByteus`, silent uninstall | `endtoend.ps1 c` | ENV-1 | Pass | `WIN-02-C-end-to-end-on-c.log`, `-drive-choice.png`, `-update-downloaded.png`, `-opened-after-update.png` | `checks: 36 passed, 0 failed` | |
| WIN-03-D | UC-003, 006; AC-001, 005, 017, 018 | old 1.5.21 → new installer, `D:`, disk released; updated again; silent uninstall; new install | `tiny.ps1 d`, small Linux | ENV-1 | Pass | `WIN-03-D-update-small-linux-d.log` | `checks: 48 passed, 0 failed`; `disk: waited 88 s` | |
| WIN-03-C | UC-003, 006; AC-002, 005 | the same on `C:` | `tiny.ps1 c` | ENV-1 | Pass | `WIN-03-C-update-small-linux-c.log` | `checks: 48 passed, 0 failed` | first run 43/48 (`WIN-03-C-update-small-linux-c-first-run-crash.log`): the reinstall hit the start crash |
| WIN-03-running | UC-003; AC-003 | update while the Linux runs | `tiny.ps1 running` | ENV-1 | Pass | `WIN-03-running-update-linux-running.log` | `PASS Windows holds the disk`; `checks: 17 passed, 0 failed` | |
| WIN-03-stopped | UC-003; AC-003 | update right after the Linux stopped | `tiny.ps1 stopped` | ENV-1 | Pass | `WIN-03-stopped-update-just-stopped.log` | `PASS Windows still holds the disk right after the Linux stopped`; `checks: 16 passed, 0 failed` | |
| WIN-04 | UC-001; AC-006, 013 | new installs, pages and silent | `newinstall.ps1` | ENV-1 | Pass | `WIN-04-new-installs.log`, `-refused-folder-back-on-folder-page.png` | `checks: 75 passed, 0 failed`; `nothing left in the folder` | silent `/D=` with a space is cut as in released 1.5.22 (FU-1049-03) |
| WIN-05-droot | UC-002; AC-007 | real first setup, `D:\AutoByteus` | `setup.ps1 droot` | ENV-1 | Pass | `WIN-05-droot-first-start.log`, `-first-screen.png`, `-ready.png` | `checks: 13 passed, 0 failed` | |
| WIN-05-proposed | UC-002; AC-007 | the folder setup proposes (`C:`) | `setup.ps1 proposed` | ENV-1 | Pass | `WIN-05-proposed-first-start.log`, `-first-screen.png`, `-ready.png` | `checks: 13 passed, 0 failed` | |
| WIN-05-chinese | UC-002, 011; AC-007 | a folder with a space and Chinese characters | `setup.ps1 chinese` | ENV-1 | Pass | `WIN-05-chinese-first-start.log`, `-first-screen.png`, `-ready.png`, `-first-start-rerun.log`, `-download-failed-once.png` | `checks: 13 passed, 0 failed`; screen names `D:\我的 软件\AutoByteus` | **U-1 resolved**; first run showed the first-check timeout once (see Observations) |
| WIN-05-progfiles | UC-002; AC-007 | under `D:\Program Files` | `setup.ps1 progfiles` | ENV-1 | Pass | `WIN-05-progfiles-first-start.log`, `-first-screen.png`, `-ready.png`, `-first-start-rerun.log`, `-first-query-timeout.log` | `checks: 13 passed, 0 failed` | both runs showed the first-check timeout once; rerun to record the command |
| WIN-07 | UC-004, 006; AC-004, 005, 017 | by hand through the pages, twice; uninstall with Keep; by hand again | `byhand.ps1`, small Linux | ENV-1 | Pass | `WIN-07-run-by-hand-twice.log`, `-first-run-folder-page.png`, `-second-run-folder-page.png` | `checks: 46 passed, 0 failed`; second run `proposed: D:\AutoByteus\App`, `no App inside App` | |
| WIN-08 | UC-004, 012; AC-004 | installer run while the released app is open | `appopen.ps1`: Cancel; run again, OK | ENV-1 | Pass | `WIN-08-app-open.log`, `-app-is-running-box.png` | `checks: 18 passed, 0 failed` | see Observations on Cancel |
| WIN-09-granted | UC-005; AC-009, 018 | all-users 1.5.17 in `D:\AutoByteus`, updated as the app does it, permission granted; updated again; silent uninstall | `allusers.ps1 granted`, small Linux | ENV-1 | Pass | `WIN-09-granted-all-users-granted.log` | `checks: 34 passed, 0 failed`; `abtadm: rights yes; abtadm: rights no` | as the runner is set up, an administrator is not asked (WIN-09-asked covers asking) |
| WIN-09-asked | UC-005; AC-009, 018 | the same, with Windows asking the administrator as Windows 11 does; "Yes" clicked at both updates | `allusers.ps1 asked` | ENV-1 | Pass | `WIN-09-asked-all-users-asked.log`, `-permission-prompt.png` | `Windows asked the administrator for permission and Yes was clicked`; `the next update asked again and Yes was clicked`; `checks: 36 passed, 0 failed` | a first attempt was cancelled after 17 minutes and GitHub kept no log of it; my reading is that it waited at the second update's question, which my script did not answer then |
| WIN-09-refused | UC-005; AC-009 | a standard account; "No" on Windows' prompt | `allusers.ps1 refused` | ENV-1 | Pass | `WIN-09-refused-all-users-refused.log`, `-permission-prompt.png` | `checks: 10 passed, 0 failed`; `clicked No`; `exit 1223` | three earlier runs passed every product check but my helper could only press Escape; picture is cropped to the prompt |
| WIN-10-byhand | UC-005; AC-010 | the new installer by hand and silent over that copy | `allusers.ps1 byhand` | ENV-1 | Pass | `WIN-10-byhand-by-hand-message.log`, `-message.png` | `Don't uninstall it`; `exit code 2`; `checks: 12 passed, 0 failed` | |
| WIN-10-elsewhere | UC-005; AC-010 | an all-users copy in Program Files | `allusers.ps1 elsewhere` | ENV-1 | Pass | `WIN-10-elsewhere-other-folder-message.log`, `-message.png` | `today's message`; `checks: 5 passed, 0 failed` | |
| WIN-10-both (with WIN-15) | UC-005; AC-009, 010, REQ-006 | a copy for all users and one for one user; by hand, silent, then an update | `allusers.ps1 both` | ENV-1 | Pass | `WIN-10-both-two-copies.log`, `-message.png` | `checks: 18 passed, 0 failed` | the update keeps the data and removes the second copy's old program |
| WIN-11 | UC-007; AC-011, 005 | uninstall: No, then Yes; with and without a person's own file | `remove.ps1` | ENV-1 | Pass | `WIN-11-uninstall-question.log`, `-question-names-data-folder.png` | `checks: 34 passed, 0 failed`; `only the person's file is left` | |
| WIN-12 | UC-012; AC-014 | three old program files held open | `held.ps1` | ENV-1 | Pass | `WIN-12-held-files.log` | `held open for reading, without delete sharing`; `checks: 13 passed, 0 failed` | |
| WIN-13-user | UC-012; AC-015, 017 | installer ended mid-copy, run again, per user | `interrupted.ps1 user` | ENV-1 | Pass | `WIN-13-user-interrupted-own-copy.log` | `the old program is still there, unchanged`; `checks: 31 passed, 0 failed` | |
| WIN-13-machine | UC-012; AC-015, 017 | the same for all users | `interrupted.ps1 machine` | ENV-1 | Pass | `WIN-13-machine-interrupted-all-users.log` | `checks: 31 passed, 0 failed` | |
| WIN-14 | UC-008; AC-016 | old copy in `D:\Program Files\AutoByteus`, updated | `elsewhere.ps1` | ENV-1 | Pass | `WIN-14-other-folders.log` | `PASS same program folder, no App`; `checks: 18 passed, 0 failed` | the first run (`WIN-14-first-run-silent-space.log`) installed the old copy with silent `/D=`, which cut the path (FU-1049-03) |
| WIN-16 | UC-001 | 40 fresh silent installs, new and released 1.5.22 | `repeat.ps1 new`, `repeat.ps1 released` | ENV-1 | Pass | `WIN-16-installer-start-crash.log`, `WIN-16-new-forty-installs.log`, `WIN-16-released-forty-installs.log` | `2 of 40` new; `1 of 40` released; same `System.dll` fault | the installer's start crash is not from this change (FU-1049-04) |
| REV-01 | AC-019 | packaging doc and release text | read | ENV-4 | Pass | `REV-01-release-text-and-doc.log` | the doc's layout and "update such a copy before you uninstall it" | `release-notes.md` does not exist yet; delivery writes it with the handed-on text |

## Acceptance-Criteria Proof

| AC | Critical | Proven By | Result | Note |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | WIN-02-D, WIN-03-D (control WIN-01) | Proven | |
| AC-002 | Yes | WIN-02-C, WIN-03-C | Proven | |
| AC-003 | Yes | WIN-03-running, WIN-03-stopped | Proven | |
| AC-004 | Yes | WIN-07, WIN-08 | Proven | |
| AC-005 | Yes | WIN-02-D, WIN-02-C, WIN-03-D, WIN-03-C, WIN-07 | Proven | |
| AC-006 | No | WIN-04 | Proven | |
| AC-007 | Yes | WIN-05 (four folders); "drive too small" by REU-01 and TST-01, as the criterion says | Proven | |
| AC-008 | No | REU-01, TST-01 | Proven | unit tests, as the criterion says |
| AC-009 | Yes | WIN-09-granted, WIN-09-asked, WIN-09-refused, WIN-10-both | Proven | |
| AC-010 | No | WIN-10-byhand, WIN-10-elsewhere, WIN-10-both | Proven | |
| AC-011 | Yes | WIN-11 | Proven | |
| AC-012 | Yes | REU-01, REU-02, TST-01 | Proven | unit tests, as the criterion says |
| AC-013 | No | REU-02, REU-03, WIN-04, WIN-05 | Proven | |
| AC-014 | Yes | WIN-12 | Proven | |
| AC-015 | Yes | WIN-13-user, WIN-13-machine | Proven | |
| AC-016 | Yes | WIN-14 | Proven | |
| AC-017 | No | WIN-02, WIN-03, WIN-13 | Proven | |
| AC-018 | Yes | WIN-03-D, WIN-09-granted, WIN-09-asked | Proven | |
| AC-019 | No | REV-01 | Proven | the release notes file is delivery's to write |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 45% | 97% | every AC above | the release text is not in a release-notes file yet | delivery writes it |
| Changed-boundary execution directness | 35% | 97% | the release workflow's installer on real Windows, registry and WSL (WIN-*) | wizard clicks are sent as window messages | a person clicking |
| Cross-boundary integration realism and mock gap | 35% | 95% | the released app updating itself and setting up for real (WIN-02, WIN-05) | the update came from a feed on the runner, not from a GitHub release | the first real release |
| Environment, configuration, identity, and fixture fidelity | 40% | 93% | released builds, real accounts, `C:` and `D:`, Chinese and space paths | Windows Server 2025, not a Windows 11 home PC with its antivirus and drives | a run on such a PC |
| Failure, edge-case, lifecycle, and recovery evidence | 30% | 95% | WIN-03, 08, 09-refused, 12, 13, two copies | power loss or a full disk during the copy were not tried | — |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | installer and uninstaller pages and messages read from real windows; first screen in the packaged app | the Chinese first screen only from the rendered view (REU-03) | a Chinese-locale run |
| Durable regression coverage quality and relevance | 90% | 90% | implementation's unit and installer source specs; IMP-06 breaks each installer invariant | no automatic check runs the installer | a Windows installer journey in a release path |

- Overall post-repository confidence: 46%
- Overall final confidence: 94.6%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`, by 0.4 points. The two gaps are bounded: a Windows 11 home PC (not reachable here; DEC-007 keeps the user's PC off limits) and no durable installer journey.
- Confidence-limiting residual risks: as in the table; none of them is a known defect of this change.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Project Desktop Validation` on GitHub `windows-2025` runners (DEC-007), plus a `Lifecycle` probe
- Confidence gap or residual risk it addresses, and the expected gain: no installer behaviour had been run on Windows; an error there deletes a person's data
- Browser validation needed, and why or why not: no; the changed boundary is the installer, the registry and WSL
- If `Not Required`: N/A
- If `Blocked`: N/A

## Desktop Application Validation

- Approach executed: installer, uninstaller and packaged app on fresh runners; no computer of the user was used
- Web-equivalent behavior: REU-02, REU-03. Shell and lifecycle behavior: all WIN cases
- Effect on any already-running desktop application: `None`
- Behavior not directly proven: a Windows 11 home PC (antivirus, a second drive as people have it)

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Directly Usable — No Migration`
- Representative existing data used: the data the released 1.5.22 app made itself (WIN-02); small Linux elsewhere
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: WIN-02, WIN-03, WIN-07, WIN-09
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: a disk of many gigabytes; the installer never reads or moves it

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`. The handling of old copies protects data on disk during the update; it is the change's subject.
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`
- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| update feed | a local server on the runner offers the new installer as 1.5.99; the installed app's feed setting is pointed at it (`feed.mjs`) | nothing may be released | GitHub's feed and download are not exercised; the ticket does not change them |
| `autobyteus.com` | mapped to `127.0.0.1`; the app falls back to GitHub | DEC-007 | the China mirror is not exercised; unchanged |
| the app's Linux, in timing and edge cases | a small real WSL distribution | a full setup takes minutes and its disk minutes to hash | the real one is used in WIN-02 and WIN-05 |
| a person at Windows' prompt | a helper with system rights clicks the button; the prompt is on the ordinary desktop, not the protected one | no person at a runner | the protected desktop itself is not exercised |
| the person's own desktop in the all-users cases | the installing account is a second one started from the job's session, so the reopened app runs as the job's account | one desktop on a runner | on a PC the person's own account is both |
| a person at the installer | window messages | no person at a runner | — |

## Observations (no criterion violated)

1. **Cancel at "AutoByteus is running" (WIN-08).** The old copy's uninstall command (`UninstallString`) is already gone by then and stays gone until the installer runs to the end, so Windows' Apps list probably stops offering that copy meanwhile (I checked the registry, not the Settings window). Files and the running app are untouched, and the app opens again. It follows from removing the entry before the install, which the design chose so that the old uninstaller cannot run over the data.
2. **The installer sometimes dies at start (WIN-16).** Released 1.5.22 does it too. FU-1049-04.
3. **Silent `/D=` with a space is cut at the space (WIN-04, WIN-14).** Released versions do it too. FU-1049-03.
4. **First start on a fresh machine: "The download didn't finish" after 30 s, before anything is downloaded.** The app's first Windows query (`…\Lxss`) runs out of time; "Try again" works. Released 1.5.22 fails on the identical command (`WIN-02-D-released-app-first-query-timeout.log`). Already filed and sent as FU-009 of ticket autobyteus-927; not filed again.
5. **A desktop test fails on Windows, on the base too (TST-02).** FU-1049-05, sent to the Solution Designer.

## Platforms

| Platform | Built (BLD-01) | Run | Upgrade From A Released Version |
| --- | --- | --- | --- |
| Windows x64 | yes | yes, on Windows Server 2025 runners | run, from 1.5.17, 1.5.21 and 1.5.22 |
| macOS ARM64 | yes | no | not checked |
| macOS Intel | yes | no | not checked |
| Linux x64 and ARM64 | yes | no | not checked |

The change's behaviour is Windows-only (the installer, and code on the app's Windows paths).

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| throwaway branch `e2e/1049-app-folder` | Yes | delete | deleted; GitHub answers "Branch not found" (checked 2026-12-31) |
| its workflow runs, artifacts, Actions caches | Yes | delete | all 10 runs deleted; each run and its artifact list answer 404; 1 cache deleted, 0 left on the branch |
| accounts, registry settings, WSL distributions | Yes | discarded with each runner | done |
| local scratch folders in the system temporary directory (`abt1049-*`) | Yes | delete | deleted by exact name; none left |
| ticket branch and build run 52919485170 | approved by DEC-007 | kept for delivery | — |

## Preliminary Classification (On `Fail`)

None.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: none
- Evidence decisions requested: none (DEC-007 came before the runs)
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: all 19 acceptance criteria are proven; no defect of this change was found. Job lists of the deleted runs: `evidence/RUNS-throwaway-job-list.log`.
