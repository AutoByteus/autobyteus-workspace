# API/E2E Test Progress — conversation-order-688 (autobyteus-688), Part A

- Execution coverage report: `api-e2e-execution-coverage-report.md`. Planned cases: `api-e2e-coverage-investigation.md`.
- Written at the end of round 1 from the run logs (the record).

| Order | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 1 | API-03 | Checkpoint | Pass | MS-E2E-005 with a native receiver |
| 2 | API-03 | Checkpoint | Control Pass (not discriminating) | native ingest keeps the sender either way; the check also read the text, tightened to `sender_id` |
| 3 | API-03 | Checkpoint | Pass; control Pass | AGY receiver; the base name still stores the sender: the send goes through the cross-run delivery, not the direct post (cause read in the router); the case's header says so |
| 4 | API-03 | Completed | Pass | the whole suite, 5/5 |
| 5 | API-01 | Completed | Pass | 33/33 |
| 6 | API-02 | Completed | Pass | 7/7 |
| 7 | API-04 | Completed | Pass | doc matches `readChatRawTraces` |
| 8 | API-05 | Completed | Pass | whole phone probe 122/122 (load waited below 40 before) |
| 9 | API-06 | Completed | Pass | 809 unit tests; started at load 53 (rule slip); hygiene |
