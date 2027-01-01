# API/E2E execution coverage report — autobyteus-836
Round 1, IR-001 on b36f784b30, no prior result. Medium / Low, direct; test review Not Required — direct low-risk route.
## Tested builds and environments
Mac arm64 26.7.5, Node 22.23.1. Root cwd. I = evidence/implementation/january; E = evidence/api-e2e.
## Broader validation decision
**Required**. After repository checks R1/OTH and device evidence R2, scores (in scorecard order): 75/90/90/95/90/90/75 = 86.4%. Missing paired phone guards, message wire check, Stop ACK and production layout. Run MSP-836-1…5 on real production build, not a component fixture, retaining per-case measurements. No desktop shell change.

## Cases
|ID|AC|Surface, command and env|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|R1|001–006,009,011–014,017|IR-001 IMP-01–04 exact commands and paths in I logs, 95e30af6fe builds, 462ed975db Nuxt, cc1473d258 corrected files and gates|Pass|I/IMP-01-nuxt.log: 238 files untouched + 17 green after two fixture fixes, incl. 14 fold, 14 monitor, 10 buttons, 24 feed, 10 height, 32 MobileDesktopViewer and 4 restore; IMP-02-typechecks.log both PASS; IMP-03-{scope,guards,server-units}.log diff exit 0, 116 script and 185 server tests; IMP-04-builds.log exit 0|Reused, not counting failed Org rejection and layout shared Pinia fixtures as passing before correction. git diff --name-only 95e30af6fe b36f784b30: only three specs, all rechecked, and ticket files|
|R2|004/005/009/012/016/017|I/IMP-08-preview-steps.md: Gboard adb taps API 35 Chrome 124, app WebView 159; IMP-07-ios.log XCTest iPhone 17 Pro 26.1 WKWebView|Pass|IMP-08-android.log five PASS, viewport heights with keyboard 474 and 529 vs 786 and 841, gap 0, top ~142 reading, first-tap vs after-back, card-keyboard buttons false; IMP-07-ios.log TEST SUCCEEDED, IMP-07-keyboard.png and IMP-07-draft.png|Reused builds at 95e30af6fe, XCTest 462ed975db, same production. iOS pan per Product|
|MSP-836-3 (skill only)|003,006|Production /mobile; no skillTagging prop|Not Tested|MobileRunTargetView.vue:30–43 vs AgentEventMonitor.phoneFold.spec.ts:120–147|No supported phone tag trigger; DEC-011 accepts this part as untested|
|OTH|others|Clean HOME, commands with each step in log|Pass|E/OTH.log core 4, integration 1, native 2, order 85, NATIVE_VIDEO_NODE_READY and stopping true|Harness as defined including any expected failures; video fixture readiness only, no playback claim|
|BUILD|all phone|pnpm -C autobyteus-web build:mobile-web on 4fdab77827|Pass|E/BUILD.log exit=0|Production, not demo|
|MSP-836-1|001/002/003|A paired production touch (command in log)|Pass|E/MSP-836-1-A.log: foldedOn, corner and reclaimed|see run notes|
|MSP-836-2|002|A paired production touch (command in log)|Pass|E/MSP-836-2-A.log: Tuesday and open|see run notes|
|MSP-836-3|003/006/013|A paired production touch (command in log)|Pass|E/MSP-836-3-A.log: elapsed, sends and sameFieldFocused|see run notes|
|MSP-836-4|005|A paired production touch (command in log)|Pass|E/MSP-836-4-A.log: stops, busy and ack|see run notes|
|MSP-836-5|015/017|A paired production touch (command in log)|Fail|E/MSP-836-5-A.log: error|see run notes|
|MSP-836-5|015/017|B paired production touch (command in log)|Pass|E/MSP-836-5-B.log: gap, corner and reading vs resumed|see run notes|
|GATE|all|27fb8d640a exact commands in E/GATE.log|Pass|5 tests, 3841 test files, licensing consistent, hygiene passed, no new reciprocal folder pair, both typechecks PASS, production errors 0|Test baselines unchanged 84/711. Post-commit secret gate recorded in handoff|

