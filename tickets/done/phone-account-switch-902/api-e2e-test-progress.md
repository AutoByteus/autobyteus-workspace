# API/E2E Test Progress

- Execution coverage report: api-e2e-execution-coverage-report.md
- Planned cases: api-e2e-coverage-investigation.md, Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 17:59 | API-01 | Completed | Pass | reused IMP-01..07; nothing outside tickets/ changed since c82531e2f3 (IMP-07), product sources since 91e736eb7c |
| 17:59 | API-02 | Started | - | phone probe MSP-902-1..15 with new cases, output /tmp/api902.EbXhKk/run1 |
| 18:06 | API-02 | Checkpoint | - | run1: 1-10, 14, 15 pass; 11-13 failed on my wrong expected sentence and on a relay that closed dead connections; test corrected, rerunning all 15 |
| 18:07 | API-02 | Started | - | after app restart: rerun of MSP-902-1..15, output /tmp/api902.EbXhKk/run2 |
| 18:11 | API-02 | Checkpoint | - | run2: all 15 pass; 2 unknown console errors on the relayed phone (reload right after pairing); reload removed, rerun all 15 (run3) |
| 18:16 | API-05 | Started | - | turn-failure-desktop-probe.mjs |
| 18:22 | API-05 | Checkpoint | - | run1 failed: cold nuxt dev (504 Outdated Optimize Dep, workspace.vue not loaded); rerun |
| 18:30 | API-05 | Checkpoint | - | headless shell does not send the probe's credential header on WebSockets (my browser choice); TF-D-01 with system Chrome shows the card, no reset time; full rerun with system Chrome |
| 18:33 | API-05 | Completed | Pass | desktop failed-turn probe 7/7 with Google Chrome; TF-D-01 reset line appears after 1.4-2.1 s (probe waits 1 s; same with base card code); demo probe still to run |
| 18:33 | API-06 | Started | - | agent-runtimes-settings-probe.mjs with Google Chrome, --skip-server-build |
| 18:37 | API-07 | Started | - | journey.mjs: desktop web page + two phone pages on one stand-in node |
| 18:42 | API-07 | Completed | Pass | desktop page and two phone pages: same list; switches seen both ways; desktop card names the new account ~3 s after it is drawn |
| 18:42 | API-08 | Started | - | build debug APK, own AVD api902 on emulator-5590 |
| 19:21 | API-08 | Completed | Pass | Android app on own emulator: menu, Back, switch, slow switch with Home, network off during and before a switch; the screen claimed nothing it had not read from the node |
| 19:21 | API-13 | Completed | Fail | switch on phone, leave the app, computer switches, reopen: WebView re-sent the phone's switch, the computer's choice was replaced and its agent stopped (6 of 6 at 15-75 s away, 0 of 2 at about 5 min) |
| 19:26 | API-02 | Completed | Pass | phone probe run4 on ca3b71cf80: MSP-902-1..10 pass, 0 unknown browser errors, cleanup complete |
| 19:26 | API-03 | Completed | Pass | MSP-902-11..14 pass (network taken away under real connections) |
| 19:26 | API-04 | Completed | Pass | MSP-902-15 relayed node pass |
| 19:26 | API-13 | Completed | Fail | MSP-902-16 (durable): computer's later choice replaced by the phone's re-sent switch (sent 2) |
| 19:29 | API-05 | Completed | Pass | desktop failed-turn probe 7/7 with Google Chrome (TF-D-01 with a longer wait); demo failed-turn probes 0 findings |
| 19:29 | API-12 | Completed | Pass | built demo menu shows Text size only at three sizes |
| 19:33 | API-10 | Completed | Pass | ios-simulator-smoke.sh on my own iPhone 17 simulator (iOS 26.1): 9 UI tests, 0 failures, no skips |
| 19:35 | API-09 | Completed | Pass | ApplicationsRealNodeUITests on iPhone 17 simulator against a real node: 4 tests, 0 failures |
| 19:37 | API-11 | Completed | Pass | temporary XCUITest in the iOS app: menu, Accounts, question, switch agree with the node; leaving the app on a simulator does not drop connections, so it says nothing about the re-send on iOS |
| 20:05 | API-13 | Completed | Out of scope | the failing sequence is not real use (user question); FU-902-09; MSP-902-16 removed |
| 20:11 | API-14 | Started | — | relay records no credential: MSP-902-11 with the unchanged fixture, then 11–14 with the fix |
| 20:17 | API-14 | Completed | Pass | unchanged fixture: token in MSP-902-11 relay log, gate blocks; fixed: 11–14 pass, no query in any relay log, gate clean |
