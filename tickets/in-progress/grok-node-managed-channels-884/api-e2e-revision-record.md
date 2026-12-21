# API/E2E Revision Record
|Revision|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|Code Reviewer, code-review-report.md CRR-001|SR-003 / SR-004, ARCH-REV-003, IR-001|N/A|Fail, 85.0%|
|API-REV-002|Code Reviewer CRR-003, then Solution Designer hold|IR-002 / SR-005 DEC-011|Fail 85.0%|Paused, no new verdict|
|API-REV-003|Code Reviewer CRR-004|IR-003 / SR-007–008 DEC-012/013, ARCH-REV-006|Paused, APIF-001 open|Pass 96.1%, test review required|
|API-REV-004|Code Reviewer CRR-006 after DR-001 integration|IR-004, SR-009/010 DEC-016|Pass before merge|Blocked at environment preflight|

## API-REV-004 — integration checkpoint

Reviewed 497ec9be6a plus documents b153be6119. See API-REV-004 Cases and evidence/API-R4.txt. Reused IMP-60–65/67–80; 07env 19/19. No durable delta. No new product finding. First settled row and full integrated checks await safe execution per DEC-016; no GitHub integration in this run. No score or replacement of prior evidence with untested claims.

## API-REV-003 — active-only store and first settled status

Medium / High. See [Cases and Acceptance-Criteria Proof](api-e2e-execution-coverage-report.md), [group selection](api-e2e-coverage-investigation.md), [commands](evidence/API-R3.txt) and [node receipts](evidence/API-R3-node.txt). Input 5952c3f077; coverage change 9a8fb125bc before review removed NI-03, rollback and old npm fixtures, revised NI-02/04/06/07/08 and retained separate NI-09. No further source changes. The execution report lists all durable paths and earlier test commits.

APIF-001 resolved: IR-002 invalidates prior status reads on a copy change. 05s repeated ordering controls on IR-003; 05c-i2 verified the first settled unified row after one recreation on retained test volumes. No Switch or extra refresh. 03a/05s supersede 05v. 04c2 removed released-state skip and verified private Node retirement. 03f, 04a/b, 05a, shared and packaging checks completed. 06d has the known unrelated NAS-80 name failure, fixed upstream; rerun at integration. FU-003 outside scope. Request proportional test-code review; retain Delivery gates and Low cleanups in report.

## API-REV-002 — checkpoint

Medium / High. 05p/u/w and 06m/n passed ([receipts](evidence/API-R2.txt)); 05v lacked SDK output. No durable changes. APIF-001 still open at this checkpoint: load prevented the mandatory image run, then Solution Designer held heavy checks pending revised scope. No waiver or result handoff.

## API-REV-001 — first real image, launcher and real-version checks
Medium / High. Cases 01–06 in api-e2e-execution-coverage-report.md; see api-e2e-coverage-investigation.md for group pick, scope and the startup interleaving. New/changed code 6c809d3604..39c5859a9d, no removals. Stand-in only for model traffic, real CLIs and ARM64 Docker. No prior failure resolution (first round).

APIF-001: 05c observed a new launcher with a settled stale version; 05p reproduces via the status-service fixture. 05i passed a separate adoption and rollback path, not a resolution. Route to Code Reviewer for failure origin, likely Implementation. Rerun 05p and real adoption first on repair. Carry remaining checks, release conditions, Task Manager answers, CR-001 and RK-001 from the report. No merge or release.
