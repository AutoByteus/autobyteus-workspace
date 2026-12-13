# API/E2E revision record
|ID|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|code-review-report.md CRR-002 round 2|SR-007, ARCH-REV-004, IR-002, DEC-011|N/A|Fail 64.3%|
|API-REV-002|code-review-report.md CRR-004 round 4|IR-003, CRR-003 origin, CR-005, DEC-011|API-REV-001|Fail 71.4%|
|API-REV-003|code-review-report.md CRR-006 round 6|IR-004, CRR-005 origin, CR-006, DEC-011 amended|API-REV-002|Fail 82.9%|
|API-REV-004|code-review-report.md CRR-008 round 8|IR-005, CRR-007 origin, CR-007, DEC-011 amended|API-REV-003|Pass 95% after CRR-009|
|API-REV-005|DR-001 base merge; CRR-011|SR-008, IR-006, DEC-011 amended, DEC-012|API-REV-004 / CRR-010|Pass 95% scoped; beta pending Delivery|

## API-REV-001 — Native and MCP launch baseline; AGY card failure
- Initial API validation d954513e5a (ticket head 8d75bef6ce then DEC-011 ee3fc2a0d6), tests f5b0a8853d. No prior failure resolution.
- Added real transport-to-first-turn and skill tests plus envelope regression. See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md Cases and Durable coverage changes; api-e2e-test-progress.md tracks execution. API-01/02/03/03N/07/08S/09/10 passed within stated scope.
- API-08W failed (API-F01), recommend Local Fix by implementation engineer after origin review. API-04/05/06 and packaged API-08 pending host headroom per DEC-011; no risk accepted. Rerun failed case first, then uncovered and affected checks.

## API-REV-002 — AGY card resolved; stale typecheck baseline
- Product 89bbac4d37 / CRR-004 20b453b631, tests ac3cf237fb. No base merge. API-F01 resolved (08W passed first). API-02 repeated; 02M,03,03N,04L/A/T and focused 10 passed within stated limits. Reuse and affected paths: report Cases and Durable coverage changes.
- API-F02: focused comparator 10B/C failed, 5 lower counts vs base control matched; recommend Local Fix after origin review. No full typecheck result inferred. DEC-011 still blocks API-05/04/06/08; 789 was running throughout, no waiver. Rerun baseline check first after fix then remaining gates in DEC-011 order.

## API-REV-003 — baseline and peer proof resolved; missing local icon
- Product 528da999bf / b32b5d5bd2. No base merge. Targeted baseline controls API-10B/C passed first; IMP-29 reused, 05ST/STR/STP matched on the test deltas. API-F02 resolved; API-F01 remains resolved. Classification Large / High unchanged.
- See api-e2e-execution-coverage-report.md Cases, Acceptance-Criteria Proof and Latest authoritative result, api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Test-only changes 4e1ee6f7fc, 98580c7e2e, 1a29d1d81e, f6831b5a41. Standalone fixture, detached cache race and peer assertions corrected. Prior suite failures retained; affected files passed, including 61 two-server cases. Interrupted 05N replaced by completed 05NR.
- API-F03 (05NR/IC/IX, AC-008): production local icon asset incomplete. Recommend Local Fix by implementation engineer after focused failure-origin review. Rerun icon guards and expanded-state check first, then fresh unsigned package and 08 desktop + whole phone probe including live and reopened launch rows, per DEC-011. No risk waived. Successful-test review deferred.

## API-REV-004 — icon, package and both renderers proven; whole phone red
- Product 0c4216d01b, ticket review 2a4122c90c. API-F03 resolved by 05IC/IX/NR independently. All prior green server and contract results retained. No merge. Test 7654d94991, baseline test fix cbddc6aef7. All DEC-011 layers exercised. See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md Cases, Acceptance-Criteria Proof, Durable coverage changes and Latest authoritative result.
- 06 fresh unsigned ARM64 build and verification passed. 08D packaged isolated renderer and 08 MSP-778-1 passed live and reopened. 08 whole phone failed two cases; 08R both passed after fixing MSP-83-5 harness, 08T/08T2 proved MSP-28 preview race. API-F04 returned for origin review; CRR-009 (aa9ce9a45c) confirmed pre-existing FU-005, out of scope, urgent follow-up sent (723904be94). Preserve the whole-suite red and the valid in-scope passes. No executable delta, no additional runs. Final API-REV-004 Pass, 95% (nine criteria proven); request cumulative proportional test-code review, Large / High. No user-only parts, no waiver.

## API-REV-005 — integrated rerun after DR-001

- CRR-011 at 37dc681805. Merge bfaeb3a7cc (2bfccf8753 + 441b6f8666) and type narrowing ddab42d541. Large / High unchanged. No unresolved in-scope prior failure. CRR-009 / FU-005 remains separate.
- Reused IMP-35..45 (36 superseded by 37) and unaffected prior evidence. API-08B/08 on production phone including both merged gate orders, 06/08D packaged desktop, 03/03N/05ER/04M/J/R six own server files, 04P and 05IS/IA/IH/IL incoming/root checks passed. No new test changes here; request proportional delta review of the two mobile test paths since CRR-010. No duplicate whole suites.
- See api-e2e-coverage-investigation.md round 5, api-e2e-execution-coverage-report.md Cases, Acceptance-Criteria Proof, Latest authoritative result and evidence/API-*-r5.*. API pass 95% over AC-001..009. New origin/personal a8269cb0ed not included. Latest target integration and AC-010 beta publication belong to Delivery.
