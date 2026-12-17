# Execution coverage — autobyteus-876
**Latest: API-REV-003, resumed on CRR-006. Pass (96.1%), DEC-001 option b.** Medium / High, SR-011, ARCH-REV-006, IR-004. W 0342e097c2 with unchanged product code from e0304dedfc, X f3ae3460da, R 58e69f0848. No merge. Use the last CRR-006 blocks of API-03/04/05, earlier blocks where cited. API-08 physical microphone only: Accepted Unverified Risk, deferred to founder after release.

## API-REV-003 — Cases
|ID|Checks|Status|Evidence|
|---|---|---|---|
|API-01/02|R d58bb5e560, W e0304dedfc, X f3ae3460da; implementation-handoff IR-003 IMP-17…20 and unchanged prior W/X gates|Pass|IMP-18-runtime-summary 37 with dependencies; IMP-19-detector 114/512 checks no mismatches, warm median 25.84 ms; IMP-20-ordered 4/4 spaced (Mac).|
|API-08|DEC-001 physical Xiaomi SDK 37|Not Tested|API-08.log. First install canceled; both suffixed APKs installed on authorized retry. Android required on-device microphone approval; absent at final check. No bypass or capture. Removed temporary tunnel and APKs, verified absence and owner beta unchanged.|
|API-03|API-03-recipe.md API-REV-003. Mac arm64 real server via fresh bundle.|Pass|API-03.log last REGRESSION 1 failed 0; TOTAL 67 failed 0. Ordered comparison and spacing on all six long/gapped takes.|
|API-04|API-03-recipe.md API-REV-003. DEC-003 hosted Linux x64 50106522045|Pass|API-04.log TOTAL 67 failed 0; verification of run/ref cleanup. Both API-03/04 long results provisional pending SR-011.|
|API-05|Current signed X 2.0.2 with R 0.4.1 on two isolated W nodes. API-05.log; git archive X and R pins for fixture inputs.|Pass|beta ready-here with both runtime modules equal to R; alpha ready-server on beta’s private interface with key, no local model. Update with absent ONNX, venv repair and model retention reused from API-REV-002: installer and bootstrap unchanged.|
|API-06/05a|Paired Android SDK 35 WebView CDD sequence, emulator AB876R3 → alpha → shared beta. API-06.log.|Pass|WebView counted five uploads; beta metadata matched in order (API-05.log). Initial failure before pairing: default emulator WLAN had no route, reproduced with toybox nc, corrected by using the test AVD’s eth0. Verified /mobile 200 and fresh pair. OK (1 test).|
|API-07a|Real signed package, test:voice-input-real-release through API-07a.log wrapper.|Pass|1/1 176564ms. Actual 16 and 48 kHz WAV, phone credentials, settings refusal, silence, endpoint status and recovery.|
|API-07b|Temporary R1–4 selector on W desktop Chrome probe, same signed candidate, API-07b.log.|Pass|4/4. Real install and configuration, fake microphone, real Test result 313 ms. 0 page errors, browser closed, both servers terminated, temp root removed.|
|API-01/02 CRR-006|IR-004 IMP-21…23 reused; only R speech_backends.py and tests changed|Pass|IMP-21 561/544 before. IMP-22 42 controls with deps, 4 packages. IMP-23 restart corrected; IMP-19 detector timing unchanged.|
|API-03 CRR-006|R 58e69f0848 ARM64 packaged Mac. API-03-recipe.md SR-011. API-03.log last runs.|Pass with isolated model variation|English restart and varied both 112/112 spaced; 19/19 empty. Initial 68/69 flagged supplementary Mandarin reference. Same long take exactly matches SR-011 reference, punctuation 12. One character substitution each in c1 and c6 standalone at 65 dB vs each occurrence, c1 only at original level. No loss, insertion or repeat.|
|API-04 CRR-006|R 58e69f0848 hosted Linux x64. API-04.log 50113884676 plus targeted diagnostic 50114857440 (same build steps).|Pass with isolated model variation|Both regressions and all 19 controls exact. 68/69 initial, same extra Mandarin comparison and diagnostic result as Mac. Both runs and branch removed; verified each.|
|API-05/07c CRR-006|Two fresh nodes, runtime modules SHA-verified. API-05.log last SR-011 section: issue phone credential, N-1 then N-2 paired 16 kHz and owner 48 kHz on restart.|Pass|200 available. Both 200 with all 112 words ordered and spaced; beta reported 2 × 50.815125 s. No model on alpha. Worker count 0 and root removed.|

