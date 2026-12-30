# API/E2E Revision Record

## Revision Index

|Revision|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|code-review-report.md R1, CRR-001|SR-001 through SR-005, ARCH-REV-001, IR-001|N/A|Pass 97.3%|

## Revision Entries

### API-REV-001 — Host suggestion through installed pages

Initial approved contract, architecture and source passes; AR-001 resolved upstream. SR-002 assigns branch verification to delivery. SR-003 keeps behavior, assigns AC-008 clarification to delivery. SR-004 retains one event for both triggers. SR-005 clears heavy local runs, one at a time.

- Coverage plan: api-e2e-coverage-investigation.md. Reused IMP-01–14 and added API-01–10 (progress in api-e2e-test-progress.md). Durable tests 249764f159: application-name-language-probe, bilingual-application-page helper, mobile-applications-1001 cases and mobile-shell-probe case index. No production changes.
- Execution: api-e2e-execution-coverage-report.md Cases and Acceptance-Criteria Proof. Fresh local workflow checks, Chrome, production phone pairing, isolated Electron including published 0.9.1. No prior failures. Packed install setup corrected by using the workflow's actual pinned pnpm outside the workspace.
- Outcome: local Pass, 97.3%. No unresolved failures or accepted unverified risk; GitHub runner not tested. Proportional review by Code Reviewer; delivery must close DEC-006 and DEC-007 before merge. FU-001 unchanged, no release.
