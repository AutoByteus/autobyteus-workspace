# Docs sync — autobyteus-876

CRR-007; W personal ec69b5d018, R release/0.4 b017a89 and X main 2fef20f all current on refresh. No incoming changes. See release-deployment-report.md for verification.

| Document | Disposition |
| --- | --- |
| R DESIGN.md and README.md | Corrected CR-876-01: within-chunk decoding-window trim, six-character threshold, word boundary and genuine repeat risk. Distinguished bundled Silero VAD and notices from the separately downloaded Whisper model, ONNX Runtime bootstrap by requirements digest, and remote metadata outcomes. |
| X README.md | Corrected the upgrade and runtime description and release sequence. A prepared installation refreshes the runtime and prepares changed requirements before activation, without replacing the speech model. |
| W autobyteus-android/README.md and autobyteus-web/docs/remote_access.md | Documented interrupted all-zero takes vs a completed upload with no speech, unchanged draft and retry. |
| W autobyteus-server-ts/docs/modules/extensions.md and autobyteus-web/docs/electron_packaging.md | Removed stale 0.4.0 assumptions; explained extension/runtime ownership, settings and model retention. |
| W DESIGN.md, X DESIGN.md; W/R/X TESTING.md and RELEASE.md | Reviewed. Existing capture and extension boundaries, test ownership and release mechanisms stand. R guide's old branch examples addressed in delivery report. No new enduring rule inferred. |

Public privacy destinations, authorization and retention do not change. No privacy policy edit. release-notes.md includes both the Android and extension actions.