## Acceptance-Criteria Proof — API-REV-003

|AC / REQ|Disposition|Proof|
|---|---|---|
|001 / 001|Proven with model variation noted|API-03/04 CRR-006 42/42 required short and sentence cases on each, 7/7 ordered English long or gapped cases each. First checked the SR-011 restart (IMP-21 561/544) and F-876-03 (565/544): both now 544/544 and 112/112 spaced. See alignment below. QR-002 IMP-19 warm median 25.84 ms per 10 s; no detector changes.|
|002 / 002|Proven for candidate|API-03/04 CRR-006 original 69-case blocks, CASE lines; all 19 non-speech cases on each returned empty, including zeros, white noise at all 12 level/duration combinations, brown, hum, handling and breath. No inference about ambient conversations.|
|003 / 001,005|Emulator proven. Physical only: Accepted Unverified Risk (DEC-001 option b).|API-05/06 real paired WebView. Chinese 1.038 s and 5.044 s, English 7.519 s and retry all match normalized expected words once, draft prefix retained. API-REV-002 Update plus fresh signed installs; CRR-006 rechecks the changed recognition boundary via API-07c, not a second emulator capture. See API-08: user approval was still absent after both installs; real microphone behavior depends on Xiaomi audio capture, not proven by a PCM seam. Delivery: founder checks after release.|
|004 / 003|Proven by reuse|Unchanged W, same C-3 wire. API-REV-002 API-06.log and IMP-06/07/09: both exact-zero interruptions without upload, normal finish at 15,999 zeros and with a non-zero at 16,001, next take succeeds.|
|005 / 004|Proven|API-05.log only metadata line: 2 models, 4 transcribed, 1 no-speech; exactly five durations corresponding to the five uploads. QR-001 validated exact field set, no credentials or media/text in request log.|
|006 / 002,005|Proven|API-06.log 2 s noise completed with one upload, no-speech notice and no draft change; immediate short retry added the expected words once.|
|007 / 006|Proven at changed intersections|API-07a/b unchanged phone-format and desktop paths, API-07c current 16 kHz and 48 kHz restart through real N-2; no repeat. X unchanged: reuse API-REV-002 U1/U2/E1 and 853 API-08 real whisper.cpp. No iPhone hardware or Electron capture change; FU-001 remains separate.|
|008 / 007|Not Proven — Delivery|Release gates and published Update belong to Delivery; no actual tag, publication or deployment in validation. Sync R README:43 and X README:24,37–38,49. CR-876-01 Low: R DESIGN.md:60–61 lacks the decoder-restart sentence; carry to Delivery for documentation sync.|

### SR-011 alignment and limits
- 17 Dec 2026. Package launchers through C-3 with automatic language selection. Same 21 standalone calls then 69 stimuli on Mac MLX and hosted Linux faster-whisper. First-run results on **both: 68/69 exact, 1 flagged for investigation, process status 1**. The first 68 include every original AC-001 and AC-002 case. All eight long cases had the expected language and spacing. English: 50.815 s twice with different noise, 36.42 and 45.69 s with 0.3 s spacing, 42.95 s body, 44.64 s with quiet lead, 12 s mid-phrase gap. No missing or extra token at any seam.
- The flagged supplementary 51.97 s Mandarin check compared characters to each current standalone reading. It was not a lost sentence. Confirmed both restart stimuli match the designer's PCM byte for byte. Replayed **only** the Mandarin case against both six-sentence references at source and CDD level. Script folding (traditional/simplified) removed most differences. Relative to the CDD comparison, the same character differs in each occurrence of sentence 1 (offsets 11/84) and sentence 6 (60/133). Only the former differs relative to source-level readings. **One substitution per affected isolated sentence**, listed as model accuracy under SR-011. The long output matched the independently recorded SR-011/chunk2.py ZHS model reference exactly, 146/146, preserving 12 punctuation marks and zero spaces. No insertion, loss, reordering or extra repetition. Not a claim that the model heard every word in the source script correctly. The diagnostic success does not replace the first-run status. See investigation, API-03-recipe.md and the COMPARE/SCRIPT rows of both logs.
- The detector, Android capture, desktop rendering, settings and update path did not change since the first checkpoint. API-07c checks what did change on real client requests. No claim about mixed-language takes (FU-003), acoustic sensitivity, uninterrupted speech forced cuts, or true repetition beginning precisely at a restarted window.

