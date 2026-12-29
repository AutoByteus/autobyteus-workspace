# API/E2E execution coverage report — autobyteus-1029
## Round and routing classification
API-REV-001, CRR-001 Pass on IR-001, SR-002 ARCH-REV-002. Medium / High; independent review.

## Tested builds and environments
M: ticket root on macOS 26.7.5 arm64, Node 22.23.1 pnpm 10.28.2, reviewed dc354605db, source 360194bc33. Commands relative to root; D private scratch, logs/excerpts under evidence/. Test builds identified in headers.

## Cases
|ID|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–008 / 001–011|SDK, guards, guide|IR-001 Checks Run exact commands as logged, compared git diff 360194bc33 and d7942f15f9 to HEAD|M|Pass|IMP-{setup,types,clean,sdk,locale,guards,docs,imports,cycles,preview}.txt, IMP-preview-*.png|145 pass, 51 pass, 712 and 84 baseline, 0 cycles, own setting, pinned end|Reused after fixture rerun. IMP-web worktree abort 1018 superseded by IMP-clean; not counting initial bad fixtures.|
|API-02|008 / 010|Others + transport|pnpm commands, paths and flags in API-02-repo.txt; server integration prepare, mobile build and native helper smoke|M isolated|Pass|API-02-repo.txt|116 node, 4 core, 18 web, 5 transport, 186 server, native 2, order, helper exit 0; catalog, licensing, hygiene, cycles|Web interrupted by app update; rerun complete. No inference or playback claimed.|
|API-03|008 / 010|SDK fresh|Exact .github/workflows/release-application-sdk.yml verify local steps in evidence|M new SDK clone|Pass|API-03-sdk.txt|Both npm registry suites OK, 145, verify-packed and 4 dry runs|Shallow clone: no tag/minimum-version release claim.|
|API-04|008 / 010|Desktop fresh|release-desktop.yml Mac build + checks as in evidence|M new desktop clone|Pass|API-04-mac.txt|Prisma checks, DMG and zip, ok: node-pty spawn probe|Unsigned build only|
|API-10|008 / 010|Hosted verify / release|RELEASE.md SDK Dry run|M|Not Tested|API-10-scope.txt|push the ticket branch; signing, provenance, publish, other OS require runner or tag|Delivery: after Secret Gate, push only branch; verify on final commit must pass before merge, capture run ID and SHA. No tag or release.|

### Repository confidence gate (before product journeys)
Mean 71.4% (50, 75, 50, 90, 85, 75, 75). The following are scores for the evidence available now, not predictions.

|Category|Repository %|Basis and remaining gap; action|
|---|---:|---|
|Requirements|50|01 and 03 directly prove SDK behavior and guide, not 004 or 005 in product; run 05–09.|
|Changed boundary|75|Real SDK and clients, simulated language source and preview; run Settings and protocol viewer.|
|Integration realism|50|02 exercises transport separately, live viewer socket during switch missing; run 06 and 07.|
|Environment|90|Fresh builds 03/04, no installed page in product yet; run 07–09.|
|Failure/lifecycle|85|SDK refusals, voice, startup and listener tests plus simulated disconnects; prove real screen end, disposal and recovery.|
|User surface|75|Preview 320+desktop but no real navigation or mobile build interaction.|
|Durable coverage|75|Existing SDK tests strong; new cross-component checks not run yet.|

**Broader validation Required**: direct settings/hidden layout, phone build, picker/voice, RFB mode continuity and Electron round trip cannot be inferred. No shell change, but full journey on the isolated worktree build per TESTING.md. API-10 is a separate delivery gate.

