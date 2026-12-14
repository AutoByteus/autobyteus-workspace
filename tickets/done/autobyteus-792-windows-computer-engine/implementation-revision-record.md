# Implementation revision record — autobyteus-792

## Revision index

| ID | Trigger / round | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, implementation-handoff-request.md, Part A round 1 | N/A | Initial Baseline, Small / Low | SR-001 | Ready for direct API/E2E |
| IR-002 | Solution Designer, SR-002 after DR-001 | Linux SR-014 A1 | Design Impact resolved, Small / Low | SR-002, prior API-REV-001 / DR-001 | Ready for direct API/E2E |
| IR-003 | Solution Designer, Part A2 SR-003 | Ubuntu 26.04 NIC wait, no formal ID | Initial Part A2, Small / Low | SR-003, prior API-REV-002 / DR-002 | Ready for direct API/E2E |
| IR-004 | Architecture Reviewer, Part B round 1; Solution Designer SR-014 | IR4-F1…F4 | Design Impact, Large / High | SR-013/014, ARCH-REV-004 | Blocked for design correction |
| IR-005 | Architecture Reviewer, Part B round 2; Solution Designer clarifications | IR4-F1…F4; AR-018 | Design Impact resolved, Large / High | ARCH-REV-006, SR-016…019 | Ready for independent code review |
| IR-006 | Code Reviewer, CRR-001 round 1 | CR-1…CR-5 | Local Fix, Large / High | ARCH-REV-006, SR-011…019, CRR-001 | Ready for independent re-review |
| IR-007 | Code Reviewer, CRR-003 round 3 after API-REV-004 | CR-6 / F-792-B1; CR-7 / F-792-B11 | Local Fix, Large / High | ARCH-REV-006, SR-011…020, CRR-002/003 | Ready for targeted re-review |
| IR-008 | CRR-005 after API-REV-005; Solution Designer and Architecture Reviewer | CR-8 / F-792-B6, CR-9 / F-792-B14, CR-10 / F-792-DS10 | Local Fix and resolved Design Impact, Large / High | ARCH-REV-007, SR-021/022, CRR-004/005 | Ready for targeted re-review |
| IR-009 | Code Reviewer, CRR-007 after API-REV-006 | CR-11 / F-792-B14-CI | Local Fix, Large / High | ARCH-REV-007, SR-021/022, CRR-006/007 | Ready for targeted re-review |
| IR-010 | CRR-009 after API-REV-007; Solution Designer and Architecture Reviewer | CR-12 / F-792-B6-residual, CR-13 / F-792-B3-display, CR-14 / B-NET-007 | Local Fix and resolved Design Impact, Large / High | ARCH-REV-008, SR-023…025, CRR-008/009 | Ready for targeted re-review |
| IR-011 | CRR-011 after API-REV-008; Solution Designer and Architecture Reviewer | CR-15 / F-792-B15-bind, CR-16 / F-792-B6-error, AR-023 | Local Fix and resolved Design Impact, Large / High | ARCH-REV-009, SR-026/027, CRR-010/011 | Ready for targeted re-review |
| IR-012 | CRR-013 after API-REV-009; Solution Designer and Architecture Reviewer | CR-17 / F-792-B5-restart, CR-18 / F-792-B15-ws | Resolved Design Impact, Large / High | ARCH-REV-011, SR-029/030, CRR-012/013, API-REV-009 | Ready for targeted re-review |
| IR-013 | Code Reviewer, CRR-014 on IR-012 | CR-19, CR-20 | Local Fix, Large / High | ARCH-REV-011, SR-029/030, CRR-014 | Ready for targeted re-review |
| IR-014 | Solution Designer, SR-031 (O-1 after CRR-016); Delivery Engineer, base refresh | O-1; merge conflicts and test catalog | Local Fix, Large / High | ARCH-REV-011, SR-031, CRR-015/016, API-REV-010 | Ready for targeted re-review |

## IR-001 — Protect the machine on a failed setup-record read

