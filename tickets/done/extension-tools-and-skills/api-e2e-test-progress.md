# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-25 22:27 | API-01 | Started | | search |
| 2026-12-25 22:27 | API-01 | Completed | Pass | one hit: the contract-version history comment; no name, role or class |
| 2026-12-25 22:27 | FRESH-01 | Started | | background build in /home/ryan-ai/hdd_drive/autobyteus_org/scratch-ets-api-e2e-4027fd4a92 (fresh-build.log) |
| 2026-12-25 22:34 | FRESH-01 | Checkpoint | | host build: install, trust, unit checks, guards, typecheck pass; stops at the node-pty rebuild (no `make` on this computer). Repeating in an ubuntu:22.04 container after the server package target |
| 2026-12-25 22:34 | FRESH-02 | Started | | server release job's server-package target from the cleaned clone |
| 2026-12-25 22:40 | FRESH-02 | Completed | Pass | server-package target built from the clean clone (no desktop tool left in its dist) |
| 2026-12-25 22:41 | API-03 | Started | | extension e2e folder on a fresh server build; same run covers API-04 to API-08 |
| 2026-12-25 22:54 | API-03 | Completed | Pass | journey 11/11 first run; signed catalog 7/7 alone (combined run: its server start timed out once, rerun both at the end) |
| 2026-12-25 22:54 | API-04 | Completed | Pass | EAK-07 |
| 2026-12-25 22:54 | API-05 | Completed | Pass | EAK-08 |
| 2026-12-25 22:54 | API-06 | Completed | Pass | EAK-09; notices arrived within the busy turn |
| 2026-12-25 22:54 | API-07 | Completed | Pass | EAK-10 |
| 2026-12-25 22:54 | API-08 | Completed | Pass | EAK-11 |
| 2026-12-25 22:55 | LIVE-01 | Started | | live test, real Claude (signed-in CLI, haiku); covers LIVE-02 |
| 2026-12-25 22:58 | LIVE-01 | Checkpoint | | run 1: tool, marker, picture and first skill read passed; failed on my every-turn sign-off assertion (model did not reopen the skill). Test now asks for the skill; rerunning |
| 2026-12-25 23:02 | LIVE-01 | Checkpoint | | run 2: A passed; B failed on my assertion that an unticked skill's link leaves the workspace (base rule: announced, not unlinked). Assertion removed; rerunning |
| 2026-12-25 23:04 | LIVE-01 | Completed | Pass | run 3, KIT-LIVE-claude-A |
| 2026-12-25 23:04 | LIVE-02 | Completed | Pass | run 3, KIT-LIVE-claude-B |
| 2026-12-25 23:04 | LIVE-04 | Started | | live test, real Codex (gpt-6.1-terra medium, throwaway CODEX_HOME); covers LIVE-05 |
| 2026-12-25 23:06 | LIVE-04 | Completed | Pass | KIT-LIVE-codex-A, first run |
| 2026-12-25 23:06 | LIVE-05 | Completed | Pass | KIT-LIVE-codex-B, first run |
| 2026-12-25 23:06 | LIVE-03 | Started | | temporary probe tmp-kit-live-busy.e2e.test.ts, real Claude |
| 2026-12-25 23:09 | LIVE-03 | Completed | Pass | told mid-turn; new tool called in the same turn and in the next |
| 2026-12-25 23:11 | FRESH-01 | Checkpoint | | container build running in the background (ets-api-e2e:build, container ets-fresh, /home/ryan-ai/hdd_drive/autobyteus_org/scratch-ets-api-e2e-4027fd4a92/container-build.log) |
| 2026-12-25 23:13 | UPG-01 | Started | | released beta.10 server in container ets-journey (scripts in /home/ryan-ai/hdd_drive/autobyteus_org/scratch-ets-api-e2e-4027fd4a92/journey) |
| 2026-12-25 23:18 | UPG-01 | Completed | Pass | old tools gone and said so; 1.0.0 gives nothing; no errors |
| 2026-12-25 23:18 | UPG-02 | Started | | web dev server 127.0.0.1:3650 against the container node |
| 2026-12-25 23:24 | UPG-02 | Completed | Pass | card says 1.0.0, 2.0.0 available, gives agents nothing; 1.0.0 own settings text still names the operator |
| 2026-12-25 23:24 | UPG-03 | Started | | update, tick and save through the rendered pages |
| 2026-12-25 23:32 | UPG-03 | Checkpoint | first half Pass | update on the card, tick+save+reload in the editor, restored run told and sees the screen, no new prompt; package swap still to do |
| 2026-12-25 23:32 | DESK-01 | Started | | desktop journey through the node with 2.0.0 |
| 2026-12-25 23:43 | DESK-01 | Completed | Pass | six tools reached the test window; in use refused; stop/resume, off/on, idle release, forget/allow behaved |
| 2026-12-25 23:43 | FRESH-01 | Checkpoint | | host lacked make; container runs lacked a passwd entry, then the repository variable, then Go: third run started |
| 2026-12-25 23:46 | UPG-03 | Completed | Pass | package swap over restart, tick once, no old names; untick/save/reload/reset on the page; skills page lists none |
| 2026-12-25 23:46 | DESK-02 | Started | | fresh container; install 2.0.0 from the card; real Codex operator |
| 2026-12-25 23:48 | DESK-02 | Completed | Pass | gpt-6.1-terra: read skill, look, click, click, type, look; window shows exactly that |
| 2026-12-25 23:49 | SUITE-01 | Started | | restart-resume e2e folder, env -i, temp HOME |
| 2026-12-25 23:55 | SUITE-01 | Completed | Pass | 12 passed, 20 skipped (live, Docker and CLI gates) |
| 2026-12-25 23:55 | GATE-01 | Started | | |
| 2026-12-26 00:06 | GATE-01 | Completed | Pass | gates exit 0; server typecheck 0 production errors; extension e2e + composition 20 passed, 5 live skipped |
| 2026-12-26 00:06 | FRESH-01 | Completed | Pass | recorded after the third run; all job steps including clean image |
| 2026-12-26 00:11 | UPG-04 | Started | | released beta.10 node with the test catalog, then the new operator package |
| 2026-12-26 00:13 | UPG-04 | Completed | Pass | older node: needs a newer AutoByteus, 1.0.0 kept; new operator package there loses the desktop tools (gap for the Solution Designer) |
| 2026-12-26 00:16 | LIVE-04 | Started | | rerun after a teardown fix in the live test (graceful stop before removing folders) |
| 2026-12-26 00:19 | LIVE-04 | Completed | Pass | 2 passed with the graceful stop; no test folder left in /tmp |
| 2026-12-26 00:27 | ROUND-1 | Completed | Pass | report and revision record written (app restart at 00:24 interrupted only the writing) |
| 2026-12-26 00:54 | R2 | Started | | round 2 on c832b7b2a3: build the server, then API-01, LIVE-01 to LIVE-05 |
| 2026-12-26 00:55 | API-01 | Completed | Pass | one line, the contract 7 history comment, as in round 1 |
| 2026-12-26 00:55 | LIVE-01, 02, 04, 05 | Started | | committed live test on c832b7b2a3, Claude sign-in and throwaway CODEX_HOME |
| 2026-12-26 01:02 | LIVE-01, 02, 04, 05 | Checkpoint | | Claude 2 passed; Codex not started: my test's second block lost its certificate folder to the first block's teardown, and its afterAll then hung. Test fixed; forcing the failure paths |
| 2026-12-26 01:04 | LIVE-01, 02, 04, 05 | Started | | both gates in one invocation, with the fixed test |
| 2026-12-26 01:09 | LIVE-01, 02, 04, 05 | Checkpoint | | second run: 3 passed, Claude A failed on my prompt (the model left the code out while quoting 'the marker text'; the tool result held it). Prompt made exact; running both again |
| 2026-12-26 01:14 | LIVE-01, 02, 04, 05 | Checkpoint | | Claude A failed again on phrasing although its session record holds the marker. Tool answer and prompt name a greeting code; account connectors off; running both again |
| 2026-12-26 01:20 | LIVE-01, 02, 04, 05 | Completed | Pass | 4 passed in one invocation on c832b7b2a3; nothing left in /tmp; auth.json unchanged |
| 2026-12-26 01:20 | LIVE-03 | Started | | temporary probe on c832b7b2a3, real Claude, tick while 'sleep 30' runs |
| 2026-12-26 01:22 | LIVE-03 | Completed | Pass | command moved to the background 4 s after the tick, wrote its file at its own end; new tool called in the follow-up turn and the next |
| 2026-12-26 01:30 | R2 | Completed | Pass | report and API-REV-002 written |
