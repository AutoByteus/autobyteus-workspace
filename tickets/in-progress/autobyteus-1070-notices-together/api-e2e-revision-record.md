# API/E2E Revision Record
|Revision|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|Code reviewer, code-review-report.md round 2|SR-002 ARCH-REV-002 IR-002 CRR-002|N/A|Fail, 82.1%|

## API-REV-001 — First real runtime, restart and app proof
- Baseline 01–08 in api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md, Cases, Proof and Classification. No earlier failures or delivery revision.
- Reused unchanged implementation results, ran catalog remainder, scripted ACP refusal, installed CLI matrix, native built-node restart and actual web renderer. API-05 corrected local script variable and compared server order rather than concurrent send order. Added 07 to distinguish in-flight busy posts from eligible notices, 08 for visible tool order. No durable changes by validator.
- R-1 closed. API-04 / AC-005 DeepSeek does not accept an append; API-08 / AC-007 tool moves on reopen, with or without notices. No accepted gaps. Request focused failure-origin review by /code_reviewer. No packaging or paid model claim.