### Run notes, dependencies and evidence
- Project commands run at repository root; OTH/BUILD/MSP/GATE via env -i with PATH, TMPDIR, resolved private HOME and COREPACK_HOME pointing to installed pnpm cache. No keys, no user system or paid models. One build/probe at a time. E logs are command/result excerpts, not raw traffic. New server build via integration prepare (b36f784b30; only docs and test modules changed since). No merge. No release-input trigger.
- A = 4fdab77827, B = 27fb8d640a, Chrome 159.0.8154.113 en-US touch 2×, paired through Phone Access to actual alpha, beta peer, temporary ports and roots. Per-case fresh contexts. Scripted AGY on a real node, not inference. Production served from dist-mobile/public. No IME in this Chrome harness; use R2 for that. CSS sizes check rem scaling and clearance, not subpixel rounding.
- MSP-836-1 at 412×915 then 915×412: press 650 ms, selection (mouse drag if headless did not select), tap clears without folding; touch swipe actually moves feed, no fold. Plain taps on prose/code/space/table fold, field returns; 129 px reclaimed, icon 44×44, right 12, bottom 16. E/MSP-836-1-{portrait,landscape}.png.
- MSP-836-2: real request_user_action in history; question and choice taps, selected Tuesday and box visible (E/MSP-836-2-choice.png).
- MSP-836-3: through file input and real draft, 98 ms for two touches; same field focused, 0 outgoing SEND_MESSAGE frames and filename still visible (E/MSP-836-3-{draft,restored}.png).
- MSP-836-4: working turn held by AGY until Stop as for a long task. Open Send with draft, folded Stop even with draft (8 px gap). 800 ms downlink delay to see pending disabled busy state; real node acknowledged one interrupt, button disappeared, draft retained. E/MSP-836-4-{working,draft,stopping,stopped}.png.
- MSP-836-5 A failed in my wait for the Jump button (E/MSP-836-5-A-failure.png). It appears only for unseen activity or loaded earlier pages, neither present (AgentConversationFeed.vue:159); scrolling immediately after fold had also not established a reading position. 27fb8d640a changes only this case to wait for latest after fold and scroll by wheel, checking actual gap before unfolding. B reruns 5 alone. Largest at 360×780: icon 54.34 px, last content clears it by 17.52 px, gap 0 on open and growth. Reading top 538→538. E/MSP-836-5-{largest,reading}.png.
- Ticket cycles at 27fb8d640a vs merge base b48cd48868, origin/personal 02fd3a1d79: accept depth 2 and depth 3 findings. Both show same two edges inside unchanged groups: fold imports keyboard measure (Vue) and field classifier (leaf), with neither importing back. Zero new reciprocal pairs. Run integrated gate after refresh.

## Acceptance-Criteria Proof
All implementation criteria critical. MSP column uses last digit, e.g. 3 = MSP-836-3.
|AC|Cases|Outcome|
|---|---|---|
|001|R1, 1|Proven both orientations|
|002|R1, 1, 2|Proven controls, redraw, selection and gestures|
|003|R1, 1, 3|Proven text, file and focus; optional skill component proven, production skill Accepted Unverified Risk DEC-011|
|004|R2|Proven in both Android surfaces, including Back|
|005|R1, R2, 4|Proven with and without draft, pending and finish|
|006|R1, 3, 4|Proven for all inputs via component; production skill Accepted Unverified Risk DEC-011|
|009|R1, R2|Proven form unchanged; desktop/iPad, viewer keyboard and viewport restore|
|011|R1|Proven with real voice getter, three simulated phases. No speech claim|
|012|R1, R2|Proven hide until keyboard gone including blur|
|013|3|Proven double tap|
|014|R1|Proven notice and run change, absence gates|
|015|5 B|Proven at Largest|
|016|R2|Simulator proven; physical iPhone Only The User Can Check DEC-007. No physical iPhone for team; demo WKWebView showed keyboard and typed Review. Founder verifies on beta|
|017|R1, R2, 5 B|Proven pinned vs reader, app and Chrome headers; iOS layout exception|
|018/019|Delivery / Solution Designer|Not Proven here; post-merge obligations, not pre-merge tests|

