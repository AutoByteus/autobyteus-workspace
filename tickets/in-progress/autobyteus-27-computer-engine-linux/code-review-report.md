# Code Review Report — autobyteus-27 Computer Engine on Linux hosts

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004 scope, approved for linux-x64 at SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (through the design spec's citations)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001…SR-008)
- Design Spec Reviewed As Context: `design-spec.md` (SR-008)
- Supplemental Task Artifacts Reviewed As Context: `evidence/P-2b/summary.md`, `evidence/P-2c/summary.md` (via the design), `evidence/IMP/*`
- Relevant Solution Revision IDs: SR-007, SR-008
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: implementation handoff IR-001 (Medium / High → code review)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin fields: N/A

Code reviewed:
- Extensions `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions`, branch `feat/autobyteus-27-computer-engine-linux`, `git diff ac4ed3d 4230519` (step 2 `c661d70`, step 3 `4230519`); working tree clean.
- Core `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux`, `git diff 18bfdea89d 44e7c5be51` (step 4).

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change landed where the design said: one package module, its description, README and tests; in core only test files and two docs, with no `src/` change. The risk drivers still apply: a new platform for the isolation boundary, a check that decides when the VM may boot, and files shared with 808.

## Review Scope

- Changed implementation and behavior reviewed:
  - the `BUILDS` table and `buildFor`;
  - the linux-x64 build;
  - the host probe, `HOST_STEPS` and `checkLinuxX64Host`;
  - the host check's call sites in `install`, `status` and `actions.start`;
  - `vmYaml` from the build, with `9p.cache` on each mount;
  - downloads deduped by file;
  - the CLI unpacked as the `docker/docker` member only;
  - `TEXT.pathTooLong` made OS-neutral;
  - `extension.json` `platforms` and its description;
  - README;
  - the package tests;
  - the core live suites' Linux values and gates, the `test-engine-host.mjs` header, `computers.md` and `extensions.md`.
- Files / areas reviewed:
  - `computer-engine/server/index.mjs` (whole file, 689 raw lines);
  - `computer-engine/extension.json`;
  - `README.md`;
  - `tests/computer-engine.test.mjs` (diff);
  - core `computer-engine-live.e2e.test.ts` (diff);
  - the six other suites' gate lines;
  - `test-engine-host.mjs` header;
  - `docs/modules/computers.md` and `extensions.md` (diff).
- Explicit exclusions:
  - 808's folder mechanism: `mountPointOf`, `hostFoldersOf`'s shape, CEL-03's expectations and `--share-ro`. These come with the rebase.
  - Phase 2 live runs.

## Use Cases And Behavior Basis

- Approved requirements basis understood:
  - REQ-001…REQ-007 for linux-x64;
  - REQ-005 / AC-007 / UC-004 depend on 808;
  - AC-008 (arm64) waits for DEC-006.
- Design spec's use cases and production paths verified against the implementation: Yes. Each path below was traced in the code.
- Design review report and round confirmed:
  - ARCH-REV-002 passed SR-007.
  - ARCH-REV-003 passed SR-008, with one Low wording finding (AR27-003) owned by the Solution Designer.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none for this round. UC-004's VM side waits for 808, which is recorded upstream.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `install` `index.mjs:596-617`: `buildFor` → `checkHost` → `checkSocketPaths(ctx, build)` → `clearUnfinished` → downloads of each distinct `pin.file` (`:605`) → `setUp(ctx, build)` (`:560-593`; `vmYaml(ctx, build, [])`; CLI member `docker/docker` `:569`) → stamp with four names (`:587`). IMP-05 confirms it on real QEMU/KVM in 184.5 s. |
| UC-002 | Confirmed | `checkHost` is the first step after `buildFor` (`:598`), before `layout`, `checkSocketPaths` and `downloads/`. `checkLinuxX64Host` `:187-215` produces the design's texts. Walked by hand for examples 1–6, for `other`+denied and for old+ssh-missing; test 22 asserts examples 1–6 verbatim and `refusal()` asserts that no `downloads/`, no `shortDir`, no progress and no limactl call happen. |
| UC-003 | Confirmed | `actions.start` `:647-673`: `buildFor` → socket check → `isSetUp` → `vmState`. When the state is not `Running`: `checkHost` (`:660`) → `vmYaml` → `limactl start`. A running VM skips the check. Test 26 covers it, and IMP-05 shows `accel=kvm`. `status` `:619-628` checks only when the state is not `Running` (test 25). |
| UC-004 | Confirmed (VM side, pre-808) | `vmYaml` `:305-306` adds `9p: { cache: "mmap" }` to every mount from `build.vm.ninePCache`. The mount point stays `folder.path` until 808's `mountPointOf` lands at the rebase. IMP-05 shows `cache=0x5` on both mounts, read-only enforced, and a host change seen in 60 ms. |
| UC-005 | Confirmed | stop paths unchanged (`stopVm`, `deleteVm`). IMP-05 measured stop in 4.7 s, a lifecycle stop in 25 ms, and no QEMU left after delete. |
| UC-006 | Confirmed (Passing through) | `buildFor` `:373-376` throws `TEXT.noBuild` for a platform without a build (it replaces the `PLATFORM` comparison). Test: `win32-x64` is refused by the test part and the default part, with `ctx.dir` not created. |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-001 | User | owner of a Linux x86_64 node | install the engine | Settings → Extensions Install | Normal | core install → `install` | On / Ready | requirements UC-001; IMP-05 | Supported Normal | Use |
| S-2 | UC-002, REQ-002, AC-006 | User | same, host lacks KVM/QEMU/ssh | learn the one step | same | Normal | `install` → `checkLinuxX64Host` → throw | Failed with the step; nothing created | requirements UC-002 | Supported Normal | Use |
| S-3 | UC-003, REQ-003 | System | agent `create_computer` | a computer | core `start` | Normal | `actions.start` → check if not Running → boot | endpoint, or `COMPUTER_START_FAILED` with the step | requirements UC-003 | Supported Normal | Use |
| S-4 | UC-005 | Operational | last computer removed / node stop / Off / Remove | stop the engine | core stop / lifecycle | Normal | unchanged `stop` paths | VM stopped, nothing left | 770; IMP-05 | Supported Normal | Use |
| S-5 | UC-006 | System | `create_computer` on a platform without a build | refusal | 770 C-3; part `buildFor` | Normal | `buildFor` throws | `noBuild`, nothing created | requirements UC-006 | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | `index.mjs` is 651 effective non-empty lines, above 500. SR-008 estimated about 600–620. | SR-008 deviation; contract §2 | — | — | `git show <rev>:… \| grep -c '\S'`: 491 → 651 | Reject (as a finding) | The deviation's reason is the one-module contract (§2, `packageFiles`), and it holds whatever the count. The extra ~31 lines over the estimate are header comments and the frozen nested pin tables, not another responsibility. The compensation SR-008 asked for is present: the sections are in the recorded order, each with a `// ──` header (`:32, :76, :106, :125, :217, :255, :300, :333, :366`). |
| C-2 | `index.mjs` diff of 264 changed lines (> 220) | design step 2 | — | — | `git diff ac4ed3d` | Reject | The darwin pins moved into a table, the pure refactor of step 2 that the design required. |
| C-3 | `status` on a stopped Linux machine: `limactl list` (4 s) + version read (1 s) = core's 5 s if both hang | REQ-003 | needs both programs to hang | status timeout in core | handoff § Known Risks | Reject | No supported scenario makes both hang; normally milliseconds (IMP-05). |
| C-4 | `export` on `HOST_STEPS` has no importer (tests assert literal texts) | design § The host check's steps ("the package exports the table as `HOST_STEPS`") | — | — | grep: no import of `HOST_STEPS` | Reject | The design decided this export and the README names it. It is a constant that production reads, not dead code, and it causes no problem. The Solution Designer may drop the word from the design later. |
| C-5 | Darwin build now unpacks only `docker/docker` from the Mac CLI archive | Mac delta 2; preserved macOS behavior | Mac Install | tar fails if the member were absent | no Mac archive on this machine | Reject (covered) | The design records this as Mac delta 2. Design step 6 has the Mac rerun Install on the final package before merge. Listed under Residual Risks. |
| C-6 | CEL-01 gate moved from `darwin` to the supported set, so an Intel Mac would skip it | design AR27-002 table `:103-104` ("a supported set") | — | — | `computer-engine-live.e2e.test.ts` diff | Reject | The design's table chose this; no Intel Mac test host is in use. |
| C-7 | Two live-suite lines beyond the design's table: `:545` (CEL-02 description match), `:564` (download labels per platform) | REQ-006 text; linux pins | the description and the pins changed | without them CEL-02 fails on both OS / on Linux | diff | Reject (as a finding) | The change itself requires them, and both are correct: the new sentence; three labels on Linux, four on macOS. |
| C-8 | `familyOf` parsing | design § Family | os-release | step text | `index.mjs:172-179`; test 24 (Mint, Manjaro, CentOS, none, near-miss words) | Reject | Whole words of `ID` and `ID_LIKE`. `ID=` does not match `VERSION_ID`/`ID_LIKE` (anchored). Quotes are stripped. Fedora by `ID` only, as designed. |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above. The host-check texts were walked by hand against design § The host check's steps: needs order (KVM, QEMU, ssh), parts a→b→c→d, one `run:` joining c && d, the log-out clause only with d, and the capitalisation. `parts` is never empty when `needs` is not, so `todo[0]` is safe. The probe never rejects (`openKvm` handles both outcomes, `findProgram` catches, `run` always resolves, `osRelease` catches), so `status` cannot throw from the check. | — |
| Behavior-defining supplements | 1 | Pass | DEC-009 (`mmap` on every mount) is applied from `build.vm.ninePCache`; IMP-05 `cache=0x5`. DEC-005 SeaBIOS (`legacyBIOS`). | — |
| Data contract | 2 | Pass | C-1/C-2 unchanged. The stamp keeps the four names (`shaOf(build.pins)`); on Linux `engine`/`cli` share one SHA. `platforms` gains a value. | — |
| Persisted data | 2 | Pass | `Not Affected`; a Mac stamp is the same names and pins (darwin tests unchanged and green, IMP-01/02). | — |
| Reusable owned structures | 2 | Pass | One build shape. `DOCKER_LINUX_X86_64` is one frozen object used for `engine` and `cli`, not a copy. | — |
| Shared-structure tightness | 2 | Pass | build `{pins, vm, socketLimit, hostCheck}`; only `ninePCache` and `legacyBIOS` are optional, on the 9p/x86_64 build, as designed. | — |
| Data-flow spine preserved | 3 | Pass | DS-001 order `buildFor → hostCheck → checkSocketPaths → downloads → setUp → stamp` (`:597-612`). DS-002 check only when not Running (`:658-660`). DS-004 is attached at install, start and status. | — |
| Off-spine concerns | 3 | Pass | The host probe is injected (`host`) and `familyOf` serves `checkLinuxX64Host` only. | — |
| Design health preserved | 4 | Pass | No `if (linux)` outside `BUILDS`, the check, and the yaml's optional lines driven by `build.vm`. No `process.platform` read in the part (grep). | — |
| One owner per fact | 4 | Pass | Platform list: `BUILDS` keys are asserted equal to `platforms` (test 1). Step text: only `checkLinuxX64Host`/`HOST_STEPS`; the core docs describe it and do not restate the texts. KVM readiness: only the check. The folder place in the VM is still `folder.path` until 808; nothing new computes it. | — |
| Capability reuse | 4 | Pass | `run` is reused for `qemu --version` (with its process-group kill on timeout); `TOOL_PATH` is reused for the probe. | — |
| Repeated coordination | 4 | Pass | `checkHost`/`missingOnHost` is one place, called from three sites. | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | `missingOnHost`/`checkHost` are two forms (value for `status`, throw for install/start), not a forwarder. The probe is a real seam with two implementations (design § Interface Boundary Mapping). | — |
| Authoritative Boundary Rule | 4 | Pass | Core reaches only the part's default export. Tests use `createComputerEngine` and the exported tables. | — |
| Dependency graph | 5 | Pass | One module with no internal imports. Built-in imports at base and branch compared: same 9 modules; only the named import `constants` was added from the already imported `node:fs`. Core: the live suite's import set is identical at `18bfdea89d` and `44e7c5be51` (sorted import lines compared). Call direction as planned: `install/status/start → buildFor → BUILDS`, `→ build.hostCheck → host`. `hostCheck` calls no `limactl`. | — |
| Visible dependencies | 5 | Pass | `createComputerEngine({ builds, env, host })` with defaults. No lookup. `checkLinuxX64Host` is a hoisted declaration referenced by `BUILDS`; it is called only after module evaluation. | — |
| Interface clarity | 6 | Pass | `buildFor(platform)`, `hostCheck(host)` → `null | line`; probe methods with single subjects. | — |
| SoC / file responsibility | 7 | Pass — deviation recorded, reason holds | SR-008 (design § Task Design Health, deviations). Sections are in the recorded order with headers. | — |
| File placement | 7 | Pass | — | — |
| Layout | 7 | Pass | — | — |
| Naming | 8 | Pass | `BUILDS`, `buildFor`, `HOST_STEPS`, `checkLinuxX64Host`, `socketLimit`, `ninePCache`. `ownedByMacUser` → `ownedByNodeUser`. "this system allows" is OS-neutral. | — |
| Patch-on-patch | 9 | Pass | Step 2 is a clean refactor, and step 3 adds rows. | — |
| Test scenarios and assertions | 11 | Pass | Tests 20–27 cover the design's tests 1–6, and test 7 is today's suite on the darwin build. Exact texts. "Nothing created" is asserted through `refusal()`. The 1 s bound is asserted through the scripted probe's `timeoutMs`. The negative words test guards whole-word matching. | — |
| Fixtures/helpers | 11 | Pass | `scriptedHost`, `linuxEngine`, `refusal`. | — |
| No stale tests | 11 | Pass | The `PINS`/`UNIX_PATH_MAX` imports were replaced, and the old "linux-x64 refused" case became `win32-x64`. | — |
| API/E2E readiness | 11 | Pass | Package-level and real-part (IMP-05) evidence exists. The Phase 2 live suites wait for the 808 rebase by design; CEL-01 can run on Linux now. | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `computer-engine/server/index.mjs` | 491 | 651 | Pass — deviation recorded (SR-008), reason holds | 264 changed lines: the darwin pins moved into `BUILDS` (design step 2) | sections in the recorded order, one `// ──` header each | contract §2: one module | — | none |
| `computer-engine/extension.json` | data | data | N/A | small | — | — | — | — |

The count is above SR-008's estimate (about 600–620) by about 31 lines. The extra lines are comments and frozen tables. SR-008's reason (the contract makes the part one file) does not depend on the count, so I do not raise a finding. The Solution Designer may update the figure in SR-008.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `PINS`, `UNIX_PATH_MAX` and `PLATFORM` are removed with no aliases. |
| No legacy old-behavior retention | Pass | The old description sentence is replaced. |
| Dead code removed in touched files | Pass | No unused function or constant. `HOST_STEPS`'s export is a design decision (C-4). |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, and done:
  - `computers.md` § The Computer Engine;
  - `extensions.md` (`ctx.shortDir` limits, § Computer Engine);
  - README;
  - the live-suite headers.
- They match the code: the check at Install, before a boot, and in a stopped machine's status; `COMPUTER_START_FAILED`; 9p with `mmap`; "never runs `sudo`".

## Additional Material Premise Validation

None new or reclassified.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — (SR-008 deviation, reason holds) |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10.0 / 10.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None.

## Classification

None: the review passes.

## Recommended Recipient

- Pass → API/E2E (primary), then an informational notice to implementation.

## Residual Risks

- **The rebase onto 808.** `vmYaml`'s mount line takes `mountPointOf`, `hostFoldersOf` takes 808's shape, and CEL-03 takes 808's expectations. These are code changes after this review. If they go beyond the planned call sites, the code returns for source review (design escalation trigger).
- **The darwin CLI member.** The darwin build now unpacks only `docker/docker` from the Mac archive. This is not verifiable on this machine; the Mac's Install rerun (design step 6) covers it.
- **The real probe's negative paths.** `denied`, `absent`, missing programs and an old QEMU are covered by the scripted host only. AC-006 live needs an evidence decision (handoff § Downstream Coverage Hints).
- **R-L4.** The Fedora and Arch steps are untested on real systems.
- **Artifact wording, for the Solution Designer.** None of these is a code finding:
  - design § Ownership Boundaries still names `QEMU_STEP`;
  - the design numbers its tests 1–7, while the handoff numbers them 20–27;
  - `implementation-revision-record.md` says IMP-01…IMP-07, but the handoff lists IMP-01…IMP-06.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Recommended Recipient: API/E2E
- Notes:
  - The checks were not rerun: the code has not changed since IMP-01…IMP-06 ran (extensions tree clean at `4230519`; core at `44e7c5be51`).
  - Evidence read: IMP-02 shows 64 ok and 0 failing; IMP-05 shows 20 PASS and exit 0.
