# API/E2E Test Progress — small-reds-725

Read this first whenever the run is picked back up. Only add rows.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-03 19:01 | — | Load | | 45.20; no build or heavy run started |
| 19:05 | API-01 | Completed (review) | Pass | A3 screenshots: switch works; 727 banner in RSM-02, none in RSM-01 |
| 19:06 | API-02 | Completed (review) | Fail | F-01: RC-13 counts before start accept 638's boot-restore launch, so the wake paths are not proven |
| 19:07 | API-03 | Next Round | | the A1 file waits for F-01's fix |
| 2026-12-03 19:40 | API-02, API-03 | Completed | Pass | CR-001 reviewed (record path and fields match; non-empty record); whole file reused (61/61, load 11); 92.9%; handoff to /delivery_engineer |
