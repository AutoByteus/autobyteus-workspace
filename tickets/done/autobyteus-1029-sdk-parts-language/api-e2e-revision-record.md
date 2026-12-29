# API/E2E revision record

|Revision|Trigger|Related|Prior|Current|
|---|---|---|---|---|
|API-REV-001|Code Reviewer, code-review-report.md round 1 Pass|SR-002, ARCH-REV-002, IR-001, CRR-001|N/A|Pass, 97.0% (lowest 95%)|

## API-REV-001 — Bilingual SDK parts
- 2026-12-29, initial baseline. Medium / High confirmed. See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md, Cases and Acceptance-Criteria Proof. No prior API failure or delivery revision.
- Changes 2e7cb2be98, 5ceb688315, 3c2a616611, 5356e222f5: three probes, paired phone, shared Garden fixture. No implementation delta.
- API-02 resumed web tests after the app update. API-09 rejected insufficient fixture wrapping twice before switching; longer label exercised the packaged sheet. API-07 found a cumulative rounding assertion error in the expanded fixture. API-11 reproduced native rounding; baseline fix checks nearest representable position per leg. Final affected cases 07–09 and catalog gates passed. No behavior changes or waived failures.
- Repository 71.4% → 97.0% after required broader journeys. AC-001–011 proven. No accepted risk. FU-001 unchanged and FU-002 records an older narrow phone rendering observation. API-10 hosted verification is a delivery prerequisite, not a local pass. No release.
- Next: Code Reviewer, proportional durable test review.
