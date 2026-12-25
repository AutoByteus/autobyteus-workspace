# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-016`
- Package identifier: `autobyteus-925-message-to-busy-agent`
- Request / ticket: Task autobyteus-925, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: agent `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-24
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the message "Requirements approved: what the agent does with a message that arrives during a command" in the Solution Designer's conversation, 2026-12-24. The correction of `SR-003` (Stop on AutoByteus, DEC-007): the message "Requirements corrected: Stop and a waiting message", same place, same day
- Exact approved requirements baseline / solution revision: this document at `SR-003`; `SR-010` adds UC-016, REQ-011 and AC-015 (the message box), approved by Ryan on 2026-12-25 in the Solution Designer's conversation (DEC-009); `SR-008` corrects the wording of UC-014, REQ-009 and AC-011 (DEC-010, Solution Designer; the message "Start time in the Background Tasks list", same place, same day); `SR-015` adds REQ-012 and AC-017, which keep the count and the price of a Grok 2 turn as they were (DEC-016, DEC-017, Solution Designer within the direction; the message "Grok 2: the shown cost stays right", same place, 2026-12-25)
- Behavior-defining supplements and their approved versions: none

## Problem And Desired Outcome

- Problem: while an agent waits for a long shell command (up to 2 hours), a message for it is not read until the command ends. The agent goes on with work the message has already changed. Only Stop frees it, and Stop ends the work.
- Affected actors or systems: users, agents that message each other, the platform's own notices; every agent runtime.
- Desired outcome: the agent reads the message at once, in the same turn. Its command keeps running. The agent, not the app, decides whether to let the command finish or to stop it and run it again.
- Observable definition of success: with a real long command running in the app, a message from the user and one from another agent are each answered within seconds, and the agent then keeps the command, or stops it and runs another, as the message asks.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| User (Ryan) | Reach a working agent with new information | The agent reads it within seconds and acts on it | The app never decides about the command |
| Another agent | Pass on a question, review finding or change | The same as the user's message | One rule for every sender |
| The platform | Notices and reminders | The same as the user's message | Same queue, same order |
| The busy agent | Do its work correctly | Knows its command still runs, which one, since when, and how to stop it | No two commands on the same files by accident |

## Use Cases

"Runtimes that can": Claude, Codex, Grok 2 or later, AutoByteus (native).

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The user sends a message to an agent that is waiting for a long shell command | The agent reads it in the same turn within seconds; the command keeps running | A runtime that cannot: UC-010 | Changed | Read only when the command ends (Claude, Grok, AutoByteus); at once on Codex (investigation notes, probes) | REQ-001 to REQ-004 | Supported Normal Scenario: Ryan, "quite a few times already" |
| UC-002 | System | Another agent messages the busy agent | As UC-001 | As UC-001 | Changed | As UC-001; the case Ryan showed (architecture reviewer of autobyteus-834) | As UC-001 | Supported Normal Scenario: Task screenshot |
| UC-003 | System | The platform sends the busy agent a message (for example a notice or reminder) | As UC-001 | As UC-001 | Changed | As UC-001: one queue for all sources | As UC-001 | Supported Normal Scenario: Ryan, "from the system" |
| UC-004 | System | After reading, the agent lets the command finish | The command ends; the agent is told how it ended, as for any background task | - | Changed | No choice today | REQ-005 | Supported Normal Scenario: decided by Ryan |
| UC-005 | System | After reading, the agent stops the command and runs it again, adjusted | Everything the command started is stopped; the new command runs | - | Changed | No choice today | REQ-005 | Supported Normal Scenario: Ryan's concern of 2026-12-24 |
| UC-006 | System | A message arrives, and the command ends within 3 seconds | The command returns its normal result; then the agent reads the message | - | Passing through | The same | Same as current | Supported Normal Scenario: PM's reading |
| UC-007 | System | The agent asked for several commands in one step; a message arrives during the first | The next command is not started beside the running one before the message is read; the agent is told so | - | Changed | The next command starts when the first ends | REQ-006 | Supported Normal Scenario: agents batch commands routinely; reproduced on Claude |
| UC-008 | System | Several commands run at the same time (Grok runs a batch in parallel) | All are released from waiting; each is named to the agent | - | Changed | All hold the message | REQ-001, REQ-004 | Supported Normal Scenario: reproduced on Grok |
| UC-009 | User | The user presses Stop while a message waits, or after the command was moved to the background | The turn ends. On Claude and Grok a message already handed to the turn but not read ends with it. On AutoByteus and on the runtimes of UC-010 a message the turn has not read is not lost: it starts the next turn. AutoByteus and DeepSeek Harness do that today (Grok before version 2 has the same code); Antigravity lost it until now (SR-012). A command already in the background keeps running, as every background task does after Stop | - | Changed | Stop ends the turn and the waiting command. A waiting message ends with the turn on Claude, and starts the next turn on AutoByteus and Grok | REQ-008 | Supported Normal Scenario: Stop button |
| UC-010 | User | A message to a busy agent on Antigravity, DeepSeek Harness or Grok before version 2 | The message waits and is delivered as today | It is never lost and its order is kept, also when the user presses Stop because he sees it waiting (UC-009) | Passing through | Waits for the turn's end | Same as current | Supported Normal Scenario |
| UC-011 | System | A message arrives while another long tool call runs (web fetch, image generation, a tool of an MCP server) | Codex: read at once. Claude, Grok, AutoByteus: read when the tool ends | - | Passing through | The same (probes) | Same as current | Supported Normal Scenario |
| UC-012 | User | A message arrives while a Grok agent works without a running command (it writes or uses quick tools) | Read in the same turn at Grok's next step | Grok's own end of turn wins the race: the message runs next, in the same turn as the app shows it | Changed | Waits for the turn's end, unless Grok started the turn itself | REQ-007 | Supported Normal Scenario: needed for UC-001 on Grok; Claude, Codex and AutoByteus already do it |
| UC-013 | User | Several messages arrive while the command runs | All are read, in the order sent | - | Changed | All wait, in order | REQ-001 | Supported Normal Scenario |
| UC-014 | User | The user looks at the agent after its command was moved to the background | The tool card says that the command is still running; on Claude and AutoByteus the Background Tasks panel lists it with its command, and its recorded start time is the command's real start | Grok's card shows Grok's own text; Grok has no Background Tasks panel today | Changed | Card runs until the command ends | REQ-009 | Supported Normal Scenario |
| UC-015 | User | The user sends `/compact` to a busy Grok agent | It runs after the turn, as today | - | Passing through | Runs as its own prompt after the turn | Same as current | Supported Normal Scenario: `isCompactCommand` |
| UC-016 | User | While the agent works, the user types a message in the app's message box and presses Enter or the button | The message goes to the agent and the turn continues (then UC-001, UC-010 or UC-012). The box is empty again, and another message can be sent at once | The app cannot reach the node: as for any send today, the text comes back with a notice. A send that fails in another way shows its error; the agent still shows as working and can still be stopped | Changed | The box offers only Stop while the agent runs. Enter stops the turn and its command, and the text stays in the box (`evidence/api-e2e/J-CL/J-CL-composer-while-running.md`) | REQ-011 | Supported Normal Scenario: reproduced in the app; Ryan, a message "either comes from the user" |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| The app stops the running command itself when a message comes | Technically Possible but Unsupported/Contrived | Ryan decided that the agent decides | Task, "Decided by Ryan" |
| A tool call waiting for the user's approval is released by a message | Out of scope | Nothing runs; the user is at the approval. Today's behavior stays | Claude, AutoByteus code |

## Scope Guardrail (Mandatory)

### In Scope

The `Changed` use cases above.

A beta release of the app after the merge into `personal` (DEC-015).

### Out Of Scope

- Releasing long calls that are not shell commands (UC-011). They are named to Ryan and recorded as a follow-up.
- Antigravity and DeepSeek Harness (UC-010): the interfaces we use refuse or queue a second message.
- A Background Tasks panel for Grok.
- Any change to an agent's system prompt or to agent definitions.
- A stable release. Only the beta of DEC-015 is asked for.

### Non-Goals

- The app judging whether a message matters to the command.
- An automatic check that two commands use the same files; the agent is told and decides.

### Preserved Behavior Boundary

UC-006, UC-010, UC-011, UC-015. Also: messages are delivered in the order sent and never twice; Codex is unchanged; background tasks and their notices work as today; the existing time limits of commands that no message interrupts stay (2 hours on Claude, `timeout_seconds` on AutoByteus); model calls are counted and priced as `REQ-030` and `AC-028` of the token area say (`tickets/done/token-area-per-provider/requirements-doc.md`), see REQ-012.

### Prerequisites

None.

### Review Authority

- Every blocking finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior or policy is a `Requirement Gap` and needs renewed approval.
- An adjacent concern is a follow-up, not a required correction, unless it is a prerequisite.
- A reviewer comment does not amend this basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | On the runtimes that can, a message for an agent that waits for a shell command is read by the agent within 6 seconds of its arrival, in the same turn, whoever sent it and however long the command still runs | UC-001, 002, 003, 008, 013 | Must | Important information must be seen at once | Claude 3.1 s, Grok 3.0 s, Codex 0.1 s after sending; AutoByteus mechanism proven on the process level | Ryan, 2026-12-23 |
| REQ-002 | A command that ends within 3 seconds after the message arrived returns its normal result; it is not moved to the background | UC-006 | Must | No disturbance for short commands | Same probes: moved after 3 s | PM's reading; DEC-001 |
| REQ-003 | The command keeps running when the message is read. The app never stops it; none of its output is lost; its further output stays readable by the agent | UC-001, 004 | Must | Only the waiting is released | All probes | Ryan; PM's reading |
| REQ-004 | The agent is told in the command's result: that the command is still running, which one it is, since when, where its output is, how to stop it, to read the new message and then decide, and not to start another command that uses the same files while it runs | UC-001, 005, 008 | Must | The agent must be able to act on an outdated command; no accidental double run | Without such a text Claude wrongly reported its command as stopped (`claude-release-first.log`); with it every probe run judged right | Ryan's concern; DEC-002 |
| REQ-005 | The agent can stop the moved command with everything it started, or let it finish and then be told how it ended, exactly as for its other background tasks | UC-004, 005 | Must | The agent's decision must have an effect | `claude-hooks-*.log`, `native-group.log`, `grok-both.log` | Ryan |
| REQ-006 | While a message is still unread and a command was moved to the background for it, the agent's next command of the same step is not started. The agent is told that it was not started and why | UC-007 | Must | Otherwise a second build starts beside the first, and it holds the message again | Reproduced without the rule (`claude-batch.log`), solved with it (`claude-hooks-batch.log`) | PM's reading |
| REQ-007 | On Grok 2 or later a message for a busy agent joins the running turn, with or without a running command | UC-001, 012 | Must | Grok holds a queued prompt until the whole turn ends | `grok-edge-late.log`, `grok-both.log` | Task scope |
| REQ-008 | Stop ends the turn as today. A message handed to the turn but not read ends with the turn on Claude (as today) and on Grok 2 or later. On AutoByteus and on the runtimes of UC-010 a message the turn has not read is not lost: it starts the next turn, once, and those behind it follow in order. That includes Antigravity, where Stop ends the program. A command already moved to the background stays, as other background tasks do | UC-009 | Must | Stop keeps its meaning | `grok-edge-cancel.log`; Claude's cancel of queued input today; `agent_execution.md`, input of a running AutoByteus turn (autobyteus-90) | DEC-003, DEC-007 |
| REQ-009 | The tool card of a moved command shows that it is still running in the background. On Claude and AutoByteus the Background Tasks panel lists it with its command. Its recorded start time is when the command started, not when it was moved; the views show it where they already do (the phone's Activity page; not the desktop panel) | UC-014 | Should | The user sees what runs | Existing panel | DEC-004 |
| REQ-010 | Where a runtime cannot do this, the message is delivered as today, never lost, in order, also at Stop (REQ-008). The runtimes documentation names these runtimes and the tool calls that still hold a message | UC-010, 011, 015 | Must | Said plainly, no silent difference | Probes | Task scope |
| REQ-011 | While the agent works, the message box shows Stop when there is nothing to send. As soon as there is something to send, the button is Send, and Enter sends the message without stopping the turn. An empty box shows Stop again. Enter never stops the agent; only the button does. The same on desktop and phone, for every run that can be sent to. While a Stop is in progress nothing is sent, as today | UC-016 | Must | Without it a user cannot reach a working agent in the app at all | Application chats already work this way (`agent-chat-view.ts`, `stopMode`) | DEC-009, DEC-012 |
| REQ-012 | On Grok 2 or later, a turn that took messages is counted with every model call whose tokens Grok reports, and the average of these calls decides the price step (`REQ-030` of the token area) | UC-001, 012 | Must | REQ-007 puts the message into the running prompt. Grok then names one call too few when the message brings a call after a finished answer, and the shown cost can double | `evidence/grok-call-count.log` | CR-006; DEC-016 |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 003, 004 | 001 | In the app, an agent runs a real command of 2 minutes or more in the foreground; 10 s later the user sends "What is 17 + 25? Answer now. Your command stays valid." | The answer appears within about 15 s, in the same turn; the command still runs and ends with its full output | - | In the app: Claude, Codex, Grok 2, AutoByteus |
| AC-002 | 001, 004 | 002 | As AC-001, but another agent sends the message with `send_message_to` | As AC-001 | - | In the app: Claude, Codex, Grok 2, AutoByteus |
| AC-003 | 005 | 005 | As AC-001; the message says the input changed, so the command must count to 5 | The agent stops the first command (its processes are gone) and runs the adjusted one | - | In the app, the same four runtimes |
| AC-004 | 005 | 004 | After AC-001 the command ends | The agent is told that it ended and how, and can report its last line | - | In the app: Claude, Grok 2, AutoByteus |
| AC-005 | 002 | 006 | A message arrives while a command that ends 1 to 2 s later is running | Normal result, no background task, then the message is read | - | Automated, with a controlled clock per runtime |
| AC-006 | 006 | 007 | Two commands in one step; a message arrives during the first | The second does not start before the message is read; its result says it was not started | Without a waiting message both run as today | Automated for Claude and AutoByteus; live once on Claude |
| AC-007 | 001 | 008 | Two commands run in parallel on Grok | Both are moved; the message is read | - | Automated; live once |
| AC-008 | 001 | 013 | Two messages arrive during one command | Both are read in the same turn, in order, each once, within REQ-001's time. On AutoByteus both are in the same model request | The turn ends before it took them: the first starts the next turn, the second follows in order, each once | Automated for Claude, Grok, AutoByteus |
| AC-009 | 007 | 012 | A message arrives while Grok writes text | Read in the same turn; the turn ends once, after the answer | Grok's turn ends first: the message is still answered in that turn, once | Automated replay of the recorded frames; live once |
| AC-010 | 008 | 009 | Stop is pressed (a) while the message waits, (b) after the command was moved | (a) The turn ends as interrupted. Claude and Grok: the message is not run afterwards. AutoByteus: it starts the next turn, once. (b) The turn ends; the command stays a running background task | - | Automated for Claude, Grok, AutoByteus; live once on Grok |
| AC-011 | 009 | 014 | After a move on Claude and AutoByteus | The card shows the "still running" text; the panel lists the command; the task's recorded start time is the command's real start, and the phone's Activity page shows it | Grok: the card shows Grok's text | In the app |
| AC-012 | 010 | 010, 015 | A message to a busy agent on Antigravity, DeepSeek Harness, Grok 1.x; `/compact` on Grok 2 | Delivered after the turn, as today | - | Automated (existing and extended tests) |
| AC-013 | 010 | 011 | A message arrives during a long MCP tool call on Claude, Grok, AutoByteus | Read when the tool ends, as today; nothing else changes | - | Automated |
| AC-014 | 010 | 010, 011 | - | The runtimes documentation states what each runtime does, and which tool calls hold a message | - | Reading the docs |
| AC-015 | 011 | 016 | An agent runs a long command; the user types in the message box and presses Enter; types a second message and presses the button | Both messages are sent, the turn and the command go on, the box is empty after each. With an empty box the button is Stop, Enter does nothing, and the button stops the turn. For a standalone agent, a Team member and an Org member | During "Stopping…" nothing is sent and the text stays. A send that fails, or that the node refuses, shows its error and leaves the agent and its running command shown as working. When the text comes back into the box the button is Send (REQ-011), and Stop once the box is empty | In the app on Claude, Codex, Grok 2 and AutoByteus (this also completes AC-001 and AC-003); Team and Org member, and phone size, on one runtime; unit tests of the rules |
| AC-016 | 008, 010 | 009, 010, 016 | On Antigravity the agent works; two messages are sent and wait ("Queued"); the user presses Stop | The turn ends as interrupted. The first message starts the next turn by itself, in the same conversation, and the second follows it; both are answered once and stored. The agent is shown as idle after a Stop with nothing waiting, and the next message works. For a standalone agent and a Team member; a teammate's message that waits is kept the same way | Two programs never run on one conversation at the same time. Shutting the agent down, or saving new Team settings for it, still ends it: when the end is reported, no program is left and nothing starts afterwards | Automated with the scripted Antigravity CLI (`SDD-20`, `agy-interrupt-resend-transport`, unit tests); once in the app on the real Antigravity (`J3-STOPQ-AGY`) |
| AC-017 | 012 | 001, 012 | A Grok 2 agent in a conversation of 120,000 tokens writes its answer; the user sends a message; Grok takes it into the turn and answers it | The turn shows 2 model calls and all their tokens, priced at the step for 120,000 and not for 240,000 | A message that arrives during a command, or two messages answered together, add no call of their own. Several messages after several answers add one each. A call that Stop cut off, or that failed, is not counted, as its tokens are not reported. A turn without a message is counted as today | Real Grok 2 with the scripted local model: the runs of `grok-build-real-versions.e2e.test.ts` that send a message into a turn expect the true count. Unit tests of each case of `evidence/grok-call-count.log`, and one of the price step |

## UI, Interaction, And Experience Requirements

- Applicable: `No` new screens or controls in the approved part; the message box's one button and its Enter key change (REQ-011); no new control. The card text and the panel entry (REQ-009) use the existing views.
- All Product design fields: `N/A — not applicable`.
- Product decisions that need the user: DEC-009, decided by Ryan.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, 002 | Performance | Moved between 3 and 5 s after the message arrived; read within 6 s | The machine is not overloaded | AC-001, automated timing with a controlled clock |
| QR-002 | REQ-003 | Reliability | A command never ends because of the move, and no output byte is lost or repeated | All runtimes that can | AC-001; automated on AutoByteus |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`
- Conversations saved before the change open and continue unchanged.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Claude Agent SDK 0.3.280 with Claude Code 2.1.357 | `backgroundTasks(toolUseId)`, hooks, `command_lifecycle` frames | SDK types, probes | An older Claude Code may lack the frames: then as today |
| Codex 0.180.0 | `turn/steer` interrupts waiting | Probes | None for this change |
| Grok 2.0.25 | `_x.ai/interject`, `_x.ai/terminal/background`, `steer_settled` | Probes; not documented by its maker as a public contract | May change with a Grok update; then as today where the version check fails, else a visible error |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval Applicability |
| --- | --- | --- | --- | --- |
| `probes/`, `evidence/` | Probe scripts and their logs | All | Complete | Evidence only |

