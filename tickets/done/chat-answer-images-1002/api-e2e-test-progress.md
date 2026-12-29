# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-29 08:06:54 | API-01 | Started |  | specs that mount changed components and were not in IMP-03 |
| 2026-12-29 08:08:29 | API-01 | Completed | Pass | exit 0 |
| 2026-12-29 08:08:36 | API-03 | Started |  | module cycles on the committed tree, server diff |
| 2026-12-29 08:08:41 | API-03 | Completed | Pass | cycles exit 0, server files 0 |
| 2026-12-29 08:10:17 | API-06 | Started |  | phone, base vs head, Chromium and WebKit: opening Thinking at the latest message |
| 2026-12-29 08:12:33 | API-06 | Checkpoint |  | Chromium: head jumps, base stays; rerun whole case after adding WebSocket upgrades to the probe proxy |
| 2026-12-29 08:13:39 | API-06 | Completed | Fail | head: tapped Thinking header leaves the screen in Chromium and WebKit; base: stays; scrolled-up variant unchanged |
| 2026-12-29 08:13:39 | API-07 | Started |  | phone, head, Chromium and WebKit: reader scrolled up 600 px while pictures above load |
| 2026-12-29 08:15:17 | API-07 | Completed | Fail | Chromium 0 px; WebKit 26.0: the read line moved 660 px down as three pictures loaded above |
| 2026-12-29 08:15:17 | API-08 | Started |  | phone, head, Chromium and WebKit: png/jpg/gif/webp/svg; leave while they load, return |
| 2026-12-29 08:19:42 | API-08 | Completed | Pass | five formats shown in Chromium and WebKit; no reads while away; reopened run shows all five at latest message |
| 2026-12-29 08:19:59 | API-09 | Started |  | packaged desktop app of the worktree, window bound to a second test node: live and reopened answer with pictures |
| 2026-12-29 08:22:01 | API-09 | Completed | Pass | real window bound to a second node: 7 pictures live and reopened from that node's file route, missing one shows icon and name, feed at latest (farthest 28 px) |
| 2026-12-29 08:22:01 | API-10 | Started |  | ran in the same desktop session: open Thinking at the latest message |
| 2026-12-29 08:22:01 | API-10 | Completed | Fail | desktop window: the Thinking header moved -1943 px and left the screen |
| 2026-12-29 11:05:58 | ROUND-2 | Checkpoint |  | plan and independent group pick written; implementation handoff not yet opened |
| 2026-12-29 11:07:07 | API-01 | Started |  | round 2: 7 specs IMP-14 did not run |
| 2026-12-29 11:07:25 | API-01 | Completed | Pass | see evidence/API-01-r2-specs.txt, exit 0 |
| 2026-12-29 11:12:03 | API-06 | Started |  | round 2 recheck of the prior failure: tap Thinking, Chromium and WebKit |
| 2026-12-29 11:13:02 | API-06 | Completed | Pass | header moved 0 px in Chromium and WebKit, short and long thinking; opened text under it; screenshots viewed |
| 2026-12-29 11:13:02 | API-07 | Started |  | round 2 recheck: pictures arrive above the reader, every frame, Chromium and WebKit |
| 2026-12-29 11:13:49 | API-07 | Completed | Pass | line read moved 0.5 px at most (Chromium) and 0 px (WebKit) over every frame; 3 pictures, one read each, key in header |
| 2026-12-29 11:13:49 | API-08 | Started |  | round 2: five formats, leave while loading, reopen |
| 2026-12-29 11:15:05 | API-08 | Completed | Pass | five formats in both engines, 0 reads while away, reopened at latest message |
| 2026-12-29 11:15:05 | API-16 | Started |  | real CDP touch on text being written, with two controls (still text, no touch) |
| 2026-12-29 11:18:12 | API-16 | Checkpoint |  | Chromium reproduces (picture waits after a touch on written text; controls show it); now real XCUITest touches in an own iOS 26.1 simulator |
| 2026-12-29 11:29:38 | API-16 | Completed | Fail | after a resting finger or a swipe on text being written, the finger-up is never heard and the picture stays broken until another touch; Chromium 159 and real XCUITest touches on iOS 26.1; controls (still text, quick tap, no touch) show it |
| 2026-12-29 11:30:04 | API-17 | Started |  | older page with pictures loads above the reader; 60 turns; Chromium and WebKit; every frame |
| 2026-12-29 11:31:17 | API-17 | Completed | Pass | older page loaded by wheel; 3 pictures above the line; line moved 0.5 px (Chromium), 0 px (WebKit) over every frame |
| 2026-12-29 11:31:17 | API-14 | Started |  | file preview opened from a chat link, with a large, a missing and a svg workspace picture |
| 2026-12-29 11:32:12 | API-14 | Completed | Pass | preview shows the large picture and the SVG, marks the missing one failed, key in header; both engines |
| 2026-12-29 11:32:12 | API-09 | Started |  | round 2: packaged app, window bound to a second test node; API-10 in the same session |
| 2026-12-29 11:33:19 | API-09 | Completed | Pass | 8 pictures live and reopened from the other node's route, one read each, missing one failed, feed at latest (0 px) |
| 2026-12-29 11:33:19 | API-10 | Completed | Pass | desktop window: Thinking header moved 0 px (was -1943 px) |
| 2026-12-29 14:56:23 | API-06 | Started |  | round 3 rerun: tap goes through the changed touch handlers |
| 2026-12-29 14:57:05 | API-16 | Started |  | round 3: Chromium real touches, seven rounds, picture released after the answer ended |
| 2026-12-29 15:16:59 | API-16 | Checkpoint |  | app restart stopped the run; rerunning all seven rounds |
| 2026-12-29 15:20:28 | API-06 | Completed | Pass | R3: thinking header moved 0 px in Chromium and WebKit, short and long |
| 2026-12-29 15:20:28 | API-16 | Checkpoint |  | R3 Chromium 7 rounds: picture shown in all (160-322 ms after release, no other touch); feed heard no touch end; above: reader line moved 0.5 px |
| 2026-12-29 15:25:45 | API-16 | Completed | Pass | R3: Chromium 7 rounds and iOS 26.1 9 rounds: picture shown with no other touch in all; above the view the reader line moved <= 0.5 px |
| 2026-12-29 15:25:45 | API-13 | Started |  | R3: iOS drag and at-latest drag round (AC-006, AC-007, AC-013) |
| 2026-12-29 15:28:22 | API-13 | Completed | Pass | R3: drag: pictures moved the line 0.0 px, no jump (control jumps); at latest stays 12 px from the end |
| 2026-12-29 15:29:57 | API-01 | Completed | Pass | R3: 3 specs, 22 tests; the rest reused IMP-18 (704 tests) |
| 2026-12-29 15:29:57 | API-20 | Completed | Pass | R3: reused IMP-17 (4 failed without the fix, 29 passed with it) |
| 2026-12-29 15:29:57 | API-18 | Completed | Pass | R3: reused IMP-22 (120 swipes, 0 lost on 3f842d9a52; 9 of 120 lost when the element is not held) |
| 2026-12-29 15:29:57 | API-03 | Completed | Pass | R3: reused IMP-19 (gates on 3f842d9a52) |
