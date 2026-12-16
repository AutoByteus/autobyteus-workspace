# API/E2E revision record

Revision | Trigger | Upstream | Prior | Result
---|---|---|---|---
API-REV-001 | Code review report CRR-002 | SR-004 (SR-005 wording), ARCH-REV-002, IR-002 | N/A | Fail 66.4%

## API-REV-001 — Vite rejects the worker URL
First executable round, no prior failure. See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md Cases and Failure-origin review. Reused API-01; API-02..04 incl A/B API-03V on Linux arm64; no durable edits. API-F01 is new; proposed Local Fix by implementation pending code review. FU-004/005 known base issues separate. Recheck API-03 conversation-order after worker correction and build; API-05..10 remain next round for fresh package and providers.