## Confidence and decision — API-REV-003 final
**Pass. Broader validation Required and completed for the agreed scope.** Deterministic tests cannot prove actual word recovery, signed installation, or delivery into a draft. Selected both packaged inference servers, real signed test-node Update and activation, two-node pairing and Android WebView, browser Test and phone/owner uploads. The measurements now establish ordered output, no-speech controls and draft recovery instead of inferring them from mocked segments. Scores reflect assurance, not population accuracy.

**DEC-001 physical exception.** At 19:28 CET on 17 Dec 2026 the Solution Designer directed option b if permission was absent when the other checks finished. It was still absent. The founder’s actual microphone and room are excluded from scoring, not counted as passed. Delivery should ask the founder to check short, five-second and seven-plus-second dictation and a retry after silence on his phone after release. If hardware delivers digital zeros, the interruption safeguard will not restore speech. No actual user audio was collected.

|Category|After repository %|Final %|Basis and remaining limit|
|---|---:|---:|---|
|Requirement/AC|70|95|All retained scenarios directly exercised. Isolated Mandarin variation reported, no claim of general recognition accuracy.|
|Directness|80|98|Shipped server, SHA-verified modules and Android native route. Staged PCM replaces hardware on emulator only.|
|Integration|70|96|Real signed Update, private-IP shared service and paired WebView. Both N-2 formats checked on final R. Publication stays with Delivery.|
|Environment|75|96|Real arm64 Mac, hosted x64 Linux, isolated Android 15 and actual worker packages. Synthetic controlled speech, not a population survey.|
|Failure/lifecycle|80|97|Zero interruptions, no-speech retry, refusal and recovery, both repeat regressions corrected. True repeats at decoder restarts remain a risk.|
|User surfaces|75|96|Draft and actual desktop Test verified; no claim about unchanged iOS native capture or unsupported mixed-language takes.|
|Durable coverage|90|95|IR-004 seek and chunk tests, dynamic runtime probes, ordered recipe and diagnostics. Actual model checks are gated, not routine CI.|

540/7 = 77.1% after repository checks; 673/7 = **96.1%** final. No merge, release or deployment. Reviewed route task_size=Medium, architectural_risk=High. **Proportional test-code review requested** of the two cumulative W probe changes (no removals or additions):
- autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts
- autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs

**Cleanup:** API-04 remote runs and temporary branch deleted with checks after each pair of deletions. Removed detached worktree, AVD, test servers, pairing links, browser, test models/venvs, temporary probes, generated test outputs, credentials, synthesized samples and private scratch root. Restored prior W web dist. No active service. API-08.log records both uninstalls, unchanged beta 1.5.18-beta.3 and unchanged muted output 0. No personal data accessed.

## Historical evidence — API-REV-002 and earlier
**Latest: API-REV-002, Fail (86.6%), F-876-03, AC-001.** Prior short-answer and late-speech failures resolved. Medium / High, CRR-003, SR-009, IR-002. No base merge. W 97c7e1f7f7, X f3ae3460da, R 8a9fe08437. 17 Dec 2026 Mac arm64 Node 22.23.1 / Python 3.11 and DEC-003 Linux x64; isolated test roots and synthetic audio only. Evidence under evidence/, use the last API-REV-002 sections in cumulative files. Historical API-REV-001 below is superseded except as explicitly reused.

