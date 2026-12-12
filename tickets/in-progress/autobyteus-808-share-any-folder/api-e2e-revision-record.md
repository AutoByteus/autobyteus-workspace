# API/E2E Revision Record

| Revision ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | CRR-002 Pass, round 1, code reviewer | SR-021 DEC-040 / ARCH-REV-002 / IR-002 | N/A | Fail, 77.9% |
| API-REV-002 | CRR-004 Pass, round 2, code reviewer | SR-022/023 DEC-041 / ARCH-REV-002 / IR-003 | Fail F-808-1, 77.9% | Fail F-808-2, 78.6% |

## API-REV-001 — Mac real engine and interrupted-start recovery

Baseline after implementation review. No prior failure resolution. See api-e2e-coverage-investigation.md for authority and api-e2e-execution-coverage-report.md Cases and Durable Coverage Changed for the seven paths. Added SKL, shared the CEL node, updated stale records, mount, list and progress expectations. Real engine suites, access exchange, two local releases, in-place Update and browser panel exercised; startup timeout followed by failed retries. Isolated the list mismatch on service recovery with SKL-R, real state owners and scripted Lima/Docker.

F-808-1 → failure-origin review, recommended Local Fix by implementation engineer. Recheck SKL-R first, then affected live restart/kept cases; complete AE-03/04, QR-002, desktop DSK-APP and remaining proof per report, respecting DEC-040. No unverified-risk waiver.

## API-REV-002 — Verify CR-6, inspect failed real Update

Trigger: code reviewer CRR-004 Pass after CRR-003 failure-origin review and IR-003 at 49e54cf513, X d2bf61e. Prior API-REV-001, Fail 77.9%. No architecture change. SR-022 DEC-041 makes AC-012 the Linux build's own gate, SR-023 corrects AC-004/005 wording.

- F-808-1 resolved: identical SKL-R, real SKL-08/09, and same/different Running mounts in QR-002 passed. R-6 first Docker timeout did not recur; still not attributed. New QR-002 comparison (333 ms additional), four-mount real guest, Linux rules and renderer actions passed. Added durable SharedFolderRow.spec.ts; prior seven durable paths retained.
- New F-808-2: SKL-11 failed after the guest SSH forwarder stopped. Same disk, files and login recovered; host binaries changed, server did not. SKL-11-card exposed the raw timeout without instructions. Recommend implementation Local Fix for missing steps and independent review of the observed Lima failure (deeper cause unclear). Do not treat this as a recurrence of R-6.
- Result Fail 78.6%. See api-e2e-execution-coverage-report.md API-REV-002 Cases, Acceptance-Criteria Proof delta, preliminary classification and Next Round items. Failure-origin review now, not successful-test review. Recheck SKL-11-card and live upgrade first when corrected, without discarding the passing evidence for CR-6.
