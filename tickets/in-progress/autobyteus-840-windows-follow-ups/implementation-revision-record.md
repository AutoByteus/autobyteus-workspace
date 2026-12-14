# Implementation revision record — autobyteus-840

## Revision index

| ID | Trigger / round | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design-spec.md, part 1 (FU-792-14) | N/A | Initial Baseline, Small / Low | SR-001 | Ready for direct API/E2E |
| IR-002 | Solution Designer, part 2 (840-F3); note during the round on part 3 | N/A | Small / Low | SR-002, SR-003 | Implemented and checked; goes on with part 3 |
| IR-003 | Architecture Reviewer, part 3 pass | AR-003 (noted; fixed by SR-005) | Medium / High | SR-004, SR-005, ARCH-REV-002 | Ready for source review |
| IR-004 | Solution Designer, part 4 (840-F4) | P-9 | Design Impact (part 4 Small / Low; package Medium / High) | SR-006 | Implemented as designed; AC-11 returned to the Solution Designer |
| IR-005 | Solution Designer, answer to IR-004 (option B) | P-9 | Small / Low (part 4); Medium / High (package) | SR-007 | Ready for source review |

## IR-001 — Restart now restarts Windows, and says so when Windows refuses

- Trigger: Solution Designer's part 1 package (SR-001). Prior result: N/A. ARCH-REV, CRR, API-REV, DR: N/A.
- Behavior: UC-1, REQ-1…3, AC-1…3.
- Delta (`ced93e8ea9`): `electron/windows/wslHost.ts` passes `COMPUTERNAME` to Windows programs; `electron/windows/windowsSetup.ts` keeps a refused restart pending with its text instead of throwing; `components/windowsSetup/WindowsFirstStartView.vue` shows the line and Copy details; `windowsFirstStart.restartFailed` in en and zh-CN; three new test cases.
- Validation: [handoff](implementation-handoff.md), Checks Run (IMP-01…08).
- Next: `/api_e2e_engineer`.
- Limits: not run on a real Windows PC.

## IR-002 — The Windows Linux's desktop programs wait for their X server

- Trigger: Solution Designer's part 2 package (SR-002). During the round: part 3 (SR-003) is in architecture review; keep part 2's `Dockerfile.wsl` and `check-archive.sh` items minimal and build the WSL archive once, after part 3. Prior result: IR-001 passed API/E2E and was released as v1.5.17-beta.3. ARCH-REV, CRR, API-REV, DR for part 2: N/A.
- Behavior: UC-2, REQ-4…6, AC-4…6.
- Delta (`da9cf9ba9d`, all in `autobyteus-server-ts/docker/wsl/`): new `wait-for-x-wsl.sh`; `desktop-programs.mjs` puts it before `xfce`, `fcitx`, `disable_screensaver` and `copyq` and checks that; `autobyteus-wsl-start` removes the stale X99 socket and lock; one line each in `Dockerfile.wsl` (install) and `check-archive.sh` (present); tests.
- Validation: [handoff](implementation-handoff.md), Checks Run (IMP-09…13).
- Next: parts 2 and 3 go on together.
- Limits: the WSL archive is not built; not run on WSL (AC-4, half of AC-6).

## IR-003 — The Windows Linux's own files follow the app

- Trigger: the Architecture Reviewer's pass of part 3 (ARCH-REV-002 on SR-004). Prior result: IR-002, implemented and checked, held to travel with part 3. CRR, API-REV, DR for parts 2 and 3: N/A. AR-003 is a wording fix owned by the Solution Designer (done in SR-005).
- Behavior: UC-3, REQ-7…10, AC-7…10; part 2's UC-2, AC-4…6 travel with it.
- Delta (`3c8e7bf626`): the layer files move to `docker/wsl/layer/` with a new `install-wsl-layer.sh`; `Dockerfile.wsl` runs it and `check-archive.sh` checks its id; `wslLayerBundle.ts` and `build.ts` pack `wsl-layer.tar` for Windows; `wslLayer.ts`, `WslHost.rootWithInput` and `WindowsServerManager.prepareStart` install it before a start; tests.
- Validation: [handoff](implementation-handoff.md), Checks Run (IMP-14…19).
- Next: source review.
- Limits: no WSL archive or Windows build; nothing run on WSL or a PC.

## IR-004 — The Windows update installs silently

- Trigger: Solution Designer's part 4 package (SR-006, DEC-9). Prior result: IR-003 implemented and checked, ready for source review; not yet handed off, because part 4 joins the same build. ARCH-REV for part 4, CRR, API-REV, DR: N/A.
- Behavior: UC-4, REQ-11, REQ-12, AC-11, AC-12.
- Delta (`3a0e024106`): `electron/updater/appUpdater.ts` calls `quitAndInstall(true, true)` with a comment; `appUpdater.spec.ts`, `appUpdaterAutomatic.spec.ts`, `appUpdaterAutomaticMac.spec.ts` expect it.
- Validation: [handoff](implementation-handoff.md), Checks Run (IMP-19…21).
- Result: **Design Impact.** The installed app chooses the installer's arguments, so beta.3 → next beta (AC-11) still runs interactively. Options A and B are in the handoff.
- Next: `/solution_designer`; the cumulative package goes to source review after the decision.
- Limits: no real update run on any platform.

## IR-005 — The Windows installer makes itself silent when it is an update

- Trigger: the Solution Designer's answer to IR-004's Design Impact: option B, design SR-007 (`84f1769831`). Prior result: IR-004, implemented as designed with AC-11 unmet. ARCH-REV for part 4, CRR, API-REV, DR: N/A.
- Behavior: UC-4, REQ-11, AC-11.
- Delta (`bbc6d242a3`): `build/windows/uninstall.nsh` gets `customInit` (`--updated` → `SetSilent silent`); new `electron/updater/__tests__/windowsInstallerUpdate.spec.ts`. The app-side change of IR-004 stays.
- Validation: [handoff](implementation-handoff.md), Checks Run (IMP-22…25).
- Result: Ready for source review.
- Next: `/code_reviewer` (parts 2, 3 and 4 together).
- Limits: the include is compiled on macOS around a dummy app; no Windows build, no installer run.

