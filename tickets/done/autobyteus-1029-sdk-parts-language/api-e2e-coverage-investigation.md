# API/E2E coverage investigation — autobyteus-1029

## Independent Group Pick (before opening the implementation plan)

TESTING.md → TEST-CATALOG.md on dc354605db vs f348a5a549: app-sdks (frontend component, startup, errors and published API), app-pages (actual chat and viewer and Settings), phone (same in /mobile), build-release (package verify), others (every ticket). Cross-feature rule 3: look for old model fields, defaults, English text and imports; not a change to what a run reports, engine startup or shared harness. Screen transport, host localization and runtime are consumers/fixtures, not changes to computers, web-shell or app-runtime.

Both picks include those five. Add implementation-only app-runtime: unchanged engine but integration tests use the changed client. Union of six via pnpm --silent test-catalog:files; all other groups unaffected for the individual reasons in IR-001 Test Impact Plan (no host translation, native, storage, server, auth, provider or shell changes). No shared test infrastructure changes intended.

## Investigation meta, basis and scenarios

2026-12-29, API-REV-001, Medium / High, reviewed route. Read requirements-doc, design-spec, investigation-notes, handoff, solution-revision-record SR-002, both reviews and histories ARCH-REV-002 and CRR-001, implementation-handoff and revision IR-001, follow-ups. No supplement. AR-001–003 resolved, no source findings. DS-001 startup → source beside client → per-part words. DS-002 redraw on notification or setTexts; no lost work, no reload. No switch during startup (rejected). No translation of supplied names/reasons, FU-001 or application content. No traditional Chinese; English default for unsupported tags.

## Boundary classification and durable inventory

|UC / REQ / AC|status, surface, current proof|validity and gap|
|---|---|---|
|001 / 001,002,006 / 001,009|New, SDK DOM, model, errors. agent-chat-language, -voice, -controller, application-agent-conversations, application-connections, fake DOM: refusal facts, messages vs SDK-owned errors, names/titles, phone sizes, picker, 24-hour reset|Still Valid with IR rewrites; needs real layout and controls. Keep English voice/phone coverage.|
|002 / 001–002 / 002|New, viewer renderer, accessible names. host-computer-viewer, computer-screen-session and CV-01–16 real browser keyboard, ends and socket modes|Still Valid; needs Chinese all states.|
|003,007 / 001–002 / 003,008|New, startup lifecycle and standalone. application-startup, application-language, shown-language: failures before/after provider, browser and tag matrix|Still Valid; host sender must reach mounted part.|
|004 / 003 / 004–005|New, browser, phone and web-equivalent desktop; Settings → kept frame, real layout; simulated history/voice and RFB server acceptable, not simulated screen|NL-03/10, message-box and viewer probes Need Update; no full journey in SDK tests.|
|005,006 / 004–005,007 / 006–007,011|New public API; type tests, controller and panel callbacks/partial updates, docs|Still Valid; add viewer override and disposal with browser.|
|008 / 001 / 010|Passing through. English wording, SDK transport and packaging|Still Valid; run existing message box/viewer and selected app-runtime WS/mount tests, fresh jobs.|

Searched gated and ungated tests for removed labels/presenters, model, mounts, startup, English literals and transport. No stale tests to remove. app-runtime application-agent-communication-ws, application-backend-mount-route-transport and custom-websocket exercise client paths. Other similarly named imports/fixtures, sample business flows, full voice extension/old release, apps list/links, unrelated engine, phone, package or CI suites Out Of Scope: do not exercise changed logic beyond these; no removed public member, no contract, credential, service, worker, persisted data, migration, compatibility path, shell or backend changes. See implementation inventory for detailed unchanged names.

## Project execution discovery and fixture plan

- TESTING.md (only applicable file; unchanged vs 6f53ebd4ee), TEST-CATALOG.md, AGENTS.md root, autobyteus-web and autobyteus-server-ts; README.md packaged Electron, web and server README, package.json scripts in root/web/server/SDK and server vitest config. Normal frozen tooling, no .env or provider secrets. User's founder-rule-machine-load.md: log uptime, serialized heavy commands, capped workers and single probe, no pauses.
- .github/workflows/release-application-sdk.yml and release-desktop.yml (unchanged); frontend SDK source triggers both fresh proofs. Scratch homes, separate clean clones, frozen install only, SDK local registry, four package tests and packed consumers then npm dry runs; ARM64 unsigned build and terminal checks. RELEASE.md SDK Dry run: branch verify is delivery's pre-merge gate after Secret Gate, not a local push. Hosted runners, signing, publish not tested here.
- Browser probes under autobyteus-web/tests/e2e/app-pages, phone/mobile-shell-probe.mjs, fixtures/probe-node-access.mjs and helpers/bilingual-application-page.mjs: scratch homes, ephemeral loopback ports, fixture AGY, probe-owned backend and Nuxt or static mobile build, fresh Chromium, issued access only; page and screen ready at rendered controls/canvas. Invented data only. Close via harness finally. For full journey isolated-app start --from-worktree on fresh Mac build, readiness from control endpoint, LOCAL_PATH installed fixture, Settings in packaged renderer; stop owned ID only. No user desktop/data. No live gate: no inference or real mic needed.

