# API/E2E Revision Record

| Revision ID | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | CRR-002 Pass, round 1, code reviewer | SR-021 DEC-040 / ARCH-REV-002 / IR-002 | N/A | Fail, 77.9% |

## API-REV-001 — Mac real engine and interrupted-start recovery

Baseline after implementation review. No prior failure resolution. See api-e2e-coverage-investigation.md for authority and api-e2e-execution-coverage-report.md Cases and Durable Coverage Changed for the seven paths. Added SKL, shared the CEL node, updated stale records, mount, list and progress expectations. Real engine suites, access exchange, two local releases, in-place Update and browser panel exercised; startup timeout followed by failed retries. Isolated the list mismatch on service recovery with SKL-R, real state owners and scripted Lima/Docker.

F-808-1 → failure-origin review, recommended Local Fix by implementation engineer. Recheck SKL-R first, then affected live restart/kept cases; complete AE-03/04, QR-002, desktop DSK-APP and remaining proof per report, respecting DEC-040. No unverified-risk waiver.
