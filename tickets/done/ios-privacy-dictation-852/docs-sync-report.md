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