- Trigger: Solution Designer's Part A handoff at d70355bb15, incorporating former 819. Prior result and triggering findings: N/A. ARCH-REV, CRR, API-REV and DR: N/A.
- UC-A1…A3 / REQ-A1…A2: extensions 9784eb741cf048fd11589029e6c7c284486cfa9d on 43c5911aff. In computer-engine/server/index.mjs, separate missing/770 from unreadable, preserve the reason across install, status and start, and use changed programs for downloads and replacement. Updated tests/computer-engine.test.mjs.
- IMP-01 reproduced both defects; IMP-02 passed 66/66; IMP-03 syntax, scope and size passed; IMP-04 ticket licensing and hygiene passed. Evidence and limits in implementation-handoff.md. No live VM, app or Windows testing.
- Current result: implementation checked, ready for direct API/E2E. No merge or publication; delivery must land Part A independently of Part B.

## IR-002 — Only the genuine 770 shape may trigger rebuild

- Trigger: Solution Designer SR-002 (`solution-revision-record.md` and `design-spec.md` at 205ad52072, Linux SR-014 A1 in `evidence/linux-sr014/finding.md`). Prior result IR-001 / SR-001, API-REV-001 Pass, DR-001 completed on d46741823d. ARCH-REV and CRR N/A.
- Design Impact resolved, UC-A1/A3, REQ-A1, AC-A2. In extensions b6c7c1d, `computer-engine/server/index.mjs` no longer treats any pins object without image as 770. Require exact outer and nested keys and four lowercase SHA-256 strings. Expanded `tests/computer-engine.test.mjs` further at 5b097d9 to assert all six Linux regressions and refusal controls with unchanged bytes, no VM calls or downloads.
- IMP-05 failed as expected before the fix. IMP-06 passed 29 engine tests; IMP-07 passed size and syntax; IMP-08 passed 21 named refusal subtests plus parent after the test-only delta; IMP-09 ticket checks passed. See implementation-handoff.md for reuse, limits and evidence.
- Ready for direct API/E2E, Small / Low confirmed. No live VM, Windows, merge or publication. Linux and 801 need a new extensions main hash from delivery.

## IR-003 — Boot network parameter (Part A2)

- Trigger: Solution Designer's SR-003 at cee2b8e387 (`design-spec.md` Part A2), following two failed Linux first boots. No formal finding ID. Prior IR-002 / API-REV-002 / DR-002 delivered at 331725ecd9. ARCH-REV and CRR N/A.
- REQ-A3 / AC-A5: extensions 8b1482dc2be817ffb62d5efb911100964f44d036, `computer-engine/server/index.mjs` vmYaml sets Lima's internal_netplanOptional string. Preserved containerd booleans in a flow mapping. `tests/computer-engine.test.mjs` checks both YAML paths with optional TEST_LIMACTL validation.
- IMP-10 red on original, IMP-11 both valid with pinned Lima 2.3.1, IMP-12 51 engine checks passed, IMP-13 size and syntax, IMP-14 ticket hygiene. See implementation-handoff.md. No Linux-specific change.
- Small / Low confirmed, ready for direct API/E2E. Real Mac first and update boot times and serial logs remain mandatory under DEC-040. No VM started at this stage, no merge or release.

## IR-004 — Windows startup and folder authority (Part B)

- Trigger: Architecture Reviewer ARCH-REV-004 Pass / SR-013 ec40df59a9, AR-018 fix in passing; Solution Designer SR-014 fd2d8482e5 UI corrections. No prior Part B implementation; CRR, API-REV and DR N/A for B. Part A2 IR-003 delivered (API-REV-003 / DR-003, c279b6aa56).
- **Design Impact**, Large / High. IR4-F1 launch credential inheritance, F2 irreversible folder removal/downgrade before the Windows record and restart behavior, F3 no default With AutoByteus release image, F4 same-PC access-code Docker nodes misclassified under NAT. UC-B1/B3/B4/B5/B6/B11/B12. Decisions and source references in implementation-handoff.md.
- Delta: only ticket evidence and implementation records. IMP-15 reproduced the four design mismatches against source with isolated synthetic inputs. IMP-16 ticket checks. No application edits or real-PC or rendered validation. Return to Solution Designer before dependent implementation.

## IR-005 — App-owned Windows Linux, desktop and file boundary (Part B)

