# Code Review Revision Record — autobyteus-792

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record keeps the concise history.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-005 (Part B) | N/A | Fail, 9.1/10 | CR-1, CR-2, CR-3, CR-4, CR-5 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 / IR-006 Local Fix | Fail, 9.1/10 | Pass, 10/10 | CR-1…CR-5 resolved |

## Revision Entries

### CRR-001 — Part B full review: the AutoByteus-Shared mount race fails REQ-B3

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`. Source through `58b215dd36` against `origin/personal` `0c5c22e231`: 143 files, +4227/−1302.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `b84306d694` (IR-005)
- Relevant solution revision IDs: SR-011…SR-019
- Relevant architecture-review revision IDs: ARCH-REV-006 (Pass)
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, overall 9.1/10. Categories below 10:
  - category 1 = 7 (CR-1);
  - category 5 = 8 (CR-3);
  - category 6 = 8 (CR-5);
  - category 7 = 9.5 (CR-4);
  - category 10 = 8 (CR-2).
- What changed in the review result and why: the first result. Every use case traces as designed except REQ-B3 at a same-session restart. Root mounts AutoByteus-Shared by path in `vncuser`'s own home (`autobyteus-wsl-start:75-86`). A program of that user can swap in a link between the check and the mount, and so have root run its file (l.148).
- Supported product scenario / material-premise basis changes: AR-019's premise (a `vncuser` program plants links before a same-session restart) is confirmed and applied to the AutoByteus-Shared mount point. Rejected: C-2 (the `server-packages` bind, not reachable) and C-7…C-12.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - CR-1 (High, cat 1): mount race;
  - CR-2 (Medium, cat 10): devkit dead Windows lookup;
  - CR-3 (Medium, cat 5): `WindowsIpc` builds the Windows owners, off B.10;
  - CR-4 (Low, cat 7): `WindowsFolderRefusal.vue` placement;
  - CR-5 (Medium, cat 6): `--share` serves both the start and the short mount.
- Material score or classification changes: Local Fix (implementation-owned) for all five.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the real-PC ACs are not yet run; UC-B6 waits for 800's `linux-x64` engine.

### CRR-002 — IR-006 fixes verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. Diff `9cb6fbe4bf..2be8978256`, excluding tickets: 17 files, all within the files of CR-1…CR-5. No data contract, spine or shared interface changed.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `445583e7bc` (IR-006)
- Relevant solution revision IDs: SR-011…SR-019
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, 9.1/10 (CRR-001)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: all five findings are fixed and verified in the code at `2be8978256`.
- Supported product scenario / material-premise basis changes: none. AR-019 now covers the AutoByteus-Shared mount point.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-1 | Open (High) | Resolved | IR-006, `b1824c9554`, `497adf32e7`, `3909dd18bd` | `autobyteus-wsl-start:78-92`: the directory is pinned as the working directory, checked for its physical path and `0:755`, and mounted with `--no-canonicalize` through `/proc/$BASHPID/cwd`; a moved directory is reported as a failed share. Tests at `start.test.mjs:139-169, 184`; IMP-75 has 12 passing tests |
| CR-2 | Open (Medium) | Resolved | `64570e351e` | The win32 lookup, `WINDOWS_EXECUTABLE_NAME` and the stale texts are removed; the test is updated |
| CR-3 | Open (Medium) | Resolved | `84d9006efe` | `composeWindowsServices.ts` builds the owners; `WindowsIpc` imports them as types only; `windowsIpc.spec.ts` covers its handlers; IMP-73 shows no new pairs |
| CR-4 | Open (Low) | Resolved | `ffad281784` | Moved to `components/folderPicker/`; five imports updated |
| CR-5 | Open (Medium) | Resolved | `b1824c9554` | `hold` passes `--start`; the short `--share` accepts `/mnt/[a-z]/*` only; test at `start.test.mjs:171` |

- New or remaining finding IDs: none
- Material score or classification changes: from 9.1 (Fail) to 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - AC-B3 on the real PC should confirm that the mount lands on the pinned directory through WSL's `mount.drvfs` helper.
  - UC-B6 waits for 800's `linux-x64` engine.

### CRR-003 — API-REV-004 failure origin: two implementation Local Fixes

- Canonical review report updated: `code-review-report.md` (round 3 meta, "Round 3 failure origin (CRR-003)", Classification, Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, round 3; no scorecard
- Review scope: `N/A` (failure-origin). Source is unchanged since `2be8978256`.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` at `f321e870a7` (API-REV-004, Fail 61.0%); F-792-B1, F-792-B11
- Relevant solution revision IDs: SR-011…SR-020; design correction `9e3edd79c7` (B.5:220)
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10/10 (CRR-002)
- Current authoritative result: Fail, `Local Fix` owned by implementation
- What changed in the review result and why:
  - **CR-6 (High, cat 1), F-792-B1.** `wslArchive.ts:62` opens the file in `a+` mode, and Windows refuses `ftruncate` on that handle (`:72`, `:91`, `:96`; EPERM in `B-PC-repro.log`). Writes at `:84` rely on append mode. The fix needs a non-append handle (`r+`), positional writes and a spec case. This is also an earlier review gap: the code is Windows-only and its test runs only on macOS and Linux.
  - **CR-7 (Medium, cat 1), F-792-B11.** The changed `release-desktop.yml` (digest `d518d01c…`) has no `reviewedSigningCode` entry, which `check-release-trust.mjs:17-20` requires. The design was corrected at `9e3edd79c7`. This review confirmed the workflow diff:
    - the WSL job has no signing environment or secrets;
    - the triggers, permissions, signer job, its environment and steps are unchanged.
    The fix is one entry, `reviewedAt: '2be8978256'`. This is also an earlier review gap.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-1…CR-5 | Resolved | Resolved | IR-006 | Unchanged since CRR-002; no source change after `2be8978256` |

- New or remaining finding IDs: CR-6 (High), CR-7 (Medium)
- Material score or classification changes: the CRR-002 category 1 score is reopened; it is rescored at the next implementation review. Classification: `Local Fix` (implementation).
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - Windows file behavior needs a Windows run; F-792-B1's PC recheck is the proof.
  - AC-B3's mount confirmation is still open, because the guest never imported.

### CRR-004 — IR-007 fixes verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`. Diff `7e5824ad1e..65dccd40ae`: 3 files, +38/−3, all within CR-6 and CR-7's files.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `27e82404dd` (IR-007); CR-6, CR-7
- Relevant solution revision IDs: SR-011…SR-020; B.5 correction `9e3edd79c7`
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, `Local Fix` (CRR-003)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: both fixes are verified in the code and evidence; see the table below.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-6 | Open (High) | Resolved | IR-007, `246ab8bf94` | `wslArchive.ts:62-66, 88-94`: opens with `r+` (exclusive `wx+` only on ENOENT) and writes at explicit positions, handling short writes. Spec `:35` checks the rollback; spec `:45-63` replaces a stale tail across chunks and is red without positional writes (IMP-80). IMP-85: the fixed module passes 3/3 on win32 (`a+` control still EPERM); IMP-86: cleanup |
| CR-7 | Open (Medium) | Resolved | IR-007, `65dccd40ae` | `check-release-trust.mjs:30-34`: an appended entry `2be8978256` / `d518d01c…`, with the existing entries untouched (IMP-87). The witness test passes 33/33 (IMP-82) |
| CR-1…CR-5 | Resolved | Resolved | IR-006 | Unchanged |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 returns to 10; overall 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - The app-level Windows download, import and Running path and the CI build gate wait for API/E2E's rechecks.
  - AC-B3 is still open.

### CRR-005 — API-REV-005 failure origin: Design Impact (CR-9, CR-10), with an implementation Local Fix (CR-8)

- Canonical review report updated: `code-review-report.md` (round 5 meta, "Round 5 failure origin (CRR-005)", Classification, Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, round 5; no scorecard
- Review scope: `N/A` (failure-origin). Source is unchanged since `65dccd40ae`.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` at `a99113d78a` (API-REV-005, Fail 67.4%); F-792-B14, F-792-B6, F-792-DS10
- Relevant solution revision IDs: SR-011…SR-020; `9e3edd79c7`
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10/10 (CRR-004)
- Current authoritative result: Fail, `Design Impact` with an implementation `Local Fix`
- What changed in the review result and why:
  - **CR-8 (High, cat 1), F-792-B6:**
    - `autobyteus-wsl-start:15, 28` use `^[1-9][0-9]+$`, which rejects PIDs 1–9. The starter is PID 6 (the start script's own `$$`, before `exec`).
    - So `--stop` never sends SIGTERM to it and stops only the desktop. Electron then times out at 150 s and runs `wsl --terminate`.
    - The regex was reproduced in bash. No test covers a guard that matches.
    - Local Fix: `^[1-9][0-9]*$` and a test for the matching guard. This is also an earlier review gap.
  - **CR-9 (High, Design Impact), F-792-B14:**
    - Design l.282 builds `desktop-wsl.conf` from `base.conf` "with one change", believing it holds five programs. The real `base.conf` also runs `chrome` (CDP on 9222), `socat *:9223` and `websockify 0.0.0.0:6080`. That contradicts B.13 l.459 and AC-B14.
    - The node's three loopback ports and WSL's DNS listener also need reconciling.
    - A build guard is needed. This is also a partial review gap.
  - **CR-10 (High, Design Impact), F-792-DS10:**
    - The live catalog has no `computer-engine` entry, so neither the engine card nor the Your AutoByteus row is shown (`ExtensionsManager.vue:42-49`).
    - The design assumed an entry without a `linux-x64` build.
    - Not reasonably detectable in source review.
- Supported product scenario / material-premise basis changes: two design premises are wrong (the `base.conf` contents, and the catalog's state before 800).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-1 | Resolved | Resolved; positive confirmed on the real PC | API-REV-005 | `findmnt`: 9p `rw` at `/home/vncuser/AutoByteus-Shared`, with the marker seen on Windows |
| CR-6 | Resolved | Resolved; confirmed on the real PC | API-REV-005 | Transfer and import to Running in 125.2 s |
| CR-7 | Resolved | Resolved; confirmed in CI | API-REV-005 | build_only 49116622140, Linux 84/84 |
| CR-2…CR-5 | Resolved | Resolved | IR-006 | Unchanged |

- New or remaining finding IDs: CR-8 (High), CR-9 (High, Design Impact), CR-10 (High, Design Impact)
- Material score or classification changes: CRR-004's category 1 is reopened by CR-8. Classification: Design Impact, with CR-8's Local Fix carried in the same implementation round.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - CR-9's DevTools exposure is inferred from the listeners and P-21, not tested by connecting.
  - The ten-minute idle quit, AC-B3's link and Restart case, and B-NET wait for a safe build.

### CRR-006 — IR-008 fixes verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review`. IR-008 source through `7f7b6d3d8d`, all within CR-8…CR-10's files and the revised C-W1, wall and DS-B10. The merge `298d58fe27` brings only release notes and the app's version, so there is nothing to rerun where the two sides meet.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `589e3416db` (IR-008); CR-8, CR-9, CR-10
- Relevant solution revision IDs: SR-021, SR-022
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-005, failure-origin)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: all three findings are fixed as the revised design says, and verified in the code and tests (below).
- Supported product scenario / material-premise basis changes: P-34 (the real `base.conf`) and the no-entry catalog are now in the design.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8 | Open (High) | Resolved | IR-008, `0360d85b63` | `autobyteus-wsl-start:15, 28`: `^[1-9][0-9]*$`. Tests with matching guards for PIDs 6 and 192 (TERM before the desktop), refusals of 0, 06 and 09, and identity mismatches. IMP-88 red, IMP-89 16/16 |
| CR-9 | Open (High, Design Impact) | Resolved | SR-021, IR-008, `cf81e6fcb2` | `desktop-programs.mjs` keeps a six-program allowlist, used for both generate and check. `check-archive.sh` starts DS-B2 in a networkless container with no added capabilities, opens a real Chromium sign-in, and `check-listeners.mjs` checks owners (loopback only, starter's server or its descendants, no 5900, 6080, 9222 or 9223). `desktop.test.mjs` 25/25 (IMP-90, IMP-99) |
| CR-10 | Open (High, Design Impact) | Resolved | SR-021, SR-022, IR-008, `8c27d35656`, `7f7b6d3d8d` | A presentation-only `windowsEngineCardFallback` in the Windows app's own window. `ComputerEnginePanels` goes in the `#windows-node` slot with Shared folders and the row whatever the engine's state, and other windows are unchanged. Spec covers 4 states × 2 window kinds (IMP-92 102/102). IMP-96 shows the rendered en and zh card |
| CR-1…CR-7 | Resolved | Resolved | — | Unchanged; signing-code files unchanged since `2be8978256` |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 returns to 10; overall 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: none of this has run on Windows, WSL or the real image; API/E2E must use fresh matched build_only artifacts.

### CRR-007 — API-REV-006 failure origin: implementation Local Fix (CR-11)

- Canonical review report updated: `code-review-report.md` (round 7 meta, "Round 7 failure origin (CRR-007)", Classification, Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, round 7; no scorecard
- Review scope: `N/A` (failure-origin). Source is unchanged since `7f7b6d3d8d`; only `TESTING.md` changed (`f7edbbcc89`).
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` at `c00da54666` (API-REV-006, Fail 65.0%); F-792-B14-CI
- Relevant solution revision IDs: SR-021, SR-022
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-006
- Relevant delivery revision IDs: delivery receipt `775afec20a`
- Prior authoritative result: Pass, 10/10 (CRR-006)
- Current authoritative result: Fail, implementation `Local Fix`
- What changed in the review result and why: **CR-11 (High, cat 11).**
  - The archive check's container (`check-archive.sh:50`) uses Docker's default security profile, which gives the image's sandboxed Chromium no user namespaces. Chromium reports "No usable sandbox!" (log l.1586), the sign-in wait in `check-sign-in.mjs:25` times out, and the listener check never runs.
  - The repository documents the need (`start-chrome.sh`, `computers.md:185`, the Docker-node shape `SYS_ADMIN` + `seccomp=unconfined`). WSL gives namespaces (P-28).
  - Fix: give the check container that facility, keeping the sandbox, `--network none` and every assertion. This is also an earlier review gap (CRR-006).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-9 | Resolved | Resolved; allowlist proven on the real image, listener proof blocked by CR-11 | API-REV-006 | `B-CI-006-archive.log` l.1585: the six programs |
| CR-1…CR-8, CR-10 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: CR-11 (High)
- Material score or classification changes: CRR-006's category 11 is reopened by CR-11. Classification: `Local Fix` (implementation).
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the narrowest container profile that works must be proven on the runner. The PC recheck should open a real sign-in page in WSL.

### CRR-008 — IR-009 fix verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 8
- Review scope: `Targeted Delta Review`. Diff `2c69130437..7d064d3609`: `check-archive.sh` only, +4/−2.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `0074c5d062` (IR-009); CR-11
- Relevant solution revision IDs: SR-021, SR-022
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-009
- Relevant API/E2E revision IDs: API-REV-006
- Relevant delivery revision IDs: delivery receipt `775afec20a`
- Prior authoritative result: Fail (CRR-007, failure-origin)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: CR-11 is fixed as required.
  - Only the disposable desktop check container gets the Docker-node shape (`SYS_ADMIN` + `seccomp=unconfined`), commented as standing in for WSL's user namespaces.
  - The network stays off, the sandbox is kept, and the assertions and the static container are unchanged.
  - IMP-106 checks the argv scope, exit propagation, size and cleanup; IMP-108 shows the payloads identical to `cee95ba020`.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-11 | Open (High) | Resolved | IR-009, `7d064d3609` | `check-archive.sh:51-53`: the options apply only to the desktop run; IMP-105 red, IMP-106 green; IMP-108 payloads unchanged |
| CR-1…CR-10 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: none
- Material score or classification changes: category 11 returns to 10; overall 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: the fresh build_only archive job is the proof. The runner's AppArmor user-namespace restriction is the remaining unknown.

### CRR-009 — API-REV-007 failure origin: Design Impact (CR-13), with Local Fixes (CR-12, CR-14)

- Canonical review report updated: `code-review-report.md` (round 9 meta, "Round 9 failure origin (CRR-009)", Classification, Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, round 9; no scorecard
- Review scope: `N/A` (failure-origin). Source is unchanged since `7d064d3609`.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` at `3e3d242ca2` (API-REV-007, Fail 81.9%); F-792-B6-residual, F-792-B3-display, and the B-NET-007 transition
- Relevant solution revision IDs: SR-021, SR-022; DEC-024 and DEC-025 (`7f8e88e69c`, `6aaeeb155c`)
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-009
- Relevant API/E2E revision IDs: API-REV-007
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10/10 (CRR-008)
- Current authoritative result: Fail, `Design Impact` with implementation `Local Fix`es
- What changed in the review result and why:
  - **CR-12 (High, cat 1):**
    - After a clean quit (exit 0 everywhere), `ssh-agent`, `gpg-agent` and `xiccd` from the Xfce session stay under `Relay(6)`. They keep the distribution `Running` (cold run +73 s) and accumulate one trio per start.
    - Fix: `--stop` and `--start` end the remaining UID-1000 processes, and DS-B5's reliance on P-23 is corrected.
    - Not reasonably detectable in source review.
  - **CR-13 (High, Design Impact):**
    - The shared root has no presence state, so a refused mount still shows "always shared" (`shared-folders.ts:108`, `SharedFolderRow.vue:22`).
    - `ensureSharedRoot`'s `mkdir` as `vncuser` (`:312`) can make the folder `mount_home_share` then always refuses (`autobyteus-wsl-start:83`). That path is Read, not reproduced.
    - The designer decides presence, who makes the mount point, and recovery. A partial review gap.
  - **CR-14 (Medium, cat 1):**
    - `portInUse` (`server-process.mjs:78-84`) has no connect timeout. An unanswered SYN in mirrored mode (PID 6 `SYN-SENT`, server after about 135 s) defeats the 30 s `portFreeMs`.
    - Fix: a short connect timeout and a test.
- Supported product scenario / material-premise basis changes: P-23, as relied on by DS-B5, and DS-B2:448's missing rule do not hold for the cases above.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8 | Resolved | Resolved; proven on the PC | API-REV-007 | Held exit 0 on an ordinary quit and on a 605 s idle quit |
| CR-9, CR-11 | Resolved | Resolved; proven on the runner and PC | API-REV-007 | Archive check passed; PC listeners are the server's only |
| CR-10 | Resolved | Resolved; proven on the PC | API-REV-007 | Row, availability, shares and Restart |
| CR-1 | Resolved | Resolved; refusal proven | API-REV-007 | Planted link refused, nothing mounted through it, marker intact |
| CR-2…CR-7 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: CR-12 (High), CR-13 (High, Design Impact), CR-14 (Medium)
- Material score or classification changes: CRR-008's category 1 is reopened. Classification: Design Impact, with Local Fixes carried in the same implementation round.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: CR-13's permanent path is not reproduced; CR-14 is measured once.

### CRR-010 — IR-010 fixes verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 10
- Review scope: `Full Re-Audit` of the IR-010 delta (`9b6d6d5ae3..f5e0ffba17`, 21 files); unchanged areas carry from CRR-008.
  - Why: `sharedRoot.missing` is a new field in a shared data shape, the shared-folders spine changes, and the fix builds on CR-1's.
  - The merge `d510c48fcd` brings only `tickets/`.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `2fc4d5d3ba` (IR-010); CR-12, CR-13, CR-14
- Relevant solution revision IDs: SR-025
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-010
- Relevant API/E2E revision IDs: API-REV-007
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-009, failure-origin)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: all three findings are fixed as SR-025 says, and verified in the code and tests (below). The structural checks rerun for the delta raise no new finding.
- Supported product scenario / material-premise basis changes: P-35 (the desktop's detached daemons) and DS-B3a are in the design.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-12 | Open (High) | Resolved | IR-010, `3f36881ffa` | `autobyteus-wsl-start:27-37, 51, 175-176`: a uid sweep (TERM, 5 s, KILL) after the starter and desktop, and before start; a starter that does not stop returns 1 (forced path). `windowsServerManager.ts:153-154` logs it. `start.test.mjs:129-156`; IMP-112 red, IMP-113 and IMP-115 green |
| CR-13 | Open (High, Design Impact) | Resolved | SR-025, IR-010, `3f36881ffa`, `b760e354e7`, `487b474358`, `ec3edef201`, `f5e0ffba17` | `prepare_home_share` (`autobyteus-wsl-start:93-111`) makes the name right without following it. Core is gated by the flag: no `mkdir`, `missing` from `lstat` plus exact `mountinfo`, and not offered to computers. The web shows the missing row and Restart help in en and zh, and New/Edit leave out a missing root. Script, core and web tests (IMP-114 and IMP-119 red, then green); IMP-126 rendered |
| CR-14 | Open (Medium) | Resolved | IR-010, `3f36881ffa` | `server-process.mjs:82`: a 1 s connect timeout resolves `false`. `server-supervisor.test.mjs:88` |
| CR-1…CR-11 | Resolved | Resolved | — | Unchanged; signing-pinned files unchanged since CR-7's entry |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 returns to 10; overall 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: PC proof pending (cold and idle quit to `Stopped`, shared-root failure and recovery, mirrored opening time).

### CRR-011 — API-REV-008 failure origin: Fail (Design Impact CR-15, Local Fix CR-16)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 11
- Review scope: `N/A` (failure-origin). Source is unchanged since `f5e0ffba17`; evidence is `b395ef0f9d`.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-008); F-792-B15-bind, F-792-B6-error
- Relevant solution revision IDs: SR-025
- Relevant architecture-review revision IDs: ARCH-REV-008
- Relevant implementation revision IDs: IR-010
- Relevant API/E2E revision IDs: API-REV-008
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10/10 (CRR-010)
- Current authoritative result: Fail. CR-15 is a `Design Impact`, CR-16 an implementation `Local Fix`; both go to `/solution_designer`.
- What changed in the review result and why:
  - **CR-15:** in mirrored mode, Windows' leftover entries on port 42817 block the guest's bind. Some are AutoByteus's own `CLOSE_WAIT` sockets, paired with the exited relay's `FIN_WAIT_2`; others are `TIME_WAIT`. The guest's 1 s probe reports the port free. In API-REV-007, the 127 s probe hang waited out those entries. My CR-14 prescription, "an unanswered SYN means free", was unmeasured, and it is an earlier review gap.
  - **CR-16:** the base manager clears `serverProcess` when the child exits (`baseServerManager.ts:372-375`), so `stopServer` returns at `:171` and `--stop` is never sent. The desktop, started as a daemon, keeps WSL running. This is an earlier review gap: I checked quit only on the healthy path.
- Supported product scenario / material-premise basis changes: the material premise in DS-B12/DS-B2 that the guest port is free after the server exits fails in mirrored mode.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-12 | Resolved | Resolved, proven on the PC | API-REV-008 | B-PC-008-idle, -cold, -screen: `Stopped` in about 15 s, no force |
| CR-13 | Resolved | Resolved, proven on the PC | API-REV-008 | B-PC-008-missing, -contents and screenshots |
| CR-14 | Resolved | Superseded by CR-15 | API-REV-008 | The 1 s bound stands; resolving `false` on the timeout lets the server bind too early (B-NET-008-start, -cold) |
| CR-1…CR-11 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: CR-15 (High, Design Impact), CR-16 (High, Local Fix)
- Material score or classification changes: CRR-010's category 1 is reopened (no scorecard this round)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: CR-15's OS mechanism is a correlation, not isolated. Hold items (a) to (d) are in the report.

### CRR-012 — IR-011 fixes verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 12
- Review scope: `Full Re-Audit` of the IR-011 delta (`5f383d77fd..5f2444b299`, 15 files). Why: it changes the desktop → node transport spine and shared interfaces, and reaches files beyond the two findings.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `6dd1905e16` (IR-011); CR-15, CR-16
- Relevant solution revision IDs: SR-026, SR-027
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-011
- Relevant API/E2E revision IDs: API-REV-008
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-011, failure-origin)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: both findings are fixed as DS-B12 and DS-B5 now specify, on P-36's measured premises. The structural checks rerun for the delta raise no new finding.
- Supported product scenario / material-premise basis changes: P-36 replaces CR-14's unmeasured meaning of a timeout.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-15 | Open (High, Design Impact) | Resolved | SR-026, SR-027, IR-011, `27ec7fa98d`, `74d61e8c97`, `5f2444b299` | Bind probe of the exact host and port, `EADDRINUSE`-only retry, 150 s on WSL (`server-process.mjs:78-86`, `server-supervisor.mjs:103-127`, `starter-paths.mjs:28-29`). One owned agent plus both sessions drained before and after `--stop` on every path (`windowsServerManager.ts:40-65, 186-216`). IMP-132, IMP-134 and IMP-138 red; IMP-133 41/41 and IMP-139 63/63 green |
| CR-16 | Open (High) | Resolved | IR-011, `74d61e8c97` | `holdNeedsStop` (`:94`), the `stopServer` override (`:170-175`), the deduplicated `distributionStop` (`:177-182`). Never launched, exit before and after health, repeated calls and the forced path are all tested (IMP-139) |
| CR-14 | Superseded by CR-15 | Closed | IR-011 | The connect probe is removed |
| CR-1…CR-13 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 returns to 10; overall 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - PC proof pending (NAT → mirrored, the retry, a quick or clean reopen, Restart while polling, quit after a failed start).
  - `electronApplication.ts` is at 500 non-empty lines.

### CRR-013 — API-REV-009 failure origin: Fail (Design Impact CR-17, CR-18)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 13
- Review scope: `N/A` (failure-origin). Source is unchanged since `5f2444b299`; evidence is `d78dc182d0`.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-009); F-792-B5-restart, F-792-B15-ws
- Relevant solution revision IDs: SR-026, SR-027, SR-028
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-011
- Relevant API/E2E revision IDs: API-REV-009
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10/10 (CRR-012)
- Current authoritative result: Fail. CR-17 and CR-18 are both `Design Impact`, routed to `/solution_designer`.
- What changed in the review result and why:
  - **CR-17:** the base class's Windows-side exclusive bind check (`baseServerManager.ts:76-81, 131`; `backendPortAvailability.ts:9-16`) refuses after the mirrored switch while the VM is up, even though the guest can bind. So Restart Server fails 5 times out of 5.
    - This is also an earlier review gap. My CR-15 note, that the host preflight "cannot see this", was unmeasured, and in CRR-012 I did not trace this path.
  - **CR-18:** `closeAllConnections()` leaves renderer WebSockets open, so every switch waits about 120 s.
    - `WindowsSetup.vue` never shows `connectionMessage`, so the user sees no slow-start notice.
    - Neither could be seen in the source: the test mocks the Electron call.
- Supported product scenario / material-premise basis changes: three premises fail:
  - DS-B12/B5 has no host check decided for a WSL node;
  - DS-B12 part 1 assumes `closeAllConnections()` closes WebSockets;
  - DS-B12 assumes the slow-start notice is shown on Windows.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-15 | Resolved | Resolved, proven on the PC (bind within the bound) | API-REV-009 | B-NET-009-mirrored: healthy after the switch. Its part 1 premise is reopened as CR-18 |
| CR-16 | Resolved | Resolved, proven on the PC | API-REV-009 | B-PC-009-failed-quit, -post-health: `Stopped`, no force |
| CR-1…CR-14 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: CR-17 (High, Design Impact), CR-18 (Medium, Design Impact)
- Material score or classification changes: CRR-012's category 1 is reopened (no scorecard this round)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - Why Windows refuses in CR-17 is not established.
  - The cold-open variant is inferred, not run.
  - CR-18's 150 s bound leaves about 30 s of margin.

### CRR-014 — IR-012 review: Fail 9.8 (CR-19 Medium, CR-20 Low)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 14
- Review scope: `Full Re-Audit` of the IR-012 delta (`5f2444b299..2035660702`, 12 files). Why: a new module, a base-hook override, and a shared refusal block on both the Mac/Linux and the Windows screens.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `a347a5383c` (IR-012); CR-17, CR-18
- Relevant solution revision IDs: SR-029, SR-030
- Relevant architecture-review revision IDs: ARCH-REV-011
- Relevant implementation revision IDs: IR-012
- Relevant API/E2E revision IDs: API-REV-009
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-013, failure-origin)
- Current authoritative result: Fail, 9.8/10. Category 1 scores 8.
- What changed in the review result and why:
  - CR-17's start-path check and CR-18's bound and note are fixed as designed.
  - **CR-19:** the base class's diagnosis after an early exit (`baseServerManager.ts:389-395`) still binds on the Windows side. In the state CR-17 measured, it can replace a real startup error with a port conflict that does not exist. This is also an earlier review gap in CRR-013.
  - **CR-20:** the first-start screen shows no owners for a port refusal.
  - The implementer's `PortConflictDetails` extraction is accepted.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-17 | Open (High, Design Impact) | Resolved (start path) | SR-029, SR-030, IR-012, `67f8b88dfc`, `2035660702` | `windowsServerManager.ts:87-99`, `windowsPortHolder.ts`; IMP-145 red, IMP-147 and IMP-156 green. The diagnosis path is CR-19 |
| CR-18 | Open (Medium, Design Impact) | Resolved | SR-029, IR-012, `67f8b88dfc` | `starter-paths.mjs:28-29` (300 s); the `WindowsSetup.vue` note; IMP-149 and IMP-150 red, IMP-151 green; IMP-152 and IMP-155 rendered |
| CR-1…CR-16 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: CR-19 (Medium), CR-20 (Low)
- Material score or classification changes: overall 9.8; category 1 scores 8; Fail
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - `netstat` and `tasklist` are not yet proven on the real PC.
  - The test-only `e2eLaunchPreflight` still does the host bind.

### CRR-015 — IR-013 fixes verified: Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 15
- Review scope: `Targeted Delta Review` (`2035660702..ce37ed5c8e`, 7 files, within CR-19's and CR-20's behavior; the base-class extraction keeps its behavior)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `2237f2d3e9` (IR-013); CR-19, CR-20
- Relevant solution revision IDs: SR-029, SR-030
- Relevant architecture-review revision IDs: ARCH-REV-011
- Relevant implementation revision IDs: IR-013
- Relevant API/E2E revision IDs: API-REV-009
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, 9.8 (CRR-014)
- Current authoritative result: Pass, 10/10
- What changed in the review result and why: both findings are fixed and verified in the code and tests.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-19 | Open (Medium) | Resolved | IR-013, `8f9cc05d04`, `ce37ed5c8e` | `findPortConflict` (`baseServerManager.ts:389-400`; Windows override `windowsServerManager.ts:89-104`); IMP-163 red, IMP-165 and IMP-172 green |
| CR-20 | Open (Low) | Resolved | IR-013, `0a0ad3e5bd` | `WindowsFirstStartView.vue:24-27`; IMP-166 red, IMP-167 green; IMP-168 rendered |
| CR-1…CR-18 | Resolved | Resolved | — | Unchanged |

- New or remaining finding IDs: none
- Material score or classification changes: category 1 returns to 10; overall 10 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - PC proof pending.
  - The listener read has not yet seen real `netstat` or `tasklist` output.

### CRR-016 — API-REV-010 proportional test-code review: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new). It also adds O-1 to Residual Risks in `code-review-report.md`.
- Review entry point and round: proportional API/E2E test-code review, round 1
- Review scope: the six durable API/E2E test paths (`24b90c1b32`, `5c6eef640a`, `f8e930896d`, `12597c6080`, `f9bd1af8f1`, `1d47f58ce8`)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-010 Pass, 95.4%); observations O-1 to O-3
- Relevant solution revision IDs: up to SR-030
- Relevant architecture-review revision IDs: up to ARCH-REV-011
- Relevant implementation revision IDs: up to IR-013
- Relevant API/E2E revision IDs: API-REV-010
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 10/10 (CRR-015, implementation review)
- Current authoritative result: test review `Pass`, with no test-code findings
- What changed in the review result and why:
  - The tests are clear, isolated, reach the scenarios through their real triggers, and pass on `ab74281aeb` (server E2E 25/25, web 49/49).
  - **O-1:** a Low copy mismatch this ticket introduced. It goes to the Solution Designer for a DEC-009 copy decision, and is an earlier review gap of mine (CRR-014).
  - **O-2 and O-3:** no finding.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-17 | Resolved in code | Proven on the PC | API-REV-010 | B-NET-010-restart: Restart Server 3 of 3 after the switch; the holder refused by name |
| CR-18 | Resolved in code | Proven on the PC | API-REV-010 | B-NET-010-switch: 114 s bind, the note from the first second |
| CR-19 | Resolved in code | Proven on the PC | API-REV-010 | B-NET-010-start-failure: its own error (code 137), no port conflict |
| CR-20 | Resolved in code | Proven on the PC | API-REV-010 | B-PC-010-first-holder: the owner named on a first install |

- New or remaining finding IDs: none in the test code. O-1 is pending a Solution Designer copy decision.
- Material score or classification changes: N/A (test review)
- Recommended recipient: `/delivery_engineer` (the test-review pass rule). O-1 goes to `/solution_designer` separately.
- Remaining risks or uncertainty:
  - AC-B2 and AC-B10 remain Accepted Unverified Risk.
  - A failed `netstat` read and non-English Windows are covered by unit tests only.

### CRR-017 — IR-014 (O-1 copy, base merge): Pass 9.95, CR-21 Low

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 16
- Review scope: `Targeted Delta Review` of `5681b3c4d7` and `01057df23e`, plus the merges `17e97c25ce` and `10564ed112`, checked where the two sides meet (remerge diff: three test conflicts, nine import-only moves, catalog lines, no source conflict)
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` at `71591bda53` (IR-014); O-1
- Relevant solution revision IDs: SR-031
- Relevant architecture-review revision IDs: ARCH-REV-011
- Relevant implementation revision IDs: IR-014
- Relevant API/E2E revision IDs: API-REV-010
- Relevant delivery revision IDs: the merge requested by the Delivery Engineer (no DR entry)
- Prior authoritative result: Pass, 10/10 (CRR-015); test review Pass (CRR-016)
- Current authoritative result: Pass, 9.95
- What changed in the review result and why:
  - **O-1:** each Windows screen's guidance names its own button, and Mac and Linux are unchanged.
  - **The merge:** verified.
  - **CR-21 (Low):** a changed test in group `settings` was missing from the Picked groups. It ran in the whole web suite.
  - **Earlier review gap (mine):** `fileExplorerReopen.spec.ts` had failed since IR-005, and the reviews didn't catch it.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| O-1 (CRR-016) | Pending the copy decision | Resolved | SR-031, IR-014, `5681b3c4d7` | `PortConflictDetails.vue` `buttonLabel`; `WindowsSetup.spec.ts` en and zh-CN; IMP-176 rendered |
| CR-1…CR-20 | Resolved | Resolved | — | Unchanged; whole web 7236 and Electron 688 pass after the merge |

- New or remaining finding IDs: CR-21 (Low, category 11, a test-plan record)
- Material score or classification changes: category 11 is 9.5; overall 9.95 (Pass)
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: fresh build_only runs are needed after the merge.

### CRR-018 — API-REV-011 proportional test-code review: Not Applicable

- Canonical review report updated: `api-e2e-test-review-report.md` (round 2). It also notes in `code-review-report.md` that CR-21 is resolved.
- Review entry point and round: proportional API/E2E test-code review, round 2
- Review scope: the durable test changes API/E2E made after API-REV-010: none. `262aaefc69` changes only `tickets/`. The three server E2E files are unchanged. The three web specs only moved, in the merge reviewed in CRR-017.
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-011 Pass, 95.1%)
- Relevant solution revision IDs: up to SR-031
- Relevant architecture-review revision IDs: up to ARCH-REV-011
- Relevant implementation revision IDs: up to IR-014
- Relevant API/E2E revision IDs: API-REV-011
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass, 9.95 (CRR-017); test review Pass (CRR-016)
- Current authoritative result: test review `Not Applicable`. CRR-016 stands.
- What changed in the review result and why: no durable test changed. CR-21 is resolved by the record line in `c71112f874`.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-21 | Open (Low) | Resolved | `c71112f874` | `implementation-handoff.md:47`: `settings` is in the Picked groups, citing IMP-184 |
| CR-1…CR-20, O-1 | Resolved | Resolved | — | API-REV-011: B-UI-011 shows the O-1 text in the shipped renderer; build_only Desktop 49225904656 and Server Docker 49225908790 succeed |

- New or remaining finding IDs: none
- Material score or classification changes: CRR-017's category 11 Low is resolved, so no Low findings are open
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The new Windows guidance has not been seen inside the installed Windows app; B-UI-011 used a stubbed preload bridge.
  - AC-B2 and AC-B10 remain Accepted Unverified Risk.
