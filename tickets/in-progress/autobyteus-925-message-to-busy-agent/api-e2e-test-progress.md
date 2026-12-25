# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-24 12:15:55 | BUILD | Started |  | test:integration:prepare + server build in the worktree |
| 2026-12-24 12:17:07 | BUILD | Completed | Pass | evidence/api-e2e/BUILD-server.log |
| 2026-12-24 12:17:07 | E-01 | Started |  | 29 ungated E2E files, one per run, log evidence/api-e2e/E-01-ungated-e2e.log |
| 2026-12-24 12:26:02 | D-01 | Completed | Pass | evidence/api-e2e/D-01-runtimes-documentation.md |
| 2026-12-24 12:30:38 | E-01 | Completed | Pass | 29 ungated files, one per run: 181 passed, 0 failed, 0 skipped |
| 2026-12-24 12:32:03 | BAM | Started | native suite, first run |  |
| 2026-12-24 12:51:04 | BAM | Completed | Fail | first run 9 of 11; BAM-06 was my index assertion (fixed, passes); BAM-03 is a product failure: a stopped moved command's end is missing from the stop's result and starts a second turn |
| 2026-12-24 12:51:04 | BAM-03P | Completed | Pass (measurement) | moved: end missing from the stop result 49/60, 46/60; run_in_background: 0/60, 0/60; cause: shell pid still exists at the single check in takeEndsSince |
| 2026-12-24 12:51:04 | BAM-03Q | Completed | Fail | stop then answer only, 8 rounds through the server: 7 missed, each got a platform notice and a second turn |
| 2026-12-24 12:51:04 | BAM-03 | Completed | Fail | rewritten case with 1.5 s model latency: 3 of 3 rounds end not in stop result, 1 notice, 2 turns (expected 0 and 1) |
| 2026-12-24 12:51:04 | BCM | Started | Claude loopback suite, first run |  |
| 2026-12-24 12:54:26 | BCM | Completed | Pass | first run 8 of 9; BCM-01 failed on two errors of my test (judged the first task snapshot, did not allow the CLI's footer in its output file); rerun passes; final full run to follow |
| 2026-12-24 12:54:26 | G-01 | Started | Grok versions suite, real 1.x and 2.x with the local model |  |
| 2026-12-24 13:16:51 | G-01 | Completed | Pass for the new cases | all new busy-message cases pass on 1.0.116 and 2.0.25, twice; the file has 54 of 58: four older 2.x provider-turn cases now expect the old behaviour (G-04) |
| 2026-12-24 13:16:51 | G-03P | Completed | Pass (observation) | no note turn after Stop when the command had already ended, with and without a message: Grok's own behaviour, not this change |
| 2026-12-24 13:16:51 | G-04 | Completed | Next Round | behaviour observed and correct under REQ-007; rewrite waits for the BAM-03 fix |
| 2026-12-24 13:16:57 | E-02 | Started | 16 scripted gated suites, one per run |  |
| 2026-12-24 13:18:13 | E-02 | Started | restarted: the app restart at 13:17 UTC stopped the first run after 1 of 16 files (that file passed) |  |
| 2026-12-24 13:34:40 | E-02 | Completed | Pass | 16 of 16 files: 105 passed, 9 skipped (live-gated or browser parts), 0 failed |
| 2026-12-24 13:34:40 | U-01 | Started | LT90-E2E-002 and 004 with a temporary Anthropic stand-in |  |
| 2026-12-24 13:37:03 | U-01 | Completed | Pass | with the stand-in: 002 and 004 pass; first run failed because 004 counted the other case's notice request (test fixed) |
| 2026-12-24 13:37:21 | L-01 | Started | live suites: busy teammate, Grok live, five Claude suites |  |
| 2026-12-24 14:34:11 | L-01 | Completed | Pass | teammate path: Claude Haiku and Codex terra read and answered in the running turn; test now reads the member's own stream; luna and one Haiku refusal recorded as FU-009/010 |
| 2026-12-24 14:34:11 | L-02 | Completed | Fail | grok live 1 passed 5 failed: AC-022 expectation untrue (Next Round, G-04); list_dir and notice are Grok 2.0.25 behaviour (FU-008); team and Org base-broken (FU-007) |
| 2026-12-24 14:34:11 | L-04 | Completed | Pass | claude self-turn input 9, interrupt-resume 9, background task 12 pass; team member background task base-broken (FU-007); streaming lifecycle skipped (vault Anthropic key over limit) |
| 2026-12-24 14:49:01 | J-CL-02 | Completed | Pass | AC-001 (server path) and AC-004 on Claude in app: answer 4.5 s, same turn, command ran on; AC-011 card text shown, live panel shows no start time |
| 2026-12-24 14:54:19 | J-CL-03 | Completed | Pass | AC-002 Claude in app: agent message answered 5.0 s, same turn, command ran on |
| 2026-12-24 14:54:19 | J-CL-04 | Completed | Pass | AC-003 Claude (server path): TaskStop, count-to-5 run, processes gone, one turn; AC-011 phone page shows real start 02:50 PM |
| 2026-12-24 14:55:26 | J-CL-05 | Completed | Pass | AC-006 live on Claude: second call 'Not started', answer 5.8 s, ran only after |
| 2026-12-24 15:04:02 | J-CX-01 | Completed | Pass | AC-001 Codex (server path): 1.05 s, same turn, command ran on; card stays executing after end (FU-011) |
| 2026-12-24 15:04:02 | J-CX-02 | Completed | Fail | AC-002 Codex at low effort: message in context at once, never answered (model behaviour, FU-009) |
| 2026-12-24 15:04:02 | J-CX-03 | Completed | Pass | AC-002 Codex at medium: reply in 3.6 s, same turn, command ran on |
| 2026-12-24 15:04:02 | J-CX-04 | Completed | Pass | AC-003 Codex (server path): acted 2.4 s, first command exit 130, count-to-5 ran, one turn |
| 2026-12-24 15:08:26 | J-GK-01 | Completed | Pass | AC-001 (server path), AC-004, AC-011 card on Grok: moved 3.1 s, answer 15.5 s, same turn |
| 2026-12-24 15:08:26 | J-GK-02 | Completed | Pass | AC-002 Grok: moved 3.0 s, reply 8.9 s, same turn |
| 2026-12-24 15:12:08 | J-GK-03 | Completed | Pass | AC-003 Grok (server path): moved 3.1 s, old process killed, count-to-5 ran; Grok's own SIGTERM notice as for any task (control J-GK-C) |
| 2026-12-24 15:12:08 | J-GK-C | Completed | Pass | control: Grok announces its own killed background task the same way |
| 2026-12-24 15:12:44 | J-GK-04 | Completed | Pass | AC-007 live on Grok: both moved 3.0 s, answer 8.2 s, both finished |
| 2026-12-24 15:13:45 | J-GK-05 | Completed | Pass | AC-009 live on Grok: read in same turn after the writing step, turn ended once |
| 2026-12-24 15:16:04 | J-GK-06 | Completed | Pass | AC-010 live on Grok: (a) interrupted, message not run; (b) turn ended, command kept running |
| 2026-12-24 15:24:53 | J-AB-01 | Completed | Pass | AC-001 (server path), AC-004, AC-011 on AutoByteus: moved 3.0 s, answer 6.2 s, panel+card+real start |
| 2026-12-24 15:24:53 | J-AB-02 | Completed | Pass | AC-002 AutoByteus: answer 4.4 s, same turn, command ran on |
| 2026-12-24 15:24:53 | J-AB-03 | Completed | Fail | AC-003 AutoByteus gpt-5.4-mini: model ran the new command without stopping the old one |
| 2026-12-24 15:24:53 | J-AB-04 | Completed | Fail | AC-003 met with gpt-6.1-terra, but the stop causes a second turn with a killed notice (BAM-03 in app) |
| 2026-12-24 15:36:53 | BAM | Completed | Fail | final full run: 10 pass, BAM-03 fails as before (BAM-suite.log) |
| 2026-12-24 15:36:53 | BCM | Completed | Pass | final full run: 9 of 9 (BCM-suite.log) |
| 2026-12-24 15:36:53 | TYPECHECK | Completed | Pass | server and web, production 0, test errors at baseline |
| 2026-12-24 15:36:53 | G-05 | Completed | Pass | Grok 2: command ending 1.5 s after a message returns its normal result (AC-005) |
| 2026-12-24 15:36:53 | R-07 | Completed | Pass | catalog, licensing, artifact hygiene (after committing the helper), module cycles |
| 2026-12-24 16:31:24 | R2-BUILD | Started |  | round 2 at a95655a730: test:integration:prepare and server build |
| 2026-12-24 16:32:39 | R2-BUILD | Completed | Pass | exit 0; dist holds the fix |
| 2026-12-24 16:32:39 | R2-BAM | Started |  | whole BAM file, BUSY_MESSAGE_E2E_EVIDENCE_DIR=evidence/api-e2e/R2-BAM |
| 2026-12-24 16:37:55 | R2-BAM | Completed | Pass | 11 of 11; BAM-03 rounds end in stop result 3 of 3 |
| 2026-12-24 16:37:55 | R2-BAM-03 | Completed | Pass | two more BAM-03 runs: 6 of 6 rounds |
| 2026-12-24 16:37:55 | R2-BAM-03Q | Completed | Pass | 8 of 8 rounds: end in stop result, 1 turn, 0 notices; temporary case removed (git checkout) |
| 2026-12-24 16:37:55 | R2-G-04 | Started |  | rewrite the four 2.x provider-turn cases in tests/e2e/helpers/grok-provider-turns.ts, then the whole versions suite |
| 2026-12-24 16:57:11 | R2-G-04 | Completed | Pass | versions suite 59 of 59 on Grok 1.0.116 and 2.0.25 (R2-G-04-grok-versions.log) |
| 2026-12-24 16:57:11 | R2-L-02 | Completed | Pass | live AC-022 case passes on real Grok |
| 2026-12-24 16:57:11 | R2-J-AB | Started |  | sharing node, then isolated app build (--build); J-AB-04 x3, then J-AB-05 phone page |
| 2026-12-24 17:04:10 | R2-J-AB-04-1 | Started |  | instance iso-57670-62f4 built at a95655a730; AutoByteus gpt-6.1-terra medium |
| 2026-12-24 17:05:56 | R2-J-AB-04-1 | Completed | Pass | end in the stop result, one turn, no notice, count-to-5 ran, 0 processes |
| 2026-12-24 17:05:56 | R2-J-AB-04-2 | Started |  | second run, new chat |
| 2026-12-24 17:07:45 | R2-J-AB-04-3 | Started |  | third run, new chat |
| 2026-12-24 17:09:43 | R2-J-AB-04-2 | Completed | Pass | end in the stop result, one turn, no notice, count-to-5 ran, 0 processes |
| 2026-12-24 17:09:43 | R2-J-AB-04-3 | Completed | Pass | model put stop and rerun in one call: end in that result, one turn, no notice, 0 processes |
| 2026-12-24 17:09:51 | R2-J-AB-05 | Started |  | phone-size Activity page of run AB4R3 |
| 2026-12-24 17:10:19 | R2-J-AB-05 | Completed | Pass | phone Activity page lists the moved command: Stopped, signal SIGTERM, Started 05:07 PM = real start (moved 05:09) |
| 2026-12-24 17:11:50 | R2-BAM-03P | Started |  | round 1 race probes against the fixed build |
| 2026-12-24 17:13:35 | R2-BAM-03P | Completed | Pass | end missing from the stop result: 0/60 and 0/40 at load 26-28 (round 1: 46/60, 37/40) |
| 2026-12-24 17:13:35 | R2-R-07 | Completed | Pass | catalog, licensing, artifact hygiene, module cycles (same one review line) |
| 2026-12-24 17:15:17 | R2-J-AB | Completed | Pass | as R2-J-AB-04-1 to -3 and R2-J-AB-05 |
| 2026-12-24 17:15:17 | R2-TYPECHECK | Completed | Pass | narrower check of the two changed test files (load 30): 0 errors |
| 2026-12-25 07:49:04 | R3-J3-CL-A | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-CL-A.md |
| 2026-12-25 07:49:04 | R3-J3-CL-B | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-CL-B.md |
| 2026-12-25 07:49:04 | R3-J3-CL-C | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-CL-C.md |
| 2026-12-25 07:49:04 | R3-J3-CX-A | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-CX-A.md |
| 2026-12-25 07:49:04 | R3-J3-CX-B | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-CX-B.md |
| 2026-12-25 07:49:04 | R3-J3-CX-C | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-CX-C.md |
| 2026-12-25 07:49:04 | R3-J3-GK-A | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-GK-A.md |
| 2026-12-25 07:49:04 | R3-J3-GK-B | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-GK-B.md |
| 2026-12-25 07:49:04 | R3-J3-GK-C | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-GK-C.md |
| 2026-12-25 07:49:04 | R3-J3-AB-A | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-AB-A.md |
| 2026-12-25 07:49:04 | R3-J3-AB-B | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-AB-B.md |
| 2026-12-25 07:49:04 | R3-J3-AB-C | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-AB-C.md |
| 2026-12-25 07:49:04 | R3-J3-TEAM | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-TEAM.md |
| 2026-12-25 07:49:04 | R3-J3-ORG | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-ORG.md |
| 2026-12-25 07:49:04 | R3-J3-MENTION | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-MENTION.md |
| 2026-12-25 07:49:04 | R3-J3-REFUSE | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-REFUSE.md |
| 2026-12-25 07:49:04 | R3-J3-UC010 | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-UC010.md |
| 2026-12-25 07:49:04 | R3-J3-PHONE | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-PHONE.md |
| 2026-12-25 07:49:04 | R3-J3-LOSS | Completed | Pass | recorded after the fact; run time is in the case record: evidence/api-e2e/R3/R3-J3-LOSS.md |
| 2026-12-25 07:49:04 | R3-J3-STOPQ-AGY | Completed | Fail | recorded after the fact; run time is in the case record: waiting message lost on Stop (evidence/api-e2e/R3/R3-J3-STOPQ-AGY.md) |
| 2026-12-25 07:49:04 | R3-J3-STOPQ-DS | Completed | Pass | recorded after the fact; run time is in the case record: waiting message kept, run as next turn |
| 2026-12-25 07:49:04 | R3-J3-STOPQ-NODE | Completed | Fail | same socket sequence on the ticket node and on base 3060fe3960: both lose it (R3-STOPQ-node-{ticket,base}.log) |
| 2026-12-25 08:19:52 | SDD-18 | Completed | Pass | three-case run at load 16 |
| 2026-12-25 08:19:52 | SDD-19 | Completed | Pass | same run |
| 2026-12-25 08:19:52 | SDD-20 | Completed | Fail | both waiting messages lost on Stop (R3-SDD-18-19-20.log) |
| 2026-12-25 08:19:52 | R3-GUARD | Completed | Pass | catalog, licensing, hygiene, module cycles (R3-GUARD.log); secrets after the commit |
| 2026-12-25 08:19:52 | R3-SEND-DELIVERY-ALL | Started |  | the whole send-delivery probe with the three new cases |
| 2026-12-25 08:27:16 | R3-SEND-DELIVERY-ALL | Completed | Fail | 19 Pass; SDD-20 Fail (the defect) |
| 2026-12-25 11:26:23 | R4-E4-STOP | Started |  | new scripted suite, four cases |
| 2026-12-25 11:29:58 | R4-E4-STOP | Completed | Pass | 4 of 4; 4 of 4 fail on the pre-fix sources (R4-E4-STOP.log) |
| 2026-12-25 11:33:50 | R4-L4-RECOVERY | Started |  |  |
| 2026-12-25 11:33:50 | R4-L4-BG | Started |  | runs after L4-RECOVERY in the same background command |
| 2026-12-25 12:04:41 | R4-L4-RECOVERY | Completed | Fail | as committed: 6 of 7 wait for TURN_COMPLETED on the root stream, which no longer carries member turns |
| 2026-12-25 12:04:41 | R4-L4-BG | Completed | Pass | 3 of 3 |
| 2026-12-25 12:04:41 | R4-L4-RECOVERY-M | Started |  | temporary copy reading member streams |
| 2026-12-25 12:13:29 | R4-L4-RECOVERY-M | Completed | Pass | temporary copy: all 7 cases pass after three corrections to the suite's reading and waiting |
| 2026-12-25 12:19:32 | R4-J3-STOPQ-AGY | Started |  |  |
| 2026-12-25 12:21:46 | R4-J3-STOPQ-AGY | Completed | Pass | 17 of 17 checks |
| 2026-12-25 12:21:46 | R4-J4-TEAM-STOPQ | Started |  |  |
| 2026-12-25 12:25:37 | R4-J4-TEAM-STOPQ | Completed | Pass | 9 of 9 checks; the note is shown once after reload |
| 2026-12-25 12:25:37 | R4-J4-TERM | Started |  |  |
| 2026-12-25 12:28:45 | R4-J4-TERM | Completed | Pass | boundary holds; live view shows an internal error on the waiting message (FU-019) |
| 2026-12-25 12:28:45 | R4-J4-SETTINGS | Started |  |  |
| 2026-12-25 12:32:38 | R4-J4-SETTINGS | Completed | Did not complete | driver mistakes (member stream not read; panel opened on the member); replaced by the MEMBER and TEAM variants |
| 2026-12-25 12:32:38 | R4-J4-SETTINGS-MEMBER | Started |  |  |
| 2026-12-25 12:35:30 | R4-J4-SETTINGS-MEMBER | Completed | Pass | boundary holds; the waiting message is discarded with no notice (see J4-STOPMEMBER) |
| 2026-12-25 12:35:30 | R4-J4-SETTINGS-TEAM | Started |  |  |
| 2026-12-25 12:38:01 | R4-J4-SETTINGS-TEAM | Completed | Pass | the waiting message is kept in the history; no program left, nothing starts, new model used |
| 2026-12-25 12:38:01 | R4-J4-STOPMEMBER | Started |  |  |
| 2026-12-25 12:41:11 | R4-J4-STOPMEMBER | Completed | Pass | checks pass; same silent discard of the waiting message without any chat Stop (server log AGY_PROGRAM_REOPEN_FAILED) |
| 2026-12-25 12:42:31 | R4-J4-QUIT | Started |  |  |
| 2026-12-25 12:44:20 | R4-J4-QUIT | Completed | Pass | quit 0.8 s after Stop: app gone in 1.6 s, no agy left or started for 30 s, command stopped |
| 2026-12-25 12:48:24 | R4-L5-SIGNOUT | Completed | Pass | real agy signed out: plain sign-in message, run ends, recalls after sign-in (ran before its plan row; first attempt not counted) |
| 2026-12-25 12:50:48 | R4-GUARD | Started |  |  |
| 2026-12-25 12:51:09 | R4-GUARD | Completed | Pass | catalog, licensing, artifact hygiene, module-cycles; diff --check leaves only the .diff file's context lines |
| 2026-12-25 14:18:26 | R5-E4-CTL | Started | -TERM on the backend of 01f3dca144 |  |
| 2026-12-25 14:18:52 | R5-E4-CTL | Completed | Pass | control failed as it must: ERROR AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION |
| 2026-12-25 14:18:52 | R5-E4-STOP | Started |  |  |
| 2026-12-25 14:19:21 | R5-E4-STOP | Completed | Pass | 4 of 4 |
| 2026-12-25 14:24:20 | R5-SDD | Started |  |  |
| 2026-12-25 14:27:02 | R5-SDD | Completed | Pass | SDD-18, 19, 20 |
| 2026-12-25 14:27:02 | R5-SDD-CTL | Completed | Pass | control fails as it must |
| 2026-12-25 14:27:25 | R5-J4-TERM | Started |  |  |
| 2026-12-25 14:29:28 | R5-J4-TERM | Completed | Pass | 10 of 10 |
| 2026-12-25 14:29:28 | R5-J5-NOTICE | Started |  |  |
| 2026-12-25 14:33:14 | R5-J5-NOTICE | Completed | Pass | 12 of 12 |
| 2026-12-25 14:33:14 | R5-J5-NOTICE-TOOLS | Started |  |  |
| 2026-12-25 14:37:39 | R5-J5-NOTICE-TOOLS | Completed | Did not complete | wait too short for the resumed job; rerun |
| 2026-12-25 14:37:49 | R5-J5-NOTICE-TOOLS | Started |  | second attempt |
| 2026-12-25 14:41:44 | R5-J5-NOTICE-TOOLS | Completed | Pass | 12 of 12, second attempt |
| 2026-12-25 14:41:44 | R5-J3-STOPQ-AGY | Started |  |  |
| 2026-12-25 14:43:52 | R5-J3-STOPQ-AGY | Completed | Fail | 14 checks passed |
| 2026-12-25 14:43:52 | R5-J4-TEAM-STOPQ | Started |  |  |
| 2026-12-25 14:46:04 | R5-J4-TEAM-STOPQ | Completed | Pass | 8 checks passed |
| 2026-12-25 14:46:04 | R5-J4-SETTINGS-MEMBER | Started |  |  |
| 2026-12-25 14:47:49 | R5-J4-SETTINGS-MEMBER | Completed | Pass | 8 checks passed |
| 2026-12-25 14:48:04 | R5-J3-STOPQ-AGY | Started |  | second attempt, own programs only |
| 2026-12-25 14:50:09 | R5-J3-STOPQ-AGY | Completed | Pass | 17 checks passed |
| 2026-12-25 14:50:14 | R5-J4-QUIT | Started |  |  |
| 2026-12-25 14:52:10 | R5-J4-QUIT | Completed | Pass | 5 checks passed |
| 2026-12-25 14:52:57 | R5-BAM | Started |  |  |
| 2026-12-25 14:54:56 | R5-BAM | Completed | Pass | Tests 11 passed (11) |
| 2026-12-25 14:54:56 | R5-L4-BG | Started |  |  |
| 2026-12-25 15:03:44 | R5-L4-BG | Completed | Pass | Tests 3 passed (3) |
| 2026-12-25 15:03:44 | R5-L4-RECOVERY-M | Started |  |  |
| 2026-12-25 15:09:00 | R5-L4-RECOVERY-M | Completed | Pass | Tests 7 passed (7) |
| 2026-12-25 15:09:00 | R5-L5-SIGNOUT | Started |  |  |
| 2026-12-25 15:09:30 | R5-L5-SIGNOUT | Completed | Pass | Tests 1 passed (1) |
| 2026-12-25 15:14:55 | R5-GUARD | Started |  |  |
| 2026-12-25 15:15:12 | R5-GUARD | Completed | Pass | catalog, licensing, hygiene, module cycles, diff check |
| 2026-12-25 18:40:54 | E6-STOPWAIT | Started | round 6: sendWaiting waits for each ack |  |
| 2026-12-25 18:46:52 | E6-STOPWAIT | Completed | Pass | file 4/4; first case 10/10 |
| 2026-12-25 18:46:52 | E6-STOPWAIT-CTL | Completed | Pass | 200 ms hold: new helper passes, old helper stores them reversed |
| 2026-12-25 18:48:38 | J6-GK-PRICE | Started | real Grok, isolated app iso-58318-8ef8 |  |
| 2026-12-25 18:54:55 | J6-GK-PRICE | Completed | Pass | 2 calls, ~124k each, standard price; try1/try2 were driver errors |
| 2026-12-25 18:54:55 | J6-GK-STOP | Started | same run |  |
| 2026-12-25 18:55:31 | J6-GK-STOP | Completed | Pass | stopped turn 2 calls ~132k each, standard price; Grok named 1 |
| 2026-12-25 18:55:44 | J6-CL | Started | real Claude sonnet, isolated app |  |
| 2026-12-25 18:57:35 | J6-CL | Completed | Pass | answered while job ran; same turn; 4 calls, billing subscription |
| 2026-12-25 18:57:49 | L6-BAM | Started | whole AutoByteus busy-message file |  |
| 2026-12-25 18:59:52 | L6-BAM | Completed | Pass | 11/11 |
| 2026-12-25 18:59:52 | L6-GK | Started | grok-build-live-runtime, real Grok 2.0.25 |  |
| 2026-12-25 19:09:23 | L6-GK | Completed | Pass with known failures | 4 pass (release turn too); list_dir case FU-008, Team and Org FU-007 |
| 2026-12-25 19:09:23 | L6-TEAM | Started | busy team member, real Claude and Codex |  |
| 2026-12-25 19:15:00 | L6-TEAM | Completed | Pass with a known failure | Claude pass; Codex 2 of 3, the third is FU-011 |
| 2026-12-25 19:15:08 | L6-CL | Started | live Claude suites on the merged claude-session |  |
| 2026-12-25 19:21:53 | L6-CL | Completed | Pass | self-turn 9/9, interrupt-resume 9/9, background task 12/12 |
| 2026-12-25 19:22:26 | L6-LT90 | Started | LT90-002 and 004 with the stand-in |  |
| 2026-12-25 19:23:09 | L6-LT90 | Completed | Pass | 2 passed with the stand-in; test restored |
| 2026-12-25 19:23:09 | L6-TPS | Started | token meter transport with scripted agy |  |
| 2026-12-25 19:24:35 | L6-TPS | Completed | Pass | 1/1 |
| 2026-12-25 19:24:40 | SDD6 | Started | whole send-delivery probe on the merged build |  |
| 2026-12-25 19:31:53 | SDD6 | Completed | Pass | 20/20 |
| 2026-12-25 19:33:04 | G6-FAILED | Started | real Grok 2 and scripted model; the message's call refused |  |
| 2026-12-25 19:33:53 | G6-FAILED | Completed | Pass | turn failed; Grok named 1, recorded 2 answered calls, standard step |
