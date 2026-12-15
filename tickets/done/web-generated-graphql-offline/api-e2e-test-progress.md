| UTC | Case | Event | Result | Notes |
|---|---|---|---|---|
| 13:23:03 | API-01 | Started | | Review cached offline evidence |
| 13:23:13 | API-01 | Completed | Pass | Cached offline |
| 13:23:13 | API-02 | Started | | Check cold cache |
| 13:23:20 | API-02 | Completed | Pass | Online |
| 13:23:20 | API-03 | Started | | Check expected failures |
| 13:23:28 | API-03 | Completed | Pass | Expected failures observed; wait until 14:20 UTC before API-04 codegen. |
| 13:44:32 | API-04 | Started | | Host request withdrawn after restart; single-worker isolation probe |
| 13:46:02 | API-04 | Completed | Pass | Two spawns observed |
| 13:46:02 | API-05 | Started | | Check reused regression evidence |
| 13:46:14 | API-05 | Completed | Pass | Regression |
| 13:46:14 | API-06 | Started | | Sequential graph and web guards |
| 13:47:39 | API-06 | Checkpoint | | Sequential gates in progress; see evidence/API-06.log |
| 13:48:48 | API-06 | Checkpoint | | Web checks exit 0. Cycle preflight refused docker-compose symlink; inspect clean environment and retry only graph. |
| 13:51:09 | API-06 | Completed | Pass | Symlink hash matches HEAD. Same cycle command now completed: 0 new pairs. |
