# Requirements — autobyteus-840: Windows follow-ups of autobyteus-792

- Status: **Closed by the founder (DEC-13), 2026-12-14.** Earlier: **Approved** for part 1 (FU-792-14), by the Solution Designer within the direction (the Task's first priority; the founder 2026-12-14: "we needed to work on this back fix right now after it's fixed though then we can release a new beta"). **Approved** for part 2 (840-F3), by the Solution Designer within the direction (DEC-4), and part 3 (the Linux's own files follow the app, from FU-792-01), within the founder's direction (DEC-7), and part 4 (840-F4, a silent Windows update), on the founder's word (DEC-9). The other parts are not yet engineered.
- Requested by: `/project_task_manager` (Task autobyteus-840, Project project_a1377344-25db-482a-97cc-ecfdb0fb495a), on the founder's word.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups`, branch `codex/autobyteus-840-windows-follow-ups`, base `origin/personal` `960f5cdd2f`; finalization target `personal`.
- Current solution revision: SR-006.
- Source: `source-follow-ups-792.md` (the 13 rows).

## Phasing

1. **FU-792-14 now** (this round), then a new beta (the founder's word above).
2. Later rounds of the same Task, in the Task's order: verification (FU-792-11 running; FU-792-12 before stable), the two small product bugs (FU-792-09, FU-792-13), the improvements (FU-792-01…06, 08), and FU-792-07 with the founder.
3. Defects the FU-792-11 run finds are part of this Task: they are what the run is for. They join the bugs round, not the beta after part 1.
   - **840-F1** (moved out by DEC-12 to FU-840-06) (API/E2E, 2026-12-14, v1.5.17-beta.2): a typed Windows path (`D:\…`) in "Open another folder…" is accepted, then Send is refused with "Enter a full path, starting with a drive like C:\." The typed path reaches the Linux node unmapped; only Browse maps it. Not urgent; Browse works. Evidence: investigation-notes P-4.
   - **840-F3** (API/E2E, 2026-12-14, v1.5.17-beta.2; the founder saw it and disliked the wait): with Phone access set up (mirrored networking), Computers > Your AutoByteus is black for about 135 s after every start. Wider effect: inside Your AutoByteus, a connect to a closed 127.0.0.1 port hangs about 2 min instead of failing at once, which agents checking for a dev server or a local model also hit. First in the bugs round. Evidence: investigation-notes P-5.
   - **840-F4** (the founder, 2026-12-14, beta.2 → beta.3 on his PC): the automatic update opens the full installer window and needs his clicks. Cause read in code: `electron/updater/appUpdater.ts` l.331 `autoUpdater.quitAndInstall(false, true)` (isSilent false), with the assisted NSIS installer (`build/scripts/build.ts` nsis `oneClick: false`), so Windows shows the wizard; macOS ignores the flag. To design: silent install on Windows (`isSilent` true), checked with an install outside the default folder (his `D:\Program Files`) for a permission prompt.
   - **FU-792-11 finished** (API/E2E, 2026-12-14, steps 0-8; results in the 792 worktree, `3fc68eab53`): steps 7 and 8 Pass on released beta.3 ("Restart now" proven on a released build). Open before stable: **840-V1** a Windows permission prompt before the installer's first page in step 7, cause unknown, so "installs without administrator rights" is unshown; **840-V2** untested: "No" at "Turn on WSL" then "Try again", SmartScreen on a real browser download, a PC that never had WSL or AutoByteus, FU-792-12's optional parts; **840-V3** the checklist's "C: under 1 GB" is wrong when Windows turns WSL on (C: fell 2.06-2.4 GB); **840-F5** uninstall with Remove leaves an empty program folder and the updater's 275 MB cache.
   - **840-F6** (moved out by DEC-11 to FU-840-05) (from FU-840-04, API-840-12, 2026-12-14): when the user answers No to Windows' permission prompt during an update, AutoByteus has already closed and does not come back. Windows-only and before stable (DEC-6), so it is this Task's, not a follow-up. Also CR-1 (Low, code review): a wrong header comment in a layer file, for the next round.

## Part 1: "Restart now" on the Windows first start

| ID | Use case / requirement | Acceptance |
| --- | --- | --- |
| UC-1 | A Windows user whose WSL was off turns it on, then clicks "Restart now" | — |
| REQ-1 | "Restart now" restarts Windows at once, from the app as it runs (unelevated) | AC-1: on a real Windows PC with WSL just turned on, "Restart now" restarts the PC; after sign-in AutoByteus opens by itself and continues setup (RunOnce, unchanged) |
| REQ-2 | If Windows refuses the restart, the screen says so plainly and tells the user to restart from the Start menu; no raw "Error invoking remote method" | AC-2: with the restart call failing, the first-start screen shows the line and Copy details, keeps Restart now and Later, and the app keeps running |
| REQ-3 | Nothing else in the setup changes | AC-3: the existing setup tests pass unchanged |

Scope guardrail: only the restart call, its environment and its failure display. Not in scope: the RunOnce continuation itself (already working; verified by FU-792-11), the WSL install step, other setup steps.

## Part 2: the black desktop after each start (840-F3)

| ID | Use case / requirement | Acceptance |
| --- | --- | --- |
| UC-2 | A Windows user whose WSL uses mirrored networking (set up for Phone access) starts Your AutoByteus and opens Computers > Your AutoByteus | — |
| REQ-4 | The desktop's programs start only once its screen server is ready, so the desktop appears within seconds of the start in either WSL networking mode | AC-4: on the founder's PC in mirrored mode, three starts each show the desktop within 15 s of the screen server starting (today 134-136 s); in NAT mode it still appears normally |
| REQ-5 | A screen server that never becomes ready changes nothing: the programs still start after a bounded wait, as they do today | AC-5: with no screen server, each wrapped program starts after the wait limit (test) |
| REQ-6 | Docker nodes and the Docker image are unchanged | AC-6: the Docker image's supervisor files are byte-identical; the WSL build and archive checks pass |

Scope guardrail: only the order in which Your AutoByteus's desktop programs start on Windows. Not in scope: the underlying WSL mirrored-mode bug (a connect to a closed 127.0.0.1 port is not refused, P-6), which Microsoft acknowledged and is fixing; its workarounds change Windows security settings or break localhost access between Windows and the Linux (DEC-5, FU-840-02).

## Part 3: the Linux's own files follow the app (from FU-792-01)

| ID | Use case / requirement | Acceptance |
| --- | --- | --- |
| UC-3 | A Windows user who already has Your AutoByteus set up gets a newer app (automatic update or installer) and starts Your AutoByteus | — |
| REQ-7 | The Linux's own files that AutoByteus writes (the root start script, WSL settings, the desktop's supervisor files and start scripts) are brought to the app's version before each start, keeping all data, without a new download | AC-7: on the founder's PC, a setup made from beta.2's or beta.3's archive, after updating to the next beta, runs the new files (part 2's wait among them) at its first start; data, sign-ins and shared folders unchanged |
| REQ-8 | When the files already match, the start costs one short extra call and changes nothing | AC-8: a second start reports "unchanged" and writes nothing (test and PC log) |
| REQ-9 | A failed update never leaves the Linux unable to start with its earlier files: files are checked before any is replaced, the version mark is written last, and a failure is logged and retried at the next start | AC-9: tests: a broken file in the bundle (fails the check) changes nothing; the start goes on with the earlier files |
| REQ-10 | A new setup gets the same files from its archive, so its first start finds them unchanged | AC-10: the id of the layer in the released Windows app (`build-windows`) equals the mark in the released archive (`build-wsl`) |

Scope guardrail: only the files the WSL build itself writes (the "Linux layer"). Not in scope: system packages, the base image, the in-image starter at `/opt/autobyteus/starter` and the built-in server package (the in-place update keeps the server current); replacing the base while keeping data stays FU-792-01, needed only when the system level moves, after the stable release (DEC-8).

## Part 4: the Windows update installs without the setup window (840-F4)

| ID | Use case / requirement | Acceptance |
| --- | --- | --- |
| UC-4 | A Windows user accepts an app update (automatic or "Restart to update") | — |
| REQ-11 | The update installs without the installer's setup pages and reopens AutoByteus by itself. For an install for all users, Windows' own permission prompt may appear; nothing else does | AC-11: on the founder's PC (installed for all users in `D:\Program Files`), the update from beta.3 to the next beta shows no setup page, at most Windows' permission prompt, then AutoByteus reopens on the new version and the in-place server update follows. Test: the install call is silent and runs the app after |
| REQ-12 | macOS and Linux updates behave as today | AC-12: the existing updater tests pass; the flag has no effect on macOS and AppImage (electron-updater) |

Scope guardrail: only how the downloaded update is started. Not in scope: the installer's own pages on first install, per-user versus per-machine choice, signing.

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| DEC-1 | A new beta after this fix | Founder 2026-12-14: "after it's fixed though then we can release a new beta they are no user for the beta" | Decided |
| DEC-2 | The failure line's wording (en, zh-CN), under 792's DEC-009 UI delegation: "Windows did not restart. Restart your PC from the Start menu; AutoByteus continues after you sign in." / "Windows 未能重新启动。请从“开始”菜单重新启动电脑；登录后 AutoByteus 会继续。" | Solution Designer | Decided |
| DEC-3 | Waive the Codex release smoke check for v1.5.17-beta.3 (Codex usage limit until 2026-12-19; beta.3 changes nothing about how a Codex run starts) | Founder 2026-12-14: "of course I waive codex" | Decided |
| DEC-4 | Fix the FU-792-11 findings in this Task as soon as the cause and fix are found; 840-F3 and 840-F1 next, for the beta after beta.3 | Founder 2026-12-14: "if you already found and you're able to find the solution fix it in the current ticket why not" | Decided |
| DEC-5 | Do not work around the WSL mirrored-mode closed-port bug in AutoByteus. Microsoft acknowledged it on 2026-12-08 and is working on a fix with the vmswitch team. Every known workaround either needs administrator Windows filter changes from an unmaintained community script, adds a GPL eBPF module to the node, or reroutes 127.0.0.1, which cuts localhost access between Windows and the Linux, such as an Ollama on Windows. Our own trigger (the desktop start order) is fixed in part 2; the general wait goes to FU-840-02 | Solution Designer (within DEC-4: the founder asked to fix what we can) | Decided |
| DEC-6 | Fix as many of the Windows problems as possible before the first stable release with the Windows Linux, FU-792-01 included; betas are for testing only (no users) | Founder 2026-12-14: "we should make sure that as much as a problems I've been fixed before we do the real release the stable release because the Beta I'm just a we are just trying to test it" | Decided |
| DEC-7 | Bring the Linux layer update into this Task now, so the next beta updates existing installs (part 2's fix included); the full base swap (FU-792-01 proper) stays before stable | Founder 2026-12-14: "Updating the Linux so why don't you do it now"; "put it in the current tickets"; "the fixes will go in the next beta". Split: Solution Designer (a base swap downloads 2.4 GB and is needed only when system packages change; the layer covers what our fixes change) | Decided |
| DEC-8 | The full base swap (FU-792-01 proper) is not needed before stable: fixes go through the Linux layer (part 3); the stable Windows release comes first, the base swap after it if ever needed. Amends DEC-6 and DEC-7 for the base swap only | Founder 2026-12-14: "if we don't have to replace the based on and we can just replace anything that we add … that's the way to go … if really replacing the installed the Linux, and then … I would rather first … do the stable release, because the users are waiting for the windows" | Decided |
| DEC-9 | Fix 840-F4 now, in the same build as parts 2 and 3 | Founder 2026-12-14: "let's fix it right now immediately because the implementation engineers still working right let's add it in the current requirement as well" | Decided |
| DEC-10 | Release v1.5.17-beta.4 with parts 2-4; waive Codex (usage limit until 2026-12-19), and waive Grok only if it refuses on its usage limit; for this release only | Founder 2026-12-14, to the delivery engineer: "Release beta please waive codex", then "And possibly grok" | Decided |
| DEC-11 | Keep the installer's choice between "for all users" and "only for me"; 840-F6 (an update that cannot install leaves AutoByteus closed; an all-users install needs Windows' permission, which an unattended automatic update cannot get) leaves this Task as follow-up FU-840-05 | Founder 2026-12-14: "let the user choose for all users or just for me that's fine. This ticket we might do not need it" | Decided |
| DEC-12 | 840-F1 (a typed Windows path refused at Send) leaves this Task as follow-up FU-840-06: on the PC people choose the folder with Browse…, which works | Founder 2026-12-14: "Why would I type, why not just open a folder" | Decided |
| DEC-13 | Close this Task: Windows works (parts 1-4 released in v1.5.17-beta.3/-beta.4 and proven on the founder's PC); every remaining item goes to the project task manager as one new Task of follow-ups (FU-840-01…13) | Founder 2026-12-14: "I think we are done with the windows its working actually"; "for all the follow-ups ask the project touch manager to create or tickets which includes all the follow-ups and then the ticket is done" | Decided |
