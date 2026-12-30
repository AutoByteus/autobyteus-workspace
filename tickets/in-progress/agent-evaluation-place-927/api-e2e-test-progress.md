# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note |
| --- | --- | --- | --- | --- |
| 22:49 | API-01..API-05 | Completed | Pass | reused implementation checks IMP-01..06, 09, 10, 13, 14; no source change since |
| 22:49 | (setup) | Started | | desktop app build in background, log /private/tmp/api927/logs/app-build.log |
| 22:54 | (setup) | Completed | Pass | desktop app built (electron-dist/mac-arm64/AutoByteus.app) |
| 22:54 | DUR-01, API-19 | Started | | first run of tests/e2e/evaluation-instances, log /private/tmp/api927/logs/dur01-first.log |
| 23:02 | DUR-01, API-19 | Completed | Pass | first run 3/4 (my stand-in ignored the restart notice; fixed the test), second run 4/4 |
| 23:03 | API-07, API-13 | Started | | probes/api-e2e/lifecycle.mjs, log /private/tmp/api927/logs/api07-13.log |
| 23:05 | API-07, API-13 | Completed | Pass | 12 checks passed |
| 23:05 | API-08 | Started | | probes/api-e2e/deepseek.mjs, log /private/tmp/api927/logs/api08.log |
| 23:06 | API-08 | Completed | Pass | 10 checks |
| 23:06 | API-09 | Completed | Pass | 7 checks |
| 23:06 | API-10 | Started | | added accounts |
| 23:10 | API-10 | Completed | Pass | 17 checks; first two tries failed on probe mistakes (mutation field; Switch refuses an account never signed in) |
| 23:10 | API-11 | Started | | team-and-chats.mjs: real Claude, AGY, Grok; Codex with scripted model |
| 23:43 | API-11 | Completed | Pass | 24 checks; first run's five turn fails were my wait on events the team stream does not send |
| 23:43 | API-12 | Started | | builder on Claude, AGY, Grok, Codex calls start and stop |
| 23:45 | API-16 | Started | | probes/api-e2e/idle.mjs in the background, about 93 min, log /private/tmp/api927/logs/api16.log |
| 23:48 | API-12 | Completed | Pass | 4 runtimes; Codex with a scripted model (account at its limit); first Codex try failed on my stand-in |
| 23:48 | API-14 | Started | | built desktop app, real Claude builder |
| 00:13 | API-14 | Completed | Pass | 15 checks on the branch's desktop app; earlier run's two fails were my wording checks |
| 00:13 | API-15 | Completed | Pass with a stated limit | quit: all gone. force quit: the app's own server survives (also without an instance; known, deferred before); gone after the next start that works |
| 00:14 | API-17 | Started | | image build autobyteus-927-release:arm64, log /private/tmp/api927/logs/api17-build.log |
| 00:20 | API-17 | Completed | Pass | 34 checks, evidence/API-17-linux-release-image.log; first run's 5 fails were my setup (Claude sign-in, DeepSeek key body, Grok lock slot counted as a chat) |
| 00:21 | API-18 | Started | | WSL layer built on API-17's image, node started by autobyteus-wsl-start |
| 00:36 | API-18 | Completed | Pass | run 1: 3 fails by setup (no process reaper in my container; Grok key in data/.env, removed from instances by design); runs 2 and 3 clean except the node-side DeepSeek control, which the preload cannot reach; evidence/API-18-wsl-image-layer.log |
| 00:43 | API-21 | Started | | probes/api-e2e/instance-ends.mjs (added after the DUR-01 round: no realistic run of an instance ending by itself) |
| 00:43 | API-21 | Completed | Pass | 6 checks; first try failed on my GraphQL input; evidence/API-21-instance-ends-by-itself.log |
| 00:40 | API-06 | Started | | 168 server e2e files of the picked groups, /private/tmp/api927/logs/api06.log |
| 00:52 | API-06 | Completed | Pass | 42 files passed, 126 skipped (gated); 183 tests passed, 707 skipped; 0 failed. API-02/04 static checks rerun at HEAD: architecture 91 passed, module cycles exit 0, catalog OK |
| 00:48 | API-16 | Checkpoint | | at 60.97 min the instance nothing happened in was removed; the used one is still there |
| 00:58 | API-22 | Started | | probes/api-e2e/grok-long-output.mjs: does a tested Grok agent's long command output stay after removal |
| 01:13 | API-22 | Completed | Fail | Grok keeps a tested agent's long command output in ~/.grok/agent-host/projects/<workspace>/agent-tools/<own id>.txt after the instance is removed; Claude, Antigravity, Codex clean; evidence/API-22-grok-long-output-stays.log |
| 01:19 | API-16 | Completed | Pass | 10 checks: removed 60.97 min after start when nothing happened; the used one 60.94 min after its last use; evidence/API-16-idle-60-minutes.log |
| 06:07 | (round 2) | Started | | source `556e7b04d2`, HEAD `83aa105d87`; EVI-5 added to DUR-01; server rebuild then the whole file, logs /private/tmp/api927/logs/r2-build.log, r2-dur01.log |
| 06:07 | API-24, DUR-01 | Started | | |
| 06:11 | API-24, DUR-01 | Completed | Pass | 5/5 on the rebuilt server; EVI-5 is API-24; evidence/R2-DUR-01-API-24-durable-e2e.log |
| 06:11 | API-04 | Started | | typecheck, module cycles, catalog, architecture |
| 06:11 | API-21 (round 2) | Started | | instance-ends.mjs with process-tree check, log /private/tmp/api927/logs/r2-api21.log |
| 06:12 | API-21 (round 2) | Completed | Pass | 6 checks; evidence/R2-API-21-instance-ends-by-itself.log |
| 06:13 | API-04 (round 2) | Completed | Pass | typecheck 0 production errors, test errors at baseline 712; cycles, catalog OK; architecture 91; evidence/R2-API-04-static-checks.log |
| 06:13 | API-07, API-13 (round 2) | Started | | lifecycle.mjs with process trees, log /private/tmp/api927/logs/r2-api07-13.log |
| 06:15 | API-07, API-13 (round 2) | Completed | Pass | 13 checks; evidence/R2-API-07-13-limit-team-delete.log |
| 06:15 | API-23, API-25 | Started | | chats-stay.mjs on real Claude, Antigravity, Grok; Codex scripted; log /private/tmp/api927/logs/r2-api23.log |
| 06:22 | API-23, API-25 | Checkpoint | | 44 of 51 checks: no process or folder left after stop and kill; Claude and Antigravity keep every file; 7 fails name files of Codex and Grok only; log r2-api23.log |
| 06:22 | API-26 | Started | | control without an instance, log /private/tmp/api927/logs/r2-api26.log |
| 06:26 | API-26 | Completed | Pass | control: without any instance, quit removes Codex's shell snapshot; kill removes it and Grok's grok-started-run and rewrites four Grok files; evidence/R2-API-26-control-without-instance.log |
| 06:26 | API-23, API-25 | Completed | Pass | chats and long outputs of four runtimes stay; no process or folder left after stop or kill (10 processes, gone 2.3 s after the kill); the 7 failing lines are the runtimes' own behaviour (API-26); evidence/R2-API-23-25-chats-stay-after-stop-and-kill.log |
| 06:26 | API-10 (round 2) | Started | | added-account.mjs, log /private/tmp/api927/logs/r2-api10.log |
| 06:27 | API-10 (round 2) | Completed | Pass | 17 checks; chats stay in the added folders; evidence/R2-API-10-added-accounts.log |
| 06:27 | (setup) | Started | | desktop app rebuild from source 556e7b04d2 in background (all steps of build:electron:mac but the web typecheck, FU-002), log /private/tmp/api927/logs/r2-app-build.log |
| 06:38 | (setup) | Completed | Pass | desktop app built from 556e7b04d2 and packaged as the personal flavor |
| 06:38 | API-14, API-15 | Started | | journey.mjs then force-quit.mjs instance, isolated app, logs /private/tmp/api927/logs/r2-api14.log, r2-api15.log |
| 06:41 | API-14, API-15 | Checkpoint | Pass | journey 19/19 (API-14 and the quit part of API-15); evidence/R2-API-14-built-app-journey.log |
| 06:46 | API-15 | Completed | Pass | the known limit as AC-013 names it (DEC-039); after a start that works nothing of the instance is left; evidence/R2-API-15-force-quit-during-a-test.log |
| 06:46 | API-17 | Started | | release image build from 556e7b04d2, then linux.mjs in a test-owned container, logs /private/tmp/api927/logs/r2-api17*.log |
| 06:53 | API-17 | Completed | Pass | 49/50; the one line is Codex deleting its own shell snapshot (control in the container); evidence/R2-API-17-linux-release-image.log; container, volumes, image removed |
| 06:56 | (round 2) | Completed | Pass | all planned cases run or reused; cleanup done; report and revision record written |
| 2026-12-30 10:52:15 | API-32 | Completed | Pass | (logged after the fact) WSL 2 starts on windows-2025 as the image is and on windows-2022 after wsl --update; run 52732973155; evidence/R3-API-32-wsl2-trial-on-runners.log |
| 2026-12-30 10:52:15 | (round 3 rehearsal) | Completed | Pass | (logged after the fact) check.mjs against the built Mac app, 36/36; a rehearsal, not evidence for Windows |
| 2026-12-30 10:52:15 | API-27..API-31 | Started |  | published installer on windows-2025, run 52734538760, commit 95698eb |
| 2026-12-30 11:39:18 | API-27..API-31 | Completed | Fail | (logged after the fact) run 52734538760: first-start setup failed ('download didn't finish') and the script waited without reading why; evidence/R3-API-27-run1-first-start-failed.log |
| 2026-12-30 11:39:18 | API-27..API-31 | Completed | 36/38 | (logged after the fact) run 52739765489, commit 756fad6: first start needed Try again; the quit stopped my stand-in (ran as the node's user), so no answer after the restart; evidence/R3-run2-windows-36-of-38.log |
| 2026-12-30 11:39:18 | API-27..API-31 | Started |  | run 52741954829, commit d6b26c3: stand-in kept up across the restart |
| 2026-12-30 11:50:16 | API-27..API-31 | Completed | Pass | run 52741954829, commit d6b26c3: 38/38; evidence/R3-run3-windows-38-of-38.log; throwaway branch and artifacts deleted |
| 2026-12-30 11:52:00 | (round 3) | Completed | Pass | 38/38 on windows-2025; cleanup done; report and revision record written |
