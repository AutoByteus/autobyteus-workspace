# Documentation sync — autobyteus-1029

DR-001, Medium / High reviewed route. Trigger: CRR-002 after API-REV-001.
Bootstrap 9e637a8631; integrated origin/personal d6fa808bec at fc58b677e4.
See [integration checks and acceptance evidence](release-deployment-report.md).

| Long-lived path | Result | What readers need |
|---|---|---|
| docs/custom-application-development.md | Reviewed ticket changes, AC-011 pass | Rebuild for the defaults. The application owns the choice. Startup follows browser then host; chat and viewer accept an override. The example explains partial updates, reset, callbacks, unchanged notes and supplied content. |
| autobyteus-application-frontend-sdk/README.md, GLOSSARY.md | Reviewed ticket changes | The shown language, the two options and chat handle match shown-language.ts, the startup coordinator, agent-chat.ts and computer-viewer.ts. The old English-only description no longer applies. No public component removed. |
| autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs | Updated header | Distinguish the sizing matrix from MB-picker and MB-voice on plain 1280 and 320 px pages (API-05). |
| autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs | Updated header | NL-03 preserves the chat draft and reading position as steps reflow (API-07). |
| autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs and phone/mobile-applications-1001-cases.mjs | Updated headers | MSP-1029-1 checks Chinese chat with an English browser on a paired phone (API-08). |
| DESIGN.md | No change | No new compatibility path, global architecture rule or stored format. |
| TESTING.md | No change | Existing harnesses and layers; case descriptions belong in probe headers. |
| RELEASE.md | No change | Existing SDK branch verification applies; no version bump or release requested. |

**Pass.** Checked the four revised probes with node --check and compared all non-// lines byte for byte with fc58b677e4. No executable changes. No broader guideline updates or pending documentation decisions.
