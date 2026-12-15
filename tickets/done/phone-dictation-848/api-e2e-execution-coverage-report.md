# API/E2E Execution Coverage Report — 848
**Pass — 95.7%.** API-REV-002 resumes the blocked API-REV-001 checkpoint. All eight criteria proven under DEC-012/013/014. Large / High, reviewed; request proportional test-code review. No merge or release. Reviewed source 5f48dfda01 (CRR-003 fbb193be94); decisions through 2473f8d60b contain no product change. See investigation, progress and revision record in this folder.

Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848-api-e2e/tickets/in-progress/phone-dictation-848/evidence
ENV-1: acc2053574 macOS arm64 Node 22; isolated worktree. ENV-I: implementation evidence at commits in handoff.
ENV-2: same machine and Node, fresh home for probes with env -i PATH TMPDIR USER COREPACK_HOME NUXT_TELEMETRY_DISABLED=1; pnpm install --frozen-lockfile, server build (includes prebuild), frontend SDK build, web exec nuxt prepare. Commands prefixed pnpm -C autobyteus-web unless noted. 40412bd0e9 (acc2053574 + MSP), rebased as a88afd6341 (f8c43aa716 + same MSP), then bca90c974f on 5f48dfda01 and 6b3a62a8d9 on fbb193be94; only native and decision delta. Test-owned Chrome and ports, no desktop app. Full local evidence in /private/tmp/api848.lV7VN2 during run; retain pertinent excerpts here. No schema, preference or migration transition, compatibility shim or legacy test.
ENV-A: ENV-2 server with actual 5f48dfda01 app source, local APK, own Android 15 headless AVD, `-no-audio`; WebView 124. Node 22 started with test-only launch credentials and isolated data, embedded-node extension enabled, scripted agent definitions from the phone probe. Generated speech `say -v Samantha`, signed catalog Voice Input via owner mutations. Temporary **interactive** instrumentation as described in API-07/09.log. Node access excerpts from HTTP access logging with status and local timestamp. No product change. Captured DOM and visible text at each manual step; synthetic-only screenshots. The instrumented activity scenario threw in teardown **after** the last observation (API-09.log). Initial API-07/09 were manually judged journeys, not a passing Android JUnit suite. The corrected rerun (API-09-rerun.log) passed including teardown. Both test emulators removed.

ENV-S: isolated iPhone 17 iOS 26.1 simulator, real /mobile in WKWebView via test-only loopback CONNECT to the paired node. Retained xctestrun (API-08c), one job and one selected hosted method. Synthetic speech at production VoiceAudioInput only (44.1 kHz float to 16 kHz PCM16); real permission, session, bridge, conversion, signed extension and page. Undoing revoked permission terminates the app by OS policy; the granted phase resumes in a new host with the same pairing. No new build. UI evidence is from the actual WebViews, native and desktop probes, not a physical phone.

Execution constraints: At API-REV-001 load blocked starting hosted execution (API-08.log, API-10.log). DEC-014 as amended: founder authorized the two retained cases now despite the load. Checked processes and uptime throughout. Android launch 43.33; iOS boot 92.32, denied host 366.92, granted continuation 595.28. No parallel device jobs or interruptions of others. Do not use times here as performance measurements. The signed catalog and extension were real; runtime agents were seeded via public APIs without provider calls. No test flag or change in either app.

## Validation confidence and broader-validation decision
Repository stage (API-01/02/03/04/06, before production phone bundle and native devices), unweighted mean 65.7%. Broader validation **Required**. No whole-suite rerun closes a missing OS and real WebView boundary.

|Category|After repository|Why / what would improve it|
|---|---|---|
|Requirement and AC proof|50%|Server and desktop directly exercised; speech into actual phone drafts missing.|
|Changed boundary|75%|Real extension and maximum delivery, OS capture permission and session still separate.|
|Cross-boundary realism|50%|No integrated device → paired node → draft yet.|
|Environment and identity|75%|Real signed catalog and phone credential, not on live app page.|
|Failure, recovery and lifecycle|50%|Specs verify errors and late completion, no live app switches or denial.|
|User surface|70%|Desktop renderer directly proven, phone component fixture only, no production touch journey.|
|Durable coverage|90%|Strong parser, WAV, integration and target coverage. Need production geometry regression.|

