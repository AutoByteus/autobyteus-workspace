# API/E2E Coverage Investigation — autobyteus-840, round 2 (parts 2, 3 and 4)

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (parts 2, 3, 4 Approved); all paths here are in this ticket folder
- Investigation Notes: `investigation-notes.md` (P-5…P-10)
- Solution Revision Record: `solution-revision-record.md` (SR-002…SR-007)
- Design Spec: `design-spec.md` "Part 2", "Part 3", "Part 4"
- Design Review: `design-review-report.md` (ARCH-REV-002 Pass, on SR-004; part 4 not reviewed, Small / Low)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-005)
- Code Review Report / Revision Record: `code-review-report.md`, `code-review-revision-record.md` (CRR-001, Pass 9.95, CR-1 Low: a comment in `layer/desktop-programs.mjs`)
- Classification: **task_size Medium, architectural_risk High** (part 3)
- Current Investigation Round: 2. Round 1 (part 1, "Restart now") is closed: `api-e2e-revision-record.md` API-REV-001
- Trigger: code review pass; source `bbc6d242a3`, reviewed head `47bc6d250f`, base `960f5cdd2f`
- Written: 2026-12-14, before any round 2 case except starting the two build-only runs (API-840-07, -08)

## Current Requirement And Design Basis

- REQ-4…6 / AC-4…6: the Linux desktop's programs start only once the screen server is ready (mirrored mode no longer waits ~2 min); bounded wait; Docker untouched.
- REQ-7…10 / AC-7…10: at every start the app brings the Linux's own files (the "layer") to its version, as root, keeping data; "unchanged" costs one short call; a failed update leaves the earlier files; a new setup finds them unchanged.
- REQ-11, 12 / AC-11, 12: an app update installs without setup pages and reopens; at most Windows' permission prompt; macOS and Linux as before.

## Supported Scenarios And Real Usage

- Designer use cases: UC-2, UC-3, UC-4.
- Real-use scenarios added: the user answers **No** to the permission prompt during a silent update (UC-4); an installer started by hand still shows its pages (UC-4, design: first install unchanged); a second start right after the first (UC-3); WSL in its default (NAT) networking (UC-2).
- Scenarios that fit no listed use case: none.

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual changed boundary | Repository evidence | Not exercised by it | Broader mode |
| --- | --- | --- | --- | --- | --- |
| WSL image build | Yes | `layer/`, `Dockerfile.wsl`, `check-archive.sh` | layer tests on macOS with stand-ins for GNU tools | the installer on real Linux; the archive build | build-only run |
| Root installer in the user's Linux | New | `install-wsl-layer.sh` over `wsl.exe` stdin | `layer.test.mjs`, `wslLayer.spec.ts`, `WindowsServerManagerLayer.spec.ts` | real `wsl.exe`, root, GNU `mv -T`/`install`, a released archive's tools | real PC |
| Linux desktop start | Changed | wrapper, starter, supervisor file | `wait-for-x`, `desktop`, `start` tests | real X server, mirrored mode | real PC |
| Windows build | Changed | `wslLayer.tar` in the installer | `wslLayerBundle.spec.ts` | electron-builder on Windows | build-only run |
| Windows update | Changed | `quitAndInstall(true, true)`, NSIS `customInit` | updater specs; include compiles (IMP-24) | the compiled installer on Windows | real PC |

## Project Execution Discovery

- Guideline: `TESTING.md` (Fresh-start build; Windows Linux archive: "use only the Windows and WSL artifacts from the same passing job set for a PC test"), `RELEASE.md` "Build-only release run", `DESIGN.md` rule 12.
- Changed build inputs: `autobyteus-web/build/**`, `autobyteus-server-ts/docker/**`. The build-only runs on fresh runners are the fresh-start proof.
- Commit built: **`51c036ad56`** = `47bc6d250f` merged with `origin/personal` `76002e753d`, on the temporary branch `e2e/840-parts-2-4-build` (delete at cleanup). Why merged: the ticket branch still says version 1.5.17-beta.2; the PC has beta.3, whose server a beta.2 app would try to switch back. The base brought memory files of `autobyteus-ts`, one packaging doc and the version; none meets this ticket's code, so the implementation's results stand.

## Independent Group Pick

