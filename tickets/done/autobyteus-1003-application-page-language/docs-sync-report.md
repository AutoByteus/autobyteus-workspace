# Docs sync — autobyteus-1003

DR-001 · Medium / High · independent architecture, source and test reviews. Trigger: CRR-002 pass and DEC-007.
Bootstrap ae0a702392 → origin/personal 1afe212b18 merged at d0560253c7. Checks and proof: [delivery report](release-deployment-report.md).

| Long-lived document | Result | Durable guidance and basis |
|---|---|---|
| docs/custom-application-development.md | Updated | Application owns supported languages and selection; host suggestion may be overridden, immediately after the first paragraph. Checked AC-008 including the unchanged IMP-10 example, tags, older versions, standalone, stop and translation limits. DEC-007. |
| autobyteus-application-sdk-contracts/README.md | Updated | Added the language event, payload, envelope, maker and guard; replaced the bootstrap-only description of iframeLaunchId with per-launch correlation. Matches application-iframe-contract.ts and host delivery. CRR-001. |
| autobyteus-application-frontend-sdk/README.md, GLOSSARY.md | Reviewed ticket changes | Startup API, own translations, browser fallback match the SDK. |
| autobyteus-web/docs/application-bundle-iframe-contract.md, autobyteus-web/docs/applications.md | Reviewed ticket changes | Separate v4 message before bootstrap and on switches, parent and launch checks, kept page and manifest name. No handshake or URL change. |
| DESIGN.md | No change | No new compatibility path, contract exemption or global design rule. No public component removed. |
| TESTING.md | No change | Existing app, mobile and clean-build gates apply. No new harness or global command. The typecheck resource issue belongs to autobyteus-1018 (FU-002). |
| RELEASE.md | No change | Branch verification required; no release or new compatibility row. |

Docs sync **Pass**. No SDK publication claimed. FU-001 remains English SDK-owned text. DR-002: SR-006 resolved access; the documented behavior is unchanged.
