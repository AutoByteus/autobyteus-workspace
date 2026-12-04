# API/E2E Test Progress

- Execution coverage report: `tickets/in-progress/runtime-switch-delegated-restore/api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases (API-01…API-10)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-03 19:15 | API-01…API-07 | Completed | Pass | Reused directly from implementation-handoff.md Checks Run (IMP-01…IMP-07); no code changed between `0f12e06d1a` and HEAD `f7e8523de0` (`git diff --stat` confirms docs/evidence only) |
| 2026-12-03 19:21 | API-08 (c79da3) | Started | — | Built `autobyteus-server-ts` first (needed for E2E layer too); set up Node 22 + corepack `pnpm` shim |
| 2026-12-03 19:25 | API-08 (c79da3) | Completed | Pass | `TEST_PROBE_RUN_DIR=~/.autobyteus/server-data/memory/agents/data_engineer_c79da3f95f464297a13096539fe7c6fe` real-copy probe: present, not refused, byte-unchanged; see evidence/API-08-ac007-real-copy-c79da3.log |
| 2026-12-03 19:25 | API-08 (a490c7) | Started | — | Second affected real run |
| 2026-12-03 19:25 | API-08 (a490c7) | Completed | Pass | Same result; evidence/API-08-ac007-real-copy-a490c7.log. Temporary probe file removed from `autobyteus-server-ts/tests/unit/` afterward (QR-001: not committed) |
| 2026-12-03 19:23 | API-09 (attempt 1) | Started | — | `pnpm test:e2e` (whole server E2E suite, 327 files) started in the background after `pnpm -C autobyteus-server-ts build`; this is a long run, monitored while other cases proceed |
| 2026-12-03 19:47 | API-09 (attempt 1) | Completed | Fail (setup error, not a product defect — see below) | `Test Files 1 failed \| 139 passed \| 187 skipped (327)` / `Tests 3 failed \| 643 passed \| 892 skipped (1538)`, all 3 failures in `tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts`. Cause found (Rule 9): I ran `pnpm test:e2e` from my normal interactive shell, inheriting its real `HOME`/env instead of the file's own documented clean-environment invocation (`env -i PATH="$PATH" HOME=<resolved temp> TMPDIR="$TMPDIR" …`, TESTING.md "Clean environment elsewhere"). Confirmed by rerunning the one failing file alone under its documented command: all 3 pass (`/tmp/api-09-isolated-failure-rerun.log`, `Test Files 1 passed (1)` / `Tests 3 passed (3)`) |
| 2026-12-03 19:49 | API-09 (attempt 2) | Started | — | Rerun of the whole suite under `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm --filter autobyteus-server-ts test --run tests/e2e`, this time matching TESTING.md's documented clean-environment invocation |
| 2026-12-03 20:13 | API-09 (attempt 2) | Completed | Pass | `Test Files 140 passed \| 187 skipped (327)` / `Tests 646 passed \| 892 skipped (1538)`, zero failures, duration 1482.22s (~24.7 min). Evidence/API-09-whole-server-e2e-suite.log; attempt 1's log kept for transparency at evidence/API-09-whole-server-e2e-suite-ATTEMPT1-superseded.log. All vitest/node processes confirmed exited (`ps aux \| grep vitest` empty) |
| 2026-12-03 20:14 | API-09, API-08, API-10 | Completed | Pass | Round complete: finalizing `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`, and committing the ticket folder before handoff |
| 2026-12-03 19:30 | API-10 | Started | — | Independent repeat of implementation's step-4 stale-assertion search |
| 2026-12-03 19:31 | API-10 | Completed | Pass | `rg` search (137 matches) reviewed line by line; every match is either already-updated by implementation or a correctly-unaffected other-notice-kind / mocked-activity assertion; no stale assertion found. See evidence/API-10-stale-search-review.log |
