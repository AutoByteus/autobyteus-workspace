# API/E2E test progress — 771
Round 1; see api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md.

| UTC | ID | Event | Result | Detail |
|---|---|---|---|---|
| 11:20:54 | API-00 | Started | - | IR-002 and earlier unaffected evidence |
| 11:21:14 | API-00 | Completed | Reused | Scoped only: IR-002 reruns supersede changed owners; no full-suite claim. |
| 11:21:15 | API-01 | Started | - | Narrow MR-01/02: current in-process server, scripted AGY/Grok, W9/W18 |
| 11:21:32 | API-01 | Checkpoint | Setup | Missing untracked application-sdk-contracts dist; no cases collected |
| 11:23:11 | API-01 | Completed | Pass scoped | MR-01/02 2 passed; 8 unselected, separate regression follow-through |
| 11:26:43 | API-02P | Started | - | Focused in-process source chain; in-memory transport, explicit lead only |
| 11:26:57 | API-02P | Completed | Fail | Both addresses in peer and outcome; neither in delegate_task text. No pending ID. |
| 11:27:31 | API-02T | Started | - | Raw parser and tool service with real RuntimeChoiceCheck; negative control ghost |
| 11:27:46 | API-02T | Completed | Fail | Ghost named with list; valid lead loses editor and writer, despite both in peer response. |
| 11:28:08 | API-02C | Started | - | Vitest list only; no server or peer execution |
| 11:28:19 | API-02C | Completed | Pass | Collection only: pairing + 2 cases. No execution. |
| 11:37:37 | API-02T | Started | - | Round 2, inspect fix evidence |
| 11:37:37 | API-02T | Completed | Reused | IMP-15 same probe passes; IMP-16 new control + 45 green |
| 11:37:37 | API-02P | Started | - | Recheck CR-006. Distinct from IMP-15: also checks internal outcome |
| 11:37:56 | API-02P | Checkpoint | Harness | Old probe expected internal launchNeeded after formatting. Peer and final answer correct. Observe pre-format outcome instead. |
| 11:37:58 | API-02P | Completed | Pass | Pre-format addresses reach delegator, no pending ID |
| 11:40:54 | API-03D | Started | - | Narrow clock test: silent vs not ready, production proposal log and router, synthetic failure and agent run |
| 11:41:27 | API-03D | Checkpoint | Harness | Cold case stores at 41 s; silent double lacked isActive; add and rerun. Check at 35 s independently of 40 s query. |
| 11:41:39 | API-03D | Completed | Fail | Silent stores 35000 ms; cold start: nothing stored at READY t+40000, appends at 41000 ms |
| 11:42:10 | API-03W | Started | - | Independent real timers, real store + recorder, delayed createAgentRun; not provider inference |
| 11:43:09 | API-03W | Completed | Fail | Real timers: READY at 40101 ms absent record; recorder null/null; released 41001 ms; wrote 41002 ms |
| 11:43:09 | API-03D | Started | - | Check final red regression after synchronizing any in-flight log append before READY read |
| 11:43:23 | API-03D | Completed | Fail | Final regression red, same 35000/41000 ms |
| 11:43:24 | API-02C | Started | - | Recollect updated remote cases and MR-05 after stale rewrites |
| 11:43:49 | API-02C | Completed | Pass | 10 collected only; no pair or MR behavior claimed. |
