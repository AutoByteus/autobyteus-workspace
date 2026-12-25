# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-925-message-to-busy-agent`
- Request / ticket: Task autobyteus-925, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent`
- Repository mode: `Git`
- Task worktree / branch: the workspace root / `codex/autobyteus-925-message-to-busy-agent`
- Resolved base remote / branch / revision: `origin/personal` @ `3060fe3960571960ca11cdd7a35c0d3f3a362fa5` (fetched 2026-12-24)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: done; no dependencies installed in the worktree
- Bootstrap blocker: none
- Current solution revision ID: `SR-003` (requirements), `SR-006` (design)
- Authorities read: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `project-documents.md`, `handoff.md`, repository `DESIGN.md`, `TESTING.md` (2026-12-24)
- Investigation status: complete

## Initial Request And Clarifications

- Original request: the Task text (Ryan, 2026-12-23 and 2026-12-24)
- Clarifications received: "Go ahead and build it"; the agent, not the app, decides about the command
- User-supplied facts and constraints: no release without his word; every runtime, and those that cannot are named
- Initial ambiguity: what each runtime can do; what the agent is told

## Product And Domain Understanding

- Product area: message delivery to a running agent; shell commands; background tasks
- Affected actors or systems: users, agents, platform notices; Claude, Codex, Grok, Antigravity, DeepSeek Harness, AutoByteus (native)
- Relevant terminology: "Background task" and "Background task notice" exist in `GLOSSARY.md` (L921 ff). "Release" already means a software release or a freed reservation, so the action is called **moving a running command to the background**.

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-24 | Doc | Task result of autobyteus-921 (attached `result.md`) | Earlier facts | Claude's `backgroundTasks()` works outside the app | Probed again below |
| 2026-12-24 | Code | `autobyteus-server-ts/src/agent-execution/input/agent-run-input-admission-state.ts`; `docs/modules/agent_execution.md` L541 ff | How messages reach a busy run | One FIFO for all senders; append into the running turn when the backend declares it | - |
| 2026-12-24 | Code | Claude, ACP, Grok, native backends and `autobyteus-ts/src/tools/terminal/**` (table below) | Current paths | See table | - |
| 2026-12-24 | Contract | Claude Agent SDK 0.3.280 `sdk.d.ts` L177 ff, 2607, 3078, 5793 | Hook and control contracts | `backgroundTasks(toolUseId?)`; `updatedToolOutput`; `agent_id` only for subagents | - |
| 2026-12-24 | Runtime | Probes in `probes/`, logs in `evidence/` | What the CLIs really do | See probe table | - |

## Existing Use Cases And Supported Product Paths

| UC ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 003, 008, 013 | User/System | A message to a running agent | `AgentRun` input queue -> backend append -> runtime | Claude and AutoByteus: taken after the command. Grok: queued until the turn ends. Codex: taken at once | probes; code | Reproduced |
| UC-004, 005 | System | Background tasks | The runtime runs the task, its end wakes or informs the agent | Works today for tasks the agent itself started in the background | `docs/modules/agent_execution.md` L1055 ff, 1185 ff | Read, and reproduced for a moved command |
| UC-007 | System | Several tool calls in one step | Claude and AutoByteus run them one after another, Grok in parallel | - | `tool-phase.ts` L34; `claude-batch.log`; `grok-edge-parallel.log` | Reproduced |
| UC-009 | User | Stop | Claude cancels queued input; ACP cancels the prompt and the next one; native closes the intake | Background tasks survive | `claude-session.ts` L331; `acp-agent-session.ts` L384; `agent-turn.ts` L120 | Reproduced on Grok |
| UC-010 | User | A message to a busy agent, runtime without append | Waits, then starts the next turn | FIFO, never twice | `docs/modules/agent_execution.md` L541 ff | Read |
| UC-011 | System | A long tool call that is not a shell command | As UC-001 | Codex reads at once, the others wait | `*-mcp*.log` | Reproduced |
| UC-012 | User | A message while Grok writes | Waits for the turn's end | - | `grok-prompt.log` | Reproduced |
| UC-014 | User | Background Tasks panel | `BACKGROUND_TASK_UPDATED` from the Claude registry and the native reporter | Grok: none (`backgroundTaskInspection: unsupported`) | `acp-agent-run-backend.ts` | Read |
| UC-015 | User | `/compact` | Sent as its own prompt; the session recognises it | - | `grok-build-session-profile.ts` `isCompactCommand` | Read |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `input/agent-run-input-admission-state.ts` | One dispatch at a time; append when the backend supports it; `undeliveredRetryAsStart` puts an entry back in its place | Serves all senders alike | Order and refusals stay; see the next row for several messages |
| `input/agent-run-input-admission-state.ts` `claimNext`, `applyDispatchResult`; `domain/agent-run.ts` `startInputDispatch`, `drainInputAfterLifecycleChange` | One claim and one provider dispatch at a time. AutoByteus answers a dispatch only when its turn took or refused the message, so a second message is not offered until then | UC-013 fails on AutoByteus | A waiting message must free the claim (SR-003) |
| `domain/agent-run-termination.ts`, `agent-run-input-row-ledger.ts`, `agent-run-input-preface-dispatch.ts`, the notice services | Termination waits for the entries; rows and notices are keyed by entry sequence; each service has at most one notice on its way and gives none meanwhile | - | Several waiting messages need no change there |
| `autobyteus-ts` `agent-runtime.ts` L85, `turn-input-intake.ts` | An offer is made in the same step as the call, takes any number, and is refused in order when the turn ends or is stopped | REQ-008 as first written was wrong for AutoByteus: the message starts the next turn (`agent_execution.md` L593 ff, autobyteus-90) | DEC-007 |
| `backends/claude/session/claude-session.ts` | Session owner. 499 non-empty lines | - | New concern goes into its own file, and something must leave this one |
| `backends/claude/session/claude-turn-tracker.ts` L70 ff | Owns the uuids of a turn's messages; ignores `command_lifecycle` frames | Those frames say when a message waits and when it is read | Read them in the new owner |
| `backends/claude/session/claude-background-task-registry.ts` L136 ff | Knows each task's command and tool call; `startedAt` is the moment of the first background frame | The panel must show the command's real start | The hook's `duration_ms` gives it |
| `runtime-management/claude/client/claude-sdk-client.ts` L69, L283 | Builds query options; passes no hooks | - | Pass hooks; add `backgroundTasks` |
| `backends/acp/session/acp-agent-session.ts` L174, L384 | A message joins only a turn the agent started | - | Grok 2 can take it into any turn |
| `backends/acp/session/acp-turn-prompts.ts` | Which prompts belong to a turn | A message Grok resends itself belongs to the same turn | New case here |
| `runtime-management/acp/acp-agent-capabilities.ts` | Reads standard fields only; "extension metadata stays with the agent's own profile" | - | Grok's version is read by Grok's profile |
| `autobyteus-ts/src/agent/loop/llm-phase.ts` L234 | Waiting messages are taken only before a model request | A running tool holds them | The tool must return |
| `autobyteus-ts/src/tools/terminal/command-execution/shell-command-executor.ts` | Runs a call to its foreground end; timer and Stop end the group | The call must be able to return while the command runs | An early return with the rest of the call still followed |
| `autobyteus-ts/src/tools/terminal/background-process-manager.ts` | Tasks per pid, their log, their end, the end's report | The moved command becomes such a task | Register the running command |
| `posix-command-anchor-script.ts` L9, `wsl-command-anchor-script.ts` L4 | The group's anchor ignores TERM | `kill <pid>` of a moved command does nothing; `kill -- -<pid>` stops all | The agent must be told the right command, also in later notices |
| `autobyteus-web` | Shows a tool result as given; nothing reads `exitCode` or `effectiveCwd` of `run_bash` | - | No web change |

## Structural And Payload Surface Inventory

- Payload surfaces: `run_bash` result shapes; the agent's tool-result text; docs and glossary.
- Structural surfaces: three runtime backends, the shared ACP layer, the native turn and its terminal layer.
- API or external-contract change: absent in our API. Uses more of the Claude SDK and Grok's extension methods.
- Persistence schema or invariant change: absent.
- Security or privacy boundary change: absent.
- Concurrency or lifecycle change: present (a command outlives its call; a turn stays open for a waiting message).
- Deployment, migration, ownership-boundary change: absent.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Evidence |
| --- | --- | --- | --- | --- | --- |
| `probes/claude-release.mjs` (none) | Message during a 40 s command | Read when the command ended: 8.6 s -> 50.9 s | Reproduced | Problem confirmed | `claude-none.log` |
| same, with `backgroundTasks()` | same | Taken about 1 s later, same turn; the command runs on; its end is reported later | Reproduced | REQ-001, 003 | `claude-release.log`, `claude-limit.log` |
| same, without a clear text | same | The agent reported the command as stopped, which was wrong | Reproduced | REQ-004 | `claude-release-first.log` |
| same, two commands in one step | same | The second started beside the first and held the message again | Reproduced | REQ-006 | `claude-batch.log` |
| `probes/claude-hooks.mjs` | 3 s rule, hooks | Sent 7.4 s, moved 10.4 s, read 10.5 s; the next command was held back; the agent stopped the outdated one and ran both corrected | Reproduced | REQ-001 to 006 | `claude-hooks-single.log`, `claude-hooks-batch.log` |
| same | Hook data | `PostToolUse` gives `backgroundTaskId`, `backgroundOutputPath`, `backgroundedByUser: true`, `duration_ms`; `stdout` is empty | Reproduced | Text and start time are exact | `claude-hooks-single.log` |
| same, `PROBE_REPLACE` | Replacing the CLI's text | A string is ignored; an object of the tool's shape replaces the text fully | Reproduced | DEC-002 | `claude-hooks-replace-{string,object}.log` |
| same, `PROBE_BY_ID` | Move one command by its tool call id | Works | Measured | Only shell commands are moved | `claude-hooks-by-id.log` |
| MCP variants with `slow-http-mcp.mjs` | Message during a slow MCP tool on Claude | Held; cannot be moved | Reproduced | UC-011 | `claude-mcp*.log` |
| `probes/codex-steer.mjs` | Command, wait, MCP | Read at once; the work runs on | Reproduced | No change for Codex | `codex-*.log` |
| `probes/grok-busy.mjs` prompt / interject / background / both | Grok 2.0.25 and 1.0.116 | A second prompt or an interjection alone waits; interjection plus `terminal/background` is read at once in the same turn | Reproduced | REQ-007 | `grok-*.log`, `grok-1.0.116-both.log` |
| `probes/grok-edge.mjs` | idle, late, cancel, image, parallel | A message that misses the turn is run by Grok itself as prompt `remote-turn-<uuid>` (its uuid is not the interjection's id). Parallel commands need one call each. `{}` is answered even when nothing was moved | Reproduced | UC-008, 009, 012 | `grok-edge-*.log` |
| Grok `initialize` | Version | No `agentInfo`; `_meta.agentVersion: "2.0.25"`. `steer_settled` exists only in 2.x | Reproduced | DEC-005 | `grok-edge-shape.log` |
| `probes/native-group.mjs` | Follow a running native command after the call | Its natural end is still reported; `kill -TERM -- -<anchor pid>` stops everything; killing only the shell leaves processes | Reproduced | REQ-003, 005 | `native-group.log` |
| `probes/dsh-busy.mjs` | Second prompt on DeepSeek Harness 0.3.0-rc.4 | Refused, `-32602` "a prompt is already in flight for this session" | Reproduced | UC-010 | `dsh-second-prompt.log` |
| `probes/review-grok-two.mjs` (architecture reviewer) | Two waiting messages on Grok 2.0.25: idle, Stop, taken; a moved command and Stop | Each settles and runs once; both are delivered after one move; the moved command still ran 6 s after Stop | Reproduced by the reviewer | UC-009, 013 | `review-grok-*.log` |
| `scripts/module-cycles/check.mjs` with stubs (architecture reviewer) | The planned imports | One new folder pair, `tools <-> tools/terminal`; none when the terminal layer does not import the turn's contract | Measured by the reviewer | none | `design-review-report.md`, AR-005 |
| `probes/review-admission-order.mjs` (architecture reviewer) | A small model of the admission rules: all 24 orders of two refusals, the turn's end and a third message | The order is always kept | Measured by the reviewer, on a model | UC-013 | `design-review-report.md`, round 2 |
| Word search of every member and export of the changed files | Dead code | Dead: `queuedEntryCount`, `isInterruptRequested`, `pendingCount`, `setMcpServers?`. Used by tests only and kept: `processState`, `setCachedModuleForTesting`. Library entry points without a product caller: FU-003 | Measured | none | `design-spec.md`, Removal Plan |
| `probes/grok-prompt-names.mjs` (idle, error, empty, two-and-wake, goal-end, goal-empty, stop-and-wake) | How Grok 2.0.25 names its prompts; real CLI, scripted local model, throwaway home, no account | Every prompt Grok starts is announced as `remote-turn-<uuid>`. A wake's note, output and end carry its real name (`task-completed-…`, `notifications-goal-…`). A resent message keeps `remote-turn-` in output and end, also with `stop_reason: error`; it has no note, and its text can come in `runningText`. An empty wake has no output and ends as `remote-turn-`. A goal's wake ran before the resent message. Grok asks the model again after an empty answer | Reproduced | none (REQ-007 stays) | `grok-names-*.log` |
| `probes/review-grok-end-rule.mjs` (architecture reviewer) | The seven recordings replayed through the step 4 code with the SR-005 rule | Six right; the message during an empty wake lost its place, because an undecided message was used up. All seven right when only a settled message is used up | Measured by the reviewer | UC-012 | `review-grok-end-rule.log` |
| Antigravity `agy` 1.6.4 | - | Not run: it needs Ryan's own sign-in. Its stream-json mode takes one prompt per process; steering exists in its ACP mode only (autobyteus-386) | Read | UC-010, ASM-001 | - |

- Temporary diagnostics: none in the product. Probe scripts are in `probes/`; temporary files under `/tmp/ab925-*` are removed at the end.
- Reproduction for implementation to start from: `probes/claude-hooks.mjs` (the target sequence), `probes/grok-busy.mjs` mode `both`, `probes/native-group.mjs`. They show CLI behavior; they are not repository tests.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan, 2026-12-23 | Important information is seen at once | Direct | REQ-001 | none |
| Ryan, 2026-12-24 | A running command may be outdated | Direct | REQ-004, 005 | none |
| Screenshot (architecture reviewer of autobyteus-834) | A question waited behind a command | Direct | UC-002 | none |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Claude Agent SDK / Claude Code | 0.3.280 / 2.1.357 | Hooks set by the host add to the user's own; `backgroundTasks` throws when background tasks are disabled | SDK types, probes | - |
| Codex app-server | 0.180.0 | `turn/steer` | probes | - |
| Grok | 2.0.25 | `_x.ai/interject`, `_x.ai/terminal/background`, `_x.ai/session/steer_settled` | probes | Not a public contract |

## Persisted Data And State Facts

- Affected stored or external subject: none. Run records, traces and settings keep their shape; a tool result is stored as the runtime returned it, as today.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. No new screen or control.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/*.mjs` | Solution Designer | Probe scripts | All runtimes | All | Complete | Evidence only |
| `evidence/*.log` | Solution Designer | Probe logs | All runtimes | All | Complete | Evidence only |
| `probes/review-grok-two.mjs`, `probes/review-admission-order.mjs`, `probes/review-grok-end-rule.mjs`, `evidence/review-grok-*.log` | Architecture Reviewer | Two messages and Stop on Grok; order model; replay of the end rule | Grok 2, AutoByteus | UC-009, 013 | Complete | Evidence only |
| `follow-ups.md` | Team | Follow-ups | - | - | Open | N/A |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| ASM-001 | Assumption | Antigravity cannot do it in the mode we use | UC-010 | autobyteus-386 / 78 | Open |
| RSK-001 | Risk | Grok's extension methods can change with an update | UC-001 on Grok | Version check; an error is visible; live test in the suite | Accepted |
| RSK-002 | Risk | The probes ran the CLIs directly, not the full app | AC-001 to 004 | API/E2E verifies in the app | Open |

## Architecture Investigation Findings

- Claude frame order for a waiting message: `command_lifecycle queued` (uuid) -> after the move, `task_updated is_backgrounded` and the `PostToolUse` hook -> `command_lifecycle started`. `system/task_started` for a foreground command comes 3 to 4 s after the command starts, so a move before that has no known target; the next try has.
- `Agent` and `Task` are disallowed for Claude agents (`claude-sdk-client.ts`), so shell commands of subagents are rare; the hooks carry `agent_id` for them.
- Native: `ToolPhase.run` runs calls one after another; `ToolExecutionOptions` already carries per-call facts of the turn to a tool. `TurnInputIntake.peek()` says whether messages wait.
- Native: a data listener taken off a `PassThrough` before another is put on can lose bytes; the hand-over must be one synchronous step.
- ACP: `AcpAgentSession` marks the run idle in `settle` as soon as `AcpTurnPrompts.isOver`; a message still being decided by Grok must keep `isOver` false.
- Grok's cancel order with a waiting message: `steer_settled queued_for_next_turn` -> `turn_completed cancelled` -> `queue/changed` running `remote-turn-…` -> the prompt's answer. `onPromptRunning` already cancels the next prompt of a turn that is being stopped.
- `startedByAgent` is read from the prompt id (`identity`): any prefixed id counts as the agent's own prompt, so `remote-turn-…` would today open a turn of Grok's own with the user's text as a notice. Corrected in SR-005: Grok's own wakes are announced with the same prefix, so the start does not tell them apart.

## The Message Box While An Agent Works (SR-007)

- Reproduced by API/E2E in the desktop app: Enter with typed text stopped the run and its command; the text stayed (`evidence/api-e2e/J-CL/J-CL-composer-while-running.md`).
- Cause, read in the code: `autobyteus-web/services/runSubmission/agentPrimaryAction.ts` answers `interrupt` for every Running run, before it looks at the draft. `AgentUserInputTextArea.vue` (Enter and the button), `activeContextStore.send` and `ChatComposer.vue` use this answer. The rule dates from `b1e96b73f0` (2026-08-02).
- The box of an open run is `AgentUserInputForm` in `AgentEventMonitor.vue` only; its styles name the phone's `/mobile` root, so the phone uses the same box.
- The view is ready for it: `pendingTray.ts` shows an own send that is not yet in a turn.
- Precedent: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts`, `stopMode`: Stop only while the box is empty (autobyteus-789, 2026-12-12). Ryan asked there for Stop on the send button; the designer named "typing turns it back into Send" to him; he let the Solution Designer's check stand as his approval.
- My mistake: UC-001 took it as given that a user can send to a working agent. I had traced the path from the server's input queue on, not from the user's keyboard.

### What happens after a send to a running agent (SR-010, read in the code)

- One rule decides the button and Enter for every kind of run; `activeContextStore.send` and `interruptGeneration` ask it again. `interruptGeneration` asks it with `hasSendableDraft`, so with the new rule it would refuse a Stop for any context that holds a draft.
- The server takes a message for a busy agent at once: `AgentRun.postUserMessage` returns after the queue has it, not after the agent has read it. Its answer is `AGENT_COMMAND_ACK` (standalone, Org) or `MEMBER_INPUT_MESSAGE` (Team; published right after the member's run accepted it, `configured-agent-execution-handle.ts` L169 to 171).
- "Sending" (`AgentContext.submissionPending`) ends differently: a standalone run's ACK ends it (`agentStreamMessageProjector.ts` L132). For Team and Org members nothing does but the next `AGENT_STATUS` (`agentRuntimeStatusState.ts` L57; `acceptLocalSubmission` leaves it alone, `localUserSubmission.ts` L139). The server sends a status only when it changed (`agent-stream-sequence.ts` L99). A member that is already Running may send none until its turn ends, so a second message would be blocked all that time.
- A send that fails for another reason than the connection (for example an attachment that cannot be stored) sets the run to `Error` and clears its waiting messages and task count (`agentRunStore.ts` `failedStatus`; `agentTeamRunStore.ts`, its catch). Until now a send never met a running agent. With one, the app would show Error and no Stop while the agent works on.
- A refused send takes two ways (AR-009, SR-011). Team and Org: the send's promise rejects, then `failLocalSubmission`; every refusal of the node arrives with a code that `teamSendAdmission.ts` knows (`agent-team-stream-handler.ts` L228 to 246). Standalone and peer: the promise resolves and the projector shows the `AGENT_COMMAND_ACK` with `handleError`, which ends open tool cards. The node refuses for example when a delegated run's Task is closed or its record cannot be read (`closed-task-fence.ts`).
- The node does not refuse a second message while one is in progress: `AgentRunCommandRegistry.begin` stops only the same message ID. The code `RUN_COMMAND_IN_PROGRESS` lives on in a web test only.
- Every kind of send goes through `beginLocalUserSubmission` except a peer node's run, which keeps the draft until its node answers.
- Attachments reach all four runtimes by the paths any other client's message uses today; nothing to change.
- `origin/personal` @ fetched 2026-12-25 changed only `activeContextStore.ts` of these files, in another part.
- Seen, not part of this: neither message box ignores the Enter that confirms an input method's choice (`isComposing`), FU-013.

### Stop with a waiting message on Antigravity (SR-012, CR-003; read in the code)

- `AgyAgentRunBackend.interrupt` (L138) stops the program and sets `active` and `processAlive` to false; nothing sets them back. The queue belongs to the `AgentRun`, whose backend that is. After the turn's end `claimNextInput` offers the next message, `dispatchUserInput` (L111) refuses it, and `applyDispatchResult` ends it as failed.
- The next message after a Stop works today only through a new `AgentRun`: the registry retires the old one (`agent_execution.md`, "Previous Runtime Release Before Restore"), and the factory opens the same conversation again (`--conversation <id>`). So opening the conversation again right after the old program has ended is proven, with the scripted and the real CLI (`agy-interrupt-resend-transport`, `agy-runtime-stop-recovery-live`).
- Other runtimes reopen their program inside a living run: Claude (`ClaudeSession.takeAccount`: "a later one stays on the run's own account") and ACP (`acp-session-launcher.ts` L125: "A reopen inside the live run stays on the run's own account"). `RuntimeAccounts.launchFor(kind, accountId)` exists for that.
- Order at Stop: the backend delivers `TURN_INTERRUPTED` and only then clears `turnId` (L143 to 146). The delivery itself makes the run offer the next message. For a normal end `handleMessage` clears it first (L231 to 235).
- The offer comes while the old program may still be stopping (up to 5 s; `AgyStreamProcess.stopExact`).
- `AgyBackgroundTaskMonitor.stopAll` makes the monitor inert for good; after a reopened program it would report no task any more.
- `AgyStreamEventConverter` can stay: `startTurn` clears the turn's state, and its `checkpoints` belong to the conversation, whose step numbers go on.
- A waiting message moved to a new `AgentRun` instead would need its observer, its place and its dedupe record moved too, by two owners (the standalone lifecycle and the configured agent handle).
- The same loss exists when the program dies by itself: `handleClose` ends the run. ACP the same. FU-017.

### The number of calls of a Grok 2 turn that took a message (SR-015, CR-006; run on real Grok 2.0.25)

- `probes/grok-call-count.mjs`: real CLI, empty home, scripted local model that gives every call 20 output tokens, so a total shows how many calls it holds. 19 cases, `evidence/grok-call-count.log`.
- Cause: Grok's `modelCalls` (and `numTurns`) counts tool rounds plus the last one. When a message arrives after a finished answer, Grok calls the model again inside the same round. Its tokens are in the total, the call is not. It happens while Grok writes and while it thinks before its answer; not during a command or before a tool call.
- `response_completed` is no help: Grok 2 sends it with zeros, and only for responses that call a tool.
- Stop: tokens and count leave out the call that was cut off. After Stop, a finished added call is still missing (`stop-after-taken-and-tool`: true 2, named 1).
- An error: `usage` is there, without the failed call, and marked `usageIsIncomplete`. After Stop that mark is missing, so the stop reason is the signal for both.
- A message that missed its turn: `turn_completed` of its prompt (`remote-turn-...`) has no `usage`, and no other frame has it. Grok's own wakes, which end with their real name, have it.
- The real-model recordings agree: 28,393 tokens named as 1 call (`grok-edge-late.log`), while every other recorded turn has 12,000 to 22,000 per named call.
- Before this ticket the message was sent as a prompt of its own and counted right, so this is the ticket's own effect.

- Correction (SR-016, found by the implementer, IR-009): for a stopped or failed prompt `modelCalls` is the number of tool rounds, at least 1. None of my stopped or failed cases had both a tool call and an added call that was cut off, so the rule looked right; with both it was one call short. Eight more orders: `evidence/IMP-76-grok-stopped-turn-counts.log`. Two more by me, Stop during a command that follows the message: true 2 named 1, true 3 named 2.

## Requirement Implications

Claude, Grok 2 and AutoByteus need the same rule (wait 3 s, move, repeat until read) with a different mechanism each. The text for the agent matters as much as the move.

## Notes For Architecture Design

See `design-spec.md`.
