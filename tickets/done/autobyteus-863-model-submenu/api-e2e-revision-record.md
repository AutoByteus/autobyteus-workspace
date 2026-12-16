# API/E2E Revision Record — autobyteus-863
## Revision Index
|ID|Trigger|Upstream|Prior|Result|
|---|---|---|---|---|
|API-REV-001|implementation-handoff.md round 1|SR-001, IR-001, SR-002 release addition|N/A|Pass 95.7%|
|API-REV-002|DR-002 iOS upload failure|SR-002, IR-001, DEC-004 Beta|API-REV-001|Fail 83.6%|

## API-REV-001 — Docked model selection and dismissal
Initial executable validation, direct Small/Low. See api-e2e-coverage-investigation.md for inventory and plan; api-e2e-execution-coverage-report.md Cases, Browser cases and Acceptance-Criteria Proof for API-01–06.
- Added MENU-863 and fixed three stale selection steps in two callers (bbde42304d). Real Codex normalization adds metadata; probe now measures the display name and checks full tooltip, using enough models to require scrolling (de53dc798f). Wait for the complete runtime list and verify the actual chip text (4dc178e945). Specific API-03 rerun passed, callers unaffected.
- Prior failure resolution: None (baseline). No outstanding executable failures; FU-001–003 outside change. Chrome with owned backend, no release, no user app. Next owner Delivery for integration and SR-002 AC-006 release.

## API-REV-002 — Release base eligibility
No prior open API failures. DR-002 introduced the AC-006 failure after integration. Reused API-01–06; added API-07 local floor check, API-08 recovery controls, API-09 signed job corroboration. See execution report recovery cases and scorecard. No process or picker changes. The proposed higher core passes the observed floor only. API-07 and API-09 remain unresolved for the published beta. Focused failure-origin review required before fix-forward.
