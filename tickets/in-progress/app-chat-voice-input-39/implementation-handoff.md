# Implementation Handoff — autobyteus-39 (app chat voice)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected; **ARCH-REV-002 Pass** on SR-002, received from `/architecture_reviewer`.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `handoff.md` (Solution Designer; the Task's constraints word for word), `follow-ups.md`, `evidence/design-probe/`, `evidence/architecture-review/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `release-deployment-report.md`, `delivery-revision-record.md` (DR-001, Blocked), `evidence/DEL-03-merged-phone-cases.log`. Earlier: CRR-001 (resolved in IR-002, CRR-002 Pass)

All paths are in `tickets/in-progress/app-chat-voice-input-39/`. Worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-39-app-chat-voice-input`, branch `feat/autobyteus-39-app-chat-voice-input`, base `origin/personal` @ `e19bc82c07`. Nothing is pushed or merged.

**Task constraints (carried on):** hold any merge into `origin/personal` until `/project_task_manager` gives explicit clearance after Mac coordination, and ask it before merging. No clearance has been given. No release, SDK publication or app rollout is authorized.

## Current Implementation Summary

An application's shared agent chat now has a microphone. The page asks AutoByteus to dictate; AutoByteus records with its existing voice store and sends back only the state and the words, which go into that conversation's box and are never sent by themselves.

- **Contract:** two additive events, `autobyteus.application.ui.voice-input` (page → host: `watch`, `start`, `stop`, `cancel`) and `autobyteus.application.host.voice-input` (host → page: `status`, `phase`, `ended`), with exact-key validators. Contract version stays `4`.
- **SDK:** `application-voice-input.ts` (service found by the startup client, its own window type); the chat panel's button, status row and dictation IDs (`agent-chat/agent-chat-voice.ts`); unsent text kept per conversation, and a dictation cancelled when its box goes.
- **Web:** `useApplicationDictation` (who may dictate, discard rules, one `ended` per dictation ID); frame and surface wiring; `ApplicationMicrophoneNotice` over the page (wide window) and in the phone's application bar; the three link rules moved to where links and dictation both read them.
- **Docs:** contract doc, applications, electron packaging, remote access, custom application development (with what Lead Radar and other apps need), SDK README, glossary.

- Implementation cycle: `Rework` (Local Fix after delivery round 1). IR-003 changes one phone test case: it opens Applications from the run list's menu, which autobyteus-902, merged from `personal`, made the only way. No product source changed. Before it, IR-002 gave the host window's target-origin rule one owner in the contracts package
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`, `CRR-002`, `CRR-003`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `DR-001`
- Triggering finding IDs: none numbered; DR-001's failing case `MSP-39-1`, fixed. ARCH-REV-002's Low finding L-003 (the phone's connection sheet is opened by the user with Check, not raised by itself) was kept in mind for the docs: none of them says AutoByteus raises it.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: three parts change (contracts, frontend SDK, web), no server or persisted data; an app page gains a way to have the microphone turned on and to receive the words, so the external contract and isolation are at stake.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | New: click, speak, Stop, edit, Send | `agent-chat-voice.ts` → `application-voice-input.ts` → `ApplicationIframeHost.vue` → `useApplicationDictation` → `voiceInputStore` (`application-chat`) → `ended` with text → the box | IMP-05 VI-02, IMP-09 |
| UC-002 | New: no microphone while dictation is not available | `watch` / `status`; the button follows `available` | IMP-05 VI-04, SDK tests |
| UC-003 | New: AutoByteus says why; the box is unchanged | The store's existing toasts; `ended` with `null` | IMP-05 VI-05 |
| UC-004 | New: discarded on cancel, change, close, reduce, leave, reload, stop, and on covering while the microphone is on | `agent-chat.ts`, `agent-chat-view.ts` (chat); `useApplicationDictation` watchers (host) | IMP-05 VI-06 to VI-09, composable spec |
| UC-005 | Changed: each conversation keeps its own unsent text | `agent-chat.ts` `showDraftOf` | IMP-05 VI-06, IMP-09, controller tests |
| UC-006 | New: AutoByteus's own notice with Cancel | `ApplicationMicrophoneNotice.vue` in `ApplicationFullModeHost.vue` and `MobileApplicationHost.vue` | IMP-05 VI-08, VI-11, IMP-08 |
| UC-007 | New: refused without a recent action, when not the shown running app, when covered, or while another dictation runs | `useApplicationDictation.start`; wrong application or launch IDs are dropped in the frame | IMP-05 VI-10, host specs |
| UC-008 | New: the same on the phone | The same surface; the store's phone capture; notice in the bar | IMP-08 with the recording shell stand-in; no real phone |
| UC-009 | Preserved: older app, older host, standalone: a chat without a microphone | No `watch` or no answer; `StandaloneSameOriginBootstrapProvider.createVoiceInput` returns `null` | IMP-05 VI-13, IMP-11, SDK tests |
| UC-010 | Preserved: AutoByteus's own dictation, app chat send, outside links | Store flow unchanged; link rules moved without behaviour change | IMP-02, IMP-06, IMP-07 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`, `README.md`; `autobyteus-application-frontend-sdk/src/application-external-links.ts` (IR-002)
- `autobyteus-application-frontend-sdk/src/application-voice-input.ts`, `src/application-startup/*`, `src/agent-chat/{agent-chat-voice,agent-chat,agent-chat-view,agent-chat-styles}.ts`
- `autobyteus-web/composables/applications/useApplicationDictation.ts`
- `autobyteus-web/components/applications/{ApplicationMicrophoneNotice,ApplicationIframeHost,ApplicationSurface}.vue`, `fullMode/{ApplicationFullModeHost,ApplicationFullScreenEscNote}.vue`, `components/mobile/applications/MobileApplicationHost.vue`
- `autobyteus-web/stores/{applicationHostStore,applicationLinksStore,runningApplicationsStore}.ts`, `utils/userActivation.ts`, `types/voiceInput.ts`, `localization/messages/{en,zh-CN}/applications.ts`
- `autobyteus-server-ts/tests/architecture/others/application-framework-boundaries.test.ts` (Vue file count)
- New tests: `tests/e2e/app-pages/application-voice-input-probe.mjs`, `tests/e2e/phone/mobile-applications-39-cases.mjs`, `composables/applications/__tests__/useApplicationDictation.spec.ts`, `components/applications/__tests__/ApplicationMicrophoneNotice.spec.ts`, frontend SDK `tests/{application-voice-input,agent-chat-voice}.test.mjs`

## Important Assumptions

- A click inside the sandboxed app page counts as a recent user action in the host window (`navigator.userActivation`). The design probe and IMP-05 VI-02/VI-10 show it in Chrome 151; the desktop app and phone webviews are not proven.
- The node's dictation routes, the Voice Input extension and the store's capture and transcription flow are unchanged; only a source value is added.

## Known Risks

- Not exercised: a real phone, the packaged desktop app, a real transcription. All checks use Chrome's fake capture device (or the recording shell stand-in) and a stand-in for the two dictation routes.
- On a phone the application's name is cut in the notice, also a short one: "Lead Radar" shows as "Microphone on for Lead Ra…" at 390 px and "Le…" at 360 px. This is what the requirement asks ("the app's name is cut, never Cancel"); it is visible, so worth a look.
- On a wide window the notice lies over the top centre of the app's page while the microphone is on, so it can cover a heading there (approved placement).
- Installed apps get the microphone only after a rebuild with a published SDK (FU-001).
- On a page without `box-sizing: border-box` the chat's message box is too high. Older than this ticket; found by code review and left there (FU-007).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: no design issue for the feature; a boundary or ownership issue for the three link-only checks
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`, only that move
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: commit `6832f168dd` moves the rules; the link specs stayed green, and IMP-06 ran all 15 link cases. The design's two deliberate deviations are implemented as written (the service in a `WeakMap`; the join rule and status words in both web and SDK).

Decisions taken during implementation, for review:

1. The notice and the Full screen Esc note share one top-centre column, so the notice stands under the note. This needed a class change in `ApplicationFullScreenEscNote.vue`, which the file mapping does not list.
2. On the phone, the back button's "Applications" label is read but not drawn while the notice shows, and its right padding shrinks (still 44 px), so the notice fits.
3. The draft rule also cancels a dictation begun with no conversation when the next conversation has its own text; otherwise its words would join that other text.
4. Disabled button states use `aria-disabled`, so the button keeps the keyboard focus through its states.
5. The slow-transcription hint stands on its own line under "Transcribing voice input...", without the "·": beside it, it was squeezed into a narrow column.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. The events are additive; an older side ignores them.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (the three checks left `applicationLinksStore`; one unreachable check written during the round was removed)
- Dead code found elsewhere, added to `follow-ups.md`: `None` (no systematic search was made)
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None` beyond the design's two
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes`. Largest: `agent-chat-view.ts`, 469 non-empty lines; no source file changed by more than 220 lines.
- Notes: `follow-ups.md` gained FU-004 (stale HL-13 in the links probe), FU-005 (a failed send's text is dropped after a conversation change; older than this ticket) and FU-006 (a stale devkit test). FU-004 and FU-006 are marked urgent, as both tests also fail at the base; their IDs went to the Solution Designer. FU-003 is the Solution Designer's, FU-007 code review's. The NAS-83 to NAS-89 guard failure is already FU-006 of ticket 884.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
- Design-spec decision reference: `design-spec.md`, Persisted Data / State Transition Decision
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: unsent text and dictations are in memory only
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No dependency added; `pnpm-lock.yaml` unchanged. No version bumped.
- Probes need `pnpm -C autobyteus-server-ts build`, built contracts and frontend SDK packages, and for the phone `pnpm -C autobyteus-web build:mobile-web`.
- Phone probe on this machine: with `TMPDIR` on the data drive a node took about 74 s to start and the probe's two-node health wait timed out; with `TMPDIR` under `/tmp` it passes.
- The worktree holds untracked `dist/` folders of the four application packages (build outputs, not committed).

## Test Impact Plan

Written 2026-12-22 at `0979f5034c`, before code changes; the last paragraph says what changed during the round.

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
| Server `tests/architecture/others/**` | others | Still Valid, except `application-framework-boundaries.test.ts`: Needs Update | — | No server source change. The boundary test counts the application feature's Vue files, which this change adds to (found in IMP-03) |

- Selected to run: IMP-00 to IMP-13 below.

Changes during the round: the links probe was planned as `Still Valid` and turned out stale at HL-13 (FU-004). The phone case is `mobile-applications-39-cases.mjs`, run by `mobile-applications-781-cases.mjs` on its stack, so the neighbouring `MSP-781`, `MSP-789` and `MSP-848-1` cases were run too. `application-framework-boundaries.test.ts` was planned as `Still Valid` and needed its Vue file count raised from 33 to 34. `autobyteus-application-frontend-sdk/package.json` lists the two new test files; `autobyteus-web/package.json` gains `test:e2e:application-voice-input`.

## Checks Run

Environment unless a row says otherwise: Linux x86_64, Node v22.23.2, Google Chrome 151.0.7922.173. Evidence files are in `evidence/`; each log's header gives the command. Product sources last changed at `583e0a3717` (IR-002). Rows for checks that change reached are updated to it; the others stand on their earlier commit (see the rerun plan under the table).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00 | Baseline before code: contracts and SDK tests; web specs for the touched folders | `0979f5034c` | as above | Base | AC-014 baseline | Pass | `IMP-00-baseline-sdk.log`, `IMP-00-baseline-web.log` | `Tests  452 passed (452)` |
| IMP-01 | Fresh clone: the application SDK workflow's `verify` job (build, four packages' tests, release test, `application-sdk:verify`, `verify-packed`); then the three sample apps' tests | `583e0a3717` | temporary HOME, fresh clone | Contracts, frontend SDK, backend SDK, devkit, sample apps | AC-005, 009, 010, 011 (SDK) | Pass | `IMP-01-r2-fresh-clone-sdk.log` (IR-001: `IMP-01-fresh-clone-sdk.log`) | contracts 17/17, frontend SDK 78/78, backend 14/14, devkit 126/126, release 13/13; `install, create a starter, typecheck, test, pack, validate and release`; samples 1, 3, 27; with the rule broken on purpose `not ok 55`, `not ok 66` |
| IMP-02 | Web specs of the picked catalog groups and every spec that names `voiceInputStore`; the Electron links spec | `b1a620598d`; the changed spec on the content of `583e0a3717` | clean environment | Web: applications, composer, phone, shell, store users | AC-005 to AC-010, AC-014 | Pass | `IMP-02-web-specs.log`, `IMP-02-r2-fullmode-spec.log` | `Test Files  207 passed (207)`, `Tests  1734 passed (1734)`; Electron `5 passed (5)`; `ApplicationFullModeHost.spec.ts` rerun `10 passed (10)` |
| IMP-03 | Server unit files of `app-pages` and `tests/architecture/others`; after CRR-001 the architecture folder again | unit files `b1a620598d`; architecture `583e0a3717` | clean environment | Server unit; whole-tree architecture rules | project gates | Fail (one test that also fails at the base) | `IMP-03-r2-architecture.log` (IR-001: `IMP-03-server-unit-and-architecture.log`) | rerun `1 failed \| 80 passed (81)`: `NAS-83` to `NAS-89` only (at `e19bc82c07` only the model document names them) |
| IMP-04 | From the clone of IMP-01 after `git clean -xdf`: frozen install, hygiene, licensing, web guards and typecheck, `generate:electron`, `build:mobile-web`, server build | `b1a620598d` | temporary HOME | The release build steps that import the changed packages | project gates | Pass | `IMP-04-fresh-clone-web-server.log` | `untracked files: 0`, every `step … exit 0`, `production errors: 0` |
| IMP-05 | `pnpm -C autobyteus-web test:e2e:application-voice-input` | `583e0a3717` | built node, Nuxt dev, fake capture device, dictation routes and conversations stood in | Host, contract, SDK chat panel together | AC-001, 003 to 011 (browser parts) | Pass | `IMP-05-r2-browser-probe.log`, `IMP-05-r2-browser-probe-result.json`; screenshots `IMP-05-VI-*.png` from `6019cca970` (nothing rendered changed) | `Pass VI-01` … `Pass VI-14`; `"unexpectedBrowserErrors": []` |
| IMP-06 | `test:e2e:application-header-and-links --released-sdk-ref=application-sdk-v0.1.1` (the default stops at HL-13, FU-004) | `583e0a3717` | as IMP-05 | Outside links: the sender changed by IR-002 | AC-014 | Fail (probe's own assertions; FU-004) | `IMP-06-r2-header-and-links-probe.log`, `IMP-06-r2-header-and-links-result.json` (IR-001: `IMP-06-header-and-links-probe.log`) | all 15 cases recorded without a case failure; only `the sandbox blocked the released-SDK link once: 2`, the closing count, as before |
| IMP-07 | `test:e2e:mobile-shell --cases=MSP-848-1,MSP-781-1..8,MSP-789-1,MSP-789-2,MSP-39-1`, rebuilt with `build:mobile-web` and rerun after CRR-001 | `583e0a3717` | built mobile web, throwaway nodes | Phone application page and phone dictation, existing cases | AC-014 | Pass (all 12) | `IMP-07-r2-phone-cases.log`, `IMP-07-r2-mobile-shell-result.json` | `MSP-848-1`, `MSP-781-1` to `781-8`, `MSP-789-1/2`, `MSP-39-1` all `Pass`; `mobile-shell probe: Pass` |
| IMP-08 | `test:e2e:mobile-shell --cases=MSP-39-1` | `ff7a9bb2e5` (merged tree) | as IMP-07, recording shell and dictation routes stood in | Phone bar notice, app chat on the phone | AC-007, AC-012 | Pass | `IMP-08-r3-phone-MSP-39-1.log`, `IMP-08-r3-mobile-shell-result.json`, `IMP-08-r3-MSP-39-1-recording-390.png` | `MSP-39-1 Pass`; 390 and 360 px `cancelCut=False`, back width 44; cancels 53, 55, 90 ms |
| IMP-09 | Lead Radar `e395d8e`, source unchanged, built with `pnpm pack` tarballs of this SDK; a journey script on a throwaway node | `6019cca970` | dictation routes and a fake Codex CLI stood in | The real app, its backend and conversations, host and SDK | AC-002, AC-005, AC-010 | Pass | `IMP-09-lead-radar-journey.log`, `IMP-09-lead-radar-journey.mjs`, `IMP-09-lead-radar-result.json`, `IMP-09-lead-radar-build.log`, `IMP-09-*.png` | `what the send answered {"status":200`; `Send delivers exactly the edited text`; app tests `279 passed \| 42 skipped`. The script later gained `--mode` (IMP-11, IMP-12); the journey's steps are the same |
| IMP-10 | Server and web typecheck, web guards, test catalog, licensing, artifact hygiene, `check:module-cycles --ticket` | `b1a620598d`; licensing, hygiene, catalog and diff check again at `583e0a3717` | ticket worktree | Whole change | project gates | Pass | `IMP-10-gates.log`, `IMP-10-r2-gates.log` | `production errors: 0`; `test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `no new reciprocal folder pair` |
| IMP-11 | Lead Radar `e395d8e` with its published dependencies (frontend SDK 0.5.0), same journey script, `--mode=no-microphone` | `9ccae8f4fb` | as IMP-09 | An installed app built before this change, on this AutoByteus | AC-011 | Pass | `IMP-11-published-sdk.log`, `IMP-11-published-sdk-no-microphone.png` | `no microphone, the chat sends as before {"status":200}` |
| IMP-12 | The notice in Chinese, `--mode=zh` | `9ccae8f4fb` | as IMP-09 | Notice strings and layout | AC-007 | Pass | `IMP-12-notice-zh-CN.log`, `IMP-12-notice-zh-CN.png` | `麦克风正在使用：Lead Radar 取消` |
| IMP-13 | The three sample applications' tests; `test:engine-config` of the devkit (both untouched by this change) | `b1a620598d` | clean environment | Sample apps on the changed SDK; devkit | AC-014 | Fail (devkit: one stale test, FU-006; one test failed once and passed alone) | `IMP-13-samples-and-devkit.log` | samples `1`, `3`, `27 passed`; devkit `# pass 31`, `# fail 2`; rerun `# pass 5`; samples rerun at `583e0a3717` inside IMP-01: `1`, `3`, `27 passed` |

While writing the SDK and host code, several rules were also reverted one at a time to see their tests fail; those runs have no evidence files.

Rerun plan after IR-002 (`583e0a3717`, seven files: contracts source, README and test; the two SDK senders; one web spec; one web doc):

- Rerun: IMP-01 (with the sample apps of IMP-13), IMP-02 (the changed spec only), IMP-03 (architecture folder only), IMP-05, IMP-06, IMP-07 and IMP-08; licensing, artifact hygiene, test catalog and `git diff --check` of IMP-10, all passing.
- Stand: IMP-00 (baseline). IMP-04 and the typechecks and module-cycle check of IMP-10 (one added export, one removed assertion, no new import edge; the changed packages and the mobile bundle were built again above). IMP-09: the only change to what it runs is where one expression lives, and the same sender ran in a real browser (IMP-05) and from packed packages (IMP-01). IMP-11 uses the published SDK, not this one. IMP-12 (notice unchanged). The devkit `test:engine-config` part of IMP-13.

Rerun plan after the merge (run once). Merge `0f4ddbb108` (delivery's, of `origin/personal` `6303ae9239`); validated before: `92ba06702d`; merge base `e19bc82c07`. Delivery's groups and results are in `release-deployment-report.md`:

1. Cheap whole-tree gates: Pass on `0f4ddbb108` (delivery). Stand.
2. Files changed on both sides: `MSP-848-1`, `MSP-781-1` to `781-8`, `MSP-789-1`, `789-2` and the case-ID spec Pass (delivery), stand. `MSP-39-1` Fail (delivery); rerun here after the fix at `ff7a9bb2e5`: Pass (row IMP-08).
3 and 4. `components/mobile/applications` specs: Pass (delivery). Stand.
5. No environment change came in.

- Base merged this round: `No` by this role; delivery merged `6303ae9239` as `0f4ddbb108` before it.
- Not run, and why (left to API/E2E, gated, needs a live system):
  - a real phone, the packaged desktop app and a real transcription (need hardware or an installed Voice Input runtime);
  - desktop packaging (`prepare-server`, electron-builder) and the Android, iOS and server Docker builds: no dependency, build configuration or native source changed;
  - `npm publish --dry-run`: no publication is authorized;
  - no live provider test: nothing here calls a provider.

## Frontend Rendered-Result Check (When Applicable)

- IR-002 changes nothing rendered; the results below are from IR-001.
- Affected surfaces / journeys: the shared chat's composer (button, status row, box), AutoByteus's microphone notice on a wide window, in Full screen and in the phone bar, per-conversation drafts.
- Approved UI/UX, interaction, requirement, or design references: `requirements-doc.md`, UI, Interaction, And Experience Requirements; `design-spec.md`.
- Existing design system, shared components, and adjacent product surfaces reviewed: AutoByteus's message box microphone (`VoiceInputButton.vue`), the SDK chat panel's own styles, the Full screen Esc note, the phone's application bar.
- Testing guideline or development / preview instructions and rendered surface used: the browser probes (Nuxt dev server with a built node) and the production phone bundle, as `TESTING.md` describes; screenshots were looked at.
- States, layouts, viewports, and interactions inspected: rest, starting, recording, transcribing (with the slow hint), words added, denied, Voice Input off; 1440×900 docked panel, a 390 px narrow window, Full screen in browser and desktop-shell stand-in, phone 390 and 360 px; keyboard use of the microphone and Cancel; names and status roles.
- Visual or interaction issues found and corrected: the slow hint was squeezed into a side column, then overflowed by 16 px; it now stands on its own line inside the panel. On the phone the notice had too little room; the back label is now hidden and its padding reduced while the notice shows. I had let the notice wrap on narrow windows and put it back to one line, as the requirement says the name is cut.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-05, IMP-08, IMP-09, IMP-11, IMP-12. In a Chinese AutoByteus the notice is Chinese and the chat panel's status words stay English (design deviation 2). Not rendered: the starting spinner as a still image, the chat's dark or custom `--agent-chat-*` themes, a real phone's safe areas, the packaged desktop window.

## Downstream Coverage Hints / Suggested Scenarios

- Real transcription: install Voice Input on an isolated node and give Chrome a spoken file (`--use-file-for-fake-audio-capture`), or use a real microphone.
- Real phone (Android and iOS app): first microphone permission, the notice in the bar, an incoming call while recording, the connection sheet opened with Check while recording (it is not on REQ-008's list, so recording goes on).
- Packaged desktop: the user-activation rule and the `file:` host origin (the SDK posts with `*` there and believes a `null` origin).
- Window changes node while dictating (REQ-008): covered by the composable spec and the store's own rule, not by a browser case.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick and executable validation, including the items above and the sign-off of AC-001 to AC-014. The checks here are implementation checks only.
