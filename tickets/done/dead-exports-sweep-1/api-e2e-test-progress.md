| UTC 2026-12-20 | Case | Event | Result | Notes |
|---|---|---|---|---|
| 20:24:46 | API-01 | Started | | Check reusable revision and isolate base |
| 20:24:48 | API-01 | Completed | Pass in scope | IMP inputs unchanged; NAS-80 separate |
| 20:24:48 | API-02 | Started | | tests/e2e/node-access/node-access-model.e2e.test.ts |
| 20:25:37 | API-02 | Completed | Fail | 21 pass, 2 expected failures pending base check |
| 20:25:37 | API-03 | Started | | tests/e2e/node-access/node-access-model.e2e.test.ts |
| 20:26:16 | API-03 | Completed | Fail on base; comparison Pass | 23 identical outcomes, both failure details identical |
| 20:26:16 | API-04 | Started | | tests/e2e/memory-sync/memory-sync-api.e2e.test.ts |
| 20:27:53 | API-04 | Completed | Pass | 33/33 across remaining three files |
| 20:27:53 | API-05 | Started | | tests/unit/node-access/network-admission.test.ts |
| 20:27:57 | API-05 | Completed | Pass | Network admission with injected facts |
| 20:27:57 | API-05b | Started | | tests/e2e/node-access/node-access-model.e2e.test.ts |
| 20:28:58 | API-05b | Completed | Pass | Changing admission container flag alone restores all nine refusals and log |
| 20:28:58 | API-06 | Started | | Ticket graph |
| 20:33:47 | API-06 | Setup interrupted | Exit 2 | Git reported docker-compose symlink dirty before graph; checking content and index |
| 20:34:16 | API-06 | Resumed | | Clean local clone; same review and target commits, identical parser packages |
| 20:35:27 | API-06 | Completed | Pass | Clean clone at 441ad036eb vs 4452aedf72: 76/220/254, no new pairs or findings |
