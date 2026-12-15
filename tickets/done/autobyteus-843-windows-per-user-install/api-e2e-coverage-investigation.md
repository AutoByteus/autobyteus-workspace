# API/E2E Coverage Investigation — autobyteus-843

## Round 1 — IR-001 installer and IR-003 mirrored WSL Tailscale (retained)

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (REQ-1…8, AC-1…8, DEC-1…6; Approved)
- Investigation Notes: `investigation-notes.md` (P-1…P-8)
- Solution Revision Record: `solution-revision-record.md` (SR-005)
- Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts: `evidence/P-2-folder-acl.txt`, `evidence/IMP-05-nsis-go-back-source-read.md`, `handoff-design.md`, `release-notes.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-001 Fail, resolved in SR-002; ARCH-REV-002 Pass; ARCH-REV-003 Fail resolved by SR-004; ARCH-REV-004/005 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001, IR-003)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, CRR-003, source review Pass 10/10; routed to API/E2E by `/code_reviewer`)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / IDs: N/A (not at delivery)
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first completed result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1 (extended 2026-12-15 10:30 for round 3: CRR-003 Pass, IR-003, head `e280546976`)
- Trigger: CRR-001 Pass (installer, IR-001) and CRR-003 Pass (Tailscale recognition, IR-003; CRR-002's Fail CR-2 resolved); size Small, risk High; classification carried. After my Pass the route is `/code_reviewer` for proportional test-code review.
- Prior Investigation Reviewed: none for 843. 840's records (`API-840-12`, per-user and all-users update rows) and the autobyteus-792 clean-machine results (step 1, step 7 observations) were read for the PC method.
- Latest Authoritative Investigation: this file.

## Current Requirement And Design Basis

Original installer plan (superseding changes at the end of this file). Source under test: `autobyteus-web/build/windows/installer.nsh` (renamed from `uninstall.nsh`) at `9e0d97bc5e`, with `build.ts` comments and the `include` path. No installer source file changed since (`git diff --name-only 9e0d97bc5e 2bc38ab5ac -- . ':!tickets'` is empty). Behavior to prove:

- **REQ-1 / AC-1:** a fresh interactive install shows no install-mode page, registers under HKCU only, raises no elevation (`consent.exe`, no elevated child of the installer).
- **REQ-2 / AC-2:** the folder stays choosable; `D:\Program Files\AutoByteus` installs without a prompt; `C:\Program Files\AutoByteus` is refused in plain words and the folder page returns, nothing installed or left (no `.autobyteus-write-check`, no probe folder, no HKCU key, no files). The go-back is read in NSIS 3.04's source (IMP-05) and needed an interactive test.
- **REQ-3 / AC-3:** a per-user update is silent, in the same folder, no permission prompt, and reopens AutoByteus.
- **REQ-4 / AC-4:** an all-users copy (stable v1.5.17) updates as all-users (one permission prompt, elevated inner run installs, stays in HKLM, app reopens, data kept).
- **REQ-5 / AC-5:** the installer run by hand over an all-users copy shows the text and quits before any change (silent: exit 2); after an uninstall with Keep the next install goes in per-user and opens with the data.
- **REQ-6 / AC-6:** a per-user uninstall needs no elevation; the updated all-users copy uninstalls from its Apps entry (elevation) and removes HKLM entry and files; Keep is the default.
- **REQ-7 / AC-7:** macOS and Linux build config unchanged (IMP-04: outside the `nsis` block identical).
- **REQ-8 / AC-8 (Tailscale, UC-5), as narrowed by SR-005/DEC-6 (IR-003):** an address in `100.64/10` on an interface with a hardware address is Tailscale only in the Windows app's mirrored WSL (`AUTOBYTEUS_WSL_NETWORKING=mirrored`) and only with a single-address `/32` lease; every other such address stays excluded before any lookup or mark. The founder's `eth2` shape is Tailscale in mirrored mode; NAT, no mode, a `/24` lease and a missing cidr are not. Proved by the server unit tests (IMP-11..14, reused), and on a mirrored-WSL Windows PC (API-843-13, below). A phone over a real tailnet and the founder's PC after the beta are not provable here.
- Persisted data: `Not Affected` (Keep default; `%APPDATA%\AutoByteus` and the WSL distribution untouched).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-1 (first install), UC-2 (per-user update), UC-3 (all-users copy: update, hand-run installer, elevated inner run), UC-4 (uninstall). UC-5 (Phone Setup network report and admission) added in the same execution after CRR-003.
- Real-use scenarios added from the implementation: (a) the person picks `C:\Program Files` by habit (real trigger: typing the folder on the folder page, Next); (b) a person with an all-users copy double-clicks a downloaded installer (`UC-3`); (c) the app's own updater starts the installer as `--updated /S --force-run` (the exact arguments are read from electron-updater 6.8.9 `NsisUpdater.doInstall`), unelevated, from the app; (d) uninstall from Settings → Apps for both modes (the Apps entry's `UninstallString`).
- Scenarios that fit no listed use case: `None`.
- Rejected as contrived, not tested: hand-typed `/allusers` or `/currentuser` (C-1) and silent fresh installs (C-3), both named out of scope by `/code_reviewer`; flags only used for fixture creation or the actual Apps entry.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-1 first install | Changed (no mode page; folder check) | design Changes 1, 3; IMP-01 | Prove on Windows: pages seen, HKCU only, no elevation; folder refusal and go-back |
| UC-2 per-user update | Passing through (the silencing is 840's) | design Walk; 840 API-840-12 | Prove unchanged on a per-user copy, with the updater's real arguments |
| UC-3 all-users copy | Changed (refusal by hand) and Passing through (update) | design Changes 2; ARCH-REV-001 AR-001 | Prove the refusal; prove the elevated inner run is not refused and installs |
| UC-4 uninstall | Passing through | `customUnInstall` untouched | Prove per-user needs no elevation; all-users elevates and removes; Keep default |
| UC-5 Tailscale (REQ-8) | New (IR-002/IR-003; narrowed by SR-005 to mirrored WSL, `/32`) | SR-003, SR-005; CRR-003 Pass; IMP-11..14 | Rerun the two server unit files; run the real service in the PC's mirrored WSL (API-843-13); the Windows installer is not touched by it |
| Installer include renamed | Refactored | `3da850f932` | Covered by the build and by every case above |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | classifyInterfaces, NodeNetworkService | IMP-11..14 | real DNS and interface facts | API-843-13 and 16 |
| API / transport / contract | Yes | network report values, not schema | phone-access-running-routes | production server | API-843-16 |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | Yes | Windows elevation: per-user install without a prompt; all-users update's elevated inner run | Structure specs; IMP-01 compile; template read by `/code_reviewer` | Whether Windows raises a prompt at all (no run on Windows yet) | Real Windows PC with UAC prompting |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | Yes (packaging only) | NSIS installer and uninstaller hooks | `windowsInstallerPerUser.spec.ts`, `windowsInstallerUpdate.spec.ts` | Page order, the go-back, the elevated inner run, reopening the app | Real installer run graphically |
| Process / lifecycle | Yes | install, update, uninstall; app reopened after an update | 840's lifecycle checks (unchanged) | Reopen after a per-user and an all-users update | Real PC |
| Persisted-data transition | Not Affected | Keep default | — | Data kept after Keep, reinstall per-user | Real PC (data present after reinstall) |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes (Windows registry, shortcuts, Apps entry) | HKCU vs HKLM registration | none | HKLM left behind, two copies | Real PC (registry reads) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install` (branch `codex/autobyteus-843-windows-per-user-install`, head `2bc38ab5ac`, base `940936fd26` = `origin/personal` today). Uncommitted files of other roles in this worktree are not mine and are never added by me.
- Project type and runtime stack: pnpm monorepo; Electron desktop app (`autobyteus-web`), electron-builder 25.1.8, NSIS 3.0.4.1; Windows app runs the server in its own WSL Linux.
- Project testing guideline path(s): `TESTING.md` at the root. Rules used: test catalog (groups), "When testing a packaged desktop installer refusal, launch it graphically in a disposable guest. Verify the dialog tells a safe next step, and check separately that the installed files and user data were preserved. A helper stderr message or a nonzero exit is not proof of what a desktop user saw."; Fresh-start build; Rules about Windows runners.
- Conflicting, missing, or unclear project instructions: **no disposable Windows guest exists for API/E2E except the CI runner.** GitHub documents its Windows runner VMs as set up with administrator rights and UAC off (the page sits under the larger runners; I did not confirm it for the standard runner), so they cannot show the headline "no Windows permission prompt" (AC-1, AC-3, AC-6a) or the real prompt path of an all-users update (AC-4, AC-6b). The founder's own PC (UAC prompts for administrators; D: user-writable, C:\Program Files not: P-2) is the only surface that proves them, and it is where 792's step 7 saw an unexplained permission prompt before the installer's first page. Decision: run on the founder's PC, under his standing word of 2026-12-14 in this conversation ("you can do whatever you want" on the Windows computer; the earlier tickets' evidence was made the same way), with his AutoByteus restored as found. The ticket's line "nothing installed or changed there without his word" is met by that word plus a heads-up to him before the PC work. Recorded as a deviation from both "disposable guest" and the ordinary no-running-app testing rule; not a general permission to use an active install; the refusal checks leave nothing behind by design and I verify that separately.
- Changed build-input paths (guideline list vs `git diff --name-only 940936fd26...HEAD`): `autobyteus-web/build/windows/installer.nsh`, `autobyteus-web/build/scripts/build.ts`, `autobyteus-web/docs/electron_packaging.md`, the two specs. The release job's own installer build matters: case API-843-02 builds it on GitHub (Desktop Release `build_only` on a temporary branch) instead of a local fresh-start clone, because only the runner has the Windows toolchain and the installer icon.
- Required environment variables or secrets available: N/A (no keys; no secret values recorded).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project testing rules | see above |
| `autobyteus-web/build/windows/installer.nsh` | hooks under test | `customInstallMode` (force per-user, installer only), `customInit` (refusal, 840 silence), `customPageAfterChangeDir` + `abtFolderCheck` |
| `node_modules/.pnpm/electron-updater@6.8.9/.../NsisUpdater.js` | real update arguments | `--updated`, `/S`, `--force-run`, `/D=` only when `installDirectory` is set (it is not set by the app) |
| memory notes `windows-wsl-pc-validation.md`, `windows-pc-harness/real-install/` | how I drive the founder's PC | SSH; limited `/it` scheduled tasks in the user's session; screenshots; `UninstallString`; silent flags `/S /allusers /D="…"` (quote the path); a permission prompt shows as a black screenshot and as `consent.exe` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built Windows installer (Desktop Release `build_only`, run 49502564362 on `2bc38ab5ac`) | scratch `/private/tmp/ab843.*` on the Mac | `fetch.py` waits for the job, downloads the artifact, checks size and SHA-256 | 140 MB installer, unsigned | digest equals the artifact's | delete scratch; delete the temporary remote branch `e2e/843-installer-build` |
| Released stable `AutoByteus_personal_windows-1.5.17.exe` (the "previous build") | same scratch | `gh release download v1.5.17 --pattern …` | SHA-256 `b85e411b…af81a58` equals the release asset's digest | digest | same |
| Founder's PC (`autobyteus-windows` over SSH; the installed app) | `D:\ab843-work` (mine) | a limited, interactive scheduled-task agent that runs my commands in his session (screenshot, clicks, keys, launch installers non-elevated); a `consent.exe` watcher | originally expected beta.3 installed for all users in `D:\Program Files\AutoByteus` (as left by 840 and 792) | `http://127.0.0.1:29695/rest/health` 200 | remove `D:\ab843-work`, the tasks `ab843-*`, any test folder; restore the installed version (see plan change 5) |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A data marker that must survive Keep, reinstall, update | the app's existing data (`%APPDATA%\AutoByteus`, the WSL distribution `AutoByteus`); I record counts, sizes and the shared-folders marker hash for `%APPDATA%\AutoByteus` before and after | his data is test data from 792/840 plus anything he made since; only Keep paths are exercised; never Remove | restore the install mode; nothing of his removed |
| A folder the user cannot write | `C:\Program Files\AutoByteus` (P-2) | the check must create nothing there | verify absence |
| A new nested folder | `D:\ab843-work\nested\New` | mine | removed with `D:\ab843-work` |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected` (design-spec; implementation handoff "Persisted Data Transition Check").
- Representative existing-data setup and required behavior: the PC's existing app data and distribution; after uninstall (Keep) and a per-user reinstall, the app opens with the data and no setup page (AC-5).
- Evidence planned: before/after counts with marker hash for `%APPDATA%\AutoByteus`; the distribution still registered; health 200 and the app's own screen.
- Migration scenarios: N/A. Upstream ambiguity: none.

## Independent Group Pick

Picked from the catalog before reading the implementation handoff's Test Impact Plan:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `build-release` | the NSIS include and `build.ts`'s `nsis` options are packaging inputs; the catalog names packaging tests for installer changes | — |
| `updates` | the installer is what the updater starts; `windowsInstallerUpdate.spec.ts` reads the include | 3: a behavior replaced (`customInit` gains the refusal) |
| `desktop-shell` | picked, then dropped: no Electron main-process file changed (the shell group's checks read no installer file) | — |
| `others` | every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `build-release` | Both | reuse IMP-03 and rerun the two installer specs (case API-843-01) |
| `updates` | Both | same |
| `others` | Both | reuse IMP-03's tree tests (no source change since) |
| `desktop-shell` | API/E2E only | considered and dropped, reason above; not a finding |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` (6 cases, new) | hooks' lines, order and guards; the include stays ASCII; `build.ts` keeps its options | REQ-1, 2, 4, 5, 6; AC-7 | Still Valid (kills six one-rule mutations, IMP-02) | IMP-02 log | rerun in API-843-01; it proves structure only, not Windows behavior |
| `autobyteus-web/electron/updater/__tests__/windowsInstallerUpdate.spec.ts` | silence first, once, guarded by `isUpdated`; path follows the rename | REQ-3, 4 | Still Valid | IMP-03 log | rerun in API-843-01 |
| `autobyteus-web/scripts/__tests__/build-release/wslLayerBundle.spec.ts` | slices `build.ts` up to `nsis: {` | — | Still Valid | IMP-03 | none |
| A Windows-runner installer check | does not exist | — | — | — | not added now: runners have UAC off, interactive pages need UI automation; see Durable Coverage To Add |

UC-5 supplement: `autobyteus-server-ts/tests/unit/remote-access/{network-interface-classifier,node-network-service}.test.ts` (updated) still valid for mirrored /32 and negative modes; `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts` still valid for owner request and mode report. Keep all. No other selected group reads the changed facts directly. Instructions: `autobyteus-server-ts/AGENTS.md`, `autobyteus-web/AGENTS.md`, root `TESTING.md` (clean env and private test identity), `test-support/live-e2e/test-runtime-bootstrap.mjs` (isolated server launch pattern), `.github/workflows/release-{desktop,server-docker}.yml`. The two modified service files and their tests add no new workspace dependency. Release builds additionally cover the server package.

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-843-01 | REQ-1, 2, 4, 5, 6, 7 | repository specs | Existing Test + Reused | `pnpm -C autobyteus-web exec vitest run` on the two installer specs; reuse IMP-01 (compile), IMP-02 (mutations), IMP-03 (groups), IMP-04 (gates) | no source change since `9e0d97bc5e`; the reused results ran on it |
| API-843-02 | AC-7, build | release pipeline | Journey | Desktop Release `build_only` on the temporary branch `e2e/843-installer-build` (HEAD `2bc38ab5ac`); all build jobs, especially `build-windows` with the real icon | the release's own compile of the include; macOS and Linux jobs succeed |
| API-843-03 | REQ-1, REQ-7 | built installer | Journey | digest; installer manifest `requestedExecutionLevel`; file size; version | nothing in the exe asks for elevation at start |
| API-843-04 | baseline | founder's PC | Journey | record installs (HKLM/HKCU entries, folders), versions, data file list with hashes, distro, UAC setting, tasks; set up the driver | restore target and comparison basis |
| API-843-05 | REQ-5, AC-5 | installer run by hand over an all-users copy | Journey | as the logged-on user, unelevated: start the built installer interactively over the all-users beta.3; screenshot (1 s watch); then `/S` silent run and its exit code | the refusal as a person sees it; nothing changed (HKLM, HKCU, files, data) |
| API-843-06 | REQ-4, AC-4 | all-users update with the elevated inner run | Journey | the previous build is the released v1.5.18-beta.1 already installed for all users (plan change 1): close the app, run the built installer as the updater does (`--updated /S --force-run`) unelevated; founder answers Yes at the permission prompt | the prompt path, HKLM kept, files replaced, app reopened, not elevated, data kept |
| API-843-07 | REQ-6, AC-6b | all-users uninstall | Journey | run the Apps entry's `UninstallString` as the user (it has `/allusers`): founder answers Yes; the question defaults to No (Keep) | HKLM entry and files removed, data kept |
| API-843-08 | REQ-1, 2, AC-1, AC-2, AC-5 tail | fresh interactive per-user install | Journey | start the built installer as the user, pages seen at 1 s intervals; a `consent.exe` watcher from launch; type `C:\Program Files\AutoByteus` → refusal text, the folder page returns, Back and Next work, nothing left; then `D:\Program Files\AutoByteus`; finish; HKCU only | the headline; opens with the data kept in API-843-07 |
| API-843-09 | REQ-3, AC-3 | per-user update | Journey | uninstall the build (Keep); silent per-user install of stable v1.5.17; run the built installer as the updater does; no window, no `consent.exe`, same folder, reopened, version/files changed | per-user "previous build" to new build |
| API-843-10 | REQ-6, AC-6a | per-user uninstall | Journey | the Apps entry's `UninstallString` as the user; no `consent.exe`; Keep is the default; data kept | the per-user path needs no permission |
| API-843-11 | REQ-2 extra | folder check, nested new path | Journey | a path two levels below an existing folder (`D:\ab843-work\nested\New`) installs; probe leaves nothing in the install; an empty parent stays (accepted, C-2); a refused `C:\Program Files\New\AutoByteus` creates nothing | the leftovers the implementer listed |
| API-843-13 | REQ-8, AC-8 | the real `NodeNetworkService` in the PC's mirrored WSL | Journey + Existing Test | (a) rerun `network-interface-classifier.test.ts` and `node-network-service.test.ts` in autobyteus-server-ts on `e280546976`; reuse IMP-11..14; (b) the same service bundled from the checkout (`probe.ts`, esbuild) and run inside the AutoByteus distro with the PC's real interfaces: `AUTOBYTEUS_WSL_NETWORKING=mirrored` (expect `tailscale` set, address `100.x`, `dnsName` a `.ts.net` name), `nat` (expect none), unset (expect none); no change to the running server | the founder's own shape is the only real mirrored-WSL-with-Tailscale case; reverse lookup is read-only and bounded to 1 s; the probe runs in `/tmp` of the distro and is removed |
| API-843-14 | AC-8 build | server build | Journey | Server Docker Release `build_only` on `e280546976`; Desktop Release build job's server package step | the server change compiles and packages in the release's own jobs |
| API-843-12 | cleanup | founder's PC | Journey | restore released beta.3 for all users (as found), remove my folder and tasks; verify health | his copy as found |

- Test progress log needed: `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

None now. Installer behavior on Windows cannot be a repository test without UI automation on a Windows runner that has UAC off (so it cannot prove "no prompt"); the silent paths (per-user install, the refusal's exit code 2) could become a Windows-runner workflow later: a possible future automation improvement, not a product finding or proposal to expand this ticket.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron, NSIS installer (assisted, `oneClick: false`).
- Guideline used: `TESTING.md` installer paragraph; 792 step 7 and 840 API-840-12 for the PC method.
- Web-equivalent behavior: none changed. Shell-specific behavior: installer pages, registration, elevation, update, uninstall.
- Chosen approach and why: the built installer run graphically on the founder's PC, driven from SSH through a limited task in his session (screenshots, clicks, keys), because only a PC with UAC prompting shows "no permission prompt" and the real prompt of an all-users update.
- How the run avoids disturbing a running app: this is the first thing it does (his AutoByteus is reinstalled, updated and uninstalled on purpose, with Keep only; the data list is compared before and after); I say what I am about to do before each change and restore his install at the end. No Remove, no data deleted.

## Live Environment And Fixture Plan

- Order: build; PC baseline; refusal over the all-users beta.3; stable v1.5.17 all-users; the update with his first click; the all-users uninstall with his second click; fresh per-user install; per-user update; per-user uninstall; nested path; restore.
- Health / readiness: `http://127.0.0.1:29695/rest/health` 200; `app.log` lines.
- Evidence: screenshots per page (1 s watch while an installer runs), registry reads (HKLM and HKCU `Uninstall` entries and `InstallLocation`), folder listings, shared-folder settings hash and distribution presence, `consent.exe` watcher output, task results, process trees.
- Owned processes and temporary state: `D:\ab843-work`, tasks `ab843-*`, the scratch folder on the Mac, the temporary remote branch.

## Plan changes made during execution (2026-12-15)

1. **The previous build is the released v1.5.18-beta.1, not v1.5.17.** At about 11:06 PC time the founder's own AutoByteus updated itself to the beta published at 10:18 (all users; one permission prompt answered by him; evidence `API-843-04b`). All-users cases (AC-4, AC-5, AC-6b) now start from that copy; the per-user previous build (AC-3) is the same released installer, installed per user and silently (`/S`).
2. **The built installer carries the version `1.5.18-beta.1`** (a temporary commit on `e2e/843-installer-build`: `e280546976` plus the one-line `autobyteus-web/package.json` version; nothing else; never merged), so the app and Your AutoByteus stay on one version and no server version change is triggered on his Linux part. Both installers then report the same version: old and new are told apart by `app.asar` hash and the uninstaller's hash. The release's own version step is not in this case; delivery owns it.
3. **The all-users uninstall (AC-6b) runs silent (`/S /allusers`, one permission prompt).** The interactive question there is answered by a click in an elevated window, which my limited helper cannot make (UIPI) and which he should not be asked to make (Yes deletes his Your AutoByteus). The question's default is proved on the per-user uninstall (AC-6a), where it is the same uninstaller code.
4. **Cases AC-4 and AC-6b need his two permission clicks; every other case needs none.** I announce each before it appears.
5. **After the run his PC is restored as found now:** released v1.5.18-beta.1, all users, `D:\Program Files\AutoByteus`, installed with the released installer by an elevated silent run over SSH.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A phone reaching the node over a real tailnet through the Windows/Hyper-V firewall; the PC after the beta | no tailnet keys on runners; the PC after the beta needs his word | the Tailscale way lights up only with his tailnet | Yes | named by `/code_reviewer` as not provable here; delivery tells him |
| Tailscale mirrored-WSL `/32` lease forged marks (DEC-6 accepted residual) | accepted by the designer (DEC-6) | low | No | not tested |
| SmartScreen on a browser download of the unsigned installer | no browser download made here (792 saw no dialog either) | the unsigned warning is expected | Yes | none (DEC-027: unsigned) |
| A disposable Windows guest | none exists besides the CI runner (UAC off) | see Project Execution Discovery | No | reported |
| The app's own auto-update download | needs a published newer version; the updater's installer start is reproduced with its exact arguments | the download part is 840/792 evidence | No | reused from 792 step 5 |
| Hand-typed `/allusers`, `/currentuser`; silent fresh install | out of scope (C-1, C-3) | low | No | not tested |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None yet | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Notes: the initial plan above is superseded by Plan changes and Completion checks; see report for actual commands and deviations.

## Completion checks on resuming (2026-12-15)
- API-843-15, AC-6: locate 840/792 Keep and Remove results and diff the actual uninstall hook. Reuse unchanged Remove proof, never exercise it on the restored PC.
- API-843-16, AC-8: an app health response from an existing beta server does not prove a new server. Run the new Linux server package isolated (fresh home, data, owner and port) in mirrored WSL, first without the Tailscale adapter (omit only that interface for the test process; do not change the host network), then with system facts. Check health and the Phone Setup network endpoint; remove test files. No further installer or desktop interaction.
- API-843-17: catalog, clean ticket module cycle gate and hygiene. Independent UC-5 group supplement: remote-access (classification/Phone Setup), node-access (admission), remote-collaboration (service composition), others (repository). Align with IR-003 IMP-11..14, including still valid updated classifier and node network service tests; no new API/E2E durable coverage. Product path unchanged since dd4f5c9b70. No other catalog groups reached.

## Current round 2 — API-REV-002, change 7 (2026-12-15)
DR-001 released beta.2, but the desktop probe still failed (P-9), so API-REV-001's node report does not establish readiness. Basis: requirements REQ-9/AC-9,10,11, DEC-7/8; design round 2, SR-006, ARCH-REV-006 and AR-005 correction; IR-004, CRR-005 Pass, Small/High. Base f16a53a1cc, source 0ffa2532f8, reviewed HEAD 8a56e6876f. Earlier cases 01–17 retained for changes 1–6 per DR-001 integration checks; not proof for change 7. No packaging input changed; use Desktop Release build-only for real Windows artifacts, not to publish.
- Independent group pick: phone (composition, store), remote-access (PhonesPanel), others (every ticket); desktop-shell considered but no shell change. Union agrees with IR-004. TEST-CATALOG.md, root TESTING.md (isolated desktop and clean environment), web AGENTS.md. All three amended specs kept, not stale; no other reader of removed tailscaleDetected. Renderer alone changed, not QR format, server, network policy or mobile. No data transition. New durable coverage not needed beyond those regressions; real test depends on a Windows machine, a tailnet peer and temporary distribution.
- API-843-18 AC-9 reuse IMP-15/16/17 (red/green, group and gate results, browser fixture). No delta after code commit except ticket files. API-843-19 AC-10 fresh test artifact: build-only release-desktop.yml at reviewed SHA; verify installer and matching WSL archive digest. API-843-20 isolated Windows installation: unpack the installer payload to separate test directory and use real e2e launch profile and test-owned WSL distribution per electron/launch-profile/windowsDistribution.ts and 792. Do not disturb live install; unique port. API-843-21 AC-10 real desktop Nodes / Phone Setup tab recommended, Advanced status and code IP. API-843-22 pair via actual code over 100.94.167.5 only from this Mac, authorized phone request, revoke and prove rejection. API-843-23 Same Wi-Fi separately. API-843-24 remove owned resources and verify original copy unaffected. AC-11 is post-release, Delivery.
- DEC-8 authorizes PC and test pairing. No Serve configuration, no keys, pairing secrets or QR in evidence. Only test data. Follow 792 PC harness technique, using Windows native tools instead of Mac/Linux isolated CLI; no combined heavyweight local runs. Do not open firewall broadly. If isolated port is blocked, evaluate safe alternatives before evidence decision.
- API-843-25: clean detached ticket checkout for API-stage module cycles and catalog. These static checks need no fresh local package build. Use Windows build-only release runner for the real packaged test, not a local mock.
- Execution refinement: AC-10 case 21 will take the ready/Advanced screenshot before a code exists, case 22 will check the QR and immediately exchange the same code in memory. Use the intact payload from NSIS side by side instead of replacing the running beta.2: the requirement is its desktop path, not another installer test. The PC runs the real installer bytes after unpacking, with a second WSL registration and data root so no restart or access to personal data is needed. The Mac uses the mobile client's protocol, not the developer tunnel. Second tab check does not require another pairing.
