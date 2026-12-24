# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; code review pass (`CRR-001`)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - `G-05` added (Grok, a command that ends within 3 s): the plan had no Grok proof of `AC-005`.
  - `J-CL-01` (sending from the message box) could not be done: the app offers no way (`DEC-009`). Every later
    journey sends the user's message over the app's own WebSocket, on the Solution Designer's instruction.
  - `J-GK-C` added: a control without a message, to judge Grok's notice after `J-GK-03`.
  - `J-CX-02` was a first attempt at `AC-002` at the app's default effort; `J-CX-03` repeats it at `medium`.
  - `J-AB-04` repeats `J-AB-03` with a second model.
  - `L-02` and `L-04` are split by outcome. `L-03` is the same run as `G-01`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (after a pass; this round fails, so failure-origin review comes
  first)

## Tested Builds And Environments

`3d220edb44` holds the reviewed product code (`9d872a16cd`). No product file changed during this round; later commits
on the branch hold documents and tests only.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `3d220edb44` to `a906776645` plus this round's test files (`G-05`, `TYPECHECK`: `53ca4096da`) | macOS 25.6.0, arm64 | Node v22.23.1; server built from the worktree; Claude Code 2.1.357; Grok 2.0.25 and 1.0.116 | `env -i`, temporary HOME, scripted or local models; no account |
| ENV-2 | `3d220edb44` | same | Real CLIs signed in on this computer: Claude Code 2.1.357 (`haiku`), codex-cli 0.180.0, Grok 2.0.25 | Real HOME; live gates |
| ENV-3 | `3d220edb44` | same | Isolated desktop app built from the worktree (instance `iso-51747-2df7`): Claude `claude-sonnet-5-6`; Codex `gpt-6.1-terra`; Grok 4.7 (CLI 2.0.25); AutoByteus `gpt-5.4-mini` and `gpt-6.1-terra` | Own data and ports; provider keys for AutoByteus from the test vault's sharing node |

## Cases

