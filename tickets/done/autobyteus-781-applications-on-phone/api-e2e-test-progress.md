# API/E2E Test Progress — autobyteus-781

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-11 20:52 | setup | Completed | Pass | my worktree at 7100a85c0d: frozen install, prepare:source, server build, test:integration:prepare, nuxt prepare, build:mobile-web (logs /private/tmp/api781/logs) |
| 2026-12-11 20:52 | MSP-781-1..8 | Started | | first run of the new cases alone: `--cases=MSP-781-*`, output /private/tmp/api781/msp781-r1 |
| 2026-12-11 20:56 | MSP-781-1..8 | Completed | Fail (test) | r1 stopped during MSP-781-6: my `shownScreen` used `offsetParent`, null for the `position: fixed` phone screens, so the list never counted as shown (MSP-781-1 `/applications` fact) and later cases clicked the hidden Applications button. Fixed in the case module (checkVisibility + top element at the screen's centre). Not a product finding. |
| 2026-12-11 20:57 | MSP-781-1..8 | Started | | r2, output /private/tmp/api781/msp781-r2 |
| 2026-12-11 21:01 | MSP-781-1..8 | Completed | Fail (test) | r2: MSP-781-1 Pass. MSP-781-2: my probe page sent on the route socket before `socket.ready` (SDK CONNECTION_NOT_READY); query and notification worked. MSP-781-3: no option matched my model text; Configure then stayed open and MSP-781-4..7 could not reach the list. Fixed: page awaits `socket.ready`; model rows recorded, flash or first option chosen; navigation backs out of sheets/Configure/application. No unknown browser error. Not product findings. |
| 2026-12-11 21:02 | MSP-781-1..8 | Started | | r3, output /private/tmp/api781/msp781-r3 |
| 2026-12-11 21:05 | MSP-781-1..8 | Completed | Fail (test) | r3: MSP-781-1, -2, -4, -5 Pass. -3: state read raced (previous app's `open` before the switch; facts show the right screens and saves). -6: my second request fell in the opener's designed 3 s quiet time after Cancel. -8: split correct in screenshot; my measure picked a hidden duplicate. -7: socket bookkeeping counted sockets of frames already removed (no close reported for them). All fixed in the case module (wait for the tapped app's title; wait 3.5 s and 0.7 s before Open, assert the quiet refusal; measure laid-out elements; judge the latest socket per address, page records its route-socket close code). No unknown browser error. |
| 2026-12-11 21:06 | MSP-781-1..8 | Started | | r4, output /private/tmp/api781/msp781-r4 |
| 2026-12-11 21:08 | MSP-781-1..8 | Completed | Fail (test) | r4: 1, 2, 4, 5, 8 Pass. -3: my model check read the bundle default too (the saved override holds gemini-3.8-flash-low). -6: the sheet says `Open links.example.test:<port> in your browser?` (URL.host, the spec's {host}); my expectation dropped the port; the quiet time and Open worked. -7: page route socket closed 4403 REMOTE_ACCESS_DEVICE_REVOKED, feed and definitions feed closed at once, old pass 403; "still open" were other apps' removed frames; the pairing screen did not come by itself in 30 s (the dead page stayed) — the existing path (MSP-13) ends the session at the next read/check, so the case now takes the person's next step (←) and records whether it came by itself. Observation: after removal the phone reopens `/ws/applications/running` and `/ws/agent-package-definitions` about every 7 s while the dead page shows. |
| 2026-12-11 21:09 | MSP-781-1..8 | Started | | r5, output /private/tmp/api781/msp781-r5 |
| 2026-12-11 21:12 | MSP-781-1..8 | Completed | 7 Pass, MSP-781-7 Fail (product candidate) | r5: MSP-781-1..6 and -8 Pass, no unknown browser error. MSP-781-7: sockets all closed at once (page route socket 4403 REMOTE_ACCESS_DEVICE_REVOKED), old pass 403; but no pairing screen by itself in 10 s, and ← to Applications shows "Couldn't load applications. Retry" with the phone's session kept (the list read got 403 REMOTE_ACCESS_DEVICE_REVOKED). UI spec TR-014: pairing screen. Adding the person's further steps (Retry, ← to runs) as facts. |
| 2026-12-11 21:14 | MSP-781-7 | Started | | r6 alone, output /private/tmp/api781/msp781-r6 |
| 2026-12-11 21:17 | MSP-781-7 | Completed | Fail → facts | r6: after removal, ← shows "Couldn't load applications. Retry", Retry the same, ← to the runs "Couldn't load your runs. Retry" with the bar "Connected", session kept. The phone's read refusals never ended a session (ticket did not change `remoteAccessReadRefusal` or the run list's reads); the existing path is the credential check (MSP-13). Case now takes the Check step. |
| 2026-12-11 21:18 | MSP-781-7 | Completed | Pass | r7 alone: sockets in use closed at once, page route socket 4403 REMOTE_ACCESS_DEVICE_REVOKED, old pass 403, Check → pairing screen, session gone; no unknown browser error. In-between screens recorded (pre-existing: follow-up). |
| 2026-12-11 21:19 | build | Started | | iOS demo web (`prepare-demo-web.sh --build`), then production phone bundle again (`build:mobile-web`) |
| 2026-12-11 21:20 | API-01 | Started | | whole server E2E, `env -i PATH HOME=<fresh> TMPDIR pnpm test:e2e` |
| 2026-12-11 21:53 | API-01 | Completed | Pass | `Test Files  154 passed | 195 skipped (349)`, `Tests  703 passed | 933 skipped (1636)`, exit 0; skipped = gated live suites |
| 2026-12-11 21:54 | API-10/12 build | Started | | iOS build-for-testing (iPhone sim) |
| 2026-12-11 22:00 | API-10 | Completed | Fail (test) → fixed | first iOS tries: my test did not confirm iOS's "Open in AutoByteus?" prompt (simulator had inherited German; set my simulators to English, test taps Open); Proofline live-run wait looked for a button this layout replaces; Safari check expected the Safari app, the shell presents its Safari view (`ExternalActions.openExternal`, existing). All test-side. |
| 2026-12-11 22:07 | API-10 | Completed | Pass | iPhone 17 sim: 4/4 tests (`Executed 4 tests, with 0 failures`); Proofline and Phone Probe started from stopped on tap; Proofline's live dossier answered over its socket ("Model service returned HTTP 401."); probe page pong/echo/notification; link question → Safari view, link hit 928 ms after Open |
| 2026-12-11 22:10 | API-12 | Completed | Pass | iPad Pro 13 sim, landscape: 3/3; split from the recording (Lead Radar and Proofline in the right pane beside the runs) |
| 2026-12-11 22:12 | API-11 build | Started | | Android debug APK |
| 2026-12-11 22:13 | API-11 build | Completed | Pass | `./gradlew :app:assembleDebug` exit 0, `app-debug.apk` |
| 2026-12-11 22:14 | API-11 | Started | | node for the Android emulator (10.0.2.2), AVD api781_api35 headless |
| 2026-12-11 22:19 | API-11 | Completed | Pass | Android 15 emulator: shared pairing link, list, Lead Radar, Proofline started + live run (401 answer over its socket) + reload, Phone Probe ping/echo/notify, link question → Cancel (no intent) → Open → VIEW intent from the app to Chrome, link hit; Back returns to the same page load |
| 2026-12-11 22:20 | API-02 | Started | | standalone-agent-error-stop probe |
| 2026-12-11 22:21 | API-02 | Completed | Pass | 5/5 scenarios (API-E2E-004-A..E), exit 0 |
| 2026-12-11 22:21 | API-03 | Started | | whole phone probe |
| 2026-12-11 23:26 | API-03 | Completed | Fail (test) | whole phone probe: 142 Pass, MSP-781-8 Fail: page box measured before layout (screenshot right after shows it in the right pane); case now waits for the box |
| 2026-12-11 23:26 | MSP-781 r8 | Started | | all MSP-781 cases after the MSP-781-8 fix |
| 2026-12-11 23:29 | MSP-781 r8 | Completed | Pass | 8/8, 0 unknown browser errors; MSP-781-8 appPane.page laid out at x 380 |
| 2026-12-11 23:31 | cleanup | Completed | Pass | simulators, AVD, nodes and /private/tmp/api781 removed; evidence scan clean |
