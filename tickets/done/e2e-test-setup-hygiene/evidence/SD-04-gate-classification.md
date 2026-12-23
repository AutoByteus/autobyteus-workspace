# SD-04 · Every `RUN_*` gate under `tests/e2e` (SR-003, AR-001)

Names without `RUN_`. Source: every gate read from the environment in `tests/e2e` and `test-support`, with its suite's header and imports. Tree: `244b696ff0`.

**The question for each gate:** does any suite behind it need a real provider, account, service or download? If not, it is scripted and the guard stays on.

## Scripted: listed in `SCRIPTED_GATES` (31)

| Gates | Proof |
| --- | --- |
| AGY_FAILURE, CLAUDE_RESTORE_LOOPBACK | run with the guard on, SD-03 |
| BACKGROUND_TASK_STATUS, BUSY_STOP_NOW, CONTEXT_FILE_PROCESS, DEEPSEEK_HARNESS_STANDALONE, HISTORY_LIST_TIMING, LARGE_RUN_ACTIVATION_TIMING, NATIVE_APP_TOOL_SEARCH, NATIVE_BACKGROUND_TASK, NATIVE_STANDALONE_SHUTDOWN, PEER_BACKGROUND_STATUS, PLATFORM_NOTICE_IDENTITY, READ_FILE, RESTART_REMINDER, RUNNING_RUNS, STORED_ROUTER, TURN_FAILURE_CONTINUE, USAGE_LIMIT_PEER, USAGE_LIMIT_SWITCH | run with the guard on by the reviewer, AR-02 |
| DEEPSEEK_HARNESS_SCRIPTED | run with the guard on, 6 passed (dsh 0.3.0-rc.4) |
| CODEX_PEER_BUDGET | run with the guard on (`-t "RC-03\|RC-771H\|RC-771I"`), 3 passed. Its Codex is a fixture |
| TURN_FAILURE_CONTINUE_LARGE_TEAM | run with the guard on (`-t TFC-15`), 1 passed |
| ROUTING_WINDOW | run with the guard on (`-t UL-25`), 1 passed. UL-26 and the UL-19 cap were not run (long) |
| TOKEN_TPS | run with the guard on: no refused request; 1 failed, "Agent stream did not connect" in its browser probe. The same with base's `vitest.config.ts` (FU-008) |
| AGY_ERROR_BROWSER | Read. A browser probe over the scripted AGY suite; the test process requests only its own server |
| ORG_CONVERSION_COST, LARGE_CONTEXT_FILE | Read. A built server on 127.0.0.1 and generated files, no outside address in the suite. Not run: 1.6 GB and 3.6 GB written |
| DISK_FULL_CONTEXT_FILE | Read, the same file as LARGE_CONTEXT_FILE. macOS only |
| RUNNING_RUNS_DOCKER | Read. A container on a loopback port with the scripted AGY CLI. No Docker here |
| GROK_SCRIPTED | Read. "Grok scripted (no model)". Its suite also needs GITHUB_PROXY, which is live and turns the guard off |

A mistake in this list is loud: the suite fails and names the host.

## One gate decided by its value

`CODEX_PROVIDER_RESTORE`: `loopback` is "an entirely local rehearsal", `sign-in` uses a subscription. `isLiveRun` treats the value `loopback` as scripted. Run with the guard on: 1 passed.

## Live: not listed

| Why | Gates |
| --- | --- |
| Real Antigravity with the local login | AGY_E2E, AGY_BACKGROUND, AGY_CAPABILITY, AGY_CAPSULE_TOOLS_LIVE, AGY_COMPACTION, AGY_CONTEXT_FILES, AGY_RECOVERY, AGY_RESULT_CONTENT_LIVE, AGY_SWITCH_BACK |
| Real Claude (login or key) | CLAUDE_E2E, CLAUDE_5_5, CLAUDE_AUTO_COMPACTION, CLAUDE_PROMPT_CACHE, CLAUDE_SUBSCRIPTION, TURN_FAILURE_CONTINUE_LIVE_CLAUDE |
| Real Codex | CODEX_E2E, CODEX_MCP, CODEX_NATIVE_POLICY_LIVE, CODEX_RELAY_DOCKER, AUTOBYTEUS_ORG_CONTAINER, AUTOBYTEUS_TEAM_FOLLOWS |
| Real Grok; or real Grok CLIs downloaded (GROK_VERSIONS) | GROK_E2E, GROK_RELEASE_TURN, GROK_VERSIONS |
| Real DeepSeek | DEEPSEEK_E2E, DEEPSEEK_HARNESS_E2E |
| LM Studio, often on another computer of the network | LMSTUDIO_E2E |
| Real providers on the native runtime | ANTHROPIC_CACHE, ANTHROPIC_STORED_CONFIG_LIVE, COMPACTION_CACHE, LONG_COMMAND_LIMITS, NATIVE_BACKGROUND_TASK_LIVE, NATIVE_COMPACTION_METER, NATIVE_LONG_TURN_LIVE, NATIVE_OUTPUT_LIMIT, NATIVE_PINNED_MEDIA_LIVE, REAL_E2E, RUNTIME_TOKEN_USAGE |
| Real models on several runtimes | AUTOBYTEUS_SEMANTIC_MEMORY, BLOCKED_ROUTER_LIVE, LIVE_SKILL_DEFINITION, LIVE_TOOL_LIST, RESTART_REMINDER_LIVE, ROUTED_DELEGATION, RUNTIME_SWITCH, RUNTIME_SWITCH_MEMBERS, SKILL_NOTICE, TOKEN_TPS_LIVE, USAGE_LIMIT_SWITCH_LIVE_ROUTER |
| Real GitHub | GITHUB_MCP, GITHUB_PRIVATE_REPOSITORY, GITHUB_PRIVATE_REPOSITORY_DOCKER, GITHUB_PROXY |
| Real npm from the test process | NODE_INSTALLS_CONTAINER |
| Real computers. COMPUTER_LIVE is shared by scripted suites and by `computer-live`, which uses real providers; the engine gates download the engine and images | COMPUTER_LIVE, COMPUTER_ENGINE_LIVE, COMPUTER_ENGINE_RELAY_LIVE |
| Not a Vitest suite (`.docker.mjs`), so the setup never runs | PRISMA_ENGINE_DOCKER |

And one gate without the prefix: `SEARCH_MEMORY_LIVE_E2E=<runtime>`, real runtimes.

## The vault change (AR-002)

| Run on the revised code | Result |
| --- | --- |
| Every suite that uses `openOwnVault` or `openFixtureKeyrings`, no gate, with the unit tests of the runtimes, the updates schema and the setup | 76 files: none failed; the gated ones skipped |
| The same helpers behind scripted gates: both MCP suites, `agy-skill-definition-changes-transport`, `deepseek-harness-scripted-provider` | 2, 1, 2 and 6 passed |
| `-edit-launch`, `-resume` and `autobyteus-native-tool-search` with `AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:1`, an address nothing answers | 7, 6 and 1 passed: they never touch the selected vault, so their `captureTestVaultSelection` calls had no use left |
| `pnpm typecheck` | PASS, production 0, tests 773 in 265 (the baseline) |
| Unused names in touched files; `tracked-imports`; `e2e-node-credential-paths` | none; 2/2; 4/4 |

The recorder saw no outside request in any of these runs. `grok-build-real-versions` was not run (it downloads real CLIs); only a comment changed there.

The shared setup files (`vitest.config.ts`, `outside-requests.ts`, `user-install-node.mjs`) are the ones of SD-01, so SD-03's whole-suite runs stand. Those runs set no gate, so the longer gate list cannot change them.
