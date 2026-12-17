# Progress 876 — 17 Dec 2026 CET
|Time|Case|Step|Result|Detail|
|---|---|---|---|---|
|14:00:35|API-01|Started|–|Reuse checks|
|14:00:35|API-01|Completed|Pass|IMP-01..09|
|14:00:35|API-02|Started|–|Probe edits, repository checks|
|14:03:03|API-04|Started|–|DEC-003 push-only branch 7240b7cb, exact recipe and unmodified launcher|
|14:04:06|API-04|Checkpoint|–|50059200081 harness assertion rejected optional language present in baseline response. Preserve C-3, rerun with optional language allowed.|
|14:04:08|API-02|Completed|Pass|Both gates baseline, cycles clean, catalog OK|
|14:04:08|API-03|Started|–|Fresh MLX at package pin|
|14:06:39|API-03|Completed|Fail|MLX 37/44 speech; 19/19 empty; 7 failures including 30s quiet lead-in|
|14:06:39|API-03b|Started|–|Compare returned segments vs gate and language for affected IDs, without text|
|14:07:21|API-03b|Completed|Pass (diagnostic)|Reproduced 7 misses; 4 correct raw segments discarded. No adjustment.|
|14:07:44|API-07a|Started|–|Validate signed activation probe change and 16/48 kHz intersection during Linux run|
|14:10:37|API-07a|Completed|Pass|signed package actual activation, desktop and phone 48/16 kHz, health and refusal|
|14:10:37|API-07b|Started|–|Chrome packaged UI with derived patch versions and real candidate|
|14:11:30|API-07b|Checkpoint|–|Probe helper is boolean, not assert.match. Fixed; build succeeded, reuse it.|
|14:16:53|API-04|Completed|Fail|38/44 speech; 19/19 empty. Linux 6 short replies missed|
|14:16:53|API-04b|Started|–|DEC-003 replay the 6 failed Linux labels with segment observer|
|14:17:41|API-04b|Completed|Pass (diagnostic)|50061817760 five raw matches discarded, one wrong before the filter.|
|14:19:22|API-04|Cleanup|Pass|All three test runs and leased throwaway branch deleted and verified.|
|14:20:00|API-07b|Checkpoint|–|10/11. U1 Stop Test still active at timeout; no transcription result while recording. Explicit named keyboard Stop; rerun just U1 with R1–3 setup.|
|14:22:28|API-07b|Completed|Pass after harness fix|U1 focused rerun passed with one worker. Other ten passed previously.|
|14:22:28|API-05a|Started|–|Keyed non-loopback runtime metadata|
|14:22:55|API-05a|Completed|Pass|HTTP 200 ×3, exact fields, private IP redacted, stdin closed, process exited.|
|14:23:03|API-02b|Started|–|Final JS-only controls|
|14:23:37|API-02b|Completed|Pass|JS syntax, catalog, ticket cycles unchanged|
|14:24:37|Round|Cleanup|Done|Services and runner stopped; private roots, test outputs and detached tree removed. API-05/06 Next Round after design correction.|
|15:54:38|API-01|Started|–|API-REV-002 re-entry CRR-003|
|15:54:38|API-01|Completed|Pass|Reused IMP-06/07/09 and 10–16; W unchanged, API-02/02b stand|
|15:55:02|API-04|Started|–|DEC-003 hosted 65 WAVs, six failed labels first|
|15:55:12|API-03|Started|–|Fresh MLX 65 WAVs, seven failed labels first|
|15:57:42|API-03|Completed|Fail pending origin|7 prior fixed, 45/46 speech, 19/19 empty; varied 565 vs 544 normalized.|
|15:57:42|API-03b|Started|–|Locate 21 extra characters by count and position only vs SR-008 long.py occurrence check.|
|15:58:18|API-03b|Completed|Pass (diagnostic)|All six sentences occur twice; 21-character suffix of sentence 7 appears twice across the window.|
|15:58:18|API-04|Completed|Fail|50081528662 6 previous misses fixed, 45/46; varied got 565 vs 544 too. 19/19 empty.|
|15:58:18|API-04b|Started|–|Repeat only the varied take with the segment observer.|
|15:58:31|API-05|Started|–|Independent Update and pairing setup; W server build.|
|16:00:27|API-04b|Completed|Pass (diagnostic)|Same exact 21-character repeated suffix and two occurrences of each complete sentence. Runs and branch deleted and verified.|
|16:01:09|API-06|Started|–|Frontend SDK built. Isolated /mobile build, then native test build.|
|16:04:47|API-05|Completed|Pass|Existing prepared test node upgraded, retained sharing, venv identity, model weights; second node Ready.|
|16:06:53|API-06|Checkpoint|–|Browser pair prompt inapplicable: Android automatic pairing DS-005/DEC-007. Observed one row; continue on current device.|
|16:07:23|API-06|Checkpoint|–|No capture attempted. Launch credential setup OK. WARN hides 200 requests; restart fixture with WebView resource timing counts, already paired.|
|16:08:40|API-06|Checkpoint|–|Cap ended INTERRUPTED, zero POSTs. First matching notice still from one-sample case. Guard against pre-existing stacked toast before accelerated limit, recheck cap plus retry.|
|16:10:02|API-06|Completed|Pass|9 uploads matched beta logs. No uploads at zero stop or cap. OK (1 test); paired test and processes cleaned up.|
|16:10:02|API-07a|Started|–|Real signed activation, new detector 16/48 kHz and endpoint behavior.|
|16:13:08|API-07a|Completed|Pass|1/1 164.6s signed activation, desktop and iPhone-format, endpoint failure recovery|
|16:13:08|API-07b|Started|–|Chrome real package targeted R1–4, U1/U2, E1|
|16:16:03|API-07b|Completed|Pass|R1–4, U1/U2, E1 7/7|
|16:16:18|API-REV-002|Cleanup|Done|Both runner IDs and ref gone; nodes, owned AVD, test fixtures and generated outputs removed. Restored prior web dist.|
|17:52:12|API-01|Started|–|API-REV-003 re-entry, CRR-005|
|17:52:12|API-01|Completed|Pass|IMP-17–20, detector reference, median 25.84 ms, packaging and app control reuse|
|17:52:46|API-04|Started|–|DEC-003 hosted 67 clips, previous F-876-03 first|
|17:52:54|API-03|Started|–|Mac 67 clips, previous F-876-03 first|
|17:54:39|API-08|Checkpoint|Not Tested yet|DEC-001 preflight: attached phone SDK 37, original beta intact, separate ID absent. Mac built-in speakers muted volume 0. Need quiet, unlocked phone near Mac and local volume restored by user before physical capture.|
|17:55:46|API-03|Completed|Pass|67/67. 50.82s 544/544, 36.42s 544/544 and 45.69s 681/681. Spacing checks.|
|17:55:49|API-05|Started|–|Current R candidate through shared node, production web and test apps|
|17:56:29|API-04|Completed|Pass|67/67. Run 50106522045 and branch deleted and verified. SD holds >26s provisional for SR-011 on both platforms.|
|17:57:11|API-05|Checkpoint|–|Server built. Load 25.68 then 30.04; no heavy starts. Staged app-only USB and two-node harness.|
|17:59:30|API-06|Started|–|Build production mobile assets, fresh AVD app plus disposable instrumentation|
|18:01:22|API-08|Checkpoint|–|Prepared only. Offline 1-worker APK build passed, aapt confirmed both .probe876 IDs and target. No installation or capture.|
|18:01:53|API-06|Checkpoint|–|Frontend SDK, production mobile static build (no demo), isolated emulator debug + androidTest APK offline build 64 tasks passed.|
|18:04:09|API-05|Completed|Pass|Both test nodes ready with signed candidate, fresh settings, model on beta only; installed module digests match.|
|18:06:39|API-06|Checkpoint|–|Pre-pairing setup: emulator failed to reach 10.0.2.2. WebView ERR_ADDRESS_UNREACHABLE; same on toybox nc, no route. Test-owned AVD only: use eth0 rather than synthetic WLAN.|
|18:08:21|API-06/05a|Completed|Pass|HTTP 200 on eth0; fresh pair, all 5 through WebView matched beta metadata. Instrumentation OK (1 test), AVD and nodes stopped, worker count 0, root deleted.|
|18:08:32|API-07a|Checkpoint|–|Two other Python processes. Preparing signed caller checks.|
|18:09:39|API-07a|Started|–|Real signed W activation, X f3ae3460da R d58bb5e560, including 16/48kHz callers.|
|18:11:25|API-07a|Checkpoint|–|Real signed catalog, package and runtime fetched; denied phone settings mutation (expected).|
|18:12:55|API-07a|Completed|Pass|1/1 176564 ms.|
|18:12:56|API-07b|Started|–|Chrome R1–4 with real pinned signed candidate and synthetic device.|
|18:15:21|API-07b|Completed|Pass|R1–4 4/4, no browser errors, cleanup verified.|
|18:16:46|API-08|Checkpoint|Not Tested|Awaiting DEC-001 playback setup from SD. No physical install or recording. Retained isolated dormant build only; no active servers or devices of ours.|
|18:16:46|API-REV-003|Checkpoint|Blocked|All independent checks complete. SR-011 pending reviewed build for long-take retest; staged comparison self-check only. Production web dist restored, test dist outputs parked privately.|
|18:27:02|API-01/02|Started|–|Resume on CRR-006, R 58e69f0848.|
|18:27:02|API-01/02|Completed|Pass|Reused IMP-21–23; exact restart 561→544, 42 tests with dependencies, four bundle checks.|
|18:27:08|API-04|Started|–|DEC-003 hosted Linux SR-011 alignment 21 reference + 69 cases.|
|18:27:13|API-03|Started|–|Fresh arm64 package same 90 requests, no transcript logs.|
|18:29:03|API-03/04|Checkpoint|–|Mac fresh prepare. DEC-003 Linux hosted run 50113884676 in progress.|
|18:29:32|API-03|Checkpoint|Investigating|Exact restart and F-876-03 pass. 68/69: Chinese 146/146, first offset 5, punctuation 12. Check normalization vs content.|
|18:30:52|API-04|Checkpoint|Investigating|Same 68/69. Preserve first-run nonzero, compare both isolated and long to SR-011 committed Mandarin reference. Both English regressions pass.|
|18:31:49|API-03|Completed|Pass with model substitutions|Both English regressions exact, all 19 controls. Chinese long exactly SR-011; one differing character each isolated c1 and c6 vs long, c1 only at native level. 12 punctuation marks, no insertions or deletions.|
|18:31:49|API-04|Checkpoint|–|Repeat only additional Mandarin diagnostic on Linux; fixed reference plus two standalone sets, same model and samples.|
|18:32:12|API-05/07c|Started|–|SR-011 reviewed R, paired phone and owner N-2 long caller intersection on signed real test nodes.|
|18:33:48|API-04|Completed|Pass with model substitutions|Same as API-03. Both DEC-003 runs + branch deleted and verified. Supplemental Chinese offsets and punctuation identical.|
|18:35:06|API-05/07c|Completed|Pass|112/112 in both paths; beta models, 2 transcribed; workers 0, root removed.|
|18:36:07|API-REV-003|Checkpoint|Blocked|SR-011 and client checks complete. Both DEC-003 runs and branch removed. No active servers or APK installation. Only API-08 pending quiet setup.|
|19:01:47|API-08|Started|–|DEC-001 confirmed via Solution Designer. Mac internal speakers volume 0 muted; restore after. Side-by-side app only. Fresh 58e69f0848 signed nodes.|
|19:02:40|API-08|Checkpoint|–|First USB install refused INSTALL_FAILED_USER_RESTRICTED (canceled); waiting for explicit confirmation before retry. No capture.|
|19:06:29|API-08|Checkpoint|Not Tested|Node readiness verified then stopped. USB approval pending, no recording, sound unchanged. Test IDs absent. Restored W prior outputs.|
|19:22:03|API-08|Started|–|Founder explicitly approved USB retry. Same guarded transport and side-by-side APKs.|
|19:22:37|API-08|Checkpoint|–|Both USB installs succeeded. Correct instrumentation target. Xiaomi denies shell runtime permission grant. Opened only test app settings for explicit owner approval.|
|19:28:25|API-08|Checkpoint|–|DEC-001 SD decision: await permission through final checks; if not granted by then uninstall and defer device portion to founder after release.|
|19:28:53|API-08|Completed|Not Tested|Android permission absent at final check. Option b per SD. Uninstalled both temporary APKs, verified absent; owner beta unchanged, no sound change, no capture. Mapping removed, no workers.|
|19:29:44|API-REV-003|Completed|Pass|96.1%, DEC-001 option b: physical only deferred by SD. All test artifacts outside ticket removed, no services active. Proportional review requested.|