### Broader environments
B = M, clean environment, fresh Chrome (version per evidence), SDK source in 05–06, compiled dist in 07–09. Browser-only 05–06 at 320 and 1280, simulated voice/choices, noVNC to loopback RFB server. 07 uses built node, dev Nuxt, owner window 1440×900, US English browser. 08 real phone pairing against new node serving production /mobile, Chrome mobile emulation 390×844, US English and zh-CN preference, scripted native voice. 09 isolated Electron from 04 with its own node. Scripted AGY for readiness; invented Garden Planner installed with its served assets. Only history answer scripted in its chat (completed turn; no inference), no mocked language transport in 07–09. All ports ephemeral. Exact commands in evidence, PATH uses local pnpm 10.28.2, OpenSSL 3 for browser probes; scratch HOME, USER, LOGNAME, TMPDIR, LANG=en_US.UTF-8, browser cache, nice 19, Go/Rayon workers 2, pnpm workspace/child concurrency 1, no real access keys.

|ID|UC / AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-05|001,004,008 / 001,004,010|Chromium|pnpm -C autobyteus-web test:e2e:application-chat-message-box|B|Pass|API-05-browser.txt, API-05-picker-320-*.png|101 cases, On → 开 → On, overflow [], matching recording IDs|Screens inspected: no clipped controls, same draft. Voice service scripted.|
|API-06|002,004,005,008 / 002,005,006,010|Chromium RFB|pnpm -C autobyteus-web test:e2e:application-computer-viewer|B|Pass|API-06-browser.txt, API-06-CV-17-320-*.png|19 cases; CV-08 four ends, CV-17 ab, unchanged 2/2 stream counts, same socket asserted, CV-18 only own listener; disposal checks|Real WebSocket and noVNC, fixture computer and language source.|
|API-07|001,004,006 / 001,004,007|Built node|pnpm -C autobyteus-web test:e2e:application-name-language (full), NL-03/10|B|Pass|API-07-browser.txt, API-07-NL-03-entered-*.png|Sensor 8 offset vs line counts; sameLoad, requests before/after, errors and cleanup|Only history served by test; public language from host|
|API-08|001,008 / 001,010|Phone production|pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1029-1,MSP-1003-1,MSP-39-1|B|Pass|API-08-browser.txt, API-08-MSP-1029-1.png|3 pass, en-US vs zh-CN, placeholder and panel; unknownBrowserErrors 0|Real pairing; emulated viewport and native audio.|
|API-09|001,004,006 / 001,004,007|Electron 42|Isolated bash $D/run-desktop $D survey (driver in evidence)|04 build + 3c2a616611 fixture|Pass|API-09-desktop.txt, API-09-{first,after}.png|Sensor 8: -6 to -6.25px, same load, 0 browser errors, dataRootRemoved, ports released|Two preconditions caught insufficient wrap before switch; see investigation. Final wide sheet 877px.|
|API-11|004 / 004|Scroll measurement|node $D/round.cjs "$CH" as recorded|B|Pass|API-11-round.txt|477.5→478 and 703.5→704, offsets -6.75 and -7.25|Reproduces both offsets without SDK. Compare each switch to previous reading.|
|API-07|001,004,006 / 001,004,007|Built node|Same, garden3 (full)|B|Pass|API-07-browser.txt third run; API-07-NL-03-entered-*.png|Reading vs reflow, stable draft, counters, all 15|Final fixture repeat; after API-11 measured rounding; final screenshots on baseline fix.|
|API-08|001 / 001|Phone production|Same, phone2 --cases=MSP-1029-1,MSP-1003-1|B|Pass|API-08-browser.txt second run, API-08-placeholder.png|Paired in Chinese despite English browser, 0 unknown errors|Final fixture repeat; MSP-39 uses different fixture, result stands.|
|API-02|008 / 010|Repo|Repeat catalog, licensing, artifact hygiene and ticket cycles|M|Pass|API-02-repo.txt final section|3782 tests; 0 new pairs vs base f348a5a549, target origin/personal d6fa808bec|Only fixture and test changes after first gate run; no source or typecheck change.|
|API-09|001,004,006 / 001,004,007|Electron 42|Same driver, final|04 build + 5356e222f5 fixture|Pass|API-09-desktop.txt last run; API-09-{first,after}.png|Drift 0.25px, retained reader, 0 browser errors, ports released|Final fixture repeat with stricter bound. Screenshots final attempt.|

