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
