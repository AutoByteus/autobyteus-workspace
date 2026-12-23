# AR-02 · Which e2e gates are scripted, and how they run with the guard on

Tree: `10703f6d78` + SD-01, on this image host. To test a gate, I listed it in `SCRIPTED_GATES`, so the guard stayed on while its suites ran. Every run used `env -i`, a new home and `--maxWorkers=2`.

## Result

No run reported a refused outside request. The failures below also occur on the unmodified base `10703f6d78`, so the guard does not cause them.

| Run | Gates | With the guard on | Failures, the same on base |
| --- | --- | --- | --- |
| g1 | PLATFORM_NOTICE_IDENTITY, BACKGROUND_TASK_STATUS, NATIVE_BACKGROUND_TASK | 15 passed, 1 failed, 3 skipped | BTS-02 |
| g2 | HISTORY_LIST_TIMING, LARGE_RUN_ACTIVATION_TIMING | 1 passed, 1 failed | C14-01 |
| g3 | CONTEXT_FILE_PROCESS, STORED_ROUTER, NATIVE_APP_TOOL_SEARCH, READ_FILE, NATIVE_STANDALONE_SHUTDOWN, PEER_BACKGROUND_STATUS, RESTART_REMINDER, RUNNING_RUNS, BUSY_STOP_NOW | 24 passed, 9 failed, 4 skipped | `context-file-storage-runtime` 4, `stored-router-launch` 2, `native-application-tool-search` 2, `read-file-large-built-server` 1 |
| g4 | USAGE_LIMIT_SWITCH, USAGE_LIMIT_PEER, TURN_FAILURE_CONTINUE, DEEPSEEK_HARNESS_STANDALONE | 62 passed, 1 failed, 7 skipped | `deepseek-harness-standalone-host` 1 |

The 12 failures are older than this ticket. I did not look for their causes.

## Gates by kind (names without `RUN_`)

**Scripted, and run here with the guard on (18).** The gates in the table. AR-01 lists them with the design's own two: 20 in all.

**Scripted by their own headers, not run by me (9).** The Solution Designer classifies them:

| Gate | Why I did not run it |
| --- | --- |
| TOKEN_TPS_E2E | needs Chromium |
| DEEPSEEK_HARNESS_SCRIPTED_E2E | needs `dsh` |
| ORG_CONVERSION_COST_E2E | writes 1.6 GB |
| LARGE_CONTEXT_FILE_E2E | large files |
| DISK_FULL_CONTEXT_FILE_E2E | macOS only |
| AGY_ERROR_BROWSER | needs a browser |
| TURN_FAILURE_CONTINUE_LARGE_TEAM | long run |
| ROUTING_WINDOW_E2E | long run |
| GROK_SCRIPTED_E2E | used only inside a suite that also needs live GitHub |

**Not clear from the name; the Solution Designer decides.**

- CODEX_PROVIDER_RESTORE: with the value `loopback` all is local; with `sign-in` it is live. A list of names cannot tell them apart.
- GROK_VERSIONS_E2E: a scripted provider, but it downloads real CLIs. It needs the outside.
- CODEX_PEER_BUDGET_E2E, the COMPUTER_* gates, and the Docker and container gates.

**Live.** The remaining gates, by their headers or live-vault imports. They stay live without being listed.
