# API/E2E Execution Coverage Report — autobyteus-741 (tool-list-vanished-tools)

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

## Round

- Coverage investigation: `tickets/in-progress/tool-list-vanished-tools/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/tool-list-vanished-tools/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/tool-list-vanished-tools/api-e2e-test-progress.md`
- Round and trigger: round 1; `/code_reviewer` handoff after CRR-001 Pass (reviewed source `690eaaed10`, review commit `9c8d6e9062`)
- Prior round reviewed: None
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - The suite got two later commits (`9e4c3d09f5`, `6d3de2c0be`) after CMR-01-CODEX's diagnosis. The final run used `6d3de2c0be`; CMR-01-CODEX passed on its rerun alone after a network timeout.
  - G-02 and later runs called `./node_modules/.bin/vitest` directly, because corepack under a fresh temp `HOME` tried to download pnpm.
  - G-06 needed no base comparison: it passed.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools-api-e2e/tickets/in-progress/tool-list-vanished-tools/evidence/` (files `CMR-*`, `G-*`, `LTU-*`, `API-*`; the handoff gives the commit)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (one new gated suite)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `9c8d6e9062` (source `690eaaed10`) plus my test commits `be3af4b688` → `9e4c3d09f5` → `6d3de2c0be` (each case names the commit it ran on) | macOS Darwin 25.5.0 (arm64), Node v22.23.1, pnpm 10.28.2 | `autobyteus-server-ts/dist/app.js` built in my worktree (`CI=true pnpm install --frozen-lockfile --offline`, `prebuild`, `build`: exit 0) | `env -i` with a temp `HOME`; test-owned runtime roots under `autobyteus-server-ts/tests/.tmp/`; scripted AGY (`agy-failure-cli.mjs`, `linked_skills`) |
| ENV-BASE | base `262545ca43` plus the same test file | same | `dist/app.js` built in a detached base worktree `/private/tmp/api741/base-262545` | same |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CMR-01 | AC-001, AC-003, AC-004, AC-005, AC-008; REQ-002, REQ-007 | Built server: real SIGTERM restart, real startup order (restore before the background "MCP Tool Registration"), real stdio MCP server held at start; scripted AGY | `env -i PATH HOME=$HOME USER LOGNAME TMPDIR RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs agy-failure-cli.mjs> RUN_CODEX_E2E=1 RUN_CLAUDE_E2E=1 AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault CMR_E2E_EVIDENCE_DIR=<evidence> ./node_modules/.bin/vitest run tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts --no-watch` (in `autobyteus-server-ts`; each server gets its own `HOME` and CLI home) at `6d3de2c0be`; first passed alone at `be3af4b688` (`evidence/CMR-agy-scripted.log`) | ENV-1 | Pass | `evidence/CMR-final.log`, `evidence/CMR-evidence-agy.json` (`cases.CMR-01`), `evidence/CMR-server-agy.log` | `✓ CMR-01: a restored run gets its configured MCP tool…`; JSON `"loadDoneInWindow": false`, `"r1Notices": []`, `"r1Seen": ["cmr_echo", …]`, `"r1AfterTools": ["cmr_echo", …]`, `"r1AfterToolsNotices": []`, R2 `"Your tools changed. Now available: cmr_echo."`; server log `Running runs after the restart: 1 brought back, 0 skipped, 0 failed` before `Background task 'MCP Tool Registration' completed successfully.` | The restored run answered while the load was still held, and its seen record kept `cmr_echo`. After the load it had the tool, heard nothing, and the call worked. R2, created in the window, lacked the tool, then heard "Now available" and the call worked |
| CMR-02 | AC-004 alternate; REQ-003 | Same; the server held, then exits 1 | Same run | ENV-1 | Pass | same files (`cases.CMR-02`) | `"notices": []` and `"seen": ["cmr_echo", …]` in the window; after: `"Your tools changed. No longer available: cmr_echo."`, `seen` without `cmr_echo` | Restore summary `2 brought back, 0 skipped, 0 failed` |
| CMR-03 | AC-002, AC-007; REQ-004, REQ-006 | GraphQL `discoverAndRegisterMcpServerTools` (the Tools page's mutation) on a running agent | Same run | ENV-1 | Pass | same files (`cases.CMR-03`) | `back.notices` `"Now available: cmr_echo."`; `unchanged`: `{"ok": true, "notices": []}` | — |
| CMR-04 | AC-006; REQ-005 | GraphQL `configureMcpServer` (disabled, then enabled) plus discover, then `deleteMcpServer` | Same run | ENV-1 | Pass | same files (`cases.CMR-04`) | disabled `"No longer available: cmr_echo."`, tools without it; enabled `"Now available: cmr_echo."`; deleted `"No longer available: cmr_echo."` | — |
| CMR-05 | REQ-003; SC-05 (RSK-001) | Definition save (`updateAgentDefinition`) during a held re-discovery | Same run | ENV-1 | Pass | same files (`cases.CMR-05`) | window: `"notices": []`, `"stillHeld": true`, seen keeps `list_projects` and `cmr_echo`; after: exactly `"No longer available: list_projects."` | During the hold the run's list followed the registry (no `cmr_echo`, no `list_projects`), as DEC-003 says |
| CMR-01-CLAUDE | AC-001, AC-003, AC-004, AC-005 on Claude (applies at once) | Built server, the real `claude` CLI (vault key, api-key mode, throwaway `HOME` and `CLAUDE_CONFIG_DIR`), model `haiku` | Same run as CMR-01; first passed at `be3af4b688` (`evidence/CMR-live.log`) | ENV-1 | Pass | `evidence/CMR-final.log`, `evidence/CMR-evidence-claude.json`, `evidence/CMR-server-claude.log` | `✓ CMR-01-CLAUDE`; JSON `"model": "haiku"`, window `"r1Notices": []`, `"loadDoneInWindow": false`; `r1After.ok: true`, `"notices": []`; R2 `"Now available: cmr_echo."` with `ok: true` | Real model calls of `cmr_echo`, read as successful `tool_call` entries carrying the token |
| CMR-01-CODEX | Same on Codex (takes the new list at its next turn start) | Built server, real `codex` app-server (throwaway `CODEX_HOME` with a link to `auth.json`), `gpt-6.1-terra` | CMR-01's command with `RUN_CODEX_E2E=1` alone (rerun) at `6d3de2c0be` | ENV-1 | Pass | `evidence/CMR-01-CODEX-rerun.log`, `evidence/CMR-evidence-codex.json`, `evidence/CMR-server-codex.log`; history: `evidence/CMR-live.log` (pass at `be3af4b688`), `evidence/CMR-final-attempt1.log`, `evidence/CMR-01-CODEX-diagnosis.md`, `evidence/CMR-final-codex-timeout-server.log` | `✓ CMR-01-CODEX`; R1 after the load: `{"kind": "tool_call", "toolName": "cmr_echo", "toolStatus": "success", …}`, `"notices": []`; R2 `"Now available: cmr_echo."` | Two non-product failures on the way, each with its cause found. (1) At `9e4c3d09f5`, gpt-6.1-terra answered "DONE" without looking up the tool. Codex shows MCP tools only inside its code-mode `exec`, and the prompt offered "if you do not have that tool" as a way out. The rollout shows the thread was reopened at that turn start; the prompt was fixed in `6d3de2c0be`. (2) In the final all-gates run, Codex's first turn never ended after `codex_models_manager … failed to refresh available models: request timed out` (network). Rerun alone: Pass |
| API-01 | AC-009 | Red first | IMP-01, IMP-02 | — | Pass (Reused) | — | — | The base's red results do not depend on later commits |
| API-02 | AC-001…AC-008 | Targeted unit, integration and architecture | IMP-03, IMP-07 | — | Pass (Reused) | — | — | Ran at `690eaaed10`; `git diff --name-only 690eaaed10 9c8d6e9062` lists only `tickets/` files |
| API-03 | REQ-008 | Whole server unit suite | IMP-04 (plus IMP-05 for tracked imports) | — | Pass (Reused) | — | — | IMP-04's one failure was tracked-imports on a file that was untracked at that moment. IMP-05 (77 passed) and API-08 clear it |
| API-04 | REQ-008 | Whole `test:integration` | IMP-06 (plus IMP-07 for the one test `690eaaed10` changed) | — | Pass (Reused) | — | — | `690eaaed10` changed only `agent-tools-mcp-routes.integration.test.ts`, which IMP-07 reran 3 times |
| API-05 | REQ-008 | Whole server E2E suite under `env -i` (TESTING.md: API/E2E's whole suite) | IMP-10 | — | Pass (Reused) | — | — | Same code commit, run as TESTING.md says (`env -i`, temp `HOME`). Its one hook timeout (`gemini-3-8-catalog-http` `afterAll` under the full run's load) was rerun alone and passed; that file is unrelated to tool lists |
| API-06 | TESTING.md "Both typechecks", web guards | Typechecks and guards | IMP-08, IMP-09 | — | Pass (Reused) | — | — | Same commit. The new test file is checked in API-08 |
| API-07 | REQ-008 | Search of the gated suites | IMP-11 | — | Pass (Reused) | — | — | The gated files it names that drive the changed paths ran below (G-01…G-06, LTU-*) |
| API-08 | TESTING.md server typecheck; architecture checks (tracked imports, node credential paths) with the new file | Server typecheck, `tests/architecture` | `env -i PATH HOME=<temp> TMPDIR pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-server-ts exec vitest run tests/architecture --no-watch` | ENV-1 | Pass | `evidence/API-08-typecheck-architecture.log` | `[typecheck] production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)`, `[typecheck] PASS`; `Tests  77 passed (77)` | The new suite adds no test-file error. The web typecheck does not compile `tests/e2e` files |
| G-01 | REQ-007; DS-006 posts nothing on a restore (native, scripted LM) | Gated built-server restarts | `env -i PATH HOME=<temp> TMPDIR USER RUN_RUNNING_RUNS_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/restart-resume/running-runs-built-server.e2e.test.ts --no-watch` | ENV-1 | Pass | `evidence/G-01.log` | `Tests  4 passed (4)` (RUN-01…RUN-04) | Restored runs, now re-resolved at tracking, still come back with no model call and nothing posted |
| G-02 | DS-006 and the declaration add no notice to the model's exact input (native, AGY) | Gated built-server restarts | `env -i PATH HOME=<temp> TMPDIR USER RUN_RESTART_REMINDER_E2E=1 ./node_modules/.bin/vitest run tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts --no-watch` (in `autobyteus-server-ts`) | ENV-1 | Pass | `evidence/G-02.log`; attempt 1: `evidence/G-02-attempt1-corepack-download.log` | `Tests  8 passed \| 4 skipped (12)` | Attempt 1 never started vitest: corepack, under the fresh temp `HOME`, tried to download pnpm and hit `ConnectTimeoutError … registry.npmjs.org`. That is environment, not product; attempt 2 called vitest directly. The 4 skipped are the live and base-build cases behind their own gates |
| G-03 | DS-006 on AGY | Gated, built server, scripted AGY | `env -i PATH HOME=<temp> TMPDIR USER RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs> ./node_modules/.bin/vitest run tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts --no-watch` | ENV-1 | Pass | `evidence/G-03.log` | `✓ RUN-X-AGY-TERM`, `✓ RUN-X-AGY-KILL`; `Tests  2 passed \| 6 skipped (8)` | Claude and Codex cases left to their own gates (CMR live covers those runtimes) |
| G-04 | Configured stdio MCP tools through the changed `replaceForRun` | Gated, in-process, scripted AGY | same env, `tests/e2e/runtime/mcp-run-session-cleanup.e2e.test.ts` | ENV-1 | Pass | `evidence/G-04.log` | `Tests  5 passed (5)` | — |
| G-05 | Changed AGY apply path (a running agent takes a tool change) | Gated, scripted AGY | same env, `tests/e2e/personal-settings/personal-tools-in-runs.e2e.test.ts` | ENV-1 | Pass | `evidence/G-05.log` | `Tests  7 passed (7)` | — |
| G-06 | Configured MCP across runtimes (AGY part) | Gated, scripted AGY | same env, `tests/e2e/runtime/mcp-runtime-tool-matrix.e2e.test.ts tests/e2e/runtime/mcp-http-auth-agent-tool-call.e2e.test.ts` | ENV-1 | Pass | `evidence/G-06.log` | `Tests  3 passed \| 11 skipped (14)` | These were known base failures in autobyteus-705 (FU-002, placed in autobyteus-707). They pass here, so no base comparison was needed |
| LTU-CODEX | BEH-004 / AC-007 on the changed Codex backend (always re-resolves; reopen at the next turn start) | Gated live, in-process Studio server, real Codex app-server | `env -i PATH HOME=<temp> TMPDIR USER CODEX_HOME=<temp, auth.json linked> AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_LIVE_TOOL_LIST_E2E=1 LIVE_TOOL_LIST_RUNTIME=codex_app_server LIVE_TOOL_LIST_MODEL=gpt-6.1-terra ./node_modules/.bin/vitest run tests/e2e/runtime/live-tool-list-updates.e2e.test.ts --no-watch` | ENV-1 | Pass | `evidence/LTU-CODEX.log`, `evidence/LTU-CODEX-evidence.json` | `✓ call alpha; add beta; call beta with the conversation kept; remove alpha; alpha is refused`; notices `Now available: list_project_tasks.`, `No longer available: list_projects.` | Commit `6d3de2c0be` (code `690eaaed10`) |
| LTU-CLAUDE | Same on Claude (applies at once) | Same, real `claude` CLI (api-key mode, throwaway `CLAUDE_CONFIG_DIR`) | Same with `CLAUDE_CONFIG_DIR=<temp> CLAUDE_AGENT_SDK_AUTH_MODE=api-key LIVE_TOOL_LIST_RUNTIME=claude_agent_sdk LIVE_TOOL_LIST_MODEL=haiku` | ENV-1 | Pass | `evidence/LTU-CLAUDE.log`, `evidence/LTU-CLAUDE-evidence.json` | same line and notices; seen record `["delegate_task", "list_project_tasks", "search_memory", "send_message_to"]` | — |
| LTU-NATIVE | Same on native (`build` + `replaceTools` on every pass, instances kept) | Same, native runtime, DeepSeek from the vault | Same with `LIVE_TOOL_LIST_RUNTIME=autobyteus LIVE_TOOL_LIST_MODEL=deepseek-v4-flash` | ENV-1 | Pass | `evidence/LTU-NATIVE.log`, `evidence/LTU-NATIVE-evidence.json` | same line and notices | — |
| CMR-BASE | Validity of the new suite (it must catch the defect) | Same suite on the base build | Same command in the base worktree | ENV-BASE | Pass (red on the base, as required) | `evidence/CMR-BASE-red-on-base.log`, `evidence/CMR-BASE-configured-mcp-agy.json` | `AssertionError: CMR-01: no tool notice for R1 while the configured tools are not settled (AC-003)` with `+ Your tools changed. No longer available: cmr_echo.`; `Tests  5 failed \| 2 skipped (7)` | The founder's defect, reproduced at the real start path: the restored run is told its configured tool is gone while the load is running |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (a restored run gets the tool after the load, without a definition change) | Yes | CMR-01 (AGY: `LIST_TOOLS` lists `cmr_echo` after the load, before any other change), CMR-01-CLAUDE, CMR-01-CODEX (real calls after the load), API-02 (per-runtime unit) | Proven | — |
| AC-002 (re-discovery gives running agents the tools) | Yes | CMR-03, API-02 | Proven | — |
| AC-003 (no "No longer available" and the seen record kept while not settled) | Yes | CMR-01, CMR-01-CLAUDE, CMR-01-CODEX, CMR-02 (window), CMR-BASE (the same case is red on the base with the founder's exact notice), API-02 | Proven | — |
| AC-004 (no notice when the tool comes back; a confirmed removal when the server failed) | Yes | CMR-01 (`r1AfterToolsNotices: []`), CMR-02 (`No longer available: cmr_echo.` after settling), API-02 | Proven | — |
| AC-005 (a run created while unsettled hears "Now available") | Yes | CMR-01 R2 (AGY, Claude, Codex: `Now available: cmr_echo.` and a working call) | Proven | — |
| AC-006 (disable and delete: lost and told) | Yes | CMR-04, API-02 | Proven | — |
| AC-007 (a pass that changes nothing changes nothing; definition changes as before) | Yes | CMR-03 (unchanged re-discovery: no notice), G-01, G-02 (restores post nothing; the model's exact input unchanged), LTU-CODEX, LTU-CLAUDE, LTU-NATIVE (definition add and remove on real runtimes), G-05, API-02 (no `tools/list_changed`, native instances kept) | Proven | — |
| AC-008 (restore does not wait for the MCP load) | Yes | CMR-01 (`loadDoneInWindow: false`: the restored run answered while the load was held), CMR-01-CLAUDE, CMR-01-CODEX, API-02 (start-path architecture test) | Proven | — |
| AC-009 (red first; required suites) | Yes | API-01, API-03, API-04, API-05, API-07, API-08 | Proven | — |
| REQ-003 / SC-05 (a definition save while not settled) | Yes | CMR-05 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 97% | All AC rows above; CMR-BASE | — | — |
| Changed-boundary execution directness | 75% | 97% | CMR-01…05 enter through the real start path, the real background task and the real GraphQL mutations of the Tools page | The Tools page buttons themselves (unchanged UI) | A browser journey, which adds nothing to the server boundary |
| Cross-boundary integration realism and mock gap | 70% | 95% | CMR-01-CLAUDE, CMR-01-CODEX, LTU-* on real runtimes; a real stdio MCP server | AGY is scripted. ACP (Grok, DeepSeek harness) is proven by scripted ACP E2E (IMP-10) and unit tests, not a live CLI | A live Grok run (same reopen mechanism as Codex) |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | Built `dist/app.js`, isolated data roots, real CLI homes, vault keys | A slow server is emulated by holding a real server's start (gate script), not a real slow network server | — |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 93% | CMR-02 (failed server), CMR-04 (disable, delete), CMR-05 (definition save while unsettled), G-01/G-02 (kill and graceful restores) | A busy run's immediate delivery (AR-001 c) only in integration (IMP-02/03); CMR restarts are graceful only (kill restores are covered by G-01/G-02 without MCP) | A busy-run case with a held tool call |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No web or shell change; the card rendering is unchanged (autobyteus-324 TLU-001) | — | — |
| Durable regression coverage quality and relevance | 80% | 93% | New gated suite, red on the base (CMR-BASE), green on the fix | It is gated (`RUN_AGY_FAILURE_E2E`), so it runs only when someone opts in, like the other scripted-runtime suites | — |

- Overall post-repository confidence: 78%
- Overall final confidence: 95%
- Calculation method: mean of the applicable categories (six; user-surface N/A): (97 + 97 + 95 + 95 + 93 + 93) / 6 = 95.0
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - RSK-001 (removals held up to the MCP timeouts; proven held, not timed);
  - FU-003 (a call during re-registration fails; out of scope);
  - live model variance on Codex code mode (see CMR-01-CODEX).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Lifecycle` (real restarts of the built server) and `Live API` (real Claude, Codex and native models)