Evidence paths are inside the evidence folder.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | All | Server and web typecheck | `IMP-09`, `IMP-10` | | Pass | | | No product file changed since `d6b036befd`. Also rerun over my test files: `TYPECHECK` |
| R-02 | All | Server unit and architecture | `IMP-11` | | Pass | | | Same code |
| R-03 | All | Server integration | `IMP-12`, `IMP-12b` | | Pass | | | Same code; the one first-run failure was caused by sleep and passed alone |
| R-04 | QR-002, AC-006, AC-008 | `autobyteus-ts` unit and integration | `IMP-13`, `IMP-14` | | Pass | | | One red on the base too: `FU-004`, already sent on |
| R-05 | UC-001 | Built server, conversation order | `IMP-15` | | Pass | | | Same code |
| R-06 | AC-010, AC-012 | Nine credential-free E2E files | `IMP-16` | | Pass | | | Same code |
| R-08 | AC-007, AC-009 | ACP session on real Grok | `IMP-08` | | Pass | | | Same code |
| R-07 | — | Repository guards | `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket` | ENV-1 | Pass | `R-07-guards.log` | "check:test-catalog: … OK"; "Repository artifact hygiene check passed." (rerun after my helper was committed); "no new reciprocal folder pair (exit 0)" | The one module-cycle "review" line is the one the implementation recorded |
| TYPECHECK | — | Both typechecks | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `TYPECHECK-server.log`, `TYPECHECK-web.log` | "production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)" | Web: 0 production, 85 in 35 files (baseline) |
| E-01 | AC-012, preserved behaviour | 29 ungated E2E files of the union groups | one Vitest run per file under `env -i` | ENV-1 | Pass | `E-01-ungated-e2e.log` | "===== files passed: 29, files failed: 0" | 181 tests, none skipped |
| E-02 | AC-010, AC-012, preserved behaviour | 16 scripted gated suites (Antigravity fake CLI, DeepSeek scripted and standalone, shutdown, turn failure, restart reminder, Claude restore loopback, background tasks, peer status, native tool search) | one Vitest run per file under `env -i` with its gate | ENV-1 | Pass | `E-02-scripted-suites.log` | "===== files passed: 16, files failed: 0" | 105 passed, 9 skipped (live-gated or browser parts) |
| D-01 | AC-014, REQ-010 | Runtimes documentation | read "When A Busy Agent Reads A Message" in `docs/modules/agent_execution.md` against REQ-010 | ENV-1 | Pass | `D-01-runtimes-documentation.md` | the table row per runtime and per kind of long call | |
| BAM-01 | UC-001, 004; AC-001, 004, 011; QR-001, 002 | AutoByteus: WebSocket, real server, real processes, scripted model | `env -i … RUN_NATIVE_BUSY_MESSAGE_E2E=1 vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` (the whole file, BAM-01 to 10) | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-01.json` | "✓ BAM-01 reads the message in the same turn"; `latencyMs` 3038 | |
| BAM-02 | UC-002; AC-002 | Same; sender is another agent | same run | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-02.json` | "✓ BAM-02" | |
| BAM-03 | UC-005; AC-003, **REQ-005** | Same; the model stops the command with the note's command, then runs an adjusted one; answers 1.5 s after each request; 3 rounds | same run; earlier `-t BAM-03` | ENV-1 | **Fail** | `BAM-03-excerpt.log`, `BAM-suite.log`, `BAM-03-suite-red.log`, `BAM/BAM-03-1.json` to `-3.json` | final run, rounds 1 and 2: `"endInStopResult": false, "notices": 1, "turns": 2` (expected `true, 0, 1`); round 3 passed. Earlier run: 3 of 3 failed | The stop's result lacks the stopped command's end, and a platform notice starts a second turn |
| BAM-03P | REQ-005 | `run_bash` function of the built `autobyteus-ts` | `node BAM-03-probe-stop-report.mjs <autobyteus-ts> moved\|background 60`; `node BAM-03-probe-stop-timing.mjs <autobyteus-ts> 40` | ENV-1 | Pass (measurement) | `BAM-03-probe-stop-report.mjs`, `.log`; `BAM-03-probe-stop-timing.mjs`, `.log` | `"variant":"moved","runs":60,"endMissingFromStopResult":46`; `background`: 0; `"missingWithShellPidStillExisting": 37` of 37 | Load 69 to 464; at load 12 to 15 the same probes gave 49/60 and 35/40 |
| BAM-03Q | UC-005; REQ-005 | Server; stop, answer, run nothing else; 8 rounds | temporary case (removed) | ENV-1 | **Fail** | `BAM-03-server-stop-then-answer.log`, `BAM-03-server-loop-fast-model.log` | 7 of 8 rounds: `"endInStopResult":false,"turns":2` and "[Platform notice — background tasks finished]" | With a model that answers in 1 ms the shell is often gone by the next step, so the rewritten case waits 1.5 s |
| BAM-04 | UC-006; AC-005 | As BAM-01 | same run as BAM-01 | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-04.json` | "✓ BAM-04 returns the normal result" | |
| BAM-05 | UC-007; AC-006 | As BAM-01 | same run | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-05.json` | "✓ BAM-05 does not start the step's second command" | |
| BAM-06 | UC-013; AC-008 | As BAM-01 | same run | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-06.json` | "✓ BAM-06 … two messages in one request, in order, each once" | |
| BAM-07 | UC-009; AC-010 a, b | As BAM-01, Stop over the WebSocket | same run (07a, 07b) | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-07A.json`, `-07B.json` | "✓ BAM-07a", "✓ BAM-07b" | |
| BAM-08 | UC-011; AC-013 | As BAM-01, slow non-shell tool | same run | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-08.json` | "✓ BAM-08" | |
| BAM-09 | UC-003 | As BAM-01, the platform's delegation notice | same run | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-09.json` | "✓ BAM-09 reads a platform notice during a command" | |
| BAM-10 | REQ-005 (run end) | As BAM-01, run ended after a move | same run | ENV-1 | Pass | `BAM-suite.log`, `BAM/BAM-10.json` | "✓ BAM-10 leaves no process" | |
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
| G-04 | UC-002, 012, 013; AC-008; REQ-007 | Four existing 2.x provider-turn cases | the versions runs, then temporary logging | ENV-1 | Next Round | `G-04-provider-turns-observed.log`, `G-04-handover-observed.log` | `'usage': [240]` for the joined wake turn; both follow-ups in one model request | Expectations this change made untrue; what happens is what REQ-007 asks. Waits for the `BAM-03` fix. **Release-gating:** the release smoke fails on any failed Grok-suite case |
| U-01 | UC-013; AC-008 | Built server, rewritten `LT90-E2E-002` and `004`, temporary stand-in for api.anthropic.com | `-t 'LT90-E2E-002\|LT90-E2E-004'`, `RUN_NATIVE_LONG_TURN_LIVE_E2E=1` | ENV-1 | Pass | `U-01-lt90-standin.log`, `-first-run.log`, `U-01/LT90-receipts.json` | "Tests  2 passed \| 2 skipped (4)" | Proves the assertions, not a real model. First run: 004 counted 002's notice request (test fixed). Live run: `Not Tested`, the vault's Anthropic key is over its limit until 2027-01-01 |
| L-01 | UC-002; AC-002 | Busy team member, real Claude and Codex | updated `team-busy-member-mid-turn-delivery.e2e.test.ts`, `RUN_CLAUDE_E2E=1 RUN_CODEX_E2E=1` | ENV-2 | Pass | `L-01-teammate-claude-series.log`, `L-01-teammate-codex-terra.log`, `L-01-teammate.log` | Claude "== move run 1…5" all ✓ (`answered@8256ms`), "== control run 1…5" all × with nothing moved (`answered@32903ms`); Codex `answered@5883ms turns=1`, `answered@9295ms turns=1` | The control runs show the test fails without the move. Other models: `FU-009`, `FU-010` |
| L-02 | AC-008, 009 (`AC-022` case of the Grok live suite) | Real Grok model | `grok-build-live-runtime.e2e.test.ts`, `RUN_GROK_E2E=1` | ENV-2 | Next Round | `L-live-suites.log` | "5 failed \| 1 passed \| 1 skipped" | Grok got both messages together and answered only the last, which REQ-007's joining allows. Waits with `G-04`. The other four failures are `L-02b`, `L-02c` |
| L-02b | — (Grok's own tools) | Same suite, standalone and background-command cases | same run | ENV-2 | Fail | `L-live-suites.log`, `L-02-grok-transcripts.log` | the model used `Glob` for `list_dir`; its notice says "Shell output has pattern" | Out of scope: Grok's own choice, `FU-008`. Base not run |
| L-02c | — (Team and Org live cases) | Same suite | same run | ENV-2 | Fail | `L-live-suites.log` | time-outs waiting for member frames | Out of scope: broken on the base since `809acffadb`, `FU-007` |
| L-03 | AC-007, 009, 012 | Both real Grok lines, whole file | the `G-01` runs | ENV-1 | Next Round | `G-01-grok-versions-rerun.log` | "4 failed \| 54 passed (58)" | The four failures are `G-04` |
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
| J-AB-04 | AC-003; **REQ-005** | App, AutoByteus `gpt-6.1-terra` `medium` | the same | ENV-3 | **Fail** | `J-AB/J-AB-04-input-changed-second-turn.md`, `J-AB/J-AB-04-second-turn-notice.png` | stopped and rerun correctly; then "killed by SIGTERM after 27s" opens a second turn (15:22:28.667) and the agent answers again | `BAM-03` with a real model |

## Acceptance-Criteria Proof

"The user's send" means typing into the app's message box while the agent works. The app cannot do that today
(`J-CL-01`, `DEC-009` open), so no run below proves it.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | BAM-01, BCM-01, G-01, J-CL-02, J-CX-01, J-GK-01, J-AB-01 | **Not Proven** | Proven on all four runtimes for a message that reaches the server over the app's own connection. The user's send is not possible (`DEC-009`). Codex: the command ran to its end, but its card never shows the output (`FU-011`) |
| AC-002 | Yes | BAM-02, L-01, J-CL-03, J-CX-03, J-GK-02, J-AB-02 | Proven | Codex at `low` effort once did not answer (`J-CX-02`, `FU-009`) |
| AC-003 | Yes | BCM-03, J-CL-04, J-CX-04, J-GK-03, J-AB-04 | **Not Proven** | The user's send (`DEC-009`). Over the app's connection the agent stopped the first command and ran the adjusted one on all four (AutoByteus with `gpt-6.1-terra`; `gpt-5.4-mini` did not stop it, `J-AB-03`). On AutoByteus the stop then causes a second turn: REQ-005 fails (`BAM-03`, `J-AB-04`) |
| AC-004 | Yes | BAM-01, BCM-01, G-01, J-CL-02, J-GK-01, J-AB-01 | Proven | |
| AC-005 | Yes | BAM-04, BCM-04, G-05; R-02 (`unread-message-watch.test.ts`, controlled clock, the timer all three share) | Proven | |
| AC-006 | Yes | BAM-05, BCM-02, J-CL-05 | Proven | |
| AC-007 | Yes | G-01, J-GK-04 | Proven | |
| AC-008 | Yes | BAM-06, BCM-02, G-01; R-02 (hand-over to the next turn) | Proven | The Grok live model answered only the last of two joined messages (`L-02`) |
| AC-009 | Yes | R-02 (replay of recorded frames), G-01, J-GK-05 | Proven | |
| AC-010 | Yes | BAM-07, BCM-05, G-02, J-GK-06 | Proven | |
| AC-011 | No (REQ-009 is `Should`) | J-CL-02, J-CL-04, J-GK-01, J-AB-01 | **Not Proven** | Claude: card, panel, start time, phone page. Grok: card. AutoByteus: card, panel and the recorded real start; its phone Activity page was not opened. Next round, with the AutoByteus journey rerun |
| AC-012 | Yes | G-01 (Grok 1.x real CLI), R-02 (`/compact` on Grok 2; input held while a turn runs), E-02 (Antigravity, DeepSeek), R-06 | Proven | Live Antigravity was not run |
| AC-013 | Yes | BAM-08, BCM-06, G-02 | Proven | |
| AC-014 | No | D-01 | Proven | |
| AC-015 | — | — | N/A | `Proposed`, waits for `DEC-009`; not part of the approved basis |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | AC proof above | REQ-005 fails on AutoByteus; the user's send cannot be done | The `BAM-03` fix; Ryan's answer to `DEC-009` |
| Changed-boundary execution directness | 90% | 95% | BAM, BCM, G, J | Only negligible | — |
| Cross-boundary integration realism and mock gap | 75% | 90% | J and L with real models; BCM and G with real CLIs | Few runs per real model; how a model reacts to the note varies (`J-AB-03`, `J-CX-02`) | More real-model runs |
| Environment, configuration, identity, and fixture fidelity | 85% | 90% | ENV-3 source build of the app | macOS only; not a packaged release; WSL not run | A WSL machine |
| Failure, edge-case, lifecycle, and recovery evidence | 50% | 50% | BAM-07, 10; BCM-05, 07, 08; G-02, 03P, 05 | The stop path of REQ-005 fails on AutoByteus; four Grok cases are stale (`G-04`) | The fix, then `G-04` |
| User-surface, browser, and desktop-shell confidence | 40% | 70% | J cases | No send from the message box; Codex card stays `executing`; AutoByteus phone page not opened | `DEC-009`; next round |
| Durable regression coverage quality and relevance | 90% | 90% | New AutoByteus and Claude suites, Grok cases | `G-04` rewrite pending; `LT90` not run with its live model | Next round |

- Overall post-repository confidence: 69%
- Overall final confidence: 76%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `No` (AC-001, AC-003)
- Any final applicable category below `90%`: `Yes`: requirement proof, failure and lifecycle, user surface
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the second turn after an AutoByteus agent stops a moved command; the message box
  (`DEC-009`); the four Grok cases that would fail the release smoke.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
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
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: `J-*`; no shell
  behavior changed.
- Effect on any already-running desktop application: `None`. I used my own instance only.
- Behavior not directly proven and its confidence consequence: the user's send; AutoByteus on the phone page.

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
- Commits: `8b759795cb`, `53ca4096da`. Paths under `autobyteus-server-ts/tests/`.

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

- Added or updated paths attached for proportional test-code review: `Not Applicable` this round (`Fail`)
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

## Preliminary Classification (On `Fail`)

- What each failing case's test really held, delayed or scripted:
  - `BAM-03`: the model is scripted (run the command; stop it with the note's command; run the adjusted one; answer)
    and replies 1.5 s after each request, as a real model takes seconds. Nothing in the product is held or mocked.
  - `J-AB-04`: nothing. Real model, real processes; the user's message over the app's own connection.
- Classification: **`Local Fix`**, owner `implementation_engineer`.
- Failure: on AutoByteus, when the agent stops a moved command with the note's `kill -- -<pid>`, the stop call's
  result usually lacks the command's end (`backgroundTasksEnded`). A platform notice "background tasks finished …
  killed by SIGTERM" then starts a second turn after the agent has answered.
- Expected: as for any other background task (REQ-005) and as the design says for UC-005 native, the end is in the
  stop's own result: one turn, no notice. `run_in_background` tasks do this (0 of 60 missing).
- Likely cause (for the owner to confirm): `takeEndsSince` in
  `autobyteus-ts/src/tools/terminal/background-process-manager.ts` (line 176) waits only while the watched pid is
  already gone. For a moved command it watches the shell, which still exists right after the group kill, so it does
  not wait (37 of 37 misses in `BAM-03P` had the shell pid still there).
- Out of this classification: the message box (`DEC-009`, Requirement Gap, with the Solution Designer); `G-04`
  (stale test expectations, mine, next round).

## Latest Authoritative Result

- Result: **`Fail`**
- Criteria not proven (IDs, with `DEC-*`): AC-001 and AC-003 (the user's send, `DEC-009` open; AC-003's stop path also
  fails REQ-005 on AutoByteus); AC-011 (AutoByteus phone page not opened)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Local Fix`, `implementation_engineer`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (focused failure-origin review)
- Notes: WSL, Linux, Windows and live Antigravity were not run by anyone. Next round: recheck `BAM-03` and `J-AB-04`
  first, then rewrite `G-04`, then the AutoByteus phone page; if `DEC-009` is approved, the message-box part.
