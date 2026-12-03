# Delivery evidence — autobyteus-703

All files were produced on the delivery branch `delivery/episodic-catalog-703` at merge commit `2b03967ce7` (ticket head `c64885427e` plus `origin/personal` `d3205f3ec9`), in the delivery worktree `episodic-catalog-703-delivery`, on 2026-12-03. Each file starts with the commit, the start time, the machine load and the command, and ends with the end time and exit code. The machine load was 40 to 134 (other work on the machine); the load at each start is in the file.

| File | What it is | What to look for |
| --- | --- | --- |
| `DEL-01-prepare-source.txt` | `pnpm -C autobyteus-server-ts prepare:source` (builds `autobyteus-ts` and the two shared SDK packages, generates the Prisma client) | `exit 0` |
| `DEL-02-server-typecheck.txt` | `pnpm -C autobyteus-server-ts typecheck` | `production errors: 0; test-file errors: 965 in 296 files (baseline 965 in 296 files)`, `PASS` |
| `DEL-03-web-typecheck.txt` | `pnpm -C autobyteus-web typecheck` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| `DEL-04` to `DEL-06` | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | `Passed.` (the first two), `exit 0` (all three) |
| `DEL-07-ticket-unit-folders.txt` | the ticket's unit folders `tests/unit/agent-episodic-catalog`, `tests/unit/agent-memory`, `tests/unit/memory-search`, `--maxWorkers=2` | `Test Files 34 passed (34)`, `Tests 272 passed (272)` (implementation's IMP-09 count at `d4bf21186d` was the same) |
| `DEL-08-server-build.txt` | `pnpm -C autobyteus-server-ts build` (`prebuild`, `tsc`, asset copy, built-in agents bootstrap smoke) | `Built-in agents bootstrap smoke check passed.`, `exit 0` |
| `DEL-09-episodic-catalog-e2e.txt` | `tests/e2e/memory/episodic-catalog.e2e.test.ts` on that build, under `env -i` with a fresh HOME and TMPDIR, `RUN_AGY_FAILURE_E2E=1` and the scripted AGY CLI (the file contains the vitest colour codes) | `Test Files 1 passed (1)`, `Tests 7 passed (7)`, EC-01 to EC-07 each with a `✓`, `exit 0`. Started at load 86 |
| `DEL-10-sets-and-searches.txt` | the rerun plan's sets (own 9, incoming 103, both 0), the search of the 83 incoming server `src/` and `tests/` files for the ticket's symbols (no match), the callers of discovery's `rootOf`, and the workflows a push of this range can trigger | `(none above this line)` under "both"; `grep exit 1` |
| `DEL-11-check-contract-dist.txt` | `pnpm check:contract-dist` after the second base move (`3324f0c626`) | `PASS: the tracked dist/ of 3 contract packages matches their source` |
| `DEL-12-server-typecheck-2nd-refresh.txt`, `DEL-13-web-typecheck-2nd-refresh.txt` | both typechecks at `3324f0c626` | the same baselines (965 in 296 files; 85 in 35 files), `PASS` |
| `DEL-14-workflow-runs.txt` | the workflow runs after the two pushes | the ticket-branch push started `Application SDK Release` run `47125562452`: `Verify the four packages` success, `Publish to npm` skipped; the `personal` push started none |

Not run, with the reason (see `release-deployment-report.md`): `codegen:check` (no GraphQL operation or generated file changed on either side); `check:contract-dist` at the first base move (no contract package changed; it ran at the second, `DEL-11`); the fresh-start build (no build input among the ticket's nine files); any suite the plan does not reach (the whole server E2E, unit and integration results of API/E2E stand).
