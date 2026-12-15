# API/E2E test progress — 844 (UTC)
See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md.

| Time | ID | Event | Result | Note |
|---|---|---|---|---|
| 2026-12-15 07:34:55 | API-01 | Started | - | cycles;  8:34  up 2 days,  1:23, 8 users, load averages: 31.65 46.16 55.21 |
| 2026-12-15 07:34:55 | API-01 | Checkpoint | exit 2 | cycles: inspect log |
| 2026-12-15 07:35:02 | API-01 | Started | - | parsers;  8:35  up 2 days,  1:23, 8 users, load averages: 30.39 45.66 54.98 |
| 2026-12-15 07:35:07 | API-01 | Checkpoint | exit 0 | parsers: inspect log |
| 2026-12-15 07:35:28 | API-01 | Completed | Pass | 5 dispositions as IMP-16 |
| 2026-12-15 07:35:46 | API-02 | Started | - | setup;  8:35  up 2 days,  1:24, 8 users, load averages: 50.52 48.15 55.37 |
| 2026-12-15 07:35:49 | API-02 | Checkpoint | exit 0 | setup: inspect log |
| 2026-12-15 07:35:49 | API-02 | Started | - | build;  8:35  up 2 days,  1:24, 8 users, load averages: 58.09 49.76 55.90 |
| 2026-12-15 07:36:17 | API-02 | Checkpoint | exit 0 | build: inspect log |
| 2026-12-15 07:36:25 | API-02 | Started | - | studio;  8:36  up 2 days,  1:25, 8 users, load averages: 70.42 53.95 57.19 |
| 2026-12-15 07:36:45 | API-02 | Checkpoint | exit 0 | studio: inspect log |
| 2026-12-15 07:36:58 | API-02 | Completed | Pass | Studio 9/9 |
| 2026-12-15 07:37:37 | API-09 | Started | - | standalone;  8:37  up 2 days,  1:26, 8 users, load averages: 69.78 57.57 58.33 |
| 2026-12-15 07:37:44 | API-09 | Checkpoint | exit 0 | standalone: inspect log |
| 2026-12-15 07:37:56 | API-09 | Completed | Pass | standalone real switch, continued once |
| 2026-12-15 07:38:10 | API-06 | Started | - | prepare;  8:38  up 2 days,  1:26, 8 users, load averages: 77.55 60.89 59.51 |
| 2026-12-15 07:38:16 | API-06 | Checkpoint | exit 0 | prepare: inspect log |
| 2026-12-15 07:38:43 | API-07 | Started | - | released;  8:38  up 2 days,  1:27, 8 users, load averages: 105.75 69.94 62.87 |
| 2026-12-15 07:39:52 | API-07 | Checkpoint | exit 0 | released: inspect log |
| 2026-12-15 07:40:10 | API-07 | Completed | Pass | released UI 9/9; old failure action |
| 2026-12-15 07:40:10 | API-08 | Started | - | old-build;  8:40  up 2 days,  1:28, 8 users, load averages: 104.38 79.33 67.21 |
| 2026-12-15 07:40:20 | API-08 | Checkpoint | exit 2 | old-build: inspect log |
| 2026-12-15 07:40:29 | API-08 | Started | - | old-complete;  8:40  up 2 days,  1:29, 8 users, load averages: 110.63 82.31 68.55 |
| 2026-12-15 07:40:54 | API-08 | Checkpoint | exit 1 | old-complete: inspect log |
| 2026-12-15 07:41:07 | API-08 | Started | - | old-stamp;  8:41  up 2 days,  1:29, 8 users, load averages: 102.17 83.71 69.70 |
| 2026-12-15 07:41:08 | API-08 | Checkpoint | exit 0 | old-stamp: inspect log |
| 2026-12-15 07:41:08 | API-08 | Started | - | oldserver;  8:41  up 2 days,  1:29, 8 users, load averages: 102.17 83.71 69.70 |
| 2026-12-15 07:42:12 | API-08 | Checkpoint | exit 0 | oldserver: inspect log |
| 2026-12-15 07:42:26 | API-08 | Completed | Pass | new SDK on v1.5.17 UI 9/9 |
| 2026-12-15 07:42:26 | API-10 | Started | - | journey;  8:42  up 2 days,  1:31, 8 users, load averages: 67.50 77.62 68.60 |
| 2026-12-15 07:42:52 | API-10 | Checkpoint | exit 1 | journey: inspect log |
| 2026-12-15 07:43:08 | API-10 | Started | - | button;  8:43  up 2 days,  1:31, 8 users, load averages: 47.01 70.79 66.56 |
| 2026-12-15 07:43:38 | API-10 | Checkpoint | exit 0 | button: inspect log |
| 2026-12-15 07:43:53 | API-10 | Checkpoint | Pass | desktop; original search failed (no results from initial Codex), one lead and draft after continue |
| 2026-12-15 07:43:53 | API-06 | Started | - | mobile-setup;  8:43  up 2 days,  1:32, 8 users, load averages: 34.03 64.16 64.34 |
| 2026-12-15 07:43:53 | API-06 | Checkpoint | exit 0 | mobile-setup: inspect log |
| 2026-12-15 07:44:03 | API-06 | Started | - | mobile-build;  8:44  up 2 days,  1:32, 8 users, load averages: 31.19 62.56 63.77 |
| 2026-12-15 07:44:03 | API-06 | Checkpoint | exit 1 | mobile-build: inspect log |
| 2026-12-15 07:44:17 | API-06 | Started | - | web-deps;  8:44  up 2 days,  1:32, 8 users, load averages: 28.20 60.35 62.96 |
| 2026-12-15 07:44:23 | API-06 | Checkpoint | exit 0 | web-deps: inspect log |
| 2026-12-15 07:44:23 | API-06 | Started | - | phone-bundle;  8:44  up 2 days,  1:33, 8 users, load averages: 28.10 59.79 62.75 |
| 2026-12-15 07:44:51 | API-06 | Checkpoint | exit 0 | phone-bundle: inspect log |
| 2026-12-15 07:46:29 | API-11 | Started | - | race;  8:46  up 2 days,  1:35, 8 users, load averages: 17.12 45.25 56.57 |
| 2026-12-15 07:46:59 | API-11 | Checkpoint | exit 0 | race: inspect log |
| 2026-12-15 07:47:07 | API-09 | Started | - | gates;  8:47  up 2 days,  1:35, 8 users, load averages: 14.68 41.10 54.53 |
| 2026-12-15 07:47:13 | API-09 | Checkpoint | exit 0 | gates: inspect log |
| 2026-12-15 07:47:13 | API-09 | Started | - | types-server;  8:47  up 2 days,  1:35, 8 users, load averages: 14.22 40.56 54.26 |
| 2026-12-15 07:48:05 | API-09 | Checkpoint | exit 1 | types-server: inspect log |
| 2026-12-15 07:48:05 | API-09 | Started | - | types-web;  8:48  up 2 days,  1:36, 8 users, load averages: 10.76 35.60 51.64 |
| 2026-12-15 07:48:44 | API-11 | Checkpoint | Pass | paired phone and desktop: one claim, one new turn |
| 2026-12-15 07:49:29 | API-09 | Checkpoint | exit 0 | types-web: inspect log |
| 2026-12-15 07:49:34 | API-10 | Started | - | restart;  8:49  up 2 days,  1:38, 8 users, load averages: 16.63 30.91 48.21 |
| 2026-12-15 07:50:13 | API-10 | Checkpoint | exit 0 | restart: inspect log |
| 2026-12-15 07:50:13 | API-09 | Started | - | all-deps;  8:50  up 2 days,  1:38, 8 users, load averages: 37.10 33.84 48.46 |
| 2026-12-15 07:50:15 | API-09 | Checkpoint | exit 0 | all-deps: inspect log |
| 2026-12-15 07:50:15 | API-09 | Started | - | types-complete;  8:50  up 2 days,  1:38, 8 users, load averages: 37.10 33.84 48.46 |
| 2026-12-15 07:50:31 | API-10 | Checkpoint | Pass | restart and phone return, fourth switch, next search configured model |
| 2026-12-15 07:51:07 | API-09 | Checkpoint | exit 0 | types-complete: inspect log |
| 2026-12-15 07:51:12 | API-11 | Started | - | stale;  8:51  up 2 days,  1:39, 8 users, load averages: 68.94 43.47 51.13 |
| 2026-12-15 07:51:43 | API-11 | Checkpoint | exit 0 | stale: inspect log |
| 2026-12-15 07:51:43 | API-09 | Started | - | cycles;  8:51  up 2 days,  1:40, 8 users, load averages: 81.55 49.74 53.12 |
| 2026-12-15 07:51:49 | API-09 | Checkpoint | exit 0 | cycles: inspect log |
| 2026-12-15 07:51:49 | API-03 | Started | - | agent-presentation;  8:51  up 2 days,  1:40, 8 users, load averages: 81.34 50.22 53.27 |
| 2026-12-15 07:51:50 | API-03 | Checkpoint | exit 0 | agent-presentation: inspect log |
| 2026-12-15 07:51:51 | API-03 | Started | - | collaboration-stream;  8:51  up 2 days,  1:40, 8 users, load averages: 81.34 50.22 53.27 |
| 2026-12-15 07:51:52 | API-03 | Checkpoint | exit 0 | collaboration-stream: inspect log |
| 2026-12-15 07:51:52 | API-03 | Started | - | team-stream;  8:51  up 2 days,  1:40, 8 users, load averages: 80.75 50.62 53.39 |
| 2026-12-15 07:51:54 | API-03 | Checkpoint | exit 0 | team-stream: inspect log |
| 2026-12-15 07:51:54 | API-03 | Started | - | application-agent-conversation;  8:51  up 2 days,  1:40, 8 users, load averages: 80.75 50.62 53.39 |
| 2026-12-15 07:52:23 | API-03 | Checkpoint | exit 0 | application-agent-conversation: inspect log |
| 2026-12-15 07:52:24 | API-03 | Started | - | standalone-application-configuration;  8:52  up 2 days,  1:41, 8 users, load averages: 82.51 54.13 54.58 |
| 2026-12-15 07:52:29 | API-03 | Checkpoint | exit 0 | standalone-application-configuration: inspect log |
| 2026-12-15 07:52:29 | API-03 | Started | - | runtime-switch-members-built-server;  8:52  up 2 days,  1:41, 8 users, load averages: 81.43 54.38 54.67 |
| 2026-12-15 07:52:43 | API-03 | Checkpoint | exit 0 | runtime-switch-members-built-server: inspect log |
| 2026-12-15 07:52:44 | API-03 | Started | - | runtime-switch-native-built-server;  8:52  up 2 days,  1:41, 8 users, load averages: 90.98 57.77 55.87 |
| 2026-12-15 07:53:23 | API-09 | Completed | Pass | see Cases for gates and state checks |
| 2026-12-15 07:53:23 | API-11 | Completed | Pass | see Cases for gates and state checks |
| 2026-12-15 07:53:59 | API-03 | Checkpoint | exit 0 | runtime-switch-native-built-server: inspect log |
| 2026-12-15 07:53:59 | API-03 | Started | - | turn-failure-continue-built-server;  8:53  up 2 days,  1:42, 8 users, load averages: 95.81 66.62 59.39 |
| 2026-12-15 07:57:55 | API-03 | Checkpoint | exit 0 | turn-failure-continue-built-server: inspect log |
| 2026-12-15 07:57:58 | API-10 | Started | - | routing;  8:57  up 2 days,  1:46, 8 users, load averages: 24.37 50.97 55.14 |
| 2026-12-15 07:58:18 | API-03 | Completed | Pass | 81 contracts; 52 built-server, TFC-14/15 excluded |
| 2026-12-15 07:58:26 | API-10 | Checkpoint | exit 1 | routing: inspect log |
| 2026-12-15 07:58:48 | API-10 | Started | - | bound;  8:58  up 2 days,  1:47, 8 users, load averages: 17.55 45.04 52.71 |
| 2026-12-15 07:59:16 | API-10 | Checkpoint | exit 0 | bound: inspect log |
| 2026-12-15 07:59:16 | API-10 | Started | - | compare;  8:59  up 2 days,  1:47, 8 users, load averages: 16.91 42.67 51.63 |
| 2026-12-15 07:59:27 | API-10 | Checkpoint | exit 0 | compare: inspect log |
| 2026-12-15 07:59:28 | API-10 | Started | - | first;  8:59  up 2 days,  1:48, 8 users, load averages: 18.75 41.85 51.18 |
| 2026-12-15 07:59:58 | API-10 | Checkpoint | exit 0 | first: inspect log |
| 2026-12-15 07:59:58 | API-06 | Started | - | current;  8:59  up 2 days,  1:48, 8 users, load averages: 14.67 38.69 49.71 |
| 2026-12-15 08:00:38 | API-10 | Completed | Pass | same suggestion in both pickers; first turn and header refusal |
| 2026-12-15 08:01:05 | API-06 | Checkpoint | exit 0 | current: inspect log |
| 2026-12-15 08:01:05 | API-06 | Started | - | lead-radar.phone;  9:01  up 2 days,  1:49, 8 users, load averages: 16.61 34.47 47.31 |
| 2026-12-15 08:01:19 | API-06 | Checkpoint | exit 0 | lead-radar.phone: inspect log |
| 2026-12-15 08:01:19 | API-06 | Started | - | lead-radar;  9:01  up 2 days,  1:49, 8 users, load averages: 16.40 33.54 46.75 |
| 2026-12-15 08:05:25 | API-06 | Checkpoint | exit 0 | lead-radar: inspect log |
| 2026-12-15 08:05:25 | API-06 | Started | - | search-deletion;  9:05  up 2 days,  1:54, 8 users, load averages: 33.84 40.16 46.75 |
| 2026-12-15 08:05:38 | API-06 | Checkpoint | exit 0 | search-deletion: inspect log |
| 2026-12-15 08:05:38 | API-02 | Started | - | sibling;  9:05  up 2 days,  1:54, 8 users, load averages: 30.03 38.98 46.21 |
| 2026-12-15 08:05:44 | API-02 | Checkpoint | exit 0 | sibling: inspect log |
| 2026-12-15 08:05:44 | API-06 | Started | - | older;  9:05  up 2 days,  1:54, 8 users, load averages: 31.95 39.23 46.25 |
| 2026-12-15 08:06:05 | API-02 | Completed | Pass | two-member isolation also confirmed |
| 2026-12-15 08:06:05 | API-06 | Checkpoint | Pass | 41 cases including current UI, phone and deletion; upgrade separate |
| 2026-12-15 08:06:19 | API-06 | Checkpoint | exit 0 | older: inspect log |
| 2026-12-15 08:06:19 | API-06 | Started | - | upgrade;  9:06  up 2 days,  1:54, 8 users, load averages: 36.35 40.10 46.32 |
| 2026-12-15 08:06:28 | API-06 | Checkpoint | exit 1 | upgrade: inspect log |
| 2026-12-15 08:06:45 | API-06 | Started | - | repack;  9:06  up 2 days,  1:55, 8 users, load averages: 37.72 39.99 46.09 |
| 2026-12-15 08:06:46 | API-06 | Checkpoint | exit 0 | repack: inspect log |
| 2026-12-15 08:06:46 | API-06 | Started | - | clean;  9:06  up 2 days,  1:55, 8 users, load averages: 37.72 39.99 46.09 |
| 2026-12-15 08:06:54 | API-06 | Checkpoint | exit 0 | clean: inspect log |
| 2026-12-15 08:06:54 | API-04 | Started | - | clone;  9:06  up 2 days,  1:55, 8 users, load averages: 35.71 39.48 45.84 |
| 2026-12-15 08:07:23 | API-06 | Completed | Pass | 42/42; known 789 FU-005 tar sidecars avoided, application digests identical |
| 2026-12-15 08:08:41 | API-04 | Checkpoint | exit 0 | clone: inspect log |
| 2026-12-15 08:08:42 | API-04 | Started | - | verify;  9:08  up 2 days,  1:57, 8 users, load averages: 18.97 32.88 42.52 |
| 2026-12-15 08:11:04 | API-04 | Checkpoint | exit 0 | verify: inspect log |
| 2026-12-15 08:11:04 | API-05 | Started | - | clone;  9:11  up 2 days,  1:59, 8 users, load averages: 15.58 27.43 38.93 |
| 2026-12-15 08:12:03 | API-04 | Completed | Pass | verify steps 0–6, all four local npm dry runs; no publication |
| 2026-12-15 08:12:41 | API-05 | Checkpoint | exit 0 | clone: inspect log |
| 2026-12-15 08:12:41 | API-05 | Started | - | package;  9:12  up 2 days,  2:01, 8 users, load averages: 24.28 26.02 37.09 |
| 2026-12-15 08:19:50 | API-05 | Checkpoint | exit 0 | package: inspect log |
| 2026-12-15 08:19:54 | API-12 | Started | - | packaged;  9:19  up 2 days,  2:08, 8 users, load averages: 60.32 51.67 45.60 |
| 2026-12-15 08:20:05 | API-12 | Checkpoint | exit 4 | packaged: inspect log |
| 2026-12-15 08:20:08 | API-05 | Completed | Pass | unsigned mac arm64 fresh clone, engine and terminal checks |
| 2026-12-15 08:20:19 | API-12 | Started | - | reconnect;  9:20  up 2 days,  2:08, 8 users, load averages: 49.10 49.63 45.03 |
| 2026-12-15 08:21:35 | API-12 | Checkpoint | exit 1 | reconnect: inspect log |
| 2026-12-15 08:21:41 | API-12 | Started | - | role;  9:21  up 2 days,  2:10, 8 users, load averages: 24.62 41.65 42.39 |
| 2026-12-15 08:22:04 | API-12 | Checkpoint | exit 1 | role: inspect log |
| 2026-12-15 08:22:11 | API-12 | Started | - | window;  9:22  up 2 days,  2:10, 8 users, load averages: 22.12 39.50 41.59 |
| 2026-12-15 08:22:25 | API-12 | Checkpoint | exit 1 | window: inspect log |
| 2026-12-15 08:22:30 | API-12 | Started | - | renderer;  9:22  up 2 days,  2:11, 8 users, load averages: 21.97 38.33 41.12 |
| 2026-12-15 08:22:57 | API-12 | Checkpoint | exit 0 | renderer: inspect log |
| 2026-12-15 08:23:18 | API-12 | Completed | Pass | packaged renderer, actual node, isolated-app stop confirmed |
| 2026-12-15 08:27:44 | API-12 | Completed | Pass | Evidence retained. After platform restart, confirmed worktree deregistered, no owned child remaining, scratch removal complete. |
