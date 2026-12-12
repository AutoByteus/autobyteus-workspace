# Implementation Handoff — autobyteus-27 Computer Engine on Linux hosts

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Medium / High). It passed as ARCH-REV-002 (SR-007) and ARCH-REV-003 (SR-008). Handoff rule: implementation complete, `architectural_risk=High` → `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (SR-004, approved for linux-x64).
- Investigation notes: `investigation-notes.md`.
- Solution revision record: `solution-revision-record.md` (SR-001…SR-008).
- Design spec: `design-spec.md` (SR-008).
- Supplemental task artifacts:
  - `probes/p2b/engine-part-linux.mjs`, the draft whose Linux values were reused;
  - `evidence/P-2b/summary.md`;
  - `evidence/P-2c/summary.md`, where mmap shows as `cache=0x5`.
- Design review report: `design-review-report.md` (ARCH-REV-003, Low finding AR27-003 for the Solution Designer: wording only).
- Architecture review revision record: `architecture-review-revision-record.md`.
- Triggering rework report: N/A (initial).

All paths are in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/`.

## Where the code is

| Repository | Location | Branch | Base | Commits |
| --- | --- | --- | --- | --- |
| `AutoByteus/autobyteus-extensions` | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions` (local clone, not pushed) | `feat/autobyteus-27-computer-engine-linux` | `ac4ed3d` (main) | `c661d70` step 2 (pure refactor), `4230519` step 3 (linux-x64 build and host check) |
| `autobyteus-workspace` (core) | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux` | `design/autobyteus-27-computer-engine-linux` | `origin/personal` `a8d348cd22` | `44e7c5be51` step 4 (live suites, docs); this handoff, the revision record and `evidence/IMP/` in the commit after it |

**Not merged into anything, and not rebased onto 808.** autobyteus-808 has not merged: the PTM reports days, with no remote branch yet. Per requirements § Prerequisites, this round builds against today's bases. The PTM tells this run when 808 merges, with both hashes and the final C-2 form.

## Current Implementation Summary

- Implementation cycle: `Initial`.
- Implementation revision record: `implementation-revision-record.md`.
- Current implementation revision ID: `IR-001`.
- Related revision IDs:
  - solution: SR-007, SR-008;
  - architecture review: ARCH-REV-002, ARCH-REV-003;
  - code review, API/E2E and delivery: N/A.
- Triggering finding IDs: N/A.

## Routing Classification (Mandatory)

- Task size: `Medium`.
- Architecture risk: `High`.
- Design classification section / evidence reference: `design-spec.md` § Task Size And Architectural Risk.
- Classification confirmed or changed: `Confirmed`.
- Evidence and rationale:
  - the change landed where the design said: one package module, its description, README and tests; in core only the live suites, `test-engine-host.mjs`'s header and two docs;
  - no core `src/` file changed;
  - the risk drivers stand (a new platform for the isolation boundary, a host check that decides when the engine may boot, shared files with 808).
