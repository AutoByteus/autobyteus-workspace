# API/E2E Revision Record

| Revision ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | CRR-002 Pass, round 1, code reviewer | SR-021 DEC-040 / ARCH-REV-002 / IR-002 | N/A | Fail, 77.9% |
| API-REV-002 | CRR-004 Pass, round 2, code reviewer | SR-022/023 DEC-041 / ARCH-REV-002 / IR-003 | Fail F-808-1, 77.9% | Fail F-808-2, 78.6% |
| API-REV-003 | CRR-007 Pass, round 3, code reviewer | SR-024/025 DEC-042/043 / ARCH-REV-003 / IR-004/005 | Fail F-808-2, 78.6% | Pass, 95% |
| API-REV-004 | CRR-009 Pass, round 4, code reviewer after DR-001 | SR-026 DEC-044 / ARCH-REV-003 / IR-006 | Pass, 95% before base refresh | Pass, 95% on merge |
| API-REV-005 | CRR-011 Pass, round 5, code reviewer after DR-002 | SR-026 DEC-040/041/044 / ARCH-REV-003 / IR-007 | Pass, 95% on beta.7 | Pass, 95% on beta.8 |
| API-REV-006 | CRR-013 Pass, round 6, code reviewer after DR-003 | SR-027 DEC-045 / ARCH-REV-004 / IR-008 | Pass, 95% before contract correction | Pass, 95% on contract 4 |

## API-REV-001 — Mac real engine and interrupted-start recovery

Baseline after implementation review. No prior failure resolution. See api-e2e-coverage-investigation.md for authority and api-e2e-execution-coverage-report.md Cases and Durable Coverage Changed for the seven paths. Added SKL, shared the CEL node, updated stale records, mount, list and progress expectations. Real engine suites, access exchange, two local releases, in-place Update and browser panel exercised; startup timeout followed by failed retries. Isolated the list mismatch on service recovery with SKL-R, real state owners and scripted Lima/Docker.

F-808-1 → failure-origin review, recommended Local Fix by implementation engineer. Recheck SKL-R first, then affected live restart/kept cases; complete AE-03/04, QR-002, desktop DSK-APP and remaining proof per report, respecting DEC-040. No unverified-risk waiver.

## API-REV-002 — Verify CR-6, inspect failed real Update

Trigger: code reviewer CRR-004 Pass after CRR-003 failure-origin review and IR-003 at 49e54cf513, X d2bf61e. Prior API-REV-001, Fail 77.9%. No architecture change. SR-022 DEC-041 makes AC-012 the Linux build's own gate, SR-023 corrects AC-004/005 wording.

- F-808-1 resolved: identical SKL-R, real SKL-08/09, and same/different Running mounts in QR-002 passed. R-6 first Docker timeout did not recur; still not attributed. New QR-002 comparison (333 ms additional), four-mount real guest, Linux rules and renderer actions passed. Added durable SharedFolderRow.spec.ts; prior seven durable paths retained.
- New F-808-2: SKL-11 failed after the guest SSH forwarder stopped. Same disk, files and login recovered; host binaries changed, server did not. SKL-11-card exposed the raw timeout without instructions. Recommend implementation Local Fix for missing steps and independent review of the observed Lima failure (deeper cause unclear). Do not treat this as a recurrence of R-6.
- Result Fail 78.6%. See api-e2e-execution-coverage-report.md API-REV-002 Cases, Acceptance-Criteria Proof delta, preliminary classification and Next Round items. Failure-origin review now, not successful-test review. Recheck SKL-11-card and live upgrade first when corrected, without discarding the passing evidence for CR-6.

## API-REV-003 — failed Update, retry and real packaged desktop

Trigger: code reviewer CRR-007 Pass at 5168fb45c4 on IR-005 aaec5ea6ea, X 7990933, skills c30007e. CRR-005 classified F-808-2 as CR-7 design impact. SR-024/025, DEC-042/043, ARCH-REV-003; CRR-006 superseded before execution. Prior API-REV-002, Fail 78.6%.

| Prior case / finding | Previous | Resolution now | Proof |
|---|---|---|---|
| F-808-1 stale mounts | resolved in round 2 | retained by impact; same behavior in successful desktop boot | R2 SKL-R, SKL-08/09, QR-002; R3 DSK-APP |
| F-808-2 failed Update without steps | SKL-11 and card Fail | Resolved: replacing state, refused Start, specific alert and three retry steps; successful upgrade of same VM, kept login and data. Failed download leaves old working. No attribution of the original SSH failure. | R3 SKL-11, SKL-11-card, CEL, IMP-40…46, DSK-APP Remove |

