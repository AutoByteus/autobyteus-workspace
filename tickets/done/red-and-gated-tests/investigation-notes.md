# Investigation Notes · autobyteus-153 · red-and-gated-tests

## Investigation Meta

- Worktree `/home/autobyteus/workspace/.codex/worktrees/red-and-gated-tests`, branch `codex/red-and-gated-tests`, created right after `git fetch origin personal` at `0b243f0d3e`; moved to `d8efb41f67` on 2026-12-23 (autobyteus-923 and 49; no file in common with this change) and built again. Finalization target: `personal` on `origin`.
- Authorities read: requirements-engineering, ticket-scope, finding-the-cause, reality-check, design-principles, DESIGN.md, TESTING.md (2026-12-22 and 2026-12-23).

## Initial Request And Clarifications

- Task **autobyteus-153**, from /project_task_manager: the follow-ups FU-003–FU-009 and FU-011–FU-013 of autobyteus-151. "Find each cause first. A stale test gets its test repaired; a real product fault is fixed here if it is small and clear, otherwise report it to me with evidence. No assertion weakened or skipped to get green; an environment limit is stated with its evidence." FU-009 first. "If FU-012 or FU-013 proves large, do not force it."
- Standing user direction: "you decide, same approach, slowly and steady".
- 2026-12-23: the Project Task Manager was told which further failures were found and taken in (E3, E4).

## Host

Linux arm64 container that is an AutoByteus image, running as root, Node 22. Every e2e run was under `env -i` with an empty HOME. The numbers are in evidence/SD-02 (base) and SD-04 (after).

## Evidence

Paths are under `autobyteus-server-ts/` unless they start elsewhere. "Reproduced" means the test failed on base, the cause was made visible, and the repair of that cause alone made it pass.

| ID | Test | Cause | How established |
| --- | --- | --- | --- |
| E1 | FU-009, `team-agent-tools-mcp-lifecycle.integration` | Since `a2dd01a419` (autobyteus-498) `AgentRun` asks its backend for the account of its process (`src/agent-execution/domain/agent-run.ts:148`). This test's stand-in backend has no such method. 46 other test files have a stand-in without it. Running all of them that are not e2e shows the message nowhere, so none reaches the call | Reproduced; 43 files run |
| E2a | `BTS-02` | A Team member's status row also says `lastTurnFailed` (autobyteus-83; `src/run-history/services/team-run-live-projection-service.ts:29`). The test compares whole rows | Reproduced |
| E2b | `C14-01` | The test carries a copy of the web's list queries. The copy asks a field that no longer exists (`closed_task_executions`), and it counts delegated runs in the lists, which carry none (autobyteus-461 SR-084) | Reproduced; the server's error names the field |
| E2c | `stored-router-launch` (2) | They expect one started `agy` process and see two. The second is `agy login --status`: the server asks which account is signed in (`src/runtime-management/agent-runtimes/strategies/antigravity-agent-runtime-strategy.ts:48`, since `7f6c9511bf`). The scripted CLI did not know the command and behaved like a run | Reproduced; the arguments of each started process were recorded |
| E2d | `NAT-1`, `NAT-2` | Every run also gets `search_memory` (autobyteus-496; `src/agent-execution/shared/runtime-agent-tool-exposure.ts:21`), and a word search finds it. The tests expect exactly one tool | Reproduced |
| E2e | `RF-01` | The test reads a 2 MiB part, about 543,000 tokens, with a scripted model of 65,536. Since autobyteus-90 a turn that cannot be made to fit ends with a clear message (`cannot_fit`, its AC-005). The test is about `read_file`, not about that | Reproduced; required and available tokens read from the server's message |
| E2f | `deepseek-harness-standalone-host` | It expects dsh to be unavailable because the standalone host has no credential proxy. Since autobyteus-779 (`deafd36340`) it has one (`src/standalone-application-host/start-standalone-application-host.ts:232`). Two module documents still say the old thing | Reproduced; code read |
| E2g | `token-meter-tps-transport` | The page connects from its own address to the server. Since autobyteus-437 a node refuses a page from an address it does not list and asks every request for a credential. The supported way is the Nuxt dev proxy (TESTING.md, "Browser probes") | Reproduced |
| E3 | `agy-native-image-multi-artifact-preview` (1), `agy-failure-transport` (14), `agy-interrupt-resend-transport` (1), `stop-nothing-to-stop` (1), `controlled-org-publication-http` (1), `lost-session-renewal` LS-02 and LS-05, `runtime-switch-members-extended` EX-04 and EX-05, `on-demand-stored-models` ODM-1 | Since `809acffadb` (autobyteus-688 C-6) what a Team's or Org's member does is only on the member's own stream. The root's stream takes the commands and shows status and usage. These tests wait for the turn on the root's stream | Reproduced |
| E4 | `collaboration-prompt-wording` CPW-R2, CPW-H1 | Since autobyteus-688 DEC-013 the shown conversation has another agent's message without its header. The agent still reads the header; its trace has it. The tests look for the header in the shown conversation | Reproduced |
| E5 | `episodic-catalog` EC-04; `computer-kept` and `computer-agent-kept` (1 each) | They make a folder read-only to make a write fail. Root writes anyway | Reproduced |
| E6 | `server-package-contents` | With a built package, `npm pack --json` prints 1,078,354 bytes. `spawnSync` stops at 1 MiB | Reproduced |
| E7 | Built servers on an image host | The node policy reads the image's marker once per process. autobyteus-151 hides it in the test process; a started server needs the same preload, and only one suite had it. 51 test files use `builtServerLaunchEnvironment`, 9 `startBuiltStudio` (which calls it) and about 70 `startBuiltTestServer` | Code read; one suite's own preload (autobyteus-151 FU-003) |
| E8 | Outside lookups of started programs | Before: Prisma's version service, once per migration run. After `CHECKPOINT_DISABLE=1`: none. The listings of GitHub remain | Measured, evidence/SD-03 |
| E9 | FU-013 | `undici`'s own `fetch`, `node:http` and `axios` pass the guard of autobyteus-151. In the whole recorded run of that Task no suite used them for an outside host | `tickets/done/e2e-test-setup-hygiene/evidence/API-02a-ways-out-no-gate.log` |
| E10 | The Antigravity gate as a whole | Every file behind `RUN_AGY_FAILURE_E2E` was run on base: 101 files, 395 passed, 10 failed, 126 skipped, 92 minutes. FU-007 and FU-008 had named only some of its failures. `remote-delegation-two-server` failed only because `test:integration:prepare` had not been run | Measured |
| E11 | `initializeLiveServerVault` | Nobody reads its result; nobody imports `LiveServerVaultTarget`; its comment describes the time before `openOwnVault` | `git grep` |
| E12 | Two copies of the local-host list | `native-runtime-live-harness.ts`, `provider-call-recorder.mjs`; both the same list as `isLoopbackHost` | Read side by side |