Requested AC-003 evidence decision 2027-01-01. SR-012 DEC-011 covers AC-003/006: no production phone skill menu, no supported way to have a tag; component supplies the capability and proves retention. No injection or product change. No other accepted risk.

## Validation confidence scorecard
|Category|After repository|Final|Evidence, limitations and further check|
|---|---:|---:|---|
|Criteria|75|95|R1+R2 and 1–5 cover agreed proof; physical device left to founder|
|Changed boundary|90|95|Real build and touch; no native change. More handsets for variation|
|Integration|90|95|Paired upload, choice, wire ACK; AGY scripts content only. Live inference not relevant|
|Environment|95|95|Production touch plus Gboard and Simulator; hardware variation possible|
|Recovery and edges|90|95|Double tap, Back, swipe, busy and reset; notice and dictation by component rather than outage/mic|
|User surface|90|95|Actual placement, focus and last row measured. No screen-reader audio test|
|Durable coverage|75|95|Five new journeys and mounted cases; native IME proof is separate, not permanent automation|
Mean 86.4% → 95%. Required broader validation complete. No material unresolved in-scope gap.

## Compatibility and durable changes
No legacy-only path, compatibility tests or persisted-data transition. No renderer behavior change outside phone; no shell testing or user app interaction. This round **added** autobyteus-web/tests/e2e/phone/mobile-composer-fold-cases.mjs and **updated** autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs for 1–5; no moves/removals. No proportional review required. Unit changes in IR-001.

## Cleanup
A and B: frontendExited true, serversLeft 0, rootRemoved true. Closed contexts; OTH fixture stopped via control endpoint. Removed private home, roots, scratch logs, fixture pairing file and two generated integration-preparation dist directories. Three existing untracked SDK dist directories left unstaged. No base refresh, push, merge, dispatch or release.

## Latest authoritative result
**Pass, 95%**, API-REV-001, direct to Delivery Engineer. AC-016 hardware check DEC-007 and DEC-011 optional skill state as above. REQ-REL-001: after validation and merge, one beta per RELEASE.md including Android, TestFlight upload and server image (a beta already containing this change counts); no stable or store review. Solution Designer tells founder version and how to try it.

## API-REV-002 — one-tap fold, 2027-01-01
Small / Low direct. Root cwd phone-fold-one-tap-836, personal base d8564b8bde, daacd60c3e (production 40bb835e09). I2 = evidence/implementation/one-tap; E2 = evidence/api-e2e/one-tap. Mac arm64 26.7.5, Node 22.23.1. Previous evidence paths retained under round 1. No previous failure outstanding.

### Cases
|ID|AC|Command or steps / environment|Result|Evidence and look for / reuse basis|
|---|---|---|---|---|
|R1|001–006,009,011–014,017|Reused IMP-09: pnpm -C autobyteus-web test:nuxt usePhoneComposerFold.spec.ts AgentEventMonitor.phoneFold.spec.ts PhoneFoldedComposer.spec.ts useKeyboardHeight.spec.ts AgentConversationFeed.spec.ts --run --maxWorkers=1|Pass|I2/IMP-09-gesture.log: de55aea067 plus new spec failed both field types and lost-focus path; 40bb835e09 17 owner, 14 monitor, 10 buttons, 10 height and 24 feed passed. R1 prior desktop and viewer checks unchanged; no old keyboard assertion reused.|
|OTH|others|Reused IMP-10 others.log and readers.log commands in I2/IMP-10-gates.log (Nuxt single worker, server vitest --no-watch, clean HOME for readers), plus prior OTH commands|Pass|18 web + 33 server reader tests current at 40bb835e09. Prior OTH.log and R1 script/server lines above for non-intersecting tests. No input/order or backend behavior changed by the gesture.|
|BUILD|phone|Reused IMP-11 server JS emit after typecheck, assets + identity and nice -n 16 pnpm -C autobyteus-web build:mobile-web; Android debug build|Pass|I2/IMP-11-builds.log: no demo code, exits 0, same dist inputs on disk. No non-ticket changes after 40bb835e09.|
|R2|004/012/016/017|Reused IMP-12-steps.md: Pixel 6 API 35 emulator, Gboard, app WebView 124 and Chrome 124 (adb + CDP); I2/IMP-13-ios.log xcodebuild iPhone 17 Pro iOS 26.1 Simulator, paired WKWebView|Pass on rendered behavior|I2/IMP-12-android.log four PASS; IMP-13-ios.log one/repeat/kept, card-one/back and screenshots with those names. Keyboard + “Review” → one touch → no keyboard, clear last line and dotted icon. “Library” retained with no false dot. First scratch start stalled; ios2 exited 65 (absolute frame and wrong field locator), **not** a green XCTest. TextView request retest exit 0. See OBS for position. a898bf03f1 docs only.|
|OBS|004/012/017|python3 verify.py tickets/in-progress/phone-fold-composer-836/evidence/implementation/one-tap (script in log); inspect I2/IMP-13-{keyboard,one,reading,reading-keyboard,card-keyboard,card-one}.png against logged taps|Pass|E2/OBS.log: both Android gap 1 through resizes, top 229.714 unchanged, Back and repeat states equal after fold. Three iOS byte pairs equal; AX Chapter 17 and icon both shift −62 pt, relative displacement 0. No rendered jump or bad corner. Not a new live device run.|

