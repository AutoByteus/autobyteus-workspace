# API/E2E Test Progress — mixed-delegation-gate-702

Read this first whenever the run is picked back up. Only add rows.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-03 01:37 | API-05 | Completed (review) | Pass | AC-009 removals reasoned; assertions match AC-002..008; helper refactor keeps the Agent-copy order (AGY gate needs no run); files < 500; doc; Codex gate refuses ~/.codex |
| 01:38 | API-01..04 | Started | | sequence `/tmp/api702-seq.sh`, each run refuses above load 40; load 34.74 at start |
| 01:41 | API-01 | Completed | Pass | 701 Claude gate after the helper change: outcome report 90.5 s, offline 60.6 s after quiet, marker done |
| 01:44 | API-02 | Completed | Pass | file 1 Claude: UC-001 offline 60.5 s, unrelated refused (TOOL_EXECUTION_FAILED, not active), woken 3.5 s with RECALLED; UC-004 no change by the stop, offline 60.5 s, woken 5.3 s |
| 01:44 | API-03, API-04a/b | Deferred | | runner refused: load 61.04 > 40; recheck in 5 min |
| 01:57 | API-03, API-04a/b | Deferred | | load 69.38 > 40 (other agents); recheck in 10 min |
| 02:23 | API-03, API-04a, API-04b | Completed | Pass | file 2 Claude (UC-002 Write held 75.1 s; UC-003 61.0/60.5 s, spread 0.5/0 s, grandchild 5.1 s); AutoByteus UC-001/004 60.0 s, UC-002 search_tools held 75.1 s; 94.2%; handoff to /delivery_engineer |