## Acceptance-Criteria Proof
All treated as critical. API IDs and evidence paths in Cases; no user-only checks or accepted unverified risk.

|AC|Cases|Result and observation|
|---|---|---|
|001|01,03,05,07,08|Proven. IMP-sdk 22–39 scan Chinese text and accessible names incl. turn outcomes, queued/stopped/work, sdk failures vs supplied reasons; 51 voice phases. Paired en-US phone has 给智能体发消息 and 与 Fern 对话. 320px picker and buttons fit (both screenshots, no overflow).|
|002|06|Proven. CV-17 Chinese connecting, named controls, Maximize, Restore incl. Esc tooltip, view and control; CV-08 removal, full, gone and failed with retry policy. Same bar fits at 320.|
|003|01,03|Proven. IMP-sdk 99–100: browser before provider, Chinese after handoff through startup failure, standalone success. IMP-preview-failure320.png supports layout.|
|004|05,07,09|Proven. NL-03 compares all 32 answers, first visible Sensor 8, draft and load identity across Settings both ways. 09 repeats in packaged app: step 2→1 lines, scroll 552→477.5 px, reader drift 0.25px, zero extra file requests. MB picker retained Thinking On / 开 and draft; single recording ID through change, stop and “Please water”.|
|005|06|Proven. CV-17 at both widths: same still-open control socket object, stream count 2 before/after (view then control), typed ab, picture retained focus and maximized state. After close 1011, unable-to-show message changed. CV-08 all ends.|
|006|01,03,06|Proven. IMP-sdk 22 precedence and disposal. CV-18 subscription counts [0,1] host/app, host cannot change view, override changes it, zero after dispose. A constant source has no changes.|
|007|01,03,07,09|Proven. IMP-sdk and IMP-locale 20–21: partial change, reset, callbacks and kept state. Installed page also calls setTexts({}) on notification.|
|008|01,03|Proven. Standalone 85,100,144–145: browser source and tags including zh-CN, en-GB, fr, zh-TW. Traditional falls back to English.|
|009|01,03|Proven. 24 and 145: browser en-GB, Chinese 12月19日 and 16:26, English 19 Dec, 16:26.|
|010|01–09|Proven. SDK English controller (including Continue, switch and voice), actual client transports, existing MB and CV cases, MSP-39-1 English dictation, both fresh local workflows. API-10 still required before merge.|
|011|01|Proven. IMP-docs, docs/custom-application-development.md:925–977: ownership, startup, both options, setTexts, listener order, custom notes and supplied content.|

## Reading-position assertion and retest
The 2e7cb2be98 browser run passed with steps wrapping 2 lines to 1. Its label and a longer one at 5ceb688315 still fitted the Electron sheet in a single line, so the setup guard stopped API-09 twice *before* changing language. 3c2a616611 supplied report detail that wraps on both (no product changes). That worked in Electron and exposed an error in the browser **test** on the return to English: offsets -6.25, -6.75 and -7.25 px with Sensor 8 always first. API-07-browser.txt, middle run, records that failure. API-11 repeated the exact target positions in a plain Chrome scroller: .5 rounds up on each leg. No browser event was held. Checking cumulative drift against a one-switch threshold rejected the closest representable position. Baseline fix 5356e222f5 compares against the immediate prior reading, tightens the bound to 0.5 CSS px, keeps the full reply list and first-entry check, and requires over 40px reflow on each leg. The same setup, switches and widths remain. No timing workaround.

## Final validation confidence scorecard
Arithmetic mean 97.0% (679/7); lowest 95%. Broader validation Required, executed. Scores judge the SDK change, not the runner.

