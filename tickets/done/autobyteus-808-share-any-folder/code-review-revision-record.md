# Code Review Revision Record: autobyteus-808

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, IR-001 (initial baseline) | N/A | Fail, 9.5/10 | CR-1, CR-2, CR-3, CR-4, CR-5 |
| CRR-002 | `code-review-report.md` | Implementation Review, IR-002 (fixes for CRR-001; SR-020) | Fail, 9.5/10 | Pass, 10/10 | CR-1, CR-2, CR-3, CR-4, CR-5 (all resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, API-REV-001 F-808-1 | Pass, 10/10 (CRR-002) | Fail: Local Fix, implementation | CR-6 (new) |
| CRR-004 | `code-review-report.md` | Implementation Review, IR-003 (the fix for CR-6) | Fail (CRR-003) | Pass, 10/10 | CR-6 (resolved) |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review, API-REV-002 F-808-2 | Pass, 10/10 (CRR-004) | Fail: Design Impact, Solution Designer | CR-7 (new) |
| CRR-006 | `code-review-report.md` | Implementation Review, IR-004 (SR-024 / DEC-042 for CR-7) | Fail (CRR-005) | Pass, 10/10 (9.95), one Low | CR-7 (resolved), CR-8 (new, Low) |
| CRR-007 | `code-review-report.md` | Implementation Review, IR-005 (SR-025 / DEC-043, the update-failure recovery) | Pass (CRR-006, superseded by SR-025) | Pass, 9.9/10, two Lows | CR-8 (open, Low), CR-9 (new, Low) |
| CRR-008 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, API-REV-003 | Pass (CRR-007) | Pass | none (CR-8, CR-9 unchanged) |
| CRR-009 | `code-review-report.md` | Implementation Review, IR-006 (base merge of `origin/personal`, DR-001 Local Fix) | Pass (CRR-007; CRR-008 test review) | Pass, 9.9/10, three Lows | CR-10 (new, Low); CR-8, CR-9 (open, Low) |
| CRR-010 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, API-REV-004 (after the base merge) | Pass (CRR-008; CRR-009) | Pass | none (CR-8, CR-9, CR-10 unchanged) |
| CRR-011 | `code-review-report.md` | Implementation Review, IR-007 (beta.8 merge, DR-002 Local Fix) | Pass (CRR-009; CRR-010 test review) | Pass, 9.9/10, three Lows | none new; CR-8, CR-9, CR-10 (open, Low) |
| CRR-012 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, API-REV-005 (after the beta.8 merge) | Pass (CRR-010; CRR-011) | Pass | none (CR-8, CR-9, CR-10 unchanged) |
| CRR-013 | `code-review-report.md` | Implementation Review, IR-008 (SR-027 / DEC-045, contract version 4; CR-8, CR-9, CR-10) | Pass (CRR-011; CRR-012 test review) | Pass, 10/10 (9.95), one Low | CR-8, CR-9, CR-10 (resolved); CR-11 (new, Low) |
| CRR-014 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, API-REV-006 (SR-027 delta) | Pass (CRR-012; CRR-013) | Pass | none (CR-11 open, Low) |

## Revision Entries

### CRR-001 — Initial source review of the shared folders list and kept computers

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-001…SR-019
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`. Reviewed commits: superrepo `32984bde4e`, extensions `a0eb4a5`, skills `c30007e`.
- What changed in the review result and why: this is the baseline.
  - Two behavior defects:
    - CR-1: the Engine API pull loses the daemon's HTTP error body, so `COMPUTER_IMAGE_UNKNOWN` is never refused;
    - CR-2: Delete and engine Remove leave the node's desktop entry.
  - One design gap: CR-5, UIS-006 has no owner.
  - Two cleanup items: CR-3, the dead `ComputerStopReason`; CR-4, a comment that states a false invariant.
  - Structure: madge shows only planned edges and no new cycles. The file sizes are within the limits; `index.mjs` is within the SR-019 bound.
- Supported product scenario / material-premise basis changes: S-1 to S-4 are used; S-5 and S-6 are rejected as contrived.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - CR-1 (High, category 1);
  - CR-2 (High, category 1);
  - CR-3 (Medium, category 10);
  - CR-4 (Low, category 8);
  - CR-5 (Medium, category 1, Design Impact).
- Material score or classification changes: baseline. Category 1: 7. Category 8: 9.5. Category 10: 8. Overall: 9.5.
- Recommended recipient: `/implementation_engineer` (CR-1 to CR-4, Local Fix); `/solution_designer` (CR-5, Design Impact)
- Remaining risks or uncertainty: the live engine paths (the pull, the kept rebuild with named volumes, the in-place update) are untested until API/E2E.

### CRR-002 — Delta review of the CRR-001 fixes and the empty Agents view

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The diff `32984bde4e..e49777df4c` stays within the files and behavior of CR-1 to CR-5, plus their tests and docs. No shared interface or stored shape changed. The extensions and skills commits are unchanged.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-002); CR-1 to CR-5
- Relevant solution revision IDs: SR-020 / DEC-039 (`55f2f2ef1e`)
- Relevant architecture-review revision IDs: ARCH-REV-002 (unchanged)
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-001, Fail, 9.5/10
- Current authoritative result: `Pass`, 10/10, at superrepo `e49777df4c`, extensions `a0eb4a5`, skills `c30007e`
- What changed in the review result and why: every finding is fixed as required and verified in the code; no new finding.
- Supported product scenario / material-premise basis changes: none. S-3 is now satisfied through DEC-039.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-1 | Open, High | Resolved | IR-002 | `computer-docker.ts` `daemonMessageOf` and the non-200 branch of `pullImage`; `computer-docker-pull.test.ts` (a scripted socket; `COMPUTER_IMAGE_UNKNOWN`; an offline reason stated once) |
| CR-2 | Open, High | Resolved | IR-002 | `managedComputersStore.ts` `confirmDelete` (forgets only after the node accepted the Delete) and `confirmRemoveEngine` (forgets only after the Remove succeeded); `useControlledComputerNodes.ts` `forget` → `nodeStore.removeRemoteNode`; `ExtensionDialogs.vue:91`; specs for the store, the composable and the dialog |
| CR-3 | Open, Medium | Resolved | IR-002 | `ComputerStopReason` deleted from `computer-lifecycle.ts` |
| CR-4 | Open, Low | Resolved | IR-002 | `computer-manager.ts:69-72` |
| CR-5 | Open, Medium (Design Impact) | Resolved | SR-020 / DEC-039; IR-002 | `NodeAgentsEmpty.vue` and `AgentList.vue`'s empty branch (no search; not the embedded window); `computers.using.*` in en and zh-CN; `AgentList.spec`; IMP-29 R10 |

- New or remaining finding IDs: None
- Material score or classification changes:
  - category 1: 7 → 10;
  - category 8: 9.5 → 10;
  - category 10: 8 → 10;
  - overall: 9.5 → 10.
- Recommended recipient: `/api_e2e_engineer`; then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: the live engine paths are left to API/E2E: the pull, the kept rebuild with named volumes, the in-place update, and Delete removing the node entry in the desktop app.

### CRR-003 — Failure origin of F-808-1: stale VM mounts after a failed engine start

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: the API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-001, Fail 77.9%); F-808-1; cases SKL-R, SKL-08 and SKL-09
- Relevant solution revision IDs: N/A (DEC-040 limits the evidence, unchanged)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-002 (the code under test)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-002, Pass, 10/10
- Current authoritative result: `Fail`. CR-6, `Local Fix` → `/implementation_engineer`.
- What changed in the review result and why:
  - SKL-R reproduces F-808-1 with the real code (`SKL-R/run.log` 98-132). A failed `role.start` leaves the VM running, unknown to core (`computer-engine.ts:62-82`; `computer-manager.ts:432-433`).
  - The next start takes the package's `Running` branch (`index.mjs:558`), which writes no `lima.yaml` and does not boot. Core still records `applied = hostFolders` (`computer-engine.ts:75`), so `applied` is false.
  - Both pieces date from 770. They became a defect when 808 made the folder list change between starts and added `applied`, so this is this ticket's defect.
  - It is also a gap in the earlier review: CRR-001 traced DS-002 through the package's `start`, but not its `Running` branch.
  - The first SKL-r3 Docker timeout is `Unclear`, held for evidence (R-6), and not attributed.
- Supported product scenario / material-premise basis changes: S-7 added (a Supported Explicit Edge Scenario).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-1…CR-5 | Resolved (CRR-002) | Resolved, unchanged | API-REV-001 | not touched by F-808-1. API-REV-001 reports the unknown image and the exchange passing in the same-fixture continuation |

- New or remaining finding IDs: CR-6 (High, category 1, open)
- Material score or classification changes: category 1's rationale is now 7 (CR-6). The full scorecard is re-scored at the next implementation review.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - the cause of the first Docker timeout (collect the guest `journalctl -u docker` and Lima's host-agent logs if it recurs);
  - API/E2E's open items: AE-03/04, QR-002, the packaged DSK-APP, a clean full SKL run, and the final Mac run.

### CRR-004 — Delta review of the CR-6 fix

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`
  - Superrepo `92cd7ce4c1..49e54cf513`: outside `tickets/`, only `computer-engine.ts`, its unit test, and the `computers.md` and `extensions.md` paragraphs.
  - Extensions `a0eb4a5..d2bf61e`: only the `start` of `index.mjs` and one package test.
  - The web and the skills are untouched.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-003); CR-6
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001 (the trigger of CR-6)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-003, Fail (CR-6)
- Current authoritative result: `Pass`, 10/10, at superrepo `49e54cf513` (CRR-003 cherry-picked on top as `3e361ed1bf`), extensions `d2bf61e`, skills `c30007e`
- What changed in the review result and why: CR-6 is fixed in both owners, as required.
  - The package restarts a running machine whose `lima.yaml` mounts differ from the request: `index.mjs:204`, `:563-565`.
  - Core stops the provider after a rejected start in the same epoch: `computer-engine.ts:70-73`, `:116`.
  - Tests on both sides fail on the old code.
  - `index.mjs` is at 580 non-blank lines, exactly SR-019's bound.
