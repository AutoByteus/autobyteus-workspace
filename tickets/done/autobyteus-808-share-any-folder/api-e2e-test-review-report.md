# API/E2E Test Review Report: autobyteus-808 — Shared folders and computers you manage

## Review Meta

- Review Round: 4 (CRR-014). Rounds 3 (CRR-012), 2 (CRR-010) and 1 (CRR-008) are kept below.
- Trigger (round 4): API/E2E's API-REV-006 Pass (95.0% final, 92.9% post-repository) on SR-027 / IR-008 (`b107081ab4`, extensions `eeb89b5`; CRR-013), evidence commit `bd66285841`.
- Trigger (round 3): API/E2E's API-REV-005 Pass (95.0% final, 92.1% repository) on the beta.8 merge `38db0eeebc` (IR-007, CRR-011), evidence commit `af80c339ac`.
- Trigger (round 2): API/E2E's API-REV-004 Pass (95.0% final, 92.9% post-repository) on the merged commit `3d8ddd65d6` (IR-006, CRR-009), evidence commit `5ac5c30a43`.
- Trigger (round 1): API/E2E's API-REV-003 Pass (95.0% final, 90.3% post-repository), evidence commit `1e0be2bc2d` on `codex/autobyteus-808-api-e2e`; request for a proportional review of the nine durable test paths.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-001…AC-027, DEC-040…043)
- Investigation Notes Reviewed As Context: not needed for a test-code review
- Solution Revision Record Reviewed As Context: to SR-025
- Design Spec Reviewed As Context: `design-spec.md` (SR-025): C-2, C-D, C-J, DS-011, DS-015, DS-016b, the "Discard or Rebuild" decision for the released records file
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-808-06)
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-003
- Implementation Revision Record Reviewed As Context: IR-005
- Original Code Review Report: `code-review-report.md` (CRR-007, Pass, 9.9/10)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-014`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (Cases, Durable Coverage Changed, API-REV-003)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001…003)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: `Pass` (API-REV-006; API-REV-005 in round 3; API-REV-004 in round 2, API-REV-003 in round 1)
- Final Validation Confidence: 95.0% (as API/E2E reports it; not re-scored here)
- Prior unresolved test-review findings rechecked: none open (CRR-008 had no findings)
- Project testing guideline(s) applied: the repository's `TESTING.md`, Rules 2 (never the user's AutoByteus or data), 4 (keys from the test vault only), 5 (stop what you started), 6 (assertions first), 9 (fix every failure; a baseline fix is its own commit) and 12 (assert what the product defines; make a race happen on purpose). No conflict with this skill. No discrepancy found.
- Supported Product Scenario Basis Confirmed: `Yes`

Reviewed with `git diff 5168fb45c4 1e0be2bc2d -- autobyteus-server-ts/tests autobyteus-web` and `git show 1e0be2bc2d:<path>`. Outside `tickets/`, the range changes only these nine test paths: no production file.

## Round 4 (CRR-014): the SR-027 delta (contract version 4)

- Durable test changes by API/E2E in this round: none. `git diff --name-only e69fa6cbb3 bd66285841 -- ':!tickets'` is empty; the round adds records, evidence and the temporary `round6/SKL-03-r2.sh`.
- Durable e2e changes since CRR-012 came with IR-008 (`5d159078a5..b107081ab4`), two lines:
  - `tests/e2e/computers/helpers/test-engine.ts:125`: the stand-in engine description is contract version 4, as the real package now declares.
  - `tests/e2e/computers/computer-engine-live.e2e.test.ts:153`: the "needs a newer AutoByteus" case now offers version 5, the first version this app does not support.
  Both keep their case's meaning under the new boundary (DEC-045). They ran through CEL-01 (`round6/CEL-01.json`). The unit tests of IR-008 were reviewed with the source in CRR-013.
- The other CRR-008 paths are unchanged. The SKL suite builds its engine from the real package (`enginePackage(PACKAGE, …)`), so it took version 4 with no edit; SKL-02 and SKL-03-r2 ran on it.
- Result: `Pass`, no findings.

## Round 3 (CRR-012): the delta after the beta.8 merge

- Durable test changes by API/E2E in this round: none. `git diff --name-only 0dda869e97 af80c339ac -- ':!tickets'` is empty; the round adds records and evidence only (`evidence/api-e2e/round5`).
- The eight paths CRR-008 reviewed, apart from the phone fixture, are unchanged since `43e9ecb7e7`. CRR-008's result for them stands.
- `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` is blob-equal to beta.8 `5e81330a61`. It came with the base: autobyteus-778's baseline fix `cbddc6aef7` waits for both phones' recovery commands, and that ticket reviewed it. No edit from 808 is left in it, and the merge took it unchanged (CRR-011: not among the files both sides changed).
- What this round ran is evidence, not durable test code: PANEL CP-02 through the refactored result reader, and the assessment of CMP-03/06 and DSK-06 against 778's delegation paths (`DELEGATION.log`), without live spend. CMP stays in the founder's final gate (DEC-040).
- Result: `Pass`, no findings.

## Round 2 (CRR-010): the integrated delta after the base merge

- Durable test changes by API/E2E in this round: none. `git diff --name-only ce0090cf94 5ac5c30a43 -- ':!tickets'` is empty; the round adds only ticket docs, evidence and three temporary probes (`cfa-merged.mjs`, `cfa-exclusion.sh`, `skl-09-merged.sh`).
- The eight paths CRR-008 reviewed, apart from the phone fixture, are unchanged since `1e0be2bc2d`'s parent `43e9ecb7e7`: `git diff --name-only 43e9ecb7e7 5ac5c30a43` over them is empty. CRR-008's result for them stands.
- `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` changed in the merge, not by API/E2E. It is blob-equal to `origin/personal` `441b6f8666` (autobyteus-789's baseline fix `aeb6f88677`). CRR-009 examined that resolution: one mechanism holds each phone's outgoing `CONTINUE_TURN` and checks one `accepted` and one `already_continued`. The ticket's own fixture (`5e9b989630`, reviewed in CRR-008) is gone. API/E2E's run agrees: MSP-83-1…6 pass, and -5 passes in both orders (`evidence/api-e2e/round4/AE-05-summary.json`).
- The merge's required intersections ran on `3d8ddd65d6`: MERGE-int (5 files, 17 tests, the formerly blocked ones), MERGE-app (16), CFA-01…11, the extra CFA-DS013 and SKL-09. They ran through the durable suites or temporary probes, which are evidence, not durable test code.
- Result: `Pass`, no findings.

## Changed Durable Test Scope (round 1, CRR-008)

Temporary probes under `probes/api-e2e/` (for example `skl-11-recovery.sh`, `skl-recovery.sh`, `qr-002.mjs`), logs and screenshots are evidence, not durable test code. They are not reviewed here.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` | Added | UC-001…UC-024; AC-001…AC-011, AC-014…AC-021, AC-023…AC-027; QR-001, QR-003; DS-011, DS-016b | the shared folders list and kept computers on the real Computer Engine, SKL-01…SKL-12 on one node | 904 lines, one surface. The cases run in order, each from the state the one before left; the header says so and names each case's ACs |
| `autobyteus-server-ts/tests/e2e/computers/helpers/engine-test-node.ts` | Added | — | the test node, the engine handle, `until`, evidence and the package builder, shared by both engine suites | extracted from `computer-engine-live.e2e.test.ts`, not copied |
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-live.e2e.test.ts` | Updated | AC-001, AC-003, AC-005, AC-007; CR-1 | the 770 engine suite on the 808 contract | uses the extracted helper (−290 lines); a folder is now shared by name from the list; the new `stopped` text. No case removed |
| `autobyteus-server-ts/tests/e2e/computers/helpers/test-engine-host.mjs` | Updated | C-2 (`mountPoint`, `vmPathOf`) | starts a test engine with shared folders | each folder gets the mount point a node gives it (`/host/r` or `/host/w` + real path) |
| `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts` | Updated | AC-003, UC-006 (by name) | CMP-01 on the 808 contract | the folder lives in the host's AutoByteus-Shared and is asked for by `{name}`; the result asserts `access: "read"` (C-F) |
| `autobyteus-server-ts/tests/e2e/applications/application-computers-live.e2e.test.ts` | Updated | — | reads the node's records | the records' new place, `computer-lists/computers.json` |
| `autobyteus-server-ts/tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts` | Updated | the design's "Discard or Rebuild" decision for the released records file | the upgrade from Docker Desktop computers | reads the new records file. The new `releasedRecords()` asserts the released file is left exactly as it was: neither read nor deleted |
| `autobyteus-web/components/settings/sharedFolders/__tests__/SharedFolderRow.spec.ts` | Added | AC-007, AC-008 | one shared-folder row: open, copy, and Remove only for added folders | one table-driven case per kind |
| `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` | Updated (baseline fix, its own commit `5e9b989630`) | MSP-83-5 (an earlier ticket's two-phone race) | both phones press Continue before either gets the answer | Rule 9 baseline fix. See below |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Every SKL case's title names its ACs and its outcome. The header lists each case's steps and expectations. Small local helpers (`keptReady`, `binds`, `versions`, `loggedIn`) read like the steps they stand for. |
| Assertions prove approved requirements instead of incidental implementation details | Pass | The assertions check what the contract defines: <br>• the VM's mounts, compared with `/host/r` and `/host/w` paths (C-2);<br>• `docker inspect` binds;<br>• refusal codes (NOT_LISTED, AMBIGUOUS, PENDING, COMPUTER_NOT_YOURS, COMPUTER_IMAGE_UNKNOWN);<br>• the same disk inode and birth time, plus the new Lima and Docker versions, after the Update (SKL-11, DS-015);<br>• the four named volumes gone after Delete (SKL-12);<br>• no call to the host's Docker.<br>The RDC change asserts the released file's computer IDs, which is the design's decision itself. |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `EngineTestNode` and `engineOf` moved into `helpers/engine-test-node.ts` and are now used by both engine suites, with no copy left behind. `test-engine-host.mjs` builds each folder's mount point in one `shared()`. `SharedFolderRow.spec.ts` covers both kinds with one table. |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | The SKL suite is a gated live suite (`RUN_COMPUTER_ENGINE_LIVE_E2E=1`, Apple silicon, every input checked in `READY`). It uses its own node, data root, HOME, test disk, catalog and loopback site. Its `afterAll` removes exactly the computers and volumes it created, by name, then its machine, its disk image and its folders. The chained cases are a deliberate choice: one VM, about 60 minutes. Waits use `until`, bounded and labelled (Rule 12). The web spec stubs `electronAPI` and the clipboard and restores timers and globals in `afterEach`. |
| Large files remain coherent and navigable | Pass | The 904-line suite covers one surface (shared folders and kept computers on the real engine) in twelve named cases. It is not split, and needs no splitting. |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No `.skip`, `.only` or `todo`. No case removed (`git diff` shows no deleted `it(`). The old path `computers/computers.json` and the old `stopped` text are replaced, not kept beside the new ones. The helper code that moved out of `computer-engine-live` is deleted there. |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The report's Durable Coverage Changed lists the same nine paths. The cases ran: SKL-01…SKL-12 in rounds 2 and 3, RDC, CMP, CEL, AE-03 (the row spec), and AE-05-83-5 for the phone fixture. |
| Test callers and fixtures exercise an independently established supported scenario | Pass | Each case's scenario comes from an approved AC or a design flow named in its title. No case invents a path. The older-pins package (`olderPins`) reproduces a real earlier release: it checks Lima's published SHA256SUMS, and it fails if the pins were not replaced. |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps | Pass | The SKL suite goes through the real REST routes, the real agent tool calls (the scripted AGY evaluator), the GraphQL Install, Update and Remove, the real VM and the guest Docker. The phone fixture holds only the two outbound `CONTINUE_TURN` frames of its own run until both people have clicked, then releases them in the case's order. That is two people pressing at the same moment. The fixture makes the race happen every time instead of depending on Playwright's speed (Rule 12). The real node answers both commands. |

Notes, not findings:

- The live proof of a failed Update and its retry (SR-025's marker on the real VM) ran as a temporary probe, `probes/api-e2e/skl-11-recovery.sh`. The probe denies access to the VM's own test disk during the first Update. It is not a durable test, and doesn't need to be:
  - the marker, the refusals and the convergence are covered deterministically by the durable package tests (IMP-40);
  - the publish restore and the leftover are covered by core unit tests (IMP-42);
  - a durable test that changes a VM disk's file mode would be harder to keep safe than it is worth.
- `mobile-turn-failure-cases.mjs` is outside 808's product scope. It is a Rule 9 baseline fix in its own commit, and the cause is named (the first answer closed the other phone's picker within 176 ms). The separate observation about the losing phone's text is already FU-808-06.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. (FU-808-06 was recorded by API/E2E.)

## Latest Authoritative Result

- Result: `Pass` (CRR-014, round 4: no durable test change by API/E2E; IR-008's two e2e fixture lines keep their cases' meaning at version 4 and 5). Reviewed at `bd66285841` (on `e69fa6cbb3`, CRR-013 on `3952beb94d`); extensions `eeb89b5`; skills `c30007e`. Open source Low: CR-11.
- Result (round 3): `Pass` (CRR-012, round 3: no durable test change by API/E2E; the phone fixture equals beta.8's; CRR-008 stands for the other eight paths). Reviewed at `af80c339ac` (on `0dda869e97`, which carries the merge `38db0eeebc` and CRR-011); extensions `7990933`; skills `c30007e`.
- Result (round 2): `Pass` (CRR-010, round 2: no durable test change by API/E2E; the phone fixture equals the base's, examined in CRR-009; CRR-008's result stands for the other eight paths)
- Reviewed at `5ac5c30a43` (on `ce0090cf94`, which carries the merge `3d8ddd65d6` and CRR-009); extensions `7990933`; skills `c30007e`.
- Unresolved source findings: CR-8, CR-9, CR-10 (`Low`, `code-review-report.md`, CRR-009).
- Round 1 (CRR-008) result follows.
- Result (round 1): `Pass`
- Changed durable test paths reviewed: the nine paths above (two server files and one web spec added; five server files and one web e2e fixture updated; none removed)
- Unresolved finding IDs: none from this review. The source review's open `Low`s, CR-8 and CR-9 (`code-review-report.md`, CRR-007), are unchanged.
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - Reviewed at `1e0be2bc2d`. It includes `97c70c5a71`, which merges `aaec5ea6ea` and CRR-007 (`5168fb45c4`); extensions `7990933`; skills `c30007e`.
  - Still to do before the founder's personal merge (DEC-040, as API/E2E records them): the final Mac install, CEL-03 and CMP with his word, `/opt`, and the manual Finder checks. AC-012 belongs to the Linux build's gate (DEC-041).