## Assumptions

| ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Antigravity's steering works only through its ACP mode, which AutoByteus does not use yet | UC-010 | autobyteus-386 / autobyteus-78; not probed with Ryan's sign-in | Open, no effect on this ticket |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What is "within a few seconds"? | Short commands must not be disturbed, messages must not wait | 2, 3, 5, 10 s | 3 seconds. Most quick commands are done by then, and the agent answers in the time a person expects. One number for all runtimes | Solution Designer | Decided |
| DEC-002 | What exactly does the agent read? | It decides on this text | Own text; the CLI's text; both | One text for Claude and AutoByteus, in the command's result only, not in the system prompt: "This command is still running in the background (T, started 14:02:31 UTC, 4m 12s ago). Its output: PATH. A new message has arrived for you, so you no longer wait for the command. Read the message, then decide: let the command finish (you are told when it ends), or stop it with S and run it again. Do not start another command that uses the same files while it runs." Claude's own text says "manually backgrounded by user", which is wrong for a message from another agent, so ours replaces it. Codex and Grok write their own text; in the probes their agents judged right | Solution Designer | Decided |
| DEC-003 | Does Stop also stop a command that was moved to the background? | Before, Stop ended the command the agent waited for | Stop it; keep it | Keep it. It is a background task from then on, and Stop does not end background tasks on any runtime. The panel shows it, and the agent can stop it | Solution Designer | Decided |
| DEC-004 | Does the command's own time limit still apply after the move? | A limit could kill a command the agent decided to keep | Keep the limit; drop it | It becomes a background task with that task's rules: no `timeout_seconds` on AutoByteus, 2 hours in the background on Claude (its CLI's rule) | Solution Designer | Decided |
| DEC-005 | Grok before version 2 | It accepts the message but never reports whether it was read | Support it by guessing; keep today's behavior | Keep today's behavior; without the report the app would show a wrong turn end. Updating Grok brings it | Solution Designer | Decided |
| DEC-006 | Other long tool calls | They hold messages on three runtimes | Build now; follow-up | Follow-up: the CLIs offer no way to release them today, and shell commands are the long ones Ryan met | Solution Designer | Decided |
| DEC-007 | What does Stop do with a message an AutoByteus turn has not read? | `SR-001` said it ends with the turn on every runtime. The code shows that AutoByteus starts the next turn with it, on purpose, since autobyteus-90 | Change AutoByteus to drop it; keep it | Keep it: the message never reached the model, and nothing asks to drop it. On Claude and Grok 2 the message is already in the CLI's hands, so it ends with the turn. For Grok this is new: until now it waited in the app and ran after Stop. The user still sees it in the conversation and can send it again | Solution Designer | Decided |
| DEC-008 | Which runtimes get it? | Some cannot do it | The table of UC-010 and the probes | Every runtime that can: Claude, Codex (already does), Grok 2 or later, AutoByteus. Not Antigravity (as we connect to it today), DeepSeek Harness or Grok 1. Ryan, 2026-12-24, in the Solution Designer's conversation: "if it's doable for any other runtime, we do it. [...] If for any runtime they don't support, we don't do it. That's fine." This confirms the scope; nothing changes | Ryan | Decided |
| DEC-009 | How does the user send a message while the agent works? | The Task starts from the user's message, but the app's message box offers only Stop then, and Enter stops the work | (a) Stop while the box is empty, Send once something is typed; (b) Send and Stop as two buttons; (c) leave the box, so only other agents, the system and application chats can reach a working agent | (a). It is what the chat of our applications already does since autobyteus-789, where Ryan asked for Stop on the send button and the designer named this choice to him. Stop stays one press away: clear the box. Losing work by pressing Enter on a typed message ends. (b) adds a button to a narrow box, on the phone too. (c) leaves Ryan's first case unsolved **Decided: (a).** Ryan, 2026-12-25 (voice): "in the message box, we are also able to just send like an interagent message or what? If it's possible, then that would be the best [...] It's not like I stopped the command, it's like actually it was sent in the turn" | Ryan | Decided |
| DEC-010 | Must the desktop's Background Tasks panel show the start time? | REQ-009 read as if it did; API/E2E found that it does not for Claude and AutoByteus | Show it there; keep the views as they are | Keep them. This ticket makes the time correct and uses the existing views. The phone shows it, and the text in the command's card names it ("started 14:44:31 UTC, 37s ago"). A new line in the desktop panel would apply to every background task and is not needed to reach a busy agent | Solution Designer | Decided |
| DEC-011 | What proves "the user sends" in AC-001 and AC-003 while the message box cannot send? | API/E2E asked whether to accept it as an unverified risk, so that its round can pass | (1) accept the message box as unverified; (2) keep it required | (2). What the agent does with the user's message is proven by the same message over the app's own connection, in the real app; that evidence is accepted for this part. Sending from the message box stays required and unproven. It is no unverified risk: the app is known not to do it, and it is the first case the Task names. The ticket is not delivered before Ryan answers DEC-009. On yes, AC-015 proves it; on no, Ryan's answer settles that the message box is not part of this ticket | Solution Designer | Decided |
| DEC-012 | What does Enter do in an empty box while the agent works? | After a send the box is empty and the button is Stop again. A second press of Enter would stop the agent the user has just written to | Enter presses whatever the button shows (as today); Enter only sends | Enter only sends. Ryan wants a message not to interrupt, and the chat of our applications already works this way. The button still stops with one press, also by keyboard when it has the focus | Solution Designer | Decided |
| DEC-013 | What becomes of a message that waits on Antigravity when the user presses Stop? | Stop ends the Antigravity program, and the message was lost with it (CR-003). The user pressed Stop to have the agent act on it | It starts the next turn; it stays in the conversation as not delivered; it comes back into the box | It starts the next turn, as on AutoByteus and DeepSeek Harness. That is what the user pressed Stop for, "never lost" is approved (REQ-010), and it also covers a teammate's message, which has no box to go back to. One visible effect: after a Stop an Antigravity agent is shown as idle, like the others, and no longer as offline | Solution Designer | Decided |
| DEC-014 | Does "never lost" also cover a runtime program that dies by itself while a message waits? | On Antigravity, Grok and DeepSeek Harness the run then ends and its waiting messages end with an error | Cover it here; follow-up | Follow-up FU-017: nobody's action causes it, it is as before this ticket on every runtime it concerns, and what the agent should do after a crash is a question of its own | Solution Designer | Decided |
| DEC-015 | Is a version of the app released with this ticket? | The Task says: no release without Ryan's word | - | Yes, a beta. Ryan, 2026-12-25, in the Solution Designer's conversation: "For this ticket we need a new release, beta release. Can you write this in the requirement and then send a message to the delivery engineer." It is cut after the merge into `personal`, by `RELEASE.md`, with the next free beta number, and so contains everything `personal` holds then. No stable release | Ryan | Decided |
| DEC-016 | How is a Grok 2 turn that took a message counted and priced? | Grok's turn total has all tokens but names one call too few when the message brings a call after a finished answer. The price step is chosen by tokens per call, so the shown cost can double (CR-006) | (1) correct the count by what Grok's own frames show; (2) take Grok's number and accept the wrong cost; (3) let the message wait for the turn's end again; (4) choose the step for such a turn in another way, for example the lowest | (1). The rule is exact in every order that was run on real Grok 2.0.25 (corrected for stopped and failed prompts in `SR-016`), and the tokens stay Grok's. (2) breaks an approved rule, (3) gives up what the ticket is for, (4) replaces a right figure by a guess | Solution Designer | Decided |
| DEC-017 | What about a message that just misses the turn on Grok 2? | Grok runs it as a prompt of its own and reports no tokens for that prompt in any frame, so they are missing from the statistics and the cost. Before this ticket the message was sent as a normal prompt, with usage | Stop Grok's prompt and send the message again as our own; accept it | Accept it, and say it in the Grok documentation. It takes a message in the last moment of a turn, about 0.2 s or less in the recordings, and it is one answer's tokens. Nothing can be read that Grok does not report, and stopping a prompt that already runs could answer the message twice or do work twice | Solution Designer; Ryan, told of this gap, on 2026-12-25 in the Solution Designer's conversation: "for only small problems, I can accept that sometimes if you think a user, they don't really care about those small issues". Rarer differences in the count of a Grok 2 turn are accepted in the same way and need no further change | Decided; accepted, low risk |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, 002, 003, 008, 013 | AC-001, 002, 007, 008 | probes |
| REQ-002 | UC-006 | AC-005 | probes |
| REQ-003 | UC-001, 004 | AC-001 | probes |
| REQ-004 | UC-001, 005, 008 | AC-001, 002 | probes |
| REQ-005 | UC-004, 005 | AC-003, 004 | probes |
| REQ-006 | UC-007 | AC-006 | probes |
| REQ-007 | UC-001, 012 | AC-009 | probes |
| REQ-008 | UC-009 | AC-010, AC-016 | probes |
| REQ-009 | UC-014 | AC-011 | existing views |
| REQ-010 | UC-010, 011, 015 | AC-012, 013, 014, 016 | probes |
| REQ-011 | UC-016 | AC-015 | `evidence/api-e2e/J-CL/` |
| REQ-012 | UC-001, 012 | AC-017 | `evidence/grok-call-count.log`, `evidence/review-grok-late-message-price.log` |

UC-003 has no criterion of its own in the app: system messages use the same queue and the same dispatch as UC-001 and UC-002, and AC-008's automated tests include one.

## Architecture Phase Input

- Paths to map: UC-001 to UC-015 per runtime.
- Constraints: one 3-second rule for all runtimes; the shared ACP code stays free of Grok names; no system-prompt change.
- Technical facts to verify in design: how Grok's re-queued message stays in the same turn; how a native command outlives its call; the end notice of a moved native command.

## Readiness Check

### Content Ready For Approval

- Every use case is listed with status, evidence and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Each use case has a supported scenario basis; rejected scenarios are recorded: `Yes`
- Product design evidence: `N/A`
- UI/UX approval: `N/A`
- Material assumptions and decisions are visible with reasoning: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none