- Trigger: ARCH-REV-006 Pass (design-review-report / architecture-review-revision-record, SR-016); Solution Designer SR-017…019 and B.9 clarification b84985bd9a. Prior IR-004 Design Impact → Ready for Code Review. Large / High confirmed. CRR, API-REV, DR: N/A for B.
- UC-B1…12 / REQ-B1…14. Implemented the Windows node and archive rather than bundling a native server. IR4-F1: held stdin → starter-only intake → per-server credential; F2: grant narrows first, widens last; detach/reconcile at startup; F3: release from the running package; F4: host addresses for Docker recognition. AR-018 limits probe bypass to embedded. SR-019: compare VM uptime with config mtime; embedded firewall port and Docker-specific text. Test identity belongs to launch-profile, setup/server orchestration to application. Both message inputs delegate Windows file drops to Context Files.
- Locations: autobyteus-web Electron, build, renderer and shared types; autobyteus-server-ts docker/starter, docker/wsl, desktop-streams, node-desktop and remote-access; release-desktop workflow, release script and devkit. Source through 58b215dd36 including base 0c5c22e231; evidence through e490067c62. See implementation-handoff.md for the commit sequence, behavior matrix and IMP-17 onward, including corrected interim diagnostics and the IMP-56 cycle finding closed by IMP-60.
- Focused scripted, unit, type, packaging-input, Unix/TCP integration, rendered and repository checks only. Actual archive, installed Windows behavior, PC isolation, live networking, credentials, full-platform suites, build_only and beta are not signed off. UC-B6 requires 800. No change to Parts A/A2.

## IR-006 — Review fixes for the WSL mount and Windows composition

- Trigger: Code Reviewer, Implementation Review round 1, `code-review-report.md` and `code-review-revision-record.md` at 9cb6fbe4bf. CRR-001 Fail (9.1/10) on IR-005 → Local Fix implemented; ready for independent re-review, not accepted yet. SR-011…019 and ARCH-REV-006 Pass unchanged. API-REV and DR N/A for Part B. Large / High retained for the privileged boundary, lifecycle and artifact.
- CR-1 / CR-5 (REQ-B3, AC-B3, DS-B2/3): b1824c9554, 497adf32e7, 3909dd18bd. Pin the verified home share directory for the lifetime of mount, detect displacement and clean up empty mount points on failure. Separate held `--start` from short operations in `docker/wsl/autobyteus-wsl-start` and `electron/windows/wslHost.ts`. Scratch regression IMP-64 failed on prior code; IMP-75 passes, including reporting the swapped share.
- CR-2 (REQ-B11): 64570e351e removes unsupported Windows discovery and copy in the devkit installation resolver and tests. CR-3 (B.10, C-W5): 84d9006efe builds the four Windows owners in application composition, injects IPC dependencies and tests start retry, authorization, folder mapping and the restart guard. CR-4 (REQ-B12): ffad281784 / 2be8978256 relocate WindowsFolderRefusal to folderPicker, adjust all five imports and exercise the list destination and choosing again.
- IMP-67/69/70/71/77: devkit, Electron and Nuxt results and Electron baseline. IMP-73/74/76/78: cycle, import, licensing, artifact and renderer guards. See `implementation-handoff.md` for evidence, intermediate failures, render status and scope. No real mount, Windows install, release or beta. Verify pinned DrvFS mount, restart and isolation on authorized test-owned Windows before acceptance. UC-B6 still depends on 800 linux-x64.

## IR-007 — Windows archive and reviewed desktop workflow

