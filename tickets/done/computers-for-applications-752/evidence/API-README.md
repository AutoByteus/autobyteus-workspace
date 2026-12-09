# API/E2E evidence index (autobyteus-752, rounds 1–3: API-REV-001..API-REV-003)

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

## Round 2 (API-REV-002)

Every file below is from 2026-12-09 on the same Mac. ENV-1 is the worktree at server source `314d2e498a` (unchanged at
`e166880cf2`) plus this round's suite and fixture change. ENV-4/ENV-5 are the fresh clone and its `.app` at
`e166880cf2`. Case IDs are the round-1 IDs; API-L14 (CFA-11) and API-R07 are new.

| File | Case | Command or step | Environment |
| --- | --- | --- | --- |
| `API-R01-whole-e2e-r2.txt`, `API-R01-whole-e2e-r2.log.gz` | API-R01 | `pnpm -C autobyteus-server-ts build`, then from the root `env -i PATH HOME=<fresh temp> TMPDIR pnpm test:e2e` (excerpt: one line per file, totals) | ENV-1 |
| `API-L01-L14-cfa-r2/run2.txt`, `CFA-*.json`, `cleanup.json` | API-L01..L10, API-L14 | the suite's command (file header): `env -i PATH HOME=<fresh temp> TMPDIR RUN_COMPUTER_LIVE_E2E=1 APPLICATION_COMPUTERS_LIVE_EVIDENCE_DIR=<dir> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-computers-live.e2e.test.ts --no-watch`; `CFA-11.json` is AC-012 | ENV-1 |
| `API-L01-L14-cfa-r2/run1-environment-fault.txt` | run 1 | the same command, invalidated by my rebuild of the worktree server during the run | ENV-1 |
| `API-R02-R04-fresh-clone-r2.log` | API-R02, API-R03, API-R04 | `bash API-R02-R04-fresh-clone.sh <worktree> /tmp/a752/fresh2`, then the verify-packed reruns (pnpm 10.28.2, 11.7.0, 12.28.0) at the end | ENV-4 |
| `API-R03-verify-packed-corepack-r2.log` | API-R03 | `pnpm application-sdk:verify-packed --keep <dir>`: the corepack `pnpm@latest` failure (FU-752-04) | ENV-4 |
| `API-R05-computer-live-r2.txt`, `API-R05-r2/DSK-*.json`, `API-R05-r2/PLC-*.json` | API-R05 | the two commands in the file's header (739's `computer-desktop-live` and `plain-computer-live`) | ENV-1 |
| `API-L11-standalone-host-r2.json` | API-L11 | the demo repacked (`pnpm -C applications/computer-desk build`), then the round-1 L11 command | ENV-1 |
| `API-L12-brief-studio-sdk-012-r2.json` | API-L12 | the round-1 L12 command on the round-1 Brief Studio build (`API-L12-build.log`) | ENV-1 |
| `API-L13-r2/…` | API-L13 | the round-1 L13 command with `--app=/tmp/a752/fresh2/clone/autobyteus-web/electron-dist/mac-arm64/AutoByteus.app --package=/tmp/a752/fresh2/clone/applications/computer-desk/dist/importable-package` | ENV-5 |
| `API-R07-server-typecheck-r2.log` | API-R07 | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 |

## Round 3 (API-REV-003)

| File | Case | Command or step | Environment |
| --- | --- | --- | --- |
| `API-R08-emitted-runtime-diff-r3.txt` | API-R08 | the pre-IR-006 `dist/` copied aside, `pnpm -C autobyteus-server-ts build` at `ecbbd3384f`, `diff -rq <before> <after> -x '*.map'` (commands in the file) | ENV-1 |
| `API-R09-architecture-r3.log` | API-R09 | `env -i PATH HOME=<fresh temp> TMPDIR pnpm -C autobyteus-server-ts exec vitest run tests/architecture --no-watch` | ENV-1 |
