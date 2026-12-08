# API/E2E evidence index (autobyteus-752, round 1, API-REV-001)

Every file below is from 2026-12-08 on the same Mac (macOS, Apple Silicon, Docker Desktop, Node 22). The code under test
is `82e3f147aa` (code `623b7706bb`); the new suite and fixture are in the API/E2E commit that holds this folder. The
JSON files hold no header of their own, so this index gives each one's case, command and environment. The `IMP-*`
files in `implementation/` are the implementation engineer's.

| File | Case | Command or step | Environment |
| --- | --- | --- | --- |
| `API-R01-whole-e2e.txt`, `API-R01-whole-e2e.log.gz` | API-R01 | `pnpm -C autobyteus-server-ts build`, then `env -i PATH HOME=<fresh temp> TMPDIR pnpm -C autobyteus-server-ts test:e2e` (excerpt: one line per file, then the totals; the full log is gzipped) | ENV-1 |
| `API-L01-L10-cfa/run2.txt`, `API-L01-L10-cfa/CFA-*.json`, `API-L01-L10-cfa/cleanup.json` | API-L01..L10 | `env -i PATH HOME=<fresh temp> TMPDIR RUN_COMPUTER_LIVE_E2E=1 APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR=<dir> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-computers-live.e2e.test.ts --no-watch`; one JSON summary per case, written by the suite | ENV-1 (built server, pinned desktop image `autobyteus/chrome-vnc@sha256:665ba198…`, idle limit 3 minutes by the suite's module hook) |
| `API-L01-L10-cfa/run1-failed-test-fault.txt` | API-L01..L10 run 1 | the same command before the suite's import fix | ENV-1 |
| `API-R02-R04-fresh-clone.sh`, `API-R02-R04-fresh-clone.log` | API-R02, API-R03, API-R04 | `bash API-R02-R04-fresh-clone.sh <worktree> /tmp/a752/fresh` (fresh `--no-local` clone at `82e3f147aa`), then the verify-packed reruns listed at the end of the log | ENV-2 |
| `API-R03-verify-packed-corepack.log` | API-R03 | `pnpm application-sdk:verify-packed --keep <dir>` in the fresh clone: the corepack `pnpm@latest` failure (FU-752-04) | ENV-2 |
| `API-R05-computer-desktop-live.txt`, `API-R05-dsk/DSK-*.json` | API-R05 | `env -i PATH HOME=<fresh temp> USER LOGNAME TMPDIR RUN_COMPUTER_LIVE_E2E=1 COMPUTER_DESKTOP_LIVE_E2E_IMAGE=autobyteus/chrome-vnc@sha256:665ba198… ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs COMPUTER_DESKTOP_LIVE_E2E_EVIDENCE_DIR=<dir> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-desktop-live.e2e.test.ts --no-watch` (no vault: DSK-06/07 skip) | ENV-1 (in-process Studio) |
| `API-L11-standalone-host.json` | API-L11 | `env -i PATH HOME=<fresh temp> TMPDIR AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node ../probes/api-l11-standalone-host.mjs <worktree> <this file>` | ENV-1 (the server build's `startStandaloneApplicationHost`) |
| `API-L12-build.log`, `API-L12-brief-studio-sdk-012.json` | API-L12 | Brief Studio built at tag `application-sdk-v0.1.2` (`git archive` into `/tmp/a752/sdk012`, filtered frozen install, the four SDK packages built, `autobyteus-app pack`), then `env -i PATH HOME=<fresh temp> TMPDIR node ../probes/api-l12-brief-studio-sdk-012.mjs <worktree> <package root> <this file>` | ENV-1 (built Studio server) |
| `API-L13/…` | API-L13 | `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node ../probes/api-l13-packaged-app-computer-desk.mjs --app=<fresh clone>/autobyteus-web/electron-dist/mac-arm64/AutoByteus.app --package=<fresh clone>/applications/computer-desk/dist/importable-package --output-dir=<dir>` | ENV-3 |
