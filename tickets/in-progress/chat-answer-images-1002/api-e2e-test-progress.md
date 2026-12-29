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
