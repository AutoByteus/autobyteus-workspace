# API/E2E Test Progress
Round 1; planned cases per investigation, results in api-e2e-execution-coverage-report.md. Local clock.
|Time|Case|Event|Result|Note|
|---|---|---|---|---|
|13:45|API-08a|Completed|Not Tested|Discovery: physical routing; evidence decision requested|
|13:46:08|API-01|Started|-|check IMP evidence|
|13:46:30|API-01|Completed|Pass|reuse validated|
|13:47:43|API-07|Started|-|preflight gRPC availability|
|13:51:00|API-07|Checkpoint|-|gRPC crashed emulator twice, need DEC-012 seam|
|13:51:55|API-02|Started|-|test:e2e:composer-voice-lifetime --output-dir /private/tmp/api848.lV7VN2/life|
|13:52:40|API-02|Completed|Pass|B-001..007 all Pass incl B-006 late transcript; dev port closed|
|13:52:47|API-06|Started|-|catalog license hygiene|
|13:52:59|API-06|Checkpoint|-|catalog hygiene licensing done; cycles follow on clean tree|
|13:52:59|API-03|Started|-|test:e2e:projects --voice-input --skip-server-build --output-dir=/private/tmp/api848.lV7VN2/project|
|13:55:06|API-03|Completed|Pass|17 Projects and B-001..006 Pass; samples, tracks ended; 3 ports released|
|13:57:18|API-06|Checkpoint|-|f8c43aa716 native refresh; repeat cheap gates including cycles on a88afd6341|
|13:57:48|API-06|Completed|Pass|3633 tests; 4 exit 0. Both depth-2/3 existing groups unchanged; retain type-only transcription shape and reuse existing auth and resume owners.|
|13:58:11|API-04|Started|-|test:e2e:background-contention --output-dir=/private/tmp/api848.lV7VN2/bg|
|13:59:25|API-04|Completed|Pass|BG-BROWSER-006A/B Pass; recording p95 and windows; failures empty|
|14:01:32|API-05|Started|-|Production build not yet started: TESTING.md host load ceiling, 1-minute load >100. Prepared temporary hosted and instrumentation fixtures.|
|14:03:52|API-06|Started|-|5f48dfda01 drain, final commit-scope gates|
|14:04:09|API-06|Completed|Pass|same findings after converter update, gates 4 exit 0|
|14:04:28|API-01|Started|-|check IR-004 receipts|
|14:04:40|API-01|Completed|Pass|IR-004 24 Android, 5 hosted iOS, tail drained|
|14:06:59|API-05|Checkpoint|-|request safe window for heavy execution|
|14:08:31|API-05|Checkpoint|-|PM reserved 14:15–15:20 CET priority slot; no waiver; no process running.|
|14:15:23|API-05|Checkpoint|-|slot start 37.16; no heavy run|
|14:16:02|API-08b|Started|-|macOS single-file fixture preflight|
|14:16:25|API-08b|Completed|Pass|130 blocks, 83244 expected 83244 complete true nonzero true; not device proof|
|14:19:54|API-10|Started|-|Demo web build|
|14:20:36|API-10|Checkpoint|-|Demo web assets, 277 ops|
|14:20:36|API-05|Checkpoint|-|load 12.83; production phone bundle|
|14:20:42|API-08|Started|-|Create separate idle simulator|
|14:21:09|API-05|Started|-|test:e2e:mobile-shell --cases=MSP-848-1 --output-dir=/private/tmp/api848.lV7VN2/msp|
|14:22:19|API-05|Completed|Pass|MSP-848-1 Pass. 44x44; 64/120 padding; distinct Stop labels, zero unknown errors. API-05-ready.png, API-05-recording.png.|
|14:22:19|API-07|Checkpoint|-|compile temporary instrumentation single worker|
|14:22:56|API-07|Checkpoint|-|changed temporary test property to private (internal coordinator visibility); no application change|
|14:27:57|API-07|Checkpoint|-|isolated single-file Kotlin typecheck passed after correction; app restart at 14:27, no background task to restart|
|14:31:02|API-08|Checkpoint|-|Isolated single-file Swift fixture typecheck passed after restart. Still need app integration.|
|14:33:37|API-07|Checkpoint|-|Narrow harness review: javap confirms factory seam in MainActivity; test injector now uses it, no synthetic shell callback wiring.|
|14:35:37|API-07|Checkpoint|-|Rebuild instrumentation after refinement|
|14:35:58|API-07|Checkpoint|-|19.12: APK and androidTest assembly passed|
|14:35:58|API-09|Started|-|Isolated node for Android|
|14:36:17|API-09|Checkpoint|-|Signed catalog notInstalled, test node on loopback; emulator boot 16.18.|
|14:38:24|API-09|Checkpoint|-|App ready on retry after early AVD networking + harness timeout. Uninstalled node: Fact Checker Send alone.|
|14:38:55|API-09|Checkpoint|-|Delivery Team no button before install; Delivery Org while installing no button; background via Home, visibility hidden.|
|14:39:34|API-09|Checkpoint|-|Signed Voice Input installation ongoing; Android hidden with 4 availability requests and no transcription.|
|14:41:24|API-09|Checkpoint|-|App resumed after ready, button present. Dismiss and explicit deny give permission toast and no POST.|
|14:42:02|API-07|Completed|Pass|API-07-{agent,team,org}.png; spoken phrase follows prefix; each subsequently edited; 3 × N-2 status 200; API-07-grpc.log setup only.|
|14:42:54|API-09|Checkpoint|-|Loss, background, node list, native MediaPlayerActivity launch, Team to agent and late Stop: no fourth N-2. Draft values preserved.|
|14:44:36|API-09|Completed|Pass|API-09-*.png; Settings on both declines, restored availability, interrupt/switch no new N-2; messages and unchanged drafts. Busy mid-removal then 404 after removal.|
|14:45:10|API-09|Checkpoint|-|All UI checks finished before ActivityScenario.close threw on teardown. Manual evidence, not a green JUnit run. adb emu kill of confirmed AB848api, process exited 0; private avdmanager deletion confirmed.|
|14:45:46|API-08|Checkpoint|-|Hosted test target generated and checked; iPhone 17 private ID unbooted, no other simulator booted. Shared host, no window.|
|14:46:22|API-10a|Completed|Pass|277 compiled operations handled/listed; distinct demo and production, demo nil recorder. Not UI evidence.|
|14:47:08|API-08|Checkpoint|-|xcodebuild single job (no simulator conflict, 771 counted as one)|
|14:48:12|API-08|Checkpoint|-|19.37; iOS build-for-testing succeeded|
|14:49:18|API-08|Checkpoint|-|15.63; iOS Simulator booted after data migration; sim install succeeded; simctl privacy revoke microphone. Re-check gate before hosted run.|
|14:50:07|API-08c|Completed|Pass|Build, installed bundle and usage description, test proxy supplies exact production index. Not a hosted test execution.|
|14:51:41|API-08|Completed|Not Tested|Hosted run over load limit. API-08c proves build/install only; need WK → signed Voice Input → Team draft.|
|14:51:41|API-10|Completed|Not Tested|Same load gate. Need iOS foreground, permission, lifetime, media, node/target switch, failures and demo UI.|
|14:54:04|API-09|Checkpoint|-|Rule 9: AndroidX close on unmapped stage STARTED; driver resumed with different intent. Offline replay and private helper correction, API-09-close.log. No Android rerun.|
|14:54:04|API-08|Checkpoint|-|DEC-014 e266ce3823 arrived. Load 34.59–35.10 during narrow teardown diagnosis. Only run the remaining iOS journey when eligible.|
|14:55:34|API-09|Started|-|SD requires one rerun of shared Android journey with corrected MAIN/LAUNCHER foreground helper, separate from iOS. Prior evidence retained.|
|14:56:45|API-09|Checkpoint|-|Corrected foreground helper, retained both APKs, fresh unbooted AVD. Offline page checker verified on prior journal only. API-09-assertion-preflight.log. Rerun still required.|
|15:10:33|API-09|Checkpoint|-|Founder chose now despite observed load: Just run no worries. No build, single retained instrumentation, no concurrency with iOS, no changes to other processes.|
|15:12:14|API-09|Checkpoint|-|Corrected retained APK driver launched 15:11 on fresh Android 15 (WebView visible, synthetic audio, private test node 55450); availability absent; installer running; Home left page hidden.|
|15:14:59|API-07|Checkpoint|-|Corrected shared driver real signed Voice Input 3 × HTTP 200; three editable drafts again. No duplicate activity on return.|
|15:16:24|API-09-rerun|Completed|Pass|API-07/09 corrected same driver and same APKs; 284.194 s, OK (1 test); all 19 page checks passed, matched MAIN/LAUNCHER preserves one activity; no close exception.|
|15:16:34|API-08|Started|-|DEC-014 founder slot; Android exited before new simulator. Retained xctestrun, no rebuild.|
|15:17:34|API-10|Started|-|XCTest permission revoked in disposable simulator; single hosted test using retained xctestrun.|
|15:18:21|API-10|Checkpoint|-|Real WKWebView: automatic private pairing, absent and installing both Send only. Background on Team while installing.|
|15:19:56|API-10|Checkpoint|-|Visibility hidden→visible and new GET 200, Start appears in Team. simctl revoke permission: PERMISSION_DENIED toast Settings and zero N-2.|
|15:20:50|API-10|Checkpoint|-|simctl grant changed permission. tccd log explicitly terminates host 71795 at 15:19:56 due microphone change. Continue granted phase of same case in a new host process; not an app crash.|
|15:22:09|API-08-resumed|Completed|Pass|API-08-{team,org,agent}.png, 3 × N-2 HTTP 200 after Stop, TeamDraft appended then edited to EditedTeam still there on return.|
|15:22:45|API-10|Checkpoint|-|new then old, interruption, posted background, node list, media request, Team/agent/Team, actual Settings switch and late Stop. 3 × INTERRUPTED and 3 × BACKGROUND; N-2 unchanged.|
|15:24:51|API-10|Cleanup|Pass|TCC receipt recorded; granted host clean exit. CCFFC585-E6C8-4B42-A4DF-8182FCDA65AA shut down and deleted.|
|15:25:22|API-10-resumed|Completed|Pass|API-10-*.png; revoked phase TCC exit at grant, granted phase TEST EXECUTE SUCCEEDED, 223.955 s. 15:24:03 Back while transcribing, 200 reply discarded.|
|15:26:43|API-10|Checkpoint|-|Confirmed isolated data removed and 55450 closed, helper terminated, credential link/FIFO removed. No owned background process remaining.|
|15:27:24|API-10|Checkpoint|-|Combined result Pass 95.7%. Temporary test products and caches removed. No application source changes.|
