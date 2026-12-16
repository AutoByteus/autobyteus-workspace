# Docs sync — autobyteus-853

Reviewed after integrating workspace personal cd391c8a22 into 6687a5826a (base cf9c0e4b0f → merge e8e4e545a8). See release-deployment-report.md for the integrated gates and evidence. X = autobyteus-extensions, R = autobyteus-voice-runtime.

| Durable source | Result and reason |
| --- | --- |
| docs/privacy/ios-mobile-privacy-policy.md | Updated at the existing App Store destination. Exact 73e1d1ebee Where it goes bullet and merge date only. Corrects both the routing promise and the version-specific retention distinction: 2.0 buffer/Blob → BytesIO; interrupted 1.0 file still possible. Public readback is a release gate. |
| autobyteus-ios/README.md, autobyteus-android/README.md, autobyteus-web/docs/remote_access.md | Clarified that native capture hands the WAV to the page; the paired node can forward it to its owner's provider. |
| GLOSSARY.md, autobyteus-server-ts/docs/modules/extensions.md | Aligned offer scope and example manifest with X. Kept the implementation's server, update and permission contract. |
| autobyteus-web/docs/electron_packaging.md | Separated the desktop microphone from the displayed node, and installing from preparing Built-in. Documented routing, sharing and upgrade behavior. |
| W DESIGN.md, TESTING.md, RELEASE.md | Reviewed, no changes. Existing principles, checks, explicit beta base and extension delivery gates apply. Default version helper is separate work (865). |
| X README.md, DESIGN.md, TESTING.md | Current provider, ordering and clean-package instructions; no further changes. Created X RELEASE.md from README and workflow behavior for package vs catalog delivery, verification and recovery. |
| R README.md, DESIGN.md, TESTING.md, RELEASE.md | Runtime and testing docs already cover HTTP service. Guide is scoped to the prior Python line: use its checks on release/0.4 per design, not main. Proposed guide clarification in delivery report. |

No client recording, API or standalone policy-site deployment changes. Release notes carry the owner setup action. No new design or test rule inferred from the delivery.