## Cases
|ID|Scope|Steps|Env|Result|Evidence|Look for / limit|
|---|---|---|---|---|---|---|
|API-08a|AC-002/005|Check safe OS input/route injection|ENV-1|Not Tested|API-08a-routing.log|No simctl audio source; no physical mic use or host changes. DEC-012: physical input and physical route changes accepted unverified, FU-002.|
|API-01|AC-007 and lower layers 1–6,8|Reused commands as headed, no relevant delta|ENV-I|Pass|IMP-01 step1,02,03,06,07,11,12 core,13,14,15,17 logs|16 kHz 85084 bytes; 93 tests; type baselines 848/85; 84 final selected + 66 focused (overlap); both 19200044 receipt; not recording journeys|
|API-02|AC-008|test:e2e:composer-voice-lifetime --output-dir <life>|ENV-2|Pass|API-02.log|B-001..007 all Pass incl B-006 late transcript; dev port closed|
|API-03|AC-008|test:e2e:projects --voice-input --skip-server-build --output-dir=<project>|ENV-2|Pass|API-03.log|17 Projects and B-001..006 Pass; samples, tracks ended; 3 ports released|
|API-06|all gates|pnpm check:test-catalog; python3 scripts/{check_licensing,check_repository_artifact_hygiene}.py; pnpm check:module-cycles --ticket|ENV-2|Pass|API-06.log|3633 tests; 4 exit 0. Both depth-2/3 existing groups unchanged; retain type-only transcription shape and reuse existing auth and resume owners.|
|API-04|AC-008|test:e2e:background-contention --output-dir=<bg>|ENV-2|Pass|API-04.log|BG-BROWSER-006A/B Pass; recording p95 and windows; failures empty|
|API-01 refresh|AC-005 native, AC-001/002 format|Reused as headed, 94c8b5a6b5|ENV-I|Pass|IMP-18,21,22 logs|24 Android; iOS maximum rerun, old input loss discards, new permits Stop; 44100 Hz 1 blocks actual 3244 expected 3244. Supersedes IMP-13 for new factory.|
|API-08b|AC-002|xcrun swift pre.swift pcm44 per investigation; corrected missing protocol closing line in temporary concatenation|ENV-2|Pass|API-08b.log|130 blocks, 83244 expected 83244 complete true nonzero true; not device proof|
|API-05|REQ-001/002|build:mobile-web; test:e2e:mobile-shell --cases=MSP-848-1 --output-dir=<msp>|ENV-2|Pass|API-05.log|MSP-848-1 Pass. 44x44; 64/120 padding; distinct Stop labels, zero unknown errors. API-05-ready.png, API-05-recording.png.|
|API-07|AC-001|Android 15 instrumentation (ENV-A), open agent, Team lead, Org planner, start/stop then edit|ENV-2|Pass|API-07.log|API-07-{agent,team,org}.png; spoken phrase follows prefix; each subsequently edited; 3 × N-2 status 200; API-07-grpc.log setup only.|
|API-09|AC-003..006|ENV-A, Android absence through enabled, permission, lifetime and real extension refusals per log|ENV-2|Pass|API-09.log|API-09-*.png; Settings on both declines, restored availability, interrupt/switch no new N-2; messages and unchanged drafts. Busy mid-removal then 404 after removal.|
|API-10a|AC-003|prepare-demo-web.sh --build and compare resources and hello wiring|ENV-2|Pass|API-10a.log|277 compiled operations handled/listed; distinct demo and production, demo nil recorder. Not UI evidence.|
|API-08c|AC-002..004|iOS build-for-testing, simctl install and resource check; CONNECT using test origin|ENV-2|Pass|API-08c.log|Build, installed bundle and usage description, test proxy supplies exact production index. Not a hosted test execution.|
|API-08 (checkpoint only)|AC-002|Build and boot succeeded, held before one-case test-without-building|ENV-2|Not Tested|API-08.log|Hosted run over load limit. API-08c proves build/install only; need WK → signed Voice Input → Team draft.|
|API-10 (checkpoint only)|AC-003..006|Same iOS session as API-08, API-10a supply only|ENV-2|Not Tested|API-10.log|Same load gate. Need iOS foreground, permission, lifetime, media, node/target switch, failures and demo UI.|
|API-09-rerun|AC-001, Android 003..006|Android retained case, fresh test node and emulator; Rule 9 correction per API-09-close.log.|ENV-A|Pass|API-09-rerun.log|API-07/09 corrected same driver and same APKs; 284.194 s, OK (1 test); all 19 page checks passed, matched MAIN/LAUNCHER preserves one activity; no close exception.|
|API-08-resumed|AC-002|Retained hosted single test; real WKWebView, permission/session, 44.1 kHz PCM and signed Voice Input|ENV-S|Pass|API-08-resumed.log|API-08-{team,org,agent}.png, 3 × N-2 HTTP 200 after Stop, TeamDraft appended then edited to EditedTeam still there on return.|
|API-10-resumed|AC-003..006|Same retained iOS case: absent, readiness/foreground, denial, interruptions, switches, refusal codes, demo per log|ENV-S|Pass|API-10-resumed.log|API-10-*.png; revoked phase TCC exit at grant, granted phase TEST EXECUTE SUCCEEDED, 223.955 s. 15:24:03 Back while transcribing, 200 reply discarded.|

