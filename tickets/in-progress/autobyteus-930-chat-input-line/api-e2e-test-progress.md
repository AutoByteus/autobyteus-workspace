# API/E2E Test Progress — autobyteus-930

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-23 08:30:24 | API-04 | Started |  | engine probe, scratch /private/tmp/ab930.ZIvB8E/probe |
| 2026-12-23 08:34:24 | API-04 | Completed | Pass | 245 PASS 0 FAIL, three engines; evidence API-04-* |
| 2026-12-23 08:36:09 | API-05 | Started |  | real app journey (also API-06, API-07), released panel first; scratch /private/tmp/ab930.ZIvB8E/lr/base |
| 2026-12-23 08:42:26 | API-05 | Completed | Pass | released and branch journeys both passed; evidence API-05-* |
| 2026-12-23 08:42:26 | API-06 | Completed | Pass | failed card and model list stand 15-16 px above the input |
| 2026-12-23 08:42:26 | API-07 | Completed | Pass | desktop 1280x720, same run |
| 2026-12-23 08:42:32 | API-08 | Started |  | Lead Radar page suites with the branch panel, scratch /private/tmp/ab930.ZIvB8E/lr/head |
| 2026-12-23 08:43:58 | API-08 | Completed | Pass | 10 of 10 |
| 2026-12-23 08:43:58 | API-09 | Started |  | application voice input probe, worktree |
| 2026-12-23 08:53:19 | API-09 | Checkpoint |  | VI-11 fails on base too (FU-002); running VI-12..14 with a scratch copy that skips VI-11 |
| 2026-12-23 08:57:11 | API-09 | Completed | Pass | VI-01..10, 12, 14, 15 pass with the branch panel; VI-11 (FU-002) and VI-13 (FU-003) fail on the base too |
| 2026-12-23 08:57:17 | API-10 | Started |  | mobile-shell MSP-39-1, worktree |
| 2026-12-23 08:58:26 | API-10 | Completed | Pass | MSP-39-1 |
| 2026-12-23 08:58:27 | API-11 | Started |  | fresh clone build of the SDK packages |
| 2026-12-23 09:00:54 | API-11 | Completed | Pass | fresh clone: build, tests, verify-packed; packed stylesheet has the fade and no border-top |
| 2026-12-23 09:00:54 | API-12 | Started |  | own AVD ab930 in /private/tmp/ab930.ZIvB8E/avd, emulator port 5580 |
| 2026-12-23 09:04:00 | API-12 | Completed | Pass | Android 15 Chrome 124, real swipe and tap; emulator killed |
| 2026-12-23 09:04:00 | API-13 | Started |  | own simulator ab930-iphone, iOS 26.1 |
| 2026-12-23 09:07:58 | API-13 | Completed | Pass | iOS 26.1 simulator: no line idle/scrolled/working, Latest hit-testable, stream follows; scrolls script-driven |
| 2026-12-23 09:15:04 | API-14 | Completed | Pass | Linux VM: Chromium 145 (15 px scrollbar) and Firefox 146 (overlay) not faded; controls wash; input-box scrollbar same as released |
| 2026-12-23 09:15:52 | API-15 | Completed | Not Tested | Windows PC offline (ssh timed out twice; Tailscale shows it offline) |