- Supported product scenario / material-premise basis changes: none. S-7 is satisfied. A new residual risk is held for evidence: a retry now gets a fresh boot and a fresh 60 s Docker deadline.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-6 | Open, High (CRR-003) | Resolved | IR-003 | `index.mjs:204, 550-569` at `d2bf61e`; `computer-engine.ts:70-73, 112, 116` at `49e54cf513`; tests `tests/computer-engine.test.mjs:331`, `computer-engine.test.ts:92, 106, 122`; IMP-30 60/60, IMP-31 718/718, IMP-32 typecheck |
| CR-1…CR-5 | Resolved (CRR-002) | Resolved, unchanged | — | not touched by IR-003 |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 is back from 7 to 10; overall 10/10.
- Recommended recipient: `/api_e2e_engineer`; then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - real-VM proof: SKL-R, then SKL-08/09;
  - the cause of R-6, and whether a fresh boot on retry still meets the 60 s deadline under load;
  - `index.mjs` has no line headroom left (FU-808-04).

### CRR-005 — Failure origin of F-808-2: the failed update shows no steps

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 5
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: the API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-REV-002, Fail 78.6%); F-808-2; SKL-11 and SKL-11-card (AC-027)
- Relevant solution revision IDs: SR-023 (`requirements-doc.md` at `fd8519f495`)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-003 (the code under test)
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-004, Pass, 10/10
- Current authoritative result: `Fail`. CR-7, `Design Impact` → `/solution_designer`.
- What changed in the review result and why:
  - The card shows only "Update to 1.0.1 failed: The virtual machine did not start: … timed out after 180000 ms" (`ExtensionCard.vue:70`, from `extension-manager.ts:455`). AC-027's negative clause asks for steps.
  - The design promises "the steps text" only in its risk table (`design-spec.md:906`). It defines no failure set, no content and no owner, and its file mapping has no such text (`:772`, `:787`).
  - So the implementation followed an incomplete design. The package is also at SR-019's 580-line bound.
  - This differs from API/E2E's preliminary Local Fix, because the behavior is not defined yet.
  - Why the VM didn't boot is `Unclear`, held for evidence (R-7). A lead, not a cause: a forced lifecycle stop 0.7 s before the boot.
  - Recovery of the pinned package is fine: the stamp is written last, the retry redoes every step, and the disk, login and files are intact.
