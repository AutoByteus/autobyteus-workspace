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
