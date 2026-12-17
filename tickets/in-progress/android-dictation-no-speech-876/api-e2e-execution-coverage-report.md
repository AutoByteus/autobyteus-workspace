# Execution coverage — autobyteus-876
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