The implementation handoff's plan had been read when this pick was written.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `build-release` | layer files, image build, Windows build | 3 |
| `desktop-shell` | `electron/windows`, server manager | — |
| `updates` | desktop updater call, installer hook | 3 |
| `others` | every ticket | — |

`computers` not picked: no computer, VNC or desktop-stream code changes; the desktop as the user sees it is AC-4 on the PC. Same groups as the implementation's two plans.

## Existing Durable Coverage Inventory

| Test | Intent | Validity | Action |
| --- | --- | --- | --- |
| `docker/wsl/tests/{desktop,start,layer,wait-for-x}.test.mjs` | wrapper, starter, layer installer | Still Valid | reuse IMP-16; run on real Linux (API-840-14) |
| `electron/windows/__tests__/desktop-shell/{wslHost,wslLayer,windowsSetup}.spec.ts`, `electron/server/__tests__/WindowsServerManager*.spec.ts` | layer call and its order | Still Valid | reuse IMP-18 |
| `build/scripts/__tests__/build-release/wslLayerBundle.spec.ts` | LF and HEAD bytes | Still Valid | reuse IMP-18 |
| `electron/updater/__tests__/{appUpdater*,windowsInstallerUpdate}.spec.ts` | silent call; hook present | Still Valid | reuse IMP-23; the hook's effect only on the PC |

## Planned Cases

| Case ID | Criteria | Boundary | Kind | Steps |
| --- | --- | --- | --- | --- |
| API-840-07 | AC-6, AC-10 (archive side) | fresh runners | Build-only run | Desktop Release on `51c036ad56`: `build-wsl` with `check-archive.sh`, `build-windows`, the other targets |
| API-840-08 | AC-6 | Docker image | Build-only run | Server Docker Release, `build_only=true`, same commit |
| API-840-09 | AC-10 | released bytes | Artifact check (Mac) | from the run's installer, unpack `wsl-layer.tar` without running it; `--id` with the checkout's script equals the archive's mark from the `build-wsl` log |
| API-840-10 | AC-7, AC-8 | existing setup on the PC | Journey | founder's beta.3 setup with data → the run's installer started as beta.3's updater does (`--updated --force-run`); first start logs "Linux layer installed", files match the layer, data, sign-in, shared folder, phone and `.wslconfig` unchanged; next start logs "unchanged" |
| API-840-11 | AC-4 | real desktop | Journey | mirrored mode, three starts: screen server start → panel start, each under 15 s; one start in NAT mode |
| API-840-12 | AC-11 | real Windows installer | Journey | same run as -10: no setup page, at most the permission prompt, AutoByteus reopens; **No** at the prompt changes nothing; an installer started by hand shows its pages |
| API-840-13 | AC-5, 9, 12 and reuse | repository | Reused | IMP-16, -18, -23, -24, -25 (source `bbc6d242a3`; only ticket documents since) |
| API-840-14 | AC-8, AC-9 on real tools | Linux (GNU, bash 5) | Probe | the four WSL test files inside a real Linux |
| API-840-15 | AC-1 (part 1, added 2026-12-14) | released beta.3 | Journey | the founder presses "Restart now" on a PC with WSL off |

- Test progress log needed: Yes.

Added while running: API-840-12 also on a per-user install (silent, no prompt), because the reinstall for the clean-machine check was per-user.

## Durable Coverage To Add / Update / Remove

None planned.

## Desktop Application Validation Plan

- The founder's PC, with his clicks for the permission prompt. The `build-windows` artifact only, never a local Mac build. Starting state: the end of FU-792-11 (beta.3 installed for all users, with data).
- The update is started by running the installer with beta.3's own arguments, because a build-only artifact is in no update feed. AC-11 through the real feed can only be seen with the next published beta.

## Not Tested / Infeasible / Deferred

| Behavior | Reason | Risk | Only the user can check? | Follow-up |
| --- | --- | --- | --- | --- |
| The in-place server update after this app update | the artifact has the same version as the installed beta.3 | unchanged code; seen working at FU-792-11 step 5 | No | first update to the next published beta |
| The update offered by the real feed | needs a published release | the arguments are beta.3's own | No | next published beta |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed: Yes. API-840-10, -11, -12 wait for FU-792-11 to end on the PC.
- Durable coverage changes: No.
- Reroute before execution: No.
