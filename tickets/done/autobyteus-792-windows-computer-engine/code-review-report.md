# Code Review Report — autobyteus-792 Part B (Windows: AutoByteus in its own WSL Linux)

## Review Round Meta

### Round 16 — Implementation Review, Targeted Delta plus base merge (CRR-017)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-017`. Current Review Round: 16.
- Review Scope: `Targeted Delta Review` of:
  - IR-014's copy fix `5681b3c4d7` (SR-031, the O-1 decision);
  - the test-only fix `01057df23e`;
  - the base merges `17e97c25ce` (`origin/personal` `2102e534b9`) and `10564ed112` (`b8485fcf1b`, ticket documents only), checked where the two sides meet (`reusing-test-results.md`).
  - Unaffected checks carry from CRR-015.
- Review Scope Evidence:
  - The remerge diff of `17e97c25ce` shows:
    - three test conflicts: `ChatWorkspaceMenu.nativeFolder.spec.ts` and `ExtensionsManager.spec.ts` keep the ticket's content at the incoming paths, and `npm-before.spec.ts` stays deleted, because the ticket removed `scripts/lib/npm-before.mjs` in `e8eff1636c` and the incoming side only moved the test;
    - nine moves that change imports only;
    - the `TEST-CATALOG.md` lines;
    - no source conflict.
  - After the merge, the only non-document change is `01057df23e`.
  - Handoff `71591bda53`. The merge rerun plan covers all four places where the sides meet: IMP-177…191.
  - Since the merge, the project has a test catalog, so the Test Plan And Placement rows apply.
- Trigger: IR-014, after CRR-016
- Prior Review Round Reviewed: 15 (CRR-015, Pass), plus CRR-016 (test review, Pass with O-1)
- Relevant revision IDs: implementation IR-014; solution SR-031; architecture review ARCH-REV-011.

### Round 15 — Implementation Review, Targeted Delta (CRR-015)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-015`. Current Review Round: 15.
- Review Scope: `Targeted Delta Review`. The IR-013 delta stays within CR-19's and CR-20's files and behavior. The one base-class change, `findPortConflict`, moves out the old diagnosis body unchanged, so Mac and Linux keep the same result. Unaffected checks carry from CRR-014.
- Review Scope Evidence:
  - IR-013 source and tests: `8f9cc05d04`, `0a0ad3e5bd`, `ce37ed5c8e`. The diff `2035660702..ce37ed5c8e` has 7 files, +126/−13.
  - Evidence `f5f60c7b0c`; handoff `2237f2d3e9`.
  - No merge.
- Trigger: IR-013, after CRR-014
- Prior Review Round Reviewed: 14 (CRR-014, Fail 9.8)
- Relevant revision IDs: implementation IR-013; solution SR-029 and SR-030; architecture review ARCH-REV-011.

### Round 14 — Implementation Review (CRR-014)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-014`. Current Review Round: 14.
- Review Scope: `Full Re-Audit` of the IR-012 delta; areas unchanged since CRR-012 carry. Why: the delta goes beyond CR-17 and CR-18's files:
  - a new module (`windowsPortHolder.ts`);
  - an override of a base-class start hook;
  - a shared refusal block that now serves both the Mac/Linux and the Windows screens (`PortConflictDetails.vue`, used by `ServerLoading.vue` and `WindowsSetup.vue`).
