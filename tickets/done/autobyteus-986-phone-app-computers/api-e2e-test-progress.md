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
| 2026-12-28 13:09:49 | API-18 | Started |  | round 3 fresh-start build in /private/tmp/a986-fresh (started 14:03 local, before this row) |
| 2026-12-28 13:09:49 | API-18 | Checkpoint |  | SDK verify job: all steps exit 0 except verify-packed (Corepack on this Mac); rerun queued with a directly installed pnpm; desktop build running |
| 2026-12-28 13:16:23 | API-18 | Completed | Pass | SDK verify job and desktop mac arm64 job from a fresh clone of 11eca44540 all exit 0 (verify-packed rerun with direct pnpm) |
| 2026-12-28 13:16:32 | API-15 | Started |  | round 3: testPWhatEatsTheNextTap, run r3-tap |
| 2026-12-28 13:16:32 | API-19 | Started |  | round 3: testT, testU, run r3-tap |
| 2026-12-28 13:28:16 | API-10 | Completed | Pass | r3: isolated desktop built from the clean clone of 11eca44540; SDK of this change and 0.7.1; 16/16 checks, 0 console errors; 4 screenshots (Started row not written beforehand) |
| 2026-12-28 13:30:19 | API-15 | Checkpoint |  | run r3-tap is no result: all four tests timed out at the first menu at load 100-143 right after the new simulator's first boot; rerun as r3-tap2 |
| 2026-12-28 13:41:29 | API-15 | Checkpoint |  | correction: runs r3-tap..r3-tap4 are no result because of my setup, not load: my iOS demo-web build had overwritten autobyteus-web/dist/public, which the node serves to phones, with the demo build (white page). Rebuilt with build:mobile-web on e373138023; rerun as r3-tap5. r3-tap3 also: XCUIDevice.system.open raised no prompt, so the host sends the link with simctl |
| 2026-12-28 13:46:24 | API-15 | Completed | Pass | r3-tap5: first tap after a drag opens the viewer in every variant (4 drags from the picture, 1 from the title, 1 none) |
| 2026-12-28 13:46:24 | API-19 | Completed | Pass | r3-tap5: 3 taps on the picture and 3 in the viewer press nothing; 3 rounds drag up/down scroll the page |
| 2026-12-28 13:46:24 | API-06 | Started |  | round 3 iPhone keyboard, leave app, lock: run r3-kb |
| 2026-12-28 13:46:24 | API-14 | Started |  | round 3 iPhone Computers view: run r3-kb |
| 2026-12-28 13:54:36 | API-06 | Completed | Pass | iPhone keyboard (type, taps with it open, tick, taps, Keyboard again and type), leave app, lock: runs r3-kb, r3-tap5 |
| 2026-12-28 13:54:36 | API-14 | Checkpoint |  | iPhone Computers view passed (r3-view); first try r3-kb failed only because this round's node had no listed run yet (/desk-run not called). Android part to come |
| 2026-12-28 13:54:36 | API-07 | Started |  | iPhone: computer removed, node restart, phone removed: run r3-end |
| 2026-12-28 13:59:05 | API-07 | Checkpoint |  | node-restart part passed (r3-restart testH); r3-removed testG had no computer because the restart removes them (my test order; page said removed (node_restarted)); rerunning on a new computer |
| 2026-12-28 14:00:18 | API-07 | Completed | Pass | r3: node restart (testH), computer removed (testG on a new computer), phone removed (testI) all pass; evidence API-07-r3-ios-lifecycle.log + 12/13/14/15 png |
| 2026-12-28 14:03:13 | API-08 | Started |  | round 3 Android (emulator-5590, node restarted after the account switch), out/r3, logs/android-r3-*.log |
| 2026-12-28 14:14:26 | API-08 | Completed | Pass | r3 Android: type-then-tap (7) and 8 taps with keyboard open, Back then tap upright/full screen/sideways, leave/lock: all pass; 3 harness mistakes of mine fixed (field focus, aim under the strip) |
| 2026-12-28 14:14:26 | API-17 | Started |  | Android app: Gboard floating keyboard while typing |
| 2026-12-28 14:16:56 | API-17 | Completed | Pass | floating: typing arrives, keyboard stays, Keyboard reopens it floating, docks again; a tap on the picture lands once and closes it (the implementer's stated limit) |
| 2026-12-28 14:16:56 | API-14 | Started |  | round 3 Android Computers view: desk forwarder + /desk-run |
| 2026-12-28 14:19:23 | API-14 | Completed | Pass | r3 Android Computers view: opens View only, landscape Control/full screen stay fitted, type-then-tap, 8 taps with keyboard open, Back then taps, two Backs: all pass |
| 2026-12-28 14:20:42 | API-12 | Completed | Pass | r3 log scan: 0 typed text and 0 page passes in node (Android runs), simulator, desktop logs; Android logcat 5 FU-006 lines; evidence API-12-r3-log-scan.log |
| 2026-12-28 14:25:15 | API-REV-003 | Completed | Pass | report, investigation and revision record written; scratch cleanup after the commit |
