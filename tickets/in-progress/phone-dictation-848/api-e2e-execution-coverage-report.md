# API/E2E Execution Coverage Report — 848
Round 1 on CRR-002 refreshed by CRR-003; no prior result/base merge. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md. Large/High reviewed; return to Code Review (proportional review on success).
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848-api-e2e/tickets/in-progress/phone-dictation-848/evidence
ENV-1: acc2053574 macOS arm64 Node 22; isolated worktree. ENV-I: implementation evidence at commits in handoff.
ENV-2: same machine and Node, fresh home for probes with env -i PATH TMPDIR USER COREPACK_HOME NUXT_TELEMETRY_DISABLED=1; pnpm install --frozen-lockfile, server build (includes prebuild), frontend SDK build, web exec nuxt prepare. Commands prefixed pnpm -C autobyteus-web unless noted. 40412bd0e9 (acc2053574 + MSP), rebased as a88afd6341 (f8c43aa716 + same MSP), then bca90c974f on 5f48dfda01 and 6b3a62a8d9 on fbb193be94; only native and decision delta. Test-owned Chrome and ports, no desktop app. Full local evidence in /private/tmp/api848.lV7VN2 during run; retain pertinent excerpts here. No schema, preference or migration transition, compatibility shim or legacy test.
ENV-A: ENV-2 server with actual 5f48dfda01 app source, local APK, own Android 15 headless AVD, `-no-audio`; WebView 124. Node 22 started with test-only launch credentials and isolated data, embedded-node extension enabled, scripted agent definitions from the phone probe. Generated speech `say -v Samantha`, signed catalog Voice Input via owner mutations. Temporary **interactive** instrumentation as described in API-07/09.log. Node access excerpts from HTTP access logging with status and local timestamp. No product change. Captured DOM and visible text at each manual step; synthetic-only screenshots. The instrumented activity scenario threw in teardown **after** the last observation (API-09.log). API-07/09 are manually judged journeys, not a passing Android JUnit suite. No repeat of the full journey just to obtain a green driver teardown. Emulator separately stopped and removed.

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
|API-08|AC-002|Build and boot succeeded, held before one-case test-without-building|ENV-2|Not Tested|API-08.log|Hosted run over load limit. API-08c proves build/install only; need WK → signed Voice Input → Team draft.|
|API-10|AC-003..006|Same iOS session as API-08, API-10a supply only|ENV-2|Not Tested|API-10.log|Same load gate. Need iOS foreground, permission, lifetime, media, node/target switch, failures and demo UI.|

## Acceptance-Criteria Proof

Evidence filenames below are relative to the evidence folder above. IMP receipts are reused, not counted as new device runs.

|Criterion|Disposition|Cases and what the evidence proves|
|---|---|---|
|AC-001|Proven|API-07.log: 14:41 three POST 200 replies after Stop (not before), phrase appended, next edits persisted across target changes; API-07-agent.png Fact Checker, API-07-team.png lead, API-07-org.png planner. No user bubble; Send still available. API-05.log, API-05-ready.png and API-05-recording.png prove /mobile geometry, 44 px controls, 12 px gap, no overlap (screens captured during color transition; shape limitation FU-001).|
|AC-002|Not Proven|API-08b.log 44.1 kHz phrase → production converter and IMP-21-ios-input.log hosted native layer, but no complete paired iOS Team draft.|
|AC-003|Not Proven on iOS|API-09.log + API-09-absent.png / API-09-resume.png: Android no mic when absent, installing or off; button appears after same-page foreground GET. API-05.log plain browser negative and simulated shell. API-10a.log verifies demo build and nil recorder, not demo or paired iOS UI.|
|AC-004|Not Proven on iOS|API-09-prompt.png, API-09-dismiss.png, API-09-denied.png and API-09.log: Android prompt dismissed, then explicitly denied; Settings message, unchanged draft, no N-2. No live iOS denial.|
|AC-005|Not Proven on iOS|API-09.log 14:42: four Android ends (loss, Home, switch list and playback), late Stops, target change and reload, no POST between third success and deliberate silence. API-09-switch.png. IMP-14-web-specs.log covers phoneDictation.spec.ts late member and permission replies; API-02.log B-006 stale transcript. IMP-21-ios-input.log proves iOS converter and route handling, not integrated app cancellations.|
|AC-006|Not Proven on iOS|API-09.log: Android silence (200), disabled (409), unreachable (no node request), busy (409), missing (404) leave text alone; API-09-{silent,off,busy,removed}.png. Other responses in IMP-14-web-specs.log phoneDictation.spec.ts. Missing live iOS messages.|
|AC-007|Proven|API-01: IMP-02-server-unit-step1.log (voice-input-routes, extensions-routes, voice-input-availability, node-route-permissions; 93 total); IMP-01-step1-gate-16khz-phone.log (real signed extension ready, paired English clip 85,084 bytes, recognized phrase). Only N-1/N-2 exposed to the phone.|
|AC-008|Proven|API-02.log B-001..007 including stale result; API-03.log Projects 23/23 including voice B-001..006; API-04.log BG-BROWSER-006A/B. API-01 IMP-14-web-specs.log web unit controls. Existing contracts preserved despite fixture updates.|
|Physical part of AC-001/002/005|Accepted Unverified Risk|DEC-012, FU-002: physical microphone and accessory removal await real phones. API-07-grpc.log: emulator audio injection failed; API-08a-routing.log: no safe dedicated input. Neither native mockups nor browser mocks stand in for the required paired journeys.|

