# API/E2E Revision Record

| Revision ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | CRR-002 Pass, round 1, code reviewer | SR-021 DEC-040 / ARCH-REV-002 / IR-002 | N/A | Fail, 77.9% |
| API-REV-002 | CRR-004 Pass, round 2, code reviewer | SR-022/023 DEC-041 / ARCH-REV-002 / IR-003 | Fail F-808-1, 77.9% | Fail F-808-2, 78.6% |
| API-REV-003 | CRR-007 Pass, round 3, code reviewer | SR-024/025 DEC-042/043 / ARCH-REV-003 / IR-004/005 | Fail F-808-2, 78.6% | Pass, 95% |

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
