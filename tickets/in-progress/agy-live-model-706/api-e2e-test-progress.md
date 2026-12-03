# API/E2E Test Progress — agy-live-model-706

Read this first whenever the run is picked back up. Only add rows.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-03 05:05 | API-05 | Completed (review) | Fail | four AGY_LIVE unit tests hard-code gemini-3.8-flash-low; one reads AGY_LIVE_MODEL |
| 05:10 | API-01..04 | Started | | load 11.97 |
| 05:13 | API-01..04 | Completed | Pass ×3, Fail ×1 | unit 7/7; UV 2/2; preflight red as expected; agy-restore-live AGY_MODEL_UNAVAILABLE: gemini-3.8-flash-low |
| 05:14 | API-06 | Next Round | | live samples wait for the F-01 fix round |
| 06:08 | round 2 | Review | Pass | 7 commits: no assertion changed (717's read_file alias is the CLI's own alias; the mcp-team dispatcher stub only backs the not-found fallback, the marker travels the real MCP send_message_to to the member's deliver); AC-002 grep: every live-named hit runs the fixture CLI; no AGY_LIVE_MODEL env read left |
| 06:37 | API-04 (round 2) | Completed | Expected red (718) | agy-restore-live: every step but the last passes; fails at the expected-error assertion with AGY_STREAM_BEFORE_INIT (autobyteus-718 reproduction, DEC-009) |
| 06:37 | API-06a..c | Deferred | | runner refused at load 41.29 |
| 06:43 | API-06a | Completed | Pass | agy-context-files-live 3/3 on Hydrogen (CF-001..003) |
| 07:04 | API-06b, API-06c | Completed | Pass | background-task 3/3 (SCN-002 342.6 s); 701 gate on Hydrogen, launchToTaskEnd 184.6 s, offline 60.2 s; 94.3%; handoff to /delivery_engineer |
