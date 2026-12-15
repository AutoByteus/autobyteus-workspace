# Docs sync — autobyteus-852

DR-001, 2026-12-15. Small / Low, direct; API-REV-002 after CRR-001 (failure origin only). Bootstrap a7ebaa88b0 → fetched personal 0a9fc54e74 → integrated e64f1c4fce. Checks in release-deployment-report.md and evidence/delivery/DR-001-gates.log.

## Long-lived documentation

| Path | Decision | Basis |
| --- | --- | --- |
| docs/privacy/ios-mobile-privacy-policy.md | Updated by implementation, no further edit on this date | Same App Store URL. IR-002 matches SR-002, including both stop paths. |
| autobyteus-ios/README.md and docs/ios_mobile_access.md | No change | The README already describes memory-only recording and automatic stop; the mobile guide describes media caching. No runtime change. |
| DESIGN.md | No change | No new owner, boundary or data format. |
| TESTING.md | No change | No changed test or command. CRR-001 concerns two baseline tests tracked outside 852. |
| RELEASE.md | No change | Normal personal finalization publishes this file; no tag or rollout. |

## What readers need

The design map and API-01 statements 1–21 are reflected in the policy: microphone permission, stop or automatic stop at ten minutes versus interruption and discard, connected-node transcription and temporary storage, editable draft versus Send, operator control, media cache and deletion choices. No component was replaced. Camera, contact and existing node responsibilities are preserved. The build-specific answer remains in app-privacy-assessment.md for the owner, not in the public policy as a compliance claim.

**Docs check: Pass.** DR-002 refresh: target still 0a9fc54e74; the policy remains identical to 86a8509514 and the date matches December 15, 2026. See release-deployment-report.md for publication.

## DR-003 — reopened for interrupted transcription, 2026-12-15

Small / Low direct; SR-003 → IR-003 → API-REV-003. Base ce9c8dbcb1 refreshed to 499300de9d at 1265ed01c1; see evidence/delivery/DR-003-gates.log. **Pass.**

- The policy at the existing path now distinguishes ordinary node cleanup from an abrupt interruption during transcription. It names the temporary directory and both ways to delete a leftover recording. This is different from cancelling an in-progress recording on the phone. IR-003 matches the SR-003 target; no change to the prior date because both merges are on December 15.
- The assessment's summary table now points to its SR-003 exception instead of saying “Real-time only” without qualification. This sync applies the already approved exception, not a different answer. The source and upload for build 404 are substantiated, not a binary inspection.
- No removed components, new feature, test command, design rule or release process. The previous DESIGN.md, TESTING.md and RELEASE.md decisions still hold. The server extensions guide (storage and Remove) matches S-18. No other project documentation changed. The actual cleanup improvement belongs to 857; this publication does not promise it.
