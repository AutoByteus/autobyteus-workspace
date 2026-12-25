# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved baseline SR-015; REQ-012 and AC-017 are new)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-016)
- Supplemental Task Artifacts Reviewed As Context: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-015, SR-016 (Grok's call count); SR-014 (beta release, two texts of the design; no code); SR-012, SR-013 (Stop on Antigravity); SR-009 to SR-011 (message box); SR-003, SR-005, SR-006 (runtime part)
- Design Review Report Reviewed As Context: `design-review-report.md`, round 11
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-011, ARCH-REV-010, ARCH-REV-009 (Pass); ARCH-REV-007, ARCH-REV-005 for the earlier parts
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-009, IR-010; IR-008 (base merge); IR-007 to IR-002 for the earlier parts
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-012`
- Current Review Round: 10
- Review Scope: `Targeted Delta Review` of `59f14dc98c..4bbc41d79b` outside `tickets/`: five source files under `B/acp` and `B/grok`, nine test files, two docs. The change answers CR-006 and changes nothing else. The shared ACP session is touched, so I also followed the new state through every place that opens, changes or ends a prompt
- Trigger: `/implementation_engineer`, IR-009 and IR-010, answering CR-006 (CRR-011) by SR-015 and SR-016
- Prior Review Round Reviewed: 9 (CRR-011, Fail)
- Latest Authoritative Round: 10
- Relevant API/E2E Revision IDs: API-REV-005
- Delivery fields: Delivery Revision ID `DR-001`; triggering evidence `release-deployment-report.md`

All paths without a root are in this ticket's folder. `S` is `autobyteus-server-ts/src`, `B` is `S/agent-execution/backends`, `T` is `autobyteus-ts/src`, `W` is `autobyteus-web`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Input admission is on every run's path, and three runtimes in two packages change.

## Review Scope

- Changed implementation and behavior reviewed: `git diff ef0fee9692..9d872a16cd`, without `tickets/` (89 files, +2893/-372).
- Files / areas reviewed: every changed source file, read whole or by its changed paths with their callers; all changed tests and fixtures; documentation; the recorded evidence of IMP-08 to IMP-17.
- Round 3: `git diff 5445e6340c..4617f48d45`, product, tests and docs read whole; IMP-18 to IMP-27.
- Round 4: `git diff a95655a730..42fcf0b2d6`: the seven web source files and their callers read whole (all four send paths, the Stop, the frame fold), all changed specs, both browser cases, three docs, IMP-28 to IMP-35 with screenshots. Commit `fb3e8c34fd` (API/E2E's Grok tests) belongs to the later test-code review.
- What I ran in round 3: `probes/review-stop-forms.mjs` (`evidence/review-stop-forms.log`).
- What I ran in round 4: `probes/review-refused-mid-text.spec.ts`, a refusal while the answer is being written (`evidence/review-refused-mid-text.log`, Pass). I did not repeat recorded checks.
- Round 5: the failure evidence, `agy-agent-run-backend.ts`, `agent-run.ts`, the input admission state, the interrupt state, and the `interrupt` of the other backends. I ran nothing.
- Round 6: `git diff ef046de0d9..6e2e61c370`, product, tests and docs read whole. The three Antigravity sources whole, with `AgyStreamProcess`, the stream converter, and the callers that rely on `isActive` and `terminate`: `AgentRun` with its interrupt and termination states, the root-shutdown fence, the run manager, the activation registry, the Team member's handle, the idle shutdown, the account launch. IMP-36 to IMP-47.
- What I ran in round 6: `probes/review-agy-stop-fence.spec.ts` (`evidence/review-agy-stop-fence.log`, 6 of 6): the agent is ended as the manager ends it, in the states a Stop adds. No recorded check covered that way; the unit file uses the exact release. Also `git merge-tree` with today's `origin/personal` and a text search for the old behavior.
- Round 7: the IR-006 diff read whole; `AgentRun`, its termination, the input admission state, the input rows, the notice dispatch, and every observer of an input's lifecycle (command registry, unsent-failure observer, Model Router, skill, tool-list and background-task notices); IMP-48 to IMP-54.
- What I ran in round 7: `probes/review-agy-notice-own-input.e2e.test.ts.txt` on the real server with the scripted CLI, with IR-006 and on the sources before it (`evidence/review-agy-notice-own-input.log`).
- Round 8: the IR-007 diff read whole; both notice services from the change to the next input, `applyDispatchResult`, and the background-task notice service; IMP-55 to IMP-61. I ran nothing: `IMP-55` contains my own probe of round 7 on the fixed sources.
- Round 9: `git show --cc` and `--remerge-diff` of the merge; the base's own changes to the shared files and to `agent-execution`; the usage and price path from Grok's report to the cost; the send path of FU-021 from the message box to the root's gate; IMP-62 to IMP-71.
- What I ran in round 9: `probes/review-grok-late-message-price.spec.ts` (`evidence/review-grok-late-message-price.log`), because nobody had checked what else reads Grok's call count.
- Round 10: the diff read whole; `acp-turn-prompts.ts` whole and `acp-agent-session.ts` where frames and effects arrive; the readers of `model_calls_in_total`; IMP-72 to IMP-81.
- What I ran in round 10: nothing on the product. I read the order of frames in the recordings of a real Grok model (`grok-edge-late`, `grok-interject`, `grok-both`, `grok-edge-parallel`) against the rule, because the implementer's cases use a scripted model. It adds one call in the first and none in the others, which is right.
- What I ran myself in round 1: `configured-skill-on-demand-loading.e2e.test.ts` (4 of 4 pass, at `9d872a16cd`), because the diff changes it and no recorded run contains it; `git merge-tree` with `origin/personal` @ `13324d3376`; sizes, imports and dead-name searches. I did not repeat recorded checks.
- Explicit exclusions: the running app, live providers and WSL. API/E2E's test commits belong to the later test-code review.

## Use Cases And Behavior Basis

- Approved requirements basis understood: a message to an agent that waits for a long shell command is read within 6 s in the same turn, and the command keeps running. The app's message box sends to a working agent when there is something to send, and offers Stop when there is not; Enter only sends. Codex, Antigravity, DeepSeek Harness and Grok 1 still deliver nothing into a running turn. On Antigravity a Stop now ends the turn and the program, not the run: the first waiting message starts the next turn, in the same conversation (AC-016, DEC-013).
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: Yes, round 11
- Behavior-basis status: `Confirmed`. CR-003's open question is decided (DEC-013)
- Changed by the merge: the base now counts Grok's model calls and chooses the price step by the average call (autobyteus-687, REQ-030 and AC-028 of `tickets/done/token-area-per-provider/`). This is approved behavior of the merged product
- Changed or newly discovered behavior: a platform notice (skill or tool list) that waits behind a stopped turn also starts the next turn by itself. This follows from the approved rule, see C-15
- Remaining material ambiguity: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Behavior |
| --- | --- | --- | --- |
| UC-001, 002, 003 | Confirmed | One queue for all senders: `AgentRun.claimNextInput` (`S/agent-execution/domain/agent-run.ts:357`) → backend. The watch tries 3 s after the message's arrival, then 1 s after each try ended (`B/shared/unread-message-watch.ts`). Claude: `backgroundTasks(toolUseId)`. Grok 2: `_x.ai/interject`, then `_x.ai/terminal/background`. AutoByteus: `Agent.moveRunningCommandsToBackground` | - |
| UC-004, 005 | Confirmed | AutoByteus: `BackgroundProcessManager.takeOver` registers the command with `kill -- -<pid>` and records one end (`T/tools/terminal/background-process-manager.ts:135`). The end notice names the same stop command. `run_bash` → `takeEndsSince(mark, command)`: a call that names the group waits for the recorded end and returns it. Claude: the CLI's own task, with the text of `runningCommandMovedNote` | - |
| UC-006 | Confirmed | No try before 3 s. The offer to move is withdrawn when the foreground part ends (`T/tools/terminal/command-execution/shell-command-executor.ts`, `withdraw`) | - |
| UC-007 | Confirmed | Claude: `PreToolUse` hook refuses while `movedForUnread`. AutoByteus: `run_bash` returns `not_started` until `messagesTaken()` before the next model request (`T/agent/loop/llm-phase.ts:237`) | - |
| UC-008 | Confirmed | Every open `run_terminal_command` call gets its own request (`B/acp/session/acp-running-turn-delivery.ts:61`) | - |
| UC-009 | Confirmed | Claude and Grok: the message ends with the turn; Grok's resent prompt is cancelled in the stopping turn. AutoByteus: the closed intake refuses it and it starts the next turn. The watch is cleared at Stop on all three. Antigravity: `interrupt` sets `stopped`, asks the program to end, closes the turn and only then delivers `TURN_INTERRUPTED` (`agy-agent-run-backend.ts`) | - |
| UC-010 | Confirmed | Antigravity, DeepSeek Harness and Codex never answer `{ settled }`, so the admission walks as before. Grok 1 or an unreadable version gives no `runningTurnMessages`. Antigravity at Stop: the delivered end lets `AgentRun` claim the next entry → `startTurn` → `openProgram` waits for the proven end, then opens `--conversation` → `TURN_STARTED` → text. The entry behind it follows after that turn. One queue for all senders, so a teammate's message is covered (`IMP-46`) | - |
| UC-011 | Confirmed | Only `Bash`, `run_terminal_command` and `run_bash` are moved | - |
| UC-012 | Confirmed | `AcpTurnPrompts` keeps Grok's prompts in the turn while a message is expected, and uses up only a message settled as `runs_next` (AR-008) | - |
| UC-013 | Confirmed | `waiting_in_turn` frees the claim. The walk skips it in the active turn only and stops at it in any other turn, so the order holds for refusals and Stop | - |
| UC-014 | Confirmed in code | Claude takes the real start from the hook's `duration_ms`; AutoByteus uses the call's start. The card shows the result as given. The app itself is not checked | - |
| UC-015 | Confirmed | `/compact` is refused into a running turn, `acp-agent-session.ts:197` | - |
| UC-016 | Confirmed | Enter or button → `resolveAgentPrimaryAction` (`send`) → `activeContextStore.send` → the run kind's send → `beginLocalUserSubmission` → node. "Sending" ends at the `AGENT_COMMAND_ACK` (standalone) or in `acceptLocalSubmission` (Team, Org, held); a peer run never sets it. Refused: `showFailedSend`; the status, cards, tray and task count of a working agent stay. Not delivered: draft back, unchanged. Stop: `interruptGeneration` asks only for Running; `runInterrupt` refuses a second press | - |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 to 008, 013, 014 | User / System | User, another agent, or the platform | Tell a working agent something that matters now | Composer, `send_message_to`, notices | Normal | As the use-case table | Read in the turn, command runs on | Requirements; probes; IMP-08 | Supported Normal Scenario | Use |
| SC-2 | UC-009 | User | User | Stop the turn | Stop | Normal | As the use-case table | Turn ends, moved command stays | REQ-008 | Supported Normal Scenario | Use |
| SC-3 | UC-012 | User | User | Message as Grok finishes | Composer | Explicit Edge | `steer_settled` → `remote-turn-` prompt | Answered once, same turn | Seven recordings | Supported Explicit Edge Scenario | Use |
| SC-4 | UC-016 | User | User | Write to a working agent, or stop it | Message box, desktop and phone | Normal | As the use-case table | Sent into the turn; empty box stops | Ryan, DEC-009; J-CL-01; IMP-31 | Supported Normal Scenario | Use |
| SC-5 | UC-016 | User | User | The node refuses that message (its Task is being closed) | Message box | Explicit Edge | Refusal → `showFailedSend` | Error shown, turn untouched | AR-009; AC-015 | Supported Explicit Edge Scenario | Use |
| SC-6 | UC-009, 010, 016 | User | User | Correct a working Antigravity agent, then stop it so that it acts on the correction | Message box, then Stop | Normal | Send → queued → Stop → the next program | The message is the next turn | REQ-010, AC-016; J3-STOPQ-AGY | Supported Normal Scenario | Use |
| SC-7 | UC-009, 010 | User / System | User, or the platform | End the agent, quit, save Team settings or close its Task right after a Stop | Terminate, app quit, Team settings, Task | Normal | Fence or exact release → `terminate` | Accepted only when no program is left | AC-016; MP-004 | Supported Normal Scenario | Use |
| SC-8 | UC-001, UC-012, REQ-007 | User | User | Add something while a Grok 2 agent writes its answer | Message box | Normal | Send → interject → Grok answers it in the same prompt → its turn total → call count, price step, cost | Answered in the turn; its usage counted and priced right | `grok-edge-late.log`; base REQ-030 | Supported Normal Scenario | Use |
| CT-1 | TESTING.md, "Using the test catalog" | Contract | Implementation Engineer | The plan names every group whose tests the change touches | Handoff | - | API/E2E works from the union of both picks | - | `TESTING.md:172` | Contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `moveShellCommands` awaits each request in one loop. One refused request would keep the later commands from being moved | SC-1, UC-008 | A user messages Grok while it runs parallel commands. The case needs Grok to refuse the first request, and it does not | None shown | `evidence/grok-mcp.log:25-28`: asked to move an MCP call it cannot move, Grok answers `{"result":{}}` and the call runs on. Every other recorded answer is `{}` too | `Reject` | - | The refusal the case needs is not Grok's behavior. A Grok that answers nothing for 30 s would also not take the message |
| C-02 | A Grok `remote-turn-` announcement gives no note any more; Grok 1's text comes in that announcement | UC-010 | A Grok 1 agent wakes itself | Its own wakes are named `task-completed-…`, which keep their note | Grok 1 replay tests; `grok-build-prompt-signals.test.ts` | `Reject` | - | Preserved behavior holds |
| C-03 | A goal's empty wake between a settlement and the message's prompt ends the turn early | UC-012 | - | The message is answered in the next turn; nothing is lost | SR-006, Risks; `grok_build_runtime.md`, "One known limit" | `Reject` | - | Accepted, recorded design decision |
| C-04 | `takeOver` when the run ended in the same instant opens a log after the folder was removed | SC-1 | Needs the run's end between the move and its next microtask | A leftover temp file | `background-process-manager.ts:135-147` | `Reject` | - | A coincidence nobody produces; the group is still stopped |
| C-06 | A stopped moved command's end is missing from the stop call's result, and a notice starts a second turn | SC-1, UC-005, REQ-005 | The agent stops the outdated command; no coincidence | `run_bash` → `takeEndsSince` → the end is recorded after the call returned → notice | BAM-03, J-AB-04, `evidence/review-stop-end-origin.log` | `Promote` | This ticket | CR-002, resolved in round 3 |
| C-07 | A stop that does not name the group (`pkill`, a variable, a script) can leave the end to a notice, so the agent answers twice | SC-1, UC-005 | The agent has the exact stop command from the call's result, and again from every notice. It must set that aside and find another way | The command stops and its end is told once; the cost is one extra turn | `evidence/review-stop-forms.log`: `pkill -f` 4 of 5 | `Reject` | - | Accepted limit, stated in `terminal_tools.md`. The design promises the end for the command it gives |
| C-08 | A stop the command ignores keeps the call 1 s; so does a call that names `-<pid>` for another purpose | SC-1, UC-005 | An agent stops a program that handles TERM slowly | At most about 1 s more in one call; the task stays listed as running | Same log: 1.08 to 1.10 s, then `kill -9` reports the end | `Reject` | - | Accepted limit. CR-002's point 2 protects calls that do other work, and they do not wait |
| C-09 | The rule reads the text of the agent's command to know that it stops the group | UC-005 | - | A form the text test misses falls back to C-07 | Same log: plain, `-TERM`, quoted, redirected and "stop, then rerun" all give the end in the call, 40 of 40 | `Reject` | - | A design preference without a shown failure. The text only decides whether to wait, never what is reported |
| C-10 | A refused send stands above earlier messages still marked "Queued" | SC-5 | A refusal while earlier messages wait | The order looks unusual for some seconds; each message shows its own state, and nothing is lost | `evidence/IMP-31-message-box/MB-01-refused-after-two-waiting.png` | `Reject` | - | It follows from the tray's rule (waiting messages stand after the rows); reviewed in the design |
| C-11 | A status that arrives while a held (mention) send waits for its answer enables Send again; a second press would send twice | SC-4 | Needs a mention that takes seconds, a status in that time, and a second press on a text the user has just sent | A repeated send | `applyLiveAgentStatusEvent`; design DS-011, "as today" | `Reject` | - | Three things must meet; unchanged rule |
| C-12 | A held send refused for another reason than `COLLABORATOR_ADD_FAILED` shows its error twice (standalone) | SC-5 | A mention in a message the node then refuses | One error too many; the message is shown and nothing is lost | Projector and `failLocalSubmission`, the same on the base | `Reject` | - | Accepted in the design's walk; unchanged by this ticket |
| C-13 | A failed Team send puts its text over a draft typed while it was on its way | SC-5 | The user types in the milliseconds before a refusal | The new letters are lost | `agentTeamRunStore.ts`, catch; the same on the base | `Reject` | - | A coincidence in an answer of under 0.3 s (`IMP-31`) |
| C-14 | Stop on Antigravity loses the messages that wait for the turn's end | SC-6, REQ-010 | See the reality check above; no coincidence | The text is gone from the page, the box and the stored conversation | R3 evidence; `agy-agent-run-backend.ts:111, 140` | `Promote` | This ticket: REQ-010 is in scope and fails, and the ticket's message box exposes the old loss to every user | CR-003, resolved in round 6 |
| C-15 | A skill or tool-list notice behind a stopped turn starts a turn the user did not ask for (the implementer's point 2) | SC-6, UC-010 | A skill is edited while the agent works, then the user stops it | One short turn in which the agent rereads the skill | Notice feature AC-001: "the first input after the current turn ends, as an agent message would"; REQ-010; `agy-skill-update-notice-transport` 2 of 2 | `Reject` | - | It is the approved rule, and what the other runtimes with a queue do. The old expectation described the loss. The change of the test is right |
| C-16 | A Stop that cannot prove the program's end: the page shows Idle, though the run has ended (point 3) | SC-6 | Needs a program that survives SIGKILL for 5 s, or an unreadable process table | The Stop shows its error. A read of the status answers `offline` at once. The next message releases the old program first, or is refused with a reason | `evidence/review-agy-stop-fence.log`; the unit case of the failed Stop | `Reject` | - | No message or program is lost, and nothing the user does next goes wrong |
| C-17 | A second Stop while the conversation reopens has no effect | SC-6 | An impatient user | The status is `initializing`, so the box offers no Stop. The node answers "no active turn" and the message runs | `agentPrimaryAction.ts`; same log | `Reject` | - | Same as during any start. The turn can be stopped once it runs |
| C-18 | Terminate or quit while the conversation reopens lets the turn start for an instant | SC-7 | The user ends the agent within about 2 s of a Stop | The fence waits for the start, interrupts the turn before its text is written, cancels what waits; no program is left | Same log: `sent` holds only the first message; design walk, "reopens" | `Reject` | - | As designed; Claude and ACP do the same |
| C-19 | `terminate` between the end of the opening and the next line of `startTurn` could publish a start on an ended run | SC-7 | Needs a call in the same microtask gap | One stray start | Read in the code | `Reject` | - | A coincidence nobody produces; no program is left |
| C-20 | Three test texts still say that a Stop takes an Antigravity run offline | Contract: tests state the present behavior (the "No stale tests" check; IR-005 corrected the same text in five other files) | Anyone who reads them | A reader learns the old lifecycle. No assertion is wrong | See CR-004 | `Promote` | This ticket | CR-004 |
| C-21 | A notice that waits as a message of its own is recorded as delivered although the program never got it | SC-7; the notice feature's rule "a failed delivery keeps the change pending" (REQ-013 of the skill notices) | A skill changes while the agent works. The user stops the agent, it goes on by itself with the notice, and he ends it. At most one coincidence; the reopening takes about 2 s | `startTurn` answers `forwarded: true` → the input state tells the observer `forwarded` → the notice service records the new version as seen → a later message says nothing | Probe: before IR-006 told, with it not told | `Promote` | This ticket: IR-006 introduced it | CR-005, resolved in round 8 |
| C-22 | A member's release during the opening ends the message "cancelled", not "interrupted" (the implementer's question 1) | SC-7 | A member is stopped from Settings right after a Stop | No turn exists, so nothing can be interrupted; the messages behind end the same way | `CANCELLED_START`; every `terminate` that can meet a start fences the input first (`forceReleaseRuntime`; the manager's fence; `prepare` waits for the start) | `Reject` | - | Right. TR-001 asked for no error, and the missing notice is FU-020 |
| C-23 | The conversation shows such a notice twice: in the turn that was cut off, and in the turn that tells it | SC-7 | The same sequence as C-21 | Two "Skill updated" rows, each in its own turn; no error, nothing lost | `IMP-55`: 2 rows with the fix, and 2 on the sources before IR-006 | `Reject` | - | Neither IR-006 nor IR-007 brings it. The first row stands in a turn marked as stopped, like any message of a stopped turn |
| C-24 | `BackgroundTaskNoticeService` settles on `forwarded` and does not read the new field | SC-7 | It needs a background-task notice on a run that sets the field | None | Only AutoByteus runs post these notices; only the Antigravity backend sets the field, and it declares them `unsupported` | `Reject` | - | Not reachable |
| C-25 | A message that waits behind the cut-off notice could start before the notice is pending again | SC-6 | A user writes while the notice waits, then stops twice | None | `settle(false)` runs inside the `forwarded` fact, before the next message is claimed | `Reject` | - | That message carries the notice |
| C-26 | Grok's call count is one short for a turn that took a message while it wrote (FU-022). The server divides by it to choose the price step | SC-8 | A user writes one more line while Grok answers, in a long conversation. No coincidence | `modelCalls` 1 for two calls → the average prompt looks twice as long → above 200,000 the doubled price | `IMP-70`; `grok-edge-late.log`; my probe: $0.97 instead of $0.49 | `Promote` | This ticket: before it, the message was a prompt of its own and was counted and priced right | CR-006, resolved in round 10 |
| C-27 | Two messages sent on one run's stream without waiting for the first answer can be admitted in reverse order (FU-021) | SC-1, UC-013 | Needs a second send within milliseconds of the first. The box holds the next send until the node has the first; a tool call waits for its result | The order changes | `IMP-69`: 1 of 11, and with a delay put in. The path is base code | `Reject` for the source | Follow-up FU-021 | No sender of the product does this. The test does, so the test must wait: see Residual Risks |
| C-28 | The three hand-merged Claude hunks could drop one side's behavior | SC-1; autobyteus-687 | - | None | `claude-session.ts`: `processOpened()`, then `openProcessStateOf`; billing read once per process; the warning lives in `claude-session-process.ts:128` | `Reject` | - | Both sides are there |
| C-29 | Two orders are counted one call too high: a reply with its tool call before its text, and a Stop between two tool calls of one unfinished reply right after a message | SC-8 | The first was found in none of 514 local Grok sessions; the second needs several things in the same second | One call too many; the cost at most too low for one turn | `design-review-report.md`, Residual Risks; `grok_build_runtime.md` | `Reject` | - | Accepted by DEC-017, stated in the doc |
| C-30 | A message that just misses the turn has no usage at all | SC-3 | A user writes in the last 0.2 s of a turn | One answer's tokens are missing | Grok reports none in any frame | `Reject` | - | Ryan was told and accepts it (DEC-017) |
| C-31 | The new state could survive into the next prompt or count for a prompt that has ended | SC-8, UC-012 | A message runs as a prompt of its own in the same turn | A wrong count in the next prompt | `startedPrompt` opens every prompt with zero, in all three places; `agentSent`, `countCallAfterAnswer` and the getter ignore an ended prompt; the payload is built before the prompt is marked ended | `Reject` | - | Two unit cases hold it |
| C-05 | The Test Impact Plan lists three groups as unaffected whose tests the change edits | CT-1 | The plan's author, on every ticket | See CR-001 | See CR-001 | `Promote` | This ticket | CR-001, resolved in round 3 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Rounds 1 to 4 as recorded. Round 6: Stop, reopening, failed opening, failed Stop and `terminate` traced in each state. Same journey on real `agy` 1.6.4 (`IMP-44`) and for a Team member on the scripted one (`IMP-46`) | None |
| Runtime correctness, round 8 | 1 | Pass | A notice cut off before its text: `startTurn` answers with `interruptedBeforeDelivery` → the `forwarded` fact carries it → both services settle as not delivered, so the change is pending and nothing stays in flight → the next message's preface tells it. Shown on the real server for a skill and a tool list after Terminate (`IMP-55`), and for a Stop on a run that lives on (`IMP-56`) | None |
| Runtime correctness, round 9 | 1 | Pass since round 10 | The merge itself is right (C-28). Together, the two sides gave a wrong call count and cost on Grok 2 (CR-006) | None |
| Runtime correctness, round 10 | 1 | Pass | Answer text → message settled as taken → one call more; a tool call in between → none; `turn_completed` → Grok's number plus these calls, one less after Stop or an error without a tool call → price step and statistics. Real server and real Grok 2.0.25: 1 call and $0.96 before, 2 calls and $0.48 after (`IMP-72`); 60 of 60 scenarios on both Grok lines (`IMP-78`) | None |
| Ownership, round 10 | 4 | Pass | The session's prompt tracker states what happened; only Grok's builder knows what Grok's number leaves out. The shared price rule and the records are unchanged | None |
| Matches approved supplemental artifacts | 1 | Pass | Frames and order match `evidence/grok-names-*.log`, `claude-hooks-*.log`; `IMP-08` on the real CLI | None |
| Data contract followed | 2 | Pass | `AgentRunBackendInputWaiting`, `RunningCommandMoved`, `CommandNotStarted`, `BackgroundTaskStart.stopCommand?`, `mayBeResentMessage`: each has the writer and reader the design names | None |
| Persisted-data decision followed | 2 | Pass | `Not Affected`; no stored shape changes | None |
| Reusable owned structures | 2 | Pass | One watch, one file of notes, one duration format; one form for every failed send (`showFailedSend`) | None |
| Shared-structure tightness | 2 | Pass | `CommandRunOutcome` and the executor's results are tagged unions without spare fields | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-012 run through the owners the design chose | None |
| Off-spine concern clarity | 3 | Pass | Watch and notes serve their owners | None |
| Task design health assessment preserved | 4 | Pass | `Missing Invariant`; the three small refactors are done | None |
| Ownership boundary | 4 | Pass | Round 6: the backend decides when a program is opened, the factory how. `state` and the kept program are two facts with one writer; the old pair of flags is gone. The one-dispatch check lives only in `claimNextInput`. The held-back rule has two owners by design (Claude's CLI, the native turn), with the reason in the design's overlap table | None |
| Existing capability reuse | 4 | Pass | `AcpClientConnection.extension`, `BackgroundProcessManager` and the notice are extended | None |
| Repeated coordination ownership | 4 | Pass | Timing only in `UnreadMessageWatch`. The status after a failed send is decided only in `failLocalSubmission`; the Team store's own call is gone | None |
| No unjustified duplication | 4 | Pass | `keepAfterForeground` serves both paths; the box has no second list of conditions for Running | None |
| Empty indirection | 4 | Pass | `ForegroundCommandControl` keeps tools from importing the turn | None |
| Authoritative Boundary Rule | 4 | Pass | The backend moves commands only through `Agent`; sessions do not reach into the watch | None |
| Dependency graph | 5 | Pass | IMP-17: 76 / 220 / 254 reciprocal folder pairs at depth 1, 2, 3, base = candidate, 0 new, exit 0 (only that log was committed after the tested commit). The one "review" line, 430 → 433, is this ticket's three new files joining as their neighbors do. No Forbidden row of the design is used. `claude-command-backgrounding.ts` takes its hooks type from `claude-sdk-client.ts`, the direction its neighbor already uses | None |
| Dependency graph, round 4 | 5 | Pass | IMP-35: no new reciprocal folder pair, exit 0; its one "review" line is the server group from round 1. New edges in the web: projector → `pendingTray.ts`, `localUserSubmission.ts` → `AgentStatus` as a value. Neither points back; no store is imported by `runSubmission` | None |
| Dependency graph, round 6 | 5 | Pass | IMP-47: no new reciprocal folder pair, exit 0; the "review" line is the one from round 1, with no Antigravity file. The backend gets the opener as a function and does not import the factory; it imports `AgyStreamProcess` as a type only | None |
| Dependency graph, round 9 | 5 | Pass | IMP-63, against the merged base: no new reciprocal folder pair, exit 0; the "review" line is the one from round 1 (433 → 436, this ticket's three files) | None |
| Dependency graph, round 10 | 5 | Pass | IMP-81: no new reciprocal folder pair, exit 0. The new type stands beside the context that carries it; no ACP file imports from Grok | None |
| Visible dependencies | 5 | Pass | Constructor inputs; `agentInitialized` is set by the launcher before a session can exist | None |
| Interface clarity | 6 | Pass | `AgyProgramOpener` hands over the program before it starts, so it can always be stopped. One subject each; claims are identified by entry sequence, tool calls by id | None |
| Separation of concerns | 7 | Pass | New concerns have their own files | None |
| File placement | 7 | Pass | As the design's file mapping | None |
| Flat-vs-over-split | 7 | Pass | Eight new source files, each with one owner | None |
| Naming | 8 | Pass | "Unread message", "move to the background" are in `GLOSSARY.md` and used the same way in code; `showFailedSend` says what it does | None |
| Patch-on-patch complexity | 9 | Pass | The superseded `startedBy` rule is gone, not wrapped | None |
| Test scenarios clear and requirement-aligned | 11 | Pass | Admission, watch clock, join, Stop, resent message, moved command (rounds 1 to 3). Round 4: the rule's table, Enter and button, two sends in a row per run kind through the real composer (Org) and store (Team), refusal with an open command, failure order, Stop with a draft. 17 of 199 failed on the unchanged source | None |
| Fixtures reusable | 11 | Pass | `fake-acp-agent.mjs` can echo a request's parameter; existing scripts do not use the form. `ended-shell-call.ts` is shared by four files | None |
| Test scenarios, round 6 | 11 | Pass | All cases of design guidance 16 exist and enter through a real `AgentRun`. Seven broken copies of the backend each fail them (`IMP-38`) | None |
| No stale tests | 11 | Pass, one Low | Round 6: assertions are current; three texts are not (CR-004). Reads of removed getters are replaced by behavior. The three specs and two browser cases that stated the old Stop rule are updated; the other browser probes press Stop only with an empty box | None |
| Test Plan And Placement: outside the picked groups | 11 | Pass | IR-004's eleven changed test files are in the picked groups `composer`, `streaming`, `agent-runs`, `teams`, `orgs`, `phone`, each with a decision; the groups' specs ran in the whole web suite (`IMP-28`) | None |
| Test Plan And Placement, round 6 | 11 | Pass | Every changed test file is in a picked group and has a decision. `agy-stop-keeps-the-run.test.ts` is in the group's folder and says what it proves; the stub is in `tests/helpers/` | None |
| Test scenarios and placement, round 8 | 11 | Pass | One case per service through a real `AgentRun`; it also proves that a later change is still sent. Removing any of the three parts of the fix fails its case (`IMP-56`). The four groups touched are in the plan; the helper is in `tests/helpers/` | None |
| Test plan, round 9 | 11 | Pass | The merge's rerun plan covers the four places the sides meet; two differences are stated. The two changed Grok files are in the plan; their expectation belonged to CR-006 | None |
| Test scenarios and plan, round 10 | 11 | Pass | 33 recorded orders over the real tracker and builder, four session cases with real frame order, one price case, and the real-Grok scenarios, which expect one call per request again. Without the tool-call note 11 cases fail (`IMP-79`). Groups and decisions are in the plan; the new file is in its group's folder | None |
| Test Plan And Placement: folders and names | 11 | Pass | Rounds 1 to 3 as recorded; IR-004 adds no test file | None |
| Test Plan And Placement: catalog | 11 | Pass | The check is OK (IMP-35, IMP-47, IMP-60) | None |
| API/E2E readiness | 11 | Pass | Web suite: 7577 pass; one failure was an old-rule spec, since updated (`IMP-28b`), the other is FU-015, which `origin/personal` also has. Conversation order, typechecks, guards, AC-015 on a built node (4 of 4) and the Stop and send browser cases pass. Round 6: IMP-36 to IMP-47; the reproduction turned from `LOST` to `kept`, `SDD-20` is green. Round 8: whole server unit suite, typecheck and build pass (`IMP-57`, `IMP-59`) | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines, `ef0fee9692` → `9d872a16cd`. Every changed source file is within the limit; the largest change to one file is 106 lines. The files not listed are below 400 lines and passed the same checks. Round 3: `T/tools/terminal/background-process-manager.ts` is now 267 lines. Round 4 (`42fcf0b2d6`): the seven web files change by 2 to 23 lines each and stay under 500. Round 6 (`6e2e61c370`): below. Round 8 (`c03c382bc2`): the four files change by 1 to 6 lines; the two notice services are at 344 and 369. Round 9 (`569d39421b`): `claude-session.ts` 485; no other source file was edited by hand but `claude-open-process-state.ts` (one name). Round 10 (`7039a7c840`): `acp-turn-prompts.ts` 133, `grok-build-usage.ts` 88, `acp-agent-session.ts` 497.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/agent-execution/domain/agent-run.ts` | 481 | 496 | Pass | Pass | Pass | Pass | - | None |
| `B/acp/session/acp-agent-session.ts` | 439 | 497 | Pass | Pass | Pass: sending, watching and moving are in `acp-running-turn-delivery.ts`, turn membership in `acp-turn-prompts.ts` | Pass | - | None |
| `B/claude/session/claude-session.ts` | 499 | 494 | Pass | Pass | Pass | Pass | - | None |
| `S/agent-execution/input/agent-run-input-admission-state.ts` | 486 | 463 | Pass | Pass | Pass | Pass | - | None |
| `T/agent/loop/llm-phase.ts` | 467 | 468 | Pass | Pass | Pass | Pass | - | None |
| `T/agent/loop/tool-phase.ts` | 422 | 423 | Pass | Pass | Pass | Pass | - | None |
| `B/antigravity/backend/agy-agent-run-backend.ts` | 264 | 361 | Pass | Pass (+134/-47) | Pass: one file is right (guidance 15); the opening itself is the factory's | Pass | - | None |
| `B/antigravity/backend/agy-agent-run-backend-factory.ts` | 209 | 234 | Pass | Pass (+59/-33) | Pass | Pass | - | None |
| `B/antigravity/stream/agy-background-task-monitor.ts` | 116 | 112 | Pass | Pass | Pass | Pass | - | None |
| `W/stores/agentTeamRunStore.ts` | 499 | 498 | Pass | Pass | Pass | Pass | - | None |
| `W/components/agentInput/AgentUserInputTextArea.vue` | 413 | 414 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Grok 1's second `session/prompt` is the standard ACP path of a supported version |
| No legacy old-behavior retention in changed scope | Pass | - |
| Dead code removed in the touched files and modules | Pass | No use of `isSendCancelled`, `isClaimForEntry`, `queuedEntryCount`, `isInterruptRequested`, the two `pendingCount` getters or `setMcpServers?` is left. `activeTurnOrigin` still has a reader (`acp-agent-run-backend.ts:178`). Round 4: the Team store's status call, the refusal's `handleError` call and the draft rule in `interruptGeneration` are gone; `withdrawOwnSend` still serves the not-delivered path. Round 6: `active`, `processAlive` and the monitor's `stopped` are gone |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, and done in this change
- Why: `agent_execution.md` has the table per runtime and the calls that still hold a message (AC-014). `grok_build_runtime.md`, `terminal_tools.md`, the other runtime pages and `GLOSSARY.md` match the code. The box's rule is in `W/docs/agent_execution_architecture.md`, `agent_integration_minimal_bridge.md` and `chat.md`. Round 6: `antigravity_cli_runtime.md` has the new section, and `agent_execution.md` no longer names Stop as its example of an ended run; both match the code. Round 8: the two notice pages, `agent_execution.md` and `antigravity_cli_runtime.md` name the new case and match the code. Round 9: `docs/design-cases.md` has Cases 64 to 74 once each, with the reference to Case 70 corrected. Round 10: `grok_build_runtime.md` states the rule, its limits and the message without usage. One sentence is left for delivery's docs sync: `docs/modules/token_usage.md`, Grok 2.x, says the total adds "the calls that the turn report names". It now also adds those that a taken message brings.
- Files or areas likely affected: `docs/design-cases.md` needs new case numbers at integration (Residual Risks).

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | `Confirmed` | A failed resent prompt fails the turn once: `AcpTurnPrompts.promptEnded`, `acp-join-running-turn.test.ts:187`, and the recording `evidence/grok-names-error.log` |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: `10` / 10. Category 1 rises from 7 to 10 because CR-006 is resolved.

## Findings

No open finding.

### Resolved in round 10

- **CR-006** (was High, category 1): on Grok 2 a message sent while the agent writes made the shown cost too high, because Grok names one call too few and the merged base chooses the price step by tokens per call.
  1. The Solution Designer decided to correct the count from the order of Grok's own frames (REQ-012, AC-017, DEC-016). Tokens, price rule and records stay.
  2. It is built and shown on real Grok 2.0.25 through the real server: 2 calls at the standard step, half the cost of before (`IMP-72`).
  3. It also holds when the turn is stopped or fails (SR-016; `IMP-76`, `IMP-78`).
  4. The two test files expect one call per request again, and the wrong comments are gone.

### Resolved in round 8

- **CR-005** (was High, category 1): a skill or tool-list notice that waited as a message of its own was recorded as delivered although the program never got it. Its required action holds:
  1. The notice stays pending and goes with the next message, for skills and for tool lists. `nextInputToldTheAgent` is false before and true after, in my probe and in the implementer's (`IMP-55`).
  2. The user's message still ends interrupted without an error, and the messages behind it follow (`agy-stop-keeps-the-run.test.ts`).
  3. `forwarded` is still sent, so no notice stays in flight on a run that lives on; both new cases send a later change (`IMP-56`).

### Resolved in round 7

- **TR-001** (Medium, from the test-code review): ending the agent while its conversation reopens shows no error any more. My probe gives `failures: []` (`IMP-48`); real `agy` 1.6.4 at three delays shows no `ERROR` frame, no stored error and no program left (`IMP-53`). A start that really fails still shows its error (two new unit cases). API/E2E still repeats `J4-TERM` in the app.
- **CR-004** (was Low, category 10): the three texts are corrected in `01f3dca144`.

### Resolved in round 6

- **CR-003** (was High, category 1): Stop on Antigravity lost the messages that wait for the turn's end. Its required action holds:
  1. The behavior is decided: the message starts the next turn (DEC-013, AC-016).
  2. It is fixed at the owner of the run, not in the page, so every sender is covered. The queue lives on because the run does; no refusal is offered again and again, because a failed opening ends the run and each waiting message ends once with an error.
  3. Evidence: the same probe shows `LOST` before and `kept` after (`IMP-36`, `IMP-37`); two messages in order on real `agy` (`IMP-44`); the user's and a teammate's message for a Team member (`IMP-46`).

### Resolved in round 3

- **CR-002** (was High, category 1): on AutoByteus the end of a stopped moved command was missing from the stop call. Its four points hold:
  1. The stop call has the end and nothing is left for a notice: 20 of 20 with the note's command (`evidence/review-stop-forms.log`), 30 of 30 in `IMP-26`, and BAM-03 passes.
  2. Other calls do not wait while a moved command runs: the "no wait" case covers `echo`, `tail`, `kill -0` and a longer pid.
  3. The end no longer depends on the 300 ms limit; a case delays the process table by 700 ms.
  4. The tests stop the command through `run_bash` and read its result.
- **CR-001** (was Low, category 11): the plan now picks `skills`, `server-lifecycle` and `runtime-management` and decides on their four files. It also lists three live-gated files that were not run.

## Follow-ups

- `FU-022` is not a follow-up: it was CR-006 and is fixed. `FU-021` is one: no sender of the product overlaps two sends
- Follow-ups this review added: None. `FU-017` (the program ends by itself) stays outside this ticket by DEC-014; `IMP-44b` shows it on real `agy`. `FU-016` (Codex, API/E2E) is rightly outside this ticket: no Codex source changes

## Classification

`N/A` (Pass). `Large` / `High` stay right.

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- Not run by anyone: WSL. On real Antigravity: a teammate's message (the notice of CR-005, a Team member and a refused reopening ran in API-REV-005). By the code, the fix also covers a moved command on WSL: it waits for the shell's exit as the executor reports it, not for a host pid. My round 2 text said the opposite. A `run_in_background` task on WSL keeps its old limit.
- The accepted limits C-07 and C-08.
- Ending an agent while its conversation reopens waits for that start, up to its 60 s limit (design). Normally it takes about 2 s.
- After a Stop, when the conversation is gone or the sign-in has ended, the first message fails with the reason and the next one restores the run (accepted in the design).
- For API/E2E's next round: the first case of `agy-stop-waiting-messages.e2e.test.ts` sends two messages without waiting for the first answer, which no sender of the product does, and failed once in 11 runs (`IMP-69`). `sendWaiting` should wait for each acknowledgment before the next send.
- After the merge nobody ran: the app, the browser cases, the files that need a real model or account, WSL. API/E2E has not run on the merged tree, IR-009 or IR-010. `test:conversation-order` is red on `personal` itself, with the same 8 cases (autobyteus-953 `FU-004`).
- `design-spec.md:578` still describes the first mechanism ("watches the shell's pid"). Its promise holds; `terminal_tools.md` has the current rule.
- No real node refusal was provoked. The tests and `IMP-31` make the refused answer on the page's side, in each stream's own shape.
- AC-015 is now proven on Claude, Codex, Grok 2 and AutoByteus (API-REV-003).
- FU-013 (Enter of an input method) and FU-014 (peer run) stay follow-ups: both behave the same for an idle agent. For a working agent the old Enter was worse, because it stopped the agent.
- Grok's extension methods are not a public contract (RSK-001). Only 2.0.25 was run.
- A later Grok may count the call itself; the turn would then be counted one too high. `grok-build-real-versions.e2e.test.ts` compares with the requests the model received and fails with such a version, but it runs only on demand.
- `acp-agent-session.ts` (497) and `agent-run.ts` (496) have room for three or four lines. The next addition to either needs its own file.
- `origin/personal` is merged at `5e77d09f71`. A later base needs its own merge check.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 10
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10` / 10; every category 10, no open finding
- Recommended Recipient: `/api_e2e_engineer`
- Notes: `task_size=Large`, `architectural_risk=High`, unchanged.
