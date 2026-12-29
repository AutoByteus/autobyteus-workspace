# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-016`
- Approved requirements baseline: `requirements-doc.md` at `SR-015` (which adds REQ-012 and AC-017, DEC-016 and DEC-017, approved by the Solution Designer within the direction, Ryan informed 2026-12-25; since `SR-010`: wording of AC-015, and REQ-008, REQ-010 and AC-016 for Stop on Antigravity, approved by the Solution Designer within the direction, DEC-013, Ryan informed 2026-12-25): `SR-003`, approved by the Solution Designer within the direction (user informed, 2026-12-24), and the message box (UC-016, REQ-011, AC-015), approved by Ryan (2026-12-25, DEC-009)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation-notes path: `investigation-notes.md` (this folder)
- Authorities read (2026-12-24): `references/design-principles.md`, `references/project-documents.md`, repository `DESIGN.md`; `references/design-examples.md` Example 12, Cases 5 to 9
- Project design-principle conflicts: none

Paths: `W/` = `autobyteus-web/`, `S/` = `autobyteus-server-ts/src/`, `B/` = `S/agent-execution/backends/`, `T/` = `autobyteus-ts/src/`.

## Current-State Read

`AgentRun` has one queue for all senders. It gives a message to the running turn when the backend supports that. What happens next is the runtime's: Claude's CLI and the AutoByteus turn keep it until the running tool ends; for Grok the backend does not even try during a normal turn; Codex takes it at once. Two things are missing. Behind the backends nobody ends the waiting for a running shell command, and nobody tells the agent about it. In the queue, one dispatch is open at a time; for AutoByteus it stays open until the turn takes the message, so a second message does not even reach the turn (ARCH-REV-001, AR-001). The other backends answer as soon as the runtime has the message.

In the app the user cannot send to a working agent at all: `W/services/runSubmission/agentPrimaryAction.ts` answers Stop for every running agent before it looks at the draft, for the button and for Enter. The code behind a send was written for an agent that is not working: it waits for the status to change (SR-007, SR-010).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: three runtimes in two packages, about 29 source files, 8 of them new, plus tests and docs; with `SR-010` and `SR-011` seven source files of the web app, and with `SR-012` three of the Antigravity backend. That part alone would be small and of low risk. `SR-015` adds four small changes in the shared ACP session and Grok's profile.
- Architectural risk: `High`
- Risk rationale: concurrency and lifecycle change. Several messages wait in one turn, a command outlives its call, a turn stays open for a message Grok has not decided on, and external CLI contracts are used that are partly not public.
- Escalation trigger: a further change in `agent-run-input-admission-state.ts` beyond the one state described here; a persisted shape; output loss at the hand-over; a Grok turn that does not end.

## Architecture Investigation Evidence

