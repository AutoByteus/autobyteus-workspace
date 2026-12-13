# API/E2E Coverage Investigation — autobyteus-27 Computer Engine on Linux hosts

## Current operating limits — 2026-12-13 (PTM via Solution Designer)

**Await approved source handoff.** The [SR-016 execution gate](handoff-execution-gate.md) (W `50ebc200a0`, DEC-014/015) lifts the clarification hold, not the review gates. Only API/E2E may run bounded keyless live validation, after IR-002, implementation checks and independent source approval for the Linux x64 port on corrected extensions base `331725ecd9e386cb82401c234de3f1ec026bae31`. No old-contract jobs. The pre-808 record below is historical, not a runbook.

- **DEC-014 replaces DEC-011.** All scratch, including clones, synthetic HOME, temporary files, caches, downloads, archives, build/test output and VM storage, must be inside `/home/ryan-ai/hdd_drive/ab27/`. No overlapping clones. For CEL/SKL the dedicated clone is `/home/ryan-ai/hdd_drive/ab27/w` only if free. Use a unique six-character runtime leaf **without a prefix** in `autobyteus-server-ts/tests/.tmp/`. Calculated lengths: 69 bytes for data, 107 for the longest socket; not measurements. Verify ownership and resolved containment, refuse pre-existing or foreign run paths, and verify actual data root ≤69 bytes and **both** full sockets <108 bytes before live use. Stop and report if unverified. No outside clone, symlink shortcut, guard bypass or external fixture.
- **DEC-015:** one heavy job and at most one isolated QEMU/KVM VM at a time. Successive disposable machines only after exact removal of the preceding run-created resources. Keep the same VM across paired folder starts and preserve the machine across the upgrade under test. Track cumulative active time (≤4 hours including retries) and aggregate physical scratch (≤25,000,000,000 bytes including existing scratch). Verify headroom before every step and during growth; reserve cleanup time and space. Pause via Solution Designer on any uncertainty.
- **Any new I/O error or timeout: stop immediately, no automatic retry.** Alert Solution Designer immediately for PTM/Mac with time, phase, exact error, last good operation, elapsed time, scratch use and outstanding test resources from available evidence. No extra diagnostics, privilege or destructive cleanup.
- Keyless only; verified missing engine/test files only. Private test nodes, unused loopback ports and approved synthetic shares only. Noninteractive root **inside the disposable guest only** for offline Docker setup, the guest v4 Docker swap and the Read remount check. No other elevation. No SSD, host changes, host Docker, real data, founder services (including 29695, 8001 and 8002), credentials, vault, real providers or founder commands. Remove only run-created resources by exact identity; verify termination, listeners and residual storage. Preserve existing caches and sanitized evidence. No merge, tag, publication, catalog change or release.
- Preserve DEC-013: both starts of the same VM for 808:AC-012, actual HDD versus OS device proof, retention and the separate Linux AC-012 guest-only v4 swap. Send the Solution Designer separate immediate milestones for first VM start, guest swap and 808:AC-012 result, each with observed outcome and evidence path. Flag gaps, mount refusal or divergent swap immediately as Design Impact. Include the following unchanged in every milestone, handoff and release report:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

## Historical pre-808 investigation — not execution directions

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-004 scope, approved for linux-x64 at SR-002)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001…SR-008)
- Design Spec: `design-spec.md` (SR-008)
- Supplemental Task Artifacts: `evidence/P-2/readonly-probes.md`, `evidence/P-2b/summary.md`, `evidence/P-2c/summary.md`, `folder-sharing-handoff-to-mac.md`, `probes/p2b/`, `probes/imp/IMP-05-real-part-smoke.mjs`
- Design Review Report: `design-review-report.md` (ARCH-REV-003)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10.0/10)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: created at the first completed result
- Current API/E2E Revision ID: `N/A` (round 1 in progress)
- Current Investigation Round: 1
- Trigger: code review pass CRR-001 (Medium / High)
- Prior Investigation Reviewed: N/A
- Latest Authoritative Investigation: this file, round 1

Code under validation (not merged, not pushed):

