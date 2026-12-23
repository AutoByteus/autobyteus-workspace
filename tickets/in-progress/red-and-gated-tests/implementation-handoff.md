# Implementation Handoff · autobyteus-153 · red-and-gated-tests

In progress. The Test Impact Plan is written before the code change.

## Test Impact Plan

Written on `d0348be661`, before applying `evidence/SD-01-trial.diff` and `evidence/AR-01-probe-fix.diff`. S = `autobyteus-server-ts`.

Picked groups: every group with a changed test, and the groups the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `teams`, `computers`, `build-release`, `migrations` | Changed tests (integration case, root-only failures, package contents, stored names) | — |
| `antigravity-runtime`, `orgs`, `agent-runs`, `llm-providers`, `runtime-switch` | The member-stream suites and the other suites of the Antigravity gate | — |
| `background-tasks`, `autobyteus-runtime`, `run-history`, `deepseek-runtime`, `agent-tools`, `collaboration`, `token-usage` | Out-of-date expectations behind their gates, and the TPS probe | — |
| `memory`, `restart-resume`, `runtime-management` | EC-04, one harness caller, the suite that drops its own preload | — |
| Every group with tests built on the changed helpers: `tests/e2e/helpers/`, `test-support/live-e2e`, `test-support/test-vault`, the scripted `agy` fixture | Shared test infrastructure. It reaches far (156 files name the scripted `agy`, 84 the built-server bootstrap) | 7 |
| `others` | Every ticket; it also holds `test-support/` | — |

Unaffected areas:

- No web source, web test or contract change; one web probe changes and is picked with `token-usage`: web unit groups, stream contracts, phone, iOS, Android, desktop shell.
- No change under `src/`, `autobyteus-ts/` or a build input: `autobyteus-ts` groups.

Search, over all tracked tests, gated files included:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `builtServerLaunchEnvironment` (now also sets `NODE_OPTIONS`, `CHECKPOINT_DISABLE`) | `git grep -lE 'builtServerLaunchEnvironment\('` | 51 files |
| `startBuiltTestServer` (same) | `git grep -lE 'startBuiltTestServer\('` | 73 files |
| Suites with their own `NODE_OPTIONS`, which must be kept | `git grep -l NODE_OPTIONS` on `S/tests`, each start path read | All start through `startBuiltTestServer` or `startBuiltStudio`, which pass them on; `EngineTestNode` included |
| `AgyRuntimeErrorFixture` (`projected` removed, `agentFrames` added) | `git grep -l AgyRuntimeErrorFixture` | `agy-failure-transport`, `controlled-org-publication-http`; both in the diff |
| `projected(`, `contentDeltas`, `rowsIn` | `git grep -lE` | Users are in the diff; the migration test's `projected(` is its own function |
| `LiveServerVaultTarget`, the value of `initializeLiveServerVault` | `git grep` | No user outside the module |
| `conversationOf` (loses its `address` argument) | `git grep -lE 'conversationOf\('` | 32 files; callers that pass it are in the two diffs, and the typecheck gate shows any other |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `team-agent-tools-mcp-lifecycle.integration` | teams | Needs Update | UC-001, AC-001 | Stand-in backend lacks `processAccount` |
| `agy-failure-transport`, `agy-interrupt-resend-transport`, `agy-native-image-multi-artifact-preview` | antigravity-runtime | Needs Update | UC-002, AC-002 | A member's turn is on its own stream |
| `stop-nothing-to-stop`, `controlled-org-publication-http`, `lost-session-renewal-built-server`, `runtime-switch-members-extended`, `on-demand-stored-models-startup` | agent-runs, orgs, runtime-switch, llm-providers | Needs Update | UC-002, AC-002 | Same cause |
| `background-task-status-count`, `native-application-tool-search`, `history-list-read-timing`, `deepseek-harness-standalone-host`, `read-file-large-built-server`, `collaboration-prompt-wording`, `token-meter-tps-transport` and its probe | background-tasks, autobyteus-runtime, run-history, deepseek-runtime, agent-tools, collaboration, token-usage | Needs Update | UC-002, UC-007, AC-002, AC-003 | Out-of-date expectation or stand-in |
| `computer-kept`, `computer-agent-kept`, `episodic-catalog`, `server-package-contents`, `node-vocabulary-stored-names-startup` | computers, memory, build-release, migrations | Needs Update | UC-003, AC-004, AC-008 | Failures of this computer only |
| `runtime-account-switch-restart-built-server` | runtime-management | Needs Update | UC-004, AC-005 | The starter gives the preload now |
| `hand-started-run-refusal`, `daily-assistant-collaborator`, `delegation-runtime-choice`, `delegation-forest-restore` | agent-runs, collaboration, restart-resume | Needs Update | REQ-008 | Argument dropped from a helper (AR-001); nothing else |
| Other users of the changed helpers | as above | Still Valid | UC-006, AC-005 | They keep their code; run behind their gates where no live provider is needed |

- Selected to run: see Checks Run. The recorded runs of the designer (SD-04) are reused when the applied change is exactly the two diffs.