| Source / Probe | Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Claude hooks probe | `evidence/claude-hooks-*.log` | Move by id, own text, exact time, next command held back | Claude part as a whole | Full app (RSK-002) |
| Grok probes | `evidence/grok-both.log`, `grok-edge-*.log` | Interjection, move, settlement | ACP turn rules | Grok updates (RSK-001) |
| Grok's prompt names | `evidence/grok-names-*.log` (real Grok 2.0.25, scripted model), `IMP-DI1-grok-remote-turn-ids.log` | Grok announces every prompt it starts itself as `remote-turn-<uuid>`. Its own wake gets its real name afterwards, in its note, its output and its end. A resent message keeps `remote-turn-` to the end, also when it fails, and gets no note. An empty wake also ends as `remote-turn-`, without output. A wake can run before a resent message | DS-007: decide at the end, not at the start | None known for 2.0.25; RSK-001 for updates |
| Grok's number of calls (SR-015) | `probes/grok-call-count.mjs`, `grok-call-count-rule.py`, `evidence/grok-call-count.log` (real Grok 2.0.25, scripted model, 19 cases) | `turn_completed.usage` has the tokens of every finished call, but `modelCalls` counts one per tool round. A call that a message brings after a finished answer is not in it: short in 10 of 22 prompts. No frame announces that call. What shows it is the order: `steer_settled` "delivered" with answer text, and no new tool call, before it. After Stop, or when a call fails, that last call is in neither the tokens nor the count, and `modelCalls` is the number of tool rounds, at least 1 (SR-016; `evidence/IMP-76-grok-stopped-turn-counts.log`, 8 more cases, and two in `grok-call-count.log`) | DS-013 | A later Grok could count it itself; see Risks |
| Native group probe | `evidence/native-group.log` | End still reported after the call; group kill | Native part | WSL not probed: same anchor protocol, its anchor also ignores TERM |
| `B/acp/session/acp-agent-session.ts` L384 ff, `acp-turn-prompts.ts` | code | Stop cancels the turn's next prompt; `isOver` decides the end | Stop needs no new path | none |
| Reviewer's Grok probes | `evidence/review-grok-*.log` | Two messages settle and run one by one; a moved command survives Stop | DS-002, DS-007 | none |
| `S/agent-execution/input/agent-run-input-admission-state.ts` `claimNext`, `S/agent-execution/domain/agent-run.ts` `startInputDispatch` | code | One claim and one dispatch at a time; `T/agent/turn-input-intake.ts` takes any number of offers, in order | The new state sits in the admission | none |
| `scripts/module-cycles/check.mjs` (reviewer's stubbed run) | ARCH-REV-001, AR-005 | The terminal layer importing the turn's contract adds a folder cycle; without it none | `onMovable` in the terminal layer | The implementer runs it on the real code |
| `T/agent/loop/llm-phase.ts` L234 | code | Waiting messages are taken only here | Where "the messages were read" is known | none |

## Intended Change

One rule: when a message has waited 3 seconds unread, the running shell commands are moved to the background; tried again every second until the message is read. Each runtime supplies its own way to move them and to say that the message was read. The agent gets one text about the command, from one owner.

In the app, the message box sends to a working agent as soon as there is something to send, and offers Stop when there is not. Enter only ever sends.

On Antigravity, Stop ends the turn and its program, but no longer the run. The run keeps its queue, and its next turn opens the same conversation in a new program.

A Grok 2 turn that took messages is counted with the calls these messages brought after a finished answer, because Grok leaves them out of its number. The shared price rule stays as it is and gets the true number.

## Change Scope (Mandatory)

- In scope: UC-001 to 005, 007 to 009, 012 to 014, 016 (changed). Areas: the run's input admission (one state), a shared watch, the Claude session, the shared ACP session with Grok's profile, the native turn and terminal layer, docs and glossary; for UC-016 the message box's rule, its Enter key and the local state of a send in `W/`.
- Derived consumers: `BackgroundTaskStart` gains one optional field; readers are the background task notice (uses it) and the native task reporter (does not need it). `prompt_running` stays as it is. `prompt_completed` gains `mayBeResentMessage`; reader is `AcpTurnPrompts` through the ACP session, producer the Grok signals. `AgentRunBackend.dispatchUserInput` may answer `{ settled }`; its only caller is `AgentRun`, its only producer the AutoByteus backend. `model_calls_in_total` (SR-015) keeps its meaning, "the calls this total stands for", and its readers stay as they are: the price step (`token-cost-calculator.ts`) and `modelCallsOf` (statistics). `raw_usage_json` keeps Grok's own report. `AcpSessionEffectContext` gains `callsAfterAnswer`; its only reader is Grok's usage builder, and DeepSeek Harness's profile ignores it.
- Deliberately left alone: the queue's order, reservations and rules for a refused message; Codex; how a message reaches a working Antigravity agent (it waits; only what Stop does changes, SR-012), and what happens when a program dies by itself (FU-017); DeepSeek Harness (keeps the shared path without the new profile hook); the `run_bash` tool description and all system prompts (the result tells the agent, when it matters); the rest of the web app (shows results and tasks as given; the waiting-message tray already shows a message until its turn takes it); the New chat box, whose target never runs; the words on the button ("Stop generation", "Send message"); the chat of applications, which already works this way; pending approvals; `DESIGN.md`, `TESTING.md`, `RELEASE.md`. Also (SR-015): the price calculator, the usage records and their projections, and Grok 1, whose calls are reported one by one.
- Follow-ups: FU-001, FU-002, FU-003, FU-013, FU-014, FU-017.

## Terminology

- **Unread message:** a message handed to the running turn that the model has not taken yet.
- **Move to the background:** the call that waits for a command returns; the command keeps running and is a background task from then on. (Not "release": that word is taken.)
- **Waits in the turn:** a message AutoByteus has offered to its running turn; whether the turn takes it is known later.
- **Held back:** the agent's next command of the same step is answered with "not started".

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, 002, 003 | Changed | `AgentRun` queue -> backend append -> runtime holds it until the command ends | the same -> watch -> move -> the runtime takes the message | DS-001 (Claude), DS-002 (Grok), DS-003 (AutoByteus) |
| UC-004 | Changed | - | the moved task's end -> the runtime's existing end report | DS-004 |
| UC-005 | Changed | - | the agent runs the stop command from the text | DS-004 |
| UC-006 | Passing through | the command returns first | the watch is not due yet; nothing is moved | DS-001 to 003 |
| UC-007 | Changed | the next command starts | held back until the message is read (Claude, AutoByteus) | DS-005 |
| UC-008 | Changed | - | every open shell call is moved | DS-002 |
| UC-009 | Changed | Stop | the watch is cleared first, then today's Stop | DS-006 |
| UC-010 | Passing through | no append | unchanged | - |
| UC-009, 010 on Antigravity (SR-012) | Changed | Stop -> program and run end -> the waiting message is refused and lost | Stop -> program ends, run stays -> the queue offers the message -> the conversation opens in a new program -> next turn | DS-012 |
| UC-011 | Passing through | held | the watch finds no shell command to move and tries on; the message is read when the tool ends | DS-001 to 003 |
| UC-012 | Changed | Grok: waits for the turn's end | joins the turn; a miss runs as the turn's next prompt | DS-002, DS-007 |
| UC-001, 012 on Grok 2, usage (SR-015) | Changed | the message was a prompt of its own, counted by Grok -> since this ticket Grok's total of the prompt that took it, one call short | Grok's total + the calls after a finished answer -> usage record -> price step and statistics | DS-013 |
| UC-013 | Changed | FIFO; on AutoByteus the second message is offered only after the first was taken | the same order; on AutoByteus every message is offered at once, so one request boundary takes them all; each message is watched | DS-001 to 003, DS-009 |
| UC-014 | Changed | - | task registry / process manager -> `BACKGROUND_TASK_UPDATED` | DS-004 |
| UC-016 | Changed | Enter or the button -> `resolveAgentPrimaryAction` -> Stop | Enter or the button -> Send -> the run's own send -> the server's queue -> UC-001, 010 or 012 | DS-010, DS-011 |
| UC-015 | Passing through | own prompt after the turn | the join is declined in an input turn; unchanged in a turn Grok started | DS-002 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/claude-hooks.mjs`, `grok-busy.mjs`, `grok-edge.mjs`, `native-group.mjs` | Working sequence per runtime | REQ-001 to 008 | Reference for exact calls and frames | Evidence only |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`: the one-dispatch rule of the input admission also covers the time a message waits inside a turn; two files are at their size limit
- Structural triggers:
  - Same policy in several places (3 s, retry, until read): fires; one owner, `UnreadMessageWatch`.
  - Same text in two packages: fires; one owner in `T/tools/terminal/`.
  - File size: `B/claude/session/claude-session.ts` has 499 non-empty lines (limit 500): fires; the new concern gets its own file, and the check of the CLI's `cancel_queued` capability moves to `ClaudeSessionProcess`, which already owns `capabilities`.
  - A flag growing a third meaning (`startedByAgent`): does not fire. Grok does not say at the start which kind it is, so there is no third kind to name there (SR-005).
  - File size: `S/agent-execution/input/agent-run-input-admission-state.ts` has 486: fires; the entry's types and its view for the window move to `agent-run-input-entry.ts` first. `S/agent-execution/domain/agent-run.ts` has 481 and must stay at or below 500.
  - Two paths for one capability (standalone, Team, Org and peer sends): fires. When "sending" ends for a working agent gets one place, `acceptLocalSubmission`; so does what a failed send does to the shown status, `failLocalSubmission`. How a failed or refused send is shown gets one place too, `showFailedSend` (SR-011).
  - New port or registry: ruled out. The watch gets one function; no process-wide state.
- Deliberate deviations: none
- Root cause classification: `Missing Invariant` (an unread message must not wait for a shell command)
- Refactor needed now: `Yes`, the three small ones above
- Evidence: investigation notes, "Relevant Codebase And Technical Facts"
- Intentional deferrals and residual risk: FU-001 (other long tools)

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section
- Shown to the user: the text in the approval message of 2026-12-24; no answer needed

| Record / Message | Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `RunningCommandMoved` (result of a foreground `run_bash`) | tool -> model, tool card | `status: 'running'` | The command still runs | `run_bash` | agent, user |
| | | `pid` | The task's id: the pid of its process group's anchor | | |
| | | `startedAt` | ISO time the command started | | |
| | | `effectiveCwd` | As in every result | | |
| | | `stdout?`, `stderr?` | Output so far | | |
| | | `outputFile` | All output, so far and later | | |
| | | `note` | The text below | | |
| `CommandNotStarted` (result of any `run_bash`) | the same | `status: 'not_started'`, `note` | Held back | `run_bash` | agent, user |
| `BackgroundTaskStart` | process manager -> notice | `stopCommand?` | Set only when `kill <pid>` does not stop the task: `kill -- -<pid>` | process manager | notice builder, note |
| Claude Bash result | hook -> CLI | `updatedToolOutput` | The native result object with our text as `stdout`, without the three background fields | Claude owner | agent, card |
| `AcpSessionEffect` `message_settled` | Grok profile -> ACP session | `messageId`, `outcome: 'taken' \| 'runs_next'` | What became of a message sent into the running turn | Grok signals | ACP session |
| `prompt_completed` | the same | `mayBeResentMessage: boolean` | The prompt ended without a name of the agent's own wakes. True for a resent message, and for a wake that did nothing | Grok signals: the end id starts with `remote-turn-` | ACP session -> `AcpTurnPrompts` |
| `prompt_running` | the same | `notice` | Null for an id that starts with `remote-turn-`: a text there is the user's own message, and a wake's note follows separately | Grok signals | ACP session |
| `AcpSessionEffectContext.callsAfterAnswer` | ACP session -> profile | `count: number` | Model calls that messages brought into the running prompt after a finished answer, each once | `AcpTurnPrompts` | Grok's usage builder |
| | | `toolCalled: boolean` | The running prompt has called a tool (SR-016; was `lastUnfinished`) | | |
| `AgentRunBackendInputWaiting` | backend -> `AgentRun` | `settled: Promise<AgentRunBackendInputDispatchResult>` | The running turn holds the message; the result comes later. Never rejects | AutoByteus backend | `AgentRun` |
| `MovedShellCall` | executor -> process manager | `handle`, `startedAtMs` | The command | executor | process manager |
| | | `outputSoFar: { stdout: Buffer; stderr: Buffer }` | The bytes read until the move, undecoded | | log (as bytes), result (decoded) |
| | | `followOutput(sink: (bytes: Buffer) => void): Promise<FollowedCallEnd>` | Every later byte goes to the sink; the end when the call is over | | process manager |
| `FollowedCallEnd` | the same | `foreground: ForegroundDone \| null`, `completion: CommandCompletion \| null` | How it ended. No output: that went to the sink, so a long command does not fill memory | executor | process manager |
| `CommandRunOutcome` `moved` | process manager -> `run_bash` | `task`, `stdout: string`, `stderr: string` | The task, and the output so far as text for the result only | process manager | `run_bash` |
| `AcpRunningTurnMessages` (profile) | profile -> ACP session | see Interface Boundary Mapping | How this agent takes a message into a running turn | Grok profile | ACP session |

Texts (one owner, `T/tools/terminal/running-command-notes.ts`):

- Moved: `This command is still running in the background ({task}, started {HH:MM:SS} UTC, {4m 12s} ago). Its output: {file}. A new message has arrived for you, so you no longer wait for the command. Read the message, then decide: let the command finish (you are told when it ends), or stop it with {stop} and run it again. Do not start another command that uses the same files while it runs.`
  `{task}` and `{stop}`: Claude `task {id}` and `TaskStop (task_id {id})`; AutoByteus `pid {pid}` and `` `kill -- -{pid}` ``.
- Held back: `Not started: a new message has arrived for you, and your previous command is still running in the background. Read the message first, then start this command if you still need it.`

- Identities: a message is known to the watch by the id the runtime uses for it (Claude: the message uuid; ACP: the id we create; native: one per append). A moved command is a background task with one id for its life.
- Invariants: a command is moved at most once; it ends exactly once in the background view; a message is read, refused or cancelled exactly once; the log holds every output byte of the command once, unchanged by the move.
- Example (AutoByteus): `{"status":"running","pid":8123,"startedAt":"2026-12-24T14:02:31.120Z","effectiveCwd":"/w","stdout":"tick 1\n","outputFile":"/tmp/…/call-…-8123.log","note":"This command is still running …"}`

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | The agent decides | `note`, `outputFile` | - | Yes |
| UC-004 | End report | `BackgroundTaskEnd` | - | Yes |
| UC-005 | Stop | `note`; later, after a compaction, the notice's "Still running" line | - | `No` at first: that line gave only the pid, and `kill <pid>` does nothing for a moved command. Added `stopCommand` |
| UC-004 | The log of a moved command | `outputSoFar`, `followOutput` | log | `No` at first with text (AR-004): a character cut by the move was damaged. The log now gets bytes |
| UC-007 | Next command | `not_started` | - | Yes |
| UC-009 | Stop with a waiting message on Grok | `message_settled: runs_next`, `mayBeResentMessage` | - | Yes |
| UC-012 | Miss | the same | - | `No` until SR-005: the start was to say `resent_message`, but Grok's own wakes start with the same name (IMP-DI1). Now the turn waits for an expected message and decides at the prompt's end |
| UC-012 | A wake of Grok's own runs before the resent message | the wake's end carries its real name | - | Yes: it runs in this turn and is not counted (`grok-names-goal-end.log`) |
| UC-012 | The resent prompt fails | the prompt's own end signal | - | Yes: it is the only report of that failure (AR-002) |
| UC-013 | Two messages wait in one turn | `settled`, one per message | entry state | Yes |
| UC-012 | Usage of a prompt that took a message (SR-015) | `usage.modelCalls`, `stop_reason`, `callsAfterAnswer` | `model_calls_in_total` | `No` before: Grok's number alone was written, so the price step read twice the tokens per call |

- Checks against real dependencies: the Claude object and the Grok frames are recorded in `evidence/`; `kill -- -<pid>` in `native-group.log`.

## Persisted Data / State Transition Decision

- Decision: `Not Affected`. Nothing stored changes its shape; tool results are stored as returned.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 003, 006, 011, 013 | - | Message for a busy Claude agent | The model takes it | `ClaudeSession` | Claude |
| DS-002 | Primary End-to-End | UC-001, 002, 003, 006, 008, 011 to 013, 015 | - | Message for a busy Grok agent | The model takes it | `AcpAgentSession` | Grok |
| DS-003 | Primary End-to-End | UC-001, 002, 003, 006, 011, 013 | - | Message for a busy AutoByteus agent | The model takes it | `AgentTurn` | Native |
| DS-004 | Return-Event | UC-004, 005, 014 | DS-001, DS-003 at "command moved" | Moved command | End told to the agent, panel updated | Claude registry / `BackgroundProcessManager` | The command's later life |
| DS-005 | Bounded Local | UC-007 | DS-001, DS-003 at "command moved" | Next command of the step | Held back or started | `ClaudeCommandBackgrounding` / `TurnForegroundCommands` | No second command beside the first |
| DS-006 | Primary End-to-End | UC-009 | - | Stop | Turn interrupted | the runtime's session or turn | Nothing is moved while stopping |
| DS-007 | Bounded Local | UC-009, 012 | DS-002 at "message settled" | Grok did not take it in time | The same turn ends once | `AcpTurnPrompts` | Turn membership |
| DS-008 | Bounded Local | all changed | DS-001 to 003 at "message waits" | First unread message | All read, or cleared | `UnreadMessageWatch` | The 3-second rule |
| DS-009 | Bounded Local | UC-009, 013 | DS-003 at "offer" | A message is offered to the turn | Taken, queued again, cancelled or failed | `AgentRunInputAdmissionState` | Several messages wait in one turn |
| DS-010 | Primary End-to-End | UC-016 | - | The user presses Enter with text, the agent works | The message is in the run's queue (DS-001 to 003 go on) and the box is ready again | `AgentUserInputTextArea` with `resolveAgentPrimaryAction` | The user's way in |
| DS-011 | Bounded Local | UC-016 | DS-010 at "local submission" | A send begins | "Sending" has ended | `localUserSubmission` | The next message, and Stop, must be possible at once |
| DS-012 | Primary End-to-End | UC-009, 010 (Antigravity) | - | The user presses Stop while a message waits | The message is the next turn of the same run | `AgentRun` (queue), `AgyAgentRunBackend` (program) | Nothing may be lost between two programs |
| DS-013 | Return/Event | UC-001, 012 (Grok 2) | DS-002 at "message settled" | A message is taken into a prompt | The usage record of that prompt | `AcpTurnPrompts` (what happened), `grok-build-usage.ts` (what Grok's number leaves out) | The price step divides by this number |

**Area:** the files in the Target File Mapping.

## Primary Execution Spine(s)

- DS-001: `AgentRun queue -> ClaudeAgentRunBackend -> ClaudeSession.submitInput -> CLI -> frame "queued" -> ClaudeCommandBackgrounding -> UnreadMessageWatch (3 s) -> ClaudeSessionProcess.moveCommandToBackground(tool call id) -> CLI -> PostToolUse hook: our text -> model takes the message -> frame "started"`
- DS-002: `AgentRun queue -> AcpAgentRunBackend -> AcpAgentSession.joinTurn -> AcpRunningTurnDelivery (interject) -> UnreadMessageWatch (3 s) -> background request per open shell call -> Grok takes the message -> message_settled "taken"`
- DS-003: `AgentRun queue -> AutoByteusAgentRunBackend.appendToActiveTurn (offer + UnreadMessageWatch) -> waits in the turn; AgentRun offers the next message -> Agent.moveRunningCommandsToBackground(turnId) -> TurnForegroundCommands -> ShellCommandExecutor returns early -> BackgroundProcessManager registers the task -> run_bash result with our text -> LlmPhase takes the messages`
- DS-006: `Stop -> session/turn -> watch cleared -> today's interrupt`
- DS-010: `Enter or button -> AgentUserInputTextArea -> resolveAgentPrimaryAction ("send") -> activeContextStore.send -> the run kind's send (standalone, Team member, Org member, peer) -> local submission (shown in the tray, box emptied) -> SEND_MESSAGE -> server accepts into the run's queue -> "sending" ends -> DS-001 to 003`

## Return Or Event Spine(s)

- DS-004 Claude (`DS-001 at command moved`): `task_updated / task_notification -> ClaudeBackgroundTaskRegistry -> BACKGROUND_TASK_UPDATED`; the CLI tells the agent itself.
- DS-004 native (`DS-003 at command moved`): `command ends -> executor's rest of the call -> BackgroundProcessManager.recordEnd -> reporter (panel) and BackgroundTaskNoticeService or the next run_bash result`.

## Bounded Local / Internal Spines

- DS-008, parent `UnreadMessageWatch`, attached at DS-001 to 003 "message waits": `messageWaiting(id) -> timer at arrival + 3 s -> move() -> still unread? -> again 1 s after that try ended -> messageRead(id) / clear()`. A try never overlaps the previous one. After the first message is read, a second one is due 3 s after its own arrival, and no earlier than 1 s after the last try.
- DS-005: `command moved for an unread message -> next command asks -> held back while messages are unread -> messages taken -> normal again`.
- DS-007, parent `AcpAgentSession`, attached at DS-002 "message settled": `sent (turn stays open) -> taken: nothing more | runs_next: the turn waits for that prompt -> it runs in this turn -> its end ends the turn, with its failure if it has one`. The end signal of the prompt itself decides, because a resent message has no request of its own that could report it. Which prompt was the message is known at its end: until then a wake of Grok's own looks the same.
- DS-009, parent `AgentRunInputAdmissionState`, attached at DS-003 "offer": `claimed -> waiting_in_turn (the claim is free, so the next message is claimed and offered) -> taken: forwarded into the turn | refused: queued again at its place, never into this turn | refused during a root shutdown: cancelled | the runtime failed: failed`.
- DS-011, parent `localUserSubmission`, attached at DS-010 "local submission": `begin: sending -> accepted, the agent is Running: sending ends here | accepted, not Running: the status that follows ends it, as today | not delivered: draft back, notice | failed: error shown (showFailedSend); the status becomes Error only when the agent is not Running | refused by the node, standalone or peer: AGENT_COMMAND_ACK -> projector -> "sending" ends, status as the answer says -> showFailedSend`. The turn's cards and its block are never touched by a send that failed. A status that comes earlier ends "sending" too, as today.
- DS-012: `Stop -> AgentRun.interrupt -> AgyAgentRunBackend.interrupt -> turn closed first, then TURN_INTERRUPTED delivered; the old program is stopping -> claimNextInput -> start_turn -> backend waits until the old program has ended -> opener starts a program on the same conversation -> TURN_STARTED -> the message is written to it`
- DS-013: `answer text (agent_message_chunk) -> message_settled "taken" -> AcpTurnPrompts: one more call after an answer; a new tool call is noted too -> turn_completed with usage -> effectContext.callsAfterAnswer -> buildGrokBuildTurnUsagePayload: modelCalls + count, minus one when the prompt was cancelled or failed without a tool call -> model_calls_in_total -> usage record -> price step, statistics`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The CLI says with a frame that the message waits. After 3 s the running shell command of the main agent is moved by its tool call id. The hook on the command's result puts our text in place of the CLI's, which would blame the user. The CLI hands the message over in the same turn | Message, turn, command | `ClaudeSession` | Watch, note text |
| DS-002 | The message goes to Grok as an interjection, not a prompt, so it belongs to the running turn. After 3 s each open shell call gets a background request. Grok reports what became of the message | Message, turn, prompt | `AcpAgentSession` | Watch, Grok's method names (profile) |
| DS-003 | Every message is offered to the turn as it comes, and waits there. After 3 s the backend asks the agent to move the turn's running command. The call returns with output so far; the command stays owned by the agent's process manager. The next model request takes all waiting messages, in order | Message, turn, command | `AgentTurn` | Watch, output log, note text |
| DS-004 | From the move on it is an ordinary background task | Background task | registry / manager | Panel, notices |
| DS-009 | The admission lets a message that waits in the turn step aside, so it no longer blocks the next one. Its result is applied later by the same rules as today | Message, turn | `AgentRunInputAdmissionState` | The input's row and notice |
| DS-006 | Stop first clears the watch, so nothing is moved while the turn ends. A moved command is no longer part of the turn | Turn | session / turn | - |
| DS-010 | The box asks one rule what its button does. With something to send the answer is now Send, whether the agent works or not. The send itself is the one every run kind already has | Draft, message | `AgentUserInputTextArea` | Local submission, tray |
| DS-012 | A Stop takes the program away, not the run. The run offers its next message as on every runtime; the backend sees it has no program, waits for the old one to be gone, opens the conversation again and starts the turn | Turn, program | `AgentRun`, `AgyAgentRunBackend` | Account, relay, background tasks, tool session |
| DS-013 | While a prompt runs, the session remembers whether the last thing the agent did was to write answer text or to call a tool. A message taken right after answer text makes the agent call its model once more. Grok's total has the tokens of that call but not the call, so Grok's usage builder adds it. When the prompt is stopped or fails, the last call has no tokens in the total. Grok then names only its tool rounds, at least 1, so each answer finished before a message is missing, except in a prompt without a tool call, where the 1 stands for the first of them | Prompt, message, model call | `AcpTurnPrompts`, `grok-build-usage.ts` | Price step, statistics |

## Spine Actors / Main-Line Nodes

`AgentRun` queue, the runtime backends, `ClaudeSession`, `AcpAgentSession`, `AgentTurn`, `ShellCommandExecutor`, `BackgroundProcessManager`, `LlmPhase`.

## Ownership Map

```text
AgentRunInputAdmissionState (S/agent-execution/input/; existing, modified)
- Now:   Decides: the order, and that one claim is open until its result is known
- After: also Decides: that a message waiting in the turn no longer holds the claim; what its late result means
- Holds: the entry state `waiting_in_turn` (its turn is the entry's associatedTurnId)
- Rules: claimNext skips entries that wait in the active turn, as it skips forwarded ones. An entry that waits in any
  other turn stops the walk, so a later message never overtakes it. A terminal or failure of the turn is remembered on
  waiting entries as on the claim, and applied only after `taken`
- Does not own: when a message is taken (AgentTurn), timing (watch)

AgentRun (S/agent-execution/domain/agent-run.ts; existing, modified)
- After: on `{ settled }` it hands the entry to `waiting_in_turn`, ends the dispatch and drains; when `settled` answers it
  runs the same settlement as for any dispatch (notice, row, admission, published state) and drains again.
  `claimNextInput` returns null while a dispatch runs: one place for that check
- Does not own: which entry may be claimed

UnreadMessageWatch (B/shared/unread-message-watch.ts; planned)
- Decides: when running commands are moved (3 000 ms after a message's arrival, then every 1 000 ms), and when to stop trying
- Holds or writes: unread message ids with their arrival; one unref'd timer; the running try
- Creates / Starts: its timer
- Publishes to: the `moveRunningCommands` function it was given
- Used by: DS-008
- Does not own: what a running command is, how it is moved, what the agent is told

ClaudeCommandBackgrounding (B/claude/session/claude-command-backgrounding.ts; planned)
- Decides: which commands are moved (foreground shell commands of the main agent), whether the next Bash call is held back, that a CLI that refuses moving is not asked again by this process
- Holds or writes: "a command was moved for an unread message": set in the PostToolUse hook, so before the CLI can ask for
  the next command; cleared when no message is unread any more, at Stop and at the turn's end
- Creates: its UnreadMessageWatch; the two Bash hooks
- Starts: moves, through the function it was given
- Publishes to: ClaudeBackgroundTaskRegistry (the command's real start)
- Used by: DS-001, DS-005, DS-006
- Does not own: message uuids (ClaudeTurnTracker), the task view (registry), the text (running-command-notes)

ClaudeBackgroundTaskRegistry (existing, modified)
- Now:   Decides: the task view. startedAt = first background frame
- After: also Holds: foreground shell commands {taskId, toolUseId} from task_started until background, end or clear; startedAt = the recorded command start when known
- Does not own: when to move

ClaudeTurnTracker (existing, modified)
- After: `isOpenInput(uuid)` replaces `isSendCancelled(uuid)` (its exact opposite, one method)

ClaudeSessionProcess (existing, modified)
- After: `moveCommandToBackground(toolUseId)`; also decides the warning about a CLI without `cancel_queued` (moved from ClaudeSession)

AcpRunningTurnDelivery (B/acp/session/acp-running-turn-delivery.ts; planned)
- Decides: the id of a message sent into the running turn; which open tool calls are asked to go on in the background
- Holds or writes: the profile's `AcpRunningTurnMessages` for this process, or null
- Creates: its UnreadMessageWatch
- Starts: the deliver and move requests on the connection
- Publishes to: nothing; AcpAgentSession calls it and gets the request's outcome
- Used by: DS-002, DS-006
- Does not own: which turn a message belongs to (AcpTurnPrompts), method names (profile)

AcpTurnPrompts (existing, modified)
- After: also Holds: messages Grok has not decided on, and how many it will run as prompts; `isOver` is false while either is non-empty
- Decides:
  - A prompt the agent starts while this turn expects a message (undecided, or settled as `runs_next`) runs in this turn.
    Otherwise it is the agent's next turn, as today
  - Every such prompt reports its own end and failure and keeps the turn open until then, as today. This covers a resent
    message, which has no request of its own (AR-002)
  - A prompt that ends with `mayBeResentMessage` uses up one message settled as `runs_next`. When no message is settled
    like that, it uses up none: it was an empty wake. An undecided message is never used up by an end; only its
    settlement decides about it. A wake with its real name uses up none
  - A prompt the agent starts does not use up a waiting client prompt (`waitingToRun`), as today

AcpAgentSession (existing, modified)
- After: `joinTurn` is async and works in both kinds of turn when the agent takes messages into a running turn; `acceptsJoin` says so
- Does not own: timing, methods

GrokBuildSessionProfile and grok-build-running-turn-messages.ts (planned file)
- Decides: that Grok 2 or later takes messages into a running turn (`_meta.agentVersion`), its methods and fields, what a shell command call is

TurnForegroundCommands (T/agent/turn-foreground-commands.ts; planned)
- Decides: whether the turn's next command is held back
- Holds or writes: the running command's move function; "moved for a waiting message"
- Used by: DS-003, DS-005
- Does not own: timing (server watch), the process

ShellCommandExecutor (existing, modified)
- After: a started foreground call can return early with its output so far as bytes; the executor follows the rest of the call to its end by the same rules
- Does not own: the task, its log

BackgroundProcessManager (existing, modified)
- After: registers a moved command as a task, with its real start, group pid, stopCommand and log
- Does not own: why it was moved, the text

running-command-notes.ts (T/tools/terminal/; planned)
- Decides: the two texts

resolveAgentPrimaryAction (W/services/runSubmission/agentPrimaryAction.ts; existing, modified)
- Now: Running -> Stop, or Stopping while a Stop is pending (L29)
- After: Decides: Running with a pending Stop -> stopping; Running with nothing to send -> interrupt; everything else by today's rules in today's order, so Running with a draft -> send, or disabled while sending or uploading
- Holds or writes, Creates, Starts, Publishes to: none
- Used by: DS-010 (box, store), the New chat box
- Does not own: what a key does; whether a Stop may be sent

AgentUserInputTextArea (W/components/agentInput/; existing, modified)
- After: Decides: Enter sends when the action is `send`, and otherwise does nothing; the button does what it shows
- Does not own: the rule above

activeContextStore (W/stores/; existing, modified)
- After: `interruptGeneration` asks only whether the run is Running; the draft has no say in a Stop
- Does not own: a second press while Stopping (`runInterrupt` refuses it)

localUserSubmission (W/services/runSubmission/; existing, modified)
- After: `acceptLocalSubmission` ends "sending" when the agent is Running, for ordinary and held sends; `failLocalSubmission` applies `failedStatus` only when it is not Running, and shows the failure through `showFailedSend`
- Used by: DS-011; standalone, Team and Org stores
- Does not own: the live status (the run's stream does); how a failed send looks

showFailedSend (W/services/agentStreaming/pendingTray.ts; new function, the code moved out of `failLocalSubmission`)
- Decides: takes the send's entry out of the tray by its identity and puts it at the end of the rows; after it, a finished agent message of its own that holds only the error. With no entry in the tray (a held or a peer send) only the error is added
- Holds or writes: the tray and the rows of the run's state it is given
- Used by: `failLocalSubmission`; the projector's refused `SEND_MESSAGE` answer
- Does not own: the status, "sending", the turn's cards

foldAgentFrame, AGENT_COMMAND_ACK (W/services/agentStreaming/agentStreamMessageProjector.ts; existing, modified)
- Now: a refused send goes to `handleError`, the handler for an error of the run, which ends the turn's open tool cards
- After: a refused send goes to `showFailedSend` with the answer's identity, code, text and time, whatever the status is; `COLLABORATOR_ADD_FAILED` stays silent as today

AgyAgentRunBackend (B/antigravity/backend/; existing, modified, SR-012)
- Decides: whether a turn can start, and that a program is opened first when a Stop has ended the last one
- Holds two facts, each once (SR-013, AR-011). What the run can do: `running`, `stopped`, `opening`, `ended`, instead of `active` and `processAlive`; active is everything but `ended`. And the program it started last, kept in every state until its end is proven; only then may the next one be opened, so there is never more than one. Also that program's account, and the start that has not answered yet
- Stop: asks the program to end, sets `stopped` and closes the turn (turnId none, phase idle), and only then delivers TURN_INTERRUPTED, because the delivery brings the next message. A Stop whose program is not proven gone fails as today; the run is `ended` and keeps that program
- Start of a turn when `stopped`: waits for the program's proven end, opens, and only then publishes TURN_STARTED. If the opening fails, or `ended` came meanwhile, a program that exists is stopped and the run is `ended`. When the user ended the agent (`ended` came meanwhile), the message ends without an error, because nothing failed (TR-001, SR-014). When the opening failed, the message fails with an error. The error names the reason when the opener knows it (not signed in, start refused, conversation gone); any other failure keeps today's fixed text, because it can hold the program's stderr
- A Stop between TURN_STARTED and the writing of the text is no failed start: the run stays `stopped`, that message ends with its turn as today, and those behind it follow
- Terminate: its acceptance is the proof that no program is left; the registry and the member's stop rely on it. In this order: `ended` first, so no start opens a program or publishes a turn any more; then it ends what there is; then it answers
  - `running`: stops the program
  - `stopped`: waits for the same end; if that fails, terminate fails
  - `opening`, or a start that waits: the opener refuses before it spawns (`assertAccepting`, as today), a program that exists is stopped, and terminate waits for the answer of that start itself, so `AgentRun` has settled the message before it closes
  - `ended` with a program not proven gone: asks that program again, as today
- Writes: nothing stored. Publishes to: the run's event listeners
- Used by: DS-012 and every Antigravity turn
- Does not own: the queue; how a program is launched

Antigravity program opener (B/antigravity/backend/agy-agent-run-backend-factory.ts; existing `launch` split)
- Decides: the program's arguments and environment, and that the program that answered is the right one (conversation, agent, model, project, permission mode)
- Creates: `AgyStreamProcess`, handed to the caller before it starts, as `ownProcess` does today
- A first start or a restore asks `accountForConversation`; an opening inside the living run stays on the run's own account (`launchFor(kind, accountId)`), or asks for the relay again when the run uses one
- Used by: the factory's create and restore; the backend, through the function it is given
- Does not own: when to open; the capsule and the tool session, which stay as they are

AgyBackgroundTaskMonitor (B/antigravity/stream/; existing, modified, SR-012)
- After: `stopAll` ends the running tasks and its timer; a task reported later, by the next program, is tracked again. The list keeps the ended ones
```

## Thin Entry Facades / Public Wrappers

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `Agent.moveRunningCommandsToBackground`, `AgentRuntime` same name | `AgentTurn.foregroundCommands` | The server reaches a turn only through `Agent`, as with `appendToActiveTurn`; the runtime checks that the turn is still the active one | Timing |
| `ClaudeSdkStreamingSession.moveCommandToBackground` | SDK query | Adapter for the SDK, as for its other calls | Which command |

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Input row and notice of a message | DS-009 | `AgentRun` | Shown and settled at the late result, keyed by the entry's sequence as today | Exists | - |
| Watch | DS-001 to 003 | the three runtime owners | Timing rule | One number, one retry rule | Three timers that drift apart |
| Note texts | DS-001, 003, 005 | Claude owner, `run_bash` | Wording | The agent decides on it | Two wordings |
| Output log | DS-004 | process manager | The command's output after the call | Exists | - |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why Existing Holders Are Not Right |
| --- | --- | --- | --- | --- | --- |
| Timing of unread messages | `unread`, `waiting`, `retry`, `append` | server, `autobyteus-ts` | Admission state (no timers) | Create New | The queue ends at the hand-over; "unread" starts after it, from runtime facts |
| Several messages waiting in one turn | `claimNext`, `activeClaim`, `offer` | `S/agent-execution/input`, `T/agent` | Admission state (order, refusals); `TurnInputIntake` (offers) | Extend | - |
| Background task record, end, notice | `background`, `task` | both packages | Claude registry; `background-process-manager.ts` | Extend | - |
| Stop of a whole group | `kill`, `TERM` | terminal layer | `scope.stop` (platform), group kill (agent) | Reuse | - |
| Neutral per-agent behavior in ACP | `profile`, `interpretExtNotification` | ACP layer | `AcpAgentSessionProfile` | Extend | - |
| Text to the agent about tasks | `Still running`, `Platform notice` | server, `autobyteus-ts` | `background-task-notice-builder.ts` | Create New | That is a notice's list; this is one command's result. The builder keeps its own wording and reads `stopCommand` |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Everywhere, Per The Glossary? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| The action | move to the background | Yes | Yes | "release" | Not used in code or docs for this |
| The moved command | background task | Yes | Yes; the glossary entry gets this new way to start | Low | Edit `GLOSSARY.md` |
| Message not taken yet | unread message | Yes | New | Low | Used in the watch and docs only |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen, Or Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | 3 s / 1 s rule | Claude, ACP, native backend | One owner | `UnreadMessageWatch` | All three use it |
| 1 | Note texts | `run_bash`, Claude hook | One owner | `running-command-notes.ts` | Server imports it from `autobyteus-ts` |
| 1 | Is this uuid still open? | `isSendCancelled`, a new getter | One owner | `ClaudeTurnTracker.isOpenInput` | Old method replaced |
| 1 | Command start time | registry `now()`, hook `duration_ms` | One owner | Registry holds it; the hook reports it | `recordCommandStart` |
| 1 | Undecided message ids (ACP) | `UnreadMessageWatch`, `AcpTurnPrompts` | Separate owners | Stop clears the watch at once (nothing more is moved), but the turn must stay open until Grok has settled the message. "Move after 5 s" changes only the watch | - |
| 1 | Held-back rule | `ClaudeCommandBackgrounding`, `TurnForegroundCommands` | Separate owners | Claude's is answered from CLI frames inside a CLI hook; the native one from the turn's own intake inside a tool call. They share no state and no caller. A change that touches only one: Claude's CLI starts to hold its queued commands itself; then only `ClaudeCommandBackgrounding` loses its rule | - |
| 1 | A message waiting in an AutoByteus turn | admission entry, `TurnInputIntake` offer, watch id | Separate owners | The entry owns the order across turns and what a refusal means; the offer owns whether the turn took it; the watch only time. The first two exist today | - |
| 1 | How the moved command ended | executor, manager's fallback in `own()` | One owner | The executor's rest of the call; the fallback stays for lost ends, so `own()` is called only after that rest has settled | see Guidance 3 |
| 2 | "Moved" flag on Claude | registry (task is in the background), `ClaudeCommandBackgrounding` | Separate owners | The registry also has tasks the agent put there itself; those hold nothing back | - |
| 3 | nothing new | - | - | - | - |
| 4 (SR-010) | When "sending" ends | ACK in the projector (standalone), `AGENT_STATUS`, nothing (Team and Org member, already Running) | One owner for an accepted send | `acceptLocalSubmission`, which Team and Org sends already call. The projector's line stays: it answers for a standalone send, whose promise resolves on the same ACK | Team and Org gain the missing end |
| 4 (SR-010) | Status after a failed send | `failLocalSubmission(failedStatus)`, the Team store's own call | One owner | `failLocalSubmission`; the Team store passes `failedStatus` | The Team store's `applyOfflineOrTerminalCleanup` call goes |
| 4 (SR-011) | How a send that failed is shown | `failLocalSubmission` (own rows), projector with `handleError` (standalone and peer refusals) | One owner | `showFailedSend` in `pendingTray.ts`, which owns when an own send leaves the tray | The projector's `handleError` call for it goes. `handleError` stays for `ERROR` frames |
| 4 (SR-012) | Open the conversation again after a Stop | The registry's retire and restore into a new `AgentRun`; Claude and ACP reopen inside the run | Inside the run | The backend, as Claude and ACP do. Retire and restore stay for a run that has really ended (failed Stop, crash) | A Stop no longer goes through them |
| 4 (SR-013) | "This program is gone" | `AgyStreamProcess.stop` proves it; the registry and the member's stop take it from `terminate` | One owner | The process proves it; the backend keeps the process until then and is the only one to ask | - |
| 4 (SR-010) | "Stop when nothing is typed" | web box, application chat (`agent-chat-view.ts`) | Separate owners | The SDK's chat is a package of its own, runs in applications and knows no upload, skill tag or "Stopping…". A change that touches one only: showing "Stopping…" | - |

## Ownership Boundaries

The watch knows ids and time only. Runtime owners know commands. The session classes only pass frames, Stop and the turn's end on to their new helper; they do not reach into the watch. The server reaches the native turn only through `Agent`. Grok's names stay in `B/grok/`.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin |
| --- | --- | --- | --- | --- |
| `ClaudeCommandBackgrounding` | watch, hooks, moved flag | `ClaudeSession` | `ClaudeSession` holding the watch | Add a method there |
| `AcpAgentSession` | `AcpRunningTurnDelivery`, `AcpTurnPrompts` | `AcpAgentRunBackend` | The backend sending an extension request | `joinTurn` |
| `AgentRunInputAdmissionState` | entries, claim, `waiting_in_turn` | `AgentRun` | The backend collecting messages itself and handing them over together | `keepWaitingInTurn(claim)` |
| `Agent` | `AgentTurn.foregroundCommands` | `AutoByteusAgentRunBackend` | The backend reading `context.state.activeTurn` to move | `moveRunningCommandsToBackground` |
| `BackgroundProcessManager` | executor, scope, log | `run_bash` | `run_bash` registering tasks | `run` outcome |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `B/claude/session/claude-command-backgrounding.ts` | `B/shared/unread-message-watch.ts`; `claude-background-task-registry.ts`; `autobyteus-ts` (notes) | DS-001, 005 | Allowed |
| `B/acp/session/acp-running-turn-delivery.ts` | `B/shared/unread-message-watch.ts`; `acp-agent-session-profile.ts`; `S/runtime-management/acp/acp-client-connection.ts` | DS-002 | Allowed |
| `B/autobyteus/autobyteus-agent-run-backend.ts` | `B/shared/unread-message-watch.ts` | DS-003 | Allowed |
| `B/shared/unread-message-watch.ts` | any runtime | - | Forbidden (back edge) |
| `B/acp/**`, `S/runtime-management/acp/**` | `B/grok/**`, Grok names | - | Forbidden (existing neutrality test) |
| `B/{claude,autobyteus}/**` | `B/acp/**` | - | Forbidden (existing test) |
| `T/agent/turn-foreground-commands.ts` | `T/tools/foreground-command-control.ts` (type) | DS-003 | Allowed |
| `T/tools/**` | `T/agent/turn-foreground-commands.ts` | - | Forbidden (back edge; tools know only the interface) |
| `T/tools/base-tool.ts`, `T/tools/terminal/tools/run-bash.ts` | `T/tools/foreground-command-control.ts` (type) | DS-003, 005 | Allowed |
| `T/tools/terminal/*.ts`, `T/tools/terminal/command-execution/**` | `T/tools/foreground-command-control.ts`, `T/tools/base-tool.ts` | - | Forbidden: `T/tools/index.ts` exports `T/tools/terminal`, so this closes a folder cycle (AR-005) |
| `S/agent-execution/input/agent-run-input-admission-state.ts` | `S/agent-execution/input/agent-run-input-entry.ts` | DS-009 | Allowed; the entry file takes over the imports of the moved types and imports no other new module |
| `B/antigravity/backend/agy-agent-run-backend-factory.ts` | `S/runtime-management/runtime-accounts/runtime-accounts.ts` (`launchFor`) | DS-012 | Allowed; it reaches that file today through `B/shared/conversation-account.ts` |
| `B/antigravity/backend/agy-agent-run-backend.ts` | `B/antigravity/backend/agy-agent-run-backend-factory.ts` | - | Forbidden (back edge): the factory imports the backend and gives it the opener as a function |
| `W/services/runSubmission/**` | `W/stores/agentTeamRunStore.ts`, `agentRunStore.ts`, `agentOrgContextsStore.ts` | - | Forbidden (back edge). No new import is needed anywhere for UC-016 except `AgentStatus` as a value in `localUserSubmission.ts` |

| Contract | Owner: Path | Files That Import It | Spine And Step |
| --- | --- | --- | --- |
| `ForegroundCommandControl` | `T/tools/foreground-command-control.ts` | `base-tool.ts`, `run-bash.ts`, `turn-foreground-commands.ts` | DS-003, 005 |
| `onMovable` (option of `CommandRunOptions` and `ShellCallOptions`) | `T/tools/terminal/background-process-manager.ts`, `command-execution/shell-command-executor.ts` | none new | DS-003 |
| `AgentRunBackendInputWaiting` | `S/agent-execution/input/agent-run-input-contract.ts` | `agent-run-backend.ts`, `agent-run.ts`, `autobyteus-agent-run-backend.ts` | DS-003, 009 |
| `AcpRunningTurnMessages`, `message_settled`, `mayBeResentMessage` | `B/acp/acp-agent-session-profile.ts` | ACP session files, `B/grok/*` | DS-002, 007 |
| Claude hooks | SDK `HookCallbackMatcher` | `claude-command-backgrounding.ts`, options builder | DS-001, 005 |

Collaborators come through constructors. One fact arrives after construction: `AcpAgentSession.agentInitialized(result)`, called by the launcher right after `initialize` and before the session opens; before it no turn can exist, so no message can meet a missing value. No process-wide state is added.

Check before the implementation is handed on: `pnpm check:module-cycles`, no new pair.

## Interface Boundary Mapping

| Interface | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `AcpTurnPrompts.agentSent(kind: SessionUpdate["sessionUpdate"]): void`; `get callsAfterAnswer(): AcpCallsAfterAnswer` (SR-015) | The running prompt | Answer text or a new tool call was the last output; which calls messages brought after an answer | - | Zero without a running prompt, so for every agent that sends no prompt signals |
| `buildGrokBuildTurnUsagePayload(usage, context, { promptId, stopReason })` (SR-015; was `promptId`) | One Grok prompt's total | The number of calls the total stands for | Prompt id | `null` stays `null` when Grok names no number |
| `AgentRunBackend.dispatchUserInput(dispatch): Promise<AgentRunBackendInputDispatchResult \| AgentRunBackendInputWaiting>` | One message | `{ settled }` only for an append the running turn holds | - | Codex, Claude, ACP and Antigravity never answer it |
| `AgentRunInputAdmissionState.keepWaitingInTurn(claim): boolean`; `awaitsResult(claim): boolean` (replaces `isClaimForEntry(claim, sequence)`) | Entries | False when the entry is gone, for example after a runtime failure | Entry sequence | `applyDispatchResult` and `applyDispatchFailure` find the entry by sequence: the claim or a waiting one |
| `new UnreadMessageWatch(moveRunningCommands: () => Promise<void>)`; `messageWaiting(id)`, `messageRead(id)`, `clear()`, `hasUnread` | Unread messages | Timing | Runtime's message id | Unknown ids in `messageRead` are ignored |
| `ClaudeCommandBackgrounding.observeFrame(frame)`, `.hooks`, `.clear()`, `.processOpened()` | Claude's running commands | See Ownership Map | CLI frame | `queued` for an open input -> waiting; every other `command_lifecycle` state -> read |
| `ClaudeSdkStreamingSession.moveCommandToBackground(toolUseId): Promise<boolean>` | SDK | Forward to `backgroundTasks(toolUseId)` | Tool call id | The SDK's throw passes through |
| `ClaudeBackgroundTaskRegistry.foregroundShellCommands()`, `.recordCommandStart(taskId, startedAt)` | Task view | Facts | task id | Only tool calls the main agent announced (`parent_tool_use_id` null) |
| `AcpAgentSessionProfile.runningTurnMessages?(initialized: InitializeResponse): AcpRunningTurnMessages \| null` | Agent ability | Null or absent: such a message waits for the turn's end | - | Raw `initialize` result, as the profile owns extension metadata |
| `AcpRunningTurnMessages.deliver(sessionId, messageId, prompt)`, `.moveToBackground(sessionId, toolCallId)` -> `{ method, params }`; `.isShellCommand(call)` | Agent's requests | Pure builders | session, message, tool call id | Adds the translation to Grok's fields |
| `AcpAgentSession.joinTurn(turnId, prompt): Promise<boolean>` | Turn | False: not sent, may start the next turn | Turn id | Throws when it is unknown whether it was sent |
| `AcpSessionUpdateConverter.openToolCalls(): AcpToolCallSnapshot[]` | Tool calls | Open calls | - | `hasOpenToolCall` stays |
| `Agent.moveRunningCommandsToBackground(turnId): void` | Turn's commands | Nothing to move or another turn: does nothing | Turn id | - |
| `ForegroundCommandControl { readonly holdsNextCommand: boolean; running(moveToBackground: () => void): () => void }` | A turn's foreground commands | What a command tool needs | - | In `ToolExecutionOptions.foregroundCommands?`; absent outside an agent turn |
| `onMovable?: (move: () => void) => () => void` | One started command | "This command runs and can be moved"; the returned function takes the offer back | - | Typed in the terminal layer. `run_bash` passes `foregroundCommands.running` |
| `ShellCommandExecutor.execute()` | Call | `ShellCall` with `kind: 'ended'`, or `MovedShellCall` with `kind: 'moved'` | - | Closed union |
| `BackgroundProcessManager.run()` outcome | Call | `{ kind: 'ended', call, started } \| { kind: 'moved', task, stdout, stderr }` | - | Closed union |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | none |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spine ID(s) | Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/agent-execution/input` | Messages waiting in a turn | DS-009 | `AgentRun` | Extend | - |
| `B/shared` | Timing rule | DS-008 | three runtimes | Extend | - |
| `B/claude/session` | Claude's move and hooks | DS-001, 005 | `ClaudeSession` | Extend | - |
| `B/acp`, `B/grok` | Joining a running turn | DS-002, 007 | `AcpAgentSession` | Extend | - |
| `T/agent` | The turn's running command | DS-003, 005 | `AgentTurn` | Extend | - |
| `T/tools/terminal` | Command after its call, texts | DS-003, 004 | `BackgroundProcessManager` | Extend | - |

## Draft And Final File Responsibility Mapping

The draft did not change; the responsibilities are in the Ownership Map and in Target Subsystem / Folder / File Mapping.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Timing | `unread-message-watch.ts` | `B/shared` | Three users | Yes | Yes | A second message queue |
| Texts | `running-command-notes.ts` | `T/tools/terminal` | Two users | Yes | Yes | A place for other prompts |

## Shared Structure Tightness Check

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `BackgroundTaskStart.stopCommand?` | Yes: set only when `kill <pid>` does not stop the task | Yes | Low | Documented at the field |
| `prompt_completed.mayBeResentMessage` | Yes: says what the name allows, not more | Yes | Low | Documented at the field, with the empty wake |

## Applied Patterns

None beyond the existing profile (strategy) of the ACP layer.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner / Boundary | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `S/agent-execution/input/agent-run-input-entry.ts` | File | Add | Admission | `InputEntry`, `InputTerminal`, `EntryState` with `waiting_in_turn`, and the entry's `AgentPendingInputDto` (moved out) | Rules of order | - |
| `S/agent-execution/input/agent-run-input-admission-state.ts` | File | Modify | Admission | `keepWaitingInTurn`, `awaitsResult`; walk, terminals and results cover waiting entries | - | - |
| `S/agent-execution/input/agent-run-input-contract.ts`, `B/agent-run-backend.ts` | File | Modify | Contract | `AgentRunBackendInputWaiting` | - | - |
| `S/agent-execution/domain/agent-run.ts` | File | Modify | Run | Ends the dispatch of a waiting message, settles it later; one check in `claimNextInput` | Order rules | - |
| `B/shared/unread-message-watch.ts` | File | Add | Watch | Timing rule | Runtime names | - |
| `B/claude/session/claude-command-backgrounding.ts` | File | Add | Claude owner | Frames, move, hooks | Text, task view | - |
| `B/claude/session/claude-session.ts` | File | Modify | Session | Creates the owner; passes frames; clears it at Stop, turn end, exit and close; passes hooks | Capability check | `ClaudeSessionProcess` |
| `B/claude/session/claude-session-process.ts` | File | Modify | Process | `moveCommandToBackground`; `cancel_queued` warning | - | - |
| `B/claude/session/claude-session-query-options.ts` | File | Modify | Options | `hooks` | - | - |
| `B/claude/session/claude-turn-tracker.ts` | File | Modify | Tracker | `isOpenInput` | - | `isSendCancelled` removed |
| `B/claude/session/claude-background-task-registry.ts` | File | Modify | Registry | Foreground shell commands; real start | - | - |
| `S/runtime-management/claude/client/claude-sdk-streaming-session.ts`, `claude-sdk-client.ts` | File | Modify | SDK adapter | `moveCommandToBackground`; `hooks` option | - | - |
| `B/acp/acp-agent-session-profile.ts` | File | Modify | Contract | `runningTurnMessages`, `message_settled`, `mayBeResentMessage` | Grok names | - |
| the same (SR-015) | File | Modify | Contract | `AcpCallsAfterAnswer`, `AcpSessionEffectContext.callsAfterAnswer` | Grok names | - |
| `B/acp/session/acp-running-turn-delivery.ts` | File | Add | Delivery | Send, watch, move | Turn membership | - |
| `B/acp/session/acp-turn-prompts.ts` | File | Modify | Turn prompts | Undecided and resent messages | Timing | - |
| the same (SR-015) | File | Modify | Turn prompts | `RunningPrompt` keeps the last output and the calls after an answer; `agentSent`, `callsAfterAnswer` | Grok's field names, prices | - |
| `B/acp/session/acp-agent-session.ts` | File | Modify | Session | `agentInitialized`, `joinTurn`, `acceptsJoin`, effects | - | - |
| the same (SR-015) | File | Modify | Session | One line in `onSessionUpdate` (`agentSent`), one field in `effectContext`. It has 495 non-empty lines and must stay at or below 500 | The rule | - |
| `B/acp/session/acp-session-launcher.ts` | File | Modify | Launcher | Hands the `initialize` result to the session | - | - |
| `B/acp/backend/acp-agent-run-backend.ts` | File | Modify | Backend | `inputCapabilities` from `acceptsJoin`; awaits `joinTurn` | - | - |
| `B/acp/events/acp-session-update-converter.ts` | File | Modify | Converter | `openToolCalls()` | - | - |
| `B/grok/grok-build-running-turn-messages.ts` | File | Add | Grok profile | Version, methods, shell call, `steer_settled` | - | - |
| `B/grok/grok-build-session-profile.ts`, `grok-build-prompt-signals.ts` | File | Modify | Grok profile | Wire the above; `mayBeResentMessage` from the end id; no notice from the text of a `remote-turn-` announcement | - | - |
| `B/grok/grok-build-usage.ts`, `grok-build-session-profile.ts` (SR-015) | File | Modify | Grok profile | `model_calls_in_total` of a prompt that took messages; the profile passes the completed prompt | How the session learns it | - |
| `B/autobyteus/autobyteus-agent-run-backend.ts` | File | Modify | Backend | An append offers and answers `{ settled }`; watch around each offer; clears it at Stop | Order of messages | - |
| `S/background-task-notices/services/background-task-notice-builder.ts` | File | Modify | Notice text | "Still running" names `stopCommand` when set | - | - |
| `T/tools/foreground-command-control.ts` | File | Add | Contract | The interface | Logic | - |
| `T/tools/base-tool.ts`, `T/tools/index.ts` | File | Modify | Contract | `ToolExecutionOptions.foregroundCommands` | - | - |
| `T/agent/turn-foreground-commands.ts` | File | Add | Turn | Move, hold back | Timing | - |
| `T/agent/agent-turn.ts`, `T/agent/agent.ts`, `T/agent/runtime/agent-runtime.ts` | File | Modify | Turn / facade | Owns the above; the call path | - | - |
| `T/agent/loop/tool-phase.ts` | File | Modify | Tool phase | Passes it to the tool | - | - |
| `T/agent/loop/llm-phase.ts` | File | Modify | Request boundary | After `inputIntake.take()`: `foregroundCommands.messagesTaken()` | - | - |
| `T/tools/terminal/tools/run-bash.ts` | File | Modify | Tool | Held back / moved results; description unchanged | - | - |
| `T/tools/terminal/running-command-notes.ts` | File | Add | Texts | Both texts | - | - |
| `T/tools/terminal/background-process-manager.ts`, `types.ts`, `index.ts`, `T/index.ts` | File | Modify | Manager | Moved outcome, types, exports | - | - |
| `T/tools/terminal/command-execution/shell-command-executor.ts` | File | Modify | Executor | Early return, rest of the call | - | - |
| `T/tools/terminal/command-execution/{anchored-command-launcher,native-command-process-scope,command-wrapper,posix-command-anchor-script,wsl-command-anchor-script}.ts` | File | Keep | - | - | - | - |
| `T/agent/turn-input-intake.ts` | File | Keep | - | `peek()` answers "messages wait" | - | - |
| `S/agent-execution/input/agent-run-input-row-ledger.ts`, `S/agent-execution/domain/{agent-run-termination,agent-run-interrupt-state,agent-run-input-preface-dispatch}.ts` | File | Keep | - | Read for this change: rows and notices are keyed by sequence; termination waits for the entries, and a waiting message is one | - | - |
| `B/antigravity/backend/agy-agent-run-backend.ts` | File | Modify | Antigravity turns and program | The program's state; open again after a Stop (SR-012) | Launch details | The opener |
| `B/antigravity/backend/agy-agent-run-backend-factory.ts` | File | Modify | Antigravity launch | One opener for start, restore and reopening (SR-012) | When to open | - |
| `B/antigravity/stream/agy-background-task-monitor.ts` | File | Modify | Its tasks | Tracks again after `stopAll` (SR-012) | - | - |
| `B/codex/**`, the rest of `B/antigravity/**`, `S/agent-execution/domain/agent-run.ts` for SR-012, DeepSeek Harness profile | File | Keep | - | - | - | - |
| `B/autobyteus/autobyteus-background-task-reporter.ts` | File | Keep | - | Already uses `startedAt` | - | - |
| Unit tests beside each changed file; `tests/helpers/fake-claude-streaming-sdk.ts`, `acp-fake-agent-harness.ts` | File | Modify / Add | Tests | See Guidance | - | - |
| `autobyteus-server-ts/docs/modules/{agent_execution,grok_build_runtime,codex_integration,antigravity_cli_runtime,deepseek_harness_runtime,skill_update_notices}.md`, `autobyteus-ts/docs/terminal_tools.md`, `GLOSSARY.md` | File | Modify | Docs | One table in `agent_execution.md`: runtime, message during a shell command, during another long tool. The others link to it. `agent_execution.md` also: "The dispatch stays claimed while the offer waits, so a second message waits for the first" becomes the rule of DS-009. `skill_update_notices.md`, "Busy run": its list of runtimes becomes a link to the table | A second table | - |
| `docs/design-cases.md` | File | Modify (done with this design) | Design cases | Cases 64 and 65; one line in Case 60 | - | - |
| `W/services/runSubmission/agentPrimaryAction.ts` | File | Modify | Box rule | The new order of the two Running answers | Keys, sending | - |
| `W/components/agentInput/AgentUserInputTextArea.vue` | File | Modify | Box | Enter only sends | The rule | - |
| `W/services/runSubmission/localUserSubmission.ts` | File | Modify | A send's local state | End of "sending", status after a failure | - | - |
| `W/services/agentStreaming/pendingTray.ts` | File | Modify | The tray | `showFailedSend` (SR-011) | Status, "sending" | - |
| `W/services/agentStreaming/agentStreamMessageProjector.ts` | File | Modify | Frames to state | A refused send is shown by `showFailedSend` (SR-011) | How it looks | - |
| `W/stores/activeContextStore.ts` | File | Modify | Active run | Stop depends on Running only | - | - |
| `W/stores/agentTeamRunStore.ts` | File | Modify | Team send | Passes `failedStatus: Error`; its own status call goes | - | `failLocalSubmission` |
| `W/stores/agentRunStore.ts`, `W/stores/agentOrgContextsStore.ts`, `W/stores/delegatedRunsStore.ts`, `W/components/chat/ChatComposer.vue`, `W/components/agentInput/MessagePrimaryActionButton.vue`, `W/services/runInterrupt/runInterrupt.ts`, `W/services/agentStreaming/teamSendAdmission.ts`, `W/services/agentStreaming/handlers/agentStatusHandler.ts` | File | Keep | - | On DS-010 or DS-011, right as they are | - | - |
| `W/docs/agent_execution_architecture.md` (composer's Stop; "the Stop button and the input"), `W/docs/agent_integration_minimal_bridge.md` ("interrupt/stop affordance"), `W/docs/chat.md` ("Send and Enter also need something to send") | File | Modify | Docs | The rule of REQ-011; that `running` alone no longer means Stop | - | - |

## Folder Boundary Check

| Path / Folder | Structural Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `B/shared`, `B/claude/session`, `B/acp/session`, `B/grok`, `T/agent`, `T/tools/terminal` | as today | Yes | Low | Each new file sits beside its owner |

## Legacy Removal Policy (Mandatory)

- Obsolete paths in this scope: `isSendCancelled`, `isClaimForEntry`
- Compatibility wrappers kept: `None`. Sending a second `session/prompt` into a turn the agent started stays: it is the standard ACP path of agents without `runningTurnMessages`, and of `/compact`.

## Removal / Decommission Plan (Mandatory)

| Item | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `ClaudeTurnTracker.isSendCancelled` | Its opposite is needed too | `isOpenInput` | One caller and its tests |
| `AgentRunInputAdmissionState.isClaimForEntry` | A result can also belong to a waiting entry | `awaitsResult` | One caller |
| The second `activeInputDispatch` check in `drainInputAfterLifecycleChange` | `claimNextInput` has it for both callers | `claimNextInput` | - |
| `AgentRunInputAdmissionState.queuedEntryCount` | Dead: only its unit test reads it (3 places) | Tests read `pendingSnapshot()` | Evidence for this and the next three: word search over all tracked files outside `tickets/`, by the reviewer (AR-006) and again by the designer |
| `ClaudeTurnTracker.isInterruptRequested` | Dead: nothing reads it | - | - |
| `ClaudeBackgroundTaskRegistry.pendingCount` | Dead: only unit tests read it (7 places) | Tests read `drainForProviderTurn()`, which answers its "nothing pending" text when the list is empty. It empties the list, so it goes at the end of a test | - |
| `setMcpServers?` in the query type of `claude-sdk-client.ts` | Dead: nothing calls it | - | Found by the designer's search over all changed files |
| Capability check in `ClaudeSession.handleFrame`, `capabilitiesChecked` | Belongs to the owner of `capabilities` | `ClaudeSessionProcess` | Same warning text |
| `applyOfflineOrTerminalCleanup(…, Error)` in the catch of the Team store's send | A second owner of the status after a failed send | `failLocalSubmission` with `failedStatus` | The member's row in the run list then shows the same status as the member, as for a standalone run |
| `handleError({…, error_effect: null})` in the projector's `AGENT_COMMAND_ACK` case | It treats a refused message as an error of the running turn (AR-009) | `showFailedSend` | Its row markup in `failLocalSubmission` moves there as well |
| `active` and `processAlive` in `AgyAgentRunBackend`; `stopped` in `AgyBackgroundTaskMonitor` | Two flags for one fact; an end that is no end any more | The program state; nothing | No alias stays |

Not called by the product, and kept:

- `ClaudeSession.processState`: the unit tests and the live tests check through it that one CLI process stays open across turns, exits or is closed. No product surface shows that, and without the getter the tests would have to reach into the private process.
- `ClaudeSdkClient.setCachedModuleForTesting`: the tests' only way to put a fake SDK in place of the installed one.
- `Agent.postInterAgentMessage`, `Agent.postToolExecutionResult`: public methods of the `autobyteus-ts` library's `Agent`. Only the second is documented as an entry point (`agent_runtime_loop_and_interrupt.md`). Each starts a path of its own through the inbox, the pipeline, the status and their docs, mostly in files this ticket does not touch. Whether the library still needs them is FU-003.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Interjection on Grok 1.x with a guessed settlement | More users covered | Rejected | Grok 1.x has no `runningTurnMessages`; as today |
| Decide at the start that a prompt is a resent message, by its name or by its order | The turn would know it sooner | Rejected | Grok's wakes start with the same name, and a wake can come first |
| AutoByteus answers "forwarded" at the offer, as Claude does | No change in the admission | Rejected | A refused message would be lost or need a way back; today it starts the next turn (autobyteus-90) |
| Send and Stop as two buttons | Stop always visible | Rejected (DEC-009) | One button, as in application chats |
| End "sending" at every accepted send | One line shorter | Rejected | For an agent that is just starting, the box would offer Send again between the answer and the status; two Org tests hold today's behavior on purpose |
| Show a refusal as `error_effect: 'diagnostic'` (ARCH-REV-006) | The card stays right, one word changes | Rejected | The refused message would stay in the tray as waiting, so the user expects the working agent to read it. The form also needs a turn ID that the answer has not, and a branch for an agent that is not running |
| Mark the refusal `undeliveredRetryAsStart` | One word | Rejected | The run would offer the message again and again to a backend that never comes back |
| Move the waiting messages to a new `AgentRun` | No change in the backend | Rejected | Order, observers and dedupe records would move too, in two owners (standalone; Team and Org) |
| Keep the run only when a message waits | A plain Stop stays exactly as today | Rejected | Two meanings of Stop, and the backend would have to know the queue |
| Put the text back into the box | Small, in the page | Rejected | A teammate's message has no box; other windows would not see it |
| The backend collects messages and hands them over together | No change in the admission | Rejected | A second queue with its own order and refusals |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Read or not | Runtime facts: `command_lifecycle started`, `steer_settled`, the offer's result | "The agent wrote something, so it has read it" | Only the runtime knows |
| Early return | `race(boundary, completion, moved)`; then the same code follows the rest | A second copy of the end rules for moved commands | Two ends drift |
| Two messages | m1 offered -> waits; m2 offered -> waits; boundary takes [m1, m2] | m2 claimed only after m1 was taken: it then waits for the model's whole answer | The turn can take both in one request |
| Next command | `if (options.foregroundCommands?.holdsNextCommand) return notStarted` | Aborting the rest of the batch in `ToolPhase` | Other tools of the step may run |

## Change / Refactor Sequence

1. The input admission: entry file moved out without a change in behavior, then `waiting_in_turn`, then `AgentRun` and the AutoByteus backend's `{ settled }`. `UnreadMessageWatch` and the texts with their tests.
2. Native: contract, turn, executor, manager, `run_bash`, `Agent`, backend, notice line.
3. Claude: capability check moved, `isOpenInput`, registry, SDK adapter, new owner, session.
4. ACP: `AcpTurnPrompts`, `mayBeResentMessage`, delivery, session, backend; then Grok's profile.
5. Docs and glossary.
6. Web app (SR-010; steps 1 to 5 are done and reviewed): `localUserSubmission` and the Team store first, then the rule, Enter and the store's Stop, then its docs.
7. Antigravity (SR-012; step 6 is done and reviewed): split the opener out of `launch` with no change of behavior, then the program state and the reopening, then the monitor and the docs.

## Key Tradeoffs

- Moving after 3 s instead of at once: a quick command keeps its normal result; the message waits up to 3 s longer.
- Trying every second instead of tracking each command's start: simple and it also catches a command that starts later. Such a command can be moved after less than 3 s; the message has waited longer by then.
- A state in the shared admission for one runtime, instead of a queue in the AutoByteus backend: order, refusal and shutdown keep one owner.
- The log gets `stdout` so far, then `stderr` so far, then both as they come, as today's background form does. No byte is lost; a character can still be interrupted by the other stream, as in any file two streams write to.
- `kill -- -<pid>` instead of making the anchor forward TERM: forwarding would send TERM twice on every ordinary stop, and some programs end hard on the second.

## Risks

- Grok changes its extension methods: the interjection is refused with an error, and the message waits for the turn's end; a missing settlement ends in the existing idle timeout of the turn.
- A Claude CLI with background tasks disabled: warned once per process; as today.
- An agent ignores the text and starts a conflicting command: the text forbids it, and the next command of the same step is held back. More would be the app deciding.
- A goal's empty wake that Grok runs before a resent message, after having settled it, is taken for that message. The turn then ends early, and the message is answered in the turn Grok opens next. Nothing is lost or repeated. In the probes the settlement came after the empty wake (`grok-names-goal-empty.log`), so this case was not seen. Telling the two apart by their output would be exact, but a resent message that ends without output would then keep the turn open until the 300 s idle timeout, which fails the session. `_x.ai/queue/changed` can list a waiting message in `entries` while a wake runs, but not always (a message that runs at once is never listed), so it would be a second rule for a case nobody has seen.
- A later Grok counts the call itself (SR-015). The turn would then be counted with one call too many, and its price step could be chosen too low. The real-CLI runs of `grok-build-real-versions.e2e.test.ts` compare the count with the requests the model received, so they fail with the first such version.
- A message that just misses the turn on Grok 2 has no usage at all (DEC-017, accepted).

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 to 003 | Pass | - |
| UC-004 native, a character cut by the move | Fixed (AR-004) | The hand-over gave text; the log now gets the same bytes the command wrote. In the result, half a character shows as a replacement character |
| UC-004 native | Fixed | `own()` recorded "exited without reporting" before the end was known; it now runs after the rest of the call |
| UC-005 native | Fixed | `kill <pid>` does nothing for a moved command; `stopCommand` in the text and in the notice. `takeEndsSince` watches the shell's pid for a moved command, not the anchor's, so the end is reported in the call that stopped it |
| UC-006 | Pass | Move and end in the same moment: the end wins |
| UC-007 | Fixed | The native "moved" flag had to be cleared when the messages are taken, or a later message would hold a command back too early |
| UC-008 | Pass | - |
| UC-009 | Fixed | Stop clears the watch first. On Grok the undecided message keeps the turn open until its resent prompt, which the existing code cancels, has ended. On AutoByteus the offers are refused in order: the first starts the next turn, the second is offered to that turn, each once (DEC-007) |
| UC-010, during the turn | Pass | No `runningTurnMessages`: `acceptsJoin` only for a turn the agent started, as today |
| UC-011 | Pass | Tries find nothing to move |
| UC-012, a miss | Fixed (IMP-DI1) | The turn expects the message, so the next prompt Grok starts runs in it; its end as `remote-turn-` uses up the message settled as `runs_next`, and the turn ends once. No notice: the text of such an announcement is the user's own message |
| UC-012, a goal's wake runs before the message | Pass | The wake runs in this turn, shows its note and ends with its real name; the turn stays open for the message (`grok-names-goal-end.log`) |
| UC-012, the message arrives during an empty wake | Fixed (AR-008) | `grok-names-goal-empty.log`, 5043 to 5121: the empty wake U5 opens the turn, the message joins it, U5 ends as `remote-turn-` while the message is undecided and uses up nothing. The message is then settled and runs as U7. One turn, U5 to U7, with the answer in it |
| UC-013, two missed messages, and a command that ends meanwhile | Pass | Both messages run in this turn, one after the other; the command's wake comes after them and opens the next turn (`grok-names-two-and-wake.log`) |
| Grok's own wakes without a waiting message | Pass | Nothing is expected, so they open their own turn with their note, as today; the 22 replay tests of autobyteus-882 and 884 stay as they are |
| UC-009, Stop with a waiting message and a running background command | Pass | The message's prompt is cancelled in this turn; the command's wake afterwards opens its own turn (`grok-names-stop-and-wake.log`) |
| UC-012, the resent prompt fails (`grok-names-error.log`) | Fixed (AR-002) | Its end signal carries the failure: the turn ends as failed, once, and the user sees the error. The answer given before stays |
| UC-013 Claude, Grok | Pass | Both messages are with the CLI at once; Grok's are counted one by one (`review-grok-two-*.log`) |
| UC-013 AutoByteus, both during the command | Fixed (AR-001) | m1 offered and waiting, claim free, m2 offered; the move comes 3 s after m1; one boundary takes both, in order; rows and notices appear in that order |
| UC-013, the turn ends first | Fixed | Both are refused in order. m1 goes back to its place and starts the next turn. m2, still waiting in the old turn or queued again, stops the walk until then and joins that turn |
| UC-013, m2 arrives while m1's notice is being built | Pass | Dispatches start one after the other, so offers keep the order. A notice service with a notice on its way gives none to the next message |
| UC-013, the turn's terminal is seen before `settled` | Pass | It is kept on the entry: applied after `taken`, dropped when refused |
| UC-013, runtime failure | Pass | Every entry fails at once; a late result finds no entry and only settles its notice |
| UC-013, server shutdown or terminate | Pass | A waiting message is an entry, so `waitForQuiescence` and `isRootShutdownQuiescent` wait for it; the interrupted turn refuses it, and the fence cancels it |
| UC-013, a turn held for a compaction retry | Pass | The messages keep waiting in the turn, as one does today; new ones are not claimed (`canDispatch`) |
| UC-010, 001 on the other backends | Pass | They never answer `{ settled }`; `claimNext` finds no waiting entry, so its result is today's |
| UC-014 | Fixed | The registry's start time was the moment of the move |
| UC-015 | Pass | The join is declined in an input turn; in a turn Grok started it is sent as a prompt, as today |
| Interjection refused | Pass | JSON-RPC error: undelivered, `undeliveredRetryAsStart`. Time-out: unknown, visible failure |
| UC-016, standalone agent | Pass | Enter: `send`; the ACK ends "sending"; the button is Stop again |
| UC-016, two messages to a Team or Org member (UC-013 from the box) | Fixed | "Sending" ended only with the next status, which a running member may not send for hours. It now ends when the send is accepted |
| UC-016, the turn ends while the message is on its way | Pass | The status ends "sending"; the accepted send finds nothing to do; the message starts the next turn |
| UC-016, peer node's run | Pass | The text stays until its node answers, then the box empties; it never sets "sending" |
| UC-016, with `@` mentions | Pass | Held as today: the text stays and Send is disabled until the root accepts it; then as above |
| UC-016, attachment without text | Pass | Not sendable, so Stop, as an idle agent shows no Send for it |
| UC-016, upload running | Pass | With text: Send, disabled, as for an idle agent. Without: Stop |
| UC-016, not delivered | Pass | Draft back with its notice; the status is not touched, as today |
| UC-016, a failed send | Fixed | The agent would have shown Error and no Stop while it works, and lost its waiting messages and task count from view. A running agent now keeps its status |
| UC-016, a send the node refuses, standalone or peer, while a command runs (MP-002, AR-009) | Fixed (SR-011) | The command's card turned to Error for good (`evidence/review-refused-send.log`, "refused"). The refused message now becomes a row with its error after it; the card runs on and shows its success (same log, "failed locally", which is this form) |
| UC-016, the same for an agent that is not running | Changed form | The message stood as waiting below its error; it now stands above it, as every other failed send |
| UC-016, a refused send with `@` mentions | Pass | `COLLABORATOR_ADD_FAILED`: notice only, as today. Another refusal shows its error twice, as today: from the answer and from the failed send |
| UC-016, the button after a failed send (AR-010) | Pass | Team, Org, peer and not-delivered sends: the text is in the box, so Send; Stop once it is empty. A standalone send that failed or was refused: the box is empty, so Stop |
| UC-016, Enter twice | Fixed (DEC-012) | The second Enter would have met an empty box and stopped the agent |
| UC-009 from the box, a draft in the store but not in the box's rule (skill tags of a standalone run) | Fixed | The store refused the Stop because of the draft; it now asks only for Running |
| UC-016 during "Stopping…" | Pass | Checked first, before the draft |
| UC-010 from the box | Pass | The tray shows the message as queued until the next turn takes it |
| UC-009, 010, Antigravity: messages wait, Stop (CR-003) | Fixed (SR-012) | The run stays; the first message starts the next turn, the second waits for that turn. No other sender path changes, so a teammate's message is covered too |
| Same, the old program needs seconds to end | Pass | The start waits for its end; never two programs on one conversation |
| Same, the message is offered while TURN_INTERRUPTED is delivered | Fixed (SR-012) | The turn is closed before the event, else the run would still see it open and not start |
| Stop with nothing waiting, next message later | Pass, new path | Shown as idle; the message opens the program. Before: offline, then a new run on the same conversation. Same conversation and one restart as now |
| Same, but the conversation is gone or the sign-in ended by then | Pass, accepted | The message fails with the reason, shown to the user, and the run ends; messages waiting behind it fail too; the next one takes the restore with its hand-over, as after a failed reopening on Claude. Before, the first one took it |
| Stop, then the account is switched | Pass | The Switch ends every run of the runtime, this one too. A renewed sign-in of the same account: `launchFor` gives its present one |
| Stop with nothing waiting, then shutdown, Task closed or idle shutdown | Pass | `ended`; terminate waits for the program's end if it is still stopping, then accepts |
| Stop with a waiting message, and at once the exact release (Team settings saved for a working member, `team-launch-save.ts`; MP-004) | Fixed (SR-013) | `AgentRun` refused: "termination cannot settle while submitted input remains unresolved". Terminate now waits for the start's answer; the message is cancelled without an error (TR-001, SR-014), no program is left, and the settings are saved |
| The user ends the agent, or the node quits, while it reopens | Pass | `AgentRun`'s fence cancels what waits and first waits for the start (up to its 60 s limit); a turn that then appears is interrupted at once. Claude and ACP do the same. "Nothing starts afterwards" (AC-016) means after the end is reported |
| Release while the Stop still runs | Fixed (SR-013) | Accepted only when the program is gone, as today |
| Stop between TURN_STARTED and the writing of the text | Fixed (SR-013) | The present `catch` would end the run and lose the messages behind; it stays `stopped` |
| Stop cannot confirm the end of the program (MP-003) | Fixed (SR-013) | The Stop fails with its reason and the run is `ended` with that program kept. The registry's release asks it again and is refused while it lives, so no second program opens the conversation, as today. Waiting messages end with an error, as today |
| Skills or tools of the definition change after a Stop | Pass, better | They apply to the living run at once; the next program reads them |
| The program dies by itself | Out (DEC-014) | As today, FU-017 |
| Run ends with a moved command | Pass | The handle is the agent's from the move on: `stopAllForRunEnd` stops it. Claude: ends with the CLI process |
| Dependencies | Fixed (AR-005) | The terminal layer imported the turn's contract, a new folder cycle. It now has its own option `onMovable` |
| SR-015, message while Grok writes or thinks before its answer | Fixed (CR-006) | Grok 1 call, true 2. The answer text is there in both cases before the settlement |
| SR-015, message during a command, also one moved to the background, or while Grok prepares a tool call | Pass | The new tool call came after the text, so nothing is added; Grok's number is right |
| SR-015, two messages taken after one answer; messages after two answers | Pass | The first settlement uses the text up: one call. With new text in between, one more |
| SR-015, after the message Grok calls a tool | Pass | The tool call shows that the added call has ended; Grok counts the rest |
| SR-015, a background command ends while the answer is written | Pass | Its `tool_call_update` is no new call and does not count as output; only `tool_call` does |
| SR-015, Stop after the message was taken, no tool call in the prompt | Pass | Two answers begun, one finished: Grok names 1, nothing is added |
| Stop after the message was taken, with a tool call before or after it | Fixed (SR-016) | One call short: SR-015 took off the cut call, but Grok's number had never held the finished answer. Now the answers finished before a message are added in full; also when Stop comes during a command |
| SR-015, message into a wake of Grok's own | Pass | Same prompt state; the wake's total is corrected in the same way |
| The call that answers the message fails | Fixed (SR-016) | `stop_reason` is `error`; counted as after Stop |
| SR-015, message that misses the turn | Accepted (DEC-017) | No usage in any frame of that prompt |
| SR-015, Grok 1, DeepSeek Harness, a session with calls reported one by one | Pass | No message is taken into a turn there, or no total is recorded |
| Dead code in the changed files | Fixed (AR-006) | Members, not only exports, were searched in every changed file; see the Removal Plan |
| Change inventory | Fixed (AR-003) | `skill_update_notices.md` added; the other docs that name busy runs were searched by the reviewer and stay right |

## Guidance For Implementation

- Reproduction to start from: `probes/claude-hooks.mjs`, `probes/grok-busy.mjs` (mode `both`), `probes/native-group.mjs`.

1. **Hand-over of output (native).** When a move is asked for and neither the end nor a stop has come, `execute` clears the timer and the abort listener and returns `MovedShellCall` (Data Contract): `outputSoFar` as bytes. The process manager appends these bytes to the log and decodes the same bytes for the result. The executor's own listeners keep buffering until `followOutput`, which passes on what came since and forwards from then on, in one synchronous step. No byte is lost or written twice, and the decoders are not flushed at the move.
2. **The task.** `pid` = `handle.group.anchor.pid`, `startedAt` = the real start, `stopCommand` = `kill -- -<pid>`. The log gets the output so far, then the rest of `stdout`, `stderr` and `laterOutput`.
3. **Its end.** From the followed call: the foreground end's exit code (through `backgroundTaskOutcome`), else the completion's code or signal, else its error. `&` jobs still running then become tasks as today, in the same log. `own(handle)` runs after that; `handles.add(handle)` at the move.
4. The executor calls `onMovable` only after the command has started, and not for the background form. The unwrapped `sh` fallback works too: its end is the completion.
5. **Claude hook.** Only for `tool_name` `Bash`, no `agent_id`. `PostToolUse` acts only when `tool_response.backgroundedByUser === true`. Return the whole native object with `stdout` replaced and `backgroundTaskId`, `backgroundOutputPath`, `backgroundedByUser` undefined; a plain string is ignored by the CLI. Start = now minus `duration_ms`. The "moved" flag is set here, in `PostToolUse`, not on the answer of the move request. `PreToolUse` denies while a command was moved and a message is unread. A hook must never throw: on an unexpected shape return `{}`.
6. **Claude frames.** Act only on uuids the tracker calls open; the CLI also queues its own items.
7. **ACP order.** Register the message in `AcpTurnPrompts` and the watch before sending; take it back when the request fails, then check whether the turn is over with the last prompt's end. The settlement can arrive before the request's answer.
8. **Grok.** Version = major of `_meta.agentVersion`, 2 or more; missing or unreadable means no. `text` is required; `content` (all blocks) only when the message has more than text. The background request takes the full tool call id in `terminalId`.
9. **Tests.** Fake timers for the 3 s and 1 s rule in one place (the watch); runtime tests check what is moved, read and held back, not the numbers again. Replay the recorded Grok frames for UC-009 and UC-012, with those of `grok-names-*.log`: failed message, wake before the message, two messages and a wake, and the message that arrives during an empty wake (one turn, U5 to U7). The existing replay tests stay unchanged. Native: a real command that is moved, keeps writing, ends by itself and by `kill -- -<pid>`; output complete. Move a command in the middle of a multi-byte character and compare the log with the bytes written. Replay a failed resent prompt: the turn ends as failed, once. Admission and `AgentRun`: two waiting messages taken together, refused together, at Stop, at a root shutdown, and after a runtime failure; the published pending state in each. AutoByteus end to end with a scripted model: both messages in the same model request. Live tests follow `TESTING.md`.
10. `claude-session.ts` must end at or below its present size; `agent-run.ts` and `agent-run-input-admission-state.ts` at or below 500 non-empty lines.
11. **Waiting in the turn.** The backend offers synchronously and answers at once, also when the offer is refused straight away. `AgentRun` puts the entry into `waiting_in_turn` in its dispatch queue before it listens to `settled`, so a result can never come before the state. The window shows a waiting message as `queued`, as today. `UnreadMessageWatch` gets one id per offer and drops it at `settled`, whatever the result.
12. **Message box (SR-010).** In `resolveAgentPrimaryAction` the Running branch returns only for a pending Stop and for "nothing to send"; everything else falls through to the existing lines. Do not add a second list of conditions for Running.
13. **Its tests.** The unit case "applies the same running interrupt policy to Enter" states the old behavior and is replaced: with text, Enter sends and does not interrupt; with an empty box it does nothing. Add: the rule's table for Running (draft, no draft, sending, uploading, Stop pending); two messages in a row to a running Team member and a running Org member with no status in between; a failed send to a running agent keeps Running, its tray and its task count (the button is Stop only with an empty box: the Team and Org stores put the text back, so there it is Send), and to an idle one still shows Error; a refused `AGENT_COMMAND_ACK` during an open command (start from `probes/review-refused-send.spec.ts`): the card runs on and ends with its success, the message has left the tray and stands above its error, and later text of the turn is still shown; Stop with a draft in the context. The Org and Team tests that expect "sending" to last until the status, for an agent that is not running, stay as they are. Search the browser probes under `W/tests/e2e/` for steps that type into the box of a running agent and then expect Stop; `tests/e2e/phone/mobile-dictation-cases.mjs` (about L64) is one.
14. **Refused sends (SR-011).** `showFailedSend` finds the entry by message ID and dedupe key, as `takePendingEntry` does. The error keeps the time of the node's answer; a local failure has none, as today.
15. **Antigravity (SR-012).** Keep the backend's file readable: the program state and its opening can be a small file of their own beside it if the backend would otherwise grow past what the guard allows. Messages of a program that is no longer the current one are ignored.
16. **Its tests.** Unit, with the fake process: two messages through a real `AgentRun`, Stop, both become turns in order; the start waits for a slow end; Stop with nothing waiting reads `idle`, and the next message opens once; terminate in every state of the Ownership Map; a Stop that fails, then the exact release: refused while the program lives; the release while the Stop still runs: accepted only after its end; a Stop with a waiting message, then the release at once: accepted, no program left (these three with a real `AgentRun`, start from `probes/review-agy-stop-reopen.spec.ts`); a Stop between TURN_STARTED and the text; a failed opening ends the run, shows a known reason and never the program's stderr; the account of a reopening; a task of the second program is tracked. `agy-background-task-monitor.test.ts` "ignores later tracking" states the old behavior and changes. `agy-interrupt-resend-transport.e2e.test.ts` must pass with the same checks (one restart, same conversation, no overlap). `SDD-20` and `api-stop-queued-node.mjs` turn green. Search the tests for an Antigravity run that is expected to be `offline` after a Stop.
17. **Its docs.** `antigravity_cli_runtime.md` (about L135 "a run interrupted mid-turn reports inactive", L380 "Stopped: the run ended", L401 Stop), `agent_execution.md` ("Previous Runtime Release Before Restore" names the Antigravity Stop as its example; the table of what a waiting message does at Stop).
18. **Grok's number of calls (SR-015).** The state lives in `RunningPrompt`, so a new prompt starts with zero. The rule, for the running prompt that has not ended: `agent_message_chunk` sets "answered"; `tool_call` clears it and sets `toolCalled`, which stays set until the prompt ends; a message that was undecided and is `taken` while "answered" is set adds one call and clears "answered". `tool_call_update` does nothing: a background command sends one in the middle of an answer. Grok's builder adds `count`, minus one when `count` is above zero, `toolCalled` is false and `stopReason` is `cancelled` or `error` (SR-016). `lastUnfinished` goes away: in a prompt without a tool call the last added call is always the one that was cut off. Do not use Grok's mark `usageIsIncomplete`: it is there after an error, not after Stop. `probes/grok-call-count-rule.py` is the same rule in 15 lines.
19. **Its tests.** Unit: the cases of `evidence/grok-call-count.log` as a table over `AcpTurnPrompts` and the builder; the 8 orders of `evidence/IMP-76-grok-stopped-turn-counts.log` and the two `stop-in-…-command-after-taken` cases go into the same table (SR-016); one test through `AcpAgentSession` with the frames of `answer`, `stop-after-taken` and `error-after-taken`; one of the price step with 2 x 120,000 tokens. Context literals in the Grok and DeepSeek profile tests and in `token-usage-model-call-fold.test.ts` get the new field. In `tests/e2e/helpers/grok-provider-turns.ts` and `grok-build-real-versions.e2e.test.ts`, `tookMessage`, `shortNamed` and `namedCalls` go away with their comments: the count is the number of requests again, on both lines.
20. **Its docs.** `grok_build_runtime.md`, Token usage: what Grok's number leaves out, what is added, and that a message that missed its turn has no usage; for a stopped or failed prompt, what its number holds (SR-016). Remove what IR-008 wrote there about the short count, if anything.
