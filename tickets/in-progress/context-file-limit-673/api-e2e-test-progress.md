# API/E2E Test Progress

Ticket autobyteus-673 (context-file-limit-673), round 1, code head `7d1dc4bd50` (review docs `7871afa77f`). Working root
`/tmp/api673` (mine).

| Time (2026-11-29) | Case | Event | Note |
| --- | --- | --- | --- |
| 14:00 | — | Checkpoint | server `prebuild` and `build`, `build:mobile-web`: exit 0; 312 GiB free; load 3.9 |
| 14:00 | API-001 | Started | built-server E2E BS-01…BS-13, both gates |
| 14:01 | API-001 | Completed: Fail | 12 Pass (BS-10: 600 MiB 1 s and 3 GiB 4 s, RSS 340 → 341 MiB); BS-13 400 instead of 507 (F-1) |
| 14:02 | API-001 | Checkpoint | BS-13 rerun with the body: `TASK_CONTEXT_INVALID` "The node has no free disk space for this file."; cause in `ProjectTaskContextStore.upload` |
| 14:03 | API-001b | Completed: Pass (diagnosis) | the disk-full error re-thrown: BS-11 and BS-13 pass; source restored, server rebuilt |
| 14:03 | API-002 | Started | desktop probe CF-013, CF-014, CF-015, CF-016 |
| 14:04 | API-002 | Completed: Fail (F-1) | CF-013, CF-014, CF-015 Pass (3.6 GiB attached in 5 s, RSS 278 → 366 MiB); CF-016 composer 507 en/zh-CN lines, Task editor 400 and the generic line |
| 14:04 | API-003 | Started | phone MSP-53, 54, 55, 122, 123 |
| 14:05 | API-003 | Completed: Pass | 5 of 5; MSP-123 the real `create_task` copies 600 MiB, refuses 11 MiB under 10 MiB with the Settings text |
| 14:06 | API-005 | Started | typechecks, server unit, server integration, web suite |
| 14:27 | API-005 | Completed: Pass | 9315 / 530 / 6405 passed; typechecks at baseline |
| 14:28 | — | Checkpoint | SR-004 (`82693fcd0b`) announced by the implementation engineer: no limit and no setting; round 1 committed as IR-001's result |
