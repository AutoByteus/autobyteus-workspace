# API/E2E Revision Record — autobyteus-98

## Revision Index

| Revision ID | Trigger | Upstream | Prior | Current |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer CRR-002, round 1; DEC-010 | SR-009/010, ARCH-REV-002, IR-002, CRR-002 | N/A | Fail, 95.7% in-scope confidence |

## Revision Entries

### API-REV-001 — stage gates, isolated Round 1 and Linux package

- First round after code-review-report.md Pass (CR-001 fixed). No earlier API failure. No merge. Tested W 972ad19e5c, TESTING.md-only 866d1a5c07, FU-009-only 963152f65d. No other test or product changes. Cases and commands in api-e2e-execution-coverage-report.md; basis in api-e2e-coverage-investigation.md. Progress log api-e2e-test-progress.md.
- API-01–13 and added 03b/08b/10b: real Git stages, pin and size crosswalk, affected behavior and parity, whole E2E, clean frozen install, Linux ARM64 job and packaged startup. Broader validation required. Hosted and Docker-only steps Not Tested here, required at Delivery under DEC-010.
- Prior failure resolution: None. N/A → Fail (95.7%). API-08 four failures; controls isolate Docker facts and root permissions. IMP-08 unrelated unit failures also explicit. FU-009 linked to autobyteus-16. Request focused failure-origin review by Code Reviewer; no in-scope correction identified. No accepted unverified risk. Wording approval and authorized pre-merge gates remain outstanding.
