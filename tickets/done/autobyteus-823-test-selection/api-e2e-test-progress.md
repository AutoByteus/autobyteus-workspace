# API/E2E Test Progress: autobyteus-823

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases and Round 2 Plan

## Round 1

I did not keep this log while the cases ran. No `Started` or `Completed` rows are reconstructed here. Each case's
result rests on its own output in `evidence/api-e2e/`, and the long runs (API-02, API-06, API-10, API-11, API-12)
carry their commit and start time inside those files.

## Round 2

| Time (CET, 2026-12-13) | Case | Event | Result / Note |
| --- | --- | --- | --- |
| 19:49:31 | API-24 | Started | |
| 19:49:46 | API-24 | Completed | Pass: 38 edited test files, 0 token differences; control differs |
| 19:49:46 | API-08 | Started | |
| 19:49:53 | API-08 | Completed | Pass: 294 locations, 0 missing (7 missing on round 1's commit) |
| 19:50:41 | API-07 | Started | |
| 19:53:02 | API-07 | Completed | Pass: plain rm refused (O-1 fixed); new refusals work; observations J11a (commented import counts), J14a (unregistered package test) |
| 19:53:02 | API-01 | Started | |
| 19:53:17 | API-01 | Completed | Pass: 3,573 files, 65 groups, 51 case modules (38 phone, 13 desktop), 0 key mismatches |
| 19:53:42 | API-10 | Started | |
| 19:54:05 | API-10 | Completed | Pass: 27 of 27 |
| 19:54:05 | API-14 | Started | |
| 19:56:23 | API-14 | Completed | Pass: personal fba99dbaf6 merges clean, check OK; 4 branches re-merged; 708 broken import and 792 conflicts and uncovered files as before |
| 19:56:23 | API-04 | Started | comment paths only |
| 19:59:37 | API-04 | Completed | Pass: 0 stale comment paths (29 in 25 files on round 1's commit) |
| 19:59:37 | API-15 | Started | layer-key block only |
| 19:59:50 | API-15 | Completed | Pass: only the layer-key block changed; 46 printed keys all have a row |
| 19:59:50 | API-05 | Started | |
| 20:03:22 | API-05 | Note | test:engine-config 33 of 33 pass (20:01:55-20:03:14) |
| 20:03:43 | API-25 | Started | stored-model-not-offered-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases G5-001,G5-002,G5-003` (load 56.3) |
| 20:06:22 | API-25 | Completed | stored-model-not-offered-cases.mjs: exit 0, ran 3/3, passed 3, 2.6 min |
| 20:06:22 | API-25 | Started | tool-list-update-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases TLU-001` (load 27.5) |
| 20:07:53 | API-25 | Completed | tool-list-update-cases.mjs: exit 0, ran 1/1, passed 1, 1.5 min |
| 20:07:53 | API-25 | Started | skill-improvement-removal-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases SIR-001,SIR-002` (load 20.7) |
| 20:10:25 | API-25 | Completed | skill-improvement-removal-cases.mjs: exit 0, ran 2/2, passed 2, 2.5 min |
| 20:10:25 | API-25 | Started | delegated-copy-own-file-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases DCR-001,DCR-002,DCR-003` (load 33.5) |
| 20:15:29 | API-25 | Completed | delegated-copy-own-file-cases.mjs: exit 0, ran 3/3, passed 3, 5.1 min |
| 20:15:29 | API-25 | Started | stopped-delegator-org-lookups-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/stopped-delegator-views-probe.mjs --cases SDV-08` (load 41.6) |
| 20:17:08 | API-25 | Completed | stopped-delegator-org-lookups-cases.mjs: exit 0, ran 1/1, passed 1, 1.7 min |
| 20:17:08 | API-25 | Started | large-runs-load-less-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases LRL-001,LRL-002,LRL-003,LRL-004,LRL-005` (load 37.7) |
| 20:20:44 | API-25 | Completed | large-runs-load-less-cases.mjs: exit 0, ran 5/5, passed 5, 3.6 min |
| 20:20:44 | API-25 | Started | run-expand-motion-live-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases RXM-001,RXM-002,RXM-003` (load 26.2) |
| 20:22:04 | API-25 | Completed | run-expand-motion-live-cases.mjs: exit 0, ran 3/3, passed 3, 1.3 min |
| 20:22:04 | API-25 | Started | workspace-views-chooser-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases WVC-001,WVC-002,WVC-003,WVC-004` (load 21.1) |
| 20:25:02 | API-25 | Completed | workspace-views-chooser-cases.mjs: exit 0, ran 4/4, passed 4, 3.0 min |
| 20:25:02 | API-25 | Started | project-manager-ux-task-locator-cases.mjs: `node autobyteus-web/tests/e2e/projects/project-manager-ux-probe.mjs --cases PMU-020,PMU-021,PMU-022,PMU-023,PMU-024,PMU-025` (load 31.2) |
| 20:26:35 | API-25 | Completed | project-manager-ux-task-locator-cases.mjs: exit 0, ran 6/6, passed 6, 1.5 min |
| 20:26:35 | API-25 | Started | projects-voice-cases.mjs: `node autobyteus-web/tests/e2e/projects/projects-feature-probe.mjs --voice-input` (load 41.0) |
| 20:28:39 | API-25 | Completed | projects-voice-cases.mjs: exit 0, ran 6/6, passed 6, 2.1 min |
| 20:28:39 | API-25 | Started | switch-settings-cases.mjs: `node autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=all` (load 20.0) |
| 20:29:25 | API-25 | Completed | switch-settings-cases.mjs: exit 1, ran 0/7, passed 0, 0.8 min |
| 20:29:25 | API-25 | Started | agent-settings-focused-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases AFS-001,AFS-002,AFS-003` (load 15.0) |
| 20:29:59 | API-25 | Note | switch-settings attempt 1: no mobile bundle in the clone (server 404 on /mobile); module header requires build:mobile-web. Rerun after building it |
| 20:33:01 | API-25 | Completed | agent-settings-focused-cases.mjs: exit 0, ran 3/3, passed 3, 3.6 min |
| 20:33:01 | API-25 | Started | settings-saved-model-refresh-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases SSR-001,SSR-002,SSR-003,SSR-004` (load 17.4) |
| 20:36:41 | API-25 | Completed | settings-saved-model-refresh-cases.mjs: exit 1, ran 4/4, passed 3, 3.7 min |
| 20:37:17 | API-25 | Note | SSR-002 failed on attempt 1 (4 of 4 ran): a UI row count read without waiting; stored engineer launch unchanged. Rerun planned |
| 20:37:46 | API-25 | Started | switch-settings-cases.mjs: `node autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=all` (load 39.5) |
| 20:39:13 | API-25 | Completed | switch-settings-cases.mjs: exit 1, ran 7/7, passed 6, 1.5 min |
| 20:39:13 | API-25 | Started | settings-saved-model-refresh-cases.mjs: `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases SSR-001,SSR-002,SSR-003,SSR-004` (load 58.0) |
| 20:42:53 | API-25 | Completed | settings-saved-model-refresh-cases.mjs: exit 1, ran 4/4, passed 3, 3.7 min |
| 20:43:13 | API-25 | Note | rerun after build:mobile-web: switch-settings 7 of 7 ran, SW-dirty failed; SSR-002 failed again. Base run of both commands started |
| 20:51:11 | API-25 | Note | base run done: SW-dirty and SSR-002 fail identically on 0c5c22e231; FU-012, FU-013 added and sent to /solution_designer (urgent) |
| 20:51:11 | API-06 | Started | test:e2e:mobile-shell with the case ids of all 38 phone modules |
| 20:51:29 | API-06 | Note | stopped by me right after start: machine load 390 to 420 (an iOS Simulator booting, not mine). To be started again |
| 20:55:16 | API-06 | Note | static gate read: the probe imports 38 modules and calls each unconditionally (789 through 781, line 635) |
| 20:55:16 | API-06 | Started | one case id from each of the 38 modules (38 ids), load 535.69 |
| 21:23:56 | API-05 | Completed | Pass: 21 vitest and package keys 3,288 files 0 not run; test:engine-config 33/33; record-released 1 pass; verify-packed exit 0 (npm and pnpm) |
| 21:23:56 | API-06 | Completed | Pass with notes: 37 of 38 modules ran a case; 106/107 module is env-gated; 789-1 fails after 781-1 only (same on base, FU-016); 121 timed out at load 556 and passed on rerun |
| 21:26:42 | — | Note | round 2 result: Pass, 94%; report, revision record and follow-ups written; scratch folders deleted |
