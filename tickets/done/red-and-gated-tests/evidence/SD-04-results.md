# SD-04 · Results with the change (SD-01; runs 12–14 with AR-01 too)

This image host, as root, Node 22, `env -i`, empty HOME, `--maxWorkers=2`, the server built from the same commit. Base `d8efb41f67` unless the row says otherwise. Later commits on `personal` up to `5d5d110536` are release records and a version number.

| Run | What | Result |
| --- | --- | --- |
| 1 | `pnpm test:integration`'s files (on `0b243f0d3e`) | 618 passed, 73 skipped, **0 failed**; `processAccount is not a function` appears nowhere |
| 2 | Its application-backend files again on `d8efb41f67`, because autobyteus-49 changed that code, and the repaired case | 46 passed |
| 3 | Unit `computers`, `e2e-helpers`, `setup`, and all of `tests/architecture` | 343 passed, 1 failed: `node-access-boundaries` NAS-86, see below |
| 4 | `read-file-large-built-server`, `stored-router-launch`, `deepseek-harness-standalone-host`, `background-task-status-count`, `native-application-tool-search`, `runtime-account-switch-restart-built-server`, with their gates (on `0b243f0d3e`) | 13 passed, 2 skipped |
| 5 | `native-application-tool-search` again on `d8efb41f67` | 4 passed |
| 6 | `github-private-repository-built-server`, the emulated case (on `0b243f0d3e`): a suite with its own Node options | 1 passed, 1 skipped (real GitHub) |
| 7 | All 107 files behind `RUN_AGY_FAILURE_E2E=1`, with `RUN_HISTORY_LIST_TIMING=1` and `RUN_LARGE_RUN_ACTIVATION_TIMING=1` | 523 passed, 59 skipped, **0 failed** (100 minutes) |
| 8 | Every other suite that starts a built server through the shared starters and needs no live gate, and `tests/e2e/shutdown`, with the scripted gates PEER_BACKGROUND_STATUS, RESTART_REMINDER, RUNNING_RUNS, TURN_FAILURE_CONTINUE, USAGE_LIMIT_SWITCH, USAGE_LIMIT_PEER, BUSY_STOP_NOW (81 files, 43 minutes) | 232 passed, 73 skipped, failures in 4 files, see below |
| 9 | `token-meter-tps-transport` (`ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-tps-cli.mjs`, Chromium) | 1 passed, with the final probe |
| 10 | The probe's default mode: `node autobyteus-web/tests/e2e/token-usage/token-meter-tps-probe.mjs --output-dir <new>` | pass. On base it fails (E16) |
| 11 | Typechecks: server production 0, tests 773 (baseline 773); web production 0, tests 85 (baseline 85). Test catalog, licensing, artifact hygiene | PASS |
| 12 | SD-01 plus AR-01 on `9705dc1c2d`: the nine suites that AR-01 changes or whose harness it changes, with their gates | 46 passed, 0 failed, 0 skipped |
| 13 | The same: server typecheck | PASS, production 0, tests 773 (baseline 773) |
| 14 | The same: `tsc -p tsconfig.tests.json --noUnusedLocals --noUnusedParameters`, names in the 44 edited files | none |

**The four files of run 8.** Each was run again without this change.

| File | Without the change | What it is | Now |
| --- | --- | --- | --- |
| `node-vocabulary-stored-names-startup` | fails the same | It calls the `sqlite3` program, which this container lacks (E15) | repaired, 3 passed |
| `remove-built-in-project-task-manager-startup` E-002, E-004 | fails the same | It needs a folder that cannot be removed. Root removes a read-only folder (E17). As `nobody` on this computer: 4 of 4 pass (design-review-report.md) | limit of root, stated |
| `busy-run-stop-now`, the server case | passed | Intermittent. The listing taken right after the check shows both processes gone; the check itself ran in the moment before their new parent had collected them. Its own starter, not touched by this change before (E18) | repaired, 5 of 5 passed |
| `removed-remote-provider-saved-selection-graphql` | passed | One server start ended early (`TEST_SERVER_START_FAILED`). 8 of 8 repeats with the change pass. The starter hides the server's output, so the cause of that one is not established (E19) | follow-up FU-003 |

**C14-01's measurement in run 7:** 72 delegated runs made and 72 counted.

**NAS-86** fails on `personal` too and is left red on purpose: autobyteus-910 FU-910-06, autobyteus-49 FU-002. It asks for a test of a refusal the product does not have yet.

The skipped cases need another gate, a real provider or another operating system. No case was skipped by this change.
