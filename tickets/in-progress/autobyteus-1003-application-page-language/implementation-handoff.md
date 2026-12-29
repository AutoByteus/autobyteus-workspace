# Implementation Handoff — autobyteus-1003

## Test Impact Plan

Planned on cdfa8e2b61 before implementation. TESTING.md, TEST-CATALOG.md and `pnpm --silent test-catalog:files app-sdks app-pages phone settings web-shell build-release others`.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| app-sdks | Contract and page startup API, including standalone | New required provider method, context addition |
| app-pages | Web sends two events on ready; kept pages hear changes | #3 test expecting one post |
| phone | Same frame on phone | Renderer also on phone |
| settings, web-shell | Settings and resolved locale are upstream of each switch | No settings/schema change |
| build-release | SDK test entry, fresh-start build inputs | SDK verify gate |
| others | Whole-tree checks | Always |

Catalog #9 is server startup, not page startup. No server, schema, persistence, runtime, shared harness, tools or prompt changes. Unaffected: app-catalog, app-runtime, app-config, extensions, computers (not changing manifest, listing, launch configuration, engine, backends, ready-made UI or other bridge contracts); desktop-shell, ios-app, android-app (no native changes); all run, agent, provider, collaboration, project, file, memory, node, security, integration, server lifecycle, core library and streaming groups (no changes outside this page path).

**Search**: `rg -l` across tests, __tests__, test-support, *test*, *Test*, *.spec.* including gated files and fixtures, outside tickets. No name removed or renamed.

| Name or owner searched | Tests found |
| --- | --- |
| ApplicationIframeHost, ApplicationIframeEnvelope, APPLICATION_IFRAME_, ApplicationHostBootstrap, autobyteus.application.host/ui, application-iframe-contract | Contract test, frontend links/voice/viewer, application-agent-addressing-boundaries, ApplicationIframeHost, ApplicationSurface, applicationAssetUrl, rendererConsoleDiagnostics, probes below |
| ApplicationBootstrappedContext, onBootstrapped, startApplication, startApplicationWithDependencies, ApplicationBootstrapProvider, StudioIframeBootstrapProvider, StandaloneSameOriginBootstrapProvider, ApplicationStartupWindow, createExternalLinks, createLanguage, application-startup/types/coordinator | Startup and typed-backend tests, old starter fixture and probes below; only application-startup.test.mjs doubles the provider |

| Test or case | Group | Decision | AC | Why |
| --- | --- | --- | --- | --- |
| application-iframe-contract.test.mjs | app-sdks | Add cases; keep existing | 001,005,006,007 | v4 language event round trip, arbitrary nonempty tag, strict fields/version; bootstrap rejects extra field. Keep all other event maker/check pairs covered if sharing envelope construction within the 500-line bound. |
| application-language.test.mjs | app-sdks | Add | 001,002,004,006 | Page listens before ready; parent, origin and launch checks, current value and changes, unsubscribe and disposal, browser when standalone or not told. |
| application-startup.test.mjs and .type-test.ts | app-sdks | Needs Update | 001,002,004,006 | Required provider member, public type and callback, disposal private to startup. |
| Remaining contracts and frontend SDK including voice, links, viewer, typed-backend; older starter fixture | app-sdks | Still Valid | 005 | Consumers ignore added member; run package gates. Backend, devkit, starter and samples unchanged; packed-package gate downstream. |
| ApplicationIframeHost.spec.ts | app-pages | Needs Update + Add | 001,002,005,006 | Replace localization double with real runtime. AR-001 ordered calls once each and still test bootstrap clone failure on second call. Keep probe: Settings while a page loads, then switches on the kept page; no repeats, none after unmount. |
| ApplicationSurface, ApplicationKeptPage, applicationAssetUrl, applicationShownNames | app-pages | Still Valid | 002,005,007 | Launch, retry, manifest name, kept frame; no changes to source URL. |
| application-name-language-probe NL-03, NL-10; mobile-applications-1001 MSP-1001-1 | app-pages, phone | Still Valid + Add downstream | 001–003,005,007 | Current cases check names/reload. API/E2E to cover a bilingual page, preserved draft, phone and installed earlier SDK. |
| full-mode, header-and-links, links-desktop, page-isolation, voice-input probes; phone 39, 72, 98, 781, earlier SDK fixture | app-pages, phone | Still Valid | 005 | Destructure the same members, filter events by name or ignore unknown events. No raw count. Other app-page/phone cases test unrelated surfaces, server calls or windows. |
| MobileApplicationHost, mobileApplicationsLanguage, LanguageSettingsManager*, localizationRuntime, AppLocalizationGate | phone, settings, web-shell | Still Valid | 001–003,007 | Shared entry, gate and preference changes; rest do not exercise page language. |
| rendererConsoleDiagnostics | desktop-shell search hit | Still Valid | — | Only reads a sample log line; no log change. |
| application-agent-addressing-boundaries and other whole-tree tests; SDK workflow/release checks | others, build-release | Still Valid | — | Reads contract test or package/repo inputs. Focused gates here; full others and fresh release checks downstream. No workflow edits. |

Selected here: contracts and frontend SDK suites (including type tests), focused Nuxt tests above, cheap gates and web guards, focused architecture checks, SDK browser fixture and guide review (AC-008). No full product journey in this role. No replaced/stale tests. A user opening an installed or standalone page, then using Settings while the page is kept, explains the sequence. A slow launch also allows a switch before ready. The ordering tests model events, not invented delays; invalid messages exercise the receiver's explicit trust boundary.
