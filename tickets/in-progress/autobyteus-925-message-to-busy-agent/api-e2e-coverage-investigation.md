# API/E2E Coverage Investigation

## Investigation Meta

All paths are in this folder unless stated.

- Requirements Doc: `requirements-doc.md` (`SR-011`; `SR-010` added `UC-016`, `REQ-011`, `AC-015`, approved by Ryan, `DEC-009`)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (`SR-006`)
- Supplemental Task Artifacts: `probes/`, `evidence/` (design probes and implementation checks)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (`IR-004`)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (Pass, `CRR-004`; no open finding)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A` · Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first result)
- Current API/E2E Revision ID: `API-REV-002` (round 2, `Blocked` on `DEC-009`)
- Current Investigation Round: 3 (see `Round 3` at the end; round 1's and round 2's plans still hold for the runtime part)
- Trigger: code review pass from `/code_reviewer` after `IR-004` (the message box); `task_size=Large`, `architectural_risk=High`
- Prior Investigation Reviewed: round 1 (this file)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A message that waits 3 s for an agent whose shell command is running moves the command to the background (tried again
every 1 s until read). The agent reads the message in the same turn within 6 s (`REQ-001`, `QR-001`), the command keeps
running with all its output (`REQ-003`, `QR-002`), and the command's result tells the agent what happened and how to
stop it (`REQ-004`). A command that ends within the 3 s returns its normal result (`REQ-002`). A second command of the
same step is not started while the message is unread (`REQ-006`). Stop keeps its meaning (`REQ-008`). Runtimes: Claude,
Grok 2 or later, AutoByteus (new); Codex (already). Antigravity, DeepSeek Harness, Grok 1.x: unchanged (`REQ-010`).
Design: one `UnreadMessageWatch` per runtime session; Claude by SDK hooks plus `backgroundTasks(toolUseId)` and
`command_lifecycle` frames; Grok by `_x.ai/interject`, `_x.ai/terminal/background`, `steer_settled`; AutoByteus by a new
`waiting_in_turn` admission state and a moved `run_bash` process.

## Supported Scenarios And Real Usage

- Designer use cases covered: `UC-001` to `UC-015`.
- Real-use scenarios added from the implemented behavior:
  - `X-01` (preserved, `UC-001` boundary): approval mode. The change adds hooks to every Claude session; a message
    arrives while a command waits for approval. Approval must work as before, and the approved command is then moved.
  - `X-02` (preserved, "background tasks work as today"): the user ends a run whose command was moved; the command's
    processes must not survive it.
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer, not tested: the app stops the command itself; a message releases a call that waits for
  approval (`X-01` checks only that nothing changes there).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, 002 user or agent message during a command | Changed | AC-001, 002 | Real processes per runtime; live in the app |
| UC-003 platform message during a command | Changed | requirements note under Traceability | A platform notice posted to the run (a delegation notice) is read during a foreground command like any message |
| UC-004 let the command finish | Changed | AC-004 | Agent is told and can report the last line |
| UC-005 stop and rerun | Changed | AC-003 | The stop command from the note really ends the processes |
| UC-006 command ends within 3 s | Passing through | AC-005 | Normal result, no task |
| UC-007 second command of the step | Changed | AC-006 | Its process never starts |
| UC-008 parallel commands (Grok) | Changed | AC-007 | Both moved on a real CLI |
| UC-009 Stop | Changed | AC-010 | (a) waiting, (b) after the move |
| UC-010 runtimes that cannot | Passing through | AC-012 | Existing tests; Grok 1.x real CLI |
| UC-011 other long tool call | Passing through | AC-013 | A slow non-shell tool: nothing moved, read after |
| UC-012 Grok writes text | Changed | AC-009 | Real CLI, same turn, one end |
| UC-013 several messages | Changed | AC-008 | Order, once; AutoByteus one model request |
| UC-014 user looks at the agent | Changed | AC-011 | Tool card and panel in the app |
| UC-015 `/compact` on busy Grok | Passing through | AC-012 | Existing tests |
| Runtimes documentation | Changed | AC-014 | Reading |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Input admission, `AgentRun`, watch, three runtime sessions, native turn | Unit and integration (IMP-11, 12, 14) | Mocked SDK, fake ACP, fake timers | Server E2E with real processes |
| API / transport / contract | Yes | WebSocket turn and tool events, `BACKGROUND_TASK_UPDATED`, Claude SDK and Grok ACP contracts | Replays of recorded frames; IMP-08 (Grok session, not the server) | Claude CLI and Grok CLI behind the server | Server E2E with real CLIs, scripted models |
| Frontend component / state | No | No web file changes | — | Cards and panel show new text | App journey |
| Browser integration / user journey | Yes | What the user sees while a command runs | None | All of it | App journey |
| Authentication / session / permissions | Yes | Claude `PreToolUse`/`PostToolUse` hooks on every session | Unit with fake SDK | Approval mode on the real CLI | Real CLI (`X-01`) |
| Desktop renderer / web-equivalent UI | Yes | Same as user journey | None | Same | App journey |
| Desktop shell / Electron-specific | No | — | — | — | — |
| Process / lifecycle | Yes | A command outlives its call; stop, run end, output hand-over | Native unit with real processes | CLI-owned processes; run end | Server E2E |
| Persisted-data transition | No | No stored shape | — | — | — |
| Worker / queue / distributed | Yes | Per-run message queue, several messages in one turn | Unit, integration | Real timing | Server E2E |
| External integration | Yes | Claude Code 2.1.357, Grok 2.0.25, model providers | IMP-08; design probes | Real models' reaction to the note | Live suites, app journeys |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent`
- Stack: pnpm monorepo; Node 22 server (`autobyteus-server-ts`), agent library (`autobyteus-ts`), Nuxt/Electron app
  (`autobyteus-web`).
- Testing guideline: `TESTING.md` (root) with `TEST-CATALOG.md`; `docs/isolated-app-instances.md`;
  `skills/autobyteus-isolated-app/SKILL.md`.
- Conflicting, missing, or unclear instructions: none that affects this run.
- Changed build-input paths: `None` (checked `git diff --name-only origin/personal...HEAD` against TESTING.md's
  list: no manifest, lock, tsconfig, script, contract, Prisma, Docker, SDK, workflow or Android path). No fresh-start
  build case.
- Required secrets available: `Yes` (the test vault's access key file exists; Claude, Codex and Grok CLIs are signed
  in on this computer). The Anthropic key in the test vault is over its usage limit until 2027-01-01.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project testing rules | E2E under `env -i` with a temporary HOME; live CLI suites with real HOME; real CLI agent launch before merging a change to how agents run; one heavy run at a time, `--maxWorkers=2`; never the user's app or `~/.autobyteus` |
| `TEST-CATALOG.md` | Groups and folders | E2E per runtime under `tests/e2e/runtime/<group>/`; `pnpm check:test-catalog` |
| `tests/helpers/outside-request-guard.ts` | Scripted gates | A new scripted gate is listed in `SCRIPTED_GATES` |
| `scripts/release_smoke.py` | Release smoke | A failing or skipped case in the Grok versions suite fails the smoke |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Shared packages and server build | worktree | `pnpm -C autobyteus-server-ts test:integration:prepare`, `pnpm -C autobyteus-server-ts build` | Leaves untracked `dist/`; not committed | Build exit 0 | — |
| Test sharing node | `~/.autobyteus-test` | `env -i … ~/.autobyteus-test/start-sharing-node.sh` | Loopback `:29780`, only for app journeys that need a provider key | Port listens, `pnpm test-vault status` | Kill the listener PID I started |
| Isolated desktop app | worktree | `AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780 pnpm --silent isolated-app start --build` | Own data and ports; several minutes to build | JSON `ok: true` | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Server E2E nodes | `startStudioE2eRuntimeServer`, `NativeRuntimeLiveHarness`, session-restore server | Temporary HOME and data folders | Removed by the suites |
| Claude without an account | Real CLI + scripted Anthropic SSE server on loopback, disposable `CLAUDE_CONFIG_DIR` | No key leaves the machine | Removed by the suite |
| Grok without an account | `tests/support/grok-local-model.ts` | Disposable HOME | Removed by the suite |
| App agents and team | Created in the isolated instance | Only that instance's data | Instance stop deletes its data root |

## Independent Group Pick

