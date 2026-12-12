# API/E2E revision record
|ID|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|code-review-report.md CRR-002 round 2|SR-007, ARCH-REV-004, IR-002, DEC-011|N/A|Fail 64.3%|
|API-REV-002|code-review-report.md CRR-004 round 4|IR-003, CRR-003 origin, CR-005, DEC-011|API-REV-001|Fail 71.4%|

## API-REV-001 — Native and MCP launch baseline; AGY card failure
- Initial API validation d954513e5a (ticket head 8d75bef6ce then DEC-011 ee3fc2a0d6), tests f5b0a8853d. No prior failure resolution.
- Added real transport-to-first-turn and skill tests plus envelope regression. See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md Cases and Durable coverage changes; api-e2e-test-progress.md tracks execution. API-01/02/03/03N/07/08S/09/10 passed within stated scope.
- API-08W failed (API-F01), recommend Local Fix by implementation engineer after origin review. API-04/05/06 and packaged API-08 pending host headroom per DEC-011; no risk accepted. Rerun failed case first, then uncovered and affected checks.

## API-REV-002 — AGY card resolved; stale typecheck baseline
- Product 89bbac4d37 / CRR-004 20b453b631, tests ac3cf237fb. No base merge. API-F01 resolved (08W passed first). API-02 repeated; 02M,03,03N,04L/A/T and focused 10 passed within stated limits. Reuse and affected paths: report Cases and Durable coverage changes.
- API-F02: focused comparator 10B/C failed, 5 lower counts vs base control matched; recommend Local Fix after origin review. No full typecheck result inferred. DEC-011 still blocks API-05/04/06/08; 789 was running throughout, no waiver. Rerun baseline check first after fix then remaining gates in DEC-011 order.
