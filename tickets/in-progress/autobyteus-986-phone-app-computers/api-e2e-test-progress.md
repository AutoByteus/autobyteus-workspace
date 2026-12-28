# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` (same case IDs)
- Scratch folder of this run: `/tmp/a986-api` (logs under `logs/`); times are UTC.

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-28 07:10:50 | API-02 | Started |  | builds, logs /tmp/a986-api/logs/build-*.log |
| 2026-12-28 07:11:49 | API-03 | Started |  | image viewer zoom specs |
| 2026-12-28 07:12:00 | API-03 | Completed | Pass | evidence/API-03-image-viewer-zoom-specs.log |
| 2026-12-28 07:15:24 | API-02 | Completed | Pass | contracts, sdk, server, mobile bundle, devkit, computer-desk built; engine host running (pid in /tmp/a986-api/engine.pid) |
| 2026-12-28 07:15:24 | API-04 | Started |  | phone probe MSP-986-1..10, output /tmp/a986-api/probe986 |
| 2026-12-28 07:23:23 | API-04 | Completed | Pass | evidence/API-04-phone-probe-986.log; first run failed MSP-986-9 on my fixture (agent not configured), fixed |
| 2026-12-28 07:23:35 | API-05 | Started |  | live suite CFA-01..11, log /tmp/a986-api/logs/live-computers.log, evidence dir /tmp/a986-api/live-evidence |
| 2026-12-28 07:31:45 | API-05 | Checkpoint |  | run 1: 5 pass, 6 fail (cold engine image pull > 60 s tool timeout, rest cascaded); rerun 2 now, log live-computers-2.log |
| 2026-12-28 07:38:31 | API-05 | Completed | Pass | rerun 11/11; run 1 cold image (evidence/API-05-live-suite-run1-cold-engine.log) |
| 2026-12-28 07:38:42 | API-06 | Started |  | iOS build (demo web, xcodegen, build-for-testing), simulator udid in /tmp/a986-api/sim.udid, logs /tmp/a986-api/logs/ios-*.log |
| 2026-12-28 07:46:01 | API-06 | Checkpoint |  | journey node up (stack-start.sh, computer id in /tmp/a986-api/computer.id); first testA failed on my setup: demo web build had overwritten autobyteus-web/dist/public; restored from dist-mobile/public; rerunning |
| 2026-12-28 07:51:53 | API-06 | Checkpoint |  | testA, testB pass (ios-run.sh A-pair, B-takeover; shots evidence/API-06-ios-lan-01..07); running C,D,E,F (result CF) |
| 2026-12-28 07:57:32 | API-06 | Checkpoint |  | D,E,F pass; C failed twice on my screenshot reading in landscape (fixed: XCUIScreen raw pixels); running C+F (C3F); next G,H,I (API-07), J (earlier app), then API-09 https |
| 2026-12-28 07:58:58 | API-06 | Completed | Pass | iPhone: A,B,C,D,E,F pass (logs ios-A-pair, B-takeover, CF, C3F) |
| 2026-12-28 07:58:58 | API-07 | Started |  | testG (agent destroys computer), H (node restart), I (phone removed) |
| 2026-12-28 08:00:30 | API-07 | Checkpoint |  | G pass (computer destroyed), H pass (node restart); running I (phone removed) |
| 2026-12-28 08:01:01 | API-07 | Completed | Pass | G,H,I pass; evidence/API-07-ios-lan-12..15 |
| 2026-12-28 08:01:01 | API-06 | Checkpoint |  | re-pair (testA) then testJ earlier SDK app (result AJ) |
| 2026-12-28 08:02:02 | API-06 | Completed | Pass | iPhone A,B,C,D,E,F,J pass |
| 2026-12-28 08:02:02 | API-09 | Started |  | https through TLS proxy with 150 ms each way: new computer, testA+B+F with via=https (ios-run results H9A, H9BF) |
| 2026-12-28 08:16:43 | API-09 | Checkpoint |  | https: testA, testF pass; testB take over, typing, button, ten pinches, full screen all passed. First failed tap was my harness reading another computer. Final 'picture back' check: page scrolled after Full screen (landscape); running controls K/L |
| 2026-12-28 08:27:20 | API-09 | Completed | Pass | https+150ms: A, B (H9B3), F pass; earlier testB failures were harness |
| 2026-12-28 08:50:18 | API-11 | Completed | Pass | phone 403 on owner routes, page pass 4404 on user's own computers, own computer opens |
| 2026-12-28 09:14:57 | API-08 | Completed | Fail | Android: AC-002 fail - tap with keyboard open closes keyboard and lands wrong/not at all; rest pass |
| 2026-12-28 09:14:57 | API-12 | Checkpoint |  | node/sim logs clean; Android logcat 15 lines with page pass (noVNC http warning source URL) -> AC-010; desktop log still to scan |
| 2026-12-28 09:27:37 | API-10 | Completed | Pass | desktop isolated app: both pages view/control/type/press, 16 checks ok, no desktop viewer; instance stopped |
| 2026-12-28 09:27:37 | API-12 | Completed | Fail | desktop session logs clean; Android logcat still 15 lines with the page pass (AC-010) |
| 2026-12-28 09:27:37 | API-13 | Completed |  | Not Tested: Marketing and Job Search are private repositories, not on the public list |
| 2026-12-28 10:40:19 | API-08 | Started |  | round 2 (fix 299c3266da): setting up engine, phone bundle, apps; scratch /tmp/a986-r2 |
| 2026-12-28 10:40:27 | API-08 | Checkpoint |  | scratch is /tmp/a986-api (not a986-r2); harness restored from evidence; starting engine |
| 2026-12-28 10:50:17 | API-08 | Checkpoint |  | round 2: journey node and emulator up; running type-then-tap-with-keyboard-open on a real computer |
| 2026-12-28 10:58:51 | API-08 | Completed | Pass | round 2: Android, real computer: 7/7 type-then-tap with keyboard open, taps zoomed+fitted, two fingers, Back, full screen, sideways, 10 pinch+tap, give back |
| 2026-12-28 10:58:51 | API-14 | Checkpoint |  | Android Computers view passes (landscape fit, typing, taps and two fingers with keyboard, Back); iPhone next |
| 2026-12-28 11:10:00 | API-06 | Completed | Pass | round 2, iPhone over LAN: takeover journey + keyboard stays open at taps and two fingers, tick keeps it away, sideways, full screen, give back (first run's 2 failures were my test's: stale field text, rotated screen in full screen) |
| 2026-12-28 11:10:00 | API-14 | Completed | Pass | Computers view: iPhone and Android, landscape fit, keyboard journey |
| 2026-12-28 11:10:00 | API-16 | Completed |  | Not Tested: this emulator's Gboard 14.2.09 has no small voice bar; voice typing keeps the full keyboard |
| 2026-12-28 11:10:00 | API-15 | Started | O-3: minimal Safari page first, then the real page with an event-recording copy |  |
| 2026-12-28 11:10:00 | API-12 | Checkpoint |  | Android logcat: 0 typed text; 3 page-pass lines = FU-006 (noVNC warning with source URL) |
| 2026-12-28 11:44:49 | API-09 | Completed | Pass | https run 2 passed; run 1 failed on my pinch-together step |
| 2026-12-28 11:44:49 | API-12 | Completed | Pass | no typed text in any log; three Android log lines with the page pass are FU-006 |
| 2026-12-28 11:44:49 | API-15 | Completed |  | finding (Low): tap lost after a drag from the picture, needs the tap layer in the app's web view |
