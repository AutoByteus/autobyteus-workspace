# API/E2E revision record — autobyteus-771

| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | code_reviewer, code-review-report.md CRR-002, round 1 | SR-017 / ARCH-REV-008 / IR-002 | N/A | Fail 53.6% |
| API-REV-002 | code_reviewer, code-review-report.md CRR-004, round 2 | SR-017 / ARCH-REV-008 / IR-003 | Fail 53.6% | Fail 53.6% |
| API-REV-003 | code_reviewer, code-review-report.md CRR-006, round 3 | SR-017 / ARCH-REV-008 / IR-004 | Fail 53.6% | Fail 72.1% |

### API-REV-001 — remote partial-choice refusal

Baseline after review. API-00 reused scoped checks; 9fbb7e300a AGY/MR update, API-01 immediate local start pass. 299af28221 paired Team tests; API-02C collection only. API-02P/T narrowed to source with in-memory transport under host load; both reproduce F-771-01 (DEC-021). Commands, evidence and durable paths in api-e2e-execution-coverage-report.md Cases and F-771-01; plan and inventories in api-e2e-coverage-investigation.md. Prior failure resolution: none.

Preliminary implementation defect for implementation_engineer after focused failure-origin review by code_reviewer. Recheck F-771-01 first, then stale rewrites before broader execution; API-01 remainder, actual API-02, API-03…09 carried as detailed in Cases. No approval or release inferred.

### API-REV-002 — startup before the router budget

- Trigger: code_reviewer CRR-004 targeted Pass after CRR-003 → IR-003 (cddaee5128, evidence 685bfede4c); SR-017 / ARCH-REV-008, Large / High. Prior Fail 53.6% → **Fail 53.6%**.
- Prior failure F-771-01 / CR-006 implementation defect: source-level resolution by API-02P (inspection moved before formatting) and API-02T via IMP-15/16. Paired client proof remains due.
- API-00/01 scoped reuse. API-02C updated stale peer expectations and MR-05 reset (ed9cd7b0b0, collection only). API-03D added durable router deadline test (1e944ab0cf), API-03W reproduced on wall clock. New F-771-02: no stored fallback by card close during slow router activation, AR-002. Preliminary implementation defect; code_reviewer to review origin, implementation_engineer recommended.
- Updated coverage investigation round 2, execution report current Cases / Acceptance-Criteria Proof and progress. Next: deadline regression, current built pair and remaining cases per report. No release or environment exemption.

### API-REV-003 — missing demo operation coverage

- Trigger: code_reviewer CRR-006 targeted Pass after CRR-005 → IR-004 cb7ab28b17 (handoff b97312175c); SR-017, Large / High. Prior Fail 53.6% → **Fail 72.1%**, before SR-018 integration.
- F-771-02 resolved (IMP-18/19 exact reruns; UL-14 and UL-21 real timers); F-771-01 confirmed resolved on actual pair. Server and harness changes 4c1511359c, 07fe685fc5, 7c71d5b44f, 4241b4e0ff. All MR cases across runs after fake discovery/billing fix; RC-771A…G and stale selections, UL-01…15/17…21 incl 6 real delegated failures and app proposal-only, ULP-01/02, 12 selected TFC, MCP schema. Web e5b09e0a9b: scripts prepared, syntax + IDs only.
- New F-771-03 API-08/08D: five uncovered demo operations, independently isolated to reviewed change. Preliminary implementation defect; code_reviewer to review origin, implementation_engineer recommended. See Cases, Acceptance-Criteria Proof and API-08-demo.log. Broader validation Required; rest carried there. New SR-018 app integration V26…30, V14 and V19 to be validated at the merge boundary after review; no result for that revision.
