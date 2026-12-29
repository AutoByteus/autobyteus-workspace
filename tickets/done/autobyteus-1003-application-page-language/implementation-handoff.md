# Implementation Handoff — autobyteus-1003

## Upstream Artifact Package

Ticket `tickets/in-progress/autobyteus-1003-application-page-language/`. `requirements-doc.md` Approved, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` Ready (no further design approval required). Independent architecture review required and passed: `design-review-report.md`, `architecture-review-revision-record.md`, `evidence/architecture-review-round-1.txt`. The prototype, host and browser probes in `probes/` are supporting evidence, not an alternative implementation. No UI specification or rework report.

## Current Implementation Summary

Initial, `implementation-revision-record.md` IR-001 on SR-001 / ARCH-REV-001. CRR, API-REV and DR: N/A. No rework trigger; included review note AR-001. Source and tests in 84216a852a on branch `codex/autobyteus-1003-application-page-language`. Only ticket files changed afterwards.

AutoByteus sends its resolved language as a launch-scoped event immediately before the existing bootstrap and again on changes. Pages can read it before rendering and react without losing user input. No release, SDK version change or translation of applications or SDK controls.

## Routing Classification

- `task_size=Medium`, `architectural_risk=High`, **Confirmed** against design-spec.md § Task Size And Architectural Risk. The change stays within the three existing owners but adds a public message and SDK API used by separately built pages.
- Code Review required; direct-route self-review not applicable. No escalation trigger: no new bootstrap field, server delivery, storage, security or support policy change.

## Reviewed Behavior Implementation Trace

| UC | Outcome | Implemented path | Check |
| --- | --- | --- | --- |
| 001 | First page render knows the host's tag | ApplicationKeptPage → ApplicationSurface.handleReady → ApplicationIframeHost.postBootstrapEnvelope posts language then bootstrap to the same window. Both phone and desktop use this bridge. | IMP-03–05,08; built clients downstream |
| 002 | Switch with page visible or kept | Settings → resolvedLocale → host watch gated by deliveredBootstrapKey → createStudioIframeLanguage stores the new tag before notifying listeners. No URL or mount change. | IMP-04,05,08; built hidden page downstream |
| 003 | Page API, including stop and disposal | application-startup-coordinator creates the source before provider.acquire; only current and onChange reach onBootstrapped. Stops the source at disposal and on startup failure, so a failed mount cannot keep updating the page. | IMP-04,10 |
| 004 | Browser tag standalone, also when no host message | StandaloneSameOriginBootstrapProvider.createLanguage snapshots navigator.language. Studio starts from the same browser value until told otherwise. | IMP-04,08 |
| 005 | Existing pages continue | Unknown event ignored. No change to bootstrap keys or contract versions. | IMP-03,05,08 |
| 006 | Manifest name preserved | ApplicationSurface.handleReady still uses currentApplication.manifestName; application.name unchanged. | IMP-05; NL-10 downstream |

Stayed inside the Scope Guardrail: Yes. No translation library, extension, backend, agent or per-app preference work.

## Key Files Or Areas

- `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`: language maker/check and types. One private constructor now writes the identical channel/version/event/payload for all eight makers. Public signatures and existing wire contents unchanged. This avoids copying the same envelope an eighth time and taking the file over 500 nonempty lines.
- `autobyteus-application-frontend-sdk/src/application-language.ts`, `src/application-startup/`, `src/index.ts`: provider-owned language sources and public type. An iframe accepts only the parent's expected origin, application, launch and valid message. Standalone has no message listener.
- `autobyteus-web/components/applications/ApplicationIframeHost.vue` is the sole sender; its spec uses the real localization runtime instead of a partial double. AR-001: asserts the entire ordered call list, and the clone-error double now fails on the bootstrap itself.
- `docs/custom-application-development.md` “Your page in the user's language”, frontend SDK README, GLOSSARY, web `docs/applications.md` and `docs/application-bundle-iframe-contract.md`. Both review suggestions included, including browser tags. The version table is unchanged.

## Important Assumptions And Known Risks

The two posts to one window arrive in order; the SDK starts listening before announcing ready. No negotiation or delay waiting for an optional host message. Applications choose their own texts and must subscribe to update an open page. An application that redraws its entire DOM could discard its own draft; the example updates text in place. The SDK's own English strings remain FU-001 in `follow-ups.md`. Future payload changes must respect strict key checks.

## Task Design Health Assessment Implementation Check

Feature; No Design Issue Found; No Refactor Needed. Confirmed: existing frame, localization and startup owners suffice. No Design Impact or Requirement Gap. The private envelope constructor is an in-file reduction of repetition, not a second contract owner.

## Legacy / Compatibility Removal Check

No wrappers, dual paths or old-behavior branches. The browser value serves standalone pages. Shared shapes remain tight. No new unrelated cleanup. Removed the unreachable second channel check in ApplicationIframeHost: isApplicationIframeEnvelope already requires equality to APPLICATION_IFRAME_CHANNEL before that point; contract tests exercise rejection. Removed the spec's now-obsolete localization mock. No remaining dead code identified in scope or elsewhere. Shared principles and DESIGN.md reapplied, no deviation. IMP-02: largest file 485 → 488 nonempty lines, largest source delta 90; none over 500 or 220 respectively.

## Persisted Data Transition Check

Not Affected (design § Persisted Data / State Transition Decision). In-memory value for a page launch only. No migration or version-specific path.

## Environment Or Dependency Notes

Node 22.23.1 / pnpm 10.28.2, macOS arm64. Worktree had dependency install and Nuxt preparation. SDK builds provide their own contracts; web prepare:shared-types and server pretypecheck use the server's prepare:source (build shared packages, generate Prisma). No new dependency or release workflow, no provider or live data required.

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

**Search**: `rg -l` across `tests`, `__tests__`, `test-support`, `*test*`, `*Test*`, `*.spec.*` including gated files and fixtures, outside tickets. No name removed or renamed.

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
| ApplicationIframeHost.spec.ts | app-pages | Needs Update + Add | 001,002,005,006 | Replace localization double with real runtime. AR-001 ordered calls once each and still test bootstrap clone failure on second call. Keep probe: Settings while a page loads, then switches on the mounted page; no repeats, none after unmount. |
| ApplicationSurface, ApplicationKeptPage, applicationAssetUrl, applicationShownNames | app-pages | Still Valid | 002,005,007 | Launch, retry, manifest name, kept frame; no changes to source URL. |
| application-name-language-probe NL-03, NL-10; mobile-applications-1001 MSP-1001-1 | app-pages, phone | Still Valid + Add downstream | 001–003,005,007 | Current cases check names/reload. API/E2E to cover a bilingual page, preserved draft, phone and installed earlier SDK. |
| full-mode, header-and-links, links-desktop, page-isolation, voice-input probes; phone 39, 72, 98, 781, earlier SDK fixture | app-pages, phone | Still Valid | 005 | Destructure the same members, filter events by name or ignore unknown events. No raw count. Other app-page/phone cases test unrelated surfaces, server calls or windows. |
| MobileApplicationHost, mobileApplicationsLanguage, LanguageSettingsManager*, localizationRuntime, AppLocalizationGate | phone, settings, web-shell | Still Valid | 001–003,007 | Shared entry, gate and preference changes; rest do not exercise page language. |
| rendererConsoleDiagnostics | desktop-shell search hit | Still Valid | — | Only reads a sample log line; no log change. |
| application-agent-addressing-boundaries and other whole-tree tests; SDK workflow/release checks | others, build-release | Still Valid | — | Reads contract test or package/repo inputs. Focused gates here; full others and fresh release checks downstream. No workflow edits. |

Selected here: contracts and frontend SDK suites (including type tests), focused Nuxt tests above, cheap gates and web guards, focused architecture checks, SDK browser fixture and guide review (AC-008). No full product journey in this role. No replaced/stale tests. A user opening an installed or standalone page, then using Settings while the page is kept, explains the sequence. A slow launch also allows a switch before ready. The ordering tests model events, not invented delays; invalid messages exercise the receiver's explicit trust boundary.

### Group Evaluation

| Group | Before → after (`pnpm test-catalog:files`) | Answer | Why |
| --- | --- | --- | --- |
| app-sdks | 47 → 48, new frontend-sdk/tests/application-language.test.mjs | Still one feature | SDK authoring contract, including the tooling and sample consumers of that contract. The new cases exercise the existing SDK entry and message protocol, not a new translation framework. |
| app-pages | 88 → 88, ApplicationIframeHost.spec.ts changed | Still one feature | Application page lifecycle across opening, display, window/host actions and interaction. The switch is another message on that same frame. |

No moves or new group; IMP-01 covers the catalog check. IMP-11 added during review of the local constructor reduction to compare each pre-existing maker with 0.10.0.

## Checks Run

Implementation checks only. Environment above throughout; exact commands in `evidence/IMP-*.txt`. 83abd264ac = source 84216a852a plus a whitespace-only adjustment to a stored probe diff, not to the applied code. No baseline edits.

| Check | Command / steps | Commit | Code exercised / AC | Result | Evidence in evidence/ and what to look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | pnpm check:test-catalog; test-catalog:files | 84216a852a | Catalog and placement | Pass | IMP-01-catalog.txt: 3780 files / 80 groups; app-sdks 48, app-pages 88 |
| IMP-02 | check_licensing.py; check_repository_artifact_hygiene.py; git diff --check; source line counts | 84216a852a → 83abd264ac | Repository checks, size | Pass after ticket fix | IMP-02-quality.txt: both scripts passed; diff check initially exit 2 on 14 single-space context lines in the supplied prototype. IMP-02-bounds.txt: removed blank-line spaces only; both patches apply to identical trees 64d618e63188 on cdfa8e2b61. Final diff check exit 0. |
| IMP-03 | pnpm -C autobyteus-application-sdk-contracts test | 83abd264ac | Contracts, v4 makers, validators; AC-001,005–007 | Pass | IMP-03-contracts.txt: 34 pass, 0 skipped |
| IMP-04 | pnpm -C autobyteus-application-frontend-sdk test | 83abd264ac | SDK bootstraps, language, disposal and public type tests; AC-001,002,004,006 | Pass | IMP-04-frontend.txt: 120 pass, 0 skipped, tsc exit 0 |
| IMP-05 | pnpm -C autobyteus-web test:nuxt (11 selected files, --run --maxWorkers=2) | 83abd264ac | Host/Surface/KeptPage, name and URL, Settings and runtime, mobile entry; AC-001–003,005,007 at component level | Pass | IMP-05-web.txt: 58 passed, 6 in host including intentional clone failure |
| IMP-06 | Web guard:web-boundary, guard:localization-boundary, audit:localization-literals | 83abd264ac | Web source and localization guards | Pass | IMP-06-boundaries.txt: zero unresolved findings |
| IMP-07 | Server Vitest application architecture subset --no-watch | 83abd264ac | Cross-package ownership and application contract references | Pass | IMP-07-owners.txt: 4 files, 37 passed |
| IMP-08 | Chromium, sandboxed page fixture P2/P3, published 0.9.1 vs current build | 83abd264ac | SDK startup and switch; AC-001,002,005 | Pass | IMP-08-preview.txt, IMP-08-first.png, IMP-08-switch.png: 2/2; same load ID, “my note”, no page errors |
| IMP-09 | Fresh --no-local shallow clone, pnpm install --frozen-lockfile only, pnpm -C autobyteus-web typecheck | 83abd264ac | Clean-checkout web gate including application and cross-package projects | Pass | IMP-09-web-types.txt: 0 production; test files 84 in 34 = baseline. 90.53 s, no memory abort. |
| IMP-10 | Read guide, related docs and compile extracted guide example against built SDK with tsc --strict --noEmit | 83abd264ac | Public API, tags, older versions, standalone, what is not translated; AC-008 | Pass | IMP-10-guide.txt: current() then onChange(show); exit 0 |
| IMP-11 | Transpile 4e280e8809 iframe contract and compare existing makers with built code | 83abd264ac | Constructor output, not payload validation (IMP-03); AC-005,007 | Pass | IMP-11-wire.txt: seven identical serializations, same payload references |
| IMP-12 | pnpm check:contract-dist | 83abd264ac | Tracked dist packages, not SDK output | Pass | IMP-12-dist.txt: 3 match |
| IMP-13 | pnpm check:module-cycles --ticket, then strict default after refresh | 83abd264ac | Source graph; target origin/personal, base 4e280e8809 in both | Pass | IMP-13-cycles.txt: no new reciprocal folder pairs, no findings or warnings |
| IMP-14 | pnpm -C autobyteus-server-ts typecheck (serialized shared builds, low scheduling priority) | 83abd264ac | Server and test cross-package type gate | Pass | IMP-14-server-types.txt: 0 production; test files 712 in 242 = baseline |

### Base refresh and reuse

- Prior ticket head 9e46bd0a1a (design 7e58f6dff1 and ARCH-REV-001 only), merge-base ae0a702392. Fetched origin/personal at 4e280e8809 and merged into the ticket as cdfa8e2b61 **before** implementing.
- Own: only this ticket's 14 documents, probes and evidence. Incoming: four application package manifests, devkit minimum and starter manifest, web package manifest, custom-application-development guide. Both: empty; no conflicts or behavior decided in a resolution. No test, harness, lock, schema or case list changed on the base.
- Cheap gates on implemented code above. No pre-merge implementation checks to repeat. Steps 2–6 of TESTING.md: no touched paths shared by tests at merge, no incoming tests exercising ticket work, no foundation or shared-list changes. The incoming release and original prototype results stand for their respective trees; not used as final code proof. Package gates, guide example, focused tests and SDK fixture exercise the actual post-merge implementation.
- No GraphQL/generated diff. No third-party live checks needed. The SDK gate is a build input, not a release request: branch SDK verify, packed installs, release-path build evidence and full `others` remain downstream. No publish, merge to personal, tag, release, or deployment here.

## Frontend Rendered-Result Check

No new product UI or visual specification. AC-001,002,005 require a page to see the tag without reload. Reviewed ApplicationSurface (startup overlay, launch and reveal), ApplicationKeptPage, MobileApplicationHost, LanguageSettingsManager and localizationRuntime. Per TESTING.md, implementation inspection used a narrow browser fixture, not the user's running application.

- IMP-08: in a temporary HOME, ran only cases P2/P3 of the supplied browser fixture with Chromium, the actual frontend SDK build and published SDK 0.9.1. Added page-error capture and images to the temporary copy. Its local host simulates the message exchange; IMP-05 checks the sender itself.
- Inspected the sandboxed 600 × 300 page. The first own heading was “你的花圃”, no first English heading. Entered “my note” and switched to English: “Your beds”, input still focused and intact, document language updated and load ID unchanged. Both headings fit and were readable. The previous SDK rendered as before. No page errors or interaction issues to correct. Evidence: IMP-08-preview.txt, IMP-08-first.png, IMP-08-switch.png. Fixture server and browser closed.
- The previous SDK and the language-aware page are examples, not changes to any application. This layer does not prove a built node, hidden production frame, phone UI or Electron shell. Standalone here is covered by SDK tests; the solution's browser P4/P5 used the prototype.

## Downstream Coverage Hints / Suggested Scenarios

- AC-001,002,007: an invented bilingual page in a built node, e.g. adapt the fixture of application-name-language-probe (NL-03/10). Observe its first own heading and language, type a draft, switch en → zh-CN → en while kept hidden in Settings. Check each update, no page file requests, same document and input; startup application.name remains the manifest name. An unsupported tag uses the app's own default.
- AC-003: phone production bundle, paired and in Chinese; mobile-applications-1001-cases.mjs shows the same entry. Use a fresh MSP-1003 ID for new coverage. The user can set a different language here than on desktop.
- AC-004–006: retain standalone/silent-host, published 0.9.1 page under current post order and a language switch, listener stop and unrelated windows/launches. Do not treat an English SDK-owned startup screen as the application's first own screen.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent coverage and sign-off remain with API/E2E. No built node, isolated desktop, paired phone, release build, GitHub actions or packed installs run by implementation. Apply TESTING.md fresh-start requirements for the SDK and contract inputs, and remaining always-run groups. Only invented applications; no release without the user's word.
