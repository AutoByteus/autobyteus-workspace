# API/E2E revision record · autobyteus-143
| ID | Trigger | Related | Prior | Result |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer · code-review-report.md · Round 32 initial | SR-001–003, ARCH-REV-001, IR-001, CRR-001 | N/A | Fail · 92.50% |
| API-REV-002 | Code Reviewer · code-review-report.md CRR-002 | SR-001–003, ARCH-REV-001, IR-001, CRR-001/002 | Fail · 92.50% | Pass · 99.17% |

## API-REV-001 · Default 98-path evidence and opt-in load failure
Initial investigation, progress log, execution report (Cases and Acceptance-Criteria Proof) and evidence/API-*.log. No prior failures. No durable changes beyond IR-001's approved run-session ID test trim. API-01 reuses IMP-00–13; API-03 completes AC-003's ordinary run (976 passed, one gated); API-04–06 another 8 passes and API-07 clean. API-02 opt-in 4 × 50 setup fails on I and API-02b on base; no load measurements. Local fixture likely stale. AC-003 pending Code Reviewer failure-origin decision. No broader surface can resolve the fixture error.

## API-REV-002 · Failure origin resolved; no executable change
API-02/02b: suspected pre-existing fixture failure confirmed unrelated by CRR-002 (8450287fd1), urgent FU-003. Both opt-in failures retained outside scope, not fixed or counted as passes. AC-003 proven by the ordinary gate state (API-01/03). No non-ticket changes since 36b7702df1; reused all results without any test, fixture, environment or command change. Updated investigation, progress, Cases, proof and score. No in-scope residual failure, deferral or broader validation requirement. Delivery next.