### Confidence after repository checks and broader validation decision
Criteria 90 (paired guard and stop regression outstanding), directness 95 (red/green plus IMEs), integration 90 (node pairing, not yet wire and file), environment 95 (production in emulator and Simulator, not hardware), recovery 90 (repeated and Back, double tap with attachment not refreshed), user surface 90 (need Largest and touch controls), durable quality 95 (new regression and existing phone journeys). Mean 92.1%. **Required:** run MSP-836-1…5 on rebuilt /mobile via disposable paired nodes to close these gaps. Not another simulated keyboard; OS evidence already current. No Electron change.

### Cases continued
|ID|AC|Command or steps / environment|Result|Evidence and look for / reuse basis|
|---|---|---|---|---|
|MSP-836-1|001/002/003|C, clean HOME, Chrome mobile; exact command in log|Pass|E2/MSP-836-1-C.log: foldedOn, reclaimed, corner|
|MSP-836-2|002|C, clean HOME, Chrome mobile; exact command in log|Pass|E2/MSP-836-2-C.log: Tuesday, open|
|MSP-836-3|003/006/013|C, clean HOME, Chrome mobile; exact command in log|Pass|E2/MSP-836-3-C.log: elapsed, sends, sameFieldFocused|
|MSP-836-4|005|C, clean HOME, Chrome mobile; exact command in log|Pass|E2/MSP-836-4-C.log: stops, busy, ack|
|MSP-836-5|015/017|C, clean HOME, Chrome mobile; exact command in log|Pass|E2/MSP-836-5-C.log: gap, corner, reading vs resumed|
|MSP-836-3 (skill only)|003/006|No reachable tag writer on /mobile|Not Tested|DEC-011 unchanged; R1 component proof only.|

C = 2027-01-01 on daacd60c3e. env -i PATH="$PATH" HOME=<resolved private temp>/home TMPDIR="$TMPDIR" COREPACK_HOME="$HOME/.cache/node/corepack" and the pnpm command in each case log, one probe, fresh output, no provider. Real paired Chrome touch against the production mobile UI, disposable Alpha/Beta nodes and scripted replies, no OS keyboard in C. Case logs are excerpts from mobile-shell-probe.json, not network captures. Same header for E2/MSP-836-{1-landscape,3-restored,4-stopping,5-largest}.png respectively: table corner, focused file draft, pending spinner beside dot, clear last line. Choice assertion checks aria-checked, not animation color. Exit 0; unknownBrowserErrors 0; frontendExited true, serversLeft 0, rootRemoved true. No private-network transport exercised (long temp path, optional caller socket unavailable); no reliance on it for the paired phone path.

