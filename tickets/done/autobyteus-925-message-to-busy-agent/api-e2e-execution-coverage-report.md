# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-006`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 6; source review round 10 passes (`CRR-012`) on `IR-009` and `IR-010` (`REQ-012`, `AC-017`,
  SR-015, SR-016), after the base merge `IR-008`. It asks for `AC-017` in the app with a real account, a run on the
  merged tree, and the unsteady first case of my `agy-stop-waiting-messages` suite (`IMP-69`, `FU-021`)
- Prior round reviewed: 5 (`API-REV-005`, `Pass`; its test-code review passed, `CRR-010`)
- Base merged since the prior round: `Yes`: `569d39421b` merges `origin/personal` `5e77d09f71` (378 commits)
- Deviations from the investigation's plan, and why:
  - Round 6: the group pick was not independent (the handoff was read first). The app build was started while the plan
    was written. `G6-FAILED` was added during the run; its row and reality check were written before it ran.
  - Round 6: two first attempts of `J6-GK-PRICE` did not count, on mistakes of my driver, and are kept as
    `R6/J6-GK-PRICE-try1.md` and `-try2.md`: the first pasted one 440,000 character document, which Grok put aside (the
    model got 36,000 tokens), and clicked the wrong control for the Token tab; the second read the first attempt's Grok
    session. No product change between the attempts. `L6-TPS` ran on its third start, after two setup errors of mine
    (an output folder made beforehand; no browser path).
  - Round 6: `L6-CL` ran three of the five planned Claude suites; the other two are `L6-CL-TEAMBG` and
    `L6-CL-LIFECYCLE`, `Not Tested`.
  - Round 5: two first attempts did not count, on mistakes of my driver, and are kept in
    `evidence/api-e2e/R5/superseded/`: `J5-NOTICE-TOOLS` (my wait for "continue" was shorter than the job the agent
    took up again) and `J3-STOPQ-AGY` (it counted the programs the two notice runs still had open; 14 of its 17 checks
    passed, the other 3 read those programs). No product change between the attempts.
  - Round 4: added during the run: `L4-RECOVERY-M` (the live suite as committed could not read a member's turns);
    `J4-SETTINGS` split into `-MEMBER` and `-TEAM` (the panel stops one member or the Team) and `J4-STOPMEMBER` added as
    its control; `L5-SIGNOUT`, which ran before its row was written; `R4-NEIGHBOURS` and `R4-TYPECHECK` were listed
    after they ran. The first `J4-SETTINGS` run did not complete on two mistakes of my driver, and the first
    `L5-SIGNOUT` run was not faithful and passed on a vacuous assertion; neither is counted
    (`R4/superseded/`, the end of `R4/R4-L5-SIGNOUT.log`). `J4-TEAM-STOPQ`'s after-reload check was tightened from "at
    most once" to "exactly once" after its run; the recorded rows show once.
  - Round 3: `J3-STOPQ`, `SDD-20` and `J3-STOPQ-NODE` were added during the run: the first run of `SDD-18` lost both
    queued messages on Stop. `J3-STOPQ-NODE` ran before its row was written.
  - Round 3: the group pick was not independent (the handoff's Test Impact Plan was opened first). The progress rows of
    the journeys were written after the runs, from the case records.
  - Round 3, order of steps inside a journey: on Claude and Grok the "Enter on an empty box does nothing" step ran after
    both sends, on Codex before message 1; Codex got the picture first and was asked for the last line afterwards,
    because it does not wake when a command ends.
  - Round 3: first attempts that failed on a mistake of my own script are kept in `evidence/api-e2e/R3/superseded/`
    (what each got wrong is in `API-REV-003`); none was a product failure.
  - Round 2: `BAM-03P` (round 1's two race probes) rerun, added during the round; `TYPECHECK` ran over the two changed
    test files only, because the machine's load was 30.
  - Round 1: `G-05` added; `J-CL-01` could not be done then; `J-GK-C` added; `J-CX-03` repeats `J-CX-02` at `medium`;
    `J-AB-04` repeats `J-AB-03` with a second model; `L-02`, `L-04` split by outcome; `L-03` is the run of `G-01`.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/evidence/api-e2e/`
  (round 2 files start with `R2-`, round 3 files are in `R3/`, round 4 in `R4/`, round 5 in `R5/`, round 6 in `R6/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`; requested with this result (one test file changed in round 6)

## Tested Builds And Environments

Round 1 tested product code `9d872a16cd` (commit `3d220edb44`). `IR-003` changed two native files (last product commit
`c59a10fcf9`); round 2 tested `a95655a730` and `5ae44b9ac7`, which differ in documents only. No product file changed
during either round. Round 3 tested `d1b4e0f508` (last product commit `e9437ab056`, `autobyteus-web` only; no `src`
file of `autobyteus-server-ts` or `autobyteus-ts` changed since `c59a10fcf9`, so their runtime results stand).
Round 4 tested `59bd4576c7` and `d58becc94b` (last product commit `3c7e207605`: three Antigravity backend files and two
server docs; the two commits differ in ticket documents only). Round 5 tested `e6a4fb3c0e` (last product commit
`c03c382bc2`; the commits after it are ticket documents). No base merge between rounds 3 and 5. Round 6 tested
`8b03949c9d` (last product commit `7039a7c840`), which contains base `5e77d09f71`.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `3d220edb44` to `a906776645` plus this round's test files (`G-05`, `TYPECHECK`: `53ca4096da`) | macOS 25.6.0, arm64 | Node v22.23.1; server built from the worktree; Claude Code 2.1.357; Grok 2.0.25 and 1.0.116 | `env -i`, temporary HOME, scripted or local models; no account |
| ENV-2 | `3d220edb44` | same | Real CLIs signed in on this computer: Claude Code 2.1.357 (`haiku`), codex-cli 0.180.0, Grok 2.0.25 | Real HOME; live gates |
| ENV-3 | `3d220edb44` | same | Isolated desktop app built from the worktree (instance `iso-51747-2df7`): Claude `claude-sonnet-5-6`; Codex `gpt-6.1-terra`; Grok 4.7 (CLI 2.0.25); AutoByteus `gpt-5.4-mini` and `gpt-6.1-terra` | Own data and ports; provider keys for AutoByteus from the test vault's sharing node |
| ENV-4 | `a95655a730`, `5ae44b9ac7` plus round 2's two test files | same | Server built from the worktree (`R2-BUILD.log`); Grok 2.0.25 and 1.0.116 | `env -i`, temporary HOME, scripted or local models; `R2-L-02` real HOME |
| ENV-5 | `a95655a730` build | same | Isolated desktop app built from the worktree (instance `iso-57670-62f4`): AutoByteus `gpt-6.1-terra` `medium`; headless Chrome 390x844 through Phone Access | Own data and ports; provider key from the test vault's sharing node |
| ENV-6 | `d1b4e0f508` | same | Isolated desktop app built from the worktree (instance `iso-49185-ae6f`): Claude Code 2.1.357 `sonnet`; codex-cli 0.180.0 `gpt-6.1-terra` `medium`; Grok 2.0.25 `grok-4.7`; AutoByteus `gpt-6.1-terra` `medium`; Antigravity CLI 1.6.4 `gemini-4-carbon-high`; phone size: headless Chrome 390x844 with touch through Phone Access | Own data and ports; provider keys from the test vault's sharing node; input typed and clicked through the window |
| ENV-7 | `d1b4e0f508` | same | A second isolated app from the same build (instance `iso-54823-953d`): Antigravity; DeepSeek Harness `deepseek-v4-flash` | Same |
| ENV-8 | `d1b4e0f508` and base `3060fe3960` | same | Server built from each checkout (the base in a temporary worktree, removed); scripted Antigravity CLI | Temporary data root and HOME; no model, no keys |
| ENV-9 | `d1b4e0f508` plus the three new probe cases | same | `send-delivery-probe.mjs`: built node, `nuxt dev`, headless Chrome, scripted Antigravity CLI | No model, no keys |
| ENV-10 | `59bd4576c7` plus this round's test files | same | In-process server, scripted Antigravity CLI; Node v22.23.1 | `env -i`, empty HOME, no account; gate `RUN_AGY_FAILURE_E2E=1` |
| ENV-11 | `d58becc94b` | same | Real `agy` 1.6.4, `gemini-4-hydrogen-medium`, in-process server | Real HOME; live gates |
| ENV-12 | `d58becc94b` | same | Isolated desktop app built from the worktree (instance `iso-62460-d22e`): real `agy` 1.6.4, `gemini-4-carbon-high` (the saved settings switch to `gemini-4-hydrogen-low`) | Own data and ports; typed and clicked through the window |
| ENV-13 | `d58becc94b` | same | In-process server, real `agy` 1.6.4, `gemini-4-hydrogen-medium` | While signed out the CLI gets an empty HOME with only its conversation's files |
| ENV-14 | `e6a4fb3c0e` plus this round's test files | same | In-process server, scripted Antigravity CLI; Node v22.23.1. Control: the backend file of `01f3dca144` put back for one run | `env -i`, empty HOME; gate `RUN_AGY_FAILURE_E2E=1` |
| ENV-15 | same | same | `send-delivery-probe.mjs`: server built from the worktree, `nuxt dev`, headless Chrome, scripted Antigravity CLI | No model, no keys |
| ENV-16 | same | same | Isolated desktop app built from the worktree (instance `iso-54723-8add`): real `agy` 1.6.4, `gemini-4-carbon-high` (the saved settings switch to `gemini-4-hydrogen-low`) | Own data and ports; typed and clicked through the window; skill and agent definitions changed over the app's own API |
| ENV-17 | same | same | In-process server, real `agy` 1.6.4, `gemini-4-hydrogen-medium` | Real HOME; live gates. While signed out the CLI gets an empty HOME with only its conversation's files |
| ENV-18 | same | same | In-process server and built processes, scripted model | Gate `RUN_NATIVE_BUSY_MESSAGE_E2E=1`; no account |
| ENV-19 | `8b03949c9d` plus this round's test file | macOS 25.6.0, arm64 | In-process server, scripted Antigravity CLI; Node v22.23.1; load average about 25 | `env -i`, empty HOME; gate `RUN_AGY_FAILURE_E2E=1` |
| ENV-20 | `8b03949c9d` | same | Isolated desktop app built from the worktree (instance `iso-58318-8ef8`): Grok 2.0.25 `grok-4.7`; Claude Code 2.1.357 `sonnet` (`claude-sonnet-5-6`) | Own data and ports; the signed-in CLIs; typed and clicked through the window |
| ENV-21 | same | same | In-process server and real signed-in CLIs: Claude Code 2.1.357, codex-cli 0.180.0 `gpt-6.1-terra`, Grok 2.0.25 | Real HOME; each suite's live gate |
| ENV-22 | same | same | Server built from the worktree; AutoByteus with a scripted model (`L6-BAM`); `L6-LT90` with a temporary stand-in for api.anthropic.com | `env -i`; `L6-LT90` asks the test vault's sharing node, which I started |
| ENV-23 | same | same | `send-delivery-probe.mjs` and `token-meter-tps-transport`: built node, `nuxt dev`, installed Chrome, scripted Antigravity CLI | No model, no keys |
| ENV-24 | same | same | In-process server, real Grok 2.0.25 installed in a temporary HOME, scripted local model | `env -i`; no account |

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
| J-CL-01 | UC-001; AC-001 (the user's send) | App, Claude: type while the command runs and press Enter | Chat view | ENV-3 | Not Tested | `J-CL/J-CL-composer-while-running.md`, `J-CL/J-CL-composer-running-only-stop.png`, `J-CL/J-CL-composer-enter-stopped-run.png` | only a Stop button while Running; Enter stopped the run and the command, the text stayed in the box | Round 1: no way to send from the box (`DEC-009`). Done in round 3 by `J3-CL-A` |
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
| R3-R-01 to 04 | All | Implementer's web suite, typechecks and probes (`IMP-28` to `IMP-35`); all round 1 and 2 runtime results | Reused | ENV-9 and earlier | Pass | `implementation-handoff.md` | | Web checks ran at `86e523ce7b`, documents only since. One known red in the web suite, `FU-015` |
| J3-CL-A | UC-016, UC-001; AC-001, 004, 015; REQ-011 | App, Claude, message box | `probes/api-box-journeys.mjs a claude`: 150 s command; Enter, then picture and button; empty box | ENV-6 | **Pass** | `R3/R3-J3-CL-A.md`, `-1-` to `-4-*.png` | 18 of 18; answer 5.2 s after Enter, same turn, command running; `JOB FINISHED 150` | |
| J3-CX-A | same | App, Codex, message box | `... a codex` | ENV-6 | **Pass** | `R3/R3-J3-CX-A.md`, `.png` | 19 of 19; answers 2.0 s and 3.2 s after the sends; full output asked afterwards | |
| J3-GK-A | same | App, Grok 2, message box | `... a grok` | ENV-6 | **Pass** | `R3/R3-J3-GK-A.md`, `.png` | 18 of 18; command moved 3.1 s after Enter; answer 16.6 s after Enter | Grok made its own tool calls before it answered |
| J3-AB-A | same | App, AutoByteus, message box | `... a autobyteus` | ENV-6 | **Pass** | `R3/R3-J3-AB-A.md`, `.png` | 19 of 19; answer 7.4 s after Enter | |
| J3-CL-B, -CX-B, -GK-B, -AB-B | UC-005, UC-016; AC-003, 015 | App, four runtimes, message box | `... b <runtime>`: 300 s command; "count to 5" with Enter | ENV-6 | **Pass** | `R3/R3-J3-{CL,CX,GK,AB}-B.md`, `-end.png` | each 7 of 7; first command's processes gone 4.5, 2.6, 9.7, 5.7 s after Enter; `JOB FINISHED 5`; no Stop, one turn | Grok's first run: 15.0 s (superseded for a counting mistake of mine) |
| J3-CL-C, -CX-C, -GK-C, -AB-C | UC-016; AC-015; REQ-011, 008 | App, four runtimes | `... c <runtime>`: draft, delete, empty Enter, Stop, type and Enter during "Stopping…" | ENV-6 | **Pass** | `R3/R3-J3-{CL,CX,GK,AB}-C.md`, `-stopped.png` | Claude, Grok, AutoByteus 6 of 6, Codex 5 of 5; one Stop; no send during "Stopping…", text stays | On Codex the command goes on after Stop (`FU-016`) |
| J3-TEAM | UC-016; AC-015 | App, AutoByteus Team member | `... team`: Enter, then button, 1 s apart; Stop | ENV-6 | **Pass** | `R3/R3-J3-TEAM.md`, `.png` | 13 of 13; both answered in the running turn | |
| J3-ORG | UC-016; AC-015 | App, AutoByteus Org member | `... org` | ENV-6 | **Pass** | `R3/R3-J3-ORG.md`, `.png` | 13 of 13 | |
| J3-PHONE | UC-016; AC-015; REQ-011 | Phone-size page, AutoByteus | `... phone` | ENV-6 | **Pass** | `R3/R3-J3-PHONE.md`, `.png` | 9 of 9; taps and Enter | Browser at phone size, not a device |
| J3-LOSS | UC-016; AC-015 boundary | Same page, link to the node cut | `... phone` | ENV-6 | **Pass** | `R3/R3-J3-LOSS.md`, `R3-J3-LOSS-1-not-delivered.png`, `-2-*.png` | 12 of 12; "Your message was not sent: not connected to the node…", text back, Send, command running; sent again after reconnect | |
| J3-REFUSE | UC-016; AC-015 boundary | App, AutoByteus: nine mentions, the node's limit is eight | `... refuse` | ENV-6 | **Pass** | `R3/R3-J3-REFUSE.md`, `R3-J3-REFUSE-1-refused.png`, `-2-*.png` | 10 of 10; `COLLABORATOR_MENTION_INVALID`, message and errors shown, agent Running, command running, next message answered | Two error rows, one above and one below the message (known) |
| J3-MENTION | UC-016; REQ-011 | App, AutoByteus: one mention to a working run | `... mention` | ENV-6 | **Pass** | `R3/R3-J3-MENTION.md`, `-sent.png` | 4 of 4; accepted, answered in the running turn | |
| J3-UC010 | UC-010, UC-016; AC-012 | App, real Antigravity | `... queued` | ENV-6 | **Pass** | `R3/R3-J3-UC010.md`, `.png` | 6 of 6; "Queued", delivered after the turn | |
| J3-STOPQ-DS | UC-009, 010, 016; REQ-010, 008 | App, DeepSeek Harness: queued message, then Stop | `... stopq deepseek` | ENV-7 | **Pass** | `R3/R3-J3-STOPQ-DS.md`, `.png`, `R3-J3-STOPQ-stored.log` | 5 of 5; the message runs as the next turn | |
| J3-STOPQ-AGY | UC-009, 010, 016; **AC-016**, **REQ-010**, REQ-008 | App, real Antigravity, standalone: two messages waiting, Stop; then Stop with nothing waiting | `API_ROUND=R5 node probes/api-stop-journeys.mjs stopq` | ENV-16 | **Pass** | `R5/R5-J3-STOPQ-AGY.md`, `-1-two-waiting.png`, `-2-both-answered.png`, `-3-idle-after-stop.png`, `-4-next-and-recall.png` | 17 of 17; 42 then 99, each once, stored after a reload; new program on the same conversation; after the idle Stop: Idle, no program; the code recalled; never two programs | Second attempt; see Deviations |
| J3-STOPQ-NODE | UC-009, 010; AC-016; REQ-010 | Built node, scripted Antigravity CLI | `node probes/api-stop-queued-node.mjs <repo dir>` (`IMP-37`) | ENV-8 | **Pass** | `../IMP-37-stop-queued-after.log` | "RESULT waiting message kept" | Reused: the implementer ran my probe on `3c7e207605`. Round 3: `Fail`; before the fix `IMP-36` |
| SDD-18 | UC-016; AC-015, REQ-011 (standalone agent) | Built node, scripted Antigravity CLI, desktop renderer | `test:e2e:send-delivery --cases SDD-18,SDD-19,SDD-20` | ENV-15 | **Pass** | `R5/R5-SDD.log` | two sends, 0 Stops, each message shown once, both accepted; empty box: Enter sends nothing | |
| SDD-19 | UC-016; AC-015 (Team member) | Same | same run | ENV-15 | **Pass** | `R5/R5-SDD.log` | two sends, 0 Stops, each shown once | |
| SDD-20 | UC-009, 010, 016; **AC-016**, **REQ-010**, REQ-008 | Built node, scripted Antigravity CLI, desktop renderer: two messages waiting, then Stop | same run | ENV-15 | **Pass** | `R5/R5-SDD.log`, `R5/R5-SDD-20-after-stop.png` | each message shown once, not "Queued", answered once, user 1, reply 1, user 2, reply 2; Idle; no notice, no `ERROR` frame | Rewritten (`TR-002`): the outcome `DEC-013` approved is the only one it accepts |
| SDD-20-CTL | - | The same case with its Stop left out | temporary edit, then restored | ENV-15 | **Pass** (the case fails there) | `R5/R5-SDD-CTL.log` | "Fail: each waiting message is shown once, waits no more and is answered once"; both rows still "Queued" | The old assertions accepted that |
| SDD-01 to 17 | autobyteus-540 and 541 send delivery | The cases that were in the probe before I added to it | the whole probe | ENV-9 | **Pass** | `R3/R3-send-delivery-all.log` | 17 of 17; with `SDD-18` and `19`, 19 `Pass` and only `SDD-20` `Fail` | |
| R3-GUARD | - | Repository guards | `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket`; `scripts/check_secrets.sh origin/personal..HEAD` | ENV-9 | Pass | `R3/R3-GUARD.log` | "OK", "Licensing is consistent.", "check passed", "no new reciprocal folder pair" | |
| R4-R-01 | UC-009, 010; AC-016; REQ-010 | Built node, desktop renderer, phone page | `IMP-37`, `IMP-42` (`SDD-20`, stop-generation, `MSP-80` to `88`) | ENV-8, ENV-9 | Pass | `../IMP-37-stop-queued-after.log`, `../IMP-42-browser-probes.log` | "waiting message kept"; 20 of 20, 9 of 9, 9 of 9 | Reused: product code unchanged since `3c7e207605` |
| R4-R-02 | All | Server unit, integration, typecheck, scripted-AGY and caller E2E | `IMP-38`, `39`, `41`, `43`, `45`, `46`, `47` | - | Pass | `../IMP-38-unit-and-mutations.log`, `../IMP-39-server-unit.log`, `../IMP-41-e2e-scripted-agy.log`, `../IMP-45-integration-and-definitions-e2e.log` | see `implementation-handoff.md` | Reused |
| R4-R-03 | AC-001 to AC-015 | Claude, Codex, Grok, AutoByteus, DeepSeek; the message box | Rounds 1 to 3 | ENV-1 to 9 | Pass | the rows above | | Reused: no product file of theirs changed |
| E4-STOP-A | UC-009, 010; AC-016; REQ-008, 010 | Real server and WebSocket, scripted AGY; standalone | `env -i … RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-failure-cli.mjs vitest run tests/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` (four cases) | ENV-14 | **Pass** | `R5/R5-E4-STOP.log` | "Tests  4 passed (4)" | Round 4: on the pre-fix sources "4 failed (4)" |
| E4-STOP-T | UC-009, 010; AC-016 | Same; Team member, the user's and a teammate's message | same run | ENV-14 | **Pass** | `R5/R5-E4-STOP.log` | "✓ … keeps a Team member's waiting messages" | |
| E4-STOP-TERM | UC-009; AC-016 boundary | Same; terminate right after the Stop | same run | ENV-14 | **Pass** | `R5/R5-E4-STOP.log` | "✓ … leaves no program, and starts nothing"; now also no `ERROR` frame and no `error` status | `TR-001` |
| E4-STOP-TERM-CTL | - | The same case on the backend of `01f3dca144` | `-t` that case, the backend file put back for the run, then restored | ENV-14 | **Pass** (the case fails there) | `R5/R5-E4-STOP.log` | `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION`, "Provider rejected input after publishing a canonical turn start." | The new check catches the fault of `TR-001` |
| E4-STOP-SIGNOUT | UC-009; AC-016 | Same; the scripted CLI refuses the start as signed out | same run | ENV-14 | **Pass** | `R5/R5-E4-STOP.log` | "✓ … says why when the conversation cannot be opened again" | A start that really fails still says why. On the real program: `L5-SIGNOUT` |
| R4-NEIGHBOURS | Preserved | Failure, interrupt-resend and skill-notice transports, scripted AGY | the three suites, same gate | ENV-10 | Pass | `R4/R4-REPO-CHECKS.log` | "29 passed \| 1 skipped (30)" | |
| R4-CR004 | `CR-004` | Three test texts that said a Stop takes an AGY run offline | corrected; `vitest run …/run-status-service.test.ts`; `node --check` of the probe | ENV-10 | Pass | `R4/R4-REPO-CHECKS.log` | 27 passed; syntax OK | |
| R4-TYPECHECK | - | `autobyteus-server-ts` | `pnpm typecheck` | ENV-10 | Pass | `R4/R4-REPO-CHECKS.log` | production 0 errors; test files 773 = baseline 773 | |
| L4-RECOVERY | AC-016; Antigravity recovery | Real `agy`, the gated suite as committed | `RUN_AGY_RECOVERY_E2E=1 vitest run tests/e2e/runtime/antigravity-runtime/agy-runtime-stop-recovery-live.e2e.test.ts` | ENV-11 | **Fail** (out of scope) | `R4/R4-L4-LIVE-SUITES.log`, `R4/recovery-live/`, `R4/R4-L4-team-root-frames.json` | "6 failed \| 1 passed": `expected null to be 'TURN_COMPLETED'` | The suite reads member turns from the root stream, which carries none since autobyteus-688; the base's: `FU-018` (urgent, sent) |
| L4-RECOVERY-M | AC-016; Antigravity recovery | Same, a temporary copy of the suite (deleted) | member turns read from the member's own stream (`R4/R4-L4-member-streams.diff`) | ENV-17 | **Pass** | `R5/R5-L4-LIVE-SUITES.log`, `R5/recovery-live/` | "Tests  7 passed (7)", all seven in one run | The committed suite stays red (`FU-018`) |
| L4-BG | REQ-008 (background tasks) | Real `agy`, background-task suite | `RUN_AGY_BACKGROUND_E2E=1 vitest run …/agy-background-task-live.e2e.test.ts` | ENV-17 | **Pass** | `R5/R5-L4-LIVE-SUITES.log`, `R5/background-live/` | "Tests  3 passed (3)" | The third case is a Stop during a turn with a background task |
| J4-TEAM-STOPQ | UC-009, 010, 016; AC-016 | App, real Antigravity Team member: a teammate's note and the user's message waiting, Stop | `API_ROUND=R5 node probes/api-stop-journeys.mjs team` | ENV-16 | **Pass** | `R5/R5-J4-TEAM-STOPQ.md`, `-1-two-waiting.png`, `-2-both-answered.png`, `-3-after-reload.png` | 8 of 8; the note answered, then the user's, each once, after a reload too; one program per agent | |
| J4-TERM | UC-009; AC-016 boundary | App: Terminate run 0.9 s after Stop, a message waiting | `API_ROUND=R5 node probes/api-stop-journeys.mjs term` | ENV-16 | **Pass** | `R5/R5-J4-TERM.md`, `-1-ended.png`, `-2-after-reload.png` | 10 of 10; no program left, nothing starts in 30 s, not answered, Offline; **no `ERROR` frame, no error row or card**, live and after a reload; the message stored once | The repeat the review asked for (`TR-001`). Round 4 showed an error here (`R4/R4-J4-TERM-1-ended.png`) |
| J4-QUIT | UC-009; AC-016 boundary | App quit (`SIGTERM` to its main process) 0.8 s after Stop | `API_ROUND=R5 node probes/api-stop-journeys.mjs quit` | ENV-16 | **Pass** | `R5/R5-J4-QUIT.md`, `-1-waiting.png` | 5 of 5; 18 programs of 8 conversations before; none left or started for 30 s; command stopped | |
| J4-SETTINGS-MEMBER | UC-009; AC-016 boundary | App: Stop, then at once "Stop lead" in Settings, change model, save | `API_ROUND=R5 node probes/api-stop-journeys.mjs settings-member` | ENV-16 | **Pass** | `R5/R5-J4-SETTINGS-MEMBER.md`, `-1-` to `-4-*.png` | 8 of 8; no program left, nothing starts, "Saved", next message answered by the new model, **no error shown** | The waiting message is still discarded with no notice: `FU-020` |
| J4-SETTINGS-TEAM | UC-009; AC-016 boundary | App: Stop; while the waiting message's turn works, stop the Team in "Team settings", change model, save | `... settings-team` | ENV-12 | **Pass** | `R4/R4-J4-SETTINGS-TEAM.md`, `-1-` to `-4-*.png` | no program left, command stopped, nothing starts, the message stays in history once, new model used | |
| J4-STOPMEMBER | UC-009; AC-016 boundary; REQ-010 | App: a message waits; **no chat Stop**; "Stop lead", change model, save | `... stopmember` | ENV-12 | **Pass** (checks) | `R4/R4-J4-STOPMEMBER.md`, `-1-` to `-4-*.png` | the same silent discard as `J4-SETTINGS-MEMBER`: "Queued" under an Offline member until the next send, then gone | Shows the discard comes with stopping a member: `FU-020` |
| L5-SIGNOUT | UC-009; AC-016 | Real server and real `agy`: Stop, the sign-in ends, a message; then signed in again | `probes/api-signout-probe.e2e.test.ts.txt` with `probes/api-signout-agy-wrapper.sh` (copies with this run's paths) | ENV-17 | **Pass** | `R5/R5-L5-SIGNOUT.log` | "Antigravity CLI isn't signed in on the node this agent runs on. …", `offline`, nothing stored; then the earlier code recalled | The real sign-in was not touched |
| R4-GUARD | - | Repository guards | `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket`; `git diff --check` | ENV-10 | Pass | `R4/R4-GUARD.log` | "OK", "Licensing is consistent.", "check passed", "no new reciprocal folder pair" | Module-cycles lists one `review` line from earlier rounds' files; `git diff --check` names only the blank context lines of the recorded `.diff` file. Secret scan: `R4/R4-secrets.log` |
| R5-R-01 | UC-009, 010; AC-016; notice delivery | Real server, scripted and real `agy`, unit | `IMP-48`, `49`, `53`, `55` to `61` | - | Pass | `../IMP-55-notice-own-input-real-server.log`, `../IMP-56-notice-cases-mutants.log`, `../IMP-57-typecheck-build.log`, `../IMP-58-e2e-notices-and-stop.log` | see `implementation-handoff.md` | Reused: run on the product code validated here |
| R5-R-02 | AC-001 to AC-015; AC-016 Team stop | Claude, Codex, Grok, AutoByteus, DeepSeek; the message box; `J4-SETTINGS-TEAM`, `J4-STOPMEMBER` | Rounds 1 to 4 | ENV-1 to 13 | Pass | the rows above | | Reused: nothing of theirs changed in behavior. Only Antigravity sets the new field, and in those two journeys no start was pending when the agent was ended |
| R5-BAM | UC-001 to 013 | AutoByteus, real server and processes, scripted model | `RUN_NATIVE_BUSY_MESSAGE_E2E=1 vitest run …/autobyteus-busy-agent-message.e2e.test.ts` | ENV-18 | **Pass** | `R5/R5-BAM.log` | "Tests  11 passed (11)" | Rerun after the header fix (`TR-003`); the shared input lines changed |
| J5-NOTICE | Skill update notices (a delivery that fails stays pending); AC-016 | App, real Antigravity: a command runs, the agent's skill is edited, Stop, Terminate 0.9 s later, "continue" | `API_ROUND=R5 node probes/api-stop-journeys.mjs notice` | ENV-16 | **Pass** | `R5/R5-J5-NOTICE.md`, `-1-ended.png` to `-4-after-reload.png` | 12 of 12; `agy`'s own conversation holds the notice header 0 times before "continue" (the first prompt 24 times) and 9 times after; the agent quotes it; no error | `CR-005` on the real program. The notice row shows twice, as the handoff says |
| J5-NOTICE-TOOLS | Tool list notices, same rule; AC-016 | Same, a tool added to the working agent | `API_ROUND=R5 node probes/api-stop-journeys.mjs notice-tools` | ENV-16 | **Pass** | `R5/R5-J5-NOTICE-TOOLS.md`, `-1-ended.png` to `-4-after-reload.png` | 12 of 12; header 0 times before "continue", present after; the agent quotes it; no error | Second attempt; see Deviations |
| R5-GUARD | - | Repository guards | `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket`; `git diff --check` | ENV-14 | Pass | `R5/R5-GUARD.log` | "OK", "Licensing is consistent.", "check passed", "no new reciprocal folder pair" | Secret scan: `R5/R5-secrets.log`. Module cycles lists the same `review` line from earlier rounds' files |
| E6-STOPWAIT | AC-016; `IMP-69` | Real server and WebSocket, scripted AGY | `env -i … RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-failure-cli.mjs vitest run …/agy-stop-waiting-messages.e2e.test.ts`; then `-t 'starts the waiting messages'` ten times | ENV-19 | **Pass** | `R6/E6-stopwait-file.log`, `R6/E6-stopwait-ten.log` | "Tests  4 passed (4)"; ten lines "exit 0 Tests  1 passed" | `sendWaiting` now waits for each acknowledgment before the next send |
| E6-STOPWAIT-CTL | - | Same; the first send held 200 ms before admission (temporary copy of the file) | the first case with the new helper, then with the old one | ENV-19 | **Pass** (old helper fails there, new one passes) | `R6/E6-stopwait-ctl-held.log`, `R6/E6-stopwait-ctl-old-helper.log` | new: "1 passed"; old: "expected [ 'third waits ECHO_INPUT', …(1) ] to deeply equal [ 'second waits ECHO_INPUT', …(1) ]" | The hold reproduces the reversed order of `FU-021`; the fix keeps the order under it |
| R6-R-01 | All | Typecheck, build, web specs, merge tree, server unit and integration, loopback, billing, `grok-build-real-versions`, stop and notice E2E | `IMP-62` to `67`, `71`, `75`, `78` to `81` | - | Pass | the logs those checks name in `../` | see `implementation-handoff.md` | Reused under the post-merge rerun plan (investigation, Round 6) |
| R6-R-02 | AC-001 to AC-016 on Codex, AutoByteus, Antigravity, DeepSeek; the message box | App and live `agy` journeys of rounds 1 to 5 | - | ENV-1 to 18 | Pass | the rows above | | Reused: no file of theirs changed in behavior. `claude-prompt-cache-ttl-live` was not rerun: the ticket does not touch the cache lifetime |
| J6-GK-PRICE | **AC-017**, REQ-012; UC-001 | App, real Grok account: six long messages to about 122,800 tokens a call, a story, a second message with Enter while it is written | `node probes/api-r6-journeys.mjs price` | ENV-20 | **Pass** | `R6/J6-GK-PRICE.md`, `R6/J6-GK-PRICE-token-tab.png` | 19 of 19; same turn, answer 42; Grok's own `usage.json` says 1 call with 249,525 input; the app counts 2 (124,763 a call), $0.1841 (the long-context step would be $0.3681), $2 / $0.50 / $6; the Token tab and a reload say 8 calls, $0.60 | Third attempt; see Deviations |
| J6-GK-STOP | **AC-017** (a turn with a tool call, stopped); UC-012 | Same conversation: a command, a report, a message while it is written, Stop while its answer is written | `... stop` | ENV-20 | **Pass** | `R6/J6-GK-STOP.md`, `R6/J6-GK-STOP-token-tab.png` | 9 of 9; `TURN_INTERRUPTED`; Grok counted 1 call (the tool round), input 264,648; the app counts 2 (132,324 a call), $0.1497 (long-context: $0.2994); 10 calls; no error | Grok's file also holds a zero entry for the interrupted turn |
| J6-CL | AC-001, on the hand-merged `claude-session.ts` | App, real Claude: `./job.sh 90` runs, a message with Enter | `... claude` | ENV-20 | **Pass** | `R6/J6-CL.md`, `R6/J6-CL-token-tab.png` | 5 of 5; answered 4.9 s after Enter in the running turn while the command ran; the command ended and its last line was told; 4 calls, $0.128, "subscription"; no error | |
| L6-CL | UC-001 to 004; AC-003 | Real Claude CLI and model, live suites on the merged tree | `RUN_CLAUDE_E2E=1 vitest run` `claude-self-turn-input`, `claude-agent-websocket-interrupt-resume`, `claude-agent-background-task` | ENV-21 | **Pass** | `R6/L6-CL-claude-self-turn-input.log`, `…-websocket-interrupt-resume.log`, `…-background-task.log` | "9 passed (9)", "9 passed (9)", "12 passed (12)", none skipped | |
| L6-CL-TEAMBG | Preserved | `claude-team-member-background-task.e2e.test.ts` | not run | - | Not Tested | - | - | Out of scope: broken on the base, `FU-007` (run in round 1, `L-04b`) |
| L6-CL-LIFECYCLE | Preserved | `claude-agent-streaming-session-lifecycle.e2e.test.ts` | not run | - | Not Tested | - | - | Needs the vault's Anthropic key, over its limit until 2027-01-01. Stop and a follow-up are covered by the interrupt-resume suite |
| L6-TEAM | UC-002; AC-002 | Real Claude and Codex, a teammate message to a busy member | `RUN_CLAUDE_E2E=1 RUN_CODEX_E2E=1 vitest run …/teams/team-busy-member-mid-turn-delivery.e2e.test.ts`; the Codex case twice more | ENV-21 | **Pass** (one known failure) | `R6/L6-TEAM.log`, `R6/L6-TEAM-codex-2.log`, `-3.log` | Claude passes; Codex run 1 fails "the command ran to its end" with `CODEX_SEGMENT_TURN_INACTIVE`, runs 2 and 3 pass | The failure is `FU-011`: Codex ended its turn 4.5 s after the command started; out of scope |
| L6-GK | UC-001, 012; AC-017 boundary | Real Grok 2.0.25, `grok-build-live-runtime`, whole file, then the release-turn case | `RUN_GROK_E2E=1 vitest run …/grok-build-live-runtime.e2e.test.ts`; `RUN_GROK_RELEASE_TURN=1 … -t 'turn total'` | ENV-21 | **Pass** for the ticket's cases; three known failures | `R6/L6-GK.log`, `R6/L6-GK-release-turn.log` | "3 failed \| 3 passed \| 1 skipped (7)"; the skipped one then "1 passed"; `AC-022`, the provider turn and the race claim pass | Out of scope: standalone case expects `list_dir` (line 208, `FU-008`); Team and Org wait for member frames on the root stream (`FU-007`) |
| L6-BAM | UC-001 to 013 | AutoByteus, real server and processes, scripted model | `RUN_NATIVE_BUSY_MESSAGE_E2E=1 vitest run …/autobyteus-busy-agent-message.e2e.test.ts` | ENV-22 | **Pass** | `R6/L6-BAM.log` | "Tests  11 passed (11)" | |
| L6-LT90 | UC-013; AC-008 | Built server, temporary stand-in for api.anthropic.com | `RUN_NATIVE_LONG_TURN_LIVE_E2E=1 … -t 'LT90-E2E-002\|LT90-E2E-004'` | ENV-22 | **Pass** | `R6/L6-LT90.log` | "Tests  2 passed \| 2 skipped (4)" | A live model was not possible (the key's limit) |
| L6-TPS | Preserved: the Antigravity backend's per-call TPS | Real server, browser, scripted AGY | `RUN_TOKEN_TPS_E2E=1 … vitest run …/token-meter-tps-transport.e2e.test.ts` | ENV-23 | **Pass** | `R6/L6-TPS.log` | "Tests  1 passed (1)" | |
| SDD6 | UC-016; AC-015, AC-016; autobyteus-540, 541 | Built node, desktop renderer, scripted AGY | `pnpm -C autobyteus-web test:e2e:send-delivery --output-dir <fresh>` | ENV-23 | **Pass** | `R6/SDD6.log` | 20 `Pass` lines, "result Pass" | On the merged web files |
| G6-FAILED | **AC-017** (a call that failed is not counted); UC-012 | Real server, real Grok 2.0.25, scripted model: a command, a report, a message while it is written, the model refuses the message's call | `probes/api-r6-grok-failed-call.e2e.test.ts.txt` as a test file, then removed | ENV-24 | **Pass** | `R6/G6-FAILED.log` | `TURN_FAILED`; Grok named 1, the server recorded 2 calls (the two that answered), 240,000 input, `standard_le_200k`; the run's summary `modelCallCount` 2 | |
| R6-TYPECHECK | - | My changed test file | `tsc -p` on a temporary config holding that file (removed) | - | Pass | `R6/R6-TYPECHECK.log` | "tsc exit: 0" | |
| R6-GUARD | - | Repository guards | `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket`; `git diff --cached --check` | - | Pass | `R6/R6-GUARD.log` | "OK", "Licensing is consistent.", "check passed", "no new reciprocal folder pair" | Module cycles lists the `review` line of `IMP-63`, unchanged; `git diff --cached --check` names only trailing blanks in captured output (`J6-GK-PRICE-try1.md`, `L6-BAM.log`, `L6-TPS.log`). The secret gate is `R6-SECRETS` |
| R6-SECRETS | - | Publication gate over the branch | `bash scripts/check_secrets.sh origin/personal..HEAD` (87 commits) | - | **Fail** (false positive, not from my commit) | `R6/R6-secrets.log` | "leaks found: 1": `generic-api-key`, `evidence/IMP-70-grok-model-calls.log` line 9, commit `a8fddf6ca3`; my commit alone: PASS; with the entry in the log: "no leaks found" | **Blocks a push.** The value is the tail of a record's UUID. I did not change the gate's configuration |

## Acceptance-Criteria Proof

"Box" is the app's own message box. Since round 3 the user's send is proven through it.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | J3-CL-A, J3-CX-A, J3-GK-A, J3-AB-A; BAM-01, BCM-01, G-01, J-CL-02, J-CX-01, J-GK-01, J-AB-01; merged tree: J6-CL, J6-GK-PRICE, L6-CL | Proven | On Grok the answer came 16.6 s after Enter ("about 15 s"): the command was moved after 3.1 s and the model made its own tool calls first. On Codex the card of the command stays `executing` (`FU-011`) |
| AC-002 | Yes | BAM-02, L-01, J-CL-03, J-CX-03, J-GK-02, J-AB-02; merged tree: L6-TEAM | Proven | Codex at `low` effort once did not answer (`J-CX-02`, `FU-009`) |
| AC-003 | Yes | J3-CL-B, J3-CX-B, J3-GK-B, J3-AB-B; BCM-03, BAM-03, J-CL-04, J-CX-04, J-GK-03, J-AB-04 | Proven | `gpt-5.4-mini` did not stop the old command in round 1 (`J-AB-03`) |
| AC-004 | Yes | J3-CL-A, J3-GK-A, J3-AB-A; BAM-01, BCM-01, G-01, J-CL-02, J-GK-01, J-AB-01 | Proven | |
| AC-005 | Yes | BAM-04, BCM-04, G-05; R-02 | Proven | |
| AC-006 | Yes | BAM-05, BCM-02, J-CL-05 | Proven | |
| AC-007 | Yes | G-01, J-GK-04 | Proven | |
| AC-008 | Yes | BAM-06, BCM-02, G-01; R-02 | Proven | The Grok live model answered only the last of two joined messages (`L-02`) |
| AC-009 | Yes | R-02, G-01, J-GK-05 | Proven | |
| AC-010 | Yes | BAM-07, BCM-05, G-02, J-GK-06 | Proven | |
| AC-011 | No (REQ-009 is `Should`) | J-CL-02, J-CL-04, J-GK-01, J-AB-01, J-AB-05 | Proven | |
| AC-012 | Yes | G-01, R-02, E-02, R-06, J3-UC010 (real Antigravity) | Proven | Delivery after the turn. What Stop does to a waiting message is `AC-016` |
| AC-013 | Yes | BAM-08, BCM-06, G-02 | Proven | |
| AC-014 | No | D-01 | Proven | |
| AC-015 | Yes | J3-*-A, J3-*-C, J3-TEAM, J3-ORG, J3-PHONE, J3-LOSS, J3-REFUSE; SDD-18, SDD-19 | Proven | The refusal used is the mention limit; a refusal because a Task is closing cannot be sent by hand |
| AC-016 (with REQ-008, REQ-010 "never lost" at Stop) | Yes | J3-STOPQ-AGY, J4-TEAM-STOPQ (real program, standalone and Team member, teammate); E4-STOP-A, -T, SDD-20 (with SDD-20-CTL), J3-STOPQ-NODE; boundaries: J4-TERM, J4-QUIT, J4-SETTINGS-MEMBER, -TEAM, E4-STOP-TERM (with its control); a notice cut off by ending the run: J5-NOTICE, J5-NOTICE-TOOLS; refused reopening: L5-SIGNOUT, E4-STOP-SIGNOUT; DeepSeek: J3-STOPQ-DS; merged tree: E6-STOPWAIT, SDD6 | Proven | I read "never lost, also at Stop" as the Stop button (`UC-009`). Ending the run or stopping a member abandons what waits, as before this ticket; a stopped member says nothing about it (`FU-020`) |
| AC-017 (REQ-012) | Yes | In the app on a real account: J6-GK-PRICE (standard step at 124,763 tokens a call), J6-GK-STOP (stopped turn); a turn without a message counts as before: parts 1 to 6 of J6-GK-PRICE; failed turn: G6-FAILED; messages answered together add none, during a command add none, several answers add one each: `IMP-78`, `IMP-79` (reused, R6-R-01) | Proven | The three counting rules in the last group rest on the implementer's unit cases and real-Grok cases with a scripted model: a real model's answers cannot be steered into them. The two rare one-too-high counts and the missing usage of a message that just misses the turn are accepted (`DEC-017`) |

## Validation Confidence Scorecard (Mandatory)

Round 6.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | AC proof above; J6-GK-PRICE, J6-GK-STOP, G6-FAILED | Some counting rules of `AC-017` are proven with a scripted model only | - |
| Changed-boundary execution directness | 90% | 95% | Real Grok, real app, the price and calls read from the app and set against Grok's own file | The failed turn ran on real Grok with a scripted model, not on the account | A provider error cannot be produced on the account |
| Cross-boundary integration realism and mock gap | 90% | 95% | Claude, Codex, Grok live on the merged tree; browser probes | One real run per journey; `LT90` on a stand-in | A live Anthropic key after 2027-01-01 |
| Environment, configuration, identity, and fixture fidelity | 85% | 90% | Source build of the app; signed-in CLIs; Grok 2.0.25 | macOS only: WSL, Linux and Windows were run by no one; not a packaged release; one Grok 2 version | Those systems |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | J6-GK-STOP, G6-FAILED, E6 with its control, L6-CL (crash, Stop, resume) | Rounds 1 to 5's limits stand (`FU-017`, `FU-018`) | Those Tasks |
| User-surface, browser, and desktop-shell confidence | 85% | 95% | J6 in the window with screenshots; SDD6 20 of 20; L6-TPS | The phone page was not run again (no change of the send path there) | - |
| Durable regression coverage quality and relevance | 95% | 95% | The steadied case, ten of ten, with its control; the implementer's `AC-017` cases | The live suites of `FU-007`, `FU-008`, `FU-018` stay red | Those Tasks |

- Overall post-repository confidence: 89%
- Overall final confidence: 94%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No`, by one point: the gap is the other operating systems, which this
  computer cannot run and no acceptance criterion names. Every round had the same limit.
- Confidence-limiting residual risks: WSL, Linux, Windows.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation` (isolated app), live Claude, Codex and Grok suites, the two browser
  probes, one real-Grok probe with a scripted model
- Confidence gap or residual risk it addresses, and the expected gain: nobody had run the merged tree in the app, in a
  browser or with a real model, and `AC-017` had been shown with a scripted model only.
- Browser validation needed, and why or why not: yes, two web files changed on both sides of the merge (`SDD6`,
  `L6-TPS`).
- If `Not Required`: `N/A`
- If `Blocked`: `N/A`

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: isolated instances built from the worktree, driven
  over their own CDP port with typed keys and clicks. Round 3: `iso-49185-ae6f` and `iso-54823-953d`. Round 4:
  `iso-62460-d22e`; `J4-QUIT` quits it, a shell and lifecycle check. Round 5: `iso-54723-8add`, the same. Round 6:
  `iso-58318-8ef8`, built from the merged tree.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: `J-*`, `J3-*`, `J6-*`;
  no shell behavior changed by the ticket.
- Effect on any already-running desktop application: `None`. I used my own instances only.
- Behavior not directly proven and its confidence consequence: a send from the box to a run on another node; an Org
  member's Stop in the app (the live Org Stop case ran in `L4-RECOVERY-M`).

## Persisted-Data Transition Checks

The ticket changes no stored shape. The base merge brings its own database migration; the implementer checked it
(`IMP-67`, reused), and every round 6 run started on a new data root, so I did not test the upgrade of existing data:
that migration is the base's, not this ticket's.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the Grok 1.x branch is REQ-010's
  approved behavior for a runtime that cannot, not a compatibility shim)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`
- Commits: round 1 `8b759795cb`, `53ca4096da`; round 2 `fb3e8c34fd` (paths under `autobyteus-server-ts/tests/`);
  round 3: `09214c25d9` (`autobyteus-web/tests/e2e/composer/send-delivery-probe.mjs`); round 4: `01f3dca144`; round 5:
  `2a2dad910c`; round 6: the commit that holds this report.

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/composer/send-delivery-probe.mjs` (round 3) | Added three cases: two sends to a working standalone agent and to a working Team member; Stop with two messages waiting | SDD-18, SDD-19, SDD-20 | |
| `e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` (gate `RUN_NATIVE_BUSY_MESSAGE_E2E=1`) | Added | BAM-01 to 10 | |
| `e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts` (gate `RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK=1`) | Added | BCM-01 to 08 | |
| `e2e/helpers/grok-busy-messages.ts` | Added | G-01, G-02, G-05 | |
| `e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | Updated (calls the helper) | G-01 | |
| `support/grok-local-model.ts` | Updated (parallel tool calls) | G-01 | |
| `helpers/outside-request-guard.ts` | Updated (two scripted gates) | - | |
| `e2e/runtime/teams/team-busy-member-mid-turn-delivery.e2e.test.ts` | Updated | L-01 | |
| `e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | Updated (`LT90-E2E-002`, `004`) | U-01 | |
| `e2e/helpers/grok-provider-turns.ts` | Updated: four 2.x cases expect a joined message inside the running turn | G-04 | |
| `e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | Updated: the `AC-022` case no longer requires one reply per joined message | L-02 | |
| `e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` (round 4, gate `RUN_AGY_FAILURE_E2E=1`) | Added: four cases | E4-STOP-A, -T, -TERM, -SIGNOUT | |
| `tests/fixtures/agy-failure-cli.mjs` (round 4) | Updated: a signed-out start on demand; the slow exit for any case that asks for it | E4-STOP-* | |
| `e2e/runtime/antigravity-runtime/agy-runtime-stop-recovery-live.e2e.test.ts` (round 4) | Comment only (`CR-004`) | R4-CR004 | |
| `tests/unit/agent-collaboration/execution/run-status-service.test.ts` (round 4) | Case title only (`CR-004`) | R4-CR004 | |
| `autobyteus-web/tests/e2e/collaboration/cross-scope-agent-mentions-live-probe.mjs` (round 4) | Comment only (`CR-004`) | R4-CR004 | |
| `e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` (round 5) | Updated: ending the agent right after a Stop shows no `ERROR` frame and no `error` status; header line (`TR-001`) | E4-STOP-TERM | |
| `autobyteus-web/tests/e2e/composer/send-delivery-probe.mjs` (round 5) | Updated: `SDD-20` accepts only each waiting message shown once and answered in order, Idle, no error (`TR-002`) | SDD-20 | |
| `e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` (round 5) | Header comment only: a literal `\n *` made a line break (`TR-003`) | R5-BAM | |
| `e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` (round 6) | Updated: a stream that acknowledges sends waits for each acknowledgment before the next one (`IMP-69`) | E6-STOPWAIT, E6-STOPWAIT-CTL | |

- Added or updated paths attached for proportional test-code review: `Yes`; new in round 6: the last row only
- Diff or repository evidence supplied for removed paths: `N/A`, none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Models in BAM, BCM, G | Scripted model; scripted Anthropic server; local model | Exact steps and timing; no account | A real model's choices: covered by `J-*`, `J3-*`, `L-*` |
| A slow non-shell tool | The test delays the tool's own dispatch by about 8 s (BAM-08, BCM-06, Grok MCP case) | A long call on demand | None material |
| api.anthropic.com in U-01 | Temporary stand-in | The vault's key is over its limit | `LT90` not run on a real model |
| Antigravity CLI in SDD-18 to 20 and J3-STOPQ-NODE | Scripted CLI (`HOLD_TURN`, `ECHO_INPUT`) | A turn that runs until it is stopped, without an account | The loss is also shown on the real CLI (`J3-STOPQ-AGY`) |
| The phone's network and link loss (J3-PHONE, J3-LOSS) | The browser forwards a private origin to the node; the forwarder is stopped to cut the link | No phone | Not a real device |
| Antigravity CLI in E4-STOP-* and R4-NEIGHBOURS | Scripted CLI | Held turns and a refused start on demand | The real program: J3, J4, L4, L5 |
| The end of the Antigravity sign-in (L5-SIGNOUT) | A wrapper gives `agy` an empty HOME with only its conversation's files | Signing the user out is theirs to do | The keychain and the account page were not exercised |
| api.anthropic.com in L6-LT90 | Temporary stand-in in the Team cases' server | The vault's key is over its limit until 2027-01-01 | A real model's choices in those two cases |
| Grok's model in G6-FAILED | Local scripted model that refuses the third request with HTTP 400 | A provider error at that moment cannot be asked of the account | Grok's handling of other error kinds was not run |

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
| Round 3: isolated apps `iso-49185-ae6f`, `iso-54823-953d`, their data, agents and chats | Yes | Phone devices revoked, Phone Access off, both stopped | Data roots removed. Other instances on this computer were not touched |
| Round 3: sharing node on port 29780 | Yes | Process stopped | Port free |
| Round 3: temporary base worktree `/private/tmp/api925r3/base` | Yes | `git worktree remove` | Gone |
| Round 3: `/private/tmp/api925r3` | Yes | Deleted after the last run | Gone |
| Round 3: built app in `autobyteus-web/electron-dist` and the five `dist/` folders | Yes | Left in the worktree, not committed | Removed with the worktree |
| Round 3: session logs the real CLIs wrote in their own homes | Yes | Left, as after any use; no CLI configuration edited | - |
| Round 4: isolated app `iso-62460-d22e`, its data root, agents and chats | Yes | Quit in `J4-QUIT`; `isolated-app stop` | Data root removed; ports released. Other instances on this computer were not touched |
| Round 4: temporary copy of the recovery suite; temporary sign-out test | Yes | Deleted | Not committed (the sign-out test is kept as a `.txt` record in `probes/`) |
| Round 4: pre-fix sources put back for the `E4-STOP` control | Yes | Restored after the run | No product change in the branch |
| Round 4: `/private/tmp/api925r4` (logs, workspaces, the signed-out HOME) | Yes | Deleted | Gone |
| Round 4: built app in `autobyteus-web/electron-dist` and the five `dist/` folders | Yes | Left in the worktree, not committed | Removed with the worktree |
| Round 4: conversations the real `agy` wrote in the user's home | Yes | Left, as after any use; no CLI configuration edited, sign-in unchanged | - |
| Round 5: isolated app `iso-54723-8add`, its data root, agents, skill and chats | Yes | Quit in `J4-QUIT`; `isolated-app stop` | Data root removed; ports released. Other instances on this computer were not touched |
| Round 5: temporary copy of the recovery suite, temporary sign-out test, its wrapper | Yes | Deleted | Not committed |
| Round 5: backend file of `01f3dca144` for the `E4` control; `SDD-20` without its Stop | Yes | Restored after each run | No product change in the branch |
| Round 5: `/private/tmp/api925r5` (logs, workspaces, the signed-out HOME) | Yes | Deleted | Gone |
| Round 5: built app in `autobyteus-web/electron-dist` and the five `dist/` folders | Yes | Left in the worktree, not committed | Removed with the worktree |
| Round 5: conversations the real `agy` wrote in the user's home; the driver read only the files of its own two notice conversations | Yes | Left, as after any use; no CLI configuration edited, sign-in unchanged | - |
| Round 6: isolated app `iso-58318-8ef8`, its data root, agents and chats | Yes | `isolated-app stop` | Data root removed; ports released. Other instances on this computer were not touched |
| Round 6: temporary order-probe and failed-call test files, temporary `tsconfig`, one-line edit of the long-turn test | Yes | Removed or restored | Not committed; the failed-call probe is kept as a `.txt` record in `probes/` |
| Round 6: test sharing node on port 29780 | Yes (I started it) | Killed its process | Port free |
| Round 6: `/private/tmp/api925r6` (workspaces, logs, the stand-in) | Yes | Deleted | Gone |
| Round 6: built app in `autobyteus-web/electron-dist` and the five `dist/` folders | Yes | Left in the worktree, not committed | Removed with the worktree |
| Round 6: sessions the real CLIs wrote in their own homes. I read only Grok's usage files of my own runs, after one first listing that printed turn counts of a few other sessions | Yes (mine) | Left, as after any use; no CLI configuration edited, sign-ins unchanged | - |

## Preliminary Classification (On `Fail`)

`N/A`: round 6 passes. One repository gate is not green, outside the behavior validated: `R6-SECRETS`, preliminary
`Local Fix` (an allowlist entry in `.gitleaks.toml`, proposed and tried in `R6/R6-secrets.log`); the flagged line is the
implementation engineer's evidence.

Kept as out of scope: `L6-GK`'s three cases (`FU-007`, `FU-008`), `L6-TEAM`'s first Codex run (`FU-011`),
`L4-RECOVERY` (`FU-018`), `J-CX-02` (`FU-009`). `FU-020` (stopping a member discards its waiting message and says
nothing) stays a follow-up, as the reviewer judged it. The server's admit order of two sends without an
acknowledgment between them is `FU-021`.

## Latest Authoritative Result

- Result: **`Pass`** (round 6). `AC-001` to `AC-017` are proven.
- Confidence: 94% (no category below 90%; the point below 95% is other operating systems).
- Criteria not proven (IDs, with `DEC-*`): none
- Parts only the user can check: none required.
- Evidence decisions requested: none
- Follow-ups added: none this round (`FU-011` got the round 6 sighting)
- **Open before any push:** the secret gate blocks the branch on a false positive (`R6-SECRETS`).
- Next recipient: `/code_reviewer`, for the proportional test-code review of the one changed test file.
- Notes: WSL, Linux and Windows were not run by anyone. Nothing is pushed, merged into `personal` or released;
  `DEC-015` allows a beta release after the merge, which is delivery's step. `origin/personal` has moved on to
  `8fe116875f` (42 commits after the merged `5e77d09f71`; three documents are changed on both sides); I did not validate
  those commits.