| E15 | `node-vocabulary-stored-names-startup` | It runs the `sqlite3` program; this container has none. About 30 other test files read a database with `node:sqlite` | Reproduced, also without the change |
| E16 | `token-meter-tps-probe`, default mode | The page has no server there, and the probe answers what the page asks. Two requests that every window makes by now have no answer: the update notifications (since autobyteus-210) and whether voice input is available. Other probes answer both | Reproduced, also without the change; the refused addresses were printed |
| E17 | `remove-built-in-project-task-manager-startup` E-002, E-004 | They make a folder read-only so that its removal fails, and the folder must stay readable. Root removes it anyway. A mount or an immutable flag would stop root, but this container has neither right (`CapEff 00000000a82425fb`: no SYS_ADMIN, no LINUX_IMMUTABLE). A file in the folder's place, as in E5, does not fit: the test goes on to use the folder. As an ordinary user (`nobody`, through `setpriv`) both pass on this computer | Reproduced, also without the change. The run as `nobody`: design-review-report.md, Suggestion 2 |
| E18 | `busy-run-stop-now` | Intermittent, 1 of 10. The fixture asks "is this process there" in the moment the server ends. A killed process stays in the process table until its new parent collects it. The list of processes taken a moment later has none of them (`markedLeft: []`) | The failed run's own record |
| E19 | `removed-remote-provider-saved-selection-graphql` | One of three server starts of one run ended early, with no message kept. autobyteus-46 recorded one such start too. A port taken between its reservation and its use would look like this, but nothing proves it | Not reproduced in 8 repeats |

E13. **No product fault was found.** Every failure came from a test that describes older behavior, from a stand-in, or from the computer. For each changed behavior the deciding ticket is named above.

E14. The trial of the whole change passes both typecheck gates at their baselines (evidence/SD-04, run 11).

## Rejected Scenarios

- requirements-doc.md, "Rejected Or Unclear Scenarios".

## Temporary Diagnostics

- A lookup recorder and a process-argument recorder were preloaded for single runs and are removed; the diff contains neither.

## Supplements

- evidence/SD-01-trial.diff: the exact change. SD-02: base results. SD-03: outside lookups. SD-04: results after.