### Cases continued — gates
|ID|AC|Command or steps / environment|Result|Evidence and look for / reuse basis|
|---|---|---|---|---|
|GATE|all|Clean e163dc2788: pnpm check:module-cycles --ticket; pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; git diff --check d8564b8bde..HEAD|Pass|E2/GATE.log ticket target origin/personal and base d8564b8bde, 0 new pairs, review no finding, 3,841 tests in 83 groups and exits 0. I2/IMP-10-gates.log web/server production 0, test baselines 84/711, guards pass; IMP-14-scope.log three web paths only. No test ID change since round 1 GATE; no new TS, codegen or contract trigger since IMP-10. Postcommit secret gate recorded at handoff.|

### Acceptance-Criteria Proof — SR-013
Numbers 1–5 below mean MSP-836-1…5, run C. Consult the corresponding Cases rows for the result files. This replaces round 1's AC-004 outcome; it does not retroactively fail the earlier approved rule.

|AC|Cases|Outcome|
|---|---|---|
|004|R1, R2, OBS|Proven: one outside tap from either field blurs and folds; retained draft dot, repeated tap inert, Back alone does not fold, after Back one tap folds. Android restored 312 px of IME space, 44 px button ~12 right/16 bottom; iOS rendered icon below “Report complete.”, draft visible on reopen. Both kept the request answer.|
|017|R1, R2, OBS, 5|Proven: Android header y 3.62, feed 337→466→778 app / 281→410→722 Chrome; reader unchanged, iOS rendered pair identical after allowed keyboard pan. C latest gap 0 even after growth; reading top 538→538.|
|001,002|R1, 1, 2|Proven: 129 px reclaimed; both orientations; guarded selection, gestures and request choice leave box open.|
|003,006|R1, R2, 3, 4|Proven: file and text survive with focus; real empty card case has no false dot, simulated skill state and spoken names covered. Production skill part Accepted Unverified Risk DEC-011, no phone writer.|
|005|R1, 4|Proven: pending Stop and one accepted interrupt, draft intact.|
|009|R1, GATE|Proven: no form or viewport diff. Desktop/iPad exclusion and prior viewer checks stand.|
|011|R1|Proven: dictating veto across simulated phases and focused field loses focus without folding. No microphone change.|
|012|R1, R2, OBS|Proven: folded request hides controls until keyboard gone. Android icon 44→0→44, retained answer; iOS final pair equal.|
|013|3|Proven: 99 ms double tap, 0 sends, same field focused.|
|014|R1|Proven: notice, run switch and absent-composer gates.|
|015|5|Proven: Largest clearance 17.52 px.|
|016|R2|Proven in Simulator (IMP-13 reading-keyboard and prior IMP-07 typing). Physical iPhone Only The User Can Check DEC-007; no physical phone available here.|
|018,019|Delivery / Solution Designer|Pending by design. REQ-REL-002 requires one qualifying beta after merge and telling founder how to try; not claimed validated here.|

### Final confidence and result
|Category|Final|Support and remaining limit|
|---|---:|---|
|Requirements|95%|All team-verifiable product criteria proven. More OS versions would widen coverage.|
|Directness|95%|Regression distinguishes both rules; paired native keyboards, not just focus. Additional IMEs could vary.|
|Integration|95%|Real pairing, upload and interrupt ACK with scripted turns. Live inference not part of tap handling.|
|Environment|95%|Actual production mobile bundle in paired hosts and fresh Chrome; no release-build claim.|
|Edges / recovery|95%|Early blur, Back, repeat, card, double tap, busy stop and failure notice; dictation phases simulated.|
|User surface|95%|Both hosts, orientations, Largest and measurable scroll retention. No desktop shell change.|
|Durable coverage|95%|17 gesture expectations/tests plus monitor and five real journeys. OS keyboard transitions still require device checks on future changes.|

Mean 95%, no material remaining risk. Broader validation Required and completed. Accepted/user-only parts excluded under DEC-011/007. No new failure or follow-up. Private temporary home, raw logs and outputs removed after receipt and excerpts. Left generated SDK dist inputs untracked. No merge, push or release.

**API-REV-002 Pass — 95%.** Small / Low. Test review Not Required — direct low-risk route. This round only IR-002 changed autobyteus-web/composables/mobile/__tests__/usePhoneComposerFold.spec.ts (40bb835e09); no API/E2E durable test edits, moves or deletions. Next: Delivery Engineer, one beta including the change, no duplicate, stable release or store review.