- Supported product scenario / material-premise basis changes: S-8 added (a failed in-place update; supported).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-6 | Resolved (CRR-004) | Resolved, confirmed on the real VM | API-REV-002 | round-2 SKL-R (the provider is stopped, all three mounts applied); live SKL-08/09 pass; QR-002 |
| CR-1…CR-5 | Resolved | Resolved, unchanged | — | not touched |

- New or remaining finding IDs: CR-7 (Medium, category 1, Design Impact, open)
- Material score or classification changes: category 1's rationale is now 8 (CR-7). It is not re-scored in a failure-origin round.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - the boot-failure cause (R-7);
  - no package headroom for a text (FU-808-04);
  - API/E2E's open items: AE-03/04/05, DSK-APP, and the final Mac run.

### CRR-006 — Delta review of the update-failure steps (C-J)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review`. `3a6ac7441b..1509763a63` touches only C-J's files, their tests and docs: one nullable field, unchanged set and clear moments. The extensions and skills are unchanged.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-004); CR-7
- Relevant solution revision IDs: SR-024 / DEC-042 (`ec65a9b62c`, `3a6ac7441b`)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002 (the trigger of CR-7)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-005, Fail (CR-7, Design Impact)
- Current authoritative result: `Pass`, 10/10 (9.95), at superrepo `1509763a63` (CRR-005 cherry-picked on top as `acbe44fbdc`). One open `Low`: CR-8.
- What changed in the review result and why:
  - CR-7 is implemented as C-J decides:
    - set in `runUpdate`'s catch (`extension-manager.ts:458`); cleared when an Update starts (`:132`) and on Remove (`:164`);
    - `message` unchanged for every extension (`:360`);
    - the steps render only on the engine card with a failure (`ExtensionsManager.vue:48-49`, slot `ExtensionCard.vue:83`);
    - the texts equal design-spec.md:948-951 in en and zh-CN.
  - New CR-8: `ExtensionItemGql`'s doc comment now sits above `ExtensionUpdateFailureGql` (`api/graphql/types/extensions.ts:15-24`).