- Code Reviewer, CRR-003 API/E2E failure-origin review round 3 (`code-review-report.md`, `code-review-revision-record.md`, 7e5824ad1e). Prior IR-006 / CRR-002 Pass 10/10 → API-REV-004 Fail 61.0% (F-792-B1 / F-792-B11) → CRR-003 Local Fix, category 1 reopened, no new scorecard → ready for targeted re-review. SR-011…020 plus B.5 correction 9e3edd79c7, ARCH-REV-006 Pass, DR N/A for B. Large / High unchanged.
- CR-6, UC-B1/B8 REQ-B2 AC-B1/B12, 246ab8bf94: `electron/windows/wslArchive.ts` reopens non-append with exclusive creation only when missing, writes by verified byte position and retains rollback, truncation and integrity checks. `windowsStorage.spec.ts` asserts rollback and a stale, multi-chunk replacement. IMP-80 red with open-only change → IMP-81 3/3. IMP-83 type baseline matched. IMP-79,84–86: real Windows x64 reproduction passed 3/3 with the compiled fix; temporary test directory and limited task removed.
- CR-7, AC-B11 and build gate, 65dccd40ae: append the CRR-003-reviewed 2be8978256 workflow digest and rationale to `scripts/desktop-package/check-release-trust.mjs`, nothing else. IMP-82 clean-clone witness 33/33; IMP-87 checks committed files, diff, licensing and hygiene.
- See `implementation-handoff.md` for current status, checks, reused evidence and remaining limits. Full Windows setup and build-only CI are not proven by these local fixes. API/E2E to recheck both failures after review.

## IR-008 — Stop small PIDs, restrict WSL's desktop and show shares without the engine

- Code Reviewer failure-origin round 5, `001ca1358c` (see `code-review-report.md` and `code-review-revision-record.md`). IR-007 / CRR-004 Pass 10/10 → API-REV-005 Fail 67.4% → CRR-005 Fail (category 1 reopened, no new scorecard). Solution Designer authorized the local CR-8 fix; CR-9/10 resumed after SR-021 `118ffd042b`, ARCH-REV-007 Pass `6dc9b2ada0`; SR-022 fallback copy `0791e0270b`. Large / High remains. DR N/A for B.
- CR-8 / F-792-B6 (UC-B3/B5, AC-B6), `0360d85b63`: both stop guards accept single-digit PIDs. IMP-88 red → IMP-89 green. `298d58fe27` integrated origin/personal `6bcf695aef` (1.5.16; no conflict).
- CR-9 / F-792-B14 (UC-B6/B11, AC-B14), `cf81e6fcb2`: six-program desktop, exact archive checks and a local sign-in page followed by loopback and per-owner listener checks. IMP-90/99, IMP-100 → 101. Actual joined-image run required on the fresh runner.
- CR-10 / F-792-DS10 (UC-B1/B3/B5/B10, AC-B5/B8/B13), `8c27d35656` and `7f7b6d3d8d`: Windows presentation-only engine fallback with localized copy, core shares and own row regardless of availability, narrow menu alignment. IMP-91 → 92, 94 → 96, 97–98. Web/server baselines, signing witness, cycles and repository checks IMP-93/95/99/102–104.
- Ready for targeted source review of all three. See `implementation-handoff.md` for evidence, base-merge coverage, isolation limits and remaining live checks. No new Windows or CI acceptance result.

## IR-009 — Give the desktop archive check the WSL browser environment

- Code Reviewer, [CRR-007](code-review-revision-record.md) failure-origin round 7, [report](code-review-report.md) at `2c69130437`. IR-008 / CRR-006 Pass (10/10) → API-REV-006 Fail (65.0%) → CRR-007 Fail (CR-11, category 11 reopened, no new scorecard). SR-021/022, ARCH-REV-007 Pass; DR N/A for B. Large / High unchanged. Local Fix ready for targeted re-review.
- CR-11 / F-792-B14-CI (UC-B11, REQ-B13, AC-B14, C-W1 / DS-B2 / DS-B11): `7d064d3609` changes only the disposable desktop invocation in `autobyteus-server-ts/docker/wsl/check-archive.sh` and its explanation. Use the existing Docker-node profile to stand in for WSL's kernel, not a browser sandbox bypass. No product, host, static check or assertion changes.
- IMP-105 red → IMP-106 green on recorded arguments, IMP-108 isolated delta. See [handoff](implementation-handoff.md) for gates and remaining limits. Only the corrected branch's fresh build_only job with real sandboxed Chromium and listeners can prove the fix. Then API/E2E needs the matched pair for the PC rechecks.

## IR-010 — Stop detached desktop processes, recover the implicit share and bound the loopback probe