## Cases — API-REV-002
|ID|Command or mode|Result|Evidence|
|---|---|---|---|
|API-01/02|W unchanged through CRR-003 97c7e1f7f7. Reuse earlier API-02/02b, IMP-06/07/09 and IR-002 IMP-10–16. Commands per implementation-handoff.md Checks Run.|Pass|IMP-11-runtime-summary 31, IMP-12-packaging-summary four builds, IMP-13-models 105 identical boundaries and median 30.52 ms/10s, IMP-14-bootstrap real missing onnx, IMP-15-update 26 and IMP-16-package 140. Synthetic and offline controls, not acceptance.|
|API-03/04|R 8a9fe08437 darwin arm64 and linux x64; API-03-recipe.md delta, actual server launcher auto. DEC-003 50081528662|Fail|API-03.log and API-04.log last REGRESSION 7/6 failed 0; TOTAL 65 failed 1 each. 45/46 speech, 19/19 empty.|
|API-03b/04b|Same packages through Backend observer (recipe end), separate varied replay only; DEC-003 50082191377|Pass (diagnostic)|Both logs: all occurrences True, edit insert target 319, immediate duplicate True. Cleanup at end of API-04.log.|
|API-05|W 97c7e1f7f7, X 2fef20f to f3ae3460da, R b017a89 to 8a9fe08437; two test nodes per API-05.log|Pass|Before 0.4.0, stamp bytes 0 onnx false, Update available, after 0.4.1 all eleven checks true; endpoint node Ready without local model.|
|API-06 / 05a|Private Android 15 emulator test target, production /mobile, paired alpha to updated shared beta. API-06.log and API-05.log commands|Pass|9 WebView upload deltas match beta metadata (6 transcribed, 3 no-speech). INTERRUPTED at 16000 and 9600000 zeros; 0 uploads. 15999 zeros and a final nonzero finish. Noise then immediate retry. Stacked-toast setup corrected for accelerated limit.|
|API-07a|W root pnpm -C autobyteus-server-ts test:voice-input-real-release through API-07a.log wrapper; f3ae3460da / 8a9fe08437|Pass|Last 1/1 164636ms. Real install through signed package, 16/48k, real freshness interval, endpoint refusal and recovery.|
|API-07b|W 97c7e1f7f7, same real signed package and Chrome; targeted desktop checks, command in API-07b.log|Pass|Last seven cases R1–4 U1 U2 E1 pass. One worker, en, candidate pin on both Update outcomes; zero page errors. Earlier R5–8 remain applicable for unchanged presentation/removal.|

## Acceptance-Criteria Proof — API-REV-002

|AC / REQ|Disposition|Proof|
|---|---|---|
|001 / 001|**Fail: F-876-03**|Both API-03/04 explicit auto recognition sweeps. See last CASE varied lines and diagnostic counts. F-876-01/02 resolved: 7/7 former MLX misses and 6/6 Linux misses match, including unpadded Chinese and speech after 30 s of quiet. QR-002 IMP-13 median 30.52 ms per warm 10 s of gate work, not end-to-end inference time.|
|002 / 002|Proven for candidate|API-03.log and API-04.log last run, 19/19 empty on each. Zeros, white 4 levels × 3 durations, brown twice, hum, bumps, single bump and breath. No claim beyond synthetic set.|
|003 / 001,005|Proven|API-05.log Update, prepared pin 0.4.0→0.4.1 via private signed catalog. Retention and bootstrap, second node with no model, paired test app. API-06.log short/five/long: 16,608 / 80,703 / 120,298 samples, normalized CDD 65 dB Chinese answers, Chinese sentence and English sentence appended once each. No reset in between. See also immediate retry. DEC-001 physical microphone untested; no inference on the founder's actual signal.|
|004 / 003|Proven|API-06.log zero and cap: Stop at 16,000 samples and auto-end at 9,600,000 samples → recordingEnded INTERRUPTED, interruption notice, unchanged draft, upload delta 0 and successful next take. Sub and one both finish and upload. Recorded cap is accelerated sample count, not a 10-minute wall-clock session. IMP-06/07/09 include cancellation and both UI paths.|
|005 / 004|Proven|API-05.log only metadata line: 3 models + 6 transcribed + 3 no-speech; nine durations match WebView upload counts. QR-001 exact field set plus content checks, no audio or recognized text retained.|
|006 / 002,005|Proven|API-06.log noise → short. 2 s noise sends one WAV; no-speech notice and no draft change; immediate retry adds the right words. Not the all-zero interruption case.|
|007 / 006|Proven at changed intersections|API-07a/b, IMP-15/16, API-05/06 real clients. Desktop Test and phone WAV including iPhone format; neither iOS nor Electron capture changed. Endpoint refusal, no fallback and recovery. Real whisper.cpp from 853 API-08 (tickets/done/voice-input-transcription-853/evidence/API-08.log 404 models / 200 transcription); no changes to that HTTP client since. FU-001 iPhone verification outside scope.|
|008 / 007|Not Proven — Delivery after acceptance|SR-007 approvals stand. No actual publication, merge or deployment. Local Update is not the published catalog. Delivery to verify real releases, beta and Update, synchronize R README:43 (detector vs weights) and X README:24,37–38,49 (pin and Update).|

