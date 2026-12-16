# API/E2E revision record

Revision | Trigger | Upstream | Prior | Result
---|---|---|---|---
API-REV-001 | Code review report CRR-002 | SR-004 (SR-005 wording), ARCH-REV-002, IR-002 | N/A | Fail 66.4%
API-REV-002 | CRR-004 targeted IR-003 | SR-007, ARCH-REV-002, IR-003 | API-REV-001 | Pass 96.4%

## API-REV-001 — Vite rejects the worker URL
First executable round, no prior failure. See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md Cases and Failure-origin review. Reused API-01; API-02..04 incl A/B API-03V on Linux arm64; no durable edits. API-F01 is new; proposed Local Fix by implementation pending code review. FU-004/005 known base issues separate. Recheck API-03 conversation-order after worker correction and build; API-05..10 remain next round for fresh package and providers.

## API-REV-002 — worker importer repaired, full validation
CR-002 / API-F01 resolved: build + 85 conversation-order checks, IMP-28/30..36 and cycle gate. Reuse unchanged API-02/04, red baselines and unaffected IMP cases per investigation. Fresh build API-05; live S1/S2, E/G, invalid/MIME and cache API-06..08. SR-006 DEC-013 loopback API-09L then live API-09A in the Linux container, closed SR-007. API-10 base 400; API-10R independent copied Continue persists answer; API-10K live retained-thinking refusal recovered once. FU-004 and FU-005 remain unrelated base findings. No migration or product edits. TESTING.md stage gap rule and ticket-only OpenAI probe added. Current proof, methods, cleanup and host limitations: api-e2e-execution-coverage-report.md, Cases and Acceptance-Criteria Proof. All ACs proven; request proportional test review on Medium/High route.