- Supported product scenario / material-premise basis changes: none. S-8 is satisfied.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-7 | Open, Medium (Design Impact, CRR-005) | Resolved | SR-024 / DEC-042; IR-004 | the lines above; `extension-manager.test.ts`, `ExtensionsManager.spec.ts`, `engineUpdateStepsCatalog.spec.ts`; IMP-33 to IMP-39 |
| CR-1…CR-6 | Resolved | Resolved, unchanged | — | not touched by IR-004 |

- New or remaining finding IDs: CR-8 (Low, category 8, open)
- Material score or classification changes: category 1 is back from 8 to 10; category 8 is 9.5 (CR-8).
- Recommended recipient: `/api_e2e_engineer`; then an informational note to `/implementation_engineer` naming CR-8
- Remaining risks or uncertainty:
  - `updateFailure` is in memory only, so a server restart forgets it (unchanged behavior);
  - the live update error and its retry are API/E2E's;
  - the SKL-11 boot cause stays R-7.

### CRR-007 — Full re-audit of the update path (SR-025)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 7
- Review scope: `Full Re-Audit` of the update path. SR-025 changes a persisted value (the stamp's `"replacing"`), a shared interface (`swapIn` returns `PackageSwap`) and every extension's Install, layered on the CR-6 and CR-7 fixes. Every exit of an Update and an Install was traced again, and all 11 categories re-scored. The rest of the change is untouched since CRR-006.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-005); the Linux team's AR27-005/006
- Relevant solution revision IDs: SR-025 / DEC-043 (`dd98ab1d03`)
- Relevant architecture-review revision IDs: ARCH-REV-003 (Pass, `9b4e045e34`, notes 6–7)
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: N/A (API-REV-002 was the trigger of CR-7)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-006, Pass. SR-025 superseded it before API/E2E used it.
- Current authoritative result: `Pass`, 9.9/10 (109/11), at superrepo `aaec5ea6ea` and extensions `7990933`; skills `c30007e` unchanged. Open `Low`s: CR-8 and CR-9.
- What changed in the review result and why:
  - Package (`index.mjs` at `7990933`):
    - the marker is written after the downloads (`:509`) and before the first `placeProgram` or VM start (`:476`);
    - every stamp write is a temporary file renamed over (`:240-244`);
    - the full stamp is written last (`:495`);
    - `readStamp` accepts the marker (`:229-238`), and `status` and `start` refuse with "Not set up" (`:622`, `:566`);
    - the retry redoes every marked program (`:245`).
  - Core:
    - `swapIn` restores `package.old` on a refused publish, names both errors when the restore fails too, and returns the leftover (`extension-package-installer.ts:67-77`);
    - Install clears `updateFailures` (`extension-manager.ts:118`).
  - Web: the texts equal design-spec.md:966-969.
  - New CR-9 (Low, category 1): after a double publish failure, the log line still says "the installed version stays" (`extension-manager.ts:458`).
