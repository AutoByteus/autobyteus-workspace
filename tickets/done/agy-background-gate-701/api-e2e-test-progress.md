# API/E2E Test Progress — agy-background-gate-701

Read this first whenever the run is picked back up. Only add rows.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-02 21:35 | API-03 | Completed | Pass | assertions and constants equal to base in both gates; helper enforces AC-001; evidence credential scan clean; headers say "load of 20 or less" vs DEC-005's 40 (noted) |
| 21:36 | API-02 | Deferred | | 1-minute load 54.34 > 40 (DEC-005): investigation written meanwhile |
| 21:38 | API-01 | Started | | Claude gate, load 36.59 |
| 21:40 | API-01 | Completed | Pass | `Tests 1 passed (1)`; receipt: `copyRuntimeKind claude_agent_sdk`, `outcome report`, `idleToOutcomeMs 90600`, `quietToOfflineMs 61476`, marker `done`; load after 48.23 |
| 21:41 | API-02 | Deferred | | load 48.23 > 40 |
| 21:45 | API-02 | Deferred | | load 55.31 > 40; next check in 5 min |
| 21:52 | API-02 | Deferred | | runner refused: load 56.83 > 40 |
| 21:58 | API-02 | Deferred | | runner refused: load 63.13 > 40 (others: 705's whole e2e suite, 688's probes, a VM); next check in 10 min |
| 22:08 | API-02 | Started | | AGY gate, load 36.88 |
| 22:13 | API-02 | Completed | **Fail** | `expected 164124 to be greater than or equal to 165000` (`:168`, the full-time check); all earlier assertions passed; `taskEndToOfflineMs` 60128 |
| 22:20 | API-02 | Diagnosed | gate defect | AGY's own conversation: the daemon launched 22:08:53–22:09:01 and exited 22:12:01 (full 180 s); the copy went idle ~16 s after launch (an extra model step), and the check measures from idle; IMP-06 passed it by 1.1 s. Not rerun (DEC-005) |
| 22:21 | API-02 (round 2) | Started | | AGY gate on 833f8040bb (IR-003: full-time check from the run_command launch), load 16.90 |
| 22:26 | API-02 (round 2) | Completed | Pass | launchToTaskEndMs 186917 (idleToTaskEndMs 160118 would have failed the old check); offline 60108 ms after task end; same pid; ALIVE |
| 22:26 | API-02b | Started | | second sample of the fixed AGY gate for repeatability (not a rerun of a failure), load 18.86 |
| 22:32 | API-02b | Completed | Pass | launchToTaskEndMs 184552 (idle anchor 162125); offline 60144; 94.5%; handoff to /delivery_engineer |