## Acceptance-Criteria Proof

Evidence filenames below are relative to the evidence folder above. IMP receipts are reused, not counted as new device runs.

|Criterion|Disposition|Cases and what the evidence proves|
|---|---|---|
|AC-001|Proven|API-07-{agent,team,org}.png and API-07.log: Fact Checker, Delivery Team lead and Org planner drafts, existing prefix preserved and Send still available. API-09-rerun.log: 3 × N-2 HTTP 200 after Stop, phrase then edits, no user bubble.|
|AC-002|Proven|API-08-resumed.log at 15:21:13–15:21:15: Stop, recordingFinished and HTTP 200, TeamDraft followed by “Please summarize the meeting notes.” Later EditedTeam survives navigation. API-08-{team,org,agent}.png, API-08b.log, IMP-21-ios-input.log.|
|AC-003|Proven|API-09-rerun.log and API-10-resumed.log: absent, installing and off hide action; foreground GET after ready, button present on re-entry. API-09-absent.png, API-09-resume.png, API-10-absent.png, API-10-resume.png; API-10-demo.png plus DemoDraft without mic. API-05.log plain browser negative and MSP-848-1 on production /mobile with shell fixture, 44 px controls, 12 px gap and 64/120 px padding. API-05-ready.png and -recording.png captured during color transition; shape limitation FU-001.|
|AC-004|Proven|API-09-{prompt,dismiss,denied}.png and API-09-rerun.log: Android Back and explicit denial. API-10-denied.png and API-10-resumed.log: simulator-revoked OS permission. Both say how to allow access in Settings, keep draft and send nothing. No separate dismissal action tested on iOS.|
|AC-005|Proven|API-09-rerun.log and API-10-resumed.log: prior drafts intact and no new N-2 through read loss, Home/Settings, node-list switch, media request, Team/agent/Team and late Stop. API-09-switch.png. iOS new route stays recording, old route and interruption end it; 3 × INTERRUPTED and 3 × BACKGROUND, including actual Settings switch. Reload mid-take yields no N-2. At 15:24:03 Back while Transcribing…, server 200, agent empty and original Team draft still BeforeSwitch. IMP-14-web-specs.log phoneDictation.spec.ts includes reopening same member and late permission; API-02.log B-006.|
|AC-006|Proven|API-09-rerun.log, API-10-resumed.log: silence 200, disabled 409, unreachable with no node reply, removed 404, messages and unchanged drafts. API-09-{silent,off,removed}.png and API-10-{silent,off,removed}.png, API-10-unreachable.png. API-09-busy.png mid-removal; remaining codes in IMP-14-web-specs.log phoneDictation.spec.ts.|
|AC-007|Proven|API-01: IMP-02-server-unit-step1.log (voice-input-routes, extensions-routes, voice-input-availability, node-route-permissions; 93 total); IMP-01-step1-gate-16khz-phone.log (real signed extension ready, paired English clip 85,084 bytes, recognized phrase). Only N-1/N-2 exposed to the phone.|
|AC-008|Proven|API-02.log B-001..007 including stale result; API-03.log Projects 23/23 including voice B-001..006; API-04.log BG-BROWSER-006A/B. API-01 IMP-14-web-specs.log web unit controls. Existing contracts preserved despite fixture updates.|
|Physical part of AC-001/002/005|Accepted Unverified Risk|DEC-012, FU-002: physical microphone and accessory removal await real phones. API-07-grpc.log: emulator audio injection failed; API-08a-routing.log: no safe dedicated input. Neither native mockups nor browser mocks stand in for the required paired journeys.|

## DEC-014 follow-up — Rule 9, Android driver