|Category|After repository|Final|Evidence, limits and possible improvement|
|---|---:|---:|---|
|Requirement proof|50|98|01,03,05–09,11: all 11 proven, direct rendered and state evidence. More combinations of language and error could increase confidence.|
|Boundary execution|75|99|Actual SDK at both entries, postMessage via built node, noVNC, packaged app. A real computer service could extend server-side coverage, not changed.|
|Integration realism|50|95|02,06–09: actual transports and clients; fixture computer and saved conversation. A running provider could supplement content realism.|
|Environment and identity|90|96|03–04,07–09: two new builds, owner and paired identity. Physical device and hosted Ubuntu job still distinct.|
|Failure, edge and lifecycle|85|97|01,05,06: end and retry, disposal, refusals, voice. Physical mic or network drop could exercise OS-specific errors.|
|User surface|75|96|05–09: actual full journey and stable reflow, checked narrow controls. More browser engines or hardware would broaden font evidence.|
|Durable coverage|75|98|SDK checks plus three probes and paired phone, reflow guards exclude false greens. Packaged repeat is temporary; assertion shared.|

## Durable coverage changed in the codebase
Under autobyteus-web/tests/e2e, test-only delta since dc354605db. No moves or removals.
- Updated app-pages/application-chat-message-box-probe.mjs (05), app-pages/application-computer-viewer-probe.mjs (06), app-pages/application-name-language-probe.mjs (07).
- Added helpers/garden-chat.mjs (07–09), updated helpers/bilingual-application-page.mjs (07–09) and phone/mobile-applications-1001-cases.mjs (08).
- 05–06 run on 2e7cb2be98 are unaffected by the later Garden fixture changes, as are 03/04. Final tests at 5356e222f5. No GraphQL or shared contract delta. Both typechecks and guards in 01; ticket cycle gate renewed in 02. Results after an incoming merge follow TESTING.md.

## Desktop, dependencies, continuity
The installed page and its lang source in 09 are real, as are the renderer, local node and Settings; no change to Electron itself. No stored-data change or migration. No compatibility wrapper. Only the server-provided sentence remains as supplied (FU-001), like names and replies. The browser locale is intended standalone behavior. No physical phone, live model, real microphone, external VM, publication, signing, notarization or other operating systems claimed. Evidence uses invented content and non-secret excerpts only. No private applications.

API-08 limitation: the paired Chrome screenshot shows a narrower iframe than the intended 390px viewport. The full placeholder and panel label are proved by attributes, not the image. See FU-002 (narrow page also visible on the earlier 1003 fixture). The 320px check is API-05/06 on actual 320px pages, not this emulation. The English “Applications” bar is host-owned (MobileApplicationHost.vue). Two known apps781 setup console 401s in the first phone run were classified by that probe; no unknown errors and no console errors on the repeat.

## Integration note
Branch base f348a5a549. Target origin/personal had advanced to d6fa808bec at final ticket cycles (separate definition-save changes); not merged by API/E2E. No warnings, 0 new pairs, merge base f348a5a549. Delivery must run integrated gates including strict cycles, account for the intersection per TESTING.md, and obtain branch verify at the final SHA.

## Cleanup and reproduction
All resources owned. Server and frontend stopped and temporary roots removed by the probes; terminal helper child stopped, phone cleanup shows serversLeft 0. Every isolated app stopped by ID and absent from list; final data root removed and both ports released. Scratch homes, clones, individual browser states, private pairing file and temporary scripts removed after saving excerpts. No change to the user's installation. The existing ignored worktree dependencies remain. Exact temporary drivers included in evidence. Serialized heavy runs, no pauses; load recorded in each log.

## Latest authoritative result
**Pass, 97.0%, minimum 95%, broader validation Required and completed.** No outstanding implementation failure or unmet criterion. API-10 not tested locally: the release guide requires delivery to obtain a passing branch verify run before merge. No tag or release authorized. Medium / High: request proportional test-code review.
