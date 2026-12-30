# API/E2E Test Progress

See api-e2e-execution-coverage-report.md

|Time|Case|Event|Result|Note|
|---|---|---|---|---|
| 2026-12-30 14:47:54 | API-01 | Started |  |  |
| 2026-12-30 14:47:54 | API-01 | Completed | Pass | reviewed server and contract receipts |
| 2026-12-30 14:47:54 | API-02 | Started |  |  |
| 2026-12-30 14:47:54 | API-02 | Completed | Pass | latest matching IR checks |
| 2026-12-30 14:47:54 | API-03 | Started |  |  |
| 2026-12-30 14:48:08 | API-03 | Completed | Not Tested | No vault listener for live cases |
| 2026-12-30 14:48:08 | API-10 | Started |  | live eligibility |
| 2026-12-30 14:48:08 | API-10 | Completed | Not Tested | no approved provider path |
| 2026-12-30 14:48:24 | API-04 | Started |  |  |
| 2026-12-30 14:48:49 | API-04 | Completed | Pass |  |
| 2026-12-30 14:52:20 | API-20 | Started |  | narrow catalog and syntax before heavy checks |
| 2026-12-30 14:52:35 | API-20 | Checkpoint |  | catalog OK; waiting for test changes + final clean commit |
| 2026-12-30 14:52:35 | API-06 | Started |  | individual credential-free files, one worker |
| 2026-12-30 14:52:51 | API-06 | Checkpoint |  | vite could not resolve SDK before collecting; prepare only package first |
| 2026-12-30 14:53:46 | API-06 | Completed | Pass | SDK build before four targeted files |
| 2026-12-30 14:56:53 | API-07 | Started |  | narrow run: native and Codex, synthetic |
| 2026-12-30 14:57:24 | API-07 | Checkpoint |  | native + codex passed, local Claude and AGY now |
| 2026-12-30 14:58:10 | API-07 | Checkpoint |  | Claude + AGY passed, Grok and DeepSeek local |
| 2026-12-30 14:59:05 | API-07 | Completed | Pass | 18 passed, six tool offers observed; scripted endpoint, not live inference |
| 2026-12-30 14:59:05 | API-05 | Started |  | load 38: narrow path architecture and setup first, one worker |
| 2026-12-30 15:00:07 | API-05 | Checkpoint |  | 184 passed, 1 stale registration list; no product defect |
| 2026-12-30 15:00:24 | API-05 | Checkpoint |  | stale registration updated, all 26 passing; startup companion already current |
| 2026-12-30 15:00:24 | API-07 | Started |  | new assertion RTT-01 in one file only |
| 2026-12-30 15:01:11 | API-07 | Completed | Pass | Added assertion six runtimes 6/6; other 12 already passed |
| 2026-12-30 15:01:30 | API-21 | Started |  | offline restart via linked_skills, no rate assertions |
| 2026-12-30 15:01:57 | API-21 | Completed | Pass | fixture ask and in-process restart; model not scored |
| 2026-12-30 15:02:45 | API-05 | Checkpoint |  | narrow, one native history test file |
| 2026-12-30 15:03:27 | API-05 | Checkpoint |  | native accepted history 2/2; W others only one worker |
| 2026-12-30 15:04:02 | API-05 | Checkpoint |  | 18/18 W others; existing .nuxt, no prepare necessary |
| 2026-12-30 15:04:19 | API-05 | Checkpoint |  | 19.40 load; serial integration prepare, targeted integrations, conversation order |
| 2026-12-30 15:07:53 | API-05 | Completed | Pass | architecture after fixture correction; web, 52 integrations, order |
| 2026-12-30 15:07:53 | API-08 | Started |  | demo then device builds, DEC-020 |
| 2026-12-30 15:09:16 | API-08 | Checkpoint |  | demo (285 operations) and production ready |
| 2026-12-30 15:09:42 | API-08 | Completed | Pass | demo, production, video harness started and stopped |
| 2026-12-30 15:10:16 | API-12 | Started | | MSP-1016-2 … mobile1 |
| 2026-12-30 15:10:22 | API-12 | Checkpoint | | MSP-1016-2 Pass mobile1 |
| 2026-12-30 15:10:22 | API-14 | Started | | MSP-1016-3 … mobile1 |
| 2026-12-30 15:10:24 | API-14 | Checkpoint | | MSP-1016-3 Pass mobile1 |
| 2026-12-30 15:10:24 | API-17 | Started | | MSP-1016-4 … mobile1 |
| 2026-12-30 15:10:48 | API-12 | Completed | Pass | MSP-1016-2 real viewer text x2, verdicts read |
| 2026-12-30 15:10:48 | API-14 | Completed | Pass | MSP-1016-3 one partial combined message, two closed lines |
| 2026-12-30 15:11:28 | API-17 | Checkpoint | | MSP-1016-4 Fail mobile1 |
| 2026-12-30 15:11:28 | API-15 | Started | | MSP-1016-6 … mobile1 |
| 2026-12-30 15:11:45 | API-17 | Checkpoint |  | probe expected unprefixed message; beta read precisely alpha-node owner header then full answers and responded OK; assert actual peer convention and rerun |
| 2026-12-30 15:12:10 | API-15 | Checkpoint | | MSP-1016-6 Pass mobile1 |
| 2026-12-30 15:12:10 | API-18 | Started | | MSP-1016-7 … mobile1 |
| 2026-12-30 15:12:17 | API-18 | Checkpoint | | MSP-1016-7 Pass mobile1 |
| 2026-12-30 15:12:17 | API-19 | Started | | MSP-1016-8 … mobile1 |
| 2026-12-30 15:12:24 | API-15 | Completed | Pass | MSP-1016-6 initial top and wheel anchor before/after |
| 2026-12-30 15:12:33 | API-19 | Checkpoint | | MSP-1016-8 Pass mobile1 |
| 2026-12-30 15:12:33 | API-16 | Started | | MSP-1016-9 … mobile1 |
| 2026-12-30 15:12:52 | API-19 | Completed | Pass | MSP-1016-8 still waiting on owner before read then both clear |
| 2026-12-30 15:12:52 | API-18 | Checkpoint |  | assertions passed, app logged intentional loss as in MSP-86; classify exact console line for this case and rerun |
| 2026-12-30 15:13:38 | API-16 | Checkpoint | | MSP-1016-9 Fail mobile1 |
| 2026-12-30 15:13:38 | API-11 | Started | | MSP-1016-1 … mobile1 |
| 2026-12-30 15:13:49 | API-11 | Checkpoint | | MSP-1016-1 Pass mobile1 |
| 2026-12-30 15:13:50 | API-16 | Checkpoint |  | marks moved correctly; get_agent_status not enabled on fixture manager, add tool and read structured result |
| 2026-12-30 15:13:54 | API-13 | Started | | MSP-1016-5 … mobile1 |
| 2026-12-30 15:13:56 | API-13 | Checkpoint | | MSP-1016-5 Pass mobile1 |
| 2026-12-30 15:13:59 | API-11 | Completed | Pass | MSP-1016-1 same request ID, new PID, three requireds, ordered multiple answers, optional omitted; owner closes |
| 2026-12-30 15:14:05 | API-13 | Completed | Pass | MSP-1016-5 RFB stream and removal |
| 2026-12-30 15:14:12 | API-09 | Started |  | new commit clone b85169a0db, no inherited products; shared package manager caches only |
| 2026-12-30 15:15:59 | API-09 | Checkpoint |  | clone, hygiene, licensing and install ok; building |
| 2026-12-30 15:19:40 | API-09 | Checkpoint |  | fresh W typecheck passed 0 production errors; 84/84 baseline, server and renderer generated |
| 2026-12-30 15:22:47 | API-09 | Completed | Pass | clean macOS arm64 package and terminal/runtime checks |
| 2026-12-30 15:23:22 | API-17 | Started | | MSP-1016-4 … mobile2 |
| 2026-12-30 15:23:28 | API-17 | Checkpoint | | MSP-1016-4 Pass mobile2 |
| 2026-12-30 15:23:28 | API-18 | Started | | MSP-1016-7 … mobile2 |
| 2026-12-30 15:23:34 | API-18 | Checkpoint | | MSP-1016-7 Pass mobile2 |
| 2026-12-30 15:23:34 | API-16 | Started | | MSP-1016-9 … mobile2 |
| 2026-12-30 15:23:36 | API-17 | Completed | Pass | MSP-1016-4 delegated agent on beta reads form then ordinary message |
| 2026-12-30 15:23:43 | API-18 | Completed | Pass | MSP-1016-7 draft, lost send notice and successful retry |
| 2026-12-30 15:23:44 | API-16 | Checkpoint | | MSP-1016-9 Pass mobile2 |
| 2026-12-30 15:23:44 | API-16 | Started | | MSP-1016-10 … mobile2 |
| 2026-12-30 15:24:03 | API-16 | Completed | Pass | MSP-1016-9 one status per run then none |
| 2026-12-30 15:24:23 | API-16 | Checkpoint | | MSP-1016-10 Fail mobile2 |
| 2026-12-30 15:24:23 | API-16 | Started | | MSP-1016-11 … mobile2 |
| 2026-12-30 15:24:31 | API-16 | Checkpoint | | MSP-1016-11 Pass mobile2 |
| 2026-12-30 15:24:52 | API-16 | Completed | Fail | AC-009 archive row gone, paired phone still open after 20s; deletion works |
| 2026-12-30 15:24:52 | API-16 | Completed | Pass | MSP-1016-11 nested Team marks, removing delegator and closing task clear requests |
| 2026-12-30 15:24:52 | API-22 | Started |  | fresh Electron via isolated-app, attached owned node |
| 2026-12-30 15:26:08 | API-22 | Checkpoint |  | desktop questions and first viewer passed. 1200px window uses drawer; click real backdrop to return before second file, resume at review. |
| 2026-12-30 15:28:35 | API-16 | Started |  | diagnostic: fresh /ws/user-action-requests twice after archive and delete, no app code edits |
| 2026-12-30 15:29:08 | API-16 | Started | | MSP-1016-10 … mobile3 |
| 2026-12-30 15:29:08 | API-22 | Checkpoint |  | The left navigation intercepts the chosen backdrop location. Use Escape instead to close the drawer, resume at review. |
| 2026-12-30 15:29:47 | API-16 | Checkpoint | | MSP-1016-10 Fail mobile3 |
| 2026-12-30 15:29:56 | API-16 | Completed | Fail | Fresh connections still receive ua_07e9c0db7c twice after archive. Matching phone form still has Send enabled. Both snapshots empty on delete. |
| 2026-12-30 15:29:56 | API-22 | Started |  | Escape after viewing real file |
| 2026-12-30 15:30:36 | API-22 | Completed | Pass | Required question, two viewers, missing file, both verdicts, real RFB Show + Done, recipient reads, isolated-app stopped; expected Removed.md console error only. |
| 2026-12-30 15:30:36 | API-20 | Checkpoint |  | server typecheck e1a61d4eb5 |
| 2026-12-30 15:31:52 | API-20 | Checkpoint |  | B/W checks pass on existing baseline, 0 production errors; clean ticket checks next |
| 2026-12-30 15:33:41 | API-20 | Completed | Pass | dc16b7588d, clean. 3802 tests catalogued; licensing, hygiene, secret gate, ticket cycles pass; same 6 notes as IMP-21 |
