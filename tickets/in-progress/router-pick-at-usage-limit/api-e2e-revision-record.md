# API/E2E revision record — autobyteus-771

| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | code_reviewer, code-review-report.md CRR-002, round 1 | SR-017 / ARCH-REV-008 / IR-002 | N/A | Fail 53.6% |

### API-REV-001 — remote partial-choice refusal

Baseline after review. API-00 reused scoped checks; 9fbb7e300a AGY/MR update, API-01 immediate local start pass. 299af28221 paired Team tests; API-02C collection only. API-02P/T narrowed to source with in-memory transport under host load; both reproduce F-771-01 (DEC-021). Commands, evidence and durable paths in api-e2e-execution-coverage-report.md Cases and F-771-01; plan and inventories in api-e2e-coverage-investigation.md. Prior failure resolution: none.

Preliminary implementation defect for implementation_engineer after focused failure-origin review by code_reviewer. Recheck F-771-01 first, then stale rewrites before broader execution; API-01 remainder, actual API-02, API-03…09 carried as detailed in Cases. No approval or release inferred.
