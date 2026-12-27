# API/E2E Test Progress: configure-switches-running-98

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-27 00:04 | plan | Completed | | Investigation written and committed next; no case has run yet. Next: reused results, then the server build and API-09. |
| 2026-12-27 00:05 | API-14 | Started | | SV-07 alone first (-t), then the whole switch file; build 30f745dc2f |
| 2026-12-27 00:09 | API-14 | Checkpoint | | SV-07 alone passed; now the whole switch file in batch A |
| 2026-12-27 00:09 | API-09 | Started | | batch A: one vitest run, 2 file workers, log ~/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:09 | API-09b | Started | | batch A: one vitest run, 2 file workers, log ~/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:09 | API-10 | Started | | batch A: one vitest run, 2 file workers, log ~/hdd_drive/t98-api/logs/batch-a.log |
| 2026-12-27 00:33 | API-09 | Completed | Pass | batch A: the five Configure-saving files and the conversation file passed (CONV-03 passed) |
| 2026-12-27 00:33 | API-09b | Completed | Pass | batch A: CONV-C01 passed on the real Codex program |
| 2026-12-27 00:33 | API-10 | Checkpoint | | batch A: EIS 2 passed; 4 start-up timeouts with two files at a time; rerunning alone in batch B |
| 2026-12-27 00:33 | API-14 | Checkpoint | | batch A: SV-07 passed in the whole file; SV-06 failed on my fixture change (leaves[0]); corrected, rerunning in batch B |
| 2026-12-27 00:33 | API-10 | Started | | batch B: the three start-up and shutdown files alone, one at a time |
| 2026-12-27 00:33 | API-14 | Started | | batch B: the whole switch file with the corrected SV-06 |
| 2026-12-27 00:47 | API-14 | Completed | Pass | batch B: the whole switch file 19 of 19, SV-07 and the corrected SV-06 included |
| 2026-12-27 00:47 | API-10 | Checkpoint | | batch B (alone): the busy-run server case passed; three start-up limits still exceeded; timing start-up on this and base builds |
| 2026-12-27 01:11 | API-10 | Completed | Pass | start-up limits exceeded on this host also on base (first start 85-120 s; FU-004); with lengthened limits 4 of 4 pass |
| 2026-12-27 01:21 | API-26 | Started | | MSP-98-1 through test:e2e:mobile-shell (started 01:12) |
| 2026-12-27 01:21 | API-26 | Checkpoint | | that run failed: no mobile-application-menu-button within 30 s after opening the application; cause not yet known, reproducing the case alone with a screenshot |
| 2026-12-27 01:32 | API-26 | Completed | Pass | MSP-98-1 through test:e2e:mobile-shell; the first attempt failed on my case's static page |
| 2026-12-27 01:33 | API-20 | Started | | browser journey, API-20 alone first to prove the harness |
| 2026-12-27 01:36 | API-20 | Checkpoint | | alone: 7 of 7 passed; the journey now closes Configure by its button. Running all browser cases (API-20 to 25, 27 to 29) |
| 2026-12-27 01:59 | API-20..29 | Checkpoint | | full journey: 9 checks passed, 8 cases did not run to their end. Causes found so far: API-25 my test id for Reset to defaults was the Cancel button's; API-24 waited for a runtime-A echo left on B by API-25; API-23 onward the open chat no longer updated after its own model pick (to be reproduced with a control, API-23b/23c planned). Node also logged an incomplete shutdown (inner errors not printed) |
| 2026-12-27 02:00 | API-20..29 | Started | | second full journey: each case from a freshly loaded chat, with API-23b and API-23c |
| 2026-12-27 02:26 | API-23 | Completed | Fail | the open chat keeps the picked model after Save B (header, no notice) although node and Configure are on B; second journey |
| 2026-12-27 02:26 | API-23b | Completed | Fail | after a pick, application work does not show in the open chat until reload; its socket closed at the pick |
| 2026-12-27 02:26 | API-23c, 24, 25, 27, 22, 20-zh | Completed | Pass | second journey |
| 2026-12-27 02:26 | API-20, 21, 29, 28 | Checkpoint | | second journey: failed on my harness (30 s wait reading an absent message delayed the Save past the held turn; API-20 counted before the question was shown). Fixed; rerunning with API-23 |
| 2026-12-27 02:34 | API-20, 21, 28, 29 | Completed | Pass | third journey run; API-23's open-chat check failed again, its other 4 passed |
| 2026-12-27 02:34 | API-22, 24, 25, 27, 23c, 20-zh | Checkpoint | | report rows written from the second run |
| 2026-12-27 02:34 | API-33, API-34 | Started | | live host, real Claude program with the local stand-in model; run alone |
| 2026-12-27 02:39 | API-33, API-34 | Completed | Pass | 6 of 6 checks, real Claude program with the stand-in model |
| 2026-12-27 02:39 | API-30, API-31, API-32 | Started | | live host, real Codex 0.180.0 and provider, gpt-6.1-terra; run alone |
| 2026-12-27 02:43 | API-30 | Completed | Pass | real Codex: unspoken conversation answered on the new model, no lost session |
| 2026-12-27 02:43 | API-31, API-32 | Checkpoint | | first run: API-31's one failure was my demand for a runtime-changed row on a same-runtime model change; API-32: the background command was gone after the Save, which answered 'switched' (to be told apart by the control API-32b) |
| 2026-12-27 02:43 | API-31, API-32b, API-32 | Started | | live Codex again, alone |
| 2026-12-27 02:51 | API-31 | Completed | Pass | real Codex: a setting and a model switch at Save, same session |
| 2026-12-27 02:51 | API-32b | Completed | Pass | control: with no Save the background command runs its 90 s after its turn |
| 2026-12-27 02:51 | API-32 | Completed | Fail | a Save 10 s after the turn answered 'switched' and the command was dead 3 s later (19 s of 90) |
| 2026-12-27 02:51 | API-35, API-36 | Started | | live Codex and Claude (stand-in model) on one node, alone |
| 2026-12-27 03:02 | API-35 | Completed | Pass | there and back with agent and two members, restart before the return's messages; turn records read from the run's Codex sessions (the script's matcher was wrong) |
| 2026-12-27 03:02 | API-36 | Completed | Pass | signed-out Codex: the chat says why; answered after sign-in |
| 2026-12-27 03:02 | API-35b | Started | | the lost-session line seen in API-35: with and without a restart |
| 2026-12-27 03:06 | API-35b | Completed | Pass | answered in all three; a lost-session line appears only for Codex after switch plus restart (observation O-1) |
| 2026-12-27 03:06 | API-37 | Started | | real Antigravity CLI with the host sign-in, alone |
| 2026-12-27 03:11 | API-37 | Completed | Not Tested | the CLI refused both turns: individual quota reached, resets in about 4 h; switch, launch on the new model and no lost-session line were seen |
| 2026-12-27 03:11 | API-39 | Started | | conversations made on the base build, switched by this one; alone (changes dist) |
| 2026-12-27 03:16 | API-39 | Checkpoint | | run 1: 5 PASS, 2 FAIL of my assertions; rerun captures the hand-over text and restarts the base build as control |
| 2026-12-27 03:28 | API-08 | Started | | rerun on the code head: the reuse of IMP-01 did not hold for AutoByteus |
| 2026-12-27 03:35 | API-39 | Completed | Pass | runs 1 to 4; base data is read and switched by this build; my hand-over assertion was wrong for spoken conversations and right for the unspoken one (see API-08) |
| 2026-12-27 03:35 | API-08 | Completed | Fail | S3: the unspoken AutoByteus conversation gets a hand-over after a model-only Save (AC-016 b); 16 of 17 pass |
| 2026-12-27 03:35 | API-42 | Started | | team member's chat in the web app; first drive of the new case |
| 2026-12-27 03:39 | API-42 | Completed | Pass | 4 of 4; the member's chat keeps its connection through a pick, so F-1 is a single agent's chat only |
| 2026-12-27 03:39 | API-11 | Started | | unmodified web configuration probe |
| 2026-12-27 03:46 | API-11 | Checkpoint | | run 1 timed out waiting for Enter; rerun of a copy that records the entry reason |
| 2026-12-27 03:51 | API-11 | Checkpoint | | cause: signed-out agy offers no model for the fixture's Team; rerun unmodified with the scripted Antigravity CLI |
| 2026-12-27 03:53 | API-11 | Completed | Pass | 7 of 7, unmodified, with the scripted agy; run 1 failed for a signed-out real agy (FU-006) |
| 2026-12-27 03:55 | API-40 | Completed | Pass | catalog, contract-dist, licensing, hygiene, secret gate on 6dc5088766; server typecheck at baseline |
| 2026-12-27 03:55 | round | Completed | Fail | F-1, F-2, F-3; 73%; API-37 and API-12 next round; scratch removed |
| 2026-12-27 07:08 | plan (round 2) | Completed | | Round 2 plan written for 166b619beb; next: server build, then the three rechecks. |
| 2026-12-27 07:09 | API-08 | Started | | unspoken-conversation.mjs on the rebuilt server. |
| 2026-12-27 07:09 | API-50 | Started | | unspoken-conversation.mjs on the rebuilt server. |
| 2026-12-27 07:17 | API-08, API-50 | Completed | Pass | 28 checks of unspoken-conversation.mjs, none failed; S9 added and to be run. |
| 2026-12-27 07:17 | API-23, API-23b (with API-20 to 29, 42) | Started | | full browser-journey.mjs on the rebuilt server. |
| 2026-12-27 07:24 | API-08, API-50 (S9) | Completed | Pass | unspoken-conversation.mjs again with S9a/S9b: 34 checks, 34 Pass, error null. Application-ended conversations switch at the Save and answer on the saved model with no hand-over or line. |
| 2026-12-27 07:33 | API-51 | Started | | application-agent-conversation-switch.e2e.test.ts, whole file, with the new SV-09. |
| 2026-12-27 07:41 | API-51 | Completed | Pass | whole switch file: 21 tests passed, SV-09 among them (417 s). |
| 2026-12-27 07:44 | API-45 | Started | | browser-journey.mjs with the released SDK 0.7.0 from npm. |
| 2026-12-27 07:44 | API-40 | Started | | gates and server typecheck at 166ef48ef6. |
| 2026-12-27 07:56 | API-45 | Completed | Pass | released SDK 0.7.0: 5 checks passed. Runs 1 and 2 failed my own control assertion only (run 1 wrong socket count, run 2 no pause after the second pick). |
| 2026-12-27 07:57 | API-46 | Started | | this ticket chat on the base server: base versions swapped into dist, journey case API-46, then restored. |
| 2026-12-27 07:59 | API-46 | Completed | Pass | 3 checks passed on the base server; dist restored, checksums equal. |
| 2026-12-27 07:59 | API-47, API-48 | Started | | browser-journey.mjs --update: the application updated through its own page. |
| 2026-12-27 08:06 | API-47, API-48 | Completed | Fail (my script) | run 1: three checks failed on my own assertions (reply cut at 120 characters; newcomer expected on the first launch although its copied agent has a default of its own). Fixed; rerun. |
| 2026-12-27 08:06 | API-47, API-48 | Started | | rerun with the new agents on a default of their own (model C). |
| 2026-12-27 08:11 | API-47, API-48 | Completed | Pass | 7 checks, none failed. |
| 2026-12-27 08:11 | API-31, API-32b, API-32, API-43, API-44 | Started | | live-host.mjs on real Codex, alone. |
| 2026-12-27 08:23 | API-31, API-32b, API-32, API-43, API-44 | Stopped | Not Tested (usage limit) | real Codex refuses every turn: usage limit of the host sign-in, reset Jan 2nd 2027 11:33 PM. Stopped after two timeouts; run folder cleared. |
| 2026-12-27 08:25 | API-32b | Started | | live-host.mjs --codex-standin: real Codex program, scripted model, no account (smoke of the stand-in). |
| 2026-12-27 08:28 | API-30, 31, 32, 43, 44 | Started | | live-host.mjs --codex-standin, group 1. |
| 2026-12-27 08:28 | API-33, 34, 35, 35b, 36, 49 | Started | | live-host.mjs --codex-standin, group 2, beside group 1. |
| 2026-12-27 08:31 | API-30 to API-36, API-43, API-44, API-49 | Interrupted | | the application restarted (update) at about 08:31 and stopped both groups; no result kept. Folders cleared; both groups start again. |
| 2026-12-27 08:32 | API-30, 31, 32, 43, 44 | Started | | live-host.mjs --codex-standin, group 1 (again). |
| 2026-12-27 08:32 | API-33, 34, 35, 35b, 36, 49 | Started | | live-host.mjs --codex-standin, group 2 (again), beside group 1. |
| 2026-12-27 08:32 | API-26 | Started | | build:mobile-web, then the phone probe case MSP-98-1. |
| 2026-12-27 08:41 | API-36 | Started | | again, with a stand-in that refuses requests without a key; the first run answered a signed-out Codex (my stand-in). |
| 2026-12-27 08:43 | API-30, 31, 32, 43, 44 | Completed | Pass | real Codex program, scripted model: 13 checks, none failed. |
| 2026-12-27 08:43 | API-33, 34, 35, 35b, 49 | Completed | Pass | 15 checks, none failed; API-36 reruns (stand-in fault). |
| 2026-12-27 08:43 | API-32b | Completed | Pass | control: the command ran its 90 s with no Save. |
| 2026-12-27 08:43 | API-36 | Completed | Pass | 2 checks: signed out, the chat says Codex is not signed in; signed in, it answers. |
| 2026-12-27 08:48 | API-26 | Completed | Pass | MSP-98-1 Pass on the phone bundle, probe unmodified. |
| 2026-12-27 08:48 | API-37 | Started | | live-host.mjs on the real agy, alone. |
| 2026-12-27 08:50 | API-37 | Completed | Pass | real Antigravity model answered: 2 checks. |
| 2026-12-27 08:51 | API-10 | Started | | server-lifecycle group: end-to-end startup and shutdown one file at a time, then its unit and integration folders. |
| 2026-12-27 08:58 | API-10 | Checkpoint | | startup and shutdown: 3 passed, the two opt-in files run now with their switches; unit and integration folders 289 passed, 2 skipped. |
| 2026-12-27 09:10 | API-10 | Completed | Pass | the two opt-in cases exceed their 45 s start limit here (FU-004); in copies with only time limits lengthened both pass, so 6 of 6 end-to-end cases passed across the runs; 289 unit and integration tests passed |
| 2026-12-27 09:11 | API-39 | Started | | upgrade from the base build 802029f87b on one data folder |
| 2026-12-27 09:13 | API-39 | Completed | Pass | 7 of 7; base 802029f87b; built server restored, 29 of 29 equal |
| 2026-12-27 09:14 | API-11 | Started | | unmodified web configuration probe, scripted Antigravity CLI |
| 2026-12-27 09:16 | API-52..55 | Planned | | the user allowed the Grok runtime for testing (his message); four cases with a real Grok model added to the plan before any code |
| 2026-12-27 09:17 | API-11 | Completed | Pass | unmodified web configuration probe with the scripted agy; exit 0 |
| 2026-12-27 09:18 | API-11 | Started | | rerun after fixing the probe (page error, no scripted agy of its own), with no Antigravity settings |
| 2026-12-27 09:21 | API-52 | Started | | real Grok Build program and model, built node |
| 2026-12-27 09:21 | API-11 | Completed | Pass | after the two probe fixes: 7 of 7, no page error, no Antigravity settings given |
| 2026-12-27 09:27 | API-52 | Completed | Pass | 3 of 3: unspoken, spoken and after a restart, on grok-4.7 and grok-4.6; same Grok session, secret word kept; sign-in file unchanged |
| 2026-12-27 09:27 | API-53,API-54,API-55 | Started | | real Grok Build program and model, built node |
| 2026-12-27 09:31 | API-41 | Completed | Pass | 19 node logs and 14 added log calls; only three existing diagnostics name the runtime kind |
| 2026-12-27 09:31 | API-53 | Stopped | Not Tested | the Solution Designer paused the round (REQ-003 / DEC-001 changed); stopped at its start, no process left, test folders removed |
| 2026-12-27 09:31 | round 2 | Paused | | API-54, API-55, API-12 not run; no handoff to delivery; the next round starts from the revised package |
| 2026-12-27 12:31 | plan | Completed | | Round 3 (API-REV-003) plan written from SR-016/SR-017 and CRR-006; HEAD f836fba024. Next: secret gate, server build, SV-12/SV-13, then probes. |
| 2026-12-27 12:32 | API-56, API-57 | Started | | application-agent-conversation-switch.e2e.test.ts, whole file with SV-12 and SV-13, on a build of f836fba024 code. |
| 2026-12-27 12:42 | API-56, API-57 | Completed | Pass | the file passed 24/24 in 403 s (SV-12 49 s, SV-13 71 s; the Save for the agent that ignores the interrupt answered after 21 s); no process left. Log t98r2/out/sv/vitest.log |
| 2026-12-27 12:43 | route | Note | | Solution Designer (run solution_designer_f1d07b32c50f4aee8521dde1253b2a94): finish round 3 on the present code. If it passes: commit, then message /implementation_engineer that the worktree is free (no other handoff); after its merge of origin/personal rerun only where the sides meet (application-account-switch e2e, 979's account-switch tests, one Save on a working agent). If it fails: the normal route. |
| 2026-12-27 12:43 | API-45 | Started | | released SDK 0.7.0, journey run alone |
| 2026-12-27 12:48 | API-45 | Completed | Pass | 7/7, released SDK 0.7.0: pick, and a Save while it works (live and after reload). Seen: the live 'Stopped. What the agent found so far is kept.' line is gone after reload; it is the chat's handling of any stop since before this ticket |
| 2026-12-27 12:48 | journey | Started | | browser journey, all default cases, run alone |
| 2026-12-27 13:00 | journey | Completed | 33 checks passed, 2 cases did not finish | API-22 and API-58 failed on faults of the probe (scripted program also failed 'agy --help'; the page was left on a Team member's chat). Both fixed; rerun next |
| 2026-12-27 13:00 | API-22, API-58 | Started | | rerun after the probe fixes, run alone |
| 2026-12-27 13:05 | API-58 | Completed | Pass | 3/3 |
| 2026-12-27 13:05 | API-22 | Completed | 7 of 8 | the one failed check asked for the plural wording; the app's singular text for one conversation is right. Assertion fixed, rerun next |
| 2026-12-27 13:09 | API-22 | Completed | Pass | 8/8 on the rerun |
| 2026-12-27 13:09 | API-32,API-43,API-44 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:09 | API-22 | Note | | correction: it has 7 checks, all passed (not 8 as written above) |
| 2026-12-27 13:15 | API-44 | Completed | Pass | 2/2, real Codex, scripted model |
| 2026-12-27 13:15 | API-32 | Stopped | Not Tested | probe fault: it read Codex's session folder before one existed. Fixed; rerun next |
| 2026-12-27 13:15 | API-43 | Completed | 1 of 1 failed | the message sent right after Save was taken into the turn still running on the old model, as DEC-020 decides; my assertion asked for the new model. Rewritten with a second moment; rerun next |
| 2026-12-27 13:15 | API-32,API-43 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:18 | API-32 | Completed | Pass | 2/2: the background command ended 2 s after the Save; Codex went on on the saved model |
| 2026-12-27 13:18 | API-43 | Completed | 1 of 2 failed | second moment passed (notice first, then the message). First moment: the old turn had ended on the message before the stop, so no 'did not finish' is right; assertion corrected, rerun with API-59 |
| 2026-12-27 13:18 | API-43,API-59 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:21 | API-43 | Completed | Pass | 2/2, both moments |
| 2026-12-27 13:21 | API-59 | Completed | Pass | 6/6: real Codex and Claude in a foreground command, same and other runtime, one agent and a Team member |
| 2026-12-27 13:21 | API-30,API-31,API-33,API-34,API-35,API-35b,API-36,API-49 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:29 | API-30 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-31 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-33 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-34 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-35 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-35b | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-36 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-49 | Completed | Pass | real Codex/Claude batch of 8 cases, 23/23 checks |
| 2026-12-27 13:29 | API-37 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:35 | API-37 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:38 | API-37 | Completed | Pass | twice 3/3, real AGY and Gemini; at work the command ended 8.7 s after Save, the Save answered at 16 to 19 s |
| 2026-12-27 13:38 | API-52,API-53,API-54,API-55 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 13:53 | API-52 to API-55 | Completed | Pass | 9/9 real Grok; the user's sign-in file unchanged; API-53's Save answered after 30 s: measured again with times |
| 2026-12-27 13:53 | API-53 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 14:03 | API-53 | Completed | Pass | timed: old command ended 19.3 s after Save, Save answered at 28 s; a team Save with nothing to stop takes 15 s with Grok (the model check, present before this ticket): FU-017 |
| 2026-12-27 14:03 | API-57 | Started |  | SV-13 with the restart step, then SV-06 |
| 2026-12-27 14:07 | API-09b | Started |  | real Codex program, a made-up key that the provider refuses |
| 2026-12-27 14:10 | API-62 | Started |  | collaboration and streaming files on the scripted AGY program |
| 2026-12-27 14:32 | API-09b | Completed | Pass | real Codex program with a made-up key: 1 file passed (run at 14:07, before the application restart) |
| 2026-12-27 14:32 | API-57, API-62 | Checkpoint | | the application restarted (an update) and stopped the run: API-62 did not finish; SV-13 had failed when the node was stopped for the restart step; rerunning SV-13 with the node's output printed |
| 2026-12-27 14:38 | API-57 | Checkpoint | | the forced exit is the node's 10 s shutdown limit: the unanswered interrupt stays pending up to 120 s (files unchanged by the ticket); now checking that the refused conversation answers before and after the restart |
| 2026-12-27 14:49 | API-57 | Completed | Pass | durable case unchanged (the restart step stays a probe): after a failed stop a message is refused until a Save, a pick or a restart, as the design's risk list says; restart right away and later both work: FU-018 |
| 2026-12-27 14:49 | API-62 | Started |  | collaboration and streaming files on the scripted AGY program |
| 2026-12-27 15:18 | API-62 | Checkpoint | | 37 of 38 passed; §5.1 failed at S19: node B's team run has a terminatedAt the story does not expect; possibly the 10-minute idle shutdown (the story ran about 15 min): rerunning that story alone with node logs |
| 2026-12-27 15:35 | API-63 | Started | | control on the base build; dist is swapped: if interrupted, run base-dist.mjs restore /home/ryan-ai/hdd_drive/t98r2/tmp/api63-backup-WDGRFO |
| 2026-12-27 15:52 | API-63 | Completed | Fail on base too | base build: S19 throws, node B's research team 'is not accepting materializing operations', about 15 min in; dist restored (25 files, checksums equal) |
| 2026-12-27 15:52 | API-10 | Started |  | startup and shutdown end-to-end, one file at a time, then the two cases in copies with longer limits |
| 2026-12-27 16:08 | API-39 | Started | | upgrade from the base build 802029f87b on one data folder |
| 2026-12-27 16:10 | API-11 | Started | | unmodified web configuration probe, scripted Antigravity CLI |
| 2026-12-27 16:13 | API-26 | Started |  | build:mobile-web, then the phone probe case MSP-98-1 |
| 2026-12-27 16:17 | API-10 | Checkpoint | | as written: embedded IPC 2/2 passed; four cases stopped at their start limits; two passed in copies with longer limits (16:04-16:08), the other two now in further copies; then API-26 again |
| 2026-12-27 16:17 | API-39 | Completed | Pass | 8 of 8; base 802029f87b; dist restored, checksums equal |
| 2026-12-27 16:17 | API-11 | Completed | Pass | unmodified web configuration probe, 7 of 7, no page error |
| 2026-12-27 16:21 | API-26 | Started | | rerun with the probe node start limit at 300 s (FU-004) |
| 2026-12-27 16:26 | API-10 | Completed | Pass | embedded IPC 2/2 as written; the four other cases exceed their start limits here (FU-004) and pass in copies with only time limits lengthened |
| 2026-12-27 16:26 | API-26 | Completed | Pass | MSP-98-1 Pass with the probe node start limit at 300 s for this run (120 s exceeded at 16:13); probe restored |
| 2026-12-27 16:27 | API-40 | Started | | gates and server typecheck |
| 2026-12-27 16:29 | API-40 | Started | | gates and server typecheck |
| 2026-12-27 16:31 | API-12 | Started | | fresh clones of the head, then the release jobs install and build commands, one job at a time |
| 2026-12-27 16:39 | API-40 | Completed | Pass | gates and server typecheck all pass on c2ff0bef5d |
| 2026-12-27 16:39 | API-41 | Completed | Pass | no added warning prints a setting; the only settings keys in logs are two older diagnostics naming the runtime kind |
| 2026-12-27 16:42 | API-65 | Completed | Pass | old sentence: 6 lines on the base, 0 on the head |
| 2026-12-27 16:43 | API-12 | Checkpoint | | SDK publish verify job: every step exit 0 |
| 2026-12-27 16:43 | API-66 | Started | | before: cases MSP-86-1 |
| 2026-12-27 16:51 | API-66 | Started | | after: cases MSP-789-1,MSP-789-2,MSP-86-1 |
| 2026-12-27 16:57 | API-66 | Completed | Pass | committed MSP-86-1 failed on the withdrawn sentence; with REQ-005's sentences MSP-789-1, MSP-789-2 and MSP-86-1 pass |
| 2026-12-27 16:57 | API-12 | Checkpoint | | desktop job, container phase started (images listed first in images-before-container.txt) |
| 2026-12-27 17:08 | API-12 | Checkpoint | | desktop job: container phase and host phase every step exit 0 |
| 2026-12-27 17:09 | API-12 | Checkpoint | | server image job started in a throwaway buildx builder |
| 2026-12-27 17:27 | API-12 | Completed | Pass | SDK verify job, desktop Linux x64 job and server image job pass on a fresh clone; other operating systems and ARM not run |
| 2026-12-27 17:27 | API-64 | Started | | story 5.1 with the S19 field listed as known; if interrupted: git checkout -- the story file |
| 2026-12-27 17:46 | API-64 | Completed | Not Tested | S19 send refused with the base build's error; later steps not reached; FU-019 |
| 2026-12-27 17:46 | API-62 | Completed | Fail | 37 of 38; story 5.1 fails at S19, as on the base build (API-63): out of scope, FU-019 |
| 2026-12-27 19:00 | API-59 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 19:03 | API-59 | Completed: Fail (probe fault) | | 6 of 7 passed; the new journal check cut the path at "/." (the data folder is under tests/.tmp). Parser fixed in live-host.mjs and upgrade.mjs, checked on the built notice; rerun |
| 2026-12-27 19:03 | API-59 | Started | | real runtime programs, built node, run alone |
| 2026-12-27 19:07 | API-39 | Started | | upgrade from release v1.5.22-beta.1 on one data folder, run alone |
| 2026-12-27 19:10 | API-59 | Completed: Pass | | rerun: 7 of 7 (evidence/R4-API-59-live-codex-claude.json); started after the parser fix |
| 2026-12-27 19:10 | API-39 | Completed: Pass | | from release v1.5.22-beta.1: 11 of 11 (evidence/R4-API-39-upgrade.json) |
