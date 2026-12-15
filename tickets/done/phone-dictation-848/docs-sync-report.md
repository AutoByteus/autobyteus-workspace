# Docs sync — phone dictation (848)

Large / High, independent architecture, source and test review. CRR-004 and API-REV-002.
Bootstrap fffc6a9fa7 → personal d8e37e680b, integrated in 4d877f82ca. See [delivery verification](release-deployment-report.md).
The remote access doc auto-merged: the incoming Windows network detection rule and the new shell contract both remain.

| Long-lived document | Result and reason |
| --- | --- |
| autobyteus-android/README.md, autobyteus-ios/README.md | Updated native ownership: permission, in-memory audio, discard conditions, ten-minute boundary and the page's role. iOS demo excluded. |
| autobyteus-web/docs/remote_access.md | Updated the shell bridge section to include Org drafts, the two capture paths, destination and stale-result checks. Implementation documented availability, interruptions and the paired upload. |
| autobyteus-server-ts/docs/design/node_access_model.md | Implementation added NAS-79…82. Checked against route permissions and Fastify tests: phone and owner get dedicated routes, not a generic grant to phones. |
| autobyteus-server-ts/docs/modules/extensions.md | Implementation documented availability and WAV endpoints, separate from owner actions. Verified against registerExtensionRoutes. |
| GLOSSARY.md, autobyteus-web/docs/electron_packaging.md | No change: where Voice Input is offered and how it is installed did not change. |
| DESIGN.md, TESTING.md, RELEASE.md | No rule change. The input seam is a real production boundary, the mobile test joins an existing probe, and no new build, signing or rollout procedure applies. No guide fixes proposed. |

The old web localVoiceInput.ts and voiceRecording.ts are gone. The shell bridge section now names the computer and phone homes and their captures. Both use the shared store for the lifetime of a draft; neither grants installation from the phone. Basis: design-spec.md, implementation-handoff.md and paired device evidence (API-09-rerun, API-10-resumed). Follow-ups FU-001 and FU-002 stay in follow-ups.md.

Result: Pass. Continue with repository finalization only.
