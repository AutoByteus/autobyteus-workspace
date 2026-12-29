# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-29 09:46 | setup | Checkpoint | | Plan written. Scratch: scratch-68-api-e2e. Building branch server; cloning base. |
| 2026-12-29 09:47 | API-68-10 | Started | | branch build; server e2e counts |
| 2026-12-29 09:56 | API-68-10 | Checkpoint | | first run: TEST_SERVER_START_TIMEOUT beside the base install (disk load); rerun alone |
| 2026-12-29 10:02 | API-68-10 | Checkpoint | | branch: 1 passed; now the same file on the base build |
| 2026-12-29 10:05 | API-68-10 | Completed | Pass | branch 1 passed; base fails (9 codex starts, 4 model lists at server start) |
| 2026-12-29 10:05 | API-68-11 | Started | | branch build |
| 2026-12-29 10:11 | API-68-11 | Completed | Pass | branch 3 passed; base 2 failed (technical text with path) |
| 2026-12-29 10:11 | API-68-12 | Started | | branch build |
| 2026-12-29 10:17 | API-68-12 | Completed | Pass | branch 2 passed; base 2 failed (start refused: no logged-in account) |
| 2026-12-29 10:17 | API-68-13 | Started | | branch build |
| 2026-12-29 10:18 | API-68-13 | Completed | Pass | 3 passed |
| 2026-12-29 10:18 | API-68-06 | Started | | background: test:integration:prepare, then server e2e folders of app-config, app-runtime, app-pages |
| API-68-01 | Started | 2026-12-29 10:27 | light gates beside the running e2e folders; typechecks follow after |
| API-68-04 | Started | 2026-12-29 10:53 | 176 web-nuxt files of the eight picked groups |
| API-68-04 | Completed | 2026-12-29 11:01 | Pass: 176 files, 1468 tests |
| API-68-06 | Checkpoint | 2026-12-29 11:07 | 140 passed, 3 failed (TEST_SERVER_START_FAILED in application-listing-contract-cut and application-removed-never-started-restart), 2 gated files skipped; rerunning those two files alone |
| API-68-06 | Completed | 2026-12-29 11:11 | Pass: 143 of 143 ran tests. First run 140 passed, 3 failed because I started the server typecheck (its prepare step cleans and rebuilds autobyteus-ts/dist) while two files were still starting servers; those 2 files alone: 3 of 3 passed. 2 gated live files skipped |
| API-68-01 | Completed | 2026-12-29 11:11 | Pass: licensing, artifact hygiene, test catalog, module cycles, server and web typecheck (test-file error counts equal the baselines) |
| API-68-07 | Started | 2026-12-29 11:11 | 33 files, run alone; server build of this round's prepare step |
| API-68-07 | Checkpoint | 2026-12-29 11:37 | 130 passed, 1 failed (runtime-account-switch-agents, Claude ignored-interrupt case), 76 skipped by switches; rerunning that file alone |
| API-68-07 | Completed | 2026-12-29 11:43 | Pass: 130 of 131; the one failure passed on rerun of its file alone (24 of 24). Switch-gated scripted suites follow |
| API-68-07 | Checkpoint | 2026-12-29 12:04 | MR-06 failed on branch and on base in a PATH without the real claude, which the suite needs (my host note); rerunning with ~/.local/bin on PATH, signed out in the throwaway HOME |
| API-68-07 | Completed | 2026-12-29 12:12 | Pass: gated scripted suites all pass (model routing 11 of 11 with claude on PATH; delegated copy 20 and 3; shutdown 3) |
| API-68-08 | Started | 2026-12-29 12:12 | two real Codex CLI suites, no model spend |
| API-68-03 | Started | 2026-12-29 12:16 | server-unit files of 11 picked groups |
| API-68-03 | Completed | 2026-12-29 12:25 | 2405 passed, 8 skipped, 1 failed: a stream-wait rule that fails the same on base (FU-002, already held by the Project Task Manager) |
| API-68-14 | Started | 2026-12-29 12:25 | MSP-68-1 and MSP-68-2 on the branch phone build |
| API-68-14 | Checkpoint | 2026-12-29 12:27 | MSP-68-1 Pass; MSP-68-2 failed in my case's navigation (the phone returns to the applications list after a reload); case fixed, rerunning both |
| API-68-14 | Checkpoint | 2026-12-29 12:28 | branch: both Pass; now the same two cases on the base |
| API-68-14 | Checkpoint | 2026-12-29 12:36 | branch: both Pass (12:34). The base run was cut off by an application restart; no process survived; rerunning the base |
| API-68-14 | Completed | 2026-12-29 12:37 | Pass: MSP-68-1 and MSP-68-2 pass on the branch (opened in about 0.35 s); both fail on the base (silent Codex: not set up after 18 s; signed out: marked Not set up) |
| API-68-17 | Started | 2026-12-29 12:37 | 27 phone application cases on the branch phone build |
| API-68-17 | Checkpoint | 2026-12-29 12:46 | 16 of 16 run cases Pass; MSP-986-1..11 did not start: the sample app's build tool was not linked in the worktree; relinked from the lockfile, running those 11 |
| API-68-17 | Completed | 2026-12-29 12:50 | Pass: 27 of 27 cases (MSP-986-9 failed once in the group, passed alone) |
| API-68-15 | Started | 2026-12-29 12:50 | setup probe with the new S07, then (API-68-16) the other two configuration probes and three application page probes |
| API-68-15 | Checkpoint | 2026-12-29 12:54 | S01-S06 Pass, S07: Enter on and entered, but my added assertion (no codex started at all) was beyond AC-002: the page's run-settings pickers read the model list (out of scope by the Scope Guardrail). Case corrected, rerunning |
| API-68-15 | Completed | 2026-12-29 12:56 | Pass: S01-S07; S07 Enter on 6 ms after the setup with a codex that never answers |
| API-68-16 | Started | 2026-12-29 12:56 | configuration, required-extensions, full-mode, header-and-links, page-isolation probes |
| API-68-20 | Started | 2026-12-29 13:08 | timing probe: branch then base; modes now, slow (3 s), never |
| API-68-20 | Completed | 2026-12-29 13:21 | branch: phone tap to page 231/247/243 ms and Enter on 8-10 ms after setup (now/3 s/never). Base: 1052 ms and 16 ms when Codex answers at once; with 3 s or never it does not open (says Codex isn't available) within 150 s |
| API-68-21 | Started | 2026-12-29 13:22 | real Codex 0.180.0 signed out, stand-in provider, Chrome: chat for agent and team member, Agent activity, Settings sign-in, send again |
| API-68-16 | Completed | 2026-12-29 13:27 (row written late; the runs ended between 12:56 and 13:08) | Pass: application-configuration, required-extensions, page-isolation; full-mode and header-and-links pass with system Chrome (no bundled browser under a temporary HOME) |
| API-68-21 | Checkpoint | 2026-12-29 13:27 | first run stopped at opening the run view: the Nuxt dev server reloaded the page on that screen's first visit (probe fault; API-68-21-first-run-*). Script now compiles the screens first; rerun from a clean folder |
| API-68-21 | Completed | 2026-12-29 13:35 | Pass: agent and team member, signed out: the chat shows the sentence, Agent activity shows both Failed and each run view shows 'Codex App Server is signed out'; Sign in under Settings; the same two conversations answer (tool ran for the member); runs Done. User's codex auth unchanged |
| API-68-22 | Started | 2026-12-29 13:36 | fresh clone: SDK workflow verify job; second clone: desktop Linux x64 job up to packaging |
| API-68-22 | Completed | 2026-12-29 14:06 | Pass: SDK workflow verify job (publish-step test also with the publish job's npm 11.21.3), server build, typechecks, web guards, contract dist. Desktop job: all steps pass except prepare-server's native compile of node-pty (no compiler or make on this host): Not Tested |
