# API/E2E Test Progress — autobyteus-708 Round 1

| Time (2026-12-03) | Case | Event | Note |
| --- | --- | --- | --- |
| 02:12 | — | Checkpoint | my checkout of `91019ace0d` under `/tmp/api708`; install, build, prepare |
| 02:14 | API-001 | Completed: Pass | the gated file: case 1 ✓; case 2 × at :235 (the accepted defect; the crash fired) |
| 02:16 | API-002, API-003 | Completed: Pass | token-usage 3/3; typecheck PASS; guards pass |
| 02:18 | API-004 | Completed: Pass (Reused) | IMP-02 bisect |

## Round 2 (code `04a9ab356e`; my checkout `/tmp/api708/clone-r2`)

| Time (2026-12-03) | Case | Event | Note |
| --- | --- | --- | --- |
| 03:19 | — | Checkpoint | checkout built and prepared |
| 03:23 | API-R2-05 | Completed: Pass | typecheck PASS |
| 03:36 | API-R2-06 | Checkpoint | unit: 4 failed (registry positions) |
| 03:40 | API-R2-06 | Checkpoint | integration: 1 failed (the file watcher) |
| 03:43 | API-R2-04 | Completed: Pass | released-build upgrade 2/2 |
| 03:43–05:22 | API-R2-07 | Started, then stopped | the whole E2E stopped by my task's 2-hour limit after 293 files (0 failed): Next Round |
| 05:24 | API-R2-06 | Completed: Fail | the four files: Round 1 37 passed, Round 2 4 failed; the watcher alternating: passes 2/2 on Round 2 and 3/3 on Round 1 after its failures (fseventsd busy) |