- Selected route: `Code Review`.
- Lightweight self-review for the direct route: `Not Applicable` (High).
- New design impact or escalation trigger: `None` open. The one Design Impact of this round (the part's size) was decided as SR-008 and passed by ARCH-REV-003.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Install on Linux x86_64 | `install` → `buildFor(ctx.platform)` → `checkHost(build)` → `checkSocketPaths(ctx, build)` → downloads of each distinct pin file → `setUp(ctx, build)` (vmYaml from `build.vm`; CLI member `docker/docker` only) → stamp with four names (`index.mjs`) | Unit: test 21. Real: IMP-05, install in 184.5 s, `vmType: qemu`, `legacyBIOS`, 9p, three files, four stamp names |
| UC-002 | Install refused with the one step before anything is created | `checkHost` is the first step after `buildFor`, before the socket check and `downloads/` | Unit tests 22–24: the six design examples verbatim, plus denied alone, old/6.2.0/unreadable version, the families; `downloads/`, `shortDir`, progress and limactl all untouched |
| UC-003 | A start boots only when the host check passes; a running VM is unaffected | `actions.start` → `buildFor` → socket check → `isSetUp` → `vmState` → when not `Running`: `checkHost(build)` → `vmYaml(ctx, build, hostFolders)` → `limactl start` | Unit test 26: rejects with the step and no `limactl start`; a running VM answers without asking the host. Real: IMP-05 start in 24.0 s with `accel=kvm` |
| UC-003 (status) | `status` of a stopped VM carries the step | `status` → `isSetUp(build)` → `vmState` → when not `Running`: `missingOnHost(build)` | Unit test 25; a running VM reports `Running` and asks the host nothing |
| UC-004 | 808's folders on Linux | **Waits for the rebase.** `vmYaml` writes each folder's `location` as today; 808's `mountPointOf` lands there at the rebase. This ticket adds only `9p.cache: mmap` to each mount (already in place: `build.vm.ninePCache`) | Real (pre-808 layout, folders under `/home/ryan-ai/hdd_drive`): read-only enforced by QEMU (`Read-only file system`), the writable folder's file owned by uid 1000, a host change seen in 60 ms, `cache=0x5` on both mounts |
| UC-005 | stop / lifecycle stop / Remove on QEMU | unchanged code (770) | Real: stop 4.7 s, the lifecycle stop on a stopped machine 25 ms, no QEMU process left after delete |
| UC-006 | another platform refused | `buildFor` throws `TEXT.noBuild` | Unit: `win32-x64` refused, by the test build and by the default part, with nothing created |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.
  - The folder mechanism, C-2, `computer-folders.ts` and CEL-03's folder expectations (`:594`, `:623-628`) are untouched: they are 808's.

## Key Files Or Areas

Extensions repo:

- `computer-engine/server/index.mjs`. Sections in the order SR-008 records, each with a one-line `// ──` header: pins per platform → BUILDS → TEXT (and LIMITS) → host probe, HOST_STEPS and hostCheck → layout and socket check → run/sha → vmYaml → provisioning → createComputerEngine.
  - `BUILDS['darwin-arm64']`: today's values; `hostCheck: null`.
  - `BUILDS['linux-x64']`: pins `7689effb…`, `28e6cfe7…`, `6813af07…` (one object for `engine` and `cli`). Checked against the files on the HDD with `sha256sum`; the URLs answer 200; the Docker tarball holds `docker/docker`.
  - `realHost`: `openKvm`, `findProgram` on `TOOL_PATH`, `qemuVersion(program, timeoutMs)` via `run`, and `osRelease`.
  - `HOST_STEPS`: the design's tables.
  - `checkLinuxX64Host`: a function declaration, so `BUILDS` can name it before its section.
  - `LIMITS.qemuVersion = 1_000`.
  - `createComputerEngine({ builds, env, host })`, with `buildFor`, `missingOnHost` and `checkHost`.
- `computer-engine/extension.json`:
  - `platforms: ["darwin-arm64", "linux-x64"]`;
  - the en and zh-CN sentences exactly as § Concrete Examples gives them (Mac delta 1).
- `README.md`: the table row and the Computer Engine section (builds, host check, socket limits; `PINS` wording replaced).
- `tests/computer-engine.test.mjs`:
  - today's tests run on the darwin build through `builds`;
  - the description test asserts `Object.keys(BUILDS)` equals `platforms`;
  - tests 20–27 are new (design tests 1–6); test 7 is today's suite on the darwin build.

Core:

- `tests/e2e/computers/computer-engine-live.e2e.test.ts`: the `ENGINE_PLATFORMS` table (vmType, mountType, data-root limit 65/69, Lima cache folder, serial log, download labels, VM process match) replaces `ON_MAC` and each line of the design's table:
  - the gate header;
  - `:19/:558/:796/:868` (Lima's cache folder);
  - `:103-104/:297` (the platform gates);
  - `:336` (`win32-x64`);
  - `:404-405` (the VM process count);
  - `:409` (the serial log);
  - `:477` (the platform);
  - `:479-500` (Linux's R-F under `os.tmpdir()`, removed by its exact path; `rfOtherFileSystem` in CEL-03's evidence);
  - `:568`, `:570`, `:585` (data-root limit, vmType, mount type);
  - `:616/:636` (`ownedByNodeUser`).
- Two more lines the design's table did not list, which the change itself makes necessary:
  - `:545`: CEL-02's description match is now the two-OS sentence ("No administrator password" no longer exists);
  - `:564`: the download labels per platform (Linux has one "Docker 29.10.2" file).
- `plain-computer-live`, `computer-live`, `computer-desktop-live`, `remove-docker-desktop-computers-live`, `sandboxes-migration-live`, `application-computers-live`: the gate is `["darwin", "linux"].includes(process.platform)`, and the comment says "on macOS or Linux".
- `tests/e2e/computers/helpers/test-engine-host.mjs`: header only (socket limit per OS, a Linux usage line, the host need). Its `--share-ro` arguments and the `mountPoint` it sends are 808's.
- `docs/modules/computers.md` § The Computer Engine; `docs/modules/extensions.md` (`ctx.shortDir` limits, § Computer Engine).

## Important Assumptions

- 808's planned C-2 form (`hostFolders[].mountPoint`, read through `mountPointOf`) holds. Until the rebase, `vmYaml` mounts each folder at its own path, as on `ac4ed3d`.
- The description text is shared with the Mac. The PTM brings the Mac delta list (design-spec end) to the Mac PTM; it is unchanged by implementation:
  1. the sentence;
  2. `BUILDS['darwin-arm64']` and the CLI member;
  3. "this system allows";
  4. the gates.

## Known Risks

- **The part's size:** 651 non-empty lines, from 491 before the change. SR-008 estimated about 600–620. The extra lines are comments and the frozen nested tables, not another responsibility. `index.mjs`'s diff is 270 changed lines, above the 220 signal, because the darwin pins moved into the table. Code review checks this against SR-008.
- **The status budget:** `status` runs `limactl list` (4 s bound, `LIMITS.list`, unchanged) and, on a stopped Linux machine, the version read (1 s bound). If both hit their bounds, that is 5 s, core's whole `SERVER_PART_STATUS_TIMEOUT_MS`. Normally they take milliseconds (IMP-05: status answers at once). Noted, not changed: it needs both programs to hang.
- **Untested here:** the real probe's negative paths (`denied`, `absent`, missing programs, an old QEMU) are covered by the scripted host only. On this machine every fact is `ok`, and IMP-05 exercised the real probe's positive path end to end. R-L4 (Fedora/Arch steps untested on real systems) stands.
- **The rebase onto 808:** conflicts are expected in `index.mjs` (`hostFoldersOf`, `vmYaml`'s mount line), `computer-engine-live.e2e.test.ts` (CEL-03, R-F) and `test-engine-host.mjs`. The design escalates if 808's final C-2 changes more than each folder's mount point.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`.
- Reviewed root-cause classification: `File Placement Or Responsibility Drift` (platform facts spread through the module).
- Reviewed refactor decision: `Refactor Needed Now`, local. Done as step 2 (`c661d70`), with today's 56 tests green (IMP-01).
- Implementation matched the reviewed assessment: `Yes`. No `if (linux)` outside `BUILDS`, the host check and the yaml's optional lines; no `process.platform` read in the part.
- If challenged, routed as `Design Impact`: `Yes`, once (the file size), decided as SR-008.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`.
- Legacy old-behavior retained in scope: `No`.
  - The `PINS`, `UNIX_PATH_MAX` and `PLATFORM` exports are removed, and the tests import `BUILDS`.
  - The "No administrator password." sentence for every platform is replaced.
- Dead code in the touched files and modules removed: `Yes`.
- Dead code found elsewhere, added to `follow-ups.md`: None.
- Shared structures remain tight: `Yes`. A build has `pins`, `vm`, `socketLimit` and `hostCheck`. Only `vm.ninePCache` and `vm.legacyBIOS` are optional, and only on the 9p/x86_64 build.
- Canonical shared design guidance reapplied: `Yes`.
- Deviations from a design principle decided during implementation: `None` beyond SR-008's recorded size deviation.
- Changed source files within size guardrails: `No`, by the recorded exception. `index.mjs` passes 500 under SR-008 (contract §2: one file). No other source file is near the limit.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`.
- Design-spec decision reference: § Persisted Data / State Transition Decision.
- Implementation follows the approved decision: `Yes`. A Mac stamp keeps the same four names and pins (IMP-01/02, the darwin cases).

## Environment Or Dependency Notes

- **This machine:** Ubuntu 26.04, kernel 7.0.0-44, x86_64; `/dev/kvm` with the seat ACL for `ryan-ai`; QEMU 10.2.1 (`/usr/bin/qemu-system-x86_64`, `qemu-img`); OpenSSH 10.2.
- **IMP-05's data:** under `/home/ryan-ai/hdd_drive/ab27/imp-05`, removed by the run. The pinned files stay in `/home/ryan-ai/hdd_drive/ab27/downloads`.
- **Never used:** the founder's nodes and the host's Docker. IMP-05 ran Docker only through the machine's socket.
- **Command setup:** Node is not on PATH, so commands use `export PATH=/tmp/ab27-bin:$HOME/.nvm/versions/node/v22.23.2/bin:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0`. `/tmp/ab27-bin/pnpm` runs `corepack pnpm`.

## Checks Run

Evidence is in `evidence/IMP/` in the ticket folder.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `node --test "tests/*.test.mjs"` (extensions) | ext `c661d70` | Linux x86_64, Node 22.23.2 | step 2: `BUILDS` (darwin only), `buildFor`, the whole package suite | design step 2 (pure refactor), UC-006 | Pass | `IMP-01-package-suite-step2.log` | `# pass 56` / `# fail 0` |
| IMP-02 | `node --test "tests/*.test.mjs"` (extensions) | ext `4230519` | same | `index.mjs` whole (scripted `limactl`/`docker`, scripted host), `extension.json`, pack | design tests 1–7; REQ-002, REQ-003, REQ-006, AC-006 (unit), AC-009 | Pass | `IMP-02-package-suite.log` | `# pass 64` / `# fail 0`; `ok 22 - the host check: the exact line for each example of the design (examples 1–6)` |
| IMP-03 | `pnpm -C autobyteus-server-ts typecheck` | core `44e7c5be51` | same | the 7 live suites, `test-engine-host.mjs` (tests config) | — | Pass | `IMP-03-server-typecheck.log` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)` |
| IMP-04 | `pnpm -C autobyteus-web typecheck` | same | same | cross-package tests | — | Pass | `IMP-04-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-05 | `node probes/imp/IMP-05-real-part-smoke.mjs <ext>/computer-engine/server/index.mjs /home/ryan-ai/hdd_drive/ab27/imp-05 /home/ryan-ai/hdd_drive/ab27/downloads` | ext `4230519` | this machine, real QEMU/KVM, real pins from the HDD folder | the default export: real host probe, `install`, `status`, `actions.start` (2 folders), `actions.stop`, `stop` | UC-001, UC-003, UC-005; REQ-001, REQ-003, REQ-004 (VM side); DEC-009 | Pass (20/20) | `IMP-05-real-part-smoke.log`; run 1 `IMP-05-real-part-smoke-run1.log` | `PASS kvm: accel=kvm`; `PASS 9p-mmap: … ro,relatime,cache=0x5 … rw,relatime,cache=0x5`; `PASS ro-enforced: … Read-only file system`; `PASS container: x86_64 \| second`; `PASS cleaned: … machine processes left: 0`; `exit 0` |
| IMP-06 | `env -u RUN_COMPUTER_ENGINE_LIVE_E2E -u RUN_COMPUTER_LIVE_E2E pnpm -C autobyteus-server-ts exec vitest run <the 7 changed live suites> --no-watch` | core `44e7c5be51` | same | the suites load and their gates evaluate | — | Pass | `IMP-06-live-suites-collect.log` | `Test Files  7 skipped (7)`, `Tests  47 skipped (47)` |

- **IMP-05 run 1:** 18/20, both misses in the probe itself, not the part. The probe was corrected and run 2 passed 20/20.
  - 9p: the probe looked for the word `mmap`, but the kernel shows v9fs's mmap mode as `cache=0x5`, as P-2c recorded.
  - Cleanup: `pgrep -f` matched the shell that ran the probe, whose command line holds both `qemu-system-x86_64 --version` and the data root. No QEMU was left.
- Base merged this round: `No`.
- **Not run, and why:**
  - **The live suites with their gates on**: CEL, PLC, RDC, CMP, CFA, the application suite. This is design step 5 (Phase 2), after the rebase onto 808. Without 808, core shares no folders on Linux, and CEL-03's expectations are 808's to rewrite. CEL-01 (no VM) could run on Linux now; it belongs to the same Phase 2 run.
  - **The real host probe's negative paths**: this machine has every prerequisite (see Known Risks).
  - **Mac runs**: the Mac reruns CEL-03, CMP and install before merge (design step 6).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no rendered surface changed. The card shows the description text and the install error as they come. `ui/index.html` is unchanged; its licence list holds on Linux, because the same four components are shipped.

## Downstream Coverage Hints / Suggested Scenarios

- **After the rebase**, check that each mount line in `lima.yaml` carries `mountPoint` from core and `9p: { cache: "mmap" }`. A real start should show `cache=0x5` on every 9p mount.
- **AC-006 live:** run the card's Install, a create and the status with `/dev/kvm` access removed. One way is to revoke the seat ACL (`sudo setfacl -x u:$USER /dev/kvm`, restored afterwards). That needs root on the founder's machine, so it is the founder's call; otherwise ask the Solution Designer for an evidence decision. This shows the step on the card and in `COMPUTER_START_FAILED`, and leaves `downloads/` absent.
- **CEL-10/13's process lists:** on Linux they match Lima's host agent by `/vm/<hex>/c/ha.pid` and `/bin/limactl start c`. `virtualMachineCount` matches `qemu-system-x86_64` processes whose command line names `<shortDir>/c`; IMP-05 saw the QEMU command line contain the instance folder.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- **Phase 2 on this machine, after the rebase onto 808** (HDD data under `/home/ryan-ai/hdd_drive/ab27/`, one heavy run at a time):
  - the live suites CEL (01…13), PLC, RDC, CMP, CFA;
  - 808's folder checks on Linux (AC-007);
  - AC-001…AC-006 live.
- **The Mac's reruns** before any merge: CEL-03, CMP and install, with the founder's word.