Written 2026-12-24 at HEAD `3d220edb44`, from `requirements-doc.md` (SR-003), `design-spec.md` (SR-006),
`TEST-CATALOG.md` and the names in `git diff --name-status origin/personal...HEAD`, before opening
`implementation-handoff.md`. (The code reviewer's message had already named three groups its CR-001 is about.)

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-runs` | Input admission gets a new state; `AgentRun` offers several messages; new `backends/shared/unread-message-watch` | #4 turn ends, Stop |
| `claude-runtime` | Hooks on every Claude session, move of running commands, new frame reading, capability check moved | #4 |
| `acp-runtime` | Join a running turn, resent message stays in the turn, Stop | #4 |
| `grok-runtime` | Interjection, background request, version check | #4 |
| `autobyteus-runtime` | `appendToActiveTurn` answers `{ settled }`; moved `run_bash`; held-back command | #4 |
| `codex-runtime` | Shares the input queue; preserved behavior (reads at once already) | #4 |
| `antigravity-runtime` | UC-010 preserved: still delivered after the turn | #4 |
| `deepseek-runtime` | UC-010 preserved: shared ACP path without the new profile hook | #4 |
| `background-tasks` | A moved command becomes a background task; notice gets `stopCommand`; panel start time | — |
| `runtime-management` | `runtime-management/claude/client` passes hooks and adds `backgroundTasks` | — |
| `agent-tools` | Its live suite proves long-command time limits, which now have an early return beside them | #3 |
| `skills` | A test file in it is changed; its live suites run `run_bash` | #3 |
| `teams`, `orgs`, `collaboration` | Member runs take messages through the same queue; the busy-teammate path is UC-002 | #4 |
| `streaming`, `conversation-view`, `run-history`, `phone`, `app-runtime` | Named for turn ends and Stop; they assert what a run streams and stores | #4 |
| `server-lifecycle` | A moved command is owned by the run and must be stopped at run end and server stop | #9 (shutdown) |
| `ts-tools`, `ts-agent` | `run_bash`, shell executor, process manager; turn, LLM phase, tool phase, runtime | #3 |
| `others` | Every ticket | — |

Not picked, one line each: `runtime-switch` (no switch path or handover changes), `compaction` (no compaction code;
the held-input rules in admission are covered in `agent-runs`), `token-usage`, `mcp-and-tool-lists` (no tool-list or
MCP change), `memory*`, `work-journal` (stored shapes unchanged: tool results are stored as returned),
`agent-definitions`, `agent-packages`, `composer`, `run-settings` (no web change), `restart-resume`, `context-files`,
`user-files`, `file-explorer`, `workspaces`, `terminal` (the user's terminal, not the agent's shell), `projects`,
`app-*`, `computers` (computer tools run elsewhere than `run_bash`), `node-access`, `remote-*`, `extensions`,
`llm-providers`, `settings`, `updates`, `migrations`, app wrappers, `web-shell`, `message-gateway`, other `ts-*`,
`stream-contracts`, `build-release`, `desktop-shell`.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `agent-runs`, `claude-runtime`, `acp-runtime`, `grok-runtime`, `autobyteus-runtime`, `background-tasks`, `ts-agent`, `ts-tools` | Both | Reuse unit and integration runs; new and live E2E cases |
| `codex-runtime`, `antigravity-runtime`, `deepseek-runtime`, `teams`, `orgs`, `collaboration`, `streaming`, `conversation-view`, `run-history`, `phone`, `app-runtime`, `others` | Both | Reuse suite runs; ungated and scripted E2E; busy-teammate live test |
| `ts-other` | Implementation only | Public exports; covered by IMP-10, 13 (typecheck and unit). No E2E |
| `runtime-management`, `agent-tools`, `skills`, `server-lifecycle` | API/E2E only (`CR-001` names `skills`, `server-lifecycle`, `runtime-management`) | Run their ungated E2E files; `server-lifecycle` also the standalone shutdown suite and `X-02`. `agent-tools` live time-limit suite not run (35-minute jobs; no time limit changed) |

The difference is a finding for the handoff's plan only: the implementation edited test files in three groups it
calls unaffected (`CR-001`). No product gap follows from it.

## Existing Durable Coverage Inventory

Paths under `autobyteus-server-ts/tests/` unless stated.

| Path / Test | Current Assertion Or Intent | Related Requirement / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Unit and integration suites of server and `autobyteus-ts`, incl. the files the implementation added or changed | Admission, watch, Claude, ACP, Grok, native behavior | All REQ | Still Valid | IMP-11, 12, 14; CRR-001 | Reuse |
| `e2e/runtime/teams/team-busy-member-mid-turn-delivery.e2e.test.ts` (live Claude, Codex) | Teammate message read in the busy member's turn; the final reply holds `WORK_DONE` and the word | REQ-001, AC-002 | **Needs Update** (done) | Two reasons. It assumed the command ends inside the turn. And it could not run at all on the base: it waited for the member's tool frames on the team stream, which since `809acffadb` (688 C-6) carries only status and usage | Read the worker's own stream (`memberStreamPath`); assert the answer arrives within 15 s while the command still runs, one turn, the command runs to its end; Codex worker on `TESTING.md`'s live model (`gpt-6.1-terra`, medium) |
| `e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts`, LT90-E2E-004 | Two messages are offered one at a time: `[[0,0],[1,0],[1,1]]` | AC-008, design UC-013 | **Needs Update** | AC-008: both in the same model request | Rewrite assertion and title |
| Same file, LT90-E2E-002 | Request sequence while a note arrives during `sleep` commands | REQ-001 | **Needs Update** | `sleep 20` and `sleep 6` are now moved; end notices can shift counts | Re-check against the new behavior |
| `e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | Real CLI contract for 1.x and 2.x | REQ-007, 010 | Still Valid; misses the new contract | No case sends a message to a busy Grok | Add `G-01` |
| `e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | Two joined messages answered in order within Grok's turn, etc. | AC-008, 009 | **Needs Update** (AC-022 case, Next Round); **Unclear/base** (four others) | Run on Grok 2.0.25 (L-02). AC-022: Grok got both messages together and answered only the last, as REQ-007's joining allows. `list_dir` and notice cases: Grok's own tool and watch choice (`FU-008`). Team and Org cases: wait for member frames on the root stream (`FU-007`) | AC-022 joins G-04; the rest are follow-ups |
| `e2e/runtime/grok-runtime/grok-build-runtime-replay`, `…compaction-replay` | Recorded Grok frames | AC-009, 012 | Still Valid | IMP-16 | Reuse |
| `e2e/runtime/background-tasks/*`, `claude-runtime/claude-monitor-tool`, `claude-agent-websocket-interrupt-resume`, `agent-run/*stop*` | Background tasks, Stop | AC-010 | Still Valid | IMP-16 | Reuse |
| `e2e/runtime/claude-runtime/claude-self-turn-input`, `claude-agent-background-task`, `claude-team-member-background-task`, `claude-agent-streaming-session-lifecycle` (live) | Messages during Claude's own turns; background tasks; session life | Preserved behavior beside the new hooks and frames | Unclear until run | Real CLI | Run |
| `e2e/runtime/agent-tools/long-command-time-limits-live` | 30-minute commands keep their limits | Preserved limits | Out Of Scope to run | No time-limit code changed; executor unit tests cover timeouts | None |
| AGY fake-CLI, DeepSeek scripted, standalone shutdown, turn-failure, restart reminder, Claude restore loopback suites | Turn ends, Stop, delivery on unchanged runtimes | AC-012 | Still Valid | Not yet run | Run |

## Planned Cases

`env -i` = the clean environment of `TESTING.md`. Each E2E file runs in its own Vitest run (`FU-005`).

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | All | No user sequence | Server and web typecheck | Reused | IMP-09, IMP-10 | Code unchanged since `d6b036befd` |
| R-02 | All | No user sequence | Server unit and architecture | Reused | IMP-11 | Same |
| R-03 | All | No user sequence | Server integration | Reused | IMP-12, IMP-12b | Same |
| R-04 | QR-002, AC-006, 008 | No user sequence | `autobyteus-ts` unit and integration | Reused | IMP-13, IMP-14 | Same; the one red is on the base (`FU-004`) |
| R-05 | UC-001 | No user sequence | Built server, conversation order | Reused | IMP-15 | Same |
| R-06 | AC-010, 012 | No user sequence | Nine credential-free E2E files | Reused | IMP-16 | Same |
| R-07 | — | No user sequence | Repository guards | Existing Test | Rerun after my test changes | My files change what they check |
| R-08 | AC-007, 009 | No user sequence | ACP session on real Grok | Reused | IMP-08 | Same |
| E-01 | AC-012, preserved | No user sequence | Ungated E2E files of the union groups not in IMP-16 | Existing Test | one Vitest run per file under `env -i` | Not yet run by anyone |
| E-02 | AC-010, 012, preserved | No user sequence | Scripted gated suites (row above) | Existing Test | one run per file with its gate | Same |
| BAM-01 | UC-001, 004 / AC-001, 004, 011, QR-001, 002 | UC-001, as written | AutoByteus: server, real processes, scripted model | Durable | new suite, gate `RUN_NATIVE_BUSY_MESSAGE_E2E` | Real boundary without credits |
| BAM-02 | UC-002 / AC-002 | UC-002, as written | Same; sender is another agent with `send_message_to` | Durable | same suite | |
| BAM-03 | UC-005 / AC-003, REQ-005 | UC-005, as written | Same; the model runs the stop command from the note, then the adjusted command after 1.5 s (a real model takes seconds); three rounds | Durable | same suite | Asserts the design's promise: the end is in the stop's own result, one turn, no notice |
| BAM-03Q | UC-005 / REQ-005 | Passed | Same; the model runs the stop command and then only answers; eight rounds | Temporary Probe | temporary case in the same suite, removed after | Shows what a user sees when the end is missed |
| BAM-03P | REQ-005 | No user sequence | `run_bash` function: how often a stop's result lacks the end, moved against `run_in_background`, and why | Temporary Probe | two Node scripts against the built `autobyteus-ts` | Measurement, to tell a ticket defect from earlier behaviour |
| BAM-04 | UC-006 / AC-005 | UC-006, as written | Same | Durable | same suite | |
| BAM-05 | UC-007 / AC-006 | UC-007, as written | Same | Durable | same suite | |
| BAM-06 | UC-013 / AC-008 | UC-013, as written | Same; both in one model request | Durable | same suite | |
| BAM-07 | UC-009 / AC-010 a, b | UC-009, as written | Same; Stop over the WebSocket | Durable | same suite | |
| BAM-08 | UC-011 / AC-013 | UC-011, as written | Same; a slow non-shell tool | Durable | same suite | |
| BAM-09 | UC-003 | UC-003, as written | Same; the platform's own delegation notice, built and posted by `DelegationNotices`, arrives during a foreground command | Durable | same suite | No app criterion covers system messages |
| BAM-10 | X-02 / REQ-005 | Passed | Same; the run is terminated after a move | Durable | same suite | |
| BCM-01 | UC-001, 004 / AC-001, 004, 011, QR-001, 002 | UC-001, as written | Server + real Claude CLI + scripted model | Durable | new suite, gate `RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK` | Real hooks, move and frames without an account. If the CLI cannot move under an API key, these cases go to the live CLI |
| BCM-02 | UC-007, 013 / AC-006, 008 | Passed | Same | Durable | same suite | |
| BCM-03 | UC-005 / AC-003 | UC-005, as written | Same; `TaskStop` with the id from the note | Durable | same suite | |
| BCM-04 | UC-006 / AC-005 | UC-006, as written | Same | Durable | same suite | |
| BCM-05 | UC-009 / AC-010 a, b | UC-009, as written | Same | Durable | same suite | |
| BCM-06 | UC-011 / AC-013 | UC-011, as written | Same; a slow MCP tool | Durable | same suite | |
| BCM-07 | X-01 | Passed | Same; approval mode | Durable | same suite | |
| BCM-08 | X-02 / REQ-005 | Passed | Same | Durable | same suite | |
| G-01 | UC-001, 004, 008, 012 / AC-001, 004, 007, 009; UC-010 / AC-012 | UC-001, as written | Server + real Grok 1.x and 2.x + local model | Durable | new case in the versions suite | A Grok update that breaks the contract fails the release smoke |
| G-02 | UC-009 / AC-010 a, b; UC-013 / AC-008; UC-011 / AC-013 | UC-009, as written | Same, 2.x | Durable | same suite | |
| G-04 | UC-002, UC-012, UC-013 / AC-008, REQ-007 | No user sequence | Four existing 2.x provider-turn cases (`tests/e2e/helpers/grok-provider-turns.ts`) that the ticket's change made untrue | Existing Test | rewrite to the behaviour observed in `G-04-*.log`, after the BAM-03 fix | Release-gating: the release smoke fails on any failed Grok-suite case |
| G-03P | UC-009 / REQ-008 | Passed | Grok 2.x: Stop after the agent's background command has already finished, with and without a message waiting | Temporary Probe | temporary case in the versions suite, removed after | The Stop variant of the hand-over case showed no completion note afterwards |
| U-01 | UC-013 / AC-008 | No user sequence | Rewritten LT90-E2E-002 and 004 | Temporary Probe | built server with a scripted Anthropic stand-in for the live model | The vault's Anthropic key is over its limit; the stand-in is not kept |
| L-01 | UC-002 / AC-002 | UC-002, as written | Team member busy, real Claude and Codex | Existing Test | updated busy-teammate suite, `RUN_CLAUDE_E2E=1 RUN_CODEX_E2E=1` | Real models read the note |
| L-02 | AC-008, 009 | No user sequence | Real Grok model | Existing Test | Grok live suite, `RUN_GROK_E2E=1` | |
| L-03 | AC-007, 009, 012 | No user sequence | Both real Grok lines, whole file | Existing Test | versions suite, `RUN_GROK_VERSIONS_E2E=1` | |
| L-04 | Preserved | No user sequence | Claude live suites listed above | Existing Test | `RUN_CLAUDE_E2E=1` with each suite's gate | |
| D-01 | AC-014 | No user sequence | Documentation | Temporary Probe | read the runtimes documentation against REQ-010 | A reading criterion |
| J-CL | UC-001, 002, 004, 005, 007, 014 / AC-001, 002, 003, 004, 006, 011 | UC-001, as written | Isolated app, Claude | Journey | user message 10 s into a 2-minute command; then from a teammate; then changed input; two commands in one step | In-app criteria |
| J-CX | UC-001, 002, 005 / AC-001, 002, 003 | UC-001, as written | Isolated app, Codex | Journey | same without AC-004, 006, 011 | |
| J-GK | UC-001, 002, 004, 005, 008, 009, 012, 014 / AC-001, 002, 003, 004, 007, 009, 010, 011 | UC-001, as written | Isolated app, Grok 2 | Journey | same, plus two parallel commands, a message while writing, Stop | Live once: AC-007, 009, 010 |
| J-AB | UC-001, 002, 004, 005, 014 / AC-001, 002, 003, 004, 011 | UC-001, as written | Isolated app, AutoByteus with a test-vault model | Journey | same | |
| G-05 (added during the run) | UC-006 / AC-005 | UC-006, as written | Server + real Grok 2.x + local model | Durable | a case in `grok-busy-messages.ts`: the command ends 1.5 s after the message | No Grok run proved `AC-005` |
| J-GK-C (added during the run) | Control for `J-GK-03` | No user sequence | Grok's own background task killed, no message | Temporary Probe | same instance | To tell Grok's notice from this change |

`J-CL-01` is the first step of `J-CL` as written: the user types into the message box while the command runs.

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| BAM-10, BCM-08 | A command is moved because a message came; the user then ends the run | A user who is done with the agent, or ends it instead of waiting | None | The command sleeps minutes, as builds and test runs do | Passed | |
| BCM-02 | The model asks for two commands in one step; two messages arrive during the first | Agents batch commands routinely; a user adds a second sentence right after the first | None: two messages in a row is everyday use | The model is scripted to ask for two commands; the second message follows within a second | Passed | |
| BCM-07 | With approval on, a command waits for the user; a message arrives; the user then approves | Another agent reports while the user has not yet looked at the approval | One: the message arrives during the wait for approval | The test approves some seconds later; a user takes longer | Passed | |
| BAM-09, first form | A background command of the agent ends while a foreground command runs, and its notice reaches the waiting agent | No one: the notice service holds every notice until the run is idle (`background-task-notice-service.ts`: a busy run waits for its turn to end) | The notice would have to be posted during a turn, which the product does not do | None | Drop | True observation: notices wait for idle, so this sequence does not exist. Replaced before it was built |
| BAM-03Q | The agent reads a message that says to stop the command, stops it with the note's command and answers | A user or teammate who no longer needs the running build or search | None | The model is scripted to stop and answer; nothing is held | Passed | |
| G-03P | The agent's background command finishes while Grok is answering; the user presses Stop, with or without having sent a message just before | A user who stops a turn he no longer wants | One: the command finishes while that answer is being generated | The model's answer is held so that Stop falls after the command's end; real answers take seconds to tens of seconds | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| BAM-01 to BAM-10 | `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` | No test drives the change from the WebSocket to real processes |
| BCM-01 to BCM-08 | `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts` | Unit tests use a fake SDK; the hooks, the move and the frames exist only in the CLI |
| G-01, G-02 | cases in `…/grok-runtime/grok-build-real-versions.e2e.test.ts`; `tests/support/grok-local-model.ts` learns parallel tool calls | Grok's extension methods are not a public contract (RSK-001) |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| G-04 | `…/e2e/helpers/grok-provider-turns.ts`: "answers a message joining a command wake", "answers/stops a message waiting at command hand-over", "answers two joined messages before continuing a goal" | Next round: one usage report per prompt for a joined message; a message sent during a user turn joins that turn and the command's note follows in its own turn; two messages may share one model request | Waits for the BAM-03 fix |
| G-04 | `…/grok-runtime/grok-build-live-runtime.e2e.test.ts`, "answers two joined messages in order within Grok's own turn (AC-022)" | Next round: both messages reach Grok in order; do not require one reply for each | Waits for the BAM-03 fix |
| L-01 | `…/teams/team-busy-member-mid-turn-delivery.e2e.test.ts` | Read the member's own stream; assert the answer arrives while the command runs and the command's end; Codex worker on `gpt-6.1-terra` | |
| U-01 | `…/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | LT90-E2E-004 (and 002) to the new request sequence | Real-model run waits for the key limit |
| — | `autobyteus-server-ts/tests/helpers/outside-request-guard.ts` | List the two new scripted gates | |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Requirement Evidence | Replacement Or Rationale |
| --- | --- | --- | --- |
| None | | | |

## Desktop Application Validation Plan

- Shell: Electron (`autobyteus-web`), with its own server.
- Instructions used: `TESTING.md`, `docs/isolated-app-instances.md`, `skills/autobyteus-isolated-app/SKILL.md`.
- Web-equivalent behavior: the conversation, the tool card, the Background Tasks panel, Stop.
- Shell-specific behavior: none changed.
- Approach: one isolated instance built from this worktree, driven over its own CDP port. The guideline names it as
  the way to test a source build in the real app.
- Setup: `AUTOBYTEUS_TEST_VAULT=https://127.0.0.1:29780 pnpm --silent isolated-app start --build`.
- Not disturbing the running app: own data root and free ports; I never touch `~/.autobyteus` or stop an instance I
  did not start.

## Live Environment And Fixture Plan

- Order: sharing node, then the isolated app.
- Choices: Claude `sonnet`; Codex `gpt-6.1-terra` medium; Grok default; AutoByteus a test-vault model
  (`gpt-5.4-mini`). The CLIs use this computer's sign-ins.
- Readiness: the instance answers `ok: true` and each runtime is offered.
- Data: a temporary workspace with a long job script that prints numbered lines; agents and one team per runtime,
  created in the instance.
- Evidence: screenshots, DOM text, the conversation's events, the process list, the instance log.
- Cleanup: stop my instance and sharing node; delete the temporary workspace.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Linux, Windows, WSL | No such machine used for this run | The native move on WSL is untried (design: same anchor protocol) | No | Report it; CI runs no live suites |
| Live Antigravity | Unchanged path; the fake-CLI suites cover delivery after the turn | Low | No | None |
| Grok 1.x in the app | The versions suite runs the real 1.x | Low | No | None |
| LT90 with a live Anthropic model | Vault key over its usage limit until 2027-01-01 | The rewritten assertions are proven only with a stand-in | No | Run when the limit resets |
| Android, iOS | Not affected | — | — | — |

## Ambiguities Or Reroute Triggers

Found while running; the plan above was written without them.

| Finding | Classification | Sent To | Answer |
| --- | --- | --- | --- |
| The app's message box cannot send while an agent works: the only button is Stop, and Enter stops the run even with text typed (`J-CL-01`) | `Requirement Gap` (`UC-001` starts with this send) | `solution_designer` | Confirmed; `DEC-009` is open with Ryan (`SR-007`: `UC-016`, `REQ-011`, `AC-015` proposed). Meanwhile: send over the app's own connection, and report the user's send as `Not Proven` |
| `AC-011` read as if the desktop panel should show the start time; it renders none | `Unclear` | `solution_designer` | `DEC-010`/`SR-008`: the recorded start time counts; the phone's Activity page shows it; no web change |
| On Codex a command that outlives its turn keeps an `executing` card (`J-CX-01`) | Follow-up, not this ticket | `FU-011` | — |
| Round 1 asked which proof counts while the message box cannot send | Evidence decision (`AC-001`, `AC-003`) | `solution_designer` | `DEC-011` (round 2): sends over the app's own connection in the real app prove what the agent does with the message. Sending it from the message box stays required and `Not Proven`, not accepted as a risk, until `DEC-009` is answered. If all other checks pass, the round ends `Blocked` on that, with no delivery handoff |

## Round 2 (after `IR-003`)

Written before anything ran in this round.

**What changed since round 1's tested product code (`9d872a16cd` → `c59a10fcf9`):** two source files of `autobyteus-ts`.
`BackgroundProcessManager.takeEndsSince(mark, command)` now waits for a moved command's end when the call's command
names its process group (`-<pid>`, not only a `kill -0` probe) or its shell has exited; `run_bash` passes the command.
Nothing else in the product changed (`git diff --stat 9d872a16cd..HEAD`: the rest is my tests, unit tests, one doc and
ticket documents). Base not merged. Requirements unchanged; `DEC-009` still open.

**Group pick for this delta:** `ts-tools`, `ts-agent`, `autobyteus-runtime`, `background-tasks`, and `grok-runtime`
for my own open `G-04`. Both picks agree with the implementation's plan.

**Reused (the fix cannot reach them):** `R-01` to `R-08` as updated by `IMP-22` to `IMP-27` (the native callers of
`run_bash` were rerun there); `E-01`, `E-02` (their `run_bash` files again in `IMP-22`, `IMP-24`; the change acts only
while a moved command exists); `BCM-*`, `J-CL-*`, `J-CX-*`, `J-GK-*`, `L-01`, `L-04` (no native `run_bash`);
`J-AB-01`, `J-AB-02` (they move a command and never make a second `run_bash` call while it runs); `J-AB-03` (the
model's choice); `D-01`; `U-01` (the request contents it asserts do not depend on how long a stop call waits).

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| BAM-01 to 10 (rerun; BAM-03 was red) | as round 1 | as round 1 | Server, real processes, scripted model | Durable | whole file at this commit, after `test:integration:prepare` | The fix is in `run_bash` |
| BAM-03 (repeat) | UC-005 / AC-003, REQ-005 | UC-005, as written | Same | Durable | `-t BAM-03`, twice more | The defect was a race; one pass is weak evidence |
| BAM-03Q | UC-005 / REQ-005 | Passed (round 1) | Server; stop, answer, nothing else; 8 rounds | Temporary Probe | the temporary case again, removed after | It showed what the user sees |
| BAM-03P (rerun; added during the round) | REQ-005 | No user sequence | `run_bash` function of the built `autobyteus-ts`; many stops on a loaded machine | Temporary Probe | round 1's two probe scripts against this build | A measurement over 100 stops; the defect was a race that a few passes can miss |
| J-AB-04 (rerun) | UC-005 / AC-003, REQ-005 | UC-005, as written | App, AutoByteus, `gpt-6.1-terra` `medium` | Journey | rebuild the app; the same journey, 3 runs; the message more than 60 s after the command starts | Real model and app. The late message keeps the start minute apart from the move minute for `J-AB-05` |
| J-AB-05 (new) | UC-014 / AC-011 | UC-014, as written | App, AutoByteus; phone-size page through Phone Access | Journey | open the Activity page of a `J-AB-04` run | The open part of `AC-011` |
| G-04 (rewrite) | UC-002, 012, 013 / AC-008, REQ-007 | No user sequence | Real Grok 1.x and 2.x, local model | Existing Test (needs update) | rewrite the four 2.x cases to the behaviour in `G-04-*.log`; run the whole versions suite | Release-gating |
| L-02 (`AC-022` case) | AC-008 / REQ-007 | No user sequence | Real Grok model | Existing Test (needs update) | require both messages in the turn, in order, and the answer to the last; run that case | The live model may answer only the last of two joined messages |
| TYPECHECK, R-07 | — | No user sequence | Server typecheck, repository guards | Existing Test | after my test edits | My edits |

No case for a stop by another way (`pkill`, a variable, a script): the accepted limit needs the agent to set aside the
stop command that the result gives it (`CRR-003`, C-07).

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the Claude loopback suite depends on the CLI accepting a background move with an API key; the first run
  shows it.

## Round 3 (after `IR-004`)

Written before anything ran in this round.

**What changed since round 2's tested product code (`c59a10fcf9` -> `d1b4e0f508`):** `autobyteus-web` only (the message
box's primary action and Enter key, the local state of a send, the refused-send rows). No `src` file of
`autobyteus-server-ts` or `autobyteus-ts` changed. `UC-016`, `REQ-011`, `AC-015` are new.

**Group pick.** This round I opened the handoff's Test Impact Plan before writing a pick, so the pick below is not
independent. From the diff: `composer`, `streaming`, `agent-runs`, `teams`, `orgs`, `phone`, `conversation-view` (the new
rows), `collaboration` (mentions), `others`.

**Reused**

| Case ID | Result Reused | Why It Still Holds |
| --- | --- | --- |
| R3-R-01 | `IMP-28`, `IMP-28b`, `IMP-29`: whole web suite (one known red, `FU-015`), conversation order | Ran at `86e523ce7b`; only documents and tickets changed since |
| R3-R-02 | `IMP-30`: web typechecks | Same |
| R3-R-03 | `IMP-31` probe (4 of 4), `IMP-32` org and phone MSP cases, `IMP-33` stop-generation 9 of 9 and send-delivery 17 of 17, `IMP-34` MSP-80 to 88, `IMP-35` guards | Same. send-delivery is rerun anyway, since I add cases to it |
| R3-R-04 | All round 1 and 2 runtime results (`BAM-*`, `BCM-*`, `G-*`, `J-AB-*`, `J-CL-*`, `J-CX-*`, `J-GK-*`, `L-*`) | No server or `autobyteus-ts` source changed |

**Durable coverage decision.** Unit tests hold the rules with a mocked stream. The two browser probes of the composer
send only to an idle run or lose the message on the way; none sends two messages from the box to a working run and checks
that the turn goes on. `Add Durable Coverage`: `SDD-18` (standalone agent) and `SDD-19` (Team member) in
`autobyteus-web/tests/e2e/composer/send-delivery-probe.mjs` (built node, scripted Antigravity CLI, real desktop renderer,
no model).

**Cases.** "Box" means the app's own message box, typed and pressed through the window's input, never a script's send.
The app is one isolated instance built from this worktree.

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| J3-CL-A, J3-CX-A, J3-GK-A, J3-AB-A | UC-016, UC-001 / AC-001, AC-015, REQ-011 | UC-016, as written | App; Claude, Codex, Grok 2, AutoByteus | Journey | 150 s command; 10 s in: empty box shows Stop; type the `AC-001` text, Enter; box empty; Enter again on the empty box; answer within about 15 s in the same turn, command still running; command ends with its full output | `AC-015`'s evidence column |
| J3-*-A2 (second message of the same run) | UC-016 / AC-015 | Passed | Same | Journey | attach a picture that shows a code word, type the question, press the button | The box can now attach a file to a busy agent; each runtime carries files its own way |
| J3-CL-B, J3-CX-B, J3-GK-B, J3-AB-B | UC-005, UC-016 / AC-003, AC-015 | UC-005, as written | Same | Journey | 300 s command; from the box: the input changed, count to 5; the first command's processes are gone, the adjusted one runs | Completes `AC-003` from the box |
| J3-CL-C, J3-CX-C, J3-GK-C, J3-AB-C | UC-016 / AC-015, REQ-011, REQ-008 | UC-016, as written | Same | Journey | 120 s command; draft shows Send, delete it: Stop; Enter does nothing; press Stop; type and press Enter while it shows "Stopping..."; the turn stops, the text stays | The Stop half of `AC-015` |
| J3-TEAM, J3-ORG | UC-016 / AC-015 | UC-016, as written | App; AutoByteus Team member, Org member | Journey | two messages right after each other (Enter, then button) to the working member; Stop half | Named run kinds |
| J3-PHONE | UC-016 / AC-015, REQ-011 | UC-016, as written | Phone-size page through Phone Access; AutoByteus | Journey | the `AC-015` steps with taps | "The same on desktop and phone" |
| J3-LOSS | UC-016 (alternative) / AC-015 | UC-016, as written | Same page; the phone's link to the node is cut | Journey | the link drops while the command runs; send; text back with a notice; agent still shown working; empty box: Stop; link back; send again | A send that fails |
| J3-REFUSE | UC-016 / AC-015 (boundary) | Passed | App; AutoByteus standalone | Journey | while the command runs, one message that mentions nine agents (the node's limit is eight) | A refusal from a real node |
| J3-MENTION | UC-016 with `@` / REQ-011 | UC-016, as written | Same | Journey | while the command runs, one message that mentions one agent | The held send of a mention to a working run |
| J3-UC010 | UC-010, UC-016 / AC-012 | UC-010, as written | App; Antigravity, if the instance offers it | Journey | send from the box while its command runs: shown as queued, delivered after the turn | These runtimes can now be sent to mid-turn from the box |
| J3-STOPQ (added during the run) | UC-016, UC-010, UC-009 / REQ-008 | Passed | App: the runtimes that queue a message (Antigravity, DeepSeek Harness); then base build | Journey | while a command runs, send a message from the box (shown as queued), then press Stop with the empty box; the message must not be lost. Same steps on a node built from the base, over the socket, to tell what the ticket changed | Found by `SDD-18`: both queued messages disappeared after Stop |
| SDD-20 (added during the run) | UC-016, UC-010, UC-009 / REQ-008 | Passed | Built node, scripted CLI, desktop renderer | Durable | two messages queued from the box, then Stop: each stays in the conversation or comes back into the box | Locks the outcome of `J3-STOPQ` |
| J3-STOPQ-NODE (added during the run) | UC-010, UC-009 / REQ-010 | No user sequence | Built node of this commit and of the base `3060fe3960`; scripted Antigravity CLI | Temporary Probe | `probes/api-stop-queued-node.mjs <repo dir>`: the `J3-STOPQ` messages over the socket | A comparison of two builds: whether the node's loss is new in this ticket |
| SDD-18, SDD-19 | UC-016 / AC-015, REQ-011 | UC-016, as written | Built node, scripted CLI, desktop renderer | Durable | held turn; empty box Stop; Enter does nothing (no frame); Enter sends; button sends; two `SEND_MESSAGE`, no Stop frame, box empty, status stays; empty box Stop stops | Regression lock, both run kinds |
| SDD-01 to 17 (rerun) | autobyteus-540, 541 | No user sequence | Built node, scripted CLI, desktop renderer | Existing Test | the whole probe after my edit | I changed the probe file they are in |
| R3-GUARD | - | No user sequence | Repository guards | Existing Test | secrets, test catalog, licensing, artifact hygiene, module cycles | My files change what they check |

**Reality checks**

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J3-*-A2 | While a long command runs, the user attaches a screenshot and asks about it | A user who saw something (an error, a design) and wants the agent to look without losing the running build | None | The command takes 150 s, as builds and test runs do | Passed | |
| J3-STOPQ, SDD-20 | The agent runs a long command; the user types a follow-up, which shows "Queued" because this runtime reads it only after the turn; the user presses Stop so the agent gets to it now, or because the agent is doing the wrong thing | A user of Antigravity or DeepSeek who sees "Queued" and will not wait for the command | None | The command takes 60 s or more; nothing is held or timed | Passed | |
| J3-REFUSE | While a command runs, the user writes one message that addresses nine agents and sends it | A user with many agents who asks a group of them to join a review | None | Nothing held. The trigger is rare: it is chosen because it is the one refusal the box reaches without a race. The behavior under test, a send the node refuses, is named in `AC-015` | Passed | |

**Not tested**

| Behavior | Reason | Risk |
| --- | --- | --- |
| A run on another node (peer run) from the box | `AC-015` names the standalone agent, the Team member and the Org member; no peer file changed; it needs a second node | The held send of a peer run is covered by unit tests only; `FU-014` |
| Refusal because a Task is being closed | The node stops the Task's runs in the same step that refuses them, so the refusal cannot be sent by hand | None beyond `J3-REFUSE`, the same page path |
| Android, iOS apps | Not affected | - |

- Order: durable case first run alone when the load allows; then the app journeys, one heavy run at a time.
- Models: Claude `sonnet` (Sonnet 5.6), Codex `gpt-6.1-terra` medium, Grok `grok-4.7`, AutoByteus `gpt-6.1-terra` medium,
  Antigravity `gemini-4-carbon-high`.
- `J3-STOPQ-NODE` was run before its row was written; it repeats the `J3-STOPQ` sequence.

**Found while running round 3**

| Finding | Classification (preliminary) | Sent To | Answer |
| --- | --- | --- | --- |
| Stop loses a message that waits for an Antigravity turn's end: it leaves the conversation, does not return to the box and is stored nowhere. The node does the same on the base `3060fe3960`; before this ticket the box could not send to a working agent. `REQ-010` and `UC-010` say such a message is never lost; `REQ-008` and `UC-009` do not say what Stop does with it on these runtimes, and the design keeps Antigravity on the old shared path | `Design Impact`, with a `Requirement Gap` part (what Stop does with the waiting message) | `code_reviewer` (failure-origin review) | Pending |
| On Codex, Stop ends the turn but the foreground command keeps running (`J3-CX-C`) | Follow-up, not this ticket: no Codex source changed | `FU-016` | - |


## Round 4 (after `IR-005`)

Written before anything ran in this round.

**What changed since round 3's tested product code (`d1b4e0f508` -> `3c7e207605`):** three server files of the
Antigravity backend (`backend/agy-agent-run-backend.ts`, `-factory.ts`, `stream/agy-background-task-monitor.ts`) and two
server docs. No `autobyteus-web` or `autobyteus-ts` product file changed. `AC-016` and `DEC-013` are new; `REQ-008`,
`REQ-010`, `UC-009`, `UC-010` changed.

**Independent group pick** (written from the diff and `TEST-CATALOG.md`, before opening the handoff):
`antigravity-runtime` (the three source files), `background-tasks` (the task monitor), `agent-runs` (what a Stop and a
terminate do to a run), `server-lifecycle` (quit and shutdown take `terminate`'s answer as proof), `teams` and `orgs`
(members are stopped, released and terminated through the same backend), `skills` and `mcp-and-tool-lists` (notices and
tool lists that wait behind a stopped turn), `composer` and `phone` (changed browser cases), `runtime-management` (the
account a reopening uses), `others`.

**Read after the pick:** the handoff's Test Impact Plan (`IR-005`) picks `antigravity-runtime`, `agent-runs`,
`background-tasks`, `teams`, `orgs`, `collaboration`, `remote-collaboration`, `composer`, `phone`, `streaming`,
`run-history`, `app-runtime`, `conversation-view`, `runtime-management`, `others`. The union is its list plus
`server-lifecycle`, `skills` and `mcp-and-tool-lists` from mine. No conflict: the groups only it names ran in `IMP-39`,
`IMP-41` to `IMP-45` on this product code.

**Reused** (product code `3c7e207605` is what I validate; `HEAD` `59bd4576c7` differs in ticket documents only)

| Case ID | Result Reused | Why It Still Holds |
| --- | --- | --- |
| R4-R-01 | `IMP-37` (built-node probe: waiting message kept), `IMP-42` (`SDD-20` green, send-delivery 20 of 20, stop-generation 9 of 9, `MSP-80` to `88`) | My round 3 failing cases, run on this product code, same machine |
| R4-R-02 | `IMP-38`, `IMP-39` (server unit), `IMP-41` (25 scripted-AGY and caller E2E files), `IMP-43`, `IMP-45`, `IMP-46`, `IMP-47` | Same |
| R4-R-03 | Rounds 1 to 3: every result on Claude, Codex, Grok, AutoByteus, DeepSeek and of the message box | No product file of theirs changed |

**What changed behavior needs proof here:** `AC-016` on the real Antigravity in the app (not run by anyone for a Team
member), its two boundaries (ending the agent or saving new Team settings right after a Stop), the live Antigravity suites
that press Stop or end runs, and a durable transport test (the Team member, teammate and terminate parts of `AC-016` are
held by unit tests and a ticket probe only). Two facts found in the code: the app locks Team settings while the Team is
live (`ExistingRunConfigEditor.vue`, `canEdit` needs `!teamLive`), so a user ends the Team there and then saves; only an
agent's model-change tool releases a working member, which the unit tests hold (`agy-stop-keeps-the-run`).

**Durable coverage decision.** `Add Durable Coverage`: a new scripted-CLI suite
`tests/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` (gate `RUN_AGY_FAILURE_E2E=1`), with two small
additions to the scripted CLI (the slow exit for any case; a signed-out start). `Needs Update`: the three texts of `CR-004`.

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| E4-STOP-A | UC-009, 010 / AC-016, REQ-008, 010 | UC-009, as written | Real server and WebSocket, scripted AGY; standalone | Durable | held turn; two messages; Stop: answered in order, each stored once in its own turn, same conversation, next program only after the last one exited, never offline. Then Stop with nothing waiting: idle, the next message is answered | `AC-016` at the transport |
| E4-STOP-T | UC-009, 010 / AC-016 | UC-009, as written | Same; Team member | Durable | held turn; the user's message and a teammate's `send_message_to`; Stop: both answered in order | The teammate part |
| E4-STOP-TERM | UC-009 / AC-016 (boundary) | Passed | Same | Durable | a message waits; Stop; terminate at once: when accepted no program is alive, none starts after, the waiting message is not answered | "Shutting the agent down" |
| E4-STOP-SIGNOUT | UC-009 / AC-016; design walk | Passed | Same; the scripted CLI refuses the start as signed-out `agy` 1.5.23 does | Durable | Stop; sign-in ends; the next message fails with the reason, the run ends; signed in again, the next message is answered | The accepted failure path must tell the user why |
| J3-STOPQ-AGY (rerun; round 3 failed) | UC-009, 010, 016 / AC-016 | Passed (round 3) | App from this worktree, real Antigravity, standalone | Journey | a command runs; two messages from the box; Stop; both answered in order. Then Stop with nothing waiting: Idle, next message answered. `agy` processes counted 5 times a second | The required real run |
| J4-TEAM-STOPQ | UC-009, 010, 016 / AC-016 | Passed | App, real Antigravity Team member | Journey | the lead runs a command; the user asks the teammate to send it a note, then writes to the lead; Stop | Not run by anyone on the real program |
| J4-TERM | UC-009 / AC-016 (boundary) | Passed | App, real Antigravity, standalone | Journey | a message waits; Stop; about a second later Terminate from the run list | Real program, reopening open |
| J4-QUIT | UC-009 / AC-016 (boundary) | Passed | App, real Antigravity | Journey | a message waits; Stop; quit the app at once (`SIGTERM` to its main process, as Quit does) | Same, at app shutdown |
| J4-SETTINGS | UC-009 / AC-016 (boundary) | Passed | App, real Antigravity Team member | Journey | a message waits; Stop; while its turn works, end the Team from its Settings panel, change a setting, save | "Saving new Team settings for it" as a user can |
| L4-RECOVERY | AC-016 and Antigravity recovery | No user sequence | Real `agy` | Existing Test | `agy-runtime-stop-recovery-live.e2e.test.ts`, whole file, `RUN_AGY_RECOVERY_E2E=1` | Stops and terminates on the changed code |
| L4-BG | REQ-008 (background tasks) | No user sequence | Real `agy` | Existing Test | `agy-background-task-live.e2e.test.ts`, whole file, `RUN_AGY_BACKGROUND_E2E=1` | The changed task monitor |
| R4-CR004 | - | No user sequence | Three test texts | Existing Test (needs update) | correct them; run the changed unit file; `node --check` the probe | `CR-004` |
| R4-GUARD | - | No user sequence | Repository guards, secret scan | Existing Test | as round 3 | My files |

**Reality checks**

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J4-TEAM-STOPQ | The lead runs a long command; a teammate sends it a note; the user writes too and sees "Queued"; he presses Stop | A user working with a Team who wants the lead to act on both now | None: teammates message each other on their own; here the user asks for it | The command takes 90 s | Passed | |
| J4-TERM, E4-STOP-TERM | The user presses Stop with a message waiting, sees the agent about to go on, and ends it from the run list | A user who wanted the agent to halt for good | None | A click about 1 s after Stop, while the program reopens (about 2 s); E4 slows the old program's exit by 1 s | Passed | |
| J4-QUIT | The user presses Stop with a message waiting and quits the app | A user who is done for now | None | Quit at once after Stop | Passed | |
| J4-SETTINGS | The user stops a member with a message waiting; its turn starts; he sees the wrong model, ends the Team from Settings and saves another | A user correcting a launch setting | None | Nothing held; the clicks take some seconds | Passed | |
| E4-STOP-SIGNOUT | The user stops an agent; later his Antigravity sign-in has ended; he writes again | A user whose sign-in expired between two messages | One: the sign-in ends between Stop and the next message | The scripted CLI refuses the start with `agy`'s recorded signed-out wording | Passed | |

**Not tested:** signing out of the real Antigravity (it is the user's own sign-in); WSL, Linux, Windows; a member of an
Org in the app (same backend; `AC-016` names standalone and Team; the live Org Stop case is in `L4-RECOVERY`).

**Added during the run** (after `L4-RECOVERY` ran as committed: 6 of 7 failed)

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| L4-RECOVERY-M | AC-016 and Antigravity recovery | No user sequence | Real `agy` | Temporary probe | A copy of the suite, deleted after the run: each member's turns read from the member's own stream; after a restore the restore's `Continue.` turn ends before the next question; the terminate/restore race timed and followed by one more restore. Assertions on crash, Stop, Terminate and recall unchanged | The only real-`agy` proof of Stop for Org and Team members in the suites |

**Test validity found by the run.** `agy-runtime-stop-recovery-live.e2e.test.ts`: `Needs Update`, **not this ticket's**
(`FU-018`, urgent). Its three stale assumptions come from the base: since autobyteus-688 only a member's own stream carries
its turns; its restore helper sends `Continue.` and does not wait for that turn; and on a still-live Team the helper returns
on connect (two `*SNAPSHOT` frames), so the race step restores nothing (58 ms, Terminate done at 100 ms). The ticket changes
no streaming, root or helper code.

**Order change in `J4-SETTINGS`:** the Stop is pressed in the chat first and Settings is opened while the waiting message's
turn works (the same sequence as its row; only the panel is opened after the Stop).

**Added after `J4-SETTINGS-MEMBER`** (the settings panel stops one member or the whole Team, so `J4-SETTINGS` is split into
`J4-SETTINGS-MEMBER` and `J4-SETTINGS-TEAM`; the first `J4-SETTINGS` run did not complete on two mistakes of my driver)

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| J4-SETTINGS-MEMBER | UC-009 / AC-016 (boundary) | Passed (as `J4-SETTINGS`) | App, real Antigravity Team member | Journey | a message waits; Stop; at once "Stop lead" in Settings, change its model, save | The design's exact release right after a Stop (walk, MP-004) |
| J4-SETTINGS-TEAM | UC-009 / AC-016 (boundary) | Passed (as `J4-SETTINGS`) | Same | Journey | a message waits; Stop; while its turn works, "Team settings", stop the Team, change the model, save | "New Team settings" |
| J4-STOPMEMBER | UC-009 / AC-016 (boundary), REQ-010 | Passed | App, real Antigravity Team member | Journey (probe) | a message waits; **no chat Stop**; "Stop lead" in Settings, change the model, save; then read what became of the message | Tells whether `J4-SETTINGS-MEMBER`'s silent discard is tied to the reopening window or is what stopping a member does |

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J4-STOPMEMBER | The member works, the user writes to it and sees "Queued", then opens Settings and stops that member to change its model | A user correcting a launch setting of a busy member | None | Nothing held; the command takes over 90 s | Passed | |

**Added after the app journeys** (the reviewer's list has the sign-out on the real program as open; `E4-STOP-SIGNOUT` is
scripted). The probe ran before this row was written. Same sequence and reality check as `E4-STOP-SIGNOUT`.

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R4-L5-SIGNOUT | UC-009 / AC-016; design walk | Passed (as `E4-STOP-SIGNOUT`) | Real server and WebSocket, real `agy` | Temporary probe | Stop; the sign-in ends (the CLI gets an empty HOME with only this conversation's files, so the real sign-in is untouched); a message; then signed in again, a message | What the user reads when the real program refuses the reopening |
| R4-NEIGHBOURS | AC-016 (nothing else at the transport changed) | No user sequence | Scripted AGY | Existing Test | the failure, interrupt-resend and skill-update-notice transport suites | They share the scripted CLI I changed |
| R4-TYPECHECK | - | No user sequence | `autobyteus-server-ts` | Existing Test | `pnpm typecheck` | My test files |

## Round 5 (after `IR-006` and `IR-007`)

Written before anything ran in this round. Trigger: source review round 8 (`CRR-009`); the test-code review
(`CRR-007`) left `TR-002` and `TR-003` to me and asks for a "no `ERROR` frame" check and a repeat of `J4-TERM`.

**What changed since `API-REV-004`** (`01f3dca144` -> `e6a4fb3c0e`; product commits `277699671a`, `c03c382bc2`): how an
Antigravity start answers when a Stop or `terminate` overtakes it (`agy-agent-run-backend.ts`); one optional field on the
input contract, set only there; one line each of `agent-run.ts` and the input state; the two notice services keep a notice
pending when its turn was cut off before delivery. No web product file and nothing in `autobyteus-ts` changed.

**Independent group pick** (from the diff): `antigravity-runtime`, `agent-runs` (input admission), `skills` and
`mcp-and-tool-lists` (the notice services), `server-lifecycle` (quit ends through `terminate`), `teams` and `orgs` (member
stops). The handoff's IR-006/007 runs cover the unit and scripted files of these (`IMP-48` to `IMP-61`). No conflict.

**Reused**

| Case ID | Result Reused | Why It Still Holds |
| --- | --- | --- |
| R5-R-01 | `IMP-55` to `IMP-61` (and `IMP-48`, `49`, `53`): notice journey before and after on the real server, mutants, typecheck and build, scripted E2E, whole server unit, guards, real-`agy` Terminate at three delays | Run on the product code I validate (`c03c382bc2`, or `277699671a` where the backend is concerned, unchanged since) |
| R5-R-02 | Rounds 1 to 4 on Claude, Codex, Grok, AutoByteus, DeepSeek and the message box; `J4-SETTINGS-TEAM` and `J4-STOPMEMBER` | No file of theirs changed in behavior: only Antigravity sets the new field, and in those two journeys no start was pending when the agent was ended |

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| E4-STOP (-A, -T, -TERM, -SIGNOUT) | AC-016 | Passed (round 4) | Real server, scripted `agy` | Durable | add to `-TERM`: no `ERROR` frame, no `error` status; run the file | `TR-001` |
| E4-STOP-TERM-CTL | - | No user sequence | Same, backend of `01f3dca144` put back for the run | Temporary probe | run `-TERM` alone | The new check must fail on the sources that had the fault |
| SDD-18, SDD-19, SDD-20 | AC-015, AC-016 | Passed (round 3) | Built node, desktop renderer | Durable | rewrite `SDD-20` (`TR-002`): each waiting message shown once, not "Queued", answered in order, Idle, no error; run the three | `TR-002` |
| SDD-20-CTL | - | No user sequence | Same, the Stop taken out of the case for one run | Temporary probe | run `SDD-20` | The rewritten check must reject a message that still waits |
| R5-BAM | UC-001 to 013 | No user sequence | AutoByteus suite | Existing Test | fix the header line (`TR-003`); run the file | It was edited, and the shared input lines changed |
| L4-BG, L4-RECOVERY-M | AC-016 | No user sequence | Real `agy` | Existing Test / probe | as round 4 | Stop and Terminate run on the changed backend |
| L5-SIGNOUT | AC-016 | Passed (round 4) | Real `agy` | Temporary probe | as round 4 | A start that really fails must still show its error |
| J3-STOPQ-AGY, J4-TEAM-STOPQ, J4-QUIT | AC-016 | Passed (round 4) | App, real `agy` | Journey | as round 4 | The changed start and terminate paths |
| J4-TERM | AC-016 (boundary) | Passed (round 4) | Same | Journey | as round 4, plus: no error shown, live and after a reload | The case the review asks to repeat |
| J4-SETTINGS-MEMBER | AC-016 (boundary) | Passed (round 4) | Same | Journey | as round 4, plus: no error shown | A member released while it reopens now takes the new "cancelled" answer; only unit tests ran it |
| J5-NOTICE | Skill notices REQ-013 (a failed delivery keeps the change pending); AC-016 | Passed | Same | Journey | a command runs; a skill the agent uses is edited; Stop; Terminate about 1 s later; "continue" | `CR-005` on the real program |
| J5-NOTICE-TOOLS | Tool list notices, same rule | Passed | Same | Journey | the same with a tool added to the agent | The other notice service |
| R5-GUARD | - | No user sequence | Repository guards, secret gate | Existing Test | as round 4 | My files |

**Reality checks**

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J5-NOTICE, J5-NOTICE-TOOLS | While the agent runs a long command, its skill (or tool list) is changed; the user presses Stop, sees the agent about to go on, ends the run; later he writes "continue" | A user who corrects the agent's skill or tools while it works and then halts it | One: the change is made while the agent works and the user ends it in the reopening | Nothing held; Terminate is clicked about 1 s after Stop, while the program reopens (about 2 s) | Passed | |

## Round 6 (after the base merge `IR-008`, and `IR-009`, `IR-010`)

Written before anything ran in this round (the app build was started while this was written). Trigger: source review
round 10 (`CRR-012`).

**What changed since `API-REV-005`** (`2a2dad910c` -> `8b03949c9d`; last product commit `7039a7c840`): merge `569d39421b`
of `origin/personal` `5e77d09f71` (378 commits; `claude-session.ts` and `docs/design-cases.md` resolved by hand; new
token-usage code and a database migration); `IR-009`, `IR-010` (`REQ-012`, `AC-017`, SR-015, SR-016): a Grok 2 turn that
took a message counts the model calls Grok leaves out.

**Independent group pick.** Deviation: I had already read the handoff's Checks Run and Test Impact Plan when I wrote
this, so the pick is not independent of them.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `grok-runtime` | The count rule and the usage record | #4 |
| `acp-runtime`, `deepseek-runtime` | The shared ACP session and the context of its profiles changed (`IR-009`) | #4 |
| `token-usage` | The count chooses the price step; the base changed the whole area | #5 |
| `claude-runtime`, `teams` | `claude-session.ts` resolved by hand | #4 |
| `composer`, `conversation-view`, `streaming` | `activeContextStore.ts` and `agentStreamMessageProjector.ts` changed on both sides | — |
| `autobyteus-runtime` | The ticket's `BAM` and `LT90` cases run on a test bootstrap, database schema and file the base changed | #7 |
| `antigravity-runtime` | My own unsteady case; the base changed no file of this backend | — |
| `others` | Every ticket | — |

Against the handoff's picks: the same groups. Difference in what runs: its `IR-008` plan left out the files that need a
real model or account, the browser probes and the app; those are mine.

**Post-merge rerun plan** (reusing-test-results; merged `569d39421b`, validated before `2a2dad910c`, validating
`8b03949c9d`)

| Group | What | Decision |
| --- | --- | --- |
| 1. Cheap whole-tree checks | `IMP-62`, `IMP-63`, `IMP-71` (merge tree), `IMP-80`, `IMP-81` (`7039a7c840`) | Reused; my changed test is type-checked and the guards rerun |
| 2. Tests of the files resolved by hand (`claude-session.ts`) | Unit (`IMP-64`, `IMP-75`, `IMP-79`), scripted loopback and billing (`IMP-66`), migration and startup files (`IMP-67`): reused. The Claude suites that drive a `ClaudeSession` with a real model ran nowhere on the merged tree | Run: `L6-CL` |
| 3. The ticket's own tests whose code, fixtures or data the base changed | `autobyteus-busy-agent-message` (bootstrap, schema), `team-busy-member-mid-turn-delivery` (`claude-session`), `grok-build-live-runtime` (file and usage path), `LT90-E2E-002`, `004` (file), `send-delivery-probe` (web files): run. `grok-build-real-versions` (`IMP-78`, on `7039a7c840`), the Antigravity, loopback, notice, skill and Stop files (`IMP-66`), the integration files (`IMP-65`): reused | Run: `L6-BAM`, `L6-TEAM`, `L6-GK`, `L6-LT90`, `SDD6` |
| 4. Incoming tests that exercise code the ticket changed | `deepseek` scripted, `claude-sdk-selected-model-graphql` (`IMP-66`), `useTokenUsageWorkspaceScope.spec` (`IMP-71`), server unit (`IMP-75`): reused. `token-meter-tps-transport` drives the Antigravity backend this ticket changed and was not run | Run: `L6-TPS` |
| Stands | The app journeys and live `agy` cases of rounds 1 to 5 on Codex, AutoByteus, Antigravity and DeepSeek: no file of theirs changed in behavior since. `claude-prompt-cache-ttl-live` (cache lifetime; the ticket's hooks do not touch it) | Not rerun |

**Planned cases**

| Case ID | UC / AC / Requirement IDs | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| E6-STOPWAIT | AC-016 | Passed (round 4) | Real server, scripted `agy` | Durable | `sendWaiting` waits for each acknowledgment before the next send; the file; its first case ten times | `IMP-69`, `FU-021` |
| E6-STOPWAIT-CTL | - | No user sequence | Same, the first send held 200 ms before admission | Temporary probe | the first case with the hold | The fixed helper must keep the order under the delay that reversed it |
| L6-CL | UC-001 to 004 | No user sequence | Real Claude CLI and model | Existing Test | self-turn input, interrupt-resume, background task, Team member background task, session lifecycle | Group 2 |
| L6-TEAM | UC-002; AC-002 | No user sequence | Real Claude and Codex | Existing Test | `team-busy-member-mid-turn-delivery` | Group 3 |
| L6-GK | UC-001, 012; AC-017 | No user sequence | Real Grok 2.0.25 and model | Existing Test | `grok-build-live-runtime`, whole file | Group 3 |
| L6-BAM | UC-001 to 013 | No user sequence | Real server, scripted model | Existing Test | the whole file | Group 3 |
| L6-LT90 | UC-013; AC-008 | No user sequence | Built server, temporary stand-in for api.anthropic.com | Existing Test | `-t 'LT90-E2E-002\|LT90-E2E-004'` | Group 3. A live run is still not possible: the vault's Anthropic key is over its limit until 2027-01-01 |
| L6-TPS | - | No user sequence | Real server, scripted `agy` | Existing Test | `token-meter-tps-transport` | Group 4 |
| SDD6 | UC-016; AC-015, AC-016 | No user sequence | Built node, desktop renderer | Existing Test | the whole `send-delivery` probe | Group 3 |
| J6-GK-PRICE | UC-001; AC-017; REQ-012 | Passed | Isolated app, real Grok account | Journey | paste a long document; ask for a long answer; send a question while it is written; read the usage tab | AC-017 in the app with a real account |
| J6-GK-STOP | UC-012; AC-017 (a call Stop cut off) | Passed | Same conversation | Journey | a command, then a report; a message while the report is written; Stop while its answer is written | `IR-010`'s changed condition (a turn with a tool call, stopped) |
| G6-FAILED | UC-012; AC-017 (a call that failed is not counted) | Passed | Real server, real Grok 2.0.25, scripted model | Temporary probe (added during the run) | a command, an answer, a message while it is written, the model refuses the message's call | Only unit tests proved the failed case through this server |
| J6-CL | UC-001; AC-001 | UC-001, as written | Isolated app, real Claude | Journey | a long command; a message during it; the usage tab | The hand-resolved file, in the app |
| R6-GUARD | - | No user sequence | Repository guards, secret gate | Existing Test | as round 5 | My files |

**Reality checks**

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| J6-GK-PRICE | The user pastes a long document into a Grok agent's chat, then asks for a long text; while it is written he types a second question and presses Enter | A user who works on a large document and thinks of another question while the answer streams | None: he sends while he sees the answer being written | Nothing | Passed | |
| G6-FAILED | The agent runs a command and writes about it; the user sends one more thing while it writes; the provider refuses the next request | A user with a follow-up, and a provider error at that moment | One: the error falls on that request | The model is scripted: it answers, and refuses the third request with HTTP 400; the answer is held while the message is sent, a few seconds in real use | Passed | |
| J6-GK-STOP | In the same conversation he asks for a command and a report; while the report is written he asks for one more thing; when that answer starts he has enough and presses Stop | The same user, changing his mind | None | Nothing | Passed | |
