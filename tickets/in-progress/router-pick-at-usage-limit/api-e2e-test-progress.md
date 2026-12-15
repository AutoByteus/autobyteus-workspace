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
