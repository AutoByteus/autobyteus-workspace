# API/E2E Test Progress

Ticket autobyteus-674 (person-avatar-674), round 1, code `3ed8a6c847` (handoff `de060194e9`). Working root `/tmp/api674`
(mine).

| Time (2026-11-30) | Case | Event | Note |
| --- | --- | --- | --- |
| 07:26 | — | Checkpoint | server `prebuild` and `build`, `build:mobile-web`: exit 0; load 202 |
| 07:27 | API-001 | Completed: Pass | built-server E2E 2/2 |
| 07:29 | API-002 | Checkpoint | probe stopped in setup: the Org send waited for a `TURN_COMPLETED` frame (90 s); changed to wait for the message in the member's projection |
| 07:30 | API-003 | Completed: Pass | MSP-124: own run picture, peer run icon, beta's picture never requested |
| 07:32 | API-002 | Completed: Pass | probe 9/9 including O-001 and P-002 |
| 07:33 | API-004 | Started | typechecks, server unit, integration, `codegen:check`, guards, audit, web suite; load 268 |
| 08:06 | API-004 | Checkpoint | all pass but `languageDetector.spec.ts` (Monaco `beforeAll` timed out at 10 s, load 455; fails alone at that load) |
| 08:07 | — | Checkpoint | my test code committed (`fb98445b12`); waiting for the load to fall |
| 08:27 | API-005 | Started | fresh clone of `fb98445b12`, load 117 |
| 08:35 | API-005 | Completed: Pass | install 0, build 0, both verify steps 0, no tracked change |
| 08:35 | API-004 | Completed: Pass | `languageDetector.spec.ts` alone at load 77: 38/38 |
