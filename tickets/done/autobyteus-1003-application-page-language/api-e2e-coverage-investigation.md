# API/E2E Coverage Investigation

## Independent Group Pick

Before the Test Impact Plan, from SR-001 and TEST-CATALOG.md:

|Group|Reason|Cross-cutting|
|---|---|---|
|app-pages|Host, kept page and name|postMessage order/count assertions (#3)|
|app-sdks|Event, startup, context, examples|strict shape and provider doubles (#3)|
|web-shell|resolved locale and Settings path|—|
|phone|paired shell entry|—|
|build-release|SDK verify and packed artifacts|—|
|others|repository-wide checks|always|

No new server input, startup order on the server, GraphQL, runtime, storage or global fixture change.

Union: both picks above, plus settings (implementation only: LanguageSettingsManager lives there, not web-shell; retain IMP-05). No other differences. Use the full 59-file others group including the native-video-node helper's readiness, not unrelated native clients.

## Investigation Meta / Current Requirement And Design Basis

Round 1, initial CRR-001 Pass at f95e8ea288. No prior result or delivery entry. Current ticket files: requirements-doc.md Approved SR-001, investigation-notes.md, solution-revision-record.md, design-spec.md Ready; design-review-report.md / architecture-review-revision-record.md ARCH-REV-001 Pass; implementation-handoff.md / implementation-revision-record.md IR-001; code-review-report.md / code-review-revision-record.md. See also handoff.md, follow-ups.md, probes/ and evidence/ (prototype only until IMP checks). API-REV-001 in api-e2e-revision-record.md. See below for SR-002 through SR-005.
Validate DS-001 page launch and DS-002 Settings through the reviewed v4 event, not an extra bootstrap field (rejected by published pages). No app translations, backend delivery, SDK control translation (FU-001) or release. No migration or legacy route.

## Supported Scenarios And Real Usage / Changed Behavior Summary

|UC|Status|Basis and proof needed|
|---|---|---|
|001|New|REQ-001,003 first application screen before any wrong text on computer and paired phone, also English|
|002|New|REQ-002 kept page receives each switch while hidden, no new requests, no draft loss; host gates early switch|
|003|New|REQ-001–003,006 read, subscribe, stop, dispose, reject other sources; documented API|
|004|New|REQ-004 browser tag at startup standalone or if not told|
|005|Passing through|REQ-005 published 0.9.1 page remains usable after switching|
|006|Passing through|REQ-005 manifest name despite translated shell|

No missing or additional use cases. Exclude per-app preference and browser-language mutation mid-session per requirements.

## Changed Surface And Boundary Classification

|Surface|Affected|Existing evidence → remaining risk and mode|
|---|---|---|
|API/browser transport|Yes|Contract roundtrips and iframe double → real post order and launch identity on installed pages|
|Frontend state, desktop renderer and phone|Yes|Host tests → keep alive through Settings on web, production /mobile and isolated Electron|
|SDK startup and teardown|Yes|Source and coordinator tests → real browser navigator, package build and prior consumer|
|Backend, authentication, process, Electron main, storage, workers, external providers|No|No changed code; use real node and pairing as context. Not Affected per design and IR-001, no data change.|

## Project Execution Discovery / Desktop Application Validation Plan / Live Environment And Fixture Plan

Root /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1003-application-page-language, Node 22 macOS arm64, Vue/Nuxt, TS server and Electron. Only applicable guideline TESTING.md. No provider secrets needed. No conflict. git diff --name-only 4e280e8809...HEAD: autobyteus-application-{sdk-contracts,frontend-sdk}/ src, tests and frontend package.json trigger SDK and desktop fresh proof. No container, mobile native, signing or workflow changes.

|Paths|Authority, setup, readiness and cleanup|
|---|---|
|AGENTS.md, autobyteus-{web,server-ts}/AGENTS.md and README.md, TEST-CATALOG.md, package.json scripts and Vitest configs|Colocated cases; pnpm 10.28.2; server test:integration:prepare builds node and SDKs first, web --run --maxWorkers=2. One heavy run at once, check load.|
|.github/workflows/release-{application-sdk,desktop}.yml, RELEASE.md Secret Gate and Application SDK packages|Separate fresh no-local clones, frozen install and job order, local unsigned Mac and npm dry runs only; branch verify subject to integration access. Delete clones.|
|autobyteus-web/tests/e2e/{app-pages/application-name-language-probe,phone/mobile-shell-probe,fixtures/probe-node-access}.mjs|env -i temporary HOME, PATH, TMPDIR, browser cache or executable. Built app.js, owned ports and owners; Nuxt dev warmup and production build:mobile-web. Configuration fixture, scripted AGY only; install through node, pair through Phone Access. Assert frame DOM, request counts, screenshots, result and cleanup.|
|README.md Packaged Electron, docs/isolated-app-instances.md|From fresh desktop checkout isolated-app start --from-worktree, readiness and CDP before opening app, use own embedded node and disposable data, never installed AutoByteus. Import invented app by path; stop by ID, list, remove own scratch. No credential recorded.|

## Existing Durable Coverage Inventory

Searched test/spec, tests including gated and test-support for ApplicationIframeHost, ApplicationIframeEnvelope, APPLICATION_IFRAME_, autobyteus.application.host/ui, startup providers, onBootstrapped, startApplication and context/window. No removed public names. Compared pnpm test-catalog:files app-pages app-sdks phone settings web-shell build-release others.

|Tests|Decision and why|
|---|---|
|application-iframe-contract, application-language, application-startup and type tests, links, voice and viewer|Still Valid: strict event shape, arbitrary tags, disposal, provider doubles updated, other makers unchanged. IMP-03,04,11.|
|ApplicationIframeHost, Surface, KeptPage, applicationAssetUrl, shown names, MobileApplicationHost, LanguageSettingsManager, gate/runtime|Still Valid IMP-05: AR-001 ordered posts, failure on bootstrap itself, same URL and trigger.|
|application-name-language-probe NL-10/03|Needs Update: keeps manifest and request control but lacks page texts|
|mobile-applications-1001|Still Valid for name; add distinct page case.|
|Full-mode, links, isolation, dictation, phone 39/72/98/781, earlier starter and diagnostics|Still Valid; consume other fields/events, no obsolete post count. Not separate changed paths; SDK suite and real page journeys cover shared code.|
|others, build-release|Still Valid: repository readers, packed SDK and workflow checks.|
|Other groups|Out Of Scope: no app listing, configuration, backend, native, CLI, node, run, persistence, provider, agent or other feature change.|

## Planned Cases

|ID|UC/AC|Reality check|Boundary|Kind|Steps|Why|
|---|---|---|---|---|---|---|
|R1|catalog|No user sequence|repository|Reused|IMP-01|No exercised product or test changes|
|R2|quality|No user sequence|repository|Reused|IMP-02|No exercised product or test changes|
|R3|contract AC-001,005–007|No user sequence|repository|Reused|IMP-03|No exercised product or test changes|
|R4|startup AC-001,002,004,006|No user sequence|repository|Reused|IMP-04|No exercised product or test changes|
|R5|host AC-001–003,005,007|No user sequence|repository|Reused|IMP-05|No exercised product or test changes|
|R6|guards|No user sequence|repository|Reused|IMP-06|No exercised product or test changes|
|R7|architecture|No user sequence|repository|Reused|IMP-07|No exercised product or test changes|
|R8|preview AC-001,002,005|No user sequence|repository|Reused|IMP-08|No exercised product or test changes|
|R9|web types|No user sequence|repository|Reused|IMP-09|No exercised product or test changes|
|R10|guide AC-008|No user sequence|repository|Reused|IMP-10|No exercised product or test changes|
|R11|wire AC-005,007|No user sequence|repository|Reused|IMP-11|No exercised product or test changes|
|R12|tracked dist|No user sequence|repository|Reused|IMP-12|No exercised product or test changes|
|R13|module cycles|No user sequence|repository|Reused|IMP-13|No exercised product or test changes|
|R14|server types|No user sequence|repository|Reused|IMP-14|No exercised product or test changes|
|API-01|all|No user sequence|branch verify|Existing Test|connection check, secret gate before any push, SDK verify job only|CI parity|
|API-02|all|No user sequence|catalog/others|Existing Test|cheap gates, cycles, scripts, core, web, server preparation and remaining others, both harnesses|always run; exclude 4 IMP-07 files|
|API-03|001–006|No user sequence|SDK fresh|Existing Test|workflow verify steps including packed and npm dry runs|external install|
|API-04|001,002,005|No user sequence|desktop fresh|Existing Test|Mac ARM64 local build and Prisma and terminal steps|clean build and product artifact|
|API-05|003|No user sequence|phone build and others helper|Existing Test|build:mobile-web then native-video-node ready and stop|production and always-run|
|API-06|UC-004 AC-004|UC-004, as written|standalone|Temporary Probe|P4/P5 with final SDK, zh-CN|fixture endpoint browser complement to durable SDK tests|
|API-07|UC-001–003,006 AC-001,002,007|Passed|built node|Durable|extend NL-10 and NL-03; run existing name probe|first render and real Settings|
|API-08|UC-001 AC-003|UC-001, as written|paired phone|Durable|MSP-1003-1; adjacent MSP-1001-1 if shared|phone production path|
|API-09|UC-001,002,005,006 AC-001,002,005,007|Passed|isolated desktop|Temporary Probe|installed current and published SDK pages and Settings|pinned external package and desktop instrumentation not a standing dependency|
|API-10|UC-001 AC-003|No user sequence|phone guard|Existing Test|mobile-shell-case-ids.spec.ts|New case ID after 249764f159|

Test progress log: Yes.

### Reality Checks

|ID|Sequence|Who and why|Coincidences|Holds or timing|Result|
|---|---|---|---|---|---|
|API-07|Open in Chinese, read name and heading; separately open in English, type and try Chinese and back|Bilingual user checks labels then returns to preferred setting (AC-002)|0|No delays, wait for visible change each step; other NL tests unchanged|Passed|
|API-09|Open in Chinese with existing earlier page or current one; type, change Settings, return|User trying another language while keeping work, AC-005 and AC-002|0|Normal load, no held events or transport changes|Passed|

## Durable Coverage To Add / Update / Remove

API-07 update autobyteus-web/tests/e2e/app-pages/application-name-language-probe.mjs; API-08 add MSP-1003-1 through phone/mobile-shell-probe.mjs. Use shared invented bilingual fixture for these two only. No removals. Do not retain earlier SDK code for testing.

## Not Tested / Infeasible / Deferred

Other systems, signing, publishing, provenance: runner or release only. No user-only criterion. Branch CI requires the agent integration. No release.

## Ambiguities Or Reroute Triggers / Investigation Decision

None. Proceed, durable changes yes, no reroute before validation.

SR-002 DEC-006: delivery obtains passing GitHub verify before merge. API-01 CI not tested here; no acceptance criterion waived. API-08 uses phone/mobile-applications-1001-cases.mjs beside the existing setup and adds a case line to the main phone probe; both clients bundle helpers/bilingual-application-page.mjs (only these tests import it).
SR-003 DEC-007: hold lifted; no source changes. AC-008 application-ownership sentence assigned to delivery, not counted as present.
SR-004 DEC-008: rationale confirmed (same message for startup and switches); no requirements or code change. Desktop validation uses two isolated instances of the one unsigned fresh build, one application per instance. AC-002 round trip on the installed page via NL-03; additional desktop check of Chinese → English on each.

## Desktop and browser setup detail

API-04 takes a second --no-local clone of the exact committed tree from the fresh SDK clone, not a filesystem copy. SDK dist, node_modules and generated client are untracked; no developer steps before desktop install. API-09 follows application-links-desktop-probe.mjs for the configuration package and puts the scripted AGY executable first in a private PATH to satisfy Enter without a real login. CDP attaches only to the returned control endpoint, embedded node requests in that window. API-06 narrows the supplied fixture to P4/P5 (await DOM rather than sleep); P1 is a rejected design, P2/P3 already checked in IMP-08.
After API-02 and API-03, load still high after clone, so API-06 is the narrowest remaining check (SDK-only, two browser documents on a loopback fixture, no real stack). No additional code under test.

### Group Evaluation inputs

Full test-catalog:files lists reviewed at f95e8ea288; script/build and other global checks separate. After 249764f159 the counts are unchanged (probe helper is not a new suite). R1 and API-02 cover placement. Final judgments below.

## Machine availability
API-04 began with installation and reached the packaging prerequisite. API-04-load.txt: after completing the narrow checks, heavy runs still exceeded the start limit on this host. Do not start the desktop bundle, production phone build, full-stack probes or helper server above the guideline. Evidence request sent; no acceptance waiver assumed.
SR-005 DEC-009 supersedes the preflight constraint now only heavy tests remain: per standing user instruction run on this Mac, serial and bounded, record uptime. No waived proof.

## Group Evaluation

|Group|Files checked and use|Independent judgment|Compared with implementation|
|---|---|---|---|
|app-sdks|48. Contracts, startup/services and type tests through package gates plus samples and author tooling in group.|Still one feature: SDK authoring contract and consumers. Browser listener is part of startup, not its own translation system.|Agree; no move.|
|app-pages|88. Surface and kept-page tests plus desktop application probes, server-facing page actions and links.|Still one feature: presenting and operating the application page. The new checks use the same installed-page lifecycle as the name checks.|Agree; no move.|
|phone|113. Mobile components, session, navigation and case modules exercised via mobile-shell-probe and ID spec.|Still one feature: paired mobile client; not desktop-equivalent checks that could move out of the phone shell. The new case establishes locale across pairing and the mobile application entry.|New test in API stage, absent from IR evaluation; current group fits.|

The helper is not a standalone suite: only NL and MSP bundle it. No affected shared infrastructure for other probes. No reorganization or invalid/stale test remaining.