## Planned Cases
|ID|UC / AC|Reality|Surface|Kind|Steps|Why|
|---|---|---|---|---|---|---|
|API-01|001–008 / 001–011|No user sequence|SDK and static|Reused|IMP-build, types (server), clean, sdk, locale, guards, imports, cycles, docs, preview|Diff after 360194bc33 only tests/docs/test script; last fixture edits rerun; inspect evidence. Not a real screen or Settings.|
|API-02|008 / 010|No user sequence|Repo|Existing Test|integration prepare, scripts, core, web, server, harnesses and native video helper in others; selected app-runtime transports; gates|Always + changed clients|
|API-03|008 / 010|No user sequence|SDK|Existing Test|clean verify job|Fresh install and distribution|
|API-04|008 / 010|No user sequence|Desktop|Existing Test|fresh ARM64 job|Packaging|
|API-05|001,004,008 / 001,004,010|Passed|Chromium|Durable|application-chat-message-box-probe existing + picker, voice|layout and continuity|
|API-06|002,004,005,008 / 002,005,006,010|Passed|WebSocket|Durable|application-computer-viewer-probe existing + Chinese, override and switches|real RFB identity|
|API-07|001,004,006 / 001,004,007|Passed|node|Durable|application-name-language-probe NL-03/10|Settings reflow, step callback|
|API-08|001,008 / 001,010|Passed|phone|Durable|mobile-applications-1001-cases MSP-1029-1, 1003-1; 39-1|paired Chinese and English|
|API-09|001,004,006 / 001,004,007|Passed|desktop|Temporary Probe|repeat reading journey on isolated ARM64 package|shipping context check; permanent behavior covered by API-07|
|API-10|008 / 010|No user sequence|release|Existing Test|hosted verify, signing, other OS|runner gates, not local|

### Reality checks
|ID|Sequence|Who and why|Coincidences|Holds/scripts vs life|Decision|
|---|---|---|---|---|---|
|05|switch with a model choice pending, separately during recording|a reader choosing recovery wants labels in their language; a speaker switches before finishing (explicit AC-004)|0|stock failed turn; scripted mic stays recording until stopped like a live dictation, no deadline|Passed|
|06|open, take control, switch language and type; separately reconnect/end and override|viewer user changes labels to understand commands, reads interruption in chosen language; app can have a separate preference|0; one network loss for end|RFB server defers initial picture until connecting appears like slow connection; node close codes; stable control not a race|Passed|
|07,09|open steps, draft, scan history, switch Settings and return|author consults prior notes while drafting and wants translated controls, compares both languages after seeing each result|0|fixture completed history with detailed step label, persistent like saved history; no timed events|Passed|
|08|pair, open translated app and chat|phone reader uses Chinese shell despite English device; checks earlier conversation|0|normal pairing and stable history, no timing dependency|Passed|

## Durable changes and decision

Add cases in the three named existing probes, shared bilingual page and phone module (paths above); no removals or new feature. Proceed. No ambiguity or reroute now. Group evaluation after runs.

### Fixture correction during API-09
The first reading guard stopped before Settings: unlike Chrome 159, packaged Electron 148 fitted the English sensor label in one line. This proves no product failure; a two-line precondition is needed to exercise reflow. Lengthen that application-provided detail, keep all assertions, repeat API-09 and redo affected API-07/08 journeys. API-08 never expands steps and English MSP-39 uses a different fixture. Same actors, holds and reality checks.
Second guard and screenshot corrected the explanation: at 1200px app width less 323px sidebar the 877px page gets the wide sheet (below 900px breakpoint), not a 400px docked panel. Use a detailed irrigation report step long enough for either, retaining the line guard. On phone capture before keyboard focus too, to see the Chinese placeholder.

|ID|UC / AC|Reality|Surface|Kind|Steps|Why|
|---|---|---|---|---|---|---|
|API-11|004 / 004|No user sequence|Chrome native scroll|Temporary Probe|assign exact API-07 target offsets into a fresh matching scroll container|Rule 9: measure quantization separate from product before judging second leg. Not a product regression suite.|

API-07 baseline fix (Rule 9). The expanded label gave a four-line English step, one Chinese. At 1x, each required scroll correction now falls on exactly half a CSS pixel. API-11 reproduced 477.5→478 and 703.5→704 without product code. The assertion on the second switch compared to two switches ago: two nearest-possible scroll positions accumulated one pixel. AC-004 is per switch. Check the same entry and full conversation, tighten to at most half a CSS pixel per switch and require substantial reflow in both directions. No relaxation on identity or wrapping. Rerun 07 and 09 with this helper.

### Group evaluation
After exercising the suites, reviewed pnpm --silent test-catalog:files app-sdks app-pages phone and changed tests vs f348a5a549. All still one catalog feature.

|Group|Files now|Why|Comparison / action|
|---|---:|---|---|
|app-sdks|50|Published application SDK author contract. Language selectors, presentation state and declaration tests run from the package alongside clients and packed examples.|Agree IR 48→50. No move.|
|app-pages|88|SDK parts inside a page: browser layout, control and host behavior beside voice and full mode. The server speaking RFB is not an engine test.|IR planned these gaps. Existing probes updated; reusable Garden fixture support has no separate runner.|
|phone|113|Production phone shell routes and pairing, including embedding the application; module extends the same opening path under MSP-1029-1.|IR kept existing phone assertions. Added a paired proof per TESTING.md. No move.|

No new feature category, removed or moved files, catalog mismatch or open ambiguity. Implementation groups not modified by API/E2E still evaluated above. All updated paths listed in execution report.