- Supported product scenario / material-premise basis changes: S-9 (each failure point of a failed Update, design-spec.md:944-951) added and used; S-10 (a crash between `swapIn`'s two renames) rejected.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8 | Open, Low (CRR-006) | Open, Low | — | `api/graphql/types/extensions.ts:15-24` at `aaec5ea6ea` unchanged |
| CR-1…CR-7 | Resolved | Resolved, unchanged | SR-025 revises CR-7's texts | CR-7's steps now carry SR-025's texts (`EngineUpdateSteps.vue`, en and zh-CN) |

- New or remaining finding IDs: CR-9 (Low, category 1, new); CR-8 (Low, category 8, open)
- Material score or classification changes: category 1 is 9.5 (CR-9); category 8 stays 9.5 (CR-8); all others are 10.
- Recommended recipient: `/api_e2e_engineer` (the failed Update and its retry on the real VM first); then an informational note to `/implementation_engineer` naming CR-8 and CR-9
- Remaining risks or uncertainty:
  - The real-VM failure and retry are still API/E2E's.
  - The publish and restore failures are proved only by injected errors.
  - `index.mjs` has 11 lines left under the 600 bound (FU-808-04).
  - The SKL-11 boot cause stays R-7.

### CRR-008 — Proportional review of API/E2E's durable test changes

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the nine durable test paths changed in `5168fb45c4..1e0be2bc2d`. Outside `tickets/`, that range changes no production file.
  - Added: the SKL live suite and its helper `engine-test-node.ts`, and `SharedFolderRow.spec.ts`.
  - Updated: the CEL, CMP, application-computers and RDC suites, `test-engine-host.mjs`, and the phone fixture (Rule 9 baseline fix `5e9b989630`).
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-003 Pass, 95.0%)
- Relevant solution revision IDs: SR-025 / DEC-043 (and DEC-040, DEC-041 for the residual owner checks)
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-007, Pass (implementation review)
- Current authoritative result: `Pass`, no findings, at `1e0be2bc2d`
- What changed in the review result and why:
  - The tests assert the contract: the VM's mounts, the binds, the refusal codes, the same disk after the Update, the volumes gone after Delete, the released records file left untouched.
  - The shared helper is extracted, not copied.
  - The live suite is gated, isolated, and cleans up by exact name.
  - The phone fixture makes its race happen on purpose (Rule 12).
  - No skip, and no case removed.
  - The live failed-Update probe is temporary evidence. The durable proof of the marker is the package tests (IMP-40) and the core unit tests (IMP-42).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8, CR-9 | Open, Low (CRR-007) | Open, Low, unchanged | — | source findings; not in this review's scope |

