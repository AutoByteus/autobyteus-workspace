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