## Failure-origin review required — F-876-03
**Design Impact (preliminary), AC-001, API-03/04.** The SR-008 varied case is not a new text or an extra edge requirement. Same 6 sentences repeated as a set twice, 65 dB, 50.815 s, same b1…b6 and RNG as SR-008 long.py. Both real C-3 servers in auto return 565 normalized characters for 544 expected. Both retain every full sentence, but repeat the final **21 normalized characters of sentence 7** at the start of sentence 8. This would add words to a draft.

The independent API-03b/04b replays identify the same insertion at offset 319 (zero-based). Segment 7 has 47 normalized characters; 8 has 63 rather than 42 and begins with the preceding 21. The raw decoder already returned this extra text, and both compression scores (1.690 and 1.454) are below the 2.4 rejection threshold. The filter keeps both. The change in compression score is consistent with a decoder window boundary; not claiming that every such boundary repeats or that the detector caused it. No arbitrary trimming, parameter change, or threshold experiment.

Why the design probe passed: SR-008 long.py checks each complete sentence occurs **at least** as often as expected. The same test returns True here: [2,2,2,2,2,2]. It misses a repeated partial phrase. API-03/04 compare normalized ordered text, including digit normalization as in long.py. Both shorter long takes and the 12 s pause match. This finding does not implicate Android, mic sensitivity, a missed speech interval, or the original 0.65 rule. Request Code Reviewer failure-origin review and recommend Solution Designer consider decoder overlap while preserving legitimate repeated speech.

## Confidence and decision — API-REV-002
**Fail.** Broader validation **Required**: controlled detectors, scripted installers and a fixture-backed phone store cannot by themselves establish ordered recognition, a real Update or unsent draft behavior. Selected both packaged inference platforms, signed activation, paired Android to shared Mac and desktop browser. Scores are validation assurance for the required scenarios, not a statistical accuracy estimate. No release recommendation.

|Category|After repository %|Final %|Evidence, limits and next action|
|---|---:|---:|---|
|Requirement/AC|70|50|The partial sweep and green controls now have strong client evidence but a critical required long take fails on both platforms. Revisit ordered output.|
|Directness|80|98|Shipped detector and sample boundaries → real C-3, Update and WebView; audio source only is synthetic.|
|Integration|70|97|Scripted prepare → real venv refresh, shared node, issued phone access and client behavior. No production catalog.|
|Environment|75|96|Real hosted Linux, Apple silicon and Android emulator. Controlled acoustics only; DEC-001.|
|Failure/lifecycle|80|86|Venv retention, retries, interruption and independent sessions now proven; window overlap still wrong.|
|User surfaces|75|94|Component evidence → actual WebView and desktop renderer. No shell change, no physical iPhone claim.|
|Durable coverage|85|85|Installer and detector tests strong; model-level occurrence counts failed to guard against a duplicated partial sentence. Add a precise regression when redesigning.|

Mean across seven: 535/7 = 76.4% after repository; 606/7 = **86.6%** final. Recommend rechecking F-876-03 first, then affected accuracy, no-invention and client intersections. No change to thresholds or product files by API/E2E.