- New or remaining finding IDs: none from this review
- Material score or classification changes: N/A (no scorecard in a test-code review)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the owner checks of DEC-040 before the personal merge (the final Mac install, CEL-03 and CMP with the founder's word, `/opt`, Finder); AC-012 belongs to the Linux build (DEC-041).

### CRR-009 — Review of the base merge (DR-001)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 8
- Review scope: `Targeted Delta Review` of the base merge `3d8ddd65d6` (parents `fc62797871` and `origin/personal` `441b6f8666`; merge-base `a8d348cd22`).
  - 296 incoming files. Each equals its version in the base, except the 7 that both sides changed.
  - 3 conflicts resolved by hand; 4 automatic merges read on both sides.
  - The rerun plan was checked against the four groups of `reusing-test-results.md`.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-006, "Base merge (round 6, DR-001)"); the delivery engineer's DR-001
- Relevant solution revision IDs: SR-025 (unchanged)
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-003 (the validated basis before the merge)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: CRR-007, Pass (implementation); CRR-008, Pass (test-code)
- Current authoritative result: `Pass`, 9.9/10, at `3d8ddd65d6` (records `fe1f4774cd`). Open `Low`s: CR-8, CR-9, CR-10.
- What changed in the review result and why:
  - The resolutions keep both sides: 808's optional `runLookupStore` and 810's `workerStderrEcho` (`build-application-platform-runtime.ts:92-94`, `:112`, `:197`). Studio passes `null`; the standalone host passes `process.stderr`.
  - The phone probe takes the base's file, which fixed the same MSP-83-5 race (one mechanism remains).
  - New CR-10 (Low, category 5): `ComputersPanel.vue:90` imports a helper from `components/settings/`. The base's strict module-cycles check flags it (`IMP-52…log:54`). It has been there since round 1, a gap in my CRR-001 dependency check, which compared only the server graph.
  - Two server edges were flagged by the same check and rejected as planned (R-11, R-12).
  - The Blocked integrations are an environment block (R-13), not a finding.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8, CR-9 | Open, Low | Open, Low, unchanged | — | the merge does not touch their lines |
| CR-1…CR-7 | Resolved | Resolved, unchanged | — | no incoming file touches their code |

- New or remaining finding IDs: CR-10 (Low, category 5, new); CR-8, CR-9 (Low, open)
- Material score or classification changes: category 5 is 9.5 (CR-10)
- Recommended recipient: `/api_e2e_engineer`; then an informational note to `/implementation_engineer` naming CR-8, CR-9 and CR-10
- Remaining risks or uncertainty:
  - The 5 Blocked integrations need `pnpm install`, which takes the owner's word.
  - The merge was checked under load above DEC-040's bound.
  - API/E2E still has to run MSP-83, CFA-01…11, AC-023 and SKL-09, and the configuration E2Es on the merged commit.

### CRR-010 — Proportional test-code review after the base merge

- Canonical review report updated: `api-e2e-test-review-report.md` (round 2)
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: the durable test delta of API-REV-004. It has none: `git diff --name-only ce0090cf94 5ac5c30a43 -- ':!tickets'` is empty.
  - The eight CRR-008 paths other than the phone fixture are unchanged since `43e9ecb7e7`.
  - The phone fixture equals `441b6f8666` through the merge, as examined in CRR-009.
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-004 Pass, 95.0%)
- Relevant solution revision IDs: SR-026 / DEC-044 (the offline install for the integration setup)
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: CRR-009 Pass (implementation); CRR-008 Pass (test-code)
- Current authoritative result: `Pass`, no findings, at `5ac5c30a43`
- What changed in the review result and why: nothing new to review. The run on the merged commit agrees with the reviewed code:
  - MSP-83-1…6, with -5 in both orders;
  - CFA-01…11 and CFA-DS013;
  - SKL-09;
  - the 5 formerly blocked integrations and the configuration E2Es.
