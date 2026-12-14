# Implementation revision record — autobyteus-840

## Revision index

| ID | Trigger / round | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design-spec.md, part 1 (FU-792-14) | N/A | Initial Baseline, Small / Low | SR-001 | Ready for direct API/E2E |
| IR-002 | Solution Designer, part 2 (840-F3); note during the round on part 3 | N/A | Small / Low | SR-002, SR-003 | Implemented and checked; goes on with part 3 |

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