API-09-close.log diagnoses the ActivityScenario.close exception in API-09.log. **Temporary harness defect, not product teardown.** AndroidX test core 1.6.1 failed the state precondition at moveToState:657, before attempting to destroy anything. Its last observed stage was STARTED, a transition, not one of its four steady states. PAUSED maps to Lifecycle.State.STARTED; Stage.STARTED itself has no mapping. The activity visibly returned and continued to record and display the correct drafts, so this is not evidence that the actual activity was stuck.

The foreground command was wrong for ActivityScenario. Its class-based launch uses MAIN/LAUNCHER. The initial plain `am start -n` created an extra instance (backed out). More importantly, the subsequent return of the original via `am start --activity-reorder-to-front -n` delivered a bare component intent without that action/category. MainActivity.onNewIntent stores the incoming intent. AndroidX's observer rejects callbacks whose activity intent no longer matches the original, explaining a stale STARTED when onStart precedes delivery of the new intent and the subsequent resume is not tracked. This attribution is based on the observed intent, stack, production and dependency code and an offline state replay, not an instrumented trace of the ignored callbacks. The stale-stage/null-map cause is direct; the exact last callback order is inferred. Fixed the private helper to reorder **with** MAIN and LAUNCHER; no checked-in Android fixture or app source change. The corrected run used both matched returns and one Activity instance, passed all 19 page checks and closed normally: API-09-rerun.log, OK (1 test), 284.194 s. API-09-assertion-preflight.log was only the prior journal replay.

### iOS permission transition

The denied host was not a passing XCTest: after the denial UI and unchanged draft were observed, simctl privacy grant terminated it. The simulator tccd names the permission change as cause at 15:19:56 (API-10-resumed.log). Continue in a newly launched host with the already granted permission; the retained test passed in 223.955 s. For future runs finish the denied host before changing permissions. No product assertion failed. WebKit reports no numeric resource status; HTTP results come from the node access log.

## Final confidence and result

**Pass. Broader validation Required and completed.** The post-repository 65.7% and interim 71.4% are superseded by **95.7%** (670/7 unweighted). No critical criterion relies solely on a mock. Scoring excludes the explicitly accepted physical part only.

|Category|Final|Support, remaining uncertainty and possible improvement|
|---|---|---|
|Requirement and AC proof|96%|All criteria mapped above; more OS versions would broaden the matrix.|
|Changed boundary|96%|Real capture-to-WAV path after the input seam, signed Voice Input and bridge maximum. More format variety would deepen conversion coverage.|
|Cross-boundary realism|96%|Two paired WebViews and actual desktop probes. The iOS test delegate observes cancellation at the node/player boundary, not a second live node or actual sound playback. An additional multi-node exercise would broaden this.|
|Environment and identity|97%|Phone credentials exchanged, matched origins, real denial and refusals, isolated data. A second network topology would add breadth.|
|Failure, recovery and lifecycle|95%|Switch, background, media request, route, silence, refusal, lost node and stale-result proof. Additional interruption/Stop timing permutations could deepen it.|
|User surface|95%|Real editable drafts, keyboard-independent geometry assertions and desktop checks. More view sizes and accessibility settings would broaden this.|
|Durable coverage|95%|Added production geometry probe; permission, format, privacy and interruption specs retained. Synthetic live device drivers are temporary; an automated device lane would improve repeatability.|

- **Proportional review requested** for 13a0e373fe only: added autobyteus-web/tests/e2e/phone/mobile-dictation-cases.mjs; registered in autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs. No other durable coverage changes or removals. No new known product failure. FU-001 identical squares remains outside scope. FU-002 first-beta physical checks remain as DEC-012 states.
- **Limits:** synthetic speech only, no physical routing. Switch tests exercise cancellation at entry to the native switch flow, before selecting another server. The iOS delegate observed media and node commands; the Android player opened for a synthetic URL. No claim about audio playback quality. Logs scanned for the synthetic phrase and WAV markers; this is not exhaustive log or forensic storage analysis.
- **Cleanup:** browser probes, Android emulator and simulator stopped and deleted; fresh devices also removed after resumption. Signed extension removed, test server quit, port 55450 released, temporary database/home gone. Remaining test-only proxy/FIFO helper terminated, link and FIFO removed. Temporary test sources removed, local Xcode project regenerated, private build products, caches and temporary SDK output removed. No founder device, mic, VM or container used. Evidence retained under the path above.
