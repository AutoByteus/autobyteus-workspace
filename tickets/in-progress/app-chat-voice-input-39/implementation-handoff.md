# Implementation Handoff — autobyteus-39 (app chat voice)

Draft: the Test Impact Plan was written before any code change. The other sections are completed at the end of the round.

## Test Impact Plan

Written 2026-12-22 at `0979f5034c`, before code changes.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | The iframe contract and the frontend SDK (startup, chat panel) change | — |
| `app-pages` | Frame, surface, full mode, link rules, running and host stores | — |
| `composer` | Voice Input gains a caller: source `'application-chat'` | — |
| `phone` | The microphone notice in the phone bar; a microphone in an app chat on the phone | — |
| `web-shell` | New localized notice strings | — |
| `others` | Every ticket | — |

Unaffected areas:

- No server source changes, so no run, runtime or data behaviour changes: every `*-runtime`, `agent-runs`, `streaming`, `run-history`, `restart-resume`, `teams`, `orgs`, `collaboration`, `projects`, `app-runtime`, `app-config`, `app-catalog`, memory, skills, tools, files, workspaces, terminal, token and compaction groups.
- No native wrapper, desktop shell or computer changes: `ios-app`, the Android and desktop groups, `computers`.
- `extensions`: not picked, because the Voice Input extension and the voice store flow do not change. Its web store specs are run anyway as search hits.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Links store (loses its three local checks) | `grep -rlE 'applicationLinksStore\|useApplicationLinksStore'` over test files | `ApplicationFullModeHost.spec`, `ApplicationLinkConfirm.spec`, `ApplicationSurface.spec`, `MobileApplicationHost.spec` |
| The moved rules | `grep -rlE 'isShownAndRunning\|isPageCovered\|isSomethingOpen\|userActivation\|hasRecentUserAction'` | `ApplicationLinkConfirm.spec`, `applicationExternalLinkOpener.spec`, `application-header-and-links-probe.mjs` |
| `ApplicationBootstrapProvider` (gains `createVoiceInput`) | `grep -rlE 'createExternalLinks\|createVoiceInput\|ApplicationBootstrapProvider'` | `frontend-sdk/tests/application-startup.test.mjs` |
| Chat panel | `grep -rlE 'createAgentChatView\|mountAgentChat\|agent-chat/'` | `agent-chat-controller.test.mjs`, `application-agent-conversations.test.mjs`, `typed-backend-calls.type-test.ts` |
| Host components | `grep -rlE 'ApplicationIframeHost\|ApplicationSurface\b\|ApplicationFullModeHost\|MobileApplicationHost'` | `ApplicationFullModeHost.spec`, `ApplicationKeptPage.spec`, `ApplicationLinkConfirm.spec`, `ApplicationIframeHost.spec`, `ApplicationSurface.spec`, `MobileApplicationHost.spec`, `rendererConsoleDiagnostics.spec`, `default-drawer.spec` |
| Iframe contract | `grep -rlE 'createApplicationOpenLinkEnvelope\|APPLICATION_IFRAME_OPEN_LINK_EVENT\|application-iframe-contract'` | `contracts/tests/application-iframe-contract.test.mjs`, `ApplicationIframeHost.spec`, server `tests/architecture/others/application-agent-addressing-boundaries.test.ts` |
| Voice source union | `grep -rlE 'application-chat\|VoiceInputRecordingRequest\|VoiceInputRecordingSource'` | none |
| `useVoiceInputStore` | `grep -rlE useVoiceInputStore` | 18 files: agentInput, memory, projects, voiceInput specs; `stores/__tests__/extensions/{voiceInputStore,phoneDictation,extensionsStore}.spec`; agentOrg services specs; two voice integration tests; `projects-voice-cases.mjs` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `contracts/tests/application-iframe-contract.test.mjs` | app-sdks | Needs Update | REQ-005, AC-009 | Every voice kind accepted; extra, missing and wrong fields refused. It must not gain `targets/(agent-run…)` strings, which the server boundary test counts |
| `frontend-sdk/tests/application-startup.test.mjs` | app-sdks | Needs Update | REQ-010, REQ-011 | Provider fakes need `createVoiceInput`; attach before `onBootstrapped`, dispose |
| `frontend-sdk/tests/application-voice-input.test.mjs` | app-sdks | Add | AC-009, AC-011 | Which messages are accepted; what is sent |
| `frontend-sdk/tests/agent-chat-voice.test.mjs` | app-sdks | Add | AC-001, 003, 004, 011; QR-002 | Button, status row, dictation IDs, late words |
| `frontend-sdk/tests/agent-chat-controller.test.mjs` | app-sdks | Needs Update | AC-005, AC-010 | Drafts per conversation; cancel on change and when the composer goes |
| `frontend-sdk/tests/agent-chat-fake-dom.mjs` | app-sdks | Needs Update (helper) | — | What the new controls need of the DOM |
| `application-agent-conversations.test.mjs`, `typed-backend-calls.type-test.ts` | app-sdks | Still Valid | AC-014 | No conversation or typed-call change |
| `composables/applications/__tests__/useApplicationDictation.spec.ts` | app-pages | Add | AC-004 to AC-008 | Eligibility, settling, one `ended` per ID |
| `components/applications/__tests__/ApplicationMicrophoneNotice.spec.ts` | app-pages | Add | AC-007 | When it shows; Cancel |
| `ApplicationIframeHost.spec.ts` | app-pages | Needs Update | AC-008, AC-009 | Voice requests validated; updates posted to this frame only |
| `ApplicationSurface.spec.ts` | app-pages | Needs Update | AC-006 | The surface connects frame and dictation; reload gives no eligible page |
| `ApplicationFullModeHost.spec.ts`, `MobileApplicationHost.spec.ts` | app-pages, phone | Needs Update | AC-007, AC-012 | Where the notice sits |
| `applicationHostStore.spec.ts`, `runningApplicationsStore.spec.ts` | app-pages | Needs Update | REQ-006 | The two moved rules at their new owners |
| `ApplicationLinkConfirm.spec.ts`, `applicationExternalLinkOpener.spec.ts`, `ApplicationKeptPage.spec.ts`, `default-drawer.spec.ts`, `rendererConsoleDiagnostics.spec.ts`, the rest of `app-pages` web-nuxt | app-pages | Still Valid | AC-014 | Behaviour preserved; they guard the move |
| `tests/e2e/app-pages/application-header-and-links-probe.mjs` | app-pages | Still Valid | AC-014 | Outside links in a real browser, after the rules moved |
| `tests/e2e/app-pages/application-voice-input-probe.mjs` | app-pages | Add | AC-001, 003 to 011 (browser parts) | Real host page, real app page with the SDK, real capture from a fake device |
| A phone case `MSP-39-*` | phone | Add | AC-012, AC-007 | Production phone bundle with the recording shell |
| Voice store, composer and projects voice specs and integration tests | composer, extensions | Still Valid | AC-014 | Store flow unchanged; only the source union grows |
| Server `tests/architecture/others/**` | others | Still Valid | — | No server source change; run once |

Baseline at `0979f5034c` (before code): contracts and frontend SDK tests pass (frontend SDK 54/54); 50 web spec files, 452 tests pass (IMP-00).