- [CRR-009](code-review-revision-record.md), failure-origin round 9 at `3129fa5b26`, after IR-009 / CRR-008 Pass (10/10) and [API-REV-007](api-e2e-revision-record.md) Fail (81.9%). Local Fix for CR-12/14, CR-13 Design Impact resolved by Solution Designer SR-025 at `fcf137d2da` and Architecture Reviewer ARCH-REV-008 Pass. Includes SR-023/024 evidence decisions, AR-022 and B.5 clarifications through `9b6d6d5ae3`. DR N/A for B. Large / High unchanged. Base `959831e764` integrated at `d510c48fcd` (826 records only).
- CR-12 / F-792-B6-residual (UC-B3/B5, AC-B6): `3f36881ffa` ends remaining UID 1000 tasks after the starter and desktop, and before starting another desktop. WSL script and WindowsServerManager log names. IMP-112/131 → IMP-113/115 and IMP-117; `01cbc4d0c2` corrected the isolated shell fixture.
- CR-13 / F-792-B3-display (UC-B4/B5/B10, AC-B3/B8): `3f36881ffa` repairs the pinned mount name without deleting contents and sets the host-root flag. `b760e354e7` gates creation and sharing in core on the actual mount. `487b474358`, `ec3edef201`, `f5e0ffba17` use the missing state in the Windows row and computer choices, localize recovery and remove the empty fieldset found in preview. IMP-114 → 116, IMP-119/120 → 121, IMP-123…126. Existing selector behavior logged separately (FU-792-13).
- CR-14 / B-NET-007 (UC-B3/B12, AC-B5/B15): `3f36881ffa` bounds a single silent loopback connect in the starter at one second and releases the socket. IMP-112 → 113.
- Ready for targeted source review. No new type regressions (IMP-118/122/127); guards, graphs and scope IMP-128…130. [Handoff](implementation-handoff.md) lists controls and evidence at `cd61200393`, remaining fresh matched build and real PC shutdown, share and mirrored timing checks. This is not API/E2E acceptance.

## IR-011 — Release desktop connections, probe by bind and stop an exited hold's desktop

- [CRR-011](code-review-revision-record.md), failure-origin round 11 at `f220a2e3f5`, after IR-010 / CRR-010 Pass (10/10) and [API-REV-008](api-e2e-revision-record.md) Fail (80.4%). Solution Designer resolved CR-15 Design Impact and CR-16's rule with P-36 / SR-026 `9b5e510031`; ARCH-REV-009 Pass. AR-023 implemented per SR-027 through `8aad66ac71`. CR-16 Local Fix. Large / High unchanged, DR N/A for B.
- CR-15 / F-792-B15-bind (UC-B3/B12, AC-B5/B15): `27ec7fa98d` replaces connect and timeout in docker/starter with exact bind, close and bounded EADDRINUSE retry (30 s; WSL 150 s). `74d61e8c97` drains both Electron sessions and a single manager-owned HTTP agent around DS-B5, including C1 and health. `5f2444b299` includes the embedded private network discovery poll. No Connection: close header or changes to remote traffic. `aaf261785f` corrected the refusal test's observation point. IMP-132 → 133, IMP-134 → 135/136 and IMP-138 → 139.
- CR-16 / F-792-B6-error (UC-B3/B5, AC-B6): `74d61e8c97` makes WindowsServerManager track a launched hold's pending stop independently of a live child. Covers quit before/after health, concurrent and repeated stops, no launch and failed stop. IMP-134 → 135/139.
- Targeted code review ready. Gates: IMP-137 → 140 (web), IMP-141…143 (scope, graph, server). No base merge. [Handoff](implementation-handoff.md) lists evidence at `94fe6ddc35`, the pending matched CI rebuild, real mirrored restart/reopen and error-quit proof. No independent Windows acceptance claimed.

## IR-012 — Check Windows listeners for a WSL node's port, and say why a start waits

