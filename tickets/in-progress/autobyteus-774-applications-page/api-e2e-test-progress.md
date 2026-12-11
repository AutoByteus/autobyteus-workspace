# API/E2E Test Progress — autobyteus-774

Your own progress log while tests run. Read it first whenever you pick the run back up.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Clone: `/private/tmp/api774/wt` (branch `codex/autobyteus-774-api-e2e`, from `1c7177b39f`; code `19d767ec23`). Raw evidence under `/private/tmp/api774/ev/<case>/` until copied into `evidence/api-e2e/`.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-11 10:55 | setup | Completed | Pass | clone, frozen install, server prepare:source + build, test:integration:prepare, nuxi prepare (`/private/tmp/api774/logs/setup.log`) |
| 2026-12-11 10:58 | API-01 | Checkpoint | — | `projects-feature-probe.mjs` rewritten (others = other settings; Basics wait = `application-runs-card`); not run yet |
| 2026-12-11 11:00 | API-04 | Started | — | new `application-launch-settings.e2e.test.ts`, alone under cleanenv |
| 2026-12-11 11:01 | API-04 | Checkpoint | — | runs 1–3: scripted AGY refused by credential readiness (pre-existing: `unsupported` authority); switched to the fake Codex app-server; record reader fixed to `root_team.members[].launch_configuration` |
| 2026-12-11 11:02 | API-04 | Completed | Pass | run4: 5/5; control (realign ignores agent identity in dist): LS-04 fails, others pass; dist restored (cmp) |
| 2026-12-11 11:04 | API-06 | Started | — | whole server E2E in background (task b3le7y1ha), log /private/tmp/api774/ev/API-06/run.log; do not rebuild dist while it runs |
| 2026-12-11 11:12 | API-02 | Checkpoint | — | `application-listing-probe.mjs` rewritten for the Applications page (P01–P14); `node --check` OK; not run (whole E2E running) |
| 2026-12-11 11:14 | API-03 | Checkpoint | — | `application-setup-without-default-runtime-probe.mjs` rewritten for Configure on the run settings card (S01–S04, fake Codex); `node --check` OK; not run |
| 2026-12-11 11:15 | API-09 | Started | — | AC-011 search (rg) |
| 2026-12-11 11:15 | API-09 | Completed | Pass | only historical records (tickets/done, old evidence logs), retirement statements and code comments; CR-004 wording noted (`/private/tmp/api774/ev/API-09/ac011-search.log`) |
| 2026-12-11 11:31 | API-06 | Completed | Fail | 6 failed / 147 passed / 195 skipped files; 12 failed tests; one cause: every app launch refused `Credential readiness is unsupported for model runtime 'antigravity_cli'` (standalone host: `Not signed in … Run agy`) |
| 2026-12-11 11:33 | API-06 | Checkpoint | — | control: dist readiness loop given no slot (the old `required`-only skip, fixture slots carry no `required`): run-deletion 4/4 + run-request 1/1 pass; dist restored (cmp) |
| 2026-12-11 11:36 | API-10 | Completed | Pass | server src 0 errors; tests 869 = baseline; `node --check` of the three probes |
| 2026-12-11 11:37 | round | Completed | Fail | product Fail ends the round: API-01, API-02, API-03, API-05, API-07, API-08 are Next Round |
