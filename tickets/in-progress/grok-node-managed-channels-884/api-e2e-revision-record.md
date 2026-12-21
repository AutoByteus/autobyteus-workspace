# API/E2E Revision Record
|Revision|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|Code Reviewer, code-review-report.md CRR-001|SR-003 / SR-004, ARCH-REV-003, IR-001|N/A|Fail, 85.0%|

## API-REV-001 — first real image, launcher and real-version checks
Medium / High. Cases 01–06 in api-e2e-execution-coverage-report.md; see api-e2e-coverage-investigation.md for group pick, scope and the startup interleaving. New/changed code 6c809d3604..39c5859a9d, no removals. Stand-in only for model traffic, real CLIs and ARM64 Docker. No prior failure resolution (first round).

APIF-001: 05c observed a new launcher with a settled stale version; 05p reproduces via the status-service fixture. 05i passed a separate adoption and rollback path, not a resolution. Route to Code Reviewer for failure origin, likely Implementation. Rerun 05p and real adoption first on repair. Carry remaining checks, release conditions, Task Manager answers, CR-001 and RK-001 from the report. No merge or release.
