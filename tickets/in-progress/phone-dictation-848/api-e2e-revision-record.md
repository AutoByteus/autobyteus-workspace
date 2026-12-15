# API/E2E Revision Record — phone dictation 848

|Revision|Trigger|Upstream|Prior|Result / confidence|
|---|---|---|---|---|
|API-REV-001|Code Review CRR-002 → CRR-003|ARCH-REV-006; IR-003 → IR-004; DEC-012/013|N/A|Blocked, 71.4%|
|API-REV-002|Solution Designer DEC-014 continuation and Rule 9 correction|CRR-003; e266ce3823 / 2473f8d60b|Blocked, 71.4%|Pass, 95.7%|

## API-REV-001 — baseline

- Code review report and revision record in this folder: proceed on 5f48dfda01 (review receipt fbb193be94); same round, no base merge or prior API failure.
- API-01 to API-10 per investigation and execution report, with progress log. Reused implementation results, refreshed the changed native layer. Added MSP-848-1 to autobyteus-web/tests/e2e/phone/{mobile-dictation-cases,mobile-shell-probe}.mjs. No obsolete tests remaining in scope.
- Desktop probes and production phone bundle run in clean isolated homes. Switched from emulator gRPC (crash, not an app failure) to test-target input on both platforms per DEC-012. Physical mic and physical accessory changes accepted unverified (FU-002); identical square Stop glyphs remain FU-001.
- Prior failure resolution: None.
- API-01..07 and API-09 supported by evidence; Android driver close error after manual observations documented in API-09. API-08b/c and API-10a preflights succeeded. API-08a physical input accepted unverified, not equivalent to iOS end-to-end.
- No product failure ID. Await Solution Designer evidence decision on remaining load-blocked iOS AC-002..006 (API-08, API-10); API/E2E owns execution. No waiver or exclusive slot assumed.

## API-REV-002 — DEC-014 continuation, one combined result

- Trigger: Solution Designer's evidence decision, founder-authorized retained cases, Android teardown diagnosis and correction. Still CRR-003 / IR-004, 5f48dfda01. No base merge or new implementation. Reuse API-01..06 and preliminary native receipts. No new durable test delta after 13a0e373fe.
- Prior failure resolution: API-09 AndroidX lost the steady lifecycle state after a bare foreground intent; private test launch corrected to reorder with MAIN and LAUNCHER (API-09-close.log). Repeated the full API-07/09 journey once with retained APKs. API-09-rerun.log: 19 page assertions and JUnit OK (1 test), normal close.
- Prior blocker: API-08/10 replaced by API-08-resumed and API-10-resumed. One iOS hosted case on a new private simulator, one job, after Android cleanup. Changing microphone permission terminated the denied host as confirmed by tccd, not a product assertion failure. Granted phase with the retained xctestrun completed normally. Real editable Team, Org and standalone drafts. Includes an HTTP 200 returned after leaving a transcribing draft; no text applied.
- Canonical investigation, execution report (Cases, Acceptance-Criteria Proof, confidence and cleanup), progress and evidence updated. Blocked 71.4% → Pass 95.7%. No remaining failure IDs. DEC-012 physical limitations (FU-002) and FU-001 unchanged. Request proportional durable-test review by Code Reviewer; Large / High, no merge or release.