| Repository | Worktree | Branch | Commit |
| --- | --- | --- | --- |
| extensions | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-extensions` | `feat/autobyteus-27-computer-engine-linux` | `4230519` (base `ac4ed3d`) |
| core | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux` | `design/autobyteus-27-computer-engine-linux` | `4be598cbff` (code `44e7c5be51`; base `a8d348cd22`) |

## Current Requirement And Design Basis

- The Computer Engine package gets a `linux-x64` build (`BUILDS`, `buildFor`): QEMU/KVM, SeaBIOS, 9p with `cache: mmap`, its own pins, socket limit 108.
- On Linux a host check (`checkLinuxX64Host`, real probe `realHost`) runs:
  - at Install, before any folder or download (REQ-002);
  - at a start that must boot (REQ-003);
  - in `status` when the VM is not running.
- It names one step per design § The host check's steps.
- Core changes only live-suite gates/values and docs. No core `src/` change.
- UC-004 / REQ-005 / AC-007 (folders on Linux) are 808's mechanism. They are checked live here only after the rebase onto autobyteus-808, which has **not merged** (`origin/personal` is still `a8d348cd22`, 2026-12-12 07:41). Before 808, core shares no folder on Linux (`SHARED_FOLDER_ROOTS` has only `darwin`). CEL-03's folder expectations are 808's to rewrite.
- AC-008 (linux-arm64) waits for DEC-006: out of this validation.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001…UC-006.
- Real-use scenarios added from investigating the implemented behavior:
  - UC-002: each single missing fact as a real host shows it, through the card, the real node and the real part, with the real host probe:
    - no QEMU (the founder's machine before DEC-001);
    - `/dev/kvm` not openable (a server without the seat ACL);
    - no `/dev/kvm` (virtualization off);
    - no `ssh`;
    - all of them together.
  - UC-002: after a refused Install, `create_computer` relays the Failed reason, and nothing was created.
  - UC-003 / REQ-003: the seat ACL lost after Install, i.e. the user's local session ended (R-L1):
    - `status` of the stopped engine names the step;
    - a start refuses with the step and boots nothing;
    - with access back, the next start boots;
    - a VM already running is unaffected.
- Scenarios that fit no listed use case: None.
- Rejected scenarios (not tested): host Docker/Podman with no VM; TCG emulation fallback (the check forbids it); a node in a container running the engine; linux-arm64 (DEC-006).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 Install on Linux x86_64 | New | design DS-001; IMP-05 (real part) | live: CEL-09/02 on a built node with the real package (Phase 2); reuse IMP-05 for the part alone |
| UC-002 host lacks KVM / QEMU / ssh | New | design DS-004, examples 1–6; package tests 22–24 (scripted host) | live through the real node and real host probe, host states made by a user+mount namespace (API-05) |
| UC-003 create on Linux; start re-check | New | DS-002; package tests 25–26; IMP-05 | live: the real probe at status/start after Install (API-06); CEL-03…13, PLC, DSK, CFA, CMP (Phase 2) |
| UC-004 shared folders on Linux | New (808's rule) | REQ-005, AC-007 | Phase 2 after the rebase: CEL-03 and 808's folder checks on Linux |
| UC-005 stop / Off / Update / Remove | New | 770 paths unchanged; IMP-05 stop/delete | Phase 2: CEL-04…13 |
| UC-006 refusals (no engine, other platform, container) | Passing through | 770 C-3; `buildFor` | CEL-01 on Linux now (API-04); unit `win32-x64` (IMP-02) |
| Package description / platforms / licences | Changed | AC-009, REQ-006, REQ-007 | reuse IMP-02 test 1 and the description test; pack listing (API-07) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | the package part: `BUILDS`, host check, `vmYaml`, downloads, CLI member | package suite 64/64 (scripted `limactl`, scripted host) | the real probe's negative paths on a real OS | real part with namespaced host states |
| API / transport / contract | Yes (value only) | `platforms` gains `linux-x64`; the install error text reaches the card and `create_computer` | CEL-01 (stand-in packages) | the real package's refusal text through core | real built node + real package (API-05) |
| Frontend component / state | No | card shows message as is; no UI change | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | Yes (host) | `/dev/kvm` seat ACL; group `kvm` | scripted `denied` | real `open()` EACCES | namespace bind mount (API-05/06) |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell | No | — | — | — | — |
| Process / lifecycle | Yes | Lima/QEMU processes, stop/Off/Update/Remove on QEMU | IMP-05 (part) | core lifecycle on QEMU | CEL-04…13 (Phase 2) |
| Persisted-data transition | No (`Not Affected`) | stamp keeps four names | darwin cases unchanged (IMP-02) | — | — |
| Worker / queue / distributed coordination | Yes (existing) | computer with AutoByteus pairing, relay over the VM network | none on Linux | amd64 node image, QEMU user networking | CMP (Phase 2; needs the test vault) |
| External integration | Yes | Lima 2.3.1 Linux, distribution QEMU 10.2.1, KVM, Ubuntu amd64 image, Docker 29.10.2 x86_64, `autobyteus/chrome-vnc` amd64 | IMP-05; manifest check | — | live suites |

## Project Execution Discovery

- Assigned worktrees: as in the meta table. Test data on the HDD under `/home/ryan-ai/hdd_drive/ab27/` (DEC-007); nothing on the SSD.
- Project type: pnpm monorepo, Node 22 (`~/.nvm/versions/node/v22.23.2`), Vitest. The extensions repo uses `node --test`.
- Testing guideline: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/TESTING.md`:
  - § Environments: build first; Node 22; `env -i` with an allowlist; one heavy run at a time.
  - § Computers: test-owned host node, exact names.
  - § Gates; § Test vault; Rules 2, 4, 5, 9.
  - The live suites' file headers give their gates and commands.
- Superseded constraint: the historical prefixed CEL runtime leaf was too long. DEC-014 shortens the test leaf only; see Current operating limits.
- Changed build-input paths: None. Core changes are test files whose import set is unchanged (CRR-001) and docs; the extensions repo has no build. No fresh-start build case.
- Required secrets: the test vault is **absent** on this machine (`~/.autobyteus-test/vault` missing). CMP and DSK-06/07 need it.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Environments, credentials and data | global | build first; Node 22; `env -i PATH HOME TMPDIR …` for live suites; one heavy run at a time |
| `TESTING.md` § Computers | global | computers only from a test-owned node, removed by exact name |
| `computer-engine-live.e2e.test.ts` header | suite | gate `RUN_COMPUTER_ENGINE_LIVE_E2E=1`; package, downloads, evidence dir; data root ≤ 69 bytes on Linux |
| other live-suite headers | suites | `RUN_COMPUTER_LIVE_E2E=1` + test engine endpoint printed by `helpers/test-engine-host.mjs` |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | helper | runtime root must be inside `autobyteus-server-ts/tests/.tmp` |
| implementation handoff § Environment | historical only | Pre-808 setup is not authorized for reuse. DEC-014 applies to tools' scratch and caches too. |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| built server | core worktree | `pnpm -C autobyteus-server-ts build` | 34 s | `dist/app.js` | — |
| test node | started by the suites/probes | `startBuiltTestServer` | own runtime root under `tests/.tmp` | "Server listening" | SIGTERM; `removeOwnedTestRuntime` |
| test-signed catalog | in-process | `TestExtensionCatalog` | loopback HTTPS | `catalog: verified` | `stop()` |
| real VM (API-06) | `/home/ryan-ai/hdd_drive/ab27/api-06` | the real part's `install`, `actions.start` | QEMU/KVM, half the memory | `limactl list` Running | `actions.stop`, `limactl delete --force c`, `rm -rf` by exact path |
| host-state namespace | — | `probes/api-e2e/host-state-ns.sh <facts> -- <cmd>` | unprivileged user+mount namespace; bind mounts only inside it | `ns-facts` line | ends with the command |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| real package as a signed catalog entry | `buildTestPackage` + `TestExtensionCatalog` (as CEL does) | test key only | in-memory |
| pinned files | `/home/ryan-ai/hdd_drive/ab27/downloads` via `AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS` | SHA-checked by the part | kept for Phase 2 |
| scripted AGY evaluator | `tests/fixtures/agy-failure-cli.mjs` | no model, no key | per run |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| ext `tests/computer-engine.test.mjs` (64 tests) | builds, host check texts, status/start/check order, socket limits, darwin unchanged | REQ-002, REQ-003, REQ-006, AC-006 unit, AC-009 | Still Valid | IMP-02 at `4230519` | reuse |
| `computer-engine-live.e2e.test.ts` CEL-01 | refusals with code and text; host Docker never called | UC-006, 770 C-3 | Still Valid (platform from the supported set; `win32-x64`) | diff reviewed in CRR-001 | run on Linux (API-04) |
| `computer-engine-live.e2e.test.ts` CEL-02, 04…13 | install, lifecycle on the real VM | AC-001, AC-004, AC-005 | Still Valid (Linux values per design table) | CRR-001 | run in Phase 2 |
| `computer-engine-live.e2e.test.ts` CEL-03 | folders and mounts | AC-002, AC-003, AC-007 | Needs Update (by 808: layout) | design AR27-002 table | run after the rebase |
| `plain-computer-live`, `computer-desktop-live`, `application-computers-live`, `remove-docker-desktop-computers-live`, `sandboxes-migration-live` | computers in the test engine | AC-002 | Still Valid (gate widened) | IMP-06 collect | Phase 2 |
| `computer-live` (CMP) | computers with AutoByteus, relay | AC-002 | Still Valid | IMP-06 | Phase 2; needs the vault |
| `helpers/test-engine-host.mjs` | starts a test engine | — | Needs Update (by 808: `--share-ro` / `mountPoint`) | design | after the rebase |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…003, UC-006; REQ-002, REQ-003, REQ-006; AC-006 (unit), AC-009 | package part, scripted host | Reused | IMP-02 (`node --test "tests/*.test.mjs"`, 64/64) | ext tree unchanged since `4230519` (`git status` clean) |
| API-02 | UC-001, UC-003, UC-005; REQ-001, REQ-004 (VM side); DEC-009 | real part on real QEMU/KVM | Reused | IMP-05 (20/20) | same commit; evidence lines readable |
| API-03 | — | typecheck, suite collection | Reused | IMP-03, IMP-04, IMP-06 | core code unchanged since `44e7c5be51` (later commits are ticket docs only) |
| API-04 | UC-006; AC-006 (core refusals); 770 C-3 | built node, stand-in packages, scripted AGY | Existing Test | CEL-01 with `RUN_COMPUTER_ENGINE_LIVE_E2E=1` under `env -i`, no package | first run of CEL-01 on Linux x86_64 |
| API-05 | UC-002; REQ-002; AC-006 live | card → core install → real part → real host probe; `create_computer` | Journey | built node, real package from a test-signed catalog. The vitest probe runs inside `host-state-ns.sh <facts>`, one run per host state: no-qemu, kvm-denied, kvm-absent, no-ssh, all | the host states need a namespace; a durable suite cannot assume unprivileged namespaces |
| API-06 | UC-003; REQ-003; AC-006 (access lost after Install) | real part, real VM, real probe | Temporary Probe | install and boot outside the namespace. Then, with KVM `denied` in a namespace: `status` of the running VM, then of the stopped VM; a start of the stopped VM. Then a start with access back | part level now; the node-level form waits for the short clone (Phase 2) |
| API-07 | AC-009, REQ-007 | package as packed | Existing Test | `node scripts/pack.mjs` listing; licence lines in `ui/index.html`; `platforms` | the shipped files |
| API-08 | UC-001…005; AC-001…AC-005, QR-001…003 | built node + real package + real VM | Existing Test | CEL-09…13 (Phase 2) | — |
| API-09 | AC-002 (plain), AC-004 | test engine (real part on Linux) | Existing Test | PLC, DSK-01…05, CFA, RDC, SMG (Phase 2) | — |
| API-10 | AC-002 (with AutoByteus) | test engine, node image, vault | Existing Test | CMP, DSK-06/07 (Phase 2) | needs the test vault |
| API-11 | UC-004; REQ-005; AC-003, AC-007 | 808's folders on Linux | Existing Test (808's) | CEL-03 and 808's folder checks (Phase 2) | — |
| API-12 | — | the rebase onto 808 | Rerun plan | `reusing-test-results.md` § After a merge or rebase | — |
| API-13 | UC-003; AC-002 (computers with AutoByteus: pairing, relay, amd64 node image); DEC-010 (b) | computer node in the QEMU VM ↔ host node over the VM network; the host's provider relay; a scripted provider | Durable (gated, keyless) | a test-owned IN-PROCESS host as in DSK-06 (test engine, `COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE` = this worktree's server package on `autobyteus/autobyteus-server:beta`, amd64), with the relay's upstream origin mapped to a loopback scripted Anthropic Messages endpoint through `createProviderRelayTable(originMap)` (the seam `deepseek-harness-scripted-provider.e2e.test.ts` uses with `vi.mock`), and a synthetic key in the server's own vault (no test vault, no real key). Steps: `create_computer` with AutoByteus → the host marks the peer `computer`; one native turn on the computer's node through the relay → the scripted endpoint records the call, the host's relay log has the line with status 200 and `peerNodeId` = the computer's node; destroy → no container, no peer | DEC-010 requires it now. The keyless case is useful on every OS and needs no vault, so it is durable: a new gated file, which goes to test-code review |

- Test progress log needed: Yes (`api-e2e-test-progress.md`).

## Durable Coverage To Add

None in round 1. API-05 and API-06 are temporary probes, because they need unprivileged user namespaces and a namespace wrapper around the node. Their sources are kept in `probes/api-e2e/`.

## Durable Coverage To Update

None by API/E2E. The rebase updates CEL-03 and `test-engine-host.mjs` (808 / implementation).

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order:
  1. Build.
  2. API-04.
  3. API-05, one host state at a time, each a fresh node.
  4. API-06 (one VM).
- Environment choices:
  - `env -i PATH HOME TMPDIR USER LOGNAME` plus gates.
  - The real package from the extensions worktree.
  - Downloads from the HDD folder. API-05 never downloads; API-06 installs from it.
- Namespace fidelity:
  - Only the probed files differ, and only inside the namespace:
    - `/dev/kvm` bind-mounted to a root-only file (`denied`);
    - `/dev` replaced by a copy without `kvm` (`absent`);
    - `qemu-system-x86_64`, `qemu-img`, `ssh` bind-mounted to a non-executable file (missing).
  - The command runs as uid 1000 (a nested namespace maps it back), so it is the node's user.
  - The kernel answers `open()` and `access()` for real.
- Evidence:
  - the card's install message from GraphQL;
  - the `create_computer` refusal;
  - listings of `extensions/computer-engine` and `vm/`;
  - for API-06, the part's answers, `limactl list`, and the QEMU process list.
- Cleanup:
  - test runtimes removed by exact path;
  - API-06's VM deleted and its folder removed;
  - no namespace outlives its command.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Phase 2 live suites (API-08…API-11) | wait for the rebase onto 808 (not merged). Before 808 core refuses every shared folder on Linux, and 808 changes every computer's bind path and `vmYaml`'s mount line, so a run now would be redone | Linux defects found later | No | Next Round, after the rebase reaches API/E2E |
| CEL/SKL on the HDD | actual ownership and byte lengths not yet verified | path or socket too long | No | DEC-014 only; verify or stop per Current operating limits. |
| CMP, DSK-06, DSK-07 as written | keyless scope only | real provider calls | No | No credentialed runs, even if a vault appears. |
| AC-008 linux-arm64 | DEC-006 open | — | — | per DEC-006 |
| Fedora / Arch steps on real systems (R-L4) | no such hosts | step text for those families | No | design-accepted risk |
| darwin CLI member `docker/docker` | Mac only | Mac Install | No | Mac rerun (design step 6) |

## Ambiguities Or Reroute Triggers

None now. After the rebase: if `vmYaml`/`hostFoldersOf` change beyond the planned call sites, the change returns for source review (CRR-001 residual risk).

## Investigation Decision

- Proceed To API/E2E Execution: `No` (see Current operating limits)
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No` (round 1)
- Reroute Required Before Validation Execution: `No`
- Notes:
  - API-05 and API-06 prove AC-006 live without a root change, so AC-006 needs no evidence decision.
  - Decided by the Solution Designer (SR-011, commit `f506298446`):
    - DEC-010: the keyless relay case (API-13) is required; no real providers authorized.
    - DEC-011: withdrawn; DEC-014 applies instead.
  - SR-009/SR-010: 808's mechanism changed (an explicit folder list, not `/host/<dir>`). That reaches this plan only through the rebase's rerun plan (API-12).
  - API-05's probe passes this host's Prisma engine pair to the node. An emulated os-release must reach only the part (execution report, API-05 notes).
