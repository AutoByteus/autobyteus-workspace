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

## Round 2 revalidation (fix `0bc3bd009f`; my checkout `/tmp/api708/clone-r2`)

| Time (2026-12-03) | Case | Event | Note |
| --- | --- | --- | --- |
| 05:44 | API-R2-08 | Completed: Pass | the four fixed files with `tests/unit/app-data-migrations`: 8 files, 71 tests |
| 05:44 | API-R2-07 | Started | the whole E2E as its own task; load 54 (daemons, CPU 54 % idle; deviation recorded) |
| 07:11 | API-R2-09 | Checkpoint | the custom-provider file alone on the base: 5 passed |
| 07:23 | API-R2-07 | Completed: Fail | `4 failed \| 218 passed \| 98 skipped (320)` files |
| 07:23 | API-R2-09 | Completed: Fail | alone at `0bc3bd009f`: `RUNNING, attempts 1` expected, `SUCCEEDED, attempts 2` received |
| 07:24 | DCF-E2E-007 | Rerun: Pass | alone, `8 passed \| 2 skipped` |
| 07:24 | RC-13 | Started | the whole remote-delegation file alone (RC-13 alone depends on earlier tests' state) |
| 07:38 | RC-13 | Rerun: Pass | the whole file alone, `61 passed (61)` |

## Round 2, IR-005 (fix `182ddfc860`)

| Time (2026-12-03) | Case | Event | Note |
| --- | --- | --- | --- |
| 07:43 | API-R2-10 | Completed: Pass | the file 5/5 at `182ddfc860` (load 72; narrow run) |
| 07:43 | API-R2-10b | Completed: fails as expected | the new file against the base server: `RUNNING, attempts 1`; base checkout restored |