## Cleanup and next action — API-REV-002
Deleted DEC-003 runs 50081528662/50082191377 and the checked temporary branch (API-04.log ends with [] and 0); removed the detached worktree. Both test nodes, their server, browser, catalog and worker exited; API-05.log documents test-parent termination after node shutdown. Emulator console authentication was isolated; stopped only the owned qemu PID after verifying its name and port. Deleted temporary device, runner files, generated audio, builds, caches and credentials. Removed only generated SDK/server outputs and restored pre-existing web dist. No production service, host mic, physical device, existing VM or secret accessed.
Request focused failure-origin review by Code Reviewer for F-876-03, not successful-test review. Continue under the applicable evidence decision after design resolution.

# Historical evidence — API-REV-001 (superseded)

API-REV-001, CRR-001, Medium / High, reviewed; no base merge. See api-e2e-coverage-investigation.md for authority, cases and test selection; api-e2e-test-progress.md for sequence. 17 Dec 2026 Mac arm64 Node 22.23.1, isolated test roots and synthetic audio only. Evidence under ticket evidence/.
## Cases
|ID|Commands and environment|Result|Evidence; look for|
|---|---|---|---|
|API-01|Reused IMP-01…09 per implementation-handoff.md Checks Run (R 3750c05 X 2ab2024 W b7a9e1b). Checked headers and outcomes; later W changes only ticket files. Supersede gates after test edits.|Pass|IMP-01 reproduction before fix, 02: 24×3, 03: four archives, 04/05: 23/137, 06: 10, 07: 73, 08 baselines, 09 interrupted notice. Scripted models and launcher; no live claim.|
|API-02|W 921dc0da87 Node 22; commands in API-02.log, node --check web probe|Pass|0 production errors; 848 server / 85 web test diagnostics at baseline. 3659/65, licensing, no new pairs.|
|API-03|Darwin-arm64 runtime built from 3750c05, isolated fresh model, Python 3.11 and C-3 auto; API-03.log and API-03-recipe.md|Fail|37/44 speech and 19/19 non-speech. 6 empty including late sentence and 1 mismatch.|
|API-03b|Same real MLX through Backend, score observer; see API-03-recipe.md|Pass (diagnostic)|API-03.log OBS 4 raw match → filtered empty; one raw empty, 2 raw different; filter itself ≤4 µs.|
|API-04-pre|DEC-003 test runner 50059200081|Harness corrected|Asserted C-3 had **only** text. R b017a89 and 853 data-contract.md allow detected language on speech. Launcher ready, exited 0; corrected the probe to allow optional language and reran. No product change.|
|API-07a|921dc0da87 signed candidate real-release check via Node wrapper in API-07a.log|Pass|1/1; actual MLX fresh install, runtime from installed package, 48/16 kHz, phone 403 on setProvider, one refusal and no fallback, health expiry and removal.|
|API-04|DEC-003 50059394510 ubuntu-latest CPU faster-whisper, same 63 via C-3; API-03-recipe.md|Fail|API-04.log TOTAL 63 failed 6. 38/44 speech, both long matched; 19/19 noise empty.|
|API-04b|DEC-003 50061817760, same observer limited to the failed 6|Pass (diagnostic)|API-04.log OBS, five raw matches removed; filtering ≤8 µs. See final lines for the remote deletion checks.|
|API-07b|W e22078900a then 8d335fa3eb; Chrome, signed catalog, real package / backend via API-07b.log commands; synthetic microphone and desktop bridge stand-in|Pass after harness fix|API-07b.log and API-07b-stop.png. U1 red Stop still active after 120s; require named stop and transition. U1-only rerun with R1–3 setup passed incl language, worker count and dictation. Other 10 passed before change incl U2 and E1. Same runtime in U1, not the historical Update.|
|API-05a|Darwin arm64 3750c05654; ephemeral sharing key, direct to local private IPv4. API-05a.log records script, command and redacted stderr|Pass|models, transcribed, no-speech; exactly three records, only type, at, from, seconds, outcome. No loopback emulation.|
|API-05|Mac prepared older version → new pin, sharing, signed Update|Next Round|Use corrected runtime after F-876-01/02. U1 and IMP-04 are not proof that the corrected runtime was served from a real existing installation with retained venv/model.|
|API-06|Dedicated Android emulator → paired node → shared Mac from API-05|Next Round|Requires the corrected shared installation; no AVD started. Prove draft, repetitions, interruptions, no upload, no speech and retry including zero/cap boundaries on that chain.|
|API-02b|8d335fa3eb plus dbb01266dc records; node --check web probe, pnpm check:test-catalog, pnpm check:module-cycles --ticket|Pass|API-02.log last section, no new pairs. Plain mjs interaction delta only after typechecks; TS inputs unchanged.|