## Final confidence — Blocked

Broader validation **Blocked** after partial execution. Unweighted mean **71.4%**. DEC-012 excludes physical input/route changes, not simulator integration. The remaining platform risk is that WebKit or the iOS session drops an event, delivers audio too late, or applies the transcript to another draft. Run API-08/10 before review; a broader unit run would not answer those questions.

|Category|After broader work|Support and remaining uncertainty|
|---|---|---|
|Requirement and AC proof|50%|Android, desktop and server proven. Critical iOS workflow absent.|
|Changed boundary|80%|Real iOS converter and maximum WebKit delivery, not the combined page.|
|Cross-boundary realism|75%|Complete Android to paired node to editable drafts; no iOS counterpart.|
|Environment and identity|90%|App device credential, actual signed engine and model, one real paired shell missing.|
|Failure, recovery and lifecycle|50%|Real Android refusal, interruption and recovery. Critical end-to-end privacy checks missing on iOS.|
|User surface|60%|Production mobile layout and Android, desktop controls and contentions. Only iOS layer evidence.|
|Durable coverage|95%|MSP-848-1 and implementation tests protect main contracts. A dedicated native speech fixture could make device coverage repeatable.|

## Round 1 — Blocked; iOS evidence decision needed

- **Large / High**, reviewed. Not a product failure, not a validation Pass. No proportional review requested yet. Durable test changes: autobyteus-web/tests/e2e/phone/mobile-dictation-cases.mjs (added), mobile-shell-probe.mjs (registration), 13a0e373fe. No removals. No merge or release.
- Remaining: hosted iOS execution only, not Android or MSP. Use the same DEC-012 paired test with an eligible Mac load and one worker. Count 771's shared work. Do not request a pause or exclusive window. No substitute by permission, route or WAV tests alone. API-08.log and API-10.log give exact stop point. No other host available.
- Cleanup: owned browser probes and ports closed. Android AVD killed and deleted; iOS simulator shut down and deleted. Removed temporary test files and regenerated local project. Removed signed extension, stopped test server, checked port closed and isolated data gone, terminated remaining test FIFO helper and removed its pairing link. No founder device, mic, Docker or container action. Reusable temporary input/driver files and generated test products retained privately under /private/tmp/api848.lV7VN2 for resumption (see readme); not shipping.

## DEC-014 follow-up — Rule 9, Android driver

API-09-close.log diagnoses the ActivityScenario.close exception in API-09.log. **Temporary harness defect, not product teardown.** AndroidX test core 1.6.1 failed the state precondition at moveToState:657, before attempting to destroy anything. Its last observed stage was STARTED, a transition, not one of its four steady states. PAUSED maps to Lifecycle.State.STARTED; Stage.STARTED itself has no mapping. The activity visibly returned and continued to record and display the correct drafts, so this is not evidence that the actual activity was stuck.

The foreground command was wrong for ActivityScenario. Its class-based launch uses MAIN/LAUNCHER. The initial plain `am start -n` created an extra instance (backed out). More importantly, the subsequent return of the original via `am start --activity-reorder-to-front -n` delivered a bare component intent without that action/category. MainActivity.onNewIntent stores the incoming intent. AndroidX's observer rejects callbacks whose activity intent no longer matches the original, explaining a stale STARTED when onStart precedes delivery of the new intent and the subsequent resume is not tracked. This attribution is based on the observed intent, stack, production and dependency code and an offline state replay, not an instrumented trace of the ignored callbacks. The stale-stage/null-map cause is direct; the exact last callback order is inferred. Fixed the private helper to reorder **with** MAIN and LAUNCHER; no checked-in Android fixture or app source change. No Android rerun under DEC-014; do not treat the helper fix as device-verified or the driver as green.

**Open stage (DEC-014):** the preceding Blocked result is the historical API-REV-001 checkpoint. Solution Designer has now decided to run, not waive, API-08/10. No new round result until the iOS journey executes. The retained .xctestrun names the installed host org.autobyteus.mobile and the verified AutoByteusMobileAppHostedTests.xctest. Resume with `xcodebuild -xctestrun <retained> -destination 'platform=iOS Simulator,id=<new private UUID>' -jobs 1 -parallel-testing-enabled NO -only-testing:AutoByteusMobileAppHostedTests/DictationTests/testJourney test-without-building`; no rebuild or Android rerun required.

**Scope update after 7e9a14c56a:** Solution Designer accepted the teardown diagnosis and additionally requires the corrected Android case once on-device under Rule 9. Use the same APK driver, matched launch action/category on both returns, and verify normal close. API-09-assertion-preflight.log checks the prior raw page observations only. The Android rerun and iOS journey must run separately and both are pending; this supersedes the earlier no-Android-rerun plan.
|API-09-rerun|AC-001, Android 003..006|Android retained case, fresh test node and emulator; Rule 9 correction per API-09-close.log.|ENV-2|Pass|API-09-rerun.log|API-07/09 corrected same driver and same APKs; 284.194 s, OK (1 test); all 19 page checks passed, matched MAIN/LAUNCHER preserves one activity; no close exception.|
