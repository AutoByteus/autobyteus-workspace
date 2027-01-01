# API/E2E Revision Record
|Revision|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|Code reviewer, code-review-report.md round 2|SR-002 ARCH-REV-002 IR-002 CRR-002|N/A|Fail, 82.1%|
|API-REV-002|Solution Designer, handoff-sr-003.md after CRR-003|SR-003 ARCH-REV-002 IR-002 CRR-002/003|Fail, 82.1%|Pass, 96.6%|

## API-REV-001 — First real runtime, restart and app proof
- Baseline 01–08 in api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md, Cases, Proof and Classification. No earlier failures or delivery revision.
- Reused unchanged implementation results, ran catalog remainder, scripted ACP refusal, installed CLI matrix, native built-node restart and actual web renderer. API-05 corrected local script variable and compared server order rather than concurrent send order. Added 07 to distinguish in-flight busy posts from eligible notices, 08 for visible tool order. No durable changes by validator.
- R-1 closed. API-04 / AC-005 DeepSeek does not accept an append; API-08 / AC-007 tool moves on reopen, with or without notices. No accepted gaps. Request focused failure-origin review by /code_reviewer. No packaging or paid model claim.

## API-REV-002 — Reassess recorded evidence against SR-003
- CR-002 and the Solution Designer's evidence decision clarified UC-004 and UC-006. No product, test, fixture, environment or build changes since the recorded runs. No new execution or durable changes. Reviewed API-04 and 08 first, then 07; reused 01–03 and 05–06. Broader validation already completed.
- Updated investigation Round 2, execution report Cases, Acceptance-Criteria Proof, resolution, scorecard, durable paths and result. Appended progress for evidence review only. The original receipts and failures remain intact.

|Prior case|Previous classification|Resolution|Evidence|
|---|---|---|---|
|04 / AC-005|Requirement gap|DeepSeek correctly defers both; Antigravity posts were already sent (DEC-005). Pending pairs travel together.|04,07|
|08 / AC-007|Unclear scope|Input and notice rows match. Tool movement is pre-existing, outside AC-007 (DEC-006, FU-001).|05,06,08, CRR-003 base control|

No remaining in-scope failure. Grok Build 1 real run: Accepted Unverified Risk per SR-003 (handoff-sr-003.md); not scored. Next: Code Reviewer, proportional test review.