## Acceptance-Criteria Proof

|AC / REQ|Disposition|Evidence, limits and remaining work|
|---|---|---|
|001 / 001|**Fail**|API-03/04 actual C-3, see CASE speech and TOTAL in API-03.log and API-04.log. F-876-01/02 below. All 44 per platform required. QR-002: observer timing over ready segments far below 50 ms; excludes inference. Counts use the investigation's Chinese sentence homophone convention (recipe), never for short answers.|
|002 / 002|Proven for candidate|API-03/04 same sessions: 19/19 empty on each. Check the 12 white rows plus zeros, brown, hum, bumps, single bump and breath. Recheck with the next classifier.|
|003 / 001,005|Not Proven|API-05/06 Next Round. API-07a demonstrates the real node voice path with injected identity, not pairing, shared-node Update or timed consecutive Android drafts.|
|004 / 003|Not Proven end to end|API-01: IMP-06-android.log 10 passing; IMP-07-web.log 73; IMP-09-component.log both pending Stop and still recording. Exact sample boundary and notice covered separately. Combined WebView and retry due API-06. Physical hardware outside validation by DEC-001; no conclusion on founder’s actual capture.|
|005 / 004|Proven for candidate|API-05a.log 3 HTTP 200 responses, 3 metadata objects and exit 0. QR-001 exact key-set assertion plus IMP-02 request cases.|
|006 / 002,005|Not Proven|API-01 store controls and real server empty replies do not prove immediate Android retry through API-05/06.|
|007 / 006|Proven at changed intersections for candidate|API-07a/b signed activation, real desktop Test and phone-format 16 kHz (same as iOS), endpoint refusal, health, retention and rollback. Reuse 853 API-08 real whisper.cpp (tickets/done/voice-input-transcription-853/evidence/API-08.log: GET 404, POST 200); diff X 58bf77b..2ab2024bcd changes pin/overlay/install, not C-3 request/response path. IMP-04 covers provider fixture. No changed iOS capture, physical iPhone or Electron-shell claim. FU-001 updated dbb01266dc.|
|008 / 007|Not Proven — Delivery only|SR-007. No publication or tag. Actual published Update and beta incl Android follow acceptance and release gates. X README lines 24, 37–38, 49 need Delivery sync for runtime version and Update downloading the program but keeping model/venv.|

## Environment and scope
W = android-dictation-no-speech-876; X and Y = sibling -extensions and -runtime trees. D is an isolated disposable root. Real network used for public dependency/model retrieval and DEC-003 only; sharing probe used the test host’s own private address. Catalog signatures and server keys freshly generated, no real provider or user data. All speech synthetic. See API-03-recipe.md for source generation, scale, RNG, model preparations, launch commands, comparison policy and observer. API-07a.log includes the temporary manifest/catalog wrapper. The probes' own historical case numbering (e.g. AC-003 on U1) is not this ticket's numbering.