- Rechecked the update path first, including deliberate guest boot refusal, then renderer and broad gates. Reused unaffected earlier cases. Fresh Mac build repeated from a clean clone after fixing test store selection. Isolated package proved Open, controlled window, Delete and engine Remove. A populated Lab opened Chat, then Agents showed Daily Assistant, not the conditional zero-agent illustration (DEC-039).
- Sole durable delta this round: separate baseline fix 5e9b989630, autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs. Of the 149 phone cases, 148 passed on the whole run; MSP-83-5 reproduced as a button disappearing before the other click, then passed both command orders alone with the fixture correction. FU-808-06 separate, not blocking.
- Updated investigation, test progress, execution report (R3 Cases, current Acceptance-Criteria Proof, scorecard, cleanup) and evidence/api-e2e/round3. Pass 95%, no open in-scope failure. Next owner Code Reviewer for proportional test review of all nine paths. CR-8/9 Low, first timeout causes uncertain. User's Mac final gate under DEC-040 and Linux build gate DEC-041 remain separate.

## API-REV-004 — integrated validation after DR-001

Trigger: /code_reviewer CRR-009 Pass (IR-006, DR-001 Local Fix). Prior API-REV-003 Pass 95%, CRR-008. No change in intended behavior. Integrated commit 3d8ddd65d6 = fc62797871 plus 441b6f8666. X 7990933 and skills c30007e unchanged. SR-026 DEC-044, clarified at 786ec28d95, arranged the isolated frozen install. No host install or waiver.

| Prior issue | Previous | Resolution now | Proof |
|---|---|---|---|
| DR-001 conflicts | no integrated result | both Studio/standalone inputs and one mobile race mechanism on the merge | MERGE-app, AE-05 including both MSP-83-5 orders, CFA and SKL-09 |
| IMP-54/55 | missing tar; 5 files blocked by contract 6 | offline frozen lock, rebuilt server, devkit and Brief Studio contract 7, all 17 tests in the five files passed | MERGE-deps, MERGE-prepare, MERGE-int |
| F-808-1/2 | resolved in R2/R3 | unchanged, prior evidence retained | R2 QR-002 + SKL-R, R3 SKL-11 and card |

No new permanent tests. Eight CRR-008 paths unchanged, phone file replaced with the reviewed base version in IR-006. Three focused probes in the ticket exercised real application exclusion and a user agent with a kept computer. Reuse by impact per IR-006. Updated investigation, test progress, execution report R4 Cases, Acceptance-Criteria Proof and confidence, evidence/api-e2e/round4. Current Pass 95.0% after required live validation. No open API/E2E failure. Return to Code Reviewer for proportional review of integrated results including reuse of CRR-008. Open Low CR-8/9/10; FU-808-06 separate. DEC-040 final user Mac gate and DEC-041 Linux gate remain outside this round.

## API-REV-005 — beta.8 merge after DR-002

- Trigger: /code_reviewer, code-review-report.md CRR-011 Pass, IR-007 Local Fix (38db0eeebc, 5e81330a61 into c69052d922). No behavior or authority change. Prior failure resolution: none pending; F-808-1/2 remain resolved under R2/R3. DR-002 lacked merged evidence; IMP-60…69, PANEL CP-02 and the peer-path assessment now cover the intersections.
- Reused the eight reviewed paths and earlier unaffected proof. No new durable change. Isolated offline copies, no install; existing panel probe on a new guest, seven successful checks including a fresh stream for the matching computer. No live model rerun: DELEGATION trace, IMP-69 and R1 CMP-03/06 and DSK-06 cover the no-choice peer effects. Retain the final CMP for DEC-040.
- Canonical investigation and execution report API-REV-005, including Cases and Acceptance-Criteria Proof; evidence/api-e2e/round5. API-REV-004 Pass 95% → 92.1% post-repository → Pass 95%. No failure IDs added; proportional test review requested. Prior Lows, final Mac and separate Linux gate unchanged. No release.

## API-REV-006 — DR-003, released hosts and the version-4 engine

- Trigger: /code_reviewer, code-review-report.md CRR-013 Pass. IR-008 after ARCH-REV-004 and SR-027/DEC-045. Validation pair b107081ab4 + X eeb89b5, skills c30007e. Prior API-REV-005 Pass 95%, CRR-012. No durable delta by API/E2E; IR-008 revised the CEL-01 and stand-in fixtures.
- DR-003 Design Impact: released beta.6–8 would install the previous package and fail on start. Resolved by version 4, not a compatibility fallback. IMP-70: all three refuse before Install. CEL-01: 5 too new, 4 offered. SKL-02/03: verified catalog, actual Install, real plain computer and only four specified mounts. Initial probe expected temp write access contrary to REQ-014; corrected with test disk and proved both denial and grant on rerun. No new product failure. F-808-1/2 remain resolved.
- Updated canonical investigation, execution report Cases and Acceptance-Criteria Proof, evidence/api-e2e/round6. Repository 92.9% → final Pass 95%. Request proportional test review. CR-11 Low. Delivery still needs strict module cycles after base integration and the separate DEC-040 Mac gate. DEC-041 Linux gate unchanged. No release.
