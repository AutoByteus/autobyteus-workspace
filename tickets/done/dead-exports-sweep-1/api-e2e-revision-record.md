# Validation history · autobyteus-141 · R31
### API-REV-001 — 2026-12-20 · initial dead exports sweep proof
- Trigger: Code Reviewer CRR-001 Pass at 441ad036eb (code-review-report.md); SR-001–003, ARCH-REV-001, IR-001. AR-001/002 wording addressed. UC-001/002, AC-001–003.
- API-01 checked scope and reuse. API-02–04 exercised four E10 paths including both versions of node-access-model. API-05/05b checked the admission facts using an existing suite and isolated control. API-06 ticket graph. No permanent test edits.
- Prior failure resolution: no previous validation round. Expected NAS-07/NAS-11 and NAS-29 container failures reproduced on base and review tip. NA-4 confirmed; DEC-005 exception applies only to this comparison. FU-001 and FU-002 with Solution Designer. NAS-80 unrelated (827 B).
- Records: api-e2e-coverage-investigation.md (groups and union), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, confidence and outcome), api-e2e-test-progress.md, evidence/API-01 through API-06 including API-05b.
- N/A → **Pass 97.5%**. No new failure or missing proof. Native non-container behavior not directly exercised; full NAS-29 tail still blocked on container in both runs. No broader validation required. Delivery next.