- Review Scope Evidence:
  - IR-012 source: `67f8b88dfc`, `b2d4aa385d`, `2035660702`. The diff `5f2444b299..2035660702` has 12 files, +397/−11.
  - Evidence `4dc0c44c3c`; handoff `a347a5383c`.
  - Design basis: SR-029 and SR-030 (DS-B2 step 0, DS-B12, CR-18's note and its 300 s bound), with ARCH-REV-011 Pass.
  - There is no merge; the merge base is `959831e764`, and delivery owns the merge.
- Trigger: IR-012, after CRR-013
- Prior Review Round Reviewed: 13 (CRR-013, failure-origin, Fail)
- Relevant revision IDs: implementation IR-012; solution SR-029 and SR-030; architecture review ARCH-REV-011.

### Round 13 — API/E2E Failure-Origin Review (CRR-013)

- Review Entry Point: `API/E2E Failure-Origin Review`. There is no scorecard for this round. Review Scope: `N/A`. Current Code Review Revision ID: `CRR-013`.
- Trigger: API-REV-009, Fail 81.4%, from `/api_e2e_engineer`.
  - Tested: `110d507787`, with a matched build_only pair.
  - Evidence commit: `d78dc182d0`.
  - Source is unchanged since `5f2444b299` (`git diff 110d507787 d78dc182d0 -- ':!tickets'` is empty).
- Resolved by API-REV-009, and accepted here:
  - **F-792-B15-bind (CR-15):** NAT → mirrored reaches a healthy node.
  - **F-792-B6-error (CR-16):** a quit after a failed start, or after the server dies, stops WSL without forcing.
  - **AC-B11:** proven on the final commit (Mac build and launch, the Linux checks, the starter in the archive, the Docker-mode starter per DEC-026).
- Failing cases reviewed:
  - **F-792-B5-restart** (AC-B5): after the mirrored switch, Restart Server ends at "Backend port 42817 is in use" before the starter is launched. This happened 5 times out of 5.
  - **F-792-B15-ws** (AC-B15, DS-B12 part 1): every switch waits about 120 s for the bind, and the Windows screen shows no slow-start notice.
- Relevant revision IDs: implementation IR-011, solution SR-026 to SR-028, architecture review ARCH-REV-009, API/E2E API-REV-009.

### Round 12 — Implementation Review (CRR-012)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-012`. Current Review Round: 12.
- Review Scope: `Full Re-Audit` of the IR-011 delta; areas unchanged since CRR-010 carry. Why: the fix changes the HTTP transport on the desktop → node spine, shared interfaces, and files beyond the two findings:
  - the transport is used by C1, the health checks and private-network polling;
  - the shared interfaces are the `BaseServerManager` constructor, `HealthChecker.request` and `EmbeddedNetworkNode`;
  - the files beyond the findings are `privateNetwork/*`, `serverStatusManager.ts` and `electronApplication.ts`.
- Review Scope Evidence:
  - IR-011 source diff `5f383d77fd..5f2444b299`: 15 files, +412/−74, of which 10 are source and 5 are tests.
  - Evidence `94fe6ddc35`; handoff and record `6dd1905e16`.
  - Design basis: SR-026 / ARCH-REV-009 Pass, and SR-027 up to `8aad66ac71`. These cover DS-B12 "The node's port across a stop", DS-B5's "A hold already ended", P-36 and AR-023.
  - No merge into the branch. The target `cc354be40b` (autobyteus-98) does not touch these files; the integrated base is `959831e764`.
- Trigger: IR-011, after CRR-011
- Prior Review Round Reviewed: 11 (CRR-011, failure-origin, Fail)
- Relevant revision IDs: implementation IR-011; solution SR-026 and SR-027; architecture review ARCH-REV-009.

### Round 11 — API/E2E Failure-Origin Review (CRR-011)

- Review Entry Point: `API/E2E Failure-Origin Review`. There is no scorecard for this round. Review Scope: `N/A`. Current Code Review Revision ID: `CRR-011`.
- Trigger: API-REV-008, Fail 80.4%, from `/api_e2e_engineer`.
  - Tested: IR-010 `f5e0ffba17` (CRR-010 Pass), with fresh matched build_only Desktop 49138647100 / Windows 16686579720 + WSL 16686623106.
  - Evidence commit: `b395ef0f9d`. Source is unchanged since `f5e0ffba17` (`git diff c1d87651fd b395ef0f9d -- ':!tickets'` is empty).
- Resolved by API-REV-008, and accepted here:
  - **F-792-B6-residual (CR-12):** after a healthy quit and after a 605 s idle, WSL reaches `Stopped` in about 15 s, with no forced terminate.
  - **F-792-B3-display (CR-13):** two planted links are preserved, a real drvfs failure shows Missing, and Restart restores the 9p root.
- Failing cases reviewed:
  - **F-792-B15-bind** (AC-B15/B5): after the NAT → mirrored transition, the server's bind of `0.0.0.0:42817` fails with EADDRINUSE. The same happens on the offered retry and on a cold reopen while Windows still lists entries on port 42817. The same start succeeds once those entries are gone.
  - **F-792-B6-error** (AC-B6, DS-B5): closing from the error screen, after the held child has exited 1, leaves the desktop and WSL running.
- Relevant revision IDs: implementation IR-010, solution SR-025, architecture review ARCH-REV-008, API/E2E API-REV-008.

### Round 10 — Implementation Review (CRR-010)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-010`. Current Review Round: 10.
- Review Scope: `Full Re-Audit` of this round's changes; areas unchanged since CRR-008 carry. The trigger: CR-13 adds a field to a shared data shape (`SharedFoldersView.sharedRoot.missing`), changes the shared-folders spine, and builds on CR-1's mount fix. So every structural check and the whole scorecard were rerun against the IR-010 delta.
- Review Scope Evidence: IR-010 source diff `9b6d6d5ae3..f5e0ffba17`, 21 files, +411/−68; evidence `cd61200393`, handoff `2fc4d5d3ba`. By finding:
  - **CR-12:** `autobyteus-wsl-start` (`end_user_session`, stop order) and `windowsServerManager.ts` (logs `--stop`'s output).
  - **CR-13:** `autobyteus-wsl-start` (`prepare_home_share`, the flag), core `shared-folders.ts` and `computer-composition.ts`, and web `computersClient.ts`, `sharedFoldersStore.ts`, `SharedFoldersPanel.vue`, `SharedFolderRow.vue`, `ComputerDialogs.vue` and the en/zh-CN `sharedFolders.ts` messages.
  - **CR-14:** `server-process.mjs`.
  - The tests of each.
  - The design basis is SR-025 (DS-B2's mount point, DS-B3a, DS-B5 step 1 and Quit, P-35), with ARCH-REV-008 Pass.
  - **Merge** `d510c48fcd`: the incoming side changes only `tickets/`, so there is nothing to rerun where the two sides meet.
  - The signing-pinned files are unchanged since CR-7's entry; the only diff is that entry itself.
- Trigger: IR-010, after CRR-009
- Prior Review Round Reviewed: 9 (CRR-009, failure-origin, Fail)
- Relevant Implementation Revision IDs: IR-010. Relevant Solution Revision IDs: SR-025. Relevant Architecture Review Revision IDs: ARCH-REV-008.

### Round 9 — API/E2E Failure-Origin Review (CRR-009)

- Review Entry Point: `API/E2E Failure-Origin Review`. There is no scorecard for this round. Review Scope: `N/A`. Current Code Review Revision ID: `CRR-009`.
- Trigger: API-REV-007, Fail 81.9%, from `/api_e2e_engineer`.
  - Tested: the reviewed `05604f6fe0`, with matched build_only Desktop 49128267056 / Windows 16682561634 + WSL 16682292622.
  - Evidence commit: `3e3d242ca2`.
  - Source is unchanged since `7d064d3609` (`git diff 05604f6fe0 HEAD -- ':!tickets'` is empty).
- Resolved by API-REV-007, and accepted here:
  - **F-792-B14-CI:** the real runner opens the sandboxed page and the listener check passes, so CR-11 is proven.
  - **F-792-B14** on the PC: only the server's listeners.
  - **F-792-DS10:** the row, availability, shares and Restart.
  - **The original F-792-B6:** held exit 0 on quit and on idle quit, so CR-8 is proven.
  - **CR-1:** the link was refused, nothing was mounted through it, and the marker was intact.
- Failing Case IDs:
  - **F-792-B6-residual:** AC-B6, REQ-B6, DS-B5;
  - **F-792-B3-display:** AC-B3 / AC-B8, DS-B2:448, the CR-1 residual.
  - The ~146 s mirrored-mode transition was assessed on request (B-NET-007).
- Execution Mode: real Windows 11 x64 with WSL2, a LIMITED unpacked e2e copy on D:, and the DEC-022 local artifact source. The cold-quit discriminator ran from Stopped with no guest session before or during the wait.
- Failure Evidence Paths: `evidence/B-PC-007-cold.log`, `B-PC-007-quit.log`, `B-PC-007-idle.log`, `B-PC-007-link.log`, `B-PC-007-link.png`, `B-PC-007-shares.log`, `B-NET-007-wifi.log`

### Round 8 — Implementation Review, Targeted Delta (CRR-008)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-008`. Current Review Round: 8.
- Review Scope: `Targeted Delta Review` of CR-11.
- Review Scope Evidence: IR-009's source diff `2c69130437..7d064d3609` is a single file, `autobyteus-server-ts/docker/wsl/check-archive.sh`, +4/−2: the second (desktop) `docker run` and its comment. Evidence, handoff and record are at `0074c5d062`.
- Trigger: IR-009, the Local Fix after CRR-007
- Prior Review Round Reviewed: 7 (CRR-007, failure-origin, Fail)
- Relevant Implementation Revision IDs: IR-009

### Round 7 — API/E2E Failure-Origin Review (CRR-007)

- Review Entry Point: `API/E2E Failure-Origin Review`. There is no scorecard for this round. Review Scope: `N/A`. Current Code Review Revision ID: `CRR-007`.
- Trigger: API-REV-006, Fail 65.0%, from `/api_e2e_engineer`. It reviewed `cee95ba020` (CRR-006); evidence commit `c00da54666`. Delivery's independent receipt `775afec20a` agrees. Source is unchanged since `7f7b6d3d8d`: `git diff cee95ba020 HEAD -- ':!tickets'` touches only `TESTING.md` (`f7edbbcc89`, the pre-merge WSL archive check).
- Failing Case ID: **F-792-B14-CI** (AC-B14, REQ-B13 / UC-B11, C-W1 / DS-B2 / DS-B11)
- Exact Failing Command / Execution Mode: Desktop build_only 49124166445, job 151112487998, `Build and verify Windows Linux archive`, on a fresh Ubuntu 26.04.1 x64 runner with Node 22.23.5. It runs `bash scripts/release/build-wsl-archive.sh` → `check-archive.sh:50-70` → `check-sign-in.mjs:25-41`.
- Failure Evidence Paths: `evidence/B-CI-006-archive.log`, `B-CI-006-jobs.log`, `B-CI-006-local.log`, `B-REUSE-006.log`, `B-ART-006.log`, `B-PC-006-ready.log`, `DEL-B-CI-r3-wsl.md`, `DEL-B-CI-r3.md`

### Round 6 — Implementation Review, Targeted Delta (CRR-006)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-006`. Current Review Round: 6.
- Review Scope: `Targeted Delta Review`, of CR-8…CR-10 under the revised design (SR-021 `118ffd042b`, ARCH-REV-007 Pass `6dc9b2ada0`, SR-022 `0791e0270b`).
- Review Scope Evidence: IR-008 source through `7f7b6d3d8d` (handoff, evidence and record at `589e3416db`).
  - **CR-8** (`0360d85b63`): `autobyteus-wsl-start` and `start.test.mjs`.
  - **CR-9** (`cf81e6fcb2`): `Dockerfile.wsl`, `check-archive.sh`, and the new `desktop-programs.mjs`, `check-listeners.mjs`, `check-sign-in.mjs` and `tests/desktop.test.mjs`.
  - **CR-10** (`8c27d35656`, `7f7b6d3d8d`): `ExtensionsManager.vue`, `ExtensionCard.vue`, `ComputerEnginePanels.vue`, `YourAutoByteusRow.vue`, the two `extensions.ts` message files and `ExtensionsManager.spec.ts`.
  - Every change is within CR-8…CR-10's files and the design's revised C-W1, DS-B2 wall and DS-B10 sections. No data contract, IPC shape or spine changed.
  - **Merge** `298d58fe27` (origin/personal `6bcf695aef`, 1.5.16): it brings only `.github/release-notes/release-notes.md` and `autobyteus-web/package.json`'s version (`1.5.16-beta.11` → `1.5.16`). It touches none of the ticket's files, so there is nothing where the two sides meet to rerun.
  - The signing-code files are unchanged since `2be8978256` (`git diff --quiet`), so CR-7's entry still holds.
- Trigger: IR-008, after CRR-005 (Design Impact plus a Local Fix)
- Prior Review Round Reviewed: 5 (CRR-005, failure-origin, Fail)
- Relevant Implementation Revision IDs: IR-008. Relevant Solution Revision IDs: SR-021, SR-022. Relevant Architecture Review Revision IDs: ARCH-REV-007.

### Round 5 — API/E2E Failure-Origin Review (CRR-005)

- Review Entry Point: `API/E2E Failure-Origin Review`. There is no scorecard for this round. Review Scope: `N/A`. Current Code Review Revision ID: `CRR-005`.
- Trigger: API-REV-005, Fail 67.4%, from `/api_e2e_engineer`. Runtime reviewed `ace5b3d1dd` (IR-007 / CRR-004); evidence commit `a99113d78a`. Source is unchanged since `65dccd40ae` (`git diff ace5b3d1dd HEAD -- ':!tickets'` is empty).
- Resolved by API-REV-005, and accepted here:
  - **F-792-B1:** a real Windows transfer and import to Running in 125.2 s.
  - **F-792-B11:** build_only 49116622140, Linux x64 and arm64 84/84 each.
  - **CR-1 (positive):** `findmnt` shows a 9p `rw` mount at `/home/vncuser/AutoByteus-Shared`.
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record Reviewed: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md` (API-REV-005 Cases, l.464, l.478), `api-e2e-revision-record.md`. Relevant API/E2E Revision IDs: API-REV-005.
- Failing Case IDs:
  - **F-792-B14:** AC-B14, REQ-B3 / REQ-B13;
  - **F-792-B6:** AC-B6, REQ-B6;
  - **F-792-DS10:** DS-B10, UC-B1 / UC-B3 / UC-B15 entry, DEC-022(4) / DEC-023(e).
- Execution Mode: a real Windows PC, logged-in LIMITED task, with a fresh unpacked e2e copy on D: and only the DEC-022 loopback archive base substituted. Read-only guest probes as `vncuser` and root. The catalog was read and verified on the Mac.
- Failure Evidence Paths: `evidence/B-PC-005-isolation.log`, `B-PC-005-start.log`, `B-PC-005-catalog.log`, `B-PC-005-ready.log`, `B-PC-005-stage.log`, `B-PC-005-cleanup.log`.

### Round 4 — Implementation Review, Targeted Delta (CRR-004)

- Review Entry Point: `Implementation Review`. Current Code Review Revision ID: `CRR-004`. Current Review Round: 4.
- Review Scope: `Targeted Delta Review`.
- Review Scope Evidence: IR-007's source and test diff `7e5824ad1e..65dccd40ae` has 3 files, +38/−3:
  - `wslArchive.ts` (CR-6, `246ab8bf94`);
  - `windowsStorage.spec.ts` (CR-6);
  - `check-release-trust.mjs` (CR-7, `65dccd40ae`).
  Both changes stay within CR-6 and CR-7's files. No data contract, spine or interface changed. `HEAD` adds evidence and records only.
- Trigger: IR-007 (handoff `27e82404dd`, evidence `717e7dadef`), the Local Fix after CRR-003
- Prior Review Round Reviewed: 3 (CRR-003, failure-origin, Fail)
- Relevant Implementation Revision IDs: IR-007

### Round 3 — API/E2E Failure-Origin Review (CRR-003)

- Review Entry Point: `API/E2E Failure-Origin Review`. There is no scorecard for this round; the scorecard below is the CRR-002 implementation result, now reopened by CR-6 and CR-7.
- Current Code Review Revision ID: `CRR-003`. Review Scope: `N/A` (failure-origin round).
- Trigger: API-REV-004, Fail, from `/api_e2e_engineer`. The run reviewed CRR-002 and IR-006 through `2be8978256`. Its run input was `ae327b1f13`, its evidence commit `a323baa5cc`, and its final report basis `f321e870a7`, after the design correction `9e3edd79c7`. Source is unchanged since `2be8978256`: `git diff 2be8978256 HEAD -- ':!tickets'` touches only tests, `TESTING.md` and `.gitleaks.toml`.
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`, Preliminary Classification l.400-401
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`. Relevant API/E2E Revision IDs: API-REV-004.
- Failing Case IDs:
  - **F-792-B1** (AC-B1, AC-B12; REQ-B2): the archive download on a real Windows PC with WSL;
  - **F-792-B11** (AC-B11, the release build gate): the desktop signing witness, test (f) "repository drift".
- Exact Failing Commands / Execution Mode:
  - B1: setup Start and Try again in the LIMITED, medium-integrity e2e copy on D:, built from Windows CI 16675164082, with the DEC-022 loopback release URL. Repro: `node B-PC-repro.mjs`, run against the unmodified `wslArchive.js` taken from the Windows `app.asar`, on win32 x64 (Node v24.13.0) and on darwin arm64.
  - B11: Desktop build_only 49112241661, the Linux x64 and arm64 jobs (83/84). Local: `node --test scripts/desktop-package/desktop-signing-witness.test.mjs` passes 33/33 at `0c5c22e231` and 32/33 at `ae327b1f13`.
- Failure Evidence Paths (under `evidence/`):
  - B1: `B-PC-start.log`, `B-PC-failure.png`, `B-PC-repro.log`, `B-PC-repro.mjs`, `B-PC-stage.log`, `B-PC-cleanup.log`;
  - B11: `B-CI-linux.log`, `B-CI-repro.log`, `B-CI-local-check.log`, `B-CI-jobs.log`.
- Design read for this round: `design-spec.md` B.5:220 as corrected at `9e3edd79c7`.

### Rounds 1–2 — Implementation Review

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` Part B (UC-B1…UC-B12, REQ-B1…REQ-B14, AC-B1…AC-B15, Scope Guardrail, DEC-001…DEC-021)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (W-*, P-* facts cited by the design; read where the design cites them)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (through SR-019)
- Design Spec Reviewed As Context: `design-spec.md` Part B, B.1–B.15
- Supplemental Task Artifacts Reviewed As Context: `implementation-coverage-investigation.md`, `evidence/IMP-60-final-cycles.log`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-011…SR-019
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-006, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001…ARCH-REV-006
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` at `b84306d694`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-005, IR-006
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review` (round 2). Round 1 was a `Full Review`.
- Review Scope Evidence (round >1): IR-006 diff `9cb6fbe4bf..2be8978256`, excluding tickets: 17 files, +314/−95. Every change is in the files of CR-1…CR-5:
  - the start script and its tests;
  - the devkit lookup;
  - `windowsIpc.ts`, plus the new composition file `composeWindowsServices.ts` and its spec;
  - `wslHost.hold`;
  - the refusal component's move and its five imports.
  No data contract, spine or shared interface changed. The unaffected checks carry from CRR-001.
- Trigger: IR-006, the Local Fix after CRR-001 (round 1 was IR-005)
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Reviewed commit: source through `58b215dd36` (branch `codex/autobyteus-792-windows-computer-engine`, HEAD `b84306d694`), against the integrated base `origin/personal` `0c5c22e231` (merge-base `0c5c22e231`). `git diff 0c5c22e231 58b215dd36 -- ':!tickets'`: 143 files, +4227/−1302. Read with `git show <commit>:<path>`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The design's B.3 classification holds: a new security boundary (REQ-B3), a new published release artifact, the desktop's node lifecycle on Windows, and changes across desktop, web, server, image, installer, release and devkit.

## Review Scope

- Changed implementation and behavior reviewed:
  - the Windows first start, DS-B1/DS-B8: `electron/windows/{windowsSetup,wslArchive,wslHost,windowsPaths}.ts`, `launch-profile/windowsDistribution.ts`, `application/startWindowsNode.ts`, `components/windowsSetup/*`, `stores/windowsSetupStore.ts`;
  - each opening, stop, restart and update, DS-B2/B4/B5/B9/B12: `server/{windowsServerManager,baseServerManager,nativeServerManager,serverStatusManager,serverManagerFactory}.ts`, `electronApplication.ts`, `serverStore.ts`, `ServerLoading.vue`;
  - the WSL layer: `docker/wsl/{autobyteus-wsl-start,wsl.conf,supervisord-wsl.conf,Dockerfile.wsl,check-archive.sh}`;
  - the starter's credential and release handoff (IR4-F1, IR4-F3): `docker/starter/{starter,node-starter,server-supervisor}.mjs`;
  - Windows shared folders, DS-B3 / C-W2 / C-W3: `windowsSharedFolders.ts`, `windowsIpc.ts`, `stores/{windowsSharedFoldersStore,sharedFoldersStore}.ts`, `utils/windowsOperation.ts`;
  - the window's same-computer features, UC-B10: `windowNodeContextStore.ts` and its consumers (file reads, previews, drops, folder pickers, Reset);
  - the screen and network, DS-B11/DS-B12: core `node-desktop-availability.ts`, `desktop-stream.ts`, `node-network-service.ts`; the web's `phoneConnectionWays.ts`, `phoneAccessStore.ts`, `privateNetworkNodesStore.ts`, `WslNetworkSetupCard.vue`, `ComputersPanel.vue`;
  - the archive, installer and release: `build-wsl-archive.sh`, `uninstall.nsh`, `build.ts`, `release-desktop.yml`, `prepare-server-dispatch.mjs`, the removed `prepare-server.mjs` and `npm-before`;
  - the devkit: `autobyteus-installation.ts`;
  - the documents: `DESIGN.md`, `RELEASE.md`.
- Files / areas reviewed: all of the above, plus the test files changed alongside them, proportionately.
- Explicit exclusions:
  - Part A/A2, already reviewed and merged;
  - the localization message bodies, reviewed only for the keys used;
  - the real-PC acceptance criteria (AC-B1…B15), which belong to API/E2E.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Part B as approved at SR-005/SR-008/SR-010, with SR-011…SR-019 decisions (DEC-014…DEC-021).
- Design spec's use cases and production paths verified against the implementation: yes, DS-B1…DS-B12, traced in the code below.
- Design review report and round confirmed: ARCH-REV-006 Pass (SR-016).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-B1, UC-B2, UC-B8 | Confirmed | The app's start runs `electronApplication.ts:455` → `startWindowsNode` → `WindowsSetup.ensureSetUp`. `check()` (`windowsSetup.ts:89-119`) runs the checks, then `describe`, `setupDrives` (the drive rule at l.25-31) and `wsl --status`. `proceed()` (l.151-191) runs the elevated `wsl --install` with RunOnce, the fetch and join, the C: guards (l.164, l.178), then the import. `act` (l.137-149) answers `restartNow` only while a restart is pending. The engine install (DS-B10) is `useFirstStartEngineInstall.ts` (once, through `takeFirstInstall`), called from `ExtensionsManager.vue`. | — |
| UC-B3 | Confirmed | `WindowsServerManager`: `prepareStart` (l.57-62) is the start rule; `launchServerProcess` (l.64-89) holds the process and writes the credential to stdin; `afterHealth` (l.91-122) runs DS-B4; `stopDistribution` (l.150-166) runs DS-B5 (`--stop`, exit 0 expected, else `--terminate`). Restart of a failed start: `windowsIpc.ts:106-109` → `startWindowsNode(…, retry)`. | — |
| UC-B4, UC-B5 | Confirmed, but REQ-B3 is broken by CR-1 | DS-B3's order is in `windowsSharedFoldersStore.ts:102-168`: Add mounts, then core, then the record; to read-only, the record narrows first; to read-write, the record widens last; Remove takes the record first, then core, then unmounts. The load check is `reconcile` (l.44-55). The desktop's single steps are in `windowsSharedFolders.ts`, with the picked/removed authorization at l.121-124. The start script's mounts are at `autobyteus-wsl-start:59-86, 127-133`. | CR-1: a program of the node's user can redirect root's AutoByteus-Shared mount |
| UC-B6 | Confirmed (passing through) | Core's computer path is unchanged. `check-archive.sh` asserts `runsInContainer()` false and that the engine is offered for `linux-x64` with contract version 4. | — |
| UC-B7 | Confirmed | `uninstall.nsh`: interactive only, not for an update; it matches `DistributionName` and `BasePath`, then runs `wsl --unregister`, removes only the empty folders, and deletes C-W2. | — |
| UC-B9 | Confirmed | The Mac and Linux managers extend `NativeServerManager` (the same code moved from the base). `extraResources` server is for mac and linux only (`build.ts`). The devkit is unchanged off win32. `ready` is now emitted after `afterHealth` (a no-op off Windows). | — |
| UC-B10 | Confirmed | Consumers switched to `sharesThisComputersFiles` (`fileExplorerContentActions.ts`, `useEventMonitorFilePreview.ts`, `useComposerFilePathDrop.ts`, `UserMessage.vue`, `ContextFilePathInputArea.vue`). `pickFolderPath` returns `{ refused: 'NOT_SHARED' }`. `show-folder-dialog` maps shared folders for the embedded window only (`windowsIpc.ts:51-68`). `reset-server-data` refuses `NOT_ON_WINDOWS`. | — |
| UC-B11 | Confirmed | `resolveNodeDesktop` returns `{ path }` when `AUTOBYTEUS_NODE_DESKTOP_SOCKET` is set; `DesktopStream` calls `net.connect(target)`. Xvnc runs with `-rfbport -1 -rfbunixpath` (Dockerfile.wsl, checked by `check-archive.sh`). The tile title is "Your AutoByteus" in the own window only (`ComputersPanel.vue`). | — |
| UC-B12 | Confirmed | `autobyteus-wsl-start:135-158` sets the mode from `wslinfo`. `node-network-service.ts` reports `nat` with no addresses. `phoneConnectionWays.ts` gives readiness and Allow for `mirroredEmbedded`. `restartWsl` runs stop → `--shutdown` → start (`windowsServerManager.ts:130-146`). `info()` compares `.wslconfig` with the VM's start. `this-computer:addresses` (`windowsIpc.ts:25-33`) is used by `phoneAccessStore`. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-B1…B3, UC-B5 | User | Windows user | Set up, open, restart, update Your AutoByteus | first-start screen, app open, Restart, app update | Normal | DS-B1 → DS-B2 → DS-B4 / DS-B5 | Your AutoByteus runs at the app's version | requirements UC-B1/B3/B5 | Supported Normal Scenario | Use |
| S-2 | REQ-B3, AC-B3, AR-019 | Contract | a program running as the node's user `vncuser` (an agent's command, or one it started) | The wall: the node's user cannot mount a drive or reach Windows outside the listed folders. The design treats such a program as able to plant links before a same-session restart (AR-019, B.13 "with a link planted … root writes no file through it") | a Restart of Your AutoByteus (row menu, "isn't responding", an update), during which the Linux keeps running (DS-B5, P-23) | Explicit Edge | DS-B5 stops the starter and supervisord only → DS-B2's root start script mounts the shares, then runs supervisord | Root acts only on what C-W2 and the fixed files say | REQ-B3, DEC-014, AR-019 | Supported Explicit Edge Scenario (security contract) | Use |
| S-3 | UC-B4/B5, DS-B3 | User | Windows user | Add, change or remove a shared folder | Shared folders list | Normal | `windowsSharedFoldersStore` → C-W5 → `WindowsSharedFolders` → `autobyteus-wsl-start --share/--unshare` | C-W2 never wider than core's list | DS-B3 | Supported Normal Scenario | Use |
| S-4 | REQ-B11, B.11 | Contract | a developer on Windows | Run the devkit | `autobyteus-app` CLI | Normal | `resolveAutoByteusInstallation` | The REQ-B11 refusal, or a built server folder | REQ-B11 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Root mounts AutoByteus-Shared at a path whose parent the node's user controls, after checking it by path | S-2 | A Restart while a program of `vncuser` started earlier is still running | `share()` checks `realpath` (l.79), detaches (l.80), runs `install -d` (l.81), then mounts by path (l.82). `/home/vncuser` is the user's own home (l.7, l.147), so the program can swap the folder for a link in between. Root then mounts the user-writable Windows folder over a root path such as `/usr/local/bin`, and runs `/usr/local/bin/supervisord` as root at l.148 | `autobyteus-wsl-start:7, 75-86, 127-133, 147-148` | Promote | This ticket | → CR-1 |
| C-2 | The same race on `mount --bind "$packages" "$packages"` (l.125); `/home/autobyteus` is `vncuser`'s (`Dockerfile.wsl:11`) | S-2 | — | The bind runs only when `server-packages` is not yet a mountpoint, which is the first start after the Linux stopped. At that point no `vncuser` program is alive, and a static link fails the check at l.122 | `autobyteus-wsl-start:121-125` | Reject (Not Reachable) | — | — |
| C-3 | The devkit's Windows lookup is unreachable after the win32 refusal | S-4 | — | `resolveAutoByteusInstallation` throws at l.207 on win32 before `standardAutoByteusInstallLocations`. That function's win32 branch (l.171-175) is called only by its own test (`tests/autobyteus-installation.test.mjs:171-177`). `WINDOWS_EXECUTABLE_NAME` (l.25, l.116) serves only a Windows install folder, which win32 now refuses before `fromFolder`. The texts at l.8 and l.124 still offer "the Windows install folder" | `autobyteus-installation.ts:8, 25, 116, 124, 171-175, 207`; the package exports none of them (`src/index.ts`) | Promote | This ticket | → CR-2 |
| C-4 | `WindowsIpc` builds the Windows owners itself, and its imports go beyond B.10's planned graph | B.10 (AR-008), Principle 13 | — | The IPC module constructs `WslHost`, `WindowsSharedFolders` (from `app` paths and `process.env.LOCALAPPDATA!`), `WindowsSetup` and `WslArchive` (`windowsIpc.ts:76-84`). The composition passes this IPC object to the server manager as its `WindowsServices` (`electronApplication.ts:87, 95`). Unplanned edges: windowsIpc → wslHost, wslArchive, launch-profile/windowsDistribution (l.12-15). No test builds `WindowsIpc` or `registerFolderDialogs` (no spec references them) | `windowsIpc.ts:12-15, 76-84, 86-125`; `electronApplication.ts:87, 95`; design-spec B.10 (l.619, 625); IMP-60 l.50-54 | Promote | This ticket | → CR-3 |
| C-5 | `WindowsFolderRefusal.vue`, the folder picker's refusal line, lives in `components/windowsSetup/` | B.12 item 4, Principle 15 | — | Its five importers are pickers (applications, workspace root, chat, integrations, skills), not setup screens. That placement pulls them into the setup folder's group (IMP-60 l.42-45, 56-58) | the import lines listed in CR-4 | Promote | This ticket | → CR-4 |
| C-6 | `autobyteus-wsl-start --share …` is both the held start and the short mount; the script picks the mode from the value of the fourth argument | C-W5 / DS-B2 / DS-B3, Principle 12 | — | l.98-103 exit as a short call unless `$4` is the AutoByteus-Shared path. The held start is a start only because `shareArguments()` puts AutoByteus-Shared first (`windowsSharedFolders.ts:109-118`); neither file states this | `autobyteus-wsl-start:88-105`; `windowsSharedFolders.ts:109-118` | Promote | This ticket | → CR-5 |
| C-7 | A failed load check leaves `grants` empty for the window's life, and Remove then takes the core-only path (`windowsSharedFoldersStore.ts:57-61, 158`) | S-3 | It needs the panel's first load to happen while another WSL operation holds the `autobyteus-wsl` lock | The panel needs the node's extension list, which is not available during a restart. A Docker window's restart releases the lock as its IPC reply returns, before the main window remounts and reloads | `windowsOperation.ts`; `app.vue` (layout gating); `windowsSharedFoldersStore.ts:57-61` | Reject (contrived timing) | — | — |
| C-8 | `stop_desktop` and `stop_node` accept only pids ≥ 10 (`^[1-9][0-9]+$`) | S-1 | — | The starter and supervisord run under WSL's relay processes, with pids above 9. A skip would still end in `wsl --terminate` | `autobyteus-wsl-start:15, 28`; `windowsServerManager.ts:157-161` | Reject | — | — |
| C-9 | The desktop's `changing`/`busy()` guard and the renderer's `navigator.locks` guard look like one policy kept twice | S-3 | — | They guard different spans: one desktop step, and the renderer's whole multi-step change. Every restart comes from a renderer that holds the lock. There is no named problem | `windowsIpc.ts:86-94`; `windowsOperation.ts` | Reject | — | — |
| C-10 | `afterHealth`'s update poll has no deadline | S-1 | — | The starter's update has its own limits. Stop aborts the poll through the signal | `windowsServerManager.ts:111-120` | Reject (no evidence of a hang) | — | — |
| C-11 | The uninstaller compares `BasePath` without dropping a trailing `\` (the app drops it) | UC-B7 | — | The app imports with `<dir>` and no trailing separator (`windowsSetup.ts:180`, `wslHost.ts:81`). A mismatch would only keep the data (the safe direction). AC-B10's real-PC uninstall checks it | `uninstall.nsh`; `wslHost.ts:71` | Reject (covered by AC-B10) | — | — |
| C-12 | Mac/Linux base-manager change: `ready` after `afterHealth`; a non-zero exit during a requested stop no longer emits `error` | UC-B9 | — | The order is equivalent while `afterHealth` is a no-op. Not reporting an exit the desktop asked for is the intended stop. The manager suites pass (IMP-25/26/40) | `baseServerManager.ts` diff | Reject | — | — |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass (CRR-002) | All UCs trace as designed. REQ-B3's wall now holds at a same-session restart (CR-1 resolved) | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | B.12 texts and screens; C-W5 messages; the setup failure codes | — |
| Data contract followed | 2 | Pass | C-W1 is parsed strictly (`wslArchive.ts:23-34`): version, format, part names, sizes, sum, per-part and joined SHA-256. C-W2 is `{ folders: [{ windowsPath, writable }] }`, validated on read, written by temp file and rename. C-W3 round-trips are checked (`windowsPaths.ts:24-30`). The C-W5 types are in `shared/windows.ts`. `NodeNetwork.wslNetworking` is added in core and the web | — |
| Persisted-data transition decision followed | 2 | Pass | C-W2 is new with no migration; native Windows data is untouched (`reset-server-data` refuses; `AppDataService` moved to `NativeServerManager`) | — |
| Reusable owned structures | 2 | Pass | The C-W5 types have one owner (`shared/windows.ts`), imported by preload, desktop and renderer | — |
| Shared-structure tightness | 2 | Pass | `WindowsSetupState` and `MountedFolder` carry only fields with readers | — |
| Data-flow spine preserved | 3 | Pass | DS-B1 ends at import, and the composition then starts the node (`startWindowsNode.ts`). DS-B2/B5 are in `WindowsServerManager`. DS-B3's order is in the renderer store. DS-B4 is in `afterHealth`. DS-B10 runs once from the card | — |
| Off-spine concern clarity | 3 | Pass | `WslHost` is mechanism only; the network mode is read inside the Linux | — |
| Task design health assessment | 4 | Pass | B.2/B.3 preserved | — |
| Ownership boundary preservation | 4 | Pass | C-W2 is written only by `WindowsSharedFolders` (`record`); the order is in `windowsSharedFoldersStore`; the window facts are in `windowNodeContextStore`; the node's version comes from the starter (`AUTOBYTEUS_RELEASE_VERSION` from the package it runs, `server-supervisor.mjs`) | — |
| Existing capability reuse | 4 | Pass | Core's shared-folders API, `nodeUpdateClient` (C1), the node-desktop rule and the Phone ways are extended, not copied | — |
| Repeated coordination ownership | 4 | Pass | C-9 rejected | — |
| No unjustified duplication | 4 | Pass | `node-starter.mjs` is the old `starter.mjs` moved, with one parameter added (diff checked) | — |
| Empty indirection | 4 | Pass | `startWindowsNode` sequences setup → start → state; it is not a forwarder | — |
| Authoritative Boundary Rule | 4 | Pass | No caller reaches both a boundary and its internal | — |
| Dependency graph check | 5 | Pass (CRR-002; CR-3 resolved, IMP-73) | Round 1: IMP-60 (`pnpm check:module-cycles --ticket` and integrated): no new reciprocal pairs. Disposition of its review flags: the `components/windowsSetup` edges are CR-4. In the `electron/windows` group, `application → windows`, `server → windows` (type) and `windows → launch-profile / electron (logger, nodeRegistryTypes)` follow the B.10 directions and add no two-way ownership. The forbidden `electron/windows → electron/server` edge is absent. The edges windowsIpc → wslHost / wslArchive / windowsDistribution are not in B.10 (CR-3) | CR-3 |
| Visible dependencies | 5 | Pass (CRR-002) | `composeWindowsServices` builds the Windows owners and passes them in (CR-3 resolved) | — |
| Interface / command boundary clarity | 6 | Pass (CRR-002) | `--start` is explicit (CR-5 resolved) | — |
| Separation of concerns and file responsibility | 7 | Pass | Each new file has one owner (B.9); no changed file over 500 | — |
| File placement | 7 | Pass (CRR-002) | moved to `components/folderPicker/` (CR-4 resolved) | — |
| Flat-vs-over-split layout | 7 | Pass | `electron/windows/` as designed | — |
| Naming quality | 8 | Pass | "Your AutoByteus", `sharesThisComputersFiles`, `isWindowsOwnWindow` are used with one meaning | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios and assertions | 11 | Pass | Scripted `wsl.exe` and start-script tests; DS-B3 failure orders (`windowsSharedFoldersStore.spec.ts`); the starter credential and release tests. CR-1 and CR-3 each name the test they need | — |
| Fixtures and helpers | 11 | Pass | `windowsOperationFixture.ts` is shared | — |
| No stale tests | 11 | Pass | `npm-before.spec.ts` removed with its code | — |
| API/E2E readiness | 11 | Pass (CRR-002) | The real-PC ACs depend on REQ-B3 holding | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `electron/windows/windowsSetup.ts` | new | 176 | Pass | No | Pass | Pass | — | — |
| `electron/windows/windowsSharedFolders.ts` | new | 145 | Pass | No | Pass | Pass | — | — |
| `electron/windows/windowsIpc.ts` | new | 116 | Pass | No | see CR-3 | Pass | — | CR-3 |
| `electron/windows/{wslArchive,wslHost,windowsPaths}.ts` | new | 96 / 71 / 31 | Pass | No | Pass | Pass | — | — |
| `electron/server/windowsServerManager.ts` | 63 | 154 | Pass | No | Pass | Pass | — | — |
| `electron/server/{baseServerManager,nativeServerManager}.ts` | 458 / new | 418 / 65 | Pass | No | Pass | Pass | — | — |
| `electron/application/electronApplication.ts` | 497 | 495 | Pass | No | Pass | Pass | — | — |
| `stores/windowsSharedFoldersStore.ts`, `sharedFoldersStore.ts`, `phoneAccessStore.ts` | new / 154 / 485 | 154 / 180 / 491 | Pass | No | Pass | Pass | — | — |
| `components/windowsSetup/WindowsFirstStartView.vue` | new | 152 | Pass | No | Pass | Pass | — | — |
| `docker/wsl/autobyteus-wsl-start` | new | 149 | Pass | No | Pass | Pass | — | CR-1, CR-5 |
| `docker/starter/{node-starter,starter}.mjs` | new / 133 | 132 / 12 | Pass | No (a move) | Pass | Pass | — | — |
| `scripts/prepare-server.mjs` (removed) | 593 | — | — | removal | — | — | — | — |

No changed implementation source exceeds 500 non-empty lines (checked over all changed sources; the largest is `electronApplication.ts` at 495, already near it at 497).

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The Windows native start, IPC stop, `taskkill`, `getServerRoot`, `prepare-server.mjs` and `npm-before` are removed |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass (CRR-002) | CR-2 resolved |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `autobyteus-application-devkit/src/engine/autobyteus-installation.ts:171-175` (the win32 branch of `standardAutoByteusInstallLocations`) and its test `tests/autobyteus-installation.test.mjs:171-177` | DeadCode / UnusedTest | `resolveAutoByteusInstallation` throws at l.207 on win32 before calling it; it is not exported from the package (`src/index.ts`) | Nothing in the product reaches it; only its test does | Remove it with its test |
| same file, l.25 and l.116 (`WINDOWS_EXECUTABLE_NAME` in `fromFolder`), and the texts at l.8 and l.124 that offer "the Windows install folder" | DormantPath / stale text | win32 is refused in `classifyLocation` before `fromFolder`; off win32 a Windows install folder is not a supported location | The path is unreachable, and the text names an installation the devkit now refuses | Remove the Windows executable from the loop and the Windows install folder from both texts |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new Windows architecture (the app as the window to Your AutoByteus in WSL), a new release asset (C-W1), the node desktop on a Unix socket, `NodeNetwork.wslNetworking`, and the devkit's Windows refusal.
- Files or areas likely affected:
  - `RELEASE.md` and `DESIGN.md` rule 9 are already updated;
  - delivery's docs sync: the server docs for the node desktop and the remote-access network report, the desktop/Electron docs for the Windows start and stop, and the devkit's README for the Windows refusal.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| AR-019 (a `vncuser` program can plant links that root's start-script actions must not follow) | Confirmed, and it applies to a path the design did not list | The design guarded `starter.pid` and the `/mnt/[a-z]` folders. The AutoByteus-Shared mount point sits in `vncuser`'s own home, so the same premise applies to it (CR-1) |

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — (CR-19, CR-20 resolved in CRR-015; CR-17, CR-18 in CRR-014; earlier: CR-1, CR-6…CR-8, CR-12, CR-14…CR-16) |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — (CR-3 resolved) |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — (CR-5 resolved) |
| 7 | `Separation Of Concerns And File Placement` | 10 | — (CR-4 resolved) |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — (CR-2 resolved) |
| 11 | `Tests And API/E2E Readiness` | 9.5 | CR-21 (Low). CR-11 resolved in CRR-008 |

- Overall: **9.95 / 10** (CRR-017, Targeted Delta Review plus the base merge). **Pass:** every category is at or above 9.2; category 11 has one Low (CR-21). Earlier: CRR-015 scored 10 / 10 (Targeted Delta Review). CR-19 and CR-20 are resolved, so category 1 returns to 10. Earlier: CRR-014 scored 9.8 / 10 (Full Re-Audit of the IR-012 delta). **Fail:** category 1 is below the 9.2 bar because CR-19 (Medium) is open, along with CR-20 (Low). Every other category is 10. Earlier: CRR-012 scored 10 / 10 (Full Re-Audit of the IR-011 delta). CR-15 and CR-16 (category 1) are resolved. The transport-ownership, dependency, interface, size and test-readiness checks were rerun for the delta, with no new finding. Earlier: CRR-010 scored 10 / 10 (a Full Re-Audit of the IR-010 delta). CR-12 and CR-14 (category 1) and the design finding CR-13 are resolved. The data contract, ownership, dependency, interface, file and cleanup checks are rerun for the delta, with no new finding. Earlier: CRR-008 scored 10 / 10. CRR-007 reopened category 11 with CR-11; it is resolved, so the category returns to 10. Earlier: CRR-006 scored 10 / 10. CR-8 (category 1) and the design findings CR-9 and CR-10 are resolved. IR-008's new modules follow their owners: the archive checks live under `docker/wsl`, and the Windows card fallback is presentation-only. The changed source files are all small; the largest is `ExtensionCard.vue` at 245 lines. Test Plan And Placement: `N/A — no test catalog` (`TESTING.md` has none). Earlier: CRR-004 scored 10 / 10. CRR-003 reopened category 1 with CR-6 and CR-7; both are resolved and verified, so it returns to 10. Every other category carries from CRR-002, because IR-007 touches none of their checks. Earlier: CRR-002 scored 10 / 10. Round 1 (CRR-001) scored 9.1 and failed. Categories 2, 3, 4, 8, 9 and 11 carry from CRR-001.

## Findings

CRR-017 status: **Pass, 9.95.** O-1 is resolved. One Low is open: CR-21, category 11, the test plan's group record.

### Round 16 resolution and findings (CRR-017)

**O-1 resolved** (`5681b3c4d7`, SR-031 as corrected at `f34dbbd224`):
- `PortConflictDetails.vue` takes an optional `buttonLabel`. With it, the block shows the new `server.conflict.guidanceWindows`, in en and zh-CN, worded as in the design.
- `WindowsSetup.vue` passes `windowsSetup.notAnswering.restart` (Restart AutoByteus), and `WindowsFirstStartView.vue` passes `windowsFirstStart.tryAgain` (Try again). `ServerLoading.vue` passes nothing, so Mac and Linux keep `server.conflict.guidance`.
- **Tests:**
  - `WindowsSetup.spec.ts` checks that each Windows screen names its own button text, in en and zh-CN, and never says "Restart Server";
  - `PortConflictPresentation.spec.ts` checks that Mac and Linux are unchanged.
  - IMP-176 renders it in en and zh-CN.

**Merge:** correct where the two sides meet.
- **Whole-tree checks:** both type gates are at their baselines (IMP-177, IMP-178). Integrated cycles find no new pair. The catalog check reports "3588 test files in 65 groups … OK" (IMP-180).
- **Resolved and moved tests:** IMP-181 and IMP-182, then the whole suites: web 7236 passed / 3 skipped, Electron 688.
- **This ticket's tests whose base changed:** the devkit tests, 117/117 (IMP-188).
- **Incoming tests that exercise ticket code:** IMP-181, IMP-182, IMP-186.
- **Stands:** the starter and WSL tests, because nothing under `autobyteus-server-ts/docker` changed.

**The test-only fix** (`01057df23e`): `fileExplorerReopen.spec.ts`'s fake store gains `sharesThisComputersFiles`. That spec had been failing since IR-005 (`cd982944b9`).
- **Earlier review gap (mine):** IR-005 added a property to a store that many tests fake. I accepted the hand-picked test runs without asking for a search of those fakes. Neither review nor API/E2E caught it until the whole suite ran.

#### CR-21 — Low — category 11 — a changed test sits in a group the Test Impact Plan did not pick

- **What:** `autobyteus-web/components/server/__tests__/PortConflictPresentation.spec.ts` changed in `5681b3c4d7`. It belongs to the catalog group `settings` (folder line `autobyteus-web/components/server/`, `TEST-CATALOG.md:925`). The handoff's Picked groups do not include `settings`, even though `ServerLoading.vue`, in that folder, renders the changed `PortConflictDetails`.
- **Consequence:** small. The test was run, through the widened whole web suite (IMP-184), and it passes. What is wrong is the plan record, not the coverage.
- **Required action (Local Fix, implementation):** add `settings` to IR-014's Picked groups, with that reason, citing IMP-184. This can go with the next implementation or delivery document update.

**Test Plan And Placement:**

| Check | Result |
| --- | --- |
| Tests changed outside the picked groups | `PortConflictPresentation.spec.ts`, in group `settings` → CR-21 |
| Moved or added tests: folder and name | Pass. The six Windows specs sit under `desktop-shell/`. `nativeFolderConsumers` and `ChatWorkspaceMenu.nativeFolder` sit under `workspaces/`, `ExtensionsManager` under `extensions/`, `fileExplorerReopen` under `file-explorer/`. Each name says what it proves. `npm-before.spec.ts` is removed with its module. |
| Catalog entries and check | Pass. Three folder lines were added, and `desktop-shell` names the Windows node and its screens. `check:test-catalog` reports OK (IMP-180). |

CRR-015 status: **CR-19 and CR-20 are resolved and verified at `ce37ed5c8e`.** Every finding (CR-1…CR-20) is resolved in the code. The PC proof is next.

### Round 15 resolution (CRR-015)

**CR-19 resolved** (`8f9cc05d04`, `ce37ed5c8e`):
- **One protected rule:** `findPortConflict()` (`baseServerManager.ts:393-400`) now decides "port busy", both for the preflight and for the diagnosis after an early exit (`:389-391`).
- **Mac and Linux:** the base version is the old bind check plus owner inspection, moved unchanged, so the same result is kept.
- **Windows:** `WindowsServerManager.findPortConflict` (`windowsServerManager.ts:89-97`) is the listener read. `waitForPortToBeFree` (`:99-104`) uses it. So the start path and the diagnosis follow the same DS-B2 step 0 rule.
- **The result:** a node that exits before health keeps its own error, unless a Windows program outside WSL listens on the port. A stop during the diagnosis raises nothing late, because `settleStartupError` is guarded by the generation.
- **Tests** in `WindowsServerManagerPortCheck.spec.ts:126-130` and onward:
  - nothing listening, only WSL's relay listening, or a failed `netstat` read keeps the original error;
  - a Windows owner is named;
  - a stop during the diagnosis.
- **Results:** IMP-163 is red (4 failed); IMP-165 (214/214) and IMP-172 (11/11) are green. IMP-164 only added `run` to the shutdown spec's fake host.

**CR-20 resolved** (`0a0ad3e5bd`):
- `WindowsSetup` passes its port conflict to `WindowsFirstStartView`. Under a failed start step, the view shows the existing `server.conflict.summary` and `PortConflictDetails` (`WindowsFirstStartView.vue:24-27`). There is no new copy.
- **Results:** IMP-166 is red; IMP-167 is green. IMP-168 renders it in en and zh-CN, and other failures are unchanged.

**Delta checks:**
- **Sizes:** all files are under 500 lines (`baseServerManager.ts` 461, `windowsServerManager.ts` 239, `WindowsFirstStartView.vue` 166).
- **Gates:** IMP-170 finds no new folder pair, and the guards pass. IMP-171 web specs pass 45/45. IMP-173 (type gate) is at its baseline.
- **Test Plan And Placement:** `N/A — no test catalog`.

CRR-014 status: **Fail, 9.8.**
- **Resolved in the code:** CR-17 and CR-18.
- **New findings:**
  - **CR-19:** Medium, category 1. When a WSL node exits before it is healthy, the base class's diagnosis still runs the Windows-side bind check. An implementation `Local Fix`, plus an earlier review gap.
  - **CR-20:** Low, category 1. On a first install, a port refusal does not show the owners. An implementation `Local Fix`.

### Round 14 resolution and findings (CRR-014)

**CR-17 resolved in the start path** (`67f8b88dfc`, `2035660702`), against DS-B2 step 0:
- **The override:** `WindowsServerManager.waitForPortToBeFree` (`windowsServerManager.ts:87-99`) replaces the base class's exclusive bind with a single read of the Windows listeners. That read is `readWindowsPortHolders` (`windowsPortHolder.ts:25-38`). The start is refused only for a listener outside WSL, as a `PortConflictError` with `inspection: 'available'`. A failed read finds nothing, and the Linux decides. The check runs on every start path: the first opening, Restart Server, Restart AutoByteus and `restart-wsl`.
- **How the read works:**
  - A listening row is recognized by its fields (`:<port>`, a foreign address of `0.0.0.0:0` or `[::]:0`, and a non-zero pid), never by the localized state word.
  - The image name comes from the first CSV field of `tasklist`. If no image can be read, the holder counts as foreign, named by its pid only.
  - Each read has a 5 s limit, and it runs `System32` executables by absolute path (`wslHost.ts:38-47`).
- **Dependencies:** the module imports only a type from `types/serverStatus` and a type from `wslHost`, so nothing from `electron/server`, as SR-030 requires.
- **Tests:**
  - parser: `windowsPortHolder.spec.ts`;
  - start paths: `WindowsServerManagerPortCheck.spec.ts`, 6 cases.
  - IMP-145 is red; IMP-147 and IMP-156 (210/210) are green.

**CR-18 resolved** (`67f8b88dfc`), against DS-B12:
- **The bound:** on WSL it is 300 s (`starter-paths.mjs:28-29`); Docker keeps 30 s.
- **The note:** `WindowsSetup.vue` adds one note line.
  - During `restart-wsl` it always shows `restartingWslNote`.
  - During any other start or restart it shows `takingLonger`, but only once `startup-delayed` has reported a message. `serverStatusManager.ts:32-34` is the only STARTING/RESTARTING emit that carries a message (`serverStore.ts:325-327`).
  - The en and zh-CN copy matches DS-B12.
- **Tests and rendering:** IMP-149 and IMP-150 are red; IMP-151 is green (22/22 and 41/41). IMP-152 and IMP-155 render it in headless Chrome.

**My view on the implementer's question 1** (`PortConflictDetails.vue`): accepted.
- DS-B2 step 0 already promises the owners on Windows. The Windows app's own window renders `WindowsSetup` instead of `ServerLoading`'s markup (`ServerLoading.vue:2`), so the owners could never appear there.
- Moving the existing owner list and guidance into `components/common` gives that block one owner, used by both screens, with no new copy.
- The `common` placement avoids the reciprocal folder pair that IMP-159 caught.
- On Mac and Linux, `ServerLoading` shows the same markup and keys as before.

#### CR-19 — Medium — category 1 — when the node exits before health, the base's diagnosis still binds on the Windows side and can replace the real error with a port conflict that does not exist (UC-B3/B12, AC-B5/B9, DS-B2 step 0)

- **Scenario:** supported. After the mirrored switch, a start fails before health. The VM stays up in the state CR-17 measured, where Windows refuses its own bind of 42817. Example causes:
  - DS-B12's own residual: the 300 s bound ends and the server's bind fails;
  - any server failure at startup.
- **Forward path (Read):**
  - The held process exits, and the exit handler sees `closedBeforeHealth` (`baseServerManager.ts:376-381`). It calls `diagnoseExitedStartup` (`:389-395`).
  - That runs `assertBackendPortAvailable`, the same exclusive Windows bind that CR-17 found refused. On `EADDRINUSE`, it replaces the real error with `PortConflictError(inspectPortOwner(...))`.
  - `inspectPortOwner` returns no owners on win32 (`portOwnerInspector.ts:20`).
  - The real error is lost. That could be the platform-fatal message or the WSL detail.
  - The screen then shows "port 42817 is in use", says the owners are unavailable, and gives the guidance for a port conflict, which this round's new `WindowsSetup` conflict block now displays.
- **Why this ticket:** DS-B2 step 0 says that on Windows a WSL node's port is busy only when a Windows program outside WSL listens on it, "for every start path". The diagnosis is a second place in the start path that decides "port busy", and it was not covered.
  - The three calls to `assertBackendPortAvailable` are the preflight (now overridden), this diagnosis, and `e2eLaunchPreflight.ts` (test profile only; see Residual Risks).
- **Earlier review gap (mine):** CRR-013 named only the preflight, not every caller of the same host check in that file.
- **Required action (Local Fix):**
  - On Windows, the diagnosis after an early exit must follow the same rule: report a port conflict only when `readWindowsPortHolders` finds a holder outside WSL, with those owners; otherwise keep the original error.
  - Mac and Linux keep the base class's diagnosis.
  - Add a manager test where the host bind is refused, the held process exits before health, and the original error is kept.

#### CR-20 — Low — category 1 — on a first install, a port refusal shows "Your AutoByteus didn't start." without the owners (DS-B2 step 0; the implementer's question 2)

- **Scenario:** a supported but rare edge case: a first install while a Windows program holds 42817.
- **What happens:** `first` stays true while drives are offered (`WindowsSetup.vue:60-64`). So `WindowsFirstStartView` shows the generic `START_FAILED` line, and the error detail can be copied ("Backend port 42817 is in use"), but no owners are shown.
- **A correction to the handoff:** the BIOS hint is added only for a Hyper-V error (`WindowsFirstStartView.vue:138`), not for a port refusal.
- **Required action (Local Fix, existing copy only):** when the server's diagnostic is a `port-conflict`, show `PortConflictDetails` at the start step. Its copy already exists.

**Re-audit notes** (structural checks for this delta):
- **Ownership and spine:** the Windows "port busy" decision has one owner (the manager's override, through `windowsPortHolder`). CR-19 is the remaining second place that decides it.
- **Dependencies:** IMP-159 caught and fixed a new folder pair, and the final gates pass with no new pair. The four earlier group dispositions stand.
- **Interface:** `WindowsServices.host` adds `run`. `PortConflictDiagnostic` is reused, as AR-025 asks.
- **Sizes:** all files are under 500 lines. `windowsServerManager.ts` is about 234 lines, and `electronApplication.ts` is unchanged at 500 non-empty lines.
- **Checks rerun by impact:** IMP-156 (Electron 210/210), IMP-151 (starter 41/41), setup and server component specs 43/43, both type gates at their baselines, and the guards.
- **Test Plan And Placement:** `N/A — no test catalog`.

CRR-013 status: **two new findings from API-REV-009, both `Design Impact`.**
- **CR-17:** High, category 1, with an earlier review gap.
- **CR-18:** Medium, category 1.
- CR-15 and CR-16 are proven on the PC. AC-B11 is proven on the final commit.

### Round 13 failure origin (CRR-013)

#### CR-17 — High — category 1 — the desktop's Windows-side port check blocks a WSL node's restart after the mirrored switch (F-792-B5-restart; UC-B3/B12, AC-B5, DS-B5/B12)

- **Scenario:** supported and normal. After Phone Setup's switch, the user restarts the server from Settings → Server Status & Logs → Restart Server.
- **Observed (Measured):**
  - 5 of 5 times, 11 to 16 s after the click, the screen shows "AutoByteus isn't responding" and "Backend port 42817 is in use", and the starter is never launched.
  - `B-REPRO-009-guest-bind.log` shows the state at that point:
    - an exclusive Windows bind of `127.0.0.1:42817` fails with `EADDRINUSE`;
    - a Linux listener on `0.0.0.0:42817` starts, and Windows reaches it on `127.0.0.1`.
  - `B-NET-009-held.log`: while the VM stays up, the refusal lasts the whole 8 minutes observed, with no excluded port range and no TCP entry on either side. It clears once the VM shuts down.
  - Restart Server in NAT works (7 s). After a fresh mirrored boot, the failure was not seen.
- **Origin (Read):**
  - `BaseServerManager.startAttempt` (`baseServerManager.ts:131`) calls `waitForPortToBeFree` (`:76-81`, 5 s on win32), which calls `waitForBackendPort`.
  - `waitForBackendPort` (`backendPortAvailability.ts:9-16`) binds `127.0.0.1` and `0.0.0.0` exclusively on Windows. `WindowsServerManager` does not override it.
  - This check was written for a server that runs on the host. For a WSL node, the port's real owner is the Linux. The starter already checks the right thing there, with a bind probe in the guest bounded at 150 s (CR-15).
  - In mirrored mode, after the switch, Windows refuses the host bind even though the guest can bind and serve. So the host check is the one thing that stops the restart.
  - The design does not say which check, if any, the desktop should run on Windows for a WSL node.
- **Why Windows keeps refusing:** not established. Two probes on spare ports did not reproduce it.
- **Earlier review gap (mine):**
  - In CR-15 (CRR-011) I wrote "Electron's host-side preflight cannot see this". That was an unmeasured claim about the OS, and the PC shows the opposite: it sees a conflict that does not exist.
  - In CRR-012 I did not trace Restart Server for a mirrored node through the base class's preflight.
  - The path itself could be read in the source; the OS behavior could not.
- **Ticket scope:** this ticket (AC-B5 Restart in the mirrored path of AC-B15).
- **Hold for Evidence:**
  - (a) Whether a cold app open, while another program keeps the VM up (for example Docker Desktop), hits the same refusal. It runs the same check; this is inferred, not run.
  - (b) Whether a Windows program that really holds 42817 can be told apart from a refusal caused by the VM. One sign seen so far: no Windows TCP entry and no excluded range.
- **Required action (Design Impact):**
  - Decide what the desktop checks on Windows before it starts a WSL node, in NAT and in mirrored mode.
  - Keep the busy-port protection. In mirrored mode a Windows program on the port also blocks the guest bind, which the starter's wait and the server's own error already report.
  - Add a test of the Windows manager's start-path preflight.
  - API/E2E then rechecks Restart Server after the switch, and Restart AutoByteus while the VM is held up.

#### CR-18 — Medium — category 1 — `closeAllConnections()` leaves the window's WebSockets open, so each switch waits about 120 s, and the Windows screen shows no slow-start notice (F-792-B15-ws; AC-B15, DS-B12 part 1)

- **Scenario:** supported and normal. This is the NAT → mirrored switch through Phone Setup. The switch still completes.
- **Observed (Measured):**
  - `B-REPRO-009-electron-websocket.log`, an isolated probe on Electron 42.11.16: `session.defaultSession.closeAllConnections()` closes idle HTTP sockets but leaves an open renderer WebSocket open (`readyState 1` after 4 s).
  - On the PC, the node closes those connections itself at stop, which leaves the relay's `TIME_WAIT` on the port.
  - Every switch therefore bound after 119 to 120 s, 5 of 5 times, inside the starter's 150 s bound. Against P-36's 110 to 124 s of `TIME_WAIT`, the margin is about 26 to 30 s.
  - During that wait, the screen showed only "Restarting WSL and AutoByteus…".
- **Origin:**
  - **WebSockets:** DS-B12 part 1 assumes that `closeAllConnections()` closes "the window's requests and WebSockets". That premise is false for WebSockets.
  - **The test** (`WindowsServerManagerShutdown.spec.ts`) mocks `closeAllConnections`, so it could not catch this. Not reasonably detectable in source review.
  - **The missing notice:** DS-B12 says the existing slow-start notice is shown. But for the Windows app's own window, `ServerLoading.vue:2` renders `WindowsSetup` instead of its own markup, and `WindowsSetup.vue` shows only the restarting text (`:63`). It never shows `serverStore.connectionMessage`. This is a design premise about existing UI that does not hold.
- **Ticket scope:** this ticket (AC-B15).
- **Required action (Design Impact):**
  - Decide how the desktop closes the window's WebSockets from its own side before `--stop`, or accept the wait.
  - Decide what the Windows screen shows during it, reusing existing text where possible.
  - Prove the chosen close with a real Electron WebSocket, not a mock.

CRR-012 status: **CR-15 and CR-16 are resolved and verified at `5f2444b299`.** Every finding (CR-1…CR-16) is resolved in the code. The PC proof is next.

### Round 12 resolution (CRR-012)

**CR-15 resolved** (`27ec7fa98d`, `74d61e8c97`, `5f2444b299`), against DS-B12 "The node's port across a stop", parts 1 and 2. The design premise is now measured (P-36, Hold items (a) to (d)).

- **Part 2, the starter** (`server-process.mjs:78-86`, `server-supervisor.mjs:103-127`, `starter-paths.mjs:28-29`):
  - **The check:** `probeServerBind` does `listen` and then `close` on the server's own host and port. That host is `AUTOBYTEUS_BIND_HOST`, as `node-starter.mjs:130` passes it. Node gives the probe the same bind options as the server, so the probe and the real bind have the same outcome.
  - **Retries:** only `EADDRINUSE` retries, every 250 s, with a `server-port-busy` log every 5 s. Any other error ends the wait, and the server then reports that error itself.
  - **No timeout counts as "free".** CR-14's connect probe is gone.
  - **The bound:** 150 s when `AUTOBYTEUS_WSL_NETWORKING` is set, which the start script exports before `exec`. It covers P-36's 110 to 124 s of `TIME_WAIT`. Docker keeps 30 s.
  - **When the bound runs out:** it logs `server-port-still-in-use` and starts the real server.
  - **During a stop:** the wait ends, and `start` refuses to launch, because the `#closed` check now comes after the wait.
- **Part 1, the desktop** (`windowsServerManager.ts:40-65, 186-216`):
  - **One owner:** `WindowsServerManager` owns a single keep-alive `http.Agent`.
  - **Every main-process client goes through that agent:**
    - the health checks (`BaseServerManager` → `HealthChecker.request`);
    - the preflight (`prepareStart`);
    - the status diagnostics (`serverStatusManager.ts`);
    - C1 (`fetchEmbedded`, with `proxy: false` and no redirects);
    - the private-network proxy's polling of the embedded node, on Windows only (`electronApplication.ts:503-507` → `privateNetworkProxy.ts:112-119`).
  - **Mac and Linux:** they pass no agent and keep global `fetch`.
  - **Releasing the connections:** `releaseConnections` destroys the agent's sockets and calls `closeAllConnections()` on both Chromium sessions (the default one and `NODE_REQUEST_PARTITION`). It does this before `--stop` and again in a `finally`. This applies on every path: Quit, Restart, `restart-wsl`, and stopping a previous healthy instance.
  - **The close comes from the desktop's side.** There is no `Connection: close`, as P-36 requires.
  - **A session that fails to drain** is logged and does not block the stop.
- **Tests:**
  - starter (IMP-133, 41/41): a real held port that frees, one held until the deadline, shutdown during the wait, a non-`EADDRINUSE` error, the exact address with close-before-resolve, and the WSL bound;
  - Electron `WindowsServerConnections.spec.ts`: on real loopback HTTP, preflight, health, C1 and private-network polling share one socket, with no global `fetch`; the sockets are drained before `--stop` and again after a poll made during it;
  - Electron `WindowsServerManagerShutdown.spec.ts`: drain order on all four paths.
  - Red before the fix: IMP-132, IMP-134 and IMP-138. Green: IMP-139, 63/63 in the 8 affected suites.

**CR-16 resolved** (`74d61e8c97`), against DS-B5 "A hold already ended":
- **Tracking:** `holdNeedsStop` is set when a hold is launched (`windowsServerManager.ts:94`).
- **Stopping without a process:** when there is no `serverProcess` but a hold still needs its stop, the `stopServer` override (`:170-175`) cancels a pending startup and runs `stopDistribution(null)`. That sends `--stop` and does not wait for the child that has already exited.
- **Deduplication:** `distributionStop ??=` (`:177-182`) shares one stop between concurrent calls, and its `finally` clears both fields.
- **Never launched:** if nothing was launched, the base path makes no call.
- **Forcing:** only a failed `--stop` leads to `terminate`.
- **Tests:**
  - never launched: no calls and no drain;
  - an exit before health, and an exit after health: one stop exactly, with three concurrent or repeated calls;
  - a failed residual stop: force once.
  - IMP-134 is red, IMP-139 green.

**Re-audit notes** (structural checks rerun for this delta):
- **Data and transport ownership:** one owner of the node transport on Windows (the manager's agent), reached through `requestHealth` and `fetchEmbedded`; no second pool. The starter alone owns the bound (`STARTER_LIMITS`, per SR-027).
- **Dependencies:** the new edge `server/windowsServerManager → privateNetwork/nodeRequestFetch` (`NODE_REQUEST_PARTITION`) is the one DS-B12 names. IMP-142 finds no new reciprocal pair, and the four earlier group dispositions stand.
- **Interfaces:**
  - `EmbeddedNetworkNode.fetch` is optional and Windows-only.
  - `HealthChecker.request` keeps the old axios behaviour when no agent is given.
  - A non-JSON body from `fetchEmbedded` still reaches the callers' existing `null` paths: `privateNetworkProxy.ts:136-137` and `nodeUpdateClient.ts:57, 72`.
  - The `as WindowsServerManager` narrowing at `electronApplication.ts:506` follows the existing guarded pattern at `:326`.
- **Sizes** (non-empty lines):
  - `electronApplication.ts` is at 500. It was 496 at `5f383d77fd`, and 497 on the target. That is at the limit but not over it (Residual Risks).
  - `windowsServerManager.ts` is 218 lines.
  - `baseServerManager.ts` is 420 non-empty lines.
- **Checks rerun by impact:**
  - The starter has not changed since IMP-133 ran at `27ec7fa98d`.
  - IMP-139 covers each Electron file changed after IMP-135.
  - Type gates: IMP-140 (web, 0 production errors, test baseline unchanged) and IMP-143 (server, 0 production errors).
- **Test Plan And Placement:** `N/A — no test catalog`.
- **Candidates rejected:**
  - `closeAllConnections()` on the default session also drops connections to other nodes. DS-B12 approves this explicitly: other requests fail once and retry.
  - The env-derived `portFreeMs` is read at module load, as SR-027 names `starter-paths.mjs` its owner.

CRR-011 status: **two new findings from API-REV-008.**
- **CR-15 (High, category 1):** `Design Impact`, together with an earlier review gap: CR-14's own prescription.
- **CR-16 (High, category 1):** an implementation `Local Fix`, together with an earlier review gap.
- CR-12 and CR-13 are proven on the PC. CR-14's bound stands, but the meaning it gives to the timeout is superseded by CR-15.

### Round 11 failure origin (CRR-011)

#### CR-15 — High — category 1 — the starter treats an unanswered loopback SYN as a free port, and in mirrored mode that is the moment the guest cannot bind (F-792-B15-bind; UC-B12/B3, AC-B15/B5, DS-B12/B2)

- **Scenario:** supported and normal. The user follows Phone Setup's two steps, then confirms Restart WSL and AutoByteus, which is DS-B12's own trigger. A quit followed by a reopen within about two minutes is also an ordinary use (the cold case).
- **Observed (Measured):**
  - `B-NET-008-start.log:72-80`: the new server starts at 17:52:45, seven seconds after the old one exited. At 17:52:50 its bind fails: `EADDRINUSE 0.0.0.0:42817`. The guest has no listener (`:65`).
  - On Windows (`:58`, `:86-88`), port 42817 still has three kinds of entries:
    - six `CLOSE_WAIT` sockets, held by the test AutoByteus process itself (owner 5980) and connected to 42817;
    - six `FIN_WAIT_2` sockets whose local port is 42817 (owner 7320, the exited NAT relay);
    - eight `TIME_WAIT` sockets.
  - `B-NET-008-retry.log:12-14, 35`: the same entries are there 57 s later, and the retry fails the same way.
  - `B-NET-008-cold.log:4, 22`: a cold open with only six `TIME_WAIT` entries on local 42817 still fails.
  - `B-NET-008-clear.log:4, 13, 24`: with zero entries, the same copy is ready in 8.695 s and listens on `0.0.0.0:42817`.
- **Why API-REV-007's transition passed and this one fails:**
  - `B-NET-007-wifi.log:160-190`: the old server exited at 16:25:46. The starter then held `SYN-SENT … → 127.0.0.1:42817` until about 16:27:59; that is CR-14's roughly 127 s hang. After it, the server bound and was healthy by 16:28:12.
  - That hang outlasted the Windows-side entries, about 2 minutes, close to Windows' default `TIME_WAIT`.
  - CR-14 made `portInUse` give up after 1 s and return `false` (`server-process.mjs:78-85`). So `#waitForFreePort` (`server-supervisor.mjs:103-111`) now passes at once, and the server binds while the entries are still there.
  - In both runs, the guest's SYN went unanswered exactly while Windows still held port 42817. That unanswered SYN is not proof of a free port.
- **Origin:**
  - **A design premise that was not checked:** DS-B12 and DS-B2 assume the configured port is free in the guest once the old server has exited. In mirrored mode the guest shares the port with Windows, and Windows' leftover entries on 42817 block the guest's bind. The evidence shows the correlation; the exact OS rule is not isolated (Hold below).
  - **Earlier review gap (mine):** CR-14's required action said "an unanswered SYN means no listener, so the timeout resolves `false`". My own Hold in CR-14 recorded that this was unmeasured. I should have held that premise instead of prescribing it. The timeout turned a slow transition that succeeded into one that fails.
  - **Electron's part:** the `CLOSE_WAIT` sockets belong to AutoByteus itself. While it keeps them open, the relay's `FIN_WAIT_2` sockets stay. Six is Chromium's per-host connection limit, which suggests the renderer's pooled or WebSocket connections to the old node (Hold below).
  - Electron's host-side preflight cannot see this. `waitForBackendPort` binds on Windows (`backendPortAvailability.ts:9-16`), and the guest bind is a separate namespace in mirrored mode.
- **Ticket scope:** this ticket (AC-B15 and AC-B5 in the mirrored path).
- **Hold for Evidence (the design should measure these before choosing a mechanism):**
  - (a) Whether a bind probe of the guest's real bind address (`AUTOBYTEUS_BIND_HOST:port`) fails while those Windows entries exist. If so, it is the right free-port check: it tests the operation that has to succeed, unlike a connect.
  - (b) Whether closing Electron's own connections to the node before a restart clears the `CLOSE_WAIT` / `FIN_WAIT_2` pairs. One candidate is the session's `closeAllConnections()`; the owner is the place that starts the restart.
  - (c) How long the `TIME_WAIT` entries last on the PC, which sets the bound. The present `portFreeMs` of 30 s is shorter than the roughly 120 s observed.
  - (d) Whether a quick reopen after a healthy mirrored quit fails the same way.
- **Required action (Design Impact, Solution Designer):**
  - Decide what "port free" means for a mirrored guest, who owns the check, its bound, and the message shown while waiting.
  - Keep the configured port, the access rules, busy-port protection and bounded waits, as API/E2E asks.
  - A timeout must not mean "free" unless that premise is measured.
  - Decide whether Electron must release its own connections before a restart.
  - Add a starter test for the chosen check, and an API/E2E recheck of: the transition, the retry, a quick reopen, and a reopen from clean.

#### CR-16 — High — category 1 — once the held WSL child has exited, quit requests no cleanup, so the desktop and WSL keep running (F-792-B6-error; UC-B3, AC-B6, DS-B5)

- **Scenario:** supported and normal. The server fails to start (here, CR-15), the user sees "AutoByteus isn't responding" and closes the window. DS-B5 says a quit stops the desktop and WSL.
- **Observed (Measured):** `B-NET-008-reopen.log` and `B-NET-008-errquit.log` show the same result twice: the app exits 0, but the guest is still `Running` 34 s later, with supervisord, Xvnc, dbus and copyq alive. `B-NET-008-probe.log:38-41` isolates it in the Electron fixture:
  - a healthy server: the calls are `port, hold, stop`;
  - exit 1 before health: the calls are `port, hold`, with no stop and no terminate;
  - a server that was never launched: no calls.
- **Origin (Read):**
  - `baseServerManager.ts:372-375`: the exit handler clears `serverProcess` when the held child exits.
  - `stopServer()` then returns at `:171` (`if (!proc) return Promise.resolve()`), so `WindowsServerManager.stopProcess` / `stopDistribution` (`windowsServerManager.ts:148-167`) never sends `--stop`.
  - The desktop does not depend on the held child: `autobyteus-wsl-start` runs supervisord as a daemon before it `exec`s the starter. When the starter exits, the desktop keeps running.
  - The same gap applies whenever the held child exits on its own, not only before health.
  - The offered Restart AutoByteus recovers this, because `--start` first runs `stop_desktop` and `end_user_session` itself. Quit does not.
- **Ticket scope:** this ticket (AC-B6).
- **Earlier review gap:** yes. I checked DS-B5's quit only on the healthy path, never "the held child already exited, then quit". The early return at `:171`, combined with the Windows desktop's independent life, was visible in the source.
- **Required action (Local Fix, implementation):**
  - `WindowsServerManager` must request `--stop` on `stopServer()` whenever it has launched a hold whose cleanup has not been requested, even if the held child has already exited. That condition is owned by the Windows manager, not by the general `serverProcess` field.
  - Keep three things as they are:
    - a server that was never launched makes no calls;
    - a healthy shutdown is never forced;
    - an exited child needs no `waitForChildExit`.
  - If `--stop` fails, the forced path applies.
  - Make the probe's three cases (never launched, healthy, exit before health) a durable test, adding a case for an exit after health.

CRR-010 status: **CR-12, CR-13 and CR-14 are resolved and verified at `f5e0ffba17`.** Every finding (CR-1…CR-14) is resolved in the code. The PC proof is next.

### Round 10 resolution (CRR-010)

**CR-12 resolved** (`3f36881ffa`), against DS-B5 step 1:
- **New step:** `end_user_session` (`autobyteus-wsl-start:27-37`) lists `pgrep -l -U 1000`, prints it, sends `pkill -TERM -U 1000`, waits up to 5 s, then sends `pkill -KILL -U 1000`. It selects by uid only, with no path or name as the target, so it is AR-019-safe.
- **Order:** `stop_node` runs the starter first, then `stop_desktop`, then `end_user_session`.
- **A starter that does not stop:** the starter loop now returns 1 when it runs its full 130 s (`:51`). `--stop` then exits non-zero without sweeping, and Electron takes the forced path (DS-B5 step 3).
- **At start:** `--start` runs `stop_desktop` and then `end_user_session` before anything else (`:175-176`), so no session accumulates.
- **Logging:** `windowsServerManager.ts:153-154` logs `--stop`'s report. A clean stop never calls `wsl --terminate`.
- **Tests:** `start.test.mjs:129-156` checks the order, KILL only for processes left after the grace, and the sweep at start but never on a short share call. IMP-112 is red, IMP-113 and IMP-115 green.

**CR-13 resolved** (`3f36881ffa`, `b760e354e7`, `487b474358`, `ec3edef201`, `f5e0ffba17`), against DS-B2 and DS-B3a:
- **Mount point (`prepare_home_share`, `autobyteus-wsl-start:93-111`):** only the script makes it, and it always acts on the name, never through it.
  - A root-owned, `0755`, empty folder is used as it is.
  - Another owner's empty folder is removed with `rmdir`, which fails on a link.
  - Anything else (a link, a file, a non-empty folder) is renamed aside with `mv -nT`, which renames the name. The script then checks the name is gone, so a no-clobber collision cannot pass, and reports `movedAside` as JSON.
  - Then `mkdir -m 0755` as root.
  - A swap at any step fails closed: `rmdir` or `mkdir` fails, or the pinned check in `mount_home_share` refuses. Nothing is deleted.
- **Core** (gated by `AUTOBYTEUS_SHARED_ROOT_FROM_HOST`, read once in `computer-composition.ts`):
  - `ensureSharedRoot` no longer runs `mkdir` on a WSL node.
  - `missing` is `!hasHostMount`: `lstat` must show a real folder, and `/proc/self/mountinfo` field 5, unescaped, must equal the path exactly.
  - A missing root is not offered to computers (`presentSharedRoot`, `byName`, `byPath`), and `refuseNested` still reserves its location without consulting a planted link.
  - The flag reaches the server, because the starter spawns it with `...process.env` (`server-supervisor.mjs:58-59`).
  - Without the flag nothing changes, and `missing` is `false`.
- **Web:**
  - `sharedFoldersStore.rootFolder` carries the root's `missing`. The panel no longer hard-codes `missing: false`.
  - In the Windows own window, the row shows the Missing pill, "{path} · not shared right now" and the Restart help in en and zh-CN, as in DS-B3a. It offers no access choice, and drops the "put files here" hint and the menu note.
  - `ComputerDialogs` offers no missing folder, and hides the empty fieldset.
  - An older server without the field reads as present.
- **Tests:**
  - script: a planted link, a file, a non-empty folder, an empty `vncuser` folder, a move-aside collision, and a failed drvfs mount (`start.test.mjs:245-330`);
  - core: no `mkdir` anywhere in the flow; a plain folder, partial mount matches, a link with a matching mount record; unchanged without the flag (`shared-folders.test.ts:65-105`);
  - web: `SharedRoot.spec.ts`.
  - Results: core 79/79, web 61/61; IMP-114 and IMP-119 are red before the fix.
- **Rendered:** IMP-126 shows the missing and restored states in en and zh, and New computer.

**CR-14 resolved** (`3f36881ffa`):
- `portInUse` (`server-process.mjs:82`) has a 1 s `setTimeout` that destroys the socket and resolves `false`, so `#waitForFreePort`'s 30 s bound holds.
- Test `server-supervisor.test.mjs:88` covers a loopback SYN that is never answered.

**Re-audit notes** (the structural checks for this delta):
- **Data contract:** `sharedRoot.missing` is additive and gated, with one writer (`view()`) and its readers (`computersClient` → store → row, panel, dialogs).
- **Ownership:** the mount point now has one owner (the script). The share's state is owned by the running Linux, read through `mountinfo`.
- **Dependencies:** IMP-129 finds no new reciprocal pair, and the four earlier group dispositions stand.
- **Sizes:** all files are under 500 lines. `shared-folders.ts` grows from 375 to 411; the start script is 222.
- **No compatibility branches:** the flag selects WSL behavior; it is not a version fallback.
- **Test Plan And Placement:** `N/A — no test catalog`.

CRR-009 status: **three new findings.**
- CR-12: High, category 1, an implementation `Local Fix`, plus a DS-B5 premise correction.
- CR-13: High, `Design Impact`.
- CR-14: Medium, category 1, an implementation `Local Fix`.

CR-1…CR-11 stay resolved; CR-8 and CR-11 are now proven on the real PC and runner.

### Round 9 failure origin (CRR-009)

#### CR-12 — High — category 1 — the desktop session's daemons outlive the stop and keep the Linux running after quit (F-792-B6-residual; UC-B3, UC-B5, REQ-B6, DS-B5)

- **Contract basis:** DS-B5's Quit: "After the last `wsl.exe` ends, WSL stops the Linux about 15 s later (P-23)." Also REQ-B6 ("Windows otherwise stops it after a minute"). The trigger is real: the last window is closed normally.
- **Observed (Measured):**
  - The quit is now clean: server exit 0, app exit 0, held process exit 0. CR-8 works.
  - But the distribution is still `Running` at +70 s (`B-PC-007-quit.log`), and +96 s after the 605 s idle quit (`B-PC-007-idle.log`).
  - The cold discriminator (`B-PC-007-cold.log`) quits from a Stopped start, with no guest session before or during the wait. Status is `Running` at +73 s. The only processes then are WSL's `init` and `Relay(6)`, and under `Relay(6)` three UID-1000 processes: `ssh-agent`, `gpg-agent` and `xiccd`. Every supervisord program had stopped (its log, 17:16:53-54), and no server listener remained.
  - After reopen and Restart, the same trio appeared once per start (`Relay(6)`, `Relay(818)`, `Relay(1431)`), so it accumulates while the Linux keeps running.
- **Origin: an implementation gap against a design premise that did not hold.** Established by elimination from the measured process tree, with the mechanism Read:
  - `ssh-agent` and `gpg-agent` are launched by `xfce4-session`, and `xiccd` comes from the desktop's autostart. They detach into their own sessions.
  - `stop_desktop` sends SIGTERM to supervisord, which stops its programs' own processes only. Its configuration has no `stopasgroup`, and that would not reach a detached session anyway.
  - So these daemons stay alive under the held session's relay `Relay(6)`, and while any process of a session lives, WSL keeps the distribution running.
  - P-23 (the Linux stops about 18 s after the last session) was measured with no desktop, and P-28 measured only the held exit (3.1 s). Neither checked the Linux's state after a desktop ran.
- **Earlier review gap:** not reasonably detectable in source review. The daemons come from the base image's desktop session at runtime, and DS-B5 relies on P-23.
- **Required action:** a Local Fix, with the Solution Designer correcting DS-B5's premise in the same handoff.
  - After the starter and supervisord have exited, `--stop` ends every remaining UID-1000 process: SIGTERM, a short wait, then SIGKILL, selected by uid. This needs no path or link, so it is AR-019-safe.
  - `--start` does the same before it starts supervisord, so leftovers from a Linux that kept running do not accumulate.
  - Every UID-1000 process belongs to the node or its desktop, and REQ-B6 wants them all stopped at quit. Kept computers are stopped by the node's own shutdown first.
  - An alternative for the designer: `wsl --terminate` after a confirmed clean stop. That loses the distinction between the clean and the forced path in DS-B5 step 3.
  - Tests: `start.test.mjs` cases for the cleanup order (starter, desktop, remaining uid-1000 processes).
  - Proof: API/E2E's cold quit shows `Stopped` within about 20 s.

#### CR-13 — High — Design Impact — a failed AutoByteus-Shared mount is shown as "always shared", and the node's own `mkdir` can make the failure permanent (F-792-B3-display; UC-B13, REQ-B3, AC-B3, AC-B8, DS-B2:448)

- **Contract basis:** DS-B2:448 says a failed share's mount point is removed "so its Linux path does not exist and core's `presentPath` shows it missing". The AR-019 premise is that a `vncuser` program can plant links.
- **Observed (Measured, `B-PC-007-link.log`, `.png`):**
  - A `vncuser` link planted at the unmounted `/home/vncuser/AutoByteus-Shared` is refused at start and at Restart (`autobyteus-wsl-start:80`). Nothing is mounted through it, the marker is intact, the two explicit grants are mounted, and `app.log` records "Mount failed" twice. CR-1 holds.
  - But the Extensions card still shows "D:\AutoByteus-Shared · always shared" with its hint to put files there, and no missing state.
- **Origin: a design gap.** Read:
  - DS-B2's missing-state rule works only for added folders: `presentPath` → `missing` (`autobyteus-server-ts/src/computers/shared-folders.ts:99-104`).
  - The shared root carries no presence at all. `view()` returns `sharedRoot: { path, writable, canBeWritable }` (`:108`), and `SharedFolderRow.vue:22` always says "always shared" for it.
  - The start script's `{share, error}` line is only logged by the desktop.
- **Worse, from the same rule (Read; not reproduced):**
  - `view()` calls `ensureSharedRoot()` (`shared-folders.ts:96, 310-313`), which runs `mkdir(root, { recursive: true })` as the node's user, `vncuser`.
  - After any failed implicit mount where the mount point ends up absent, the next list read makes `/home/vncuser/AutoByteus-Shared` as `vncuser`. That happens either after a drvfs failure (the start script `rmdir`s its own folder, `:86`) or once a planted link is removed.
  - At every later start, `mount_home_share` then refuses it (`:83` requires `0:755` owned by root), so the share stays unmounted while the UI still says "always shared".
  - API/E2E's recovery (remove the link, then Restart) worked, but only because no list read fell between the two steps.
  - This is the 808 rule "the node makes AutoByteus-Shared when missing" (DS-018) meeting WSL's root-owned mount point.
- **Earlier review gap:** partial. CRR-002 verified CR-1's refusal but did not trace how a refused implicit share is shown, or the node's own `mkdir` at that path. The design states no behavior for it.
- **Required (Solution Designer, then implementation):** decide three things.
  - **Presence:** how the shared root reports a failed or absent mount on Windows nodes. For example, a `missing` state for `sharedRoot` from the actual mount, with the card's existing missing pill and no "put files here" hint.
  - **Who makes the mount point:** for example, no `mkdir` of the root by the node on a WSL node, with root making it at start.
  - **Recovery:** whether the start script may replace a `vncuser`-owned empty directory or a link at that path without following it, or whether the user is told to Restart. Keep AR-019: never follow a link, never mount through one.
  - Plus tests for the refused-link case and the drvfs-failure case.

#### CR-14 — Medium — category 1 — the starter's port-free check has no connect timeout, so an unanswered SYN delays a start by about two minutes (assessed from B-NET-007; UC-B15, DS-B12, DS-B2)

- **Contract basis:** the starter waits for the server port to be free for at most `portFreeMs` = 30 s (`starter-paths.mjs:29`, `server-supervisor.mjs:103-111`), then starts the server. UC-B15's mirrored mode is a supported scenario (DS-B12).
- **Observed (Measured, `B-NET-007-wifi.log`):**
  - During the setup card's change to mirrored networking, the starter (PID 6) held `SYN-SENT 127.0.0.1:48170 → 127.0.0.1:42817` at about 120 s, with no server running.
  - The server child appeared only after about 135 s. The whole transition took about 146 s.
- **Origin: a latent defect in the starter's existing `portInUse`, exposed by this ticket's mirrored WSL.** Read, plus that measurement:
  - `portInUse` (`server-process.mjs:78-84`) is `net.connect` with only `connect` and `error` handlers and no timeout.
  - A SYN that gets no answer is not refused; on the loopback in WSL's mirrored mode that is what this measurement shows. The promise then resolves only when the kernel gives up, about 127 s with the default `tcp_syn_retries`.
  - `#waitForFreePort` checks its 30 s deadline only between probes, so the bound is never enforced.
  - Docker and NAT starts get an immediate refusal, which is why NAT openings are 5-10 s.
- **Ticket scope:** this ticket. The code is older, but the delay arises only in the ticket's new mirrored-WSL path and blocks nothing outside it.
- **Hold:** whether every mirrored start is slow, or only this one right after `wsl --shutdown`, is not measured. The fix is right either way, because the 30 s bound is not enforced.
- **Earlier review gap:** no; the code is outside the reviewed diff.
- **Required action (Local Fix):**
  - Give `portInUse` a short connect timeout (for example 1 s). On the loopback, an unanswered SYN means no listener, so the timeout resolves `false`. Destroy the socket.
  - Add a starter test with a socket that never answers.
  - API/E2E then measures a mirrored opening.

CRR-008 status: **CR-11 is resolved at `7d064d3609`.** Every finding (CR-1…CR-11) is resolved in the code. The runtime proof of CR-9 and CR-11 is the next fresh build_only archive job.

### Round 8 resolution (CRR-008)

**CR-11 resolved** (`7d064d3609`):
- **The change:** only the disposable desktop check container (`check-archive.sh:51-53`) adds `--cap-add SYS_ADMIN --security-opt seccomp=unconfined`. That is the repository's Docker-node shape for this image (`docker/docker-compose.yml:7-10`), and its comment says it stands in for WSL's kernel user namespaces.
- **Unchanged:**
  - `--network none`, no published port, the tmpfs packages and `--rm`;
  - the static first container;
  - the sandbox: no `--no-sandbox` and no `CHROMIUM_NO_SANDBOX`;
  - every program, readiness, starter-PID and listener assertion.
- **No new path inside the start script:** the packages tmpfs is already a mount point, and the container has no `/mnt/[a-z]` mounts or X11 mount. The capability is root's in the container; the starter and Chromium run as `vncuser` through `setpriv`, which drops it.
- **Evidence:**
  - IMP-105 is red before the change and IMP-106 green after it. A Docker double shows the exact argv of each run: the options apply only to the desktop run, exit codes 0 and 29 propagate, only the size goes to stdout, and the image is removed.
  - IMP-108 shows both payloads byte-identical to `cee95ba020`, with no workflow, signing or other runtime diff.
- **Not proven here:** the real proof is a passing `Build and verify Windows Linux archive` job on a fresh build_only run (`TESTING.md` `f7edbbcc89`). If the runner still reports "No usable sandbox!", the next thing to check is the host's AppArmor user-namespace restriction on Ubuntu 24.04 and later, as seen from inside the container. That is a container option such as `--security-opt apparmor=unconfined` on this same disposable run, never a host setting or `--no-sandbox`; record it as a new failure for origin review.

CRR-007 status: **one new finding, CR-11 (High, category 11), an implementation `Local Fix`** in IR-008's archive-check environment. CR-1…CR-10 stay resolved in the code, but CR-9's runtime proof is blocked until the check runs.

### Round 7 failure origin (CRR-007)

#### CR-11 — High — category 11 — the archive check's container cannot give Chromium its sandbox, so the sign-in and listener check can never run (F-792-B14-CI; AC-B14, C-W1, DS-B2)

- **Contract basis:** C-W1 and AC-B14 as revised by SR-021: in a container from the joined archive, the desktop and server start as in DS-B2, a sign-in page opens through `open-vnc-browser-url.sh`, and only the server's own loopback listeners remain. The `TESTING.md` rule (`f7edbbcc89`) requires "the actual sandboxed browser to open the test page". The release gate (UC-B11) blocks every WSL upload until this check passes.
- **Observed (Measured, `B-CI-006-archive.log`):**
  - the joined image's six programs pass (l.1585);
  - readiness and the starter PID check pass;
  - Chromium reports `zygote_host_impl_linux.cc:130 No usable sandbox!` (l.1586);
  - no page-open signal arrives, and the 45 s `AbortSignal.timeout` in `check-sign-in.mjs:25` fires (l.1591, 1600-1601);
  - exit 1 (l.1609), so the listener check never runs and nothing is uploaded.
- **Origin: an implementation defect in the check environment, plus an earlier review gap.** Established by reading, with the CI measurement:
  - `check-archive.sh:50` starts the check container with Docker's default security profile: `--init --network none --mount … --shm-size --tmpfs`, and no capability or seccomp change.
  - `open-vnc-browser-url.sh` runs `xdg-open`, which starts `/usr/bin/chromium` with its default flags, so with its sandbox. Correct: the product must not run `--no-sandbox`.
  - Chromium's sandbox needs user namespaces, or a setuid helper. Docker's default seccomp profile refuses namespace creation to a process without `CAP_SYS_ADMIN`, and the image has no setuid helper. So "No usable sandbox!" is the expected result in this container, on any runner.
  - The repository documents this:
    - the comment in the base image's `start-chrome.sh` ("Chromium's own sandbox needs kernel features a default Docker container does not allow");
    - `autobyteus-server-ts/docs/modules/computers.md:185` ("a container without `SYS_ADMIN` cannot give it one");
    - the product's own Docker-node shape, which runs this image with `cap_add: SYS_ADMIN` and `seccomp=unconfined` (`docker/docker-compose.yml:7-10`, `docker/README.md:310-311`, and the Docker-node e2e tests).
  - The WSL runtime is different: WSL2's kernel gives the distribution user namespaces with no container profile. P-28 shows the same `open-vnc-browser-url.sh` opening Chromium (12 processes) as `vncuser` in the test Linux. So this is a gate failure, not evidence of a WSL runtime failure.
  - **Review gap:** CRR-006 counted "no added capabilities" in the check's favor without asking whether the image's sandboxed Chromium can start under Docker's default profile. The repository answers that in the places above.
- **Not reached:** no WSL runtime claim is affected. CR-9's program allowlist is proven (l.1585). The listener-owner assertion is still unproven on the real image.
- **Required action (Local Fix, implementation):**
  - Give the check container the kernel facility WSL gives the distribution, and that Chromium's sandbox needs: user namespaces. Use the repository's established Docker-node shape for this image (`--cap-add SYS_ADMIN --security-opt seccomp=unconfined`), or a narrower profile that is proven on the runner.
  - Keep `--network none`, no published port, the sandbox (no `--no-sandbox`, no `CHROMIUM_NO_SANDBOX`), and the program, readiness, starter-PID and listener assertions unchanged. No host security setting may change.
  - Comment in `check-archive.sh` why the flags are there (they stand in for WSL's kernel, not the product's Docker shape), and keep the 45 s wait reporting Chromium's error.
  - The proof is a passing `Build and verify Windows Linux archive` job on a fresh build_only run, per `TESTING.md`. The script tests cannot show it, and this is not to be retried on `cee95ba020`.

CRR-006 status: **CR-8, CR-9 and CR-10 are resolved and verified at `7f7b6d3d8d`.** Every finding (CR-1…CR-10) is resolved.

### Round 6 resolution (CRR-006)

**CR-8 resolved** (`0360d85b63`):
- **Fix:** `autobyteus-wsl-start:15` and `:28` now use `^[1-9][0-9]*$`.
- **Tests** (`start.test.mjs`):
  - a fixture with a fake `/proc/<pid>` (exe link, uid, cmdline) runs the real guard;
  - starters 6 and 192 get `TERM` and then the liveness probe, before the desktop (9 and 23);
  - `0`, `06` and `09` are refused;
  - a single-digit PID whose uid, cmdline or exe does not match is skipped, while the desktop still stops.
- **Evidence:** IMP-88 is red on the old regex and IMP-89 is green, 16/16.
- **Still to prove:** a real quit and a quit after ten idle minutes are for API/E2E on a fresh build.

**CR-9 resolved** (`cf81e6fcb2`), against the revised C-W1 and wall:
- **Generated config:** `desktop-programs.mjs generate` keeps exactly `dbus`, `tigervnc`, `xfce`, `fcitx`, `disable_screensaver` and `copyq` from `base.conf`, and rewrites only TigerVNC's `command`. `check` refuses any other section, a missing or duplicate program, or another VNC command. `Dockerfile.wsl` and `check-archive.sh` both run the same list.
- **Archive check:** `check-archive.sh` then starts the joined archive as DS-B2 does, in a networkless container with no added capabilities (packages on a tmpfs, so no mount is needed). It waits for the VNC socket, Xfce and health, and confirms `starter.pid` is the held process. As `vncuser`, `check-sign-in.mjs` then opens a local sign-in page through `open-vnc-browser-url.sh` and waits until Chromium has actually loaded it.
- **Listener check:** it takes one `ss -ltnHp` snapshot. `check-listeners.mjs` requires every TCP listener to be IPv4 loopback, off 5900, 6080, 9222 and 9223, and owned by the starter's packaged server or a descendant of it. A listener with no owner is refused, which also catches any root listener; IPv6 is refused too.
- **Size output:** only the size goes to stdout, which `build-wsl-archive.sh:23` reads.
- **Tests:** `tests/desktop.test.mjs` covers the generator, the check and the owner rules. IMP-90, and the clean clone in IMP-99, pass 25/25; the witness test passes 33/33.
- **Still to prove:** the real image check runs only on the build_only runner. API/E2E must use a fresh matched build, never the older image. Adding `iproute2` and `procps` to the image, for that check, is proportionate.

**CR-10 resolved** (`8c27d35656`, `7f7b6d3d8d`), against the revised DS-B10:
- **Fallback card:** in the Windows app's own window, `ExtensionsManager.vue` adds a presentation-only `windowsEngineCardFallback` when the loaded list (or an error) has no `computer-engine` item. Its state is the existing `notAvailableHere`, it offers no install, and its text uses the three new keys in en and zh-CN.
- **Real list untouched:** the fallback is not in `extensionsStore`, so install, Remove and first start see the real list.
- **Row and shares:** `ComputerEnginePanels` goes in the card's `#windows-node` slot, which is outside the page (`ExtensionCard.vue:156`). It shows Shared folders, plus Computers when the engine is on, or the Your AutoByteus row otherwise.
- **Other windows unchanged:** `#before-page` with an installed engine.
- **Tests:** `ExtensionsManager.spec.ts` covers the four engine states (missing, no Linux build, off, on) × Windows/Mac: card count, the row, Computers, refresh, scroll, add folder, an offline catalog and the page toggle. IMP-92 passes 102/102; IMP-98 passes 16/16.
- **Rendered:** IMP-96 shows the no-entry card in en and zh, add folder, switching, and cancelling Restart.
- **Also verified:** AR-018's Wi-Fi rule (`kind === 'embedded'`) was already in `phoneConnectionWays.ts:176`. The cycle check (IMP-102) finds no new reciprocal pair, and the four group dispositions recorded in earlier rounds stand.

CRR-005 status: **three new findings from API-REV-005.**
- CR-8: High, category 1, an implementation `Local Fix`.
- CR-9: High, `Design Impact`.
- CR-10: High, `Design Impact`.

CR-1…CR-7 stay resolved. The real PC confirmed F-792-B1 and F-792-B11 fixed, and CR-1's mount positive.

### Round 5 failure origin (CRR-005)

#### CR-8 — High — category 1 — the stop guard rejects every single-digit PID, so quit never stops the starter (F-792-B6; UC-B3, UC-B5, REQ-B6, AC-B6, DS-B5)

- **Scenario basis:** quitting the app while the node runs. This is approved behavior: DS-B5 step 1 and B.13 AC-B6 require a clean stop with exit 0. The trigger is the real one: the last window closes and `stopResources` runs `stopServer` → `WindowsServerManager.stopDistribution`.
- **Cause (Reproduced for the check; Read for the control flow; consistent with the Measured timeline):**
  - `autobyteus-wsl-start:28` is `[[ $pid =~ ^[1-9][0-9]+$ ]]`. The pattern needs at least two digits, so PIDs 1–9 are rejected. `:15` (`stop_desktop`) has the same pattern.
  - The start script writes its own `$$` to `starter.pid` and then `exec`s into the starter (`:172-173, 183`). In a freshly started distribution the script is one of the first processes. Here the starter was **PID 6** (`B-PC-005-isolation.log`: "starter record active pid=6").
  - So `stop_node`'s guard fails at its regex. The script never sends SIGTERM to the starter and goes straight to `stop_desktop`, which succeeds because supervisord's PID has more than one digit.
  - `--stop` exits 0, so `asRoot` resolves. `waitForChildExit` then waits the rest of the 150 s for a held process that nobody stopped, times out with "Backend exit not confirmed" (`windowsServerManager.ts:155`), logs the forced stop at `:158`,, and runs `wsl --terminate`. The server is killed without its graceful shutdown, and the held process exits 1.
- **The evidence matches only this path:**
  - by 14:09:06–14:09:14 the desktop listeners were gone while starter PID 6 and the server were still up. That is about 95–101 s after the close, earlier than the 130 s loop could have ended had the starter been signalled;
  - the forced stop came at the 150 s deadline.
  - Local check: bash `[[ 6 =~ ^[1-9][0-9]+$ ]]` and `[[ 9 =~ … ]]` are false; `10`, `192` and `12345` are true. With `^[1-9][0-9]*$`, `6` and `10` are accepted and `0` and `06` are rejected.
- **Why tests missed it:** `start.test.mjs:125-127` tests only a guard that does not match (PID 12345, expecting no signal). No test covers a matching guard, so a starter PID was never sent through it. API/E2E's read-only probe checked the executable, the uid and the command line, but not the regex.
- **Earlier review gap:** yes, this was detectable by reading. The pattern is plain at `:15` and `:28`, and with the `exec` at `:183` a low PID is the normal case.
- **Required action (Local Fix):**
  - Use `^[1-9][0-9]*$` at both `:15` and `:28`.
  - Add a `start.test.mjs` case where the guard matches. Mock or fake `/proc/<pid>/exe`, the uid and `cmdline` for a single-digit PID, then assert `signal -TERM <pid>` comes before the desktop stop.
  - API/E2E then verifies an ordinary quit, and a quit after ten idle minutes, with a clean exit 0.

#### CR-9 — High — Design Impact — the WSL desktop copies all of `base.conf`, which starts Chromium's debug port, a wildcard relay to it, and websockify (F-792-B14; UC-B6, REQ-B3, REQ-B13, AC-B14)

- **Contract basis:** the wall in B.13 (l.459) says "the only TCP listener of the Linux is the server on `127.0.0.1:<port>` … no Chromium debug port runs". AC-B14 (l.747) requires the same. The reason is that every Linux listener is forwarded to Windows `localhost` (P-21, l.282).
- **Observed (Measured, `B-PC-005-isolation.log` 14:07:03–14:07:21):**
  - `websockify` on `0.0.0.0:6080` (to `localhost:5900`, now closed);
  - `socat` on `*:9223`, relaying to `localhost:9222`;
  - `chromium` on `127.0.0.1:9222`;
  - supervisord programs `chrome`, `socat`, `websockify` and `copyq`, all running as `vncuser`.
  - The VNC socket is correctly 0600, and Windows `localhost:5900` refuses.
- **Origin: a design premise error, followed faithfully by the implementation.**
  - Design l.282 says `desktop-wsl.conf` is made "from the image's own `conf.d/base.conf` (dbus, TigerVNC, Xfce, fcitx, screensaver) with one change".
  - The base image's `base.conf` also has `copyq`, `chrome` (`start-chrome.sh`, `--remote-debugging-port=9222`), `socat TCP-LISTEN:9223` and `websockify 6080`.
  - `Dockerfile.wsl:19-29` does exactly that "one change", and `check-archive.sh:29-30` checks only the VNC substitution.
  - So the design's two statements conflict: "one change" against "only the server's listener / no Chromium debug port". The second is the binding requirement (REQ-B3).
  - Consequence: an unauthenticated Chromium DevTools endpoint in the sign-in session is reachable through the wildcard relay. Under the design's own P-21 premise, any program on the PC could then control the browser where runtime sign-ins complete. No connection was attempted, so this is not proven, but it breaks the wall's contract.
- **Also for the designer to reconcile:**
  - The node (pid 41) listens on three loopback ports (35743, 42817, 45707), while the design claims one server listener. Which is the server port, and what are the others?
  - `10.255.255.254:53` is WSL's own DNS tunnel listener, not from the image. AC-B14's wording should say how it is treated.
- **Earlier review gap: partial.** The base image's `base.conf` is not in the repository, so its contents could not be read in source review. But CRR-001 accepted a build that does not check the generated program set against the design's own list, or that no TCP listener remains.
- **Required (Solution Designer, then implementation):**
  - Define the WSL desktop's program set explicitly: a listed allow-set, or named removals of chrome-debug, socat and websockify, with a sign-in browser that has no debug port.
  - Add a build guard in `check-archive.sh` that fails on any other program or TCP listener.
  - Reconcile the node's listener count and the DNS line in B.13 and AC-B14.

#### CR-10 — High — Design Impact — with no Computer Engine entry in the catalog, the Your AutoByteus row is not shown anywhere (F-792-DS10; UC-B1, UC-B3, DS-B10 step 3, DEC-022(4) / DEC-023(e))

- **Contract basis:** DS-B10 step 3 (l.519): "If it is not available (no `linux-x64` build in the catalog yet, 800 unpublished) … the card shows its existing 'not available' state, and the Your AutoByteus row is still shown."
- **Observed (Measured):**
  - The verified public catalog (`B-PC-005-catalog.log`, Ed25519-checked) lists `voice-input`, `private-network-tailscale` and `private-network-own-vpn`. It has **no `computer-engine` entry at all**.
  - First-start Extensions shows neither an engine card nor the row (`B-PC-005-start.log`).
- **Origin: a design premise error; the code matches the design as written.**
  - The row exists only inside the engine's card: `ExtensionsManager.vue:42-49`, the `#windows-node` slot when `item.id === 'computer-engine'`. It is also in `ComputersManager.vue:34`, which is reached only through `ComputerEnginePanels`, i.e. an installed engine.
  - The design assumed that "800 unpublished" means an entry without a `linux-x64` build. In the live catalog, unpublished means no entry.
  - `ExtensionsManager.spec.ts:60-72` tests only the case where the entry is present but incompatible.
  - Consequence: the Windows node's own row (Restart and the networking line) cannot be reached at first start, or later, until 800 publishes.
- **Earlier review gap:** not reasonably detectable in source review. The code implements the design's stated case, and the premise was about the live catalog's contents.
- **Required (Solution Designer, then implementation):** decide where the row and the "not available" state come from when the catalog has no engine entry. For example, the row is placed outside the engine card, or the node synthesizes an unavailable `computer-engine` item. Add a test for the no-entry catalog.

CRR-004 status: **CR-6 and CR-7 are resolved and verified at `65dccd40ae`.** Every finding (CR-1…CR-7) is resolved.

### Round 4 resolution (CRR-004)

**CR-6 resolved** (`246ab8bf94`, `wslArchive.ts:62-66, 88-94`):
- **Open:** the file opens with `r+`. Only on `ENOENT` does it create the file with exclusive `wx+`, so an existing file with verified parts is never discarded.
- **Writes:** each chunk is written with `handle.write(value, cursor, length, offset + written)`. A loop handles short writes, and a zero-byte write throws.
- **Unchanged:** the three truncations, whole-part resume, the per-part digest and the joined digest.
- **Tests:**
  - `windowsStorage.spec.ts:35` asserts that the rollback leaves only the verified first part.
  - The new test at `:45-63` replaces a stale tail (`firstBROKENstale`) with a part that arrives in two chunks, and asserts the progress `[5, 7, 11]` and the result `firstsecond`.
  - That test is red with only the open mode fixed (`IMP-80-offset-red.log`), so it proves the positional writes.
- **Windows proof:**
  - IMP-84 compiles the fix to a module with SHA-256 `5960f52e…`.
  - IMP-85 runs the unchanged `B-PC-repro.mjs` against that module on win32 x64 (Node v24.13.0), in a limited interactive task. The `a+` control still gives EPERM; fresh, partial and complete all pass, with 1, 1 and 0 part requests.
  - IMP-86 shows the task and the D: scratch folder removed.
  - This proves the module, not the full app; API/E2E's F-792-B1 recheck covers the app.

**CR-7 resolved** (`65dccd40ae`, `check-release-trust.mjs:30-34`):
- One entry is appended: `reviewedAt: '2be8978256'`, `[workflow]` `d518d01c…` and the unchanged `signerFiles`. Its comment matches the CRR-003 workflow review.
- The workflow digest is `d518d01c…` at `2be8978256`, `65dccd40ae` and `HEAD`.
- Earlier entries, `signerFiles` and the witness test are untouched (IMP-87 `git diff --exit-code`). IMP-87 also shows that only `[workflow]` differs from the previous entry, and that `checkSigningCodeToTag()` returns `2be8978256`.
- The clean-clone witness test passes 33/33 (IMP-82).

CRR-003 status: **two new findings, CR-6 (High, category 1) and CR-7 (Medium, category 1), both implementation-owned.** They come from the API-REV-004 failures. CR-1…CR-5 stay resolved. The CRR-002 score of 10 no longer stands for category 1; the next implementation review rescores it.

### Round 3 failure origin (CRR-003)

#### CR-6 — High — category 1 — the archive download opens its file in append mode, which Windows will not truncate (F-792-B1; UC-B1, REQ-B2, AC-B1, AC-B12)

- **Scenario basis.** UC-B1, the first start on a supported Windows PC. Setup downloads the WSL archive's parts into the download folder (DS-B1). The trigger is real: a user presses Start in the packaged app, and the API/E2E run did exactly that.
- **Origin: implementation defect, plus an earlier review gap.**
  - `WslArchive.fetch` (`autobyteus-web/electron/windows/wslArchive.ts:62`) opens the joined file with `open(file, 'a+')`. It then truncates through that handle at three points: `:72` (before each part it downloads), `:91` (the rollback after a failed part) and `:96` (the final length).
  - On Windows, a handle opened in append mode does not allow `ftruncate`. `B-PC-repro.log` isolates this on the shipped module (SHA-256 `bd422fda…`):
    - the control `a+` with `truncate(0)` gives `EPERM ftruncate errno -4048`, while `r+` with `truncate(0)` succeeds;
    - all three scenarios fail with no part requested: fresh and partial at `:72`, and complete at `:96`.
  - The same harness passes 3/3 on macOS. The real app shows the same error at 0 of 2,433,231,506 bytes on both Start and Try again (`B-PC-start.log`). No resume can ever succeed, so UC-B1 cannot complete on any Windows PC.
- **A second, latent problem from the same mode.** In append mode, `handle.writeFile(value)` (`:84`) always writes at the end of the file. Today that is correct only because `:72` first cuts the file to `offset`. Once the handle allows truncation, every write must still land at `offset + written`. The fix must not rely on append semantics.
- **Review gap.** This was detectable in source review. The module runs only on Windows, and its single test (`windowsStorage.spec.ts:28`) runs only on macOS and Linux hosts; no CI job runs the Electron unit tests on Windows. CRR-001 accepted that test as runtime evidence for a Windows-only file path without checking the open mode against Windows semantics. It should have flagged an append-mode handle combined with `truncate`. The CRR-001 and CRR-002 category 1 scores did not account for this.
- **Required action (Local Fix):**
  - Open the file without append mode: `r+`, creating the file first when it is missing. Do not use `w+` on an existing file, because that would discard verified parts.
  - Write each chunk at an explicit position, `offset + written`.
  - Keep the three truncations (`:72`, `:91`, `:96`) and the existing resume rules: only whole verified parts resume, and the joined hash is checked before import.
  - Extend `windowsStorage.spec.ts` with a case that fails without positional writes. For example, leave stale bytes after a part that does not match, and assert that the result has no duplicated or stale bytes.
  - Record a Windows run of the fixed module, through the `B-PC-repro.mjs` harness or the spec, if the implementation can reach the test PC. Otherwise the next API/E2E round's recheck of F-792-B1 is the Windows proof.

#### CR-7 — Medium — category 1 — the workflow change does not append its reviewed signing-code version (F-792-B11; AC-B11; B.5:220 at `9e3edd79c7`)

- **Contract basis.** `scripts/desktop-package/check-release-trust.mjs:17-20` says: "A change to any of these files appends its reviewed version here, in the same change; the last entry is the code a tag must carry." `.github/workflows/release-desktop.yml` is one of the five pinned files.
  - 792 changes it in `91b14ac990`. The digest is `8eea9e62…` at base `0c5c22e231` and `d518d01c…` at `2be8978256` and HEAD.
  - The last entry is still `7ad305aeb0` (`:28-29`).
  - The witness test (f) and the Linux build gate therefore refuse, correctly (`B-CI-local-check.log`, `B-CI-repro.log`). The guard is valid and must not be weakened.
- **Origin: implementation omission, plus a design omission now corrected and an earlier review gap.**
  - The design did not name the entry until `9e3edd79c7`.
  - The rule is stated in the repository file, and the workflow was in the reviewed diff. CRR-001 should have caught the missing entry. Because the `TESTING.md` rule requiring this local check (`29c4a1db2d`) came later, the local witness test was not part of the handoff's checks at the time.
- **Workflow review, done here so the entry can be recorded (as 721's entry was).** `git diff 0c5c22e231 HEAD -- .github/workflows/release-desktop.yml` has four hunks:
  - **l.610-631:** the new `build-wsl` job (needs `prepare-release`, `ubuntu-latest`). It has no `environment:`, no `secrets.*`, no `vars.*` and no job `permissions:`. It runs `scripts/release/build-wsl-archive.sh`, which uses no token, `gh`, `curl` or signing, and uploads the artifact `wsl-x64`.
  - **l.740:** `publish-release` gains `needs: build-wsl`.
  - **l.826-827 and l.847-848:** publish-release's two file lists gain `release-artifacts/wsl-x64/autobyteus-wsl-*-x64.json` and `…tar.gz.*`.
  - **Unchanged:** the triggers (`on:`, l.3), the workflow permissions (`contents: write`, l.24), and `sign-linux-desktop` (l.676-700): its `if`, `needs`, its `environment: desktop-release-signing`, and its steps.
  - The signer downloads only `pattern: linux-*`, so the `wsl-x64` artifact never reaches it.
  - The tag-time asset check (`check-release-trust.mjs:72-74`) matches required assets by name, so the extra WSL assets do not affect it.
  - **Confirmed:** the WSL job has no signing environment or secrets, and the triggers, permissions, signer job, its environment and its steps are unchanged.
- **Required action (Local Fix, under the corrected B.5):**
  - Append one entry to `reviewedSigningCode`, keeping the five-file shape of `7ad305aeb0` and changing only `[workflow]` to `d518d01c2975e5aacd29a917b5efee6fd7455bdcf8edf8f3ada74160475a2576`.
  - Give it `reviewedAt: '2be8978256'`, the reviewed source commit carrying that digest, and a comment like 721's. It should cite this review, CRR-003: the WSL archive job (no signing environment or secrets) and publish-release's WSL assets; triggers, permissions, the signer job, its environment and steps unchanged.
  - Do not edit existing entries, `signerFiles` or the witness test.
  - If the workflow changes again before tagging, that version needs its own review and entry.
  - Run `node --test scripts/desktop-package/desktop-signing-witness.test.mjs` locally before CI (`TESTING.md`, `29c4a1db2d`); it must pass 33/33.

CRR-002 status: **all five findings are resolved and verified at `2be8978256`.** The CRR-001 text below is kept for history; the resolution evidence is under "Round 2 resolution".

### Round 2 resolution (CRR-002)

**CR-1 resolved.** `mount_home_share` (`autobyteus-wsl-start:78-92`) is a subshell that pins the directory as its working directory:
- it refuses a link (l.80) and makes the folder with a plain `mkdir` as root (l.81), with umask 022, so it is mode 0755;
- it runs `cd -P` (l.82), then checks the pinned directory's physical path and that it is `0:755` (l.83);
- it mounts with `mount --no-canonicalize … /proc/$BASHPID/cwd` (l.84), so the target is the pinned inode, not a name;
- it reports a moved directory as a failed share (l.91).

Why a `vncuser` program can no longer redirect the mount:
- A link in place at the `cd` gives a different physical path, so the share is refused.
- A rename after the check moves the mount only within `vncuser`'s own home. It is the same folder with the same access, and it is reported as missing.
- Moving the directory to another parent would need write permission on the root-owned directory itself, which `vncuser` does not have.

`install -d` is no longer used for this share, and `remove_empty` no longer touches it. Tests: `start.test.mjs:139-169, 184` (rename at mount, link and non-root targets, failed mount); IMP-75 has 12 passing tests. One part can only be checked on the real PC (residual below): whether WSL's `mount.drvfs` helper passes the `/proc/<pid>/cwd` target through unresolved.

**CR-2 resolved.** In `autobyteus-installation.ts`, the win32 branch of `standardAutoByteusInstallLocations` and its `environment` parameter are gone, and so is `WINDOWS_EXECUTABLE_NAME`. The texts at l.8 and in `fromFolder`'s error no longer name a Windows install folder. The test was updated.

**CR-3 resolved.**
- `electron/application/composeWindowsServices.ts` builds `WslHost`, `WindowsSharedFolders`, `WindowsSetup`, `WslArchive` and `WindowsIpc`.
- `WindowsIpc` now receives `setup` and `folders` (`windowsIpc.ts` constructor) and imports them as types only.
- The server manager gets `{ host, folders, busy }` (`electronApplication.ts`: `this.windows?.services`).
- `registerFolderDialogs` takes only `mapPickedFolder` and `pathForOpen`.
- IMP-73: no new pairs. The flagged edges follow B.10: composition → windows, server → windows (type only), windows → launch-profile (type only).
- New `windowsIpc.spec.ts` covers the START_FAILED routing, the guards for other windows and foreign frames, the picker mapping and NOT_SHARED, Open, and the in-flight guard.

**CR-4 resolved.** The component moved unchanged to `components/folderPicker/WindowsFolderRefusal.vue`, and all five picker imports were updated (IMP-73 l.42-46).

**CR-5 resolved.** `WslHost.hold` passes `--start` (`wslHost.ts:57`). The script's short `--share` accepts only `/mnt/[a-z]/*` (l.122-125). `--start` alone reads the credential (l.126). The test at `start.test.mjs:171` shows that the order of the shares no longer matters.

### Round 1 findings (CRR-001)

### CR-1 — High — category 1 — a program of the node's user can redirect root's AutoByteus-Shared mount (REQ-B3, AC-B3; S-2, C-1)

**The problem.** At each start, the root start script mounts the user-writable Windows folder `%USERPROFILE%\AutoByteus-Shared` at `/home/vncuser/AutoByteus-Shared` by path:
- `autobyteus-wsl-start:7` sets the path;
- `share()` checks it at l.79 (`realpath -m`), detaches it at l.80, runs `install -d -o root -m 0755` at l.81 and mounts it at l.82 with `mount -t drvfs "$win" "$dest" -o rw,uid=1000,gid=1000`;
- the shares are mounted at l.127-133.

Its parent, `/home/vncuser`, is the node user's own home: the desktop and the node run with `HOME=/home/vncuser` (l.147). So a `vncuser` program can rename the mount point and put a link in its place after the check. `install -d` and `mount` both follow a link.

**The path.**
1. The program is still alive at a same-session restart. DS-B5 stops only the starter and supervisord, and the Linux keeps running through a Restart (P-23).
2. It swaps the mount point for a link to a root path, for example `/usr/local/bin`.
3. Root mounts the Windows AutoByteus-Shared folder there, writable by uid 1000.
4. At l.148 root runs `/usr/local/bin/supervisord`, a file the program put in the shared folder beforehand.

The program now runs as root, and root in this Linux can mount every Windows drive (W-05). That breaks the wall REQ-B3 and AC-B3 define.

The design's own premise covers this kind of attacker: AR-019 and B.13 have root write no file through a link a `vncuser` program planted before a same-session restart. The AutoByteus-Shared mount point is the one target of root's start actions whose parent `vncuser` can write. The `/mnt/[a-z]` folders are root's, 0755.

**Required action (Local Fix).**
- Root must mount AutoByteus-Shared onto a directory that a `vncuser` program cannot redirect between the check and the mount. One way is to make or open the mount point as root and verify that the opened directory is the expected path and root's, not a link. Then mount through that open descriptor (`/proc/self/fd/<n>`, with `mount --no-canonicalize` so the path is not resolved again).
- `install -d` must not follow a link either.
- Add a start-script test in which the AutoByteus-Shared path becomes a link at the moment of the mount (the scripted `mount` can swap it). The test shows that nothing is mounted through the link and that the start fails or reports the share failed.

**Why this is proportionate.** It is the ticket's central security boundary, and the fix stays inside the script.

**Not part of this finding.** The `server-packages` bind (l.125) is the same kind of action, but it runs only at the first start after the Linux stopped, when no `vncuser` program is alive (C-2, rejected).

### CR-2 — Medium — category 10 — devkit code that the win32 refusal made unreachable (REQ-B11, B.11; C-3)

**The problem.** In `autobyteus-application-devkit/src/engine/autobyteus-installation.ts`, `resolveAutoByteusInstallation` now throws the REQ-B11 refusal at l.207 on win32. It does so before `standardAutoByteusInstallLocations`, whose win32 branch (l.171-175) is now reached only by its own test (`tests/autobyteus-installation.test.mjs:171-177`). `classifyLocation` refuses an installed Windows app on win32 before `fromFolder`. So `WINDOWS_EXECUTABLE_NAME` (l.25, used at l.116) no longer serves a supported location. The texts at l.8 and l.124 still offer "the Windows install folder". The package's entry does not export these, so nothing outside the repository reaches them.

B.11 says "Nothing else becomes dead"; these did.

**Required action (Local Fix).**
- Remove the win32 branch and its test.
- Remove the Windows executable from `fromFolder`'s loop.
- Drop "the Windows install folder" from both texts.

**Why this is proportionate.** It is dead code in a touched file (Principle 17), a few lines.

### CR-3 — Medium — category 5 — `WindowsIpc` builds the Windows owners, off the planned graph (B.10 / AR-008, Principle 13; C-4)

**The problem.** B.10 plans the composition (`electronApplication`) → `windows/windowsSetup`, `windows/windowsSharedFolders`, `windows/windowsIpc`, and `windowsIpc` → `windowsSetup`, `windowsSharedFolders`, `windowsPaths`. The code moves that construction into the IPC module instead:
- `windowsIpc.ts:76-84` builds `WslHost`, `WindowsSharedFolders` (from `app.getPath` and `process.env.LOCALAPPDATA!`), `WindowsSetup` and `WslArchive(app.getVersion())`;
- `windowsIpc.ts:12-15` holds the unplanned edges windowsIpc → `wslHost`, `wslArchive`, `launch-profile/windowsDistribution`;
- the composition creates only `new WindowsIpc(...)` (`electronApplication.ts:87`) and hands that IPC object to the server manager as its `WindowsServices` (l.95).

IMP-60 shows these edges inside the enlarged `electron/windows` group (l.50-54). The handoff does not record a deviation.

**Consequences.**
- The composition root no longer shows which Windows owners exist, what they need, or their order.
- One class mixes IPC handler registration with construction and with the folder-change guard (`busy()`) that the server manager reads.
- Because `WindowsIpc` builds its own collaborators from Electron's `app`, no test can build it with fakes, and none does. Its handlers are untested: the `START_FAILED` Try again routing (l.106-109), the embedded-only guard (l.99), and the Windows `show-folder-dialog` / `open-folder` mapping in `registerFolderDialogs` (l.35-68).

**Required action (Local Fix).** Build `WslHost`, `WindowsSharedFolders`, `WindowsSetup` and `WslArchive` in the composition, as B.10 plans. Pass them to `WindowsIpc` and to the server manager's services. Add a small handler test for the three paths named above.

### CR-4 — Low — category 7 — the picker's refusal component sits in the setup folder (B.12 item 4; C-5)

**The problem.** `components/windowsSetup/WindowsFolderRefusal.vue` is the folder picker's "share it first" line (UC-B10). It is not a first-start screen. Its five importers are pickers:
- `ApplicationInstallDialog.vue:144`;
- `ApplicationWorkspaceRootSelector.vue:86`;
- `ChatWorkspaceMenu.vue:203`;
- `IntegrationImportDialog.vue:98`;
- `SkillSourcesModal.vue:93`.

Its path tells a reader it belongs to setup, and it pulls those features into the setup folder's group (IMP-60 l.42-45, 56-58).

**Required action.** Move it to a folder named for its concern, for example beside the other shared-folder components.

### CR-5 — Medium — category 6 — one entry form for two commands, chosen by an argument's value (C-W5 / DS-B2 / DS-B3; C-6)

**The problem.** `autobyteus-wsl-start --share <ro|rw> <win> <linux>` is the short root mount, and it is also the held start, which reads the launch credential, mounts every share, starts the desktop and becomes the node. The script tells them apart only by whether the fourth argument is the AutoByteus-Shared path (l.98-103; otherwise it mounts one folder and exits).

So the held start is a start only because `WindowsSharedFolders.shareArguments()` happens to put AutoByteus-Shared first (`windowsSharedFolders.ts:109-118`). Neither file states this contract. A reorder of the arguments, for example sorting them, would turn the held start into a short mount that exits 0. The node would then never start, and the window would show `START_FAILED`.

**Required action (Local Fix).** Give the start its own explicit first argument (for example `--start`, followed by the share list) and keep `--share` / `--unshare` / `--stop` as the short calls. Update the start-script tests.

## Follow-ups

- CRR-017 added no follow-ups. The known `test:native-input-history` load failure is the base's, already sent as autobyteus-823 FU-001.
- CRR-015 added no follow-ups.
- CRR-014 added no follow-ups.
- CRR-013 added no follow-ups: CR-17 and CR-18 are AC-B5 and AC-B15 in this ticket.
- CRR-012 added no follow-ups.
- CRR-011 added no follow-ups: CR-15 and CR-16 are AC-B15/B5 and AC-B6 in this ticket.
- CRR-009 added no follow-ups: CR-12 and CR-13 are AC-B6 and AC-B3/B8 in this ticket. CR-14 appears only in this ticket's mirrored-WSL path.
- CRR-007 added no follow-ups: the failure blocks AC-B14's gate in this ticket.
- CRR-005 added no follow-ups: all three failures are in this ticket's scope (AC-B6, AC-B14, DS-B10).
- CRR-003 added no follow-ups; both failures are in this ticket's scope (AC-B1, AC-B11).
- Follow-ups this review added: None. FU-792-07, the same-user `/proc/<pid>/environ` and control-socket residual, is unchanged.

## Classification

- CRR-017: Pass. CR-21 (Low, a test-plan record) is classed as an implementation `Local Fix`. It does not block.
- CRR-018 (test review, Not Applicable): CR-21 is resolved in `c71112f874`.
- CRR-015: Pass, so no classification applies.
- **CRR-014:** CR-19 and CR-20 are both an implementation `Local Fix`. The design rule (DS-B2 step 0) already covers them, so no design change is needed. Task size `Large` and architectural risk `High` are unchanged.
- **CRR-013 (failure-origin):**
  - **CR-17 (F-792-B5-restart):** `Design Impact`. A host-side check, written for a server on the host, now gates a WSL node, and the design does not decide it. There is also an earlier review gap.
  - **CR-18 (F-792-B15-ws):** `Design Impact`. The design's premises about `closeAllConnections()` and the Windows screen do not hold.
  - Both go to the Solution Designer.
  - Task size `Large` and architectural risk `High` are unchanged.
- CRR-012: Pass, so no classification applies.
- **CRR-011 (failure-origin):**
  - **CR-15 (F-792-B15-bind):** `Design Impact`, owned by the Solution Designer. The design premise that the guest port is free once the old server exits is false in mirrored mode. There is also an earlier review gap in CR-14's prescription.
  - **CR-16 (F-792-B6-error):** an implementation `Local Fix`, plus an earlier review gap. It does not depend on CR-15's decision, so the Solution Designer may release it at once.
  - Both go to the Solution Designer, so that one implementation round carries them.
  - Task size `Large` and architectural risk `High` are unchanged.
- CRR-010: Pass, so no classification applies.
- **CRR-009 (failure-origin):**
  - **CR-13:** `Design Impact`, owned by the Solution Designer.
  - **CR-12:** an implementation `Local Fix`. The Solution Designer corrects DS-B5's reliance on P-23 in the same handoff.
  - **CR-14:** an implementation `Local Fix`.
  - All three are routed to the Solution Designer so that one implementation round carries them. CR-12 and CR-14 are independent of CR-13's decision and may be released at once.
  - Task size `Large` and architectural risk `High` are unchanged.
- CRR-008: Pass, so no classification applies.
- **CRR-007 (failure-origin):** CR-11 is an implementation `Local Fix`: a defect in IR-008's check environment, plus an earlier review gap. No requirement or design change: C-W1 and AC-B14 stand as written. Task size `Large` and architectural risk `High` are unchanged. After the fix: a targeted implementation review, then API/E2E with a fresh build_only pair.
- CRR-006: Pass, so no classification applies.
- **CRR-005 (failure-origin):**
  - **CR-9 (F-792-B14) and CR-10 (F-792-DS10):** `Design Impact`, owned by the Solution Designer. Both are wrong design premises: the contents of `base.conf`, and the catalog's state before 800.
  - **CR-8 (F-792-B6):** an implementation `Local Fix`, a defect plus an earlier review gap.
  - It is routed with the Design Impact so that one implementation round carries all three. CR-8 is independent of the redesign, in `autobyteus-wsl-start` only, and the Solution Designer may release it at once.
  - Task size `Large` and architectural risk `High` are unchanged.
- CRR-004: Pass, so no classification applies.
- **CRR-003 (failure-origin):** both are a `Local Fix`, owned by implementation.
  - **CR-6 / F-792-B1:** an implementation defect, plus an earlier review gap. It is bounded to `wslArchive.ts` and its spec, and approved behavior does not change.
  - **CR-7 / F-792-B11:** an implementation omission. The design is already corrected (`9e3edd79c7`) and the workflow review is done above, so no further design work is needed. The fix is a single entry in `check-release-trust.mjs`.
  - Task size `Large` and architectural risk `High` are unchanged.
  - After the fix: implementation review (a targeted delta on CR-6 and CR-7), then API/E2E rechecks F-792-B1 and F-792-B11 first.
- CRR-002: Pass, so no classification applies. CRR-001 classified all five findings as a `Local Fix` (implementation-owned); IR-006 fixed them. Each is bounded to the files named. No requirement or design change is needed: CR-1 keeps the design's mount location and only changes how root mounts there.

## Recommended Recipient

- CRR-017: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-015: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-014: `/implementation_engineer`.
- CRR-013: `/solution_designer` (Design Impact).
- CRR-012: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-011: `/solution_designer` (Design Impact), with CR-16 for the next implementation handoff.
- CRR-010: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-009: `/solution_designer` (Design Impact), with CR-12 and CR-14 for the next implementation handoff.
- CRR-008: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-007: `/implementation_engineer`.
- CRR-006: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-005: `/solution_designer` (Design Impact), with CR-8 for the next implementation handoff.
- CRR-004: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.
- CRR-003: `/implementation_engineer`.
- CRR-002: `/api_e2e_engineer` (the pass rule), then an informational note to `/implementation_engineer`.

## Residual Risks

- CRR-017:
  - **Fresh builds needed:** the Desktop and Server Docker build_only runs last passed at `ab74281aeb`, before the merge, and need a fresh run.
  - **Merge rerun for API/E2E:** API-REV-010's PC evidence stands for the ticket's code, because the merge brought no source conflict and touches no Windows source. API/E2E's rerun is the four places where the sides meet, plus the renamed Windows screen text.
- CRR-016 (test review, recorded here because it concerns source):
  - **O-1:** API-REV-010 found that the shared `server.conflict.guidance` on both Windows screens names "Restart Server", a button those screens do not have.
  - This is an earlier review gap of mine in CRR-014: I accepted the "no new copy" reuse without reading the copy in its new place.
  - It is Low and in this ticket. The Solution Designer decides the copy under DEC-009.
- CRR-015:
  - **Not yet proven:** nothing in IR-012 or IR-013 has run on the PC, and the listener read has never seen real `netstat` or `tasklist` output.
  - **For API/E2E on a fresh matched pair, first:**
    1. Restart Server after the switch.
    2. Restart AutoByteus with the VM held up.
    3. A real Windows program holding 42817, which must be refused by its name, on a later opening and on a first install.
    4. A start that fails after the switch, which must show its real error.
    5. The switch's bind time, and the note.
  - **Optional probe the user suggested:** in the held state, bind with `SO_REUSEPORT` (`reusePort`). This checks whether WSL's mirrored check honours it. Expected: no.
- CRR-014:
  - `windowsPortHolder` has never read real `netstat` or `tasklist` output. API/E2E proves it on the PC, including a real Windows program holding 42817, which must be refused by its name.
  - The test-only `e2eLaunchPreflight.ts` still does the host bind. In the state CR-17 measured, it will refuse an e2e launch; API/E2E already noted this. It is not product code.
- CRR-013:
  - Why Windows refuses (CR-17) is not established, so a fix must not depend on it.
  - CR-18's 150 s bound has about 30 s of margin.
- CRR-012:
  - **Nothing has run on the PC yet.** With a fresh matched build_only pair, API/E2E needs to check:
    1. NAT → mirrored binds at once, with no `server-port-busy` log expected after the drain;
    2. the retry;
    3. a quick reopen and a reopen from clean;
    4. Restart while Phone access is polling;
    5. quit from the failed-start screen reaches `Stopped`.
  - **A keep-alive close started by the node** can still leave the relay's `TIME_WAIT`. The 150 s wait covers it, behind the existing slow-start notice.
  - **`electronApplication.ts` is at 500 non-empty lines.** The next addition there should go into a properly owned module.
- CRR-011:
  - CR-15's OS mechanism is a correlation measured three times, not isolated. Its Hold items (a) to (d) decide the mechanism.
  - CR-16 is proven on the PC and in the fixture.
- CRR-010: nothing here has run on the PC. With a fresh matched build_only pair, API/E2E needs:
  - a cold quit and an idle quit, both reaching `Stopped` within about 20 s;
  - the refused-link and drvfs-failure display, and Restart recovery (including the moved-aside name);
  - a mirrored opening's time.
- CRR-009:
  - CR-12's elimination leaves only the three daemons as candidates. The proof is a cold quit reaching `Stopped` after the cleanup.
  - CR-13's permanent-failure path is Read, not reproduced; a test for it should be part of the fix.
  - CR-14 is measured once.
- CRR-008:
  - The archive check with the new options has not run yet. A fresh corrected build_only job set must pass it before any PC test, and its Windows installer and WSL archive must come from the same passing run.
  - The runner's AppArmor user-namespace restriction is the one remaining environment unknown (see CR-11's resolution).
- CRR-007: the WSL runtime's sandboxed sign-in browser is shown only by P-28 (a test Linux). The PC recheck of F-792-B14 should open a real sign-in page, along with the listener, quit, idle-quit, row and share rechecks.
- CRR-006: nothing here has run on Windows, WSL or the real image. API/E2E must recheck CR-8…CR-10 first, on fresh matched build_only artifacts: the real quit and ten-minute idle quit; the archive check's owner inventory and sign-in; the row, Restart and share flows.
- CRR-005:
  - The DevTools exposure (CR-9) is inferred from the listeners plus WSL forwarding (P-21), not tested by connecting.
  - AC-B3's redirected-link and Restart case, the ten-minute idle quit, and B-NET wait for a safe build.
- CRR-004:
  - F-792-B1 is proven at module level on Windows (IMP-85); API/E2E's recheck of the full app download, import and Running covers the rest.
  - F-792-B11 needs a new branch run of the build gate.
  - AC-B3's mount confirmation is still open.
- CRR-003: no Mac or Linux test can show Windows file semantics. Until a Windows run of the fixed `wslArchive` exists, F-792-B1's recheck on the PC is the proof. The guest was never imported, so AC-B3's mount confirmation (below) is still open.
- The real-PC checks (AC-B1…B15) are not yet run. AC-B3 should confirm that the AutoByteus-Shared mount lands on its pinned directory through WSL's `mount.drvfs` helper with a `/proc/<pid>/cwd` target. If feasible, it should also check a test-owned link planted before a Restart (see Latest Authoritative Result).
- UC-B6's computers need autobyteus-800's `linux-x64` engine. Until it is published, the card shows "not available" (DS-B10, step 3).

## Latest Authoritative Result

- Review Decision: **Pass** (CRR-017, round 16, Targeted Delta Review plus the base merge)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.95 / 10. Category 11 is 9.5 (CR-21, Low); every other category is 10. CR-1…CR-20 and O-1 are resolved.
- Recommended Recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Next: fresh build_only runs; API/E2E's merge rerun and the screen text check; then the test-review status and delivery.

Previous result (CRR-015): Pass, 10/10, Targeted Delta Review.

Previous result (CRR-014): Fail, 9.8, an implementation `Local Fix` (CR-19, CR-20).
- Material-Premise Gate (CRR-014): `Pass`. DS-B2 step 0 rests on CRR-013's PC evidence.
- Score: 9.8 / 10. Category 1 scores 8 (CR-19, CR-20); every other category scores 10. CR-17 and CR-18 are resolved in the code.
- Recommended Recipient: `/implementation_engineer`
- Next: fix CR-19 and CR-20, then a targeted review, then API/E2E on a fresh matched pair:
  - Restart Server after the switch;
  - Restart AutoByteus with the VM held up;
  - a real Windows program holding 42817, refused by its name;
  - the switch's bind time, and the note;
  - a start that fails after the switch, which must show the real error.

Previous result (CRR-013, failure-origin): Fail, `Design Impact` (CR-17, CR-18); sent to `/solution_designer`.
- Review Decision (CRR-013): **Fail: `Design Impact` (CR-17, CR-18)** (round 13, API/E2E Failure-Origin Review)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`. Both failures come from real triggers: Restart Server from Settings, and the Phone Setup switch.
- Material-Premise Gate: `Fail` for three premises:
  - that no host-side check gates a WSL node (CR-17);
  - that `closeAllConnections()` closes WebSockets (CR-18);
  - that the Windows screen shows the slow-start notice (CR-18).
- Score: no scorecard for a failure-origin round. CRR-012's 10/10 is reopened in category 1 by CR-17 (High) and CR-18 (Medium).
- Recommended Recipient: `/solution_designer`
- Next:
  1. the design decision, after measuring CR-17's Hold items;
  2. implementation;
  3. a targeted implementation review;
  4. API/E2E rechecks of Restart Server after the switch, Restart AutoByteus with the VM held up, the switch's bind time, and the notice.

Previous result (CRR-012): Pass, 10/10, a Full Re-Audit of the IR-011 delta; sent to `/api_e2e_engineer`.

Previous result (CRR-011, failure-origin): Fail, `Design Impact` (CR-15) with an implementation `Local Fix` (CR-16); sent to `/solution_designer`.

Previous result (CRR-010): Pass, 10/10, a Full Re-Audit of the IR-010 delta; sent to `/api_e2e_engineer`.

Previous result (CRR-009, failure-origin): Fail, `Design Impact` (CR-13) with implementation `Local Fix`es (CR-12, CR-14).
- Material-Premise Gate (CRR-009): `Fail` for two premises:
  - P-23 as relied on by DS-B5: the Linux does not stop once the desktop has run (CR-12);
  - DS-B2:448's missing-state rule, which does not cover the shared root (CR-13).
- Score: no scorecard for a failure-origin round. CRR-008's 10/10 is reopened in category 1 by CR-12 (High) and CR-14 (Medium); CR-13 is a design finding.
- Failure Origin:
  - **F-792-B6-residual:** leftover desktop-session daemons (`ssh-agent`, `gpg-agent`, `xiccd`) keep WSL running. An implementation gap against a premise that did not hold (CR-12); not reasonably detectable in source review.
  - **F-792-B3-display:** a design gap (CR-13): the shared root has no presence state, and the node's own `mkdir` can make a failure permanent. A partial review gap.
  - **Transition:** the starter's `portInUse` has no connect timeout (CR-14), latent and exposed by mirrored WSL.
- Recommended Recipient (CRR-009): `/solution_designer`

Previous result (CRR-008): Pass, 10/10, Targeted Delta Review; sent to `/api_e2e_engineer`.

Previous result (CRR-007, failure-origin): Fail, an implementation `Local Fix`.
- Failure Origin: **F-792-B14-CI** is an implementation defect in the check environment (CR-11): Docker's default profile gives Chromium no sandbox. There is also an earlier review gap.
- Recommended Recipient (CRR-007): `/implementation_engineer`

Previous result (CRR-006): Pass, 10/10, Targeted Delta Review; sent to `/api_e2e_engineer`.

Previous result (CRR-005, failure-origin): Fail, `Design Impact` with an implementation `Local Fix`.
- Material-Premise Gate (CRR-005): `Fail` for the `base.conf` program set (CR-9) and for "800 unpublished" (CR-10).
- Failure Origin:
  - **F-792-B6:** an implementation defect (CR-8: the PID regex needs two digits; the starter is PID 6), plus an earlier review gap.
  - **F-792-B14:** a design premise error (CR-9), with a partial review gap (no build guard).
  - **F-792-DS10:** a design premise error (CR-10), not reasonably detectable in source review.
- Recommended Recipient (CRR-005): `/solution_designer`

Previous result (CRR-004): Pass, 10/10, Targeted Delta Review; sent to `/api_e2e_engineer`.

Previous result (CRR-003, failure-origin): Fail, an implementation `Local Fix`.
- Failure Origin:
  - **F-792-B1:** an implementation defect (CR-6: append mode, so `ftruncate` fails with EPERM on Windows), plus an earlier review gap.
  - **F-792-B11:** an implementation omission (CR-7: no `reviewedSigningCode` entry for the changed workflow). The design omission was corrected at `9e3edd79c7`, and there was an earlier review gap. This review confirms the workflow is safe to record.
- Recommended Recipient (CRR-003): `/implementation_engineer`
- Notes:
  - Earlier result: CRR-002 passed (10/10, Targeted Delta Review); API-REV-004 then failed at 61.0%.
  - For AC-B3 on the real PC, show that the AutoByteus-Shared mount lands on its pinned directory (`findmnt /home/vncuser/AutoByteus-Shared`). If feasible in the test-owned `e2e` distribution, also show that a link planted at that path by `vncuser` before a Restart is not followed. This confirms WSL's `mount.drvfs` helper with a `/proc/<pid>/cwd` target.
  - Round 1 (CRR-001) failed at 9.1 on CR-1…CR-5.