- Confidence gap it addresses: repository tests drive the signal by hand and fake the registrar and runtimes. The defect lived in the real start order and the real background load, so only a real restart with a real MCP server proves it. The gain is +17 points overall.
- Browser validation needed: No. No renderer change; the Tools page calls the same three mutations (`autobyteus-web/graphql/mutations/mcpServerMutations.ts`) that CMR-03 and CMR-04 call.
- If `Not Required`: N/A
- If `Blocked`: N/A

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: real `seen_tool_names.json` records written by the same server before a restart (CMR-01, CMR-02), read after it
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome:
  - CMR-01, CMR-02 and CMR-05: the record unchanged while a removal is held, written once it is confirmed, shape `{version: 1, toolNames}` (LTU-* JSON);
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: None

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` | Added. Commits on `codex/tool-list-vanished-tools-741-api-e2e`: `be3af4b688` (suite), `9e4c3d09f5` (model in the evidence), `6d3de2c0be` (diagnostics and the unambiguous live prompt) | CMR-01…CMR-05, CMR-01-CLAUDE, CMR-01-CODEX, CMR-BASE | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Antigravity CLI (CMR-01…05, G-03…G-06) | Scripted AGY CLI (`agy-failure-cli.mjs`, `linked_skills`), which talks to the real Agent Tools MCP endpoint | Deterministic `LIST_TOOLS` (the run's real session tools) and `CALL_TOOL`; no provider | The model side only. Claude and Codex ran CMR-01 live |
| A slow or failing MCP server | A test-written gate script in front of the real fixture MCP server (`mcp-stdio-fixture-server.mjs`). It holds the start while a file exists, or exits 1 | Deterministic window length, no timing bound | Emulates the timing of a slow server, not its network behavior |
| Native model in G-01/G-02 | The suites' own LM Studio stand-in | As those suites are designed | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Test runtime roots under `autobyteus-server-ts/tests/.tmp/` (CMR, G-*) | Yes | Removed by each suite's `removeOwnedTestRuntime`. The one root kept for the Codex diagnosis (`configured-mcp-codex-46113-…`) was removed by its exact path | Removed |
| A temporary uncommitted edit that kept the runtime root (diagnosis only) | Yes | Restored from the saved copy before the next commit (`git diff` clean after `6d3de2c0be`) | Reverted |
| Built-server child processes | Yes | Stopped by the suites; `ps` shows none left | None left |
| Base worktree `/private/tmp/api741/base-262545` and scratch `/private/tmp/api741/` | Yes | `git worktree remove --force` and `rm -rf` by exact path after the report | See the revision record |
| Codex sessions | Yes | Written only to the throwaway `CODEX_HOME` inside the removed roots; the host `~/.codex` was not written (only `auth.json` linked) | — |
| My worktree `tool-list-vanished-tools-api-e2e` | Yes | Kept until delivery (it holds the test commits for cherry-pick) | Kept |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: N/A
- Next recipient from `get_handoff_rules`: `/software_engineering_team/code_reviewer` (proportional test-code review; Medium/High)
- Notes:
  - Commits to cherry-pick onto `codex/tool-list-vanished-tools`, in order: `be3af4b688`, `9e4c3d09f5`, `6d3de2c0be` (test), then the documents and evidence commit named in the handoff.
  - Fresh-start build: not due (no build-input path changed).
  - No follow-up added. The Codex model-refresh timeout and the corepack download under a temp `HOME` were network events on this machine, not product defects.