- Supported product scenario / material-premise basis changes: none
- New or remaining finding IDs: none from this review; the source Lows CR-8, CR-9, CR-10 are open
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the founder's Mac gate before the personal merge (DEC-040); AC-012 belongs to the Linux build (DEC-041); FU-808-06.

### CRR-011 — Review of the beta.8 merge (DR-002)

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 9
- Review scope: `Targeted Delta Review` of the merge `38db0eeebc` (parents `c69052d922` and `origin/personal` `5e81330a61`; merge-base `441b6f8666`).
  - 145 incoming paths, each blob-equal to the base except the 4 that both sides changed.
  - Two locale files resolved by hand; two docs merged automatically.
  - The rerun plan was checked against the four groups.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-007, "Base merge (round 7, DR-002)"); the delivery engineer's DR-002
- Relevant solution revision IDs: SR-025, SR-026 (unchanged)
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-004 (the validated basis before this merge)
- Relevant delivery revision IDs: DR-002
- Prior authoritative result: CRR-009 Pass (implementation); CRR-010 Pass (test-code)
- Current authoritative result: `Pass`, 9.9/10 (carried), at `38db0eeebc` (records `536b2d48e1`). No new finding.
- What changed in the review result and why:
  - Each locale keeps 808's removal of the unused `ComputersPanel.starting` and adds 778's `DelegatedLaunchList.team` (`{count}`, filled by `localizationRuntime.ts:56-57`). Each differs from the base only by the removed key.
  - The docs add only 778's text.
  - The incoming `computerToolResult.ts` is a pure extraction into `toolResultRecord.ts` and still reads `computerId`.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8, CR-9, CR-10 | Open, Low | Open, Low, unchanged | — | none of their files is among the 145 incoming paths; IMP-65 still lists CR-10's edge |
| CR-1…CR-7 | Resolved | Resolved, unchanged | — | no incoming file touches their code |