## Failure-origin review required
**F-876-01, API-03 / AC-001, Design Impact (preliminary).** Real server on Apple silicon, auto mode (the default), all 63 synthetic requests and valid 16 kHz PCM. 37/44 speech clips correct, 19/19 non-speech empty. Gaps are in scope: no added pause is expressly required, the short files last 344 ms to 1.038 s (all above 150 ms), and their samples are not all-zero. This does not depend on Android capture, permissions, a phone UI, CORS or private recordings. See API-03.log CASE and OBS lines:
- zhshi at all three levels and zhdui at 65 dB without padding: the model **returned the right words**. The unchanged product rule rejected them (no-speech scores 0.8443, 0.8412, 0.8050 and 0.6891; compression ≤0.526). A 2 s pause on either side preserved all five short answers at 60 dB. The proposed separation of speech from noise in the calibration sweep does not hold for the required unpadded set.
- zhhao, 60 dB, no added pause: no model segment. zhdui at 70 dB without added pause: a different result, not a filter discard. A threshold adjustment alone cannot recover words missing from the raw segments.
- 42.95 s continuous speech at 65 dB matched. The 44.64 s take at the same level with 30 s of quiet then speech returned empty. Diagnostic replay had 22 raw segments whose concatenation did not match; the first eight had 0.9615 and 7.311. The resulting filtered string was empty. No claim that all raw segments carried speech.
- These are auto-mode results for the calibrated set, not a measurement of the founder’s microphone. Revisit DS-001 and ASM-001 with Solution Designer. No thresholds, model settings or product files changed by API/E2E.

**F-876-02, API-04 / AC-001, Design Impact (preliminary).** DEC-003 hosted Linux x64; default auto; 38/44 speech, both long takes matched, 19/19 non-speech empty. API-04.log confirms the same family of misses, not an MLX-only effect:
- Without added pauses, zhshi at all levels and zhdui at 60 and 65 dB returned empty. All five matched the expected words **before** filtering on replay (no-speech scores 0.8261, 0.8547, 0.8328, 0.7526, 0.7720; compression ≤0.526). Each exceeds 0.65. At 70 dB zhdui was different before and after the filter (0.5893).
- In both runs the padded short answers match, including the calibration subset at 60 dB. The public boundary here is the packaged runtime's multipart C-3, not a mock backend. The observer separately calls the same Backend with the same deterministic PCM, so does not claim to introspect the earlier HTTP process. Revisit the rule and recognition strategy with Solution Designer. No tuning.

## Confidence and decision
Broader validation **Required**, launched for the actual launcher, model, install and client behavior absent from controlled tests. Component tests proved the implemented policy, not its accuracy. A missed in-range clip fails even if the classifier matches the design. **Fail**, request focused failure-origin review, not successful-test review. See investigation for the test delta. Direct evidence comes from real synthetic signals and the actual serving code; these scores measure assurance that the ticket meets its requirements, not certainty that the defect occurs.

|Category|After repository|Final|Evidence, limits and next step|
|---|---:|---:|---|
|Requirements/AC|55|40|Controlled unit boundaries → direct critical AC-001 failures. Need a revised design and both model sweeps.|
|Directness|75|90|Exact fake segment and recorder boundaries → real server gate and signed package. Device and Update remain.|
|Integration|60|75|No live model in IR. Real multipart, pin, install and N-2 in API-03/04/07; shared mobile chain still needed.|
|Environment|65|85|Real isolated systems rather than a developer’s installed model. Retest the prepared-node lifecycle and emulator pairing.|
|Failures/lifecycle|70|60|IR cancellation/limit cases pass; new false negatives including a second-window miss. Need reliable repeated draft and no-speech retry.|
|User surfaces|65|70|IR mounted notice; desktop browser is not an Android WebView. Require real page interruption, draft and retry.|
|Durable coverage|85|85|IR regression controls and release probes benefit future versions but stand-ins cannot predict real segment distributions. Feed the proven misses back into regression coverage.|

Post-repository 475/7 = 67.9%. Final 505/7 = **72.1%**. No release recommendation.

## Cleanup and next action
API-04.log confirms zero matching runs and branch refs after deleting only the three DEC-003 runs and the ephemeral branch with a checked lease. Detached test worktree removed. The test services stopped (API-03/04 EXIT, API-05a exit, API-07b cleanup rows); the separate signed wrapper exited and no process remained with this temporary root. Deleted disposable home, caches, audio, browser/session state, model, temporary probe copy, and test-generated contracts/backend SDK and server dist outputs. X and R worktrees clean. No owner app/device, daemon, or production setting was used. No merge, publication or deployment.
Next: Code Reviewer for failure origin, recommended Solution Designer for both findings. On re-entry check F-876-01/02 first, protect AC-002 against false positives, then the actual existing installation Update and the Android paired journey. Repeat only affected intersections per TESTING.md. Obtain fresh runner authority if the decision's scope changes.
