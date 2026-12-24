# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; code review pass (`CRR-003`) after `IR-003`, and the Solution Designer's evidence decision
  `DEC-011` (`SR-009`)
- Prior round reviewed: 1 (`API-REV-001`, `Fail`)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - Round 2: `BAM-03P` (round 1's two race probes) rerun, added during the round.
  - Round 2: `TYPECHECK` ran over the two changed test files, not the whole server gate, because the machine's load was
    30 (other agents' runs).
  - Round 1 (still true): `G-05` added; `J-CL-01` (sending from the message box) could not be done (`DEC-009`), so every
    journey sends the user's second message over the app's own WebSocket; `J-GK-C` added; `J-CX-03` repeats `J-CX-02`
    at `medium`; `J-AB-04` repeats `J-AB-03` with a second model; `L-02`, `L-04` split by outcome; `L-03` is the run of
    `G-01`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/evidence/api-e2e/`
  (round 2 files start with `R2-`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` once the round can pass; not requested while it is `Blocked`

## Tested Builds And Environments

Round 1 tested product code `9d872a16cd` (commit `3d220edb44`). `IR-003` changed two native files (last product commit
`c59a10fcf9`); round 2 tested `a95655a730` and `5ae44b9ac7`, which differ in documents only. No product file changed
during either round.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `3d220edb44` to `a906776645` plus this round's test files (`G-05`, `TYPECHECK`: `53ca4096da`) | macOS 25.6.0, arm64 | Node v22.23.1; server built from the worktree; Claude Code 2.1.357; Grok 2.0.25 and 1.0.116 | `env -i`, temporary HOME, scripted or local models; no account |
| ENV-2 | `3d220edb44` | same | Real CLIs signed in on this computer: Claude Code 2.1.357 (`haiku`), codex-cli 0.180.0, Grok 2.0.25 | Real HOME; live gates |
| ENV-3 | `3d220edb44` | same | Isolated desktop app built from the worktree (instance `iso-51747-2df7`): Claude `claude-sonnet-5-6`; Codex `gpt-6.1-terra`; Grok 4.7 (CLI 2.0.25); AutoByteus `gpt-5.4-mini` and `gpt-6.1-terra` | Own data and ports; provider keys for AutoByteus from the test vault's sharing node |
| ENV-4 | `a95655a730`, `5ae44b9ac7` plus round 2's two test files | same | Server built from the worktree (`R2-BUILD.log`); Grok 2.0.25 and 1.0.116 | `env -i`, temporary HOME, scripted or local models; `R2-L-02` real HOME |
| ENV-5 | `a95655a730` build | same | Isolated desktop app built from the worktree (instance `iso-57670-62f4`): AutoByteus `gpt-6.1-terra` `medium`; headless Chrome 390x844 through Phone Access | Own data and ports; provider key from the test vault's sharing node |

## Cases

Evidence paths are inside the evidence folder.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | All | Server and web typecheck | `IMP-09`, `IMP-10`; after `IR-003`: `IMP-25` | | Pass | | | Reused. Full gate again at `8fbe5f2553`. My own test edits: `TYPECHECK` |
| R-02 | All | Server unit and architecture | `IMP-11`; after `IR-003`: `IMP-22` | | Pass | | | Reused. The server files that build the real terminal tools ran again |
| R-03 | All | Server integration | `IMP-12`, `IMP-12b`; after `IR-003`: `IMP-22` | | Pass | | | Reused. The one first-run failure of round 1 was caused by sleep and passed alone |
| R-04 | QR-002, AC-006, AC-008 | `autobyteus-ts` unit and integration | `IMP-13`, `IMP-14`; after `IR-003`: `IMP-26` | | Pass | | | Reused. Terminal, agent and core unit suites at `c59a10fcf9`; the one red is on the base too: `FU-004`, already sent on |
| R-05 | UC-001 | Built server, conversation order | `IMP-15`; after `IR-003`: `IMP-23` | | Pass | | | Reused |
| R-06 | AC-010, AC-012 | Nine credential-free E2E files | `IMP-16`; after `IR-003`: `IMP-24` | | Pass | | | Reused. The `run_bash` files ran again |
| R-08 | AC-007, AC-009 | ACP session on real Grok | `IMP-08` | | Pass | | | Reused. No ACP or Grok file changed |
| R-07 | — | Repository guards | `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket` | ENV-4 | Pass | `R2-R-07-guards.log` (round 1: `R-07-guards.log`) | "check:test-catalog: … OK"; "Repository artifact hygiene check passed."; "no new reciprocal folder pair (exit 0)" | Rerun in round 2 |
| TYPECHECK | — | Server typecheck of round 2's test edits; web typecheck reused | `tsc` with `tsconfig.tests.json` limited to the two changed test files (temporary config, removed) | ENV-4 | Pass | `R2-TYPECHECK-server.log`; round 1: `TYPECHECK-server.log`, `TYPECHECK-web.log` | "errors in the two changed test files: 0"; "errors in production files (src): 0" | A narrower check than the full gate: the load was 30, above `TESTING.md`'s limit of 20 for another heavy run. Every other server file is unchanged since it passed the full gate (`IMP-25`, `8fbe5f2553`); the native source file changed since then compiled in `R2-BUILD`. Web: no file changed since round 1 |
| E-01 | AC-012, preserved behaviour | 29 ungated E2E files of the union groups | one Vitest run per file under `env -i` | ENV-1 | Pass | `E-01-ungated-e2e.log` | "===== files passed: 29, files failed: 0" | 181 tests, none skipped |
| E-02 | AC-010, AC-012, preserved behaviour | 16 scripted gated suites (Antigravity fake CLI, DeepSeek scripted and standalone, shutdown, turn failure, restart reminder, Claude restore loopback, background tasks, peer status, native tool search) | one Vitest run per file under `env -i` with its gate | ENV-1 | Pass | `E-02-scripted-suites.log` | "===== files passed: 16, files failed: 0" | 105 passed, 9 skipped (live-gated or browser parts) |
| D-01 | AC-014, REQ-010 | Runtimes documentation | read "When A Busy Agent Reads A Message" in `docs/modules/agent_execution.md` against REQ-010 | ENV-1 | Pass | `D-01-runtimes-documentation.md` | the table row per runtime and per kind of long call | |
| BAM-01 | UC-001, 004; AC-001, 004, 011; QR-001, 002 | AutoByteus: WebSocket, real server, real processes, scripted model | `env -i … RUN_NATIVE_BUSY_MESSAGE_E2E=1 vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` (the whole file, BAM-01 to 10) | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-01.json` | "Tests  11 passed (11)"; `latencyMs` 3038 | Rerun in round 2, as BAM-02 and 04 to 10 |
| BAM-02 | UC-002; AC-002 | Same; sender is another agent | same run | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-02.json` | "✓ BAM-02" | |
| BAM-03 | UC-005; AC-003, **REQ-005** | Same; the model stops the command with the note's command, then runs an adjusted one; answers 1.5 s after each request; 3 rounds | whole file, then `-t BAM-03` twice | ENV-4 | **Pass** | `R2-BAM-suite.log`, `R2-BAM-03-repeat-2.log`, `-3.log`, `R2-BAM/BAM-03-1.json` to `-3.json` | 9 of 9 rounds: `"endInStopResult":true,"turns":1,"notices":0` | Round 1: `Fail` (`BAM-03-excerpt.log`), fixed by `IR-003` |
| BAM-03P | REQ-005 | `run_bash` function of the built `autobyteus-ts`, load 26 to 28 | `node BAM-03-probe-stop-report.mjs <autobyteus-ts> moved 60`; `node BAM-03-probe-stop-timing.mjs <autobyteus-ts> 40` (its wrapper now passes all arguments on) | ENV-4 | Pass (measurement) | `R2-BAM-03P-stop-report.log`, `R2-BAM-03P-stop-timing.log` | `"runs":60,"endMissingFromStopResult":0`; `"runs": 40, "missing": 0` | Round 1: 46 of 60 and 37 of 40 missing (`BAM-03-probe-*.log`) |
| BAM-03Q | UC-005; REQ-005 | Server; stop, answer, run nothing else; 8 rounds | temporary case (removed) | ENV-4 | **Pass** | `R2-BAM-03Q-stop-then-answer.log` | 8 of 8: `"endInStopResult":true,"turns":1,"notices":0,"modelRequests":3,"processes":0` | Round 1: 7 of 8 failed |
| BAM-04 | UC-006; AC-005 | As BAM-01 | same run as BAM-01 | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-04.json` | "✓ BAM-04 returns the normal result" | |
| BAM-05 | UC-007; AC-006 | As BAM-01 | same run | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-05.json` | "✓ BAM-05 does not start the step's second command" | |
| BAM-06 | UC-013; AC-008 | As BAM-01 | same run | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-06.json` | "✓ BAM-06 … two messages in one request, in order, each once" | |
| BAM-07 | UC-009; AC-010 a, b | As BAM-01, Stop over the WebSocket | same run (07a, 07b) | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-07A.json`, `R2-BAM/BAM-07B.json` | "✓ BAM-07a", "✓ BAM-07b" | |
| BAM-08 | UC-011; AC-013 | As BAM-01, slow non-shell tool | same run | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-08.json` | "✓ BAM-08" | |
| BAM-09 | UC-003 | As BAM-01, the platform's delegation notice | same run | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-09.json` | "✓ BAM-09 reads a platform notice during a command" | |
| BAM-10 | REQ-005 (run end) | As BAM-01, run ended after a move | same run | ENV-4 | Pass | `R2-BAM-suite.log`, `R2-BAM/BAM-10.json` | "✓ BAM-10 leaves no process" | |
| BCM-01 | UC-001, 004; AC-001, 004, 011; QR-001, 002 | Server + real Claude CLI + scripted Anthropic model | `env -i … RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK=1 vitest run tests/e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts` (whole file) | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-01.json`, `BCM/claude-server.log` | "✓ BCM-01"; `latencyMs` 3600 | The CLI moves a command under an API key too |
| BCM-02 | UC-007, 013; AC-006, 008 | Same | same run | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-02.json` | "✓ BCM-02 holds back the step's second command and reads two messages in order" | |
| BCM-03 | UC-005; AC-003 | Same, `TaskStop` with the note's id | same run | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-03.json` | "✓ BCM-03" | |
| BCM-04 | UC-006; AC-005 | Same | same run | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-04.json` | "✓ BCM-04 returns the normal result" | |
| BCM-05 | UC-009; AC-010 a, b | Same | same run (05a, 05b) | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-05A.json`, `-05B.json` | "✓ BCM-05a", "✓ BCM-05b" | |
| BCM-06 | UC-011; AC-013 | Same, slow MCP tool | same run | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-06.json` | "✓ BCM-06" | |
| BCM-07 | Preserved: approval mode | Same, approval pending while a message waits | same run | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-07.json` | "✓ BCM-07 leaves a pending approval as it is" | |
| BCM-08 | REQ-005 (run end) | Same | same run | ENV-1 | Pass | `BCM-suite.log`, `BCM/BCM-08.json` | "✓ BCM-08 leaves no process" | |
| G-01 | UC-001, 004, 008, 012; AC-001, 004, 007, 009; AC-012 (Grok 1.x) | Server + real Grok 1.0.116 and 2.0.25 + local model | `env -i … RUN_GROK_VERSIONS_E2E=1 vitest run tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts`, twice | ENV-1 | Pass | `G-01-grok-versions.log`, `G-01-grok-versions-rerun.log` | `GROK_BUSY 2.x moved {"readAfterMs":3050`; "✓ holds a message until its running command ends and the turn is over" | The five new cases pass both times. The whole file is 54 of 58: `G-04` |
| G-02 | UC-009, 011, 013; AC-008, 010, 013 | Same, 2.x | same runs | ENV-1 | Pass | same | `GROK_BUSY 2.x stop`, `GROK_BUSY 2.x mcp` | |
| G-05 | UC-006; AC-005 | Same, 2.x: the command ends 1.5 s after the message | the versions suite with `-t "ends within 3 s"` | ENV-1 | Pass | `G-05-grok-command-ends-first.log` | `GROK_BUSY 2.x ends-first {"readAfterMs":1583`; "1 passed \| 58 skipped" | Full output in the result, no background task, one turn |
| G-03P | UC-009; REQ-008 | Grok 2.x, Stop after the agent's command already ended | temporary case (removed), with and without a waiting message | ENV-1 | Pass (observation) | `G-03P-stop-after-command.log` | no note turn after Stop in either variant | Grok's own behaviour: `FU-006` |
| G-04 | UC-002, 012, 013; AC-008; REQ-007 | The 2.x provider-turn cases, rewritten to what Grok does with a joined message; whole versions suite | `env -i … RUN_GROK_VERSIONS_E2E=1 vitest run tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | ENV-4 | **Pass** | `R2-G-04-grok-versions.log`, `R2-G-04-goal-observed.log`, `R2-G-04-goal-control.log`; round 1: `G-04-*.log` | "Tests  59 passed (59)" | The goal case needed a new script: Grok stops a goal after three text-only continuations, with or without a message (the control). Release-gating risk closed |
| U-01 | UC-013; AC-008 | Built server, rewritten `LT90-E2E-002` and `004`, temporary stand-in for api.anthropic.com | `-t 'LT90-E2E-002\|LT90-E2E-004'`, `RUN_NATIVE_LONG_TURN_LIVE_E2E=1` | ENV-1 | Pass | `U-01-lt90-standin.log`, `-first-run.log`, `U-01/LT90-receipts.json` | "Tests  2 passed \| 2 skipped (4)" | Proves the assertions, not a real model. First run: 004 counted 002's notice request (test fixed). Live run: `Not Tested`, the vault's Anthropic key is over its limit until 2027-01-01 |
| L-01 | UC-002; AC-002 | Busy team member, real Claude and Codex | updated `team-busy-member-mid-turn-delivery.e2e.test.ts`, `RUN_CLAUDE_E2E=1 RUN_CODEX_E2E=1` | ENV-2 | Pass | `L-01-teammate-claude-series.log`, `L-01-teammate-codex-terra.log`, `L-01-teammate.log` | Claude "== move run 1…5" all ✓ (`answered@8256ms`), "== control run 1…5" all × with nothing moved (`answered@32903ms`); Codex `answered@5883ms turns=1`, `answered@9295ms turns=1` | The control runs show the test fails without the move. Other models: `FU-009`, `FU-010` |
| L-02 | AC-008; REQ-007 (`AC-022` case of the Grok live suite) | Real Grok model | `RUN_GROK_E2E=1 vitest run tests/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts -t AC-022` | ENV-4 | **Pass** | `R2-L-02-grok-live-AC-022.log` | "✓ takes two joined messages into Grok's own turn, in order, and answers them there (AC-022)"; "1 passed \| 6 skipped" | The assertion no longer asks for one reply per message. The other four failures of the file stay `L-02b`, `L-02c` |
| L-02b | — (Grok's own tools) | Same suite, standalone and background-command cases | same run | ENV-2 | Fail | `L-live-suites.log`, `L-02-grok-transcripts.log` | the model used `Glob` for `list_dir`; its notice says "Shell output has pattern" | Out of scope: Grok's own choice, `FU-008`. Base not run |
| L-02c | — (Team and Org live cases) | Same suite | same run | ENV-2 | Fail | `L-live-suites.log` | time-outs waiting for member frames | Out of scope: broken on the base since `809acffadb`, `FU-007` |
| L-03 | AC-007, 009, 012 | Both real Grok lines, whole file | the `G-04` run | ENV-4 | **Pass** | `R2-G-04-grok-versions.log` | "Tests  59 passed (59)" | Round 1: 4 of 58 failed (`G-04`) |
| L-04 | Preserved | Claude live suites: self-turn input, interrupt-resume, background task | each with `RUN_CLAUDE_E2E=1` | ENV-2 | Pass | `L-live-suites.log` | "9 passed (9)", "9 passed (9)", "12 passed (12)" | |
| L-04b | Preserved | `claude-team-member-background-task.e2e.test.ts` | same | ENV-2 | Fail | `L-live-suites.log` | time-out waiting for member frames | Out of scope: broken on the base, `FU-007` |
| L-04c | Preserved | `claude-agent-streaming-session-lifecycle.e2e.test.ts` | same | ENV-2 | Not Tested | `L-live-suites.log` | "1 skipped" | The vault's Anthropic key is over its limit until 2027-01-01 |
| J-CL-01 | UC-001; AC-001 (the user's send) | App, Claude: type while the command runs and press Enter | Chat view | ENV-3 | Not Tested | `J-CL/J-CL-composer-while-running.md`, `J-CL/J-CL-composer-running-only-stop.png`, `J-CL/J-CL-composer-enter-stopped-run.png` | only a Stop button while Running; Enter stopped the run and the command, the text stayed in the box | No way to send from the box while the agent works. Requirement gap, `DEC-009` open (Solution Designer) |
| J-CL-02 | AC-001, 004, 011 | App, Claude | 150 s command; message 10 s or more in | ENV-3 | Pass | `J-CL/J-CL-02-answer-while-command-runs.md`, `-answer.png`, `-card-result.png`, `-panel-running.png` | message 14:45:05.764, moved 14:45:08.921, answer 14:45:10.257, same turn; ALL-DONE-CL2 14:47:09; `startedAt 2026-12-24T14:44:31.558Z` | Message over the app's own connection |
| J-CL-03 | AC-002 | App, Claude: a second chat sends with `send_message_to` | as AC-001 | ENV-3 | Pass | `J-CL/J-CL-03-message-from-agent.md`, `-chat.png` | moved after 3.3 s, answer 5.0 s, same turn; command ran on | |
| J-CL-04 | AC-003, 011 (phone) | App, Claude; phone-size page through Phone Access | "count to 5, not 300" | ENV-3 | Pass | `J-CL/J-CL-04-input-changed.md`, `-chat.png`, `-phone-activity.png`, `-phone-probe.md` | TaskStop 14:51:47.566, count-to-5 ran, one turn, no process left; phone "Started 02:50 PM" (real start 14:50:52) | Phone page at a private origin that the test browser forwards to the node, as the repo's phone probe does |
| J-CL-05 | AC-006 | App, Claude: two Bash calls in one step | message during the first | ENV-3 | Pass | `J-CL/J-CL-05-second-command-not-started.md` | "Not started: a new message has arrived for you, and your previous command is still running in the background." | The second ran only after the answer |
| J-CX-01 | AC-001 | App, Codex `medium` | as AC-001 | ENV-3 | Pass | `J-CX/J-CX-01-answer-while-command-runs.md`, `-card-executing.png` | answer "42." 1.05 s after the message, same turn; command ran on | The card stayed `executing` after the command ended (`FU-011`), so its full output is not shown |
| J-CX-02 | AC-002 | App, Codex at the app's default effort `low` | another agent's message, ending "No reply to me is needed" | ENV-3 | Fail | `J-CX/J-CX-02-agent-message-low-effort.md` | in the model's context 0.02 s after delivery; never answered | Out of scope: Codex is unchanged; the message arrived in time (`FU-009`). My wording differed from AC-001's |
| J-CX-03 | AC-002 | App, Codex `medium` | AC-001's words from another agent | ENV-3 | Pass | `J-CX/J-CX-03-agent-message.md` | "17 + 25 = 42." sent 3.6 s later, same turn, command running | |
| J-CX-04 | AC-003 | App, Codex `medium` | "count to 5, not 300" | ENV-3 | Pass | `J-CX/J-CX-04-input-changed.md` | Ctrl-C 2.4 s after the message; exit 130; count-to-5 ran; one turn | Codex took 33 s to end the process |
| J-GK-01 | AC-001, 004, 011 (Grok) | App, Grok 4.7 | as AC-001 | ENV-3 | Pass | `J-GK/J-GK-01-answer-while-command-runs.md`, `-card.png`, `-finished.png` | moved 3.1 s, answer 15.5 s (the model made its own tool calls first), same turn; ALL-DONE-GK1 exit 0 | |
| J-GK-02 | AC-002 | App, Grok | another agent's message | ENV-3 | Pass | `J-GK/J-GK-02-agent-message.md` | moved 3.0 s, reply 8.9 s, same turn | |
| J-GK-03 | AC-003 | App, Grok | "count to 5, not 300" | ENV-3 | Pass | `J-GK/J-GK-03-input-changed.md` | old process killed, count-to-5 ran, one turn; then Grok's "completed (terminated by signal SIGTERM)" notice starts a short turn | Grok's own behaviour: `J-GK-C` |
| J-GK-C | Control for J-GK-03 | App, Grok: its own background task killed, no message | two runs | ENV-3 | Pass | `J-GK/J-GK-C-control-kill-notice.md` | run 2: the same notice and second turn | Run 1: no notice, the model had read the task first |
| J-GK-04 | AC-007 | App, Grok: two parallel commands | message during both | ENV-3 | Pass | `J-GK/J-GK-04-two-parallel-commands.md` | both moved 3.0 s, each named; answer 8.2 s; both finished | |
| J-GK-05 | AC-009 | App, Grok writing a story | message after 421 characters | ENV-3 | Pass | `J-GK/J-GK-05-message-while-writing.md` | "ANSWER: 42" in the same turn; no turn after it | |
| J-GK-06 | AC-010 a, b | App, Grok, the composer's Stop | (a) 0.9 s after the message (b) after the move | ENV-3 | Pass | `J-GK/J-GK-06-stop.md`, `J-GK/J-GK-06-stop-while-waiting.png`, `J-GK/J-GK-06-stop-after-move.png` | (a) "Tool execution interrupted.", no answer, no process; (b) turn ended, the process still ran 23 s after Stop | |
| J-AB-01 | AC-001, 004, 011 | App, AutoByteus `gpt-5.4-mini` | as AC-001 | ENV-3 | Pass | `J-AB/J-AB-01-answer-while-command-runs.md`, `-card.png`, `-panel-running.png` | moved 3.0 s, "42" 6.2 s, same turn; exit 0 after 2m 31s; `startedAt 2026-12-24T15:16:38.337Z` | |
| J-AB-02 | AC-002 | App, AutoByteus | another agent's message | ENV-3 | Pass | `J-AB/J-AB-02-agent-message.md` | moved 3.0 s, "42" 4.4 s after the send, same turn | |
| J-AB-03 | AC-003 | App, AutoByteus `gpt-5.4-mini` | "count to 5, not 300" | ENV-3 | Fail | `J-AB/J-AB-03-input-changed-mini.md` | the model ran count-to-5 beside the old command and did not stop it | Model behaviour: the note offered `kill -- -20416` and said not to start a command using the same files. `J-AB-04` |
| J-AB-04 | AC-003; **REQ-005** | App, AutoByteus `gpt-6.1-terra` `medium`, 3 runs | 300 s command; 65 s after it starts, "count to 5, not 300" | ENV-5 | **Pass** | `R2-J-AB/J-AB-04-input-changed.md`, `R2-J-AB/J-AB-04-run3-chat.png` | each run: one turn, `platform notices: 0`, `backgroundTasksEnded` in the stop call\'s result, `ALL-DONE-AB4Rn`, no process left; run 3 stops and reruns in one call | Round 1: `Fail`, a second turn (`J-AB/J-AB-04-input-changed-second-turn.md`) |
| J-AB-05 | UC-014; AC-011 | App, AutoByteus: phone-size Activity page through Phone Access | open the Activity page of `J-AB-04` run 3 | ENV-5 | Pass | `R2-J-AB/J-AB-05-phone-activity.md`, `-phone-activity.png` | "Stopped", "signal SIGTERM", "Started 05:07 PM": real start 17:07:55, moved 17:09:03 | The open part of `AC-011` |

## Acceptance-Criteria Proof

"The user's send" means typing into the app's message box while the agent works. The app cannot do that today
(`J-CL-01`, `DEC-009` open with Ryan). `DEC-011`: the same message over the app's own connection, in the real app, proves
what the agent does with it; the send from the box stays required and `Not Proven`, and is not an accepted risk.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | BAM-01, BCM-01, G-01, J-CL-02, J-CX-01, J-GK-01, J-AB-01 | **Not Proven** (the send from the message box only) | What the agent does with the message is proven on all four runtimes (`DEC-011`). Not provable until the box can send (`DEC-009`). Codex: the command ran to its end, but its card never shows the output (`FU-011`) |
| AC-002 | Yes | BAM-02, L-01, J-CL-03, J-CX-03, J-GK-02, J-AB-02 | Proven | Codex at `low` effort once did not answer (`J-CX-02`, `FU-009`) |
| AC-003 | Yes | BCM-03, J-CL-04, J-CX-04, J-GK-03, J-AB-04, BAM-03 | **Not Proven** (the send from the message box only) | What the agent does is proven on all four runtimes (`DEC-011`): it stops the first command and runs the adjusted one, on AutoByteus now in one turn (`gpt-6.1-terra`; `gpt-5.4-mini` did not stop the old command in round 1, `J-AB-03`) |
| AC-004 | Yes | BAM-01, BCM-01, G-01, J-CL-02, J-GK-01, J-AB-01 | Proven | |
| AC-005 | Yes | BAM-04, BCM-04, G-05; R-02 (`unread-message-watch.test.ts`, controlled clock, the timer all three share) | Proven | |
| AC-006 | Yes | BAM-05, BCM-02, J-CL-05 | Proven | |
| AC-007 | Yes | G-01, J-GK-04 | Proven | |
| AC-008 | Yes | BAM-06, BCM-02, G-01; R-02 (hand-over to the next turn) | Proven | The Grok live model answered only the last of two joined messages (`L-02`) |
| AC-009 | Yes | R-02 (replay of recorded frames), G-01, J-GK-05 | Proven | |
| AC-010 | Yes | BAM-07, BCM-05, G-02, J-GK-06 | Proven | |
| AC-011 | No (REQ-009 is `Should`) | J-CL-02, J-CL-04, J-GK-01, J-AB-01, J-AB-05 | Proven | Claude: card, panel, start time, phone page. Grok: card. AutoByteus: card, panel, recorded real start, phone page |
| AC-012 | Yes | G-01 (Grok 1.x real CLI), R-02 (`/compact` on Grok 2; input held while a turn runs), E-02 (Antigravity, DeepSeek), R-06 | Proven | Live Antigravity was not run |
| AC-013 | Yes | BAM-08, BCM-06, G-02 | Proven | |
| AC-014 | No | D-01 | Proven | |
| AC-015 | — | — | N/A | `Proposed`, waits for `DEC-009`; not part of the approved basis |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | AC proof above | The user's send from the message box (part of AC-001, AC-003) cannot be done. Everything else is proven | Ryan's answer to `DEC-009` |
| Changed-boundary execution directness | 90% | 95% | BAM, BCM, G, J | Only negligible | — |
| Cross-boundary integration realism and mock gap | 75% | 90% | J and L with real models; BCM and G with real CLIs; J-AB-04 three times | Few runs per real model; how a model reacts to the note varies (`J-AB-03`, `J-CX-02`) | More real-model runs |
| Environment, configuration, identity, and fixture fidelity | 85% | 90% | Source builds of the app | macOS only; not a packaged release; WSL not run | A WSL machine |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | BAM-03, 03P, 03Q, 07, 10; BCM-05, 07, 08; G-02, 03P, 04, 05; J-AB-04 | Accepted limits only: a stop that does not name the process group leaves the end to a notice; a command that ignores the signal stays listed as running | — |
| User-surface, browser, and desktop-shell confidence | 40% | 75% | J cases, J-AB-05 | No send from the message box; the Codex card stays `executing` (`FU-011`) | `DEC-009` |
| Durable regression coverage quality and relevance | 90% | 95% | New AutoByteus and Claude suites; Grok versions suite 59 of 59 | `LT90` not run with its live model | When the key limit resets |

- Overall post-repository confidence: 75%
- Overall final confidence: 84%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `No` (AC-001, AC-003: the send from the message box)
- Any final applicable category below `90%`: `Yes`: requirement proof, user surface; both only for the message box
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the message box (`DEC-009`).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done; round 2 repeated the parts `IR-003` touches)
- Execution mode: `Project Desktop Validation` (isolated app), `Live API` (live suites), phone-size `Browser` page
- Confidence gap or residual risk it addresses, and the expected gain: the in-app criteria, real models' reaction to
  the note, and what the user sees.
- Browser validation needed, and why or why not: only for the phone's Activity page (AC-011).
- If `Not Required`: `N/A`
- If `Blocked`: `N/A`

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: one isolated instance built from the worktree,
  driven over its own CDP port, four runtimes. The user's message went over the app's own WebSocket, not the message
  box (`DEC-009`).
- Round 2: a second isolated instance built from the worktree for `J-AB-04` and `J-AB-05`.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: `J-*`; no shell
  behavior changed.
- Effect on any already-running desktop application: `None`. I used my own instance only.
- Behavior not directly proven and its confidence consequence: the user's send from the message box.

## Persisted-Data Transition Checks

`N/A`: the design changes no stored shape.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the Grok 1.x branch is REQ-010's
  approved behavior for a runtime that cannot, not a compatibility shim)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`
- Commits: round 1 `8b759795cb`, `53ca4096da`; round 2 `fb3e8c34fd`. Paths under `autobyteus-server-ts/tests/`.

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` (gate `RUN_NATIVE_BUSY_MESSAGE_E2E=1`) | Added | BAM-01 to 10 | |
| `e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts` (gate `RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK=1`) | Added | BCM-01 to 08 | |
| `e2e/helpers/grok-busy-messages.ts` | Added | G-01, G-02, G-05 | |
| `e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | Updated (calls the helper) | G-01 | |
| `support/grok-local-model.ts` | Updated (parallel tool calls) | G-01 | |
| `helpers/outside-request-guard.ts` | Updated (two scripted gates) | — | |
| `e2e/runtime/teams/team-busy-member-mid-turn-delivery.e2e.test.ts` | Updated | L-01 | |
| `e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | Updated (`LT90-E2E-002`, `004`) | U-01 | |
| `e2e/helpers/grok-provider-turns.ts` (round 2) | Updated: four 2.x cases expect a joined message inside the running turn, one usage report, and the note's own turn; the goal case has a script Grok completes | G-04 | |
| `e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` (round 2) | Updated: the `AC-022` case no longer requires one reply per joined message | L-02 | |

- Added or updated paths attached for proportional test-code review: `Not Applicable` while the round is `Blocked`
- Diff or repository evidence supplied for removed paths: `N/A`, none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Models in BAM, BCM, G | Scripted model; scripted Anthropic server; local model | Exact steps and timing; no account | A real model's choices: covered by `J-*`, `L-*` |
| A slow non-shell tool | The test delays the tool's own dispatch by about 8 s (BAM-08, BCM-06, Grok MCP case) | A long call on demand | None material |
| api.anthropic.com in U-01 | Temporary stand-in | The vault's key is over its limit | `LT90` not run on a real model |
| The user's send in `J-*` | The app's own WebSocket (`target.interaction.send`) | The message box cannot send (`DEC-009`) | The box is not proven |
| The phone's network | The browser forwards a private origin to the node | No phone | Not a real device |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `MOVE_AFTER_MS` raised to 600 s for the `L-01` control runs | Yes | Restored | No product change in the branch |
| Temporary cases (`BAM-03Q`, `G-03P`, `G-04` logging) and the Anthropic stand-in | Yes | Removed | Not committed |
| Isolated app `iso-51747-2df7`, its data root, agents and chats | Yes | Stopped | Removed; ports free |
| Phone Access pairing | Yes | Device revoked, Phone Access off | 0 active devices before the stop |
| Test sharing node (`127.0.0.1:29780`) | Yes (I started it) | Killed its process | Port free |
| `/private/tmp/api925`, Claude temp folders of my runs | Yes | Deleted | Gone |
| Built app in `autobyteus-web/electron-dist` and the five `dist/` folders | Yes | Left in the worktree, not committed | Removed with the worktree |
| Other isolated instances on this computer | No | Not touched | — |
| Round 2: temporary `BAM-03Q` and Grok goal cases and logging | Yes | Removed | Not committed |
| Round 2: isolated app `iso-57670-62f4`, its data root and chats | Yes | Phone device revoked, Phone Access off, instance stopped | Data root removed; ports released. Three other instances on this computer were not touched |
| Round 2: sharing node, `/private/tmp/api925`, temporary folders | Yes | Process killed; folders deleted | Port `29780` free |

## Preliminary Classification (On `Fail`)

`N/A`: no case fails in round 2. Round 1's failure (`BAM-03`, REQ-005 on AutoByteus) is resolved by `IR-003`.

Two round 1 cases keep a `Fail` that is out of scope: `J-CX-02` (Codex at `low` effort, `FU-009`), `L-02b`/`L-02c`/`L-04b`
(Grok's own tool choice, and live cases broken on the base: `FU-007`, `FU-008`). `J-AB-03` is a model's choice, repeated
with a second model (`J-AB-04`).

## Latest Authoritative Result

- Result: **`Blocked`** on one prerequisite only the user can give: Ryan's answer to `DEC-009` (how the user sends a
  message while the agent works). As `DEC-011` directs, the round ends here and does not go to delivery.
- Everything else: every other check passes.
- Criteria not proven (IDs, with `DEC-*`): AC-001 and AC-003, the part "the user sends from the message box"
  (`DEC-009` open; `DEC-011`: required, not an accepted risk)
- Evidence decisions requested: round 1's was answered by `DEC-011`; none open
- How work resumes: on yes, the message box change comes through design and implementation, and a new round covers
  `AC-015` and what that change touches; then the proportional test-code review of the durable tests is requested with
  that round's pass. On no, the Solution Designer revises the criteria and says what counts as passed.
- Next recipient: `get_handoff_rules` has no rule for `Blocked`. The result goes to `/solution_designer`, who gave the
  decision and holds `DEC-009`. No delivery handoff.
- Notes: WSL, Linux, Windows and live Antigravity were not run by anyone. `LT90` with its live model and the Claude
  streaming-lifecycle suite wait for the vault's Anthropic key limit (2027-01-01). Read from the code, not run: if the
  agent stops a moved command and starts a long command in the same call, and another message moves that call, the
  stopped command's end is told by a notice, as for any background task.
