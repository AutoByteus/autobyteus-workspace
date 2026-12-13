# Implementation handoff — autobyteus-830

Initial intake: SR-001 (c2c216aeda), direct Small / Low. Build only. SDK work independent of DI-001.

## DI-001 — Lead Radar release metadata

The design calls for 1.2.1 in application.json. At 245a813 that manifest contains manifestVersion 5 and frontendSdkContractVersion 7, **no version**. Lead Radar RELEASE.md, Release Decision says the version lives only in package.json. scripts/package-release.mjs reads it there. AutoByteus cc354be40b autobyteus-server-ts/src/application-bundles/utils/application-manifest.ts:209 rejects unknown fields, including version. Do not introduce it. Asked Solution Designer to correct the design and confirm removal of the 116 px phone scroll-margin rule for the wrapping note (src/frontend/styles.css:183) along with the dead pill rule.

## Test Impact Plan

N/A — no test catalog in either TESTING.md. Coverage investigation before implementation (2026-12-13). AutoByteus cc354be40b..34ba22f4d5 has only intake documents; Lead Radar 245a813 clean. No earlier ticket results.

Search both worktrees including gated tests, excluding ticket history: `rg -n 'mountAgentChat|launcherLabel|agent-chat-launcher|abc-(launcher|dot|input)|Agent working|Chat with the agent|Ask about these leads|Runs on your own runtime|topbar|pill-muted|scroll-margin|1\.2\.0'`; inspect controller events/markup, SDK fake DOM, styling, Lead Radar mount, manifest, e2e clicks and chat. Only Lead Radar mounts this panel.

| Cases | Decision | Boundary and reason |
| --- | --- | --- |
| SDK tests/agent-chat-controller.test.mjs + agent-chat-fake-dom.mjs | Add launcher cases; update fake; keep error/attach coverage | AC-001–005: mount via controller, custom/default name + title, no text, working/spinner, unseen and reset, click/showLauncher, injected one-line placeholder CSS. Run SDK package test including typed-backend-calls.type-test.ts for public options. |
| Lead Radar tests/topbar-style.test.ts | Remove obsolete wrap case; keep configure clearance and search-box height | AC-001/005: title no longer has a note to wrap. Inspect no pill visually. Lead kind and Edited pills stay. |
| tests/page-chat.test.ts, manifest.test.ts, remaining Lead Radar units | Still valid | AC-005: step words, first message and manifest contracts unchanged. npm test explicit gate; typecheck/build/validate and secret check with local tarballs in clean clone. |
| tests/e2e/lead-radar.ui.e2e.test.ts, lead-radar.phone.e2e.test.ts | Still valid (API/E2E); supplement with rendered preview | AC-001–005: retained test ID used for click/tap; send/Stop/history, phone sheet and failures unaffected. Inspect accessible name and actual geometry, desktop and touch. Reproduce original clipped hint with supplied probe before fixing. |
| upgrade-from-1.1.0.e2e.test.ts and live-upgrade-run.ts | Still valid, not selected | 1.2.0 references describe unchanged instructions and migration, not assertions about candidate version. No model/tool, persistence, framework API, Studio shell, mobile host or server changes. No provider use. |

Project checks: SDK fresh clone (workflow verification/build/test/pack), root type and repository gates, guards and ticket cycles. Lead Radar packaging on unpublished tarballs in scratch, no publishing, tags, pushes or hosted CI. Full real-node/E2E suites belong to API/E2E.
