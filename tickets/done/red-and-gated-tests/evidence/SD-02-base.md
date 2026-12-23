# SD-02 · Results on unchanged `personal` (`0b243f0d3e`)

This image host, as root, Node 22, `env -i`, empty HOME, `--maxWorkers=2`, the server built. AGY = `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-failure-cli.mjs`.

| Files | Gate | Failed on base |
| --- | --- | --- |
| `team-agent-tools-mcp-lifecycle.integration` | – | 1 of 1 |
| `server-package-contents` | – | the file (5 cases never ran) |
| `computer-kept`, `computer-agent-kept` | – | 1 each |
| `background-task-status-count` | RUN_BACKGROUND_TASK_STATUS_E2E | BTS-02 |
| `history-list-read-timing` | AGY + RUN_HISTORY_LIST_TIMING | C14-01 |
| `stored-router-launch` | RUN_STORED_ROUTER_E2E | 2 of 2 |
| `native-application-tool-search` | RUN_NATIVE_APP_TOOL_SEARCH_E2E | NAT-1, NAT-2 |
| `read-file-large-built-server` | RUN_READ_FILE_E2E | RF-01 |
| `deepseek-harness-standalone-host` | RUN_DEEPSEEK_HARNESS_STANDALONE_E2E | 1 of 1 |
| `token-meter-tps-transport` | RUN_TOKEN_TPS_E2E, `agy-tps-cli.mjs` as the CLI, Chromium | 1 of 1 |
| `agy-native-image-multi-artifact-preview` | AGY | E-002/E-004 |
| `agy-failure-transport` | AGY | 14 (7 Team, 7 Org) |
| `agy-interrupt-resend-transport` | AGY | AC-006, the Team case |
| All other files behind AGY (101 files, 395 passed, 126 skipped) | AGY | 10: `controlled-org-publication-http` 1; `stop-nothing-to-stop` Team member; ODM-1; EC-04; CPW-R2, CPW-H1; LS-02, LS-05; EX-04, EX-05 |

`remote-delegation-two-server` also failed in that last run, only because `pnpm test:integration:prepare` had not been run. It is not a failure of `personal`.
