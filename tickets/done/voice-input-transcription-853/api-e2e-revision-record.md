# API/E2E Revision Record — autobyteus-853
| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
|API-REV-001|code-review-report.md, implementation review round 1|SR-006, ARCH-REV-004, IR-001, CRR-001, DEC-013|N/A|Fail, 68.6%|
|API-REV-002|code-review-report.md, implementation re-reviews|SR-008, ARCH-REV-004, IR-002..003, CRR-003..004, DEC-013..016|Fail 68.6%|Pass 96.7%|

## API-REV-001 — Real provider boundaries, 2026-12-16
Large / High. First result; no prior failures. Canonical coverage investigation and execution report, Cases and Acceptance-Criteria Proof. Reused IMP-01–08. API-02 fresh pack, API-03/03b Mac sharing and N-2, API-05 signed Update, API-09 size/overhead/language, API-10/11 authorized throwaway Linux and Windows jobs, API-12 guards. X/TESTING.md 2af1da8 added; no durable tests removed or changed yet. No production changes.

F-853-01 key rotation intermittently diagnosed as unreachable; F-853-02 Windows listener hangs on load. Focused failure-origin review, preliminary Local Fix by implementation. Rerun those cases first, then stale signed release and web page probes, remaining 848, desktop, emulator, third-party and policy gates. No local Docker permission assumed.

## API-REV-002 — Real transport, startup and provider acceptance, 2026-12-16
Triggered by code-review-report.md CRR-003 and CRR-004, following CRR-002 failure-origin review. ARCH-REV-004; IR-002 R b017a89, IR-003 X 58bf77b. SR-007 size wording and SR-008 Docker authorization and beta requirement; DEC-013..016. No merge. Reviewed Large / High.

|Problem|Origin|Resolution and proof|
|---|---|---|
|API-03 F-853-01 / CR-853-02|R local fix, rejected in-limit upload closed early|Resolved. API-03 rerun: POST 401 once in each of 11 attempts, no EPIPE. API-04a, 06a, 07 and 14 link refusal to consumers.|
|API-11 F-853-02 / CR-853-01|R local fix, pending Windows stdin read at first import|Resolved. API-11 Windows actual launcher loaded and dictated; stdin end before/after listening; unload and reload on the same listener.|

Reused unaffected results per investigation. Added 05b beta.3 host/process observation, 13 bilingual copy and 14 real Docker Desktop → Mac; completed 04/06/07/08 and 12. See api-e2e-execution-coverage-report.md, Cases, Acceptance-Criteria Proof and confidence; the investigation and progress log record the changed plan, decision and run order. Temporary runner branches and fixtures only for machine-dependent journeys. Updated the two stale opt-in gates in W 577003baa6:
- autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts
- autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs

No test removed. Prior Fail 68.6%; now Pass 96.7%, broader validation Required and executed. No new or remaining failures. Request proportional test-code review by Code Reviewer. Residual: Windows ACL DEC-013; published policy and beta release/install are for Delivery (017,021).
