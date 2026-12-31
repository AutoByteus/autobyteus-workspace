# API/E2E Test Progress

- Execution coverage report: api-e2e-execution-coverage-report.md (same folder)
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Times are UTC. The rows of API-01 (start), API-05, API-06, API-07 and API-08 were written after those runs, from their logs, because this log did not exist yet.

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-31 16:32:27 | API-01 | Started |  | Desktop Release run 53000262168 (release:test on the pushed ticket branch), publishes nothing |
| 2026-12-31 16:34:39 | API-05 | Started |  | unit: closed places take no write (local, clean env) |
| 2026-12-31 16:34:39 | API-06 | Started |  | unit: refused start leaves no temporary folder |
| 2026-12-31 16:34:58 | API-05 | Completed | Pass | 76 passed, 6 skipped in the same run (E2E server could not start: shared packages had no dist) |
| 2026-12-31 16:34:58 | API-06 | Completed | Pass | same run |
| 2026-12-31 16:35:30 | API-07 | Checkpoint |  | rebuilt shared packages; lifecycle E2E 6 passed |
| 2026-12-31 16:39:00 | API-07 | Completed | Pass | typecheck, catalog, licensing, hygiene, module cycles (--ticket) |
| 2026-12-31 16:39:50 | API-08 | Completed | Pass | two memory-sync E2E files, 5 passed |
| 2026-12-31 16:44:00 | API-02 | Started |  | runner run 53001937122 job macos-15 (throwaway branch e2e/1050-sandbox, delete branch and run after) |
| 2026-12-31 16:44:00 | API-03 | Started |  | runner run 53001937122 job ubuntu-2404 |
| 2026-12-31 16:44:09 | API-04 | Started |  | prepare() timing, built modules, real home, Mac |
| 2026-12-31 16:44:21 | API-04 | Checkpoint |  | Mac median 313.6 ms, worst 525.2 ms; Linux image part pending with API-20 |
| 2026-12-31 16:53:15 | API-22 | Started |  | Windows run 53003292168 (branch e2e/1050-windows; delete branch, run, artifacts, caches after) |
| 2026-12-31 16:55:43 | API-22 | Checkpoint |  | run 53003292168 failed in my harness (install folder depth, mask step); rerun 53003664202 |
| 2026-12-31 16:55:43 | API-03 | Completed | Pass | runner job ubuntu-2404 of run 53001937122 green; evidence to be saved when the run ends |
| 2026-12-31 17:00:12 | API-03 | Completed | Pass | evidence/API-03-ubuntu-runner.log: both refusal reasons; 82 unit, 7 e2e passed |
| 2026-12-31 17:00:12 | API-02 | Checkpoint |  | macos-15 job got no hosted runner (capacity), rerun requested |
| 2026-12-31 17:00:12 | API-04 | Completed | Pass | Mac median 313.6 ms (worst 525.2), Linux image median 5.4 ms (worst 9.3) |
| 2026-12-31 17:00:12 | API-20 | Started |  | container e2e1050-node; Codex evaluator, Codex + AutoByteus tested agents, real OpenAI key from the test vault |
| 2026-12-31 17:08:07 | API-20 | Completed | Pass | Docker image, two real instances at once (Codex, AutoByteus runtime): tests overlapped and neither saw the other, closed folders empty, stop left nothing; Codex preview server ends with its own command, same outside an instance |
| 2026-12-31 17:09:15 | API-22 | Completed | Pass | windows-2025 run 53003664202: 32/32 (two instances at once, both heavy tests overlapped, closed folders, stop and app restart left nothing); first setup try failed at the app's disk lookup, follow-up FU-005 |
| 2026-12-31 17:09:15 | API-01 | Completed | Pass | build-only release run 53000262168 at 86f04f640e: all platform build jobs success, sign and publish skipped; checking artifact contents next |
| 2026-12-31 17:15:20 | API-10 | Started | - | isolated app from the signed build of run 53000262168; Claude (sonnet) evaluator, two Claude (haiku) tested agents at once; outside marker and watcher on |
| 2026-12-31 17:15:37 | API-02 | Completed | Pass | rerun of run 53001937122 got a macos-15 runner (15.8.3, arm64): unit files 8/8, EVI-1..6 passed |
| 2026-12-31 17:24:13 | API-10 | Completed | Pass | two real Claude agents at once under the built app: tests overlapped 110 s, neither look found the other, home/node/evaluator folders refused, starts 2.9 s and 5.0 s, evaluator used workFolder from the tool text, stop left no folder |
| 2026-12-31 17:24:13 | API-18 | Completed | Pass | Mac: stop leaves no folder, but a nohup preview server survives it, as on the installed pre-sandbox app (control) -> FU-006; Linux, Docker and Windows end it |
| 2026-12-31 17:24:13 | API-11 | Started | - | Codex then Grok, one at a time, each in its own instance (API-12 probe in each) |
| 2026-12-31 17:33:08 | API-21 | Started | - | Ubuntu 24.04.5 arm64 VM, userns restriction as shipped, built linux-arm64 AppImage with the installer's profile text for its path; two AutoByteus-runtime agents |
| 2026-12-31 17:33:08 | API-11 | Checkpoint | - | Codex and Grok each ran the evaluation inside its own Mac instance, one after the other; both passed the project's test; Grok's preview server survived the stop (FU-006) |
| 2026-12-31 17:42:58 | API-21 | Completed | Pass | Ubuntu 24.04.5 arm64 desktop AppImage: instances sandboxed (no withoutSandbox), package in closed ~/Documents opened, private file refused, tests overlapped 116 s unseen, stops left no folder, server or bwrap |
| 2026-12-31 17:42:58 | API-14 | Started | - | Codex and Antigravity added accounts seeded in the disposable Mac node (browser sign-in avoided after one unintended start), selected via API, both SIGNED_IN; evaluation round with them |
| 2026-12-31 17:52:02 | API-14 | Completed | Pass | Codex (vault key) and Antigravity (copied token) added accounts used inside instances: CODEX_HOME was the account folder; the Antigravity conversation was written into its account folder; both turns completed |
| 2026-12-31 17:52:02 | API-11 | Completed | Pass | Codex, Grok, Antigravity each ran the project's work inside a Mac instance; API-12: every runtime's shell tool and login shells got the instance's commands (Claude wraps pkill in its own function) |
| 2026-12-31 17:52:02 | API-13 | Started | - | new isolated app started with Finder's environment (API-23); Claude evaluator, nested instance |
| 2026-12-31 17:55:09 | API-13 | Completed | Pass | outer agent started an instance from its work folder, got the inner agent's answer and stopped it; outer note refused to the inner agent; neither ps listed the other; no instance folder of this node left |
| 2026-12-31 17:55:09 | API-15 | Started | - | two instances with heavy tests in flight, then SIGKILL of the app's main process, start again |
| 2026-12-31 17:59:17 | API-23 | Completed | Pass | signed build started with Finder's bare PATH: server took the login shell's PATH, Claude listed, instances sandboxed with commands/ first on PATH |
| 2026-12-31 17:59:17 | API-15 | Completed | Pass | app killed with two heavy tests in flight: folders removed at the next start, no process left; the server outlives a kill of the main process (no app code changed) -> FU-007 |
| 2026-12-31 18:20:00 | API-15 | Checkpoint | - | correction: FU-007 and FU-005 are withdrawn, they repeat FU-004 and FU-009 of autobyteus-927 |
