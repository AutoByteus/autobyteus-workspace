# API/E2E Test Progress — autobyteus-741

Your own progress log while tests run. Read it first whenever you pick the run back up.

- Only add rows; never change earlier ones.
- Execution coverage report: `tickets/in-progress/tool-list-vanished-tools/api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` § Planned Cases (same case IDs)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools-api-e2e` (branch `codex/tool-list-vanished-tools-741-api-e2e`, at `9c8d6e9062`); scratch `/private/tmp/api741/`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-06 14:07 | setup | Started | — | `CI=true pnpm install --frozen-lockfile --offline` in own worktree (log `/private/tmp/api741/install.log`); next: prebuild, server build, then CMR-* (AGY scripted) |
| 2026-12-06 14:09 | setup | Checkpoint | — | install exit 0 (pnpm 10.28.2, Node v22.23.1); prebuild + build running in background (logs `/private/tmp/api741/prebuild.log`, `build.log`) |
| 2026-12-06 14:07 | CMR-01..05 | Started | — | scripted AGY suite on built server, log evidence/CMR-agy-scripted.log |
| 2026-12-06 14:09 | CMR-01..05 | Completed | Pass | 5 passed, 2 skipped (live gates off); evidence/CMR-agy-scripted.log, evidence/configured-mcp-agy.json; next: base-build red check of the new suite (CMR-BASE), then G-01..G-06 |
| 2026-12-06 14:11 | CMR-BASE | Completed | Pass (red on base as required) | 5 failed on 262545ca43; CMR-01 fails at the AC-003 false notice; next: typecheck+architecture with the new file (API-08), then G-01..G-06 |
| 2026-12-06 14:12 | API-08 | Started | — | server typecheck + architecture tests at be3af4b688 |
| 2026-12-06 14:14 | API-08 | Completed | Pass | typecheck PASS (test-file errors 924 = baseline), architecture 77 passed; next G-01, G-02 |
| 2026-12-06 14:14 | G-01 | Started | — | tests/e2e/restart-resume/running-runs-built-server.e2e.test.ts |
| 2026-12-06 14:17 | G-01 | Completed | Pass | exit 0; evidence/G-01.log (full log /private/tmp/api741/G-01.full.log) |
| 2026-12-06 14:17 | G-02 | Started | — | tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts |
| 2026-12-06 14:17 | G-02 | Completed | Fail? | exit 1; evidence/G-02.log (full log /private/tmp/api741/G-02.full.log) |
| 2026-12-06 14:24 | G-02 | Checkpoint | — | attempt 1 never started vitest: corepack under the fresh temp HOME tried to download pnpm (ConnectTimeoutError registry.npmjs.org); environment, not product; rerun with ./node_modules/.bin/vitest directly |
| 2026-12-06 14:24 | G-02 | Started | — | attempt 2 |
| 2026-12-06 14:27 | G-02 | Completed | Pass | exit 0 |
| 2026-12-06 14:27 | G-03 | Started | — | tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts |
| 2026-12-06 14:27 | G-03 | Completed | Pass | exit 0 |
| 2026-12-06 14:27 | G-04 | Started | — | tests/e2e/runtime/mcp-run-session-cleanup.e2e.test.ts |
| 2026-12-06 14:29 | G-04 | Completed | Pass | exit 0 |
| 2026-12-06 14:29 | G-05 | Started | — | tests/e2e/personal-settings/personal-tools-in-runs.e2e.test.ts |
| 2026-12-06 14:29 | G-05 | Completed | Pass | exit 0 |
| 2026-12-06 14:29 | G-06 | Started | — | tests/e2e/runtime/mcp-runtime-tool-matrix.e2e.test.ts tests/e2e/runtime/mcp-http-auth-agent-tool-call.e2e.test.ts |
| 2026-12-06 14:29 | G-06 | Completed | Pass | exit 0 |
| 2026-12-06 14:30 | CMR-01-CODEX, CMR-01-CLAUDE | Started | — | live, one vitest run |
| 2026-12-06 14:31 | CMR-01-CODEX, CMR-01-CLAUDE | Completed | Pass | exit 0 |
| 2026-12-06 14:31 | CMR-* final | Started | — | committed suite 9e4c3d09f5, all three gates |
| 2026-12-06 14:33 | CMR-* final | Completed | Fail? | exit 1 |
| 2026-12-06 14:34 | CMR-01-CODEX | Checkpoint | — | final run: CMR-01-CODEX failed (R1 replied DONE without a successful cmr_echo call after the load); CMR-01..05 and CMR-01-CLAUDE passed. Added diagnostics (turn entries, server logs) to the suite; rerunning CMR-01-CODEX alone into /private/tmp/api741/ev-codex-diag |
| 2026-12-06 14:36 | CMR-01-CODEX | Checkpoint | — | diagnosed: Codex code-mode hides MCP tools; the model skipped the lookup given the prompt's escape clause; the thread was reopened at the turn after the load (rollout lines 31-35); test prompt fixed in 6d3de2c0be (evidence/CMR-01-CODEX-diagnosis.md); next: final run of 6d3de2c0be with all three gates |
| 2026-12-06 14:36 | CMR-* final | Started | — | committed suite 6d3de2c0be, all three gates |
| 2026-12-06 14:43 | CMR-* final | Completed | Fail? | exit 1 |
| 2026-12-06 14:45 | CMR-01-CODEX | Checkpoint | — | final run at 6d3de2c0be: CMR-01..05 + CLAUDE pass; CODEX's first turn (before the restart) never ended: codex app-server stderr 'failed to refresh available models: request timed out' (network; server log kept as evidence/CMR-final-codex-timeout-server.log); network checked OK now; rerun CMR-01-CODEX alone |
| 2026-12-06 14:46 | CMR-01-CODEX | Completed | Pass | rerun alone, exit 0 |
| 2026-12-06 14:46 | LTU-CODEX | Started | — | codex_app_server gpt-6.1-terra |
| 2026-12-06 14:47 | LTU-CODEX | Completed | Pass | exit 0 |
| 2026-12-06 14:47 | LTU-CLAUDE | Started | — | claude_agent_sdk haiku |
| 2026-12-06 14:47 | LTU-CLAUDE | Completed | Pass | exit 0 |
| 2026-12-06 14:47 | LTU-NATIVE | Started | — | autobyteus deepseek-v4-flash |
| 2026-12-06 14:48 | LTU-NATIVE | Completed | Pass | exit 0 |
| 2026-12-06 14:49 | round 1 | Completed | Pass | all planned cases done; report, revision record written; next: commit docs+evidence, cleanup base worktree and /private/tmp/api741, handoff to code_reviewer |