- [CRR-013](code-review-revision-record.md), failure origin after [API-REV-009](api-e2e-revision-record.md) Fail: CR-17 and CR-18, both Design Impact. SR-029/SR-030, ARCH-REV-011 Pass (10/10). Prior result: IR-011 passed CRR-012. Large / High unchanged; DR N/A for B.
- CR-17 (UC-B1/B3/B12, AC-B5): `67f8b88dfc` overrides the port preflight in `WindowsServerManager` with a `netstat`/`tasklist` read (`electron/windows/windowsPortHolder.ts`) and shows the owners on the Windows card; `b2d4aa385d` moves the shared block to `components/common` (a new folder cycle otherwise); `2035660702` takes the owner shape from the diagnostic's type. IMP-145 → 147, IMP-153 → 154, IMP-159 → 160 → 162.
- CR-18 (AC-B15): `67f8b88dfc` sets the WSL port wait to 300 s and adds the note line in `WindowsSetup.vue` (en, zh-CN). IMP-149/150 → 151; rendered in IMP-152/155.
- Gates: Electron 210 (IMP-156), type gates (IMP-161/162), cycles (IMP-162). No base merge. Limits: the first-start screen shows no port owners; no real Windows output parsed. [Handoff](implementation-handoff.md), evidence at `4dc0c44c3c`.

## IR-013 — Keep the node's own error after an early exit; name the port holder on a first install

- Trigger: [CRR-014](code-review-revision-record.md), [review report](code-review-report.md), Fail 9.8: CR-19 (Medium), CR-20 (Low). Prior result: IR-012. SR-029/SR-030, ARCH-REV-011 unchanged; API-REV and DR N/A. Local Fix, Large / High unchanged.
- CR-19 (UC-B3/B12, AC-B5/B9): after an exit before health, the base still ran the Windows-side bind and replaced the node's error with a port conflict. `8f9cc05d04` makes `findPortConflict()` the one rule for preflight and diagnosis, overridden on Windows by the listener read; `ce37ed5c8e` tests a stop during it. IMP-163 → 165, 172.
- CR-20 (UC-B1, AC-B9): `0a0ad3e5bd` shows the existing summary and `PortConflictDetails` under the first-start view's failed start step. IMP-166 → 167; rendered in IMP-168.
- Why both were missed in IR-012: the bind check had a second caller that I did not search for, and I left the first-start screen as a question instead of fixing it. IR-012 also wrongly said a port refusal shows the BIOS hint.
- Gates: Electron 214 (IMP-165), web specs 45 (IMP-171), cycles and guards (IMP-170), web type gate (IMP-173). Limits: no real Windows output parsed; guidance copy names "Restart Server". [Handoff](implementation-handoff.md), evidence at `f5f60c7b0c`.

## IR-014 — Name the screen's own button in the Windows port guidance; merge the base and its test catalog

- Triggers: [SR-031](solution-revision-record.md) (`/code_reviewer` O-1 after CRR-016) and a Delivery Engineer Local Fix (base refresh before delivery; no DR entry). Prior result: IR-013 passed CRR-015 and API-REV-010. Large / High unchanged.
- O-1 (UC-B1/B3, AC-B9, DS-B2 step 0): `5681b3c4d7`. The first approved copy said "click Try again", which the refusal card does not have; I raised it before building and the Solution Designer corrected the spec (`f34dbbd224`): each screen passes its own button's message as `{button}`. IMP-174 → 175, rendered in IMP-176.
- Merge: `17e97c25ce` (`origin/personal` `2102e534b9`), `10564ed112` (`b8485fcf1b`, ticket documents). Three spec conflicts, the `npm-before.spec.ts` deletion kept, nine specs moved into group folders, `TEST-CATALOG.md` updated.
- Found by the whole web run after the merge: `fileExplorerReopen.spec.ts` had failed on the branch since IR-005 (`cd982944b9` added `sharesThisComputersFiles`; its fake store lacked it). `01057df23e`, test only. My earlier rounds ran hand-picked specs, so no run showed it.
- The IR-014 note in [the coverage investigation](implementation-coverage-investigation.md), "no test catalog on this branch", was true before the merge and is superseded by the handoff's Test Impact Plan.
- The merged code builds from a fresh clone (frozen install, SDK `verify` steps, unsigned macOS arm64 desktop; IMP-188). `others` and the picked server groups pass (IMP-189…191), except the `native-input-history` harness, which fails to load on the base too (autobyteus-823 FU-001, already sent).
- Checks, limits and evidence: [handoff](implementation-handoff.md).
- Review result: [CRR-017](code-review-revision-record.md) Pass 9.95 (`7def4fb3e0`), O-1 resolved, merge verified. CR-21 (Low): the picks left out `settings`; added to the handoff, citing IMP-184. No source change.
