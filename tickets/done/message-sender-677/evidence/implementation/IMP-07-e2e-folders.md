# IMP-07 — The touched server E2E folders

- **Branch run:** commit `67f9349d08` (built `dist/`), 2026-11-30.
  - Command: `env -i PATH HOME=<temp> TMPDIR USER RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs pnpm -C autobyteus-server-ts exec vitest run tests/e2e/person-profile tests/e2e/agent-collaboration tests/e2e/app-data-migrations tests/e2e/run-events tests/e2e/remote-collaboration tests/e2e/projects tests/e2e/agent-team-runs tests/e2e/agent-org-runs --no-watch` (68 min).
  - Result: `Test Files 7 failed | 60 passed | 6 skipped (73)`, `Tests 7 failed | 326 passed | 24 skipped (357)` (`IMP-07/branch-summary.txt`).
  - Every 677 case passes, among them `person-profile` (674's privacy, AC-005), `message-sender-built-server` (4/4) and the two-server remote collaboration suite.
- **The same 7 fail on base** (`origin/personal` @ `a6fbab07eb`, a temporary worktree, built, the same 7 files): `Test Files 7 failed (7)`, `Tests 7 failed | 20 passed | 3 skipped (30)` (`IMP-07/base-summary.txt`).
  - Six are Org-root journeys (`no member at /ceo_agent`, Org member file changes, Org-hosted root status, follow-up Tasks through the Org stream, lazy members, ad-hoc Task closure). The seventh is `delegated-runs-own-runs-startup` DRO-1 ("AgentOrg package is not a container: a released Org tree that was not converted").
  - They are a base condition, not 677's; in the branch run `20261130_message_sender_marks` reported `SUCCEEDED`.