- New or remaining finding IDs: none new; CR-8, CR-9, CR-10 (Low, open)
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer` (PANEL CP-02; CMP-03/06 and DSK-06 assessment); then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: the remote delegation intersections (CMP-03/06, DSK-06) are API/E2E's to assess. The founder's Mac gate (DEC-040) comes before the personal merge.

### CRR-012 — Proportional test-code review after the beta.8 merge

- Canonical review report updated: `api-e2e-test-review-report.md` (round 3)
- Review entry point and round: Successful API/E2E Test-Code Review, round 3
- Review scope: the durable test delta of API-REV-005. It has none: `git diff --name-only 0dda869e97 af80c339ac -- ':!tickets'` is empty.
  - The eight CRR-008 paths other than the phone fixture are unchanged since `43e9ecb7e7`.
  - The phone fixture equals beta.8's (autobyteus-778's `cbddc6aef7`), with no 808 edit left in it.
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-005 Pass, 95.0%)
- Relevant solution revision IDs: SR-025, SR-026 (unchanged)
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-005
- Relevant delivery revision IDs: DR-002
- Prior authoritative result: CRR-011 Pass (implementation); CRR-010 Pass (test-code)
- Current authoritative result: `Pass`, no findings, at `af80c339ac`
- What changed in the review result and why: nothing new to review. PANEL CP-02 and the delegation assessment are evidence for the merged commit.
- Supported product scenario / material-premise basis changes: none
- New or remaining finding IDs: none from this review; the source Lows CR-8, CR-9, CR-10 are open
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the founder's Mac gate (DEC-040), with CMP in it; AC-012 belongs to the Linux build (DEC-041); FU-808-06.

### CRR-013 — Review of SR-027 (contract version 4) and the three Lows

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 10
- Review scope: `Targeted Delta Review`. `5d159078a5..b107081ab4` changes, outside `tickets/`:
  - two constants and comments in `extension-description.ts`;
  - the lines of CR-8, CR-9 and CR-10;
  - the engine fixtures and tests, and two docs.
  `7990933..eeb89b5` changes `extension.json`, the packer's rule, comments, the README and the package test.
- Triggering role, report path, and finding or case IDs: the implementation engineer, `implementation-handoff.md` (IR-008); DR-003 → SR-027
- Relevant solution revision IDs: SR-027 / DEC-045 (`efa4fc5d82`)
- Relevant architecture-review revision IDs: ARCH-REV-004 (Pass, note 8)
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: N/A (next)
- Relevant delivery revision IDs: DR-003
- Prior authoritative result: CRR-011 Pass (implementation); CRR-012 Pass (test-code)
- Current authoritative result: `Pass`, 10/10 (9.95), at `b107081ab4` / `3952beb94d`, extensions `eeb89b5`. One open `Low`: CR-11.
- What changed in the review result and why:
  - Core reads `computer-engine` only from version 4 and supports `[1, 2, 3, 4]`.
  - The package declares 4, and the packer refuses the role below 4.
  - Every engine fixture moved from 3 to 4, and every "newer" fixture from 4 to 5. A search for `contractVersion: 3` and `4` outside `tickets/` finds only the intended ones.
  - The released apps give `newerAutoByteus` (IMP-70).
  - CR-8, CR-9 and CR-10 are verified resolved.
  - New CR-11 (Low): three headers still say "versions 1 to 3".
- Supported product scenario / material-premise basis changes: DEC-045 replaces SR-017's premise that "contract v3 is unreleased". R-14 (a version-3 engine in this app) is rejected: none was published, and the packer refuses one.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-8 | Open, Low | Resolved | IR-008 | `ExtensionItemGql`'s comment directly above its class |
| CR-9 | Open, Low | Resolved | IR-008 | `extension-manager.ts:458`; the double-failure test asserts the absence |
| CR-10 | Open, Low | Resolved | IR-008 | `autobyteus-web/utils/computerTitle.ts` (100% rename); five imports; IMP-81 without the web edge |
| CR-1…CR-7 | Resolved | Resolved, unchanged | — | not touched |

- New or remaining finding IDs: CR-11 (Low, category 8, new)
- Material score or classification changes: categories 1 and 5 back to 10; category 8 is 9.5 (CR-11)
- Recommended recipient: `/api_e2e_engineer` (the real-VM start on the final pair); then an informational note to `/implementation_engineer` naming CR-11
- Remaining risks or uncertainty: the strict module-cycles comparison after delivery integrates `7f37c1d1c5`; the Linux build declares 4 at 808's merge.

### CRR-014 — Proportional test-code review of the SR-027 delta

- Canonical review report updated: `api-e2e-test-review-report.md` (round 4)
- Review entry point and round: Successful API/E2E Test-Code Review, round 4
- Review scope: there is no durable test change by API/E2E (`e69fa6cbb3..bd66285841` outside `tickets/` is empty). IR-008 changed two durable e2e lines: `test-engine.ts:125` (the stand-in at 4) and `computer-engine-live.e2e.test.ts:153` (the newer engine at 5).
- Triggering role, report path, and finding or case IDs: API/E2E, `api-e2e-execution-coverage-report.md` (API-REV-006 Pass, 95.0%)
- Relevant solution revision IDs: SR-027 / DEC-045
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-006
- Relevant delivery revision IDs: DR-003
- Prior authoritative result: CRR-013 Pass (implementation); CRR-012 Pass (test-code)
- Current authoritative result: `Pass`, no findings, at `bd66285841`
- What changed in the review result and why:
  - The two fixture lines keep their cases' meaning under the version-4 boundary, and they ran in CEL-01.
  - The SKL suite takes the real package's version with no edit. SKL-02 and SKL-03-r2 ran on it: only the four intended mounts.
- Supported product scenario / material-premise basis changes: none
- New or remaining finding IDs: none from this review; source CR-11 (Low) open
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - the strict module-cycles comparison after `7f37c1d1c5` is integrated (IMP-80);
  - the founder's Mac gate (DEC-040);
  - AC-012 in the Linux build's gate (DEC-041).
