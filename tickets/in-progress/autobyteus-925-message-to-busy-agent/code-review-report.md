# Code Review Report

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (round 5). The source audit below is round 4's `Implementation Review`; round 5 changes only what it names
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved, SR-011; UC-016 approved by Ryan, DEC-009)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-011)
- Supplemental Task Artifacts Reviewed As Context: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-009, SR-010, SR-011 (message box); SR-003, SR-005, SR-006 (runtime part)
- Design Review Report Reviewed As Context: `design-review-report.md`, round 7
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-007 (Pass); ARCH-REV-005 for the runtime part
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-004 (message box); IR-002, IR-003 (runtime part)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: 5
- Review Scope: `N/A` (failure-origin round). Round 4 was a `Full Re-Audit`
- Trigger: `/api_e2e_engineer`, API-REV-003, `Fail`
- Prior Review Round Reviewed: 4 (CRR-004, Pass)
- Latest Authoritative Round: 5
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-003
- Delivery fields: `N/A`
- Failing Case IDs: `J3-STOPQ-AGY`, `SDD-20`, `J3-STOPQ-NODE` (UC-010, REQ-010 "never lost"; reached through UC-016, REQ-011)
- Exact Failing Commands / Execution Mode: `node probes/api-box-journeys.mjs stopq antigravity` (app, real Antigravity); `pnpm -C autobyteus-web test:e2e:send-delivery --cases SDD-18,SDD-19,SDD-20`; `node probes/api-stop-queued-node.mjs <repo dir>` (this commit and the base)
- Failure Evidence Paths: `evidence/api-e2e/R3/R3-J3-STOPQ-AGY.md`, `-1-queued.png`, `-2-after-stop.png`, `R3-J3-STOPQ-stored.log`, `R3-STOPQ-node-ticket.log`, `R3-STOPQ-node-base.log`, `R3-SDD-18-19-20.log`
- Reality check of the failing cases: valid. The user writes a correction to a working Antigravity agent. It shows "Queued", because this runtime reads it only after the turn. He wants the agent to act on it now, or stop the wrong work, so he presses Stop. He acts on what he sees; there is no coincidence. The real run held nothing: a 100 s command, Stop 0.8 s after the send, and any later Stop in that turn meets the same state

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
- Round 5: the failure evidence, `agy-agent-run-backend.ts`, `agent-run.ts`, the input admission state, the interrupt state, and the `interrupt` of the other backends. I ran nothing: the recorded frames match the code step by step.
- What I ran myself in round 1: `configured-skill-on-demand-loading.e2e.test.ts` (4 of 4 pass, at `9d872a16cd`), because the diff changes it and no recorded run contains it; `git merge-tree` with `origin/personal` @ `13324d3376`; sizes, imports and dead-name searches. I did not repeat recorded checks.
- Explicit exclusions: the running app, live providers and WSL.

## Use Cases And Behavior Basis

- Approved requirements basis understood: a message to an agent that waits for a long shell command is read within 6 s in the same turn, and the command keeps running. The app's message box sends to a working agent when there is something to send, and offers Stop when there is not; Enter only sends. Codex, Antigravity, DeepSeek Harness and Grok 1 stay as they are.
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: Yes, round 7
- Behavior-basis status: `Contradicted` for UC-010 on Antigravity: "never lost" does not hold at Stop, and the requirements do not say what Stop does with a message waiting there
- Changed or newly discovered behavior: none
- Remaining material ambiguity: what becomes of a waiting message when Stop ends an Antigravity run (CR-003)

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Behavior |
| --- | --- | --- | --- |
| UC-001, 002, 003 | Confirmed | One queue for all senders: `AgentRun.claimNextInput` (`S/agent-execution/domain/agent-run.ts:357`) → backend. The watch tries 3 s after the message's arrival, then 1 s after each try ended (`B/shared/unread-message-watch.ts`). Claude: `backgroundTasks(toolUseId)`. Grok 2: `_x.ai/interject`, then `_x.ai/terminal/background`. AutoByteus: `Agent.moveRunningCommandsToBackground` | - |
| UC-004, 005 | Confirmed | AutoByteus: `BackgroundProcessManager.takeOver` registers the command with `kill -- -<pid>` and records one end (`T/tools/terminal/background-process-manager.ts:135`). The end notice names the same stop command. `run_bash` → `takeEndsSince(mark, command)`: a call that names the group waits for the recorded end and returns it. Claude: the CLI's own task, with the text of `runningCommandMovedNote` | - |
| UC-006 | Confirmed | No try before 3 s. The offer to move is withdrawn when the foreground part ends (`T/tools/terminal/command-execution/shell-command-executor.ts`, `withdraw`) | - |
| UC-007 | Confirmed | Claude: `PreToolUse` hook refuses while `movedForUnread`. AutoByteus: `run_bash` returns `not_started` until `messagesTaken()` before the next model request (`T/agent/loop/llm-phase.ts:237`) | - |
| UC-008 | Confirmed | Every open `run_terminal_command` call gets its own request (`B/acp/session/acp-running-turn-delivery.ts:61`) | - |
| UC-009 | Confirmed | Claude and Grok: the message ends with the turn; Grok's resent prompt is cancelled in the stopping turn. AutoByteus: the closed intake refuses it and it starts the next turn. The watch is cleared at Stop on all three | - |
| UC-010 | Contradicted on Antigravity at Stop, CR-003 | Antigravity, DeepSeek Harness and Codex never answer `{ settled }`, so the admission walks as before. Grok 1 or an unreadable version gives no `runningTurnMessages` | A waiting message is lost when Stop ends the run (API-REV-003). DeepSeek Harness keeps it and runs it next |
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
| SC-6 | UC-009, 010, 016 | User | User | Correct a working Antigravity agent, then stop it so that it acts on the correction | Message box, then Stop | Normal | Send → queued → Stop → the run ends | The message is not lost | REQ-010; J3-STOPQ-AGY | Supported Normal Scenario | Use |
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
| C-14 | Stop on Antigravity loses the messages that wait for the turn's end | SC-6, REQ-010 | See the reality check above; no coincidence | The text is gone from the page, the box and the stored conversation | R3 evidence; `agy-agent-run-backend.ts:111, 140` | `Promote` | This ticket: REQ-010 is in scope and fails, and the ticket's message box exposes the old loss to every user | CR-003 |
| C-05 | The Test Impact Plan lists three groups as unaffected whose tests the change edits | CT-1 | The plan's author, on every ticket | See CR-001 | See CR-001 | `Promote` | This ticket | CR-001, resolved in round 3 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail (round 5) | Rounds 1 to 4 as recorded, UC-016 traced for standalone, Team, Org and peer runs. UC-010 on Antigravity fails at Stop | CR-003 |
| Matches approved supplemental artifacts | 1 | Pass | Frames and order match `evidence/grok-names-*.log`, `claude-hooks-*.log`; `IMP-08` on the real CLI | None |
| Data contract followed | 2 | Pass | `AgentRunBackendInputWaiting`, `RunningCommandMoved`, `CommandNotStarted`, `BackgroundTaskStart.stopCommand?`, `mayBeResentMessage`: each has the writer and reader the design names | None |
| Persisted-data decision followed | 2 | Pass | `Not Affected`; no stored shape changes | None |
| Reusable owned structures | 2 | Pass | One watch, one file of notes, one duration format; one form for every failed send (`showFailedSend`) | None |
| Shared-structure tightness | 2 | Pass | `CommandRunOutcome` and the executor's results are tagged unions without spare fields | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-011 run through the owners the design chose | None |
| Off-spine concern clarity | 3 | Pass | Watch and notes serve their owners | None |
| Task design health assessment preserved | 4 | Pass | `Missing Invariant`; the three small refactors are done | None |
| Ownership boundary | 4 | Pass | The one-dispatch check lives only in `claimNextInput`. The held-back rule has two owners by design (Claude's CLI, the native turn), with the reason in the design's overlap table | None |
| Existing capability reuse | 4 | Pass | `AcpClientConnection.extension`, `BackgroundProcessManager` and the notice are extended | None |
| Repeated coordination ownership | 4 | Pass | Timing only in `UnreadMessageWatch`. The status after a failed send is decided only in `failLocalSubmission`; the Team store's own call is gone | None |
| No unjustified duplication | 4 | Pass | `keepAfterForeground` serves both paths; the box has no second list of conditions for Running | None |
| Empty indirection | 4 | Pass | `ForegroundCommandControl` keeps tools from importing the turn | None |
| Authoritative Boundary Rule | 4 | Pass | The backend moves commands only through `Agent`; sessions do not reach into the watch | None |
| Dependency graph | 5 | Pass | IMP-17: 76 / 220 / 254 reciprocal folder pairs at depth 1, 2, 3, base = candidate, 0 new, exit 0 (only that log was committed after the tested commit). The one "review" line, 430 → 433, is this ticket's three new files joining as their neighbors do. No Forbidden row of the design is used. `claude-command-backgrounding.ts` takes its hooks type from `claude-sdk-client.ts`, the direction its neighbor already uses | None |
| Dependency graph, round 4 | 5 | Pass | IMP-35: no new reciprocal folder pair, exit 0; its one "review" line is the server group from round 1. New edges in the web: projector → `pendingTray.ts`, `localUserSubmission.ts` → `AgentStatus` as a value. Neither points back; no store is imported by `runSubmission` | None |
| Visible dependencies | 5 | Pass | Constructor inputs; `agentInitialized` is set by the launcher before a session can exist | None |
| Interface clarity | 6 | Pass | One subject each; claims are identified by entry sequence, tool calls by id | None |
| Separation of concerns | 7 | Pass | New concerns have their own files | None |
| File placement | 7 | Pass | As the design's file mapping | None |
| Flat-vs-over-split | 7 | Pass | Eight new source files, each with one owner | None |
| Naming | 8 | Pass | "Unread message", "move to the background" are in `GLOSSARY.md` and used the same way in code; `showFailedSend` says what it does | None |
| Patch-on-patch complexity | 9 | Pass | The superseded `startedBy` rule is gone, not wrapped | None |
| Test scenarios clear and requirement-aligned | 11 | Pass | Admission, watch clock, join, Stop, resent message, moved command (rounds 1 to 3). Round 4: the rule's table, Enter and button, two sends in a row per run kind through the real composer (Org) and store (Team), refusal with an open command, failure order, Stop with a draft. 17 of 199 failed on the unchanged source | None |
| Fixtures reusable | 11 | Pass | `fake-acp-agent.mjs` can echo a request's parameter; existing scripts do not use the form. `ended-shell-call.ts` is shared by four files | None |
| No stale tests | 11 | Pass | Reads of removed getters are replaced by behavior. The three specs and two browser cases that stated the old Stop rule are updated; the other browser probes press Stop only with an empty box | None |
| Test Plan And Placement: outside the picked groups | 11 | Pass | IR-004's eleven changed test files are in the picked groups `composer`, `streaming`, `agent-runs`, `teams`, `orgs`, `phone`, each with a decision; the groups' specs ran in the whole web suite (`IMP-28`) | None |
| Test Plan And Placement: folders and names | 11 | Pass | Rounds 1 to 3 as recorded; IR-004 adds no test file | None |
| Test Plan And Placement: catalog | 11 | Pass | The check is OK (IMP-35) | None |
| API/E2E readiness | 11 | Pass | Web suite: 7577 pass; one failure was an old-rule spec, since updated (`IMP-28b`), the other is FU-015, which `origin/personal` also has. Conversation order, typechecks, guards, AC-015 on a built node (4 of 4) and the Stop and send browser cases pass | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines, `ef0fee9692` → `9d872a16cd`. Every changed source file is within the limit; the largest change to one file is 106 lines. The files not listed are below 400 lines and passed the same checks. Round 3: `T/tools/terminal/background-process-manager.ts` is now 267 lines. Round 4 (`42fcf0b2d6`): the seven web files change by 2 to 23 lines each and stay under 500.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/agent-execution/domain/agent-run.ts` | 481 | 496 | Pass | Pass | Pass | Pass | - | None |
| `B/acp/session/acp-agent-session.ts` | 439 | 495 | Pass | Pass | Pass: sending, watching and moving are in `acp-running-turn-delivery.ts`, turn membership in `acp-turn-prompts.ts` | Pass | - | None |
| `B/claude/session/claude-session.ts` | 499 | 494 | Pass | Pass | Pass | Pass | - | None |
| `S/agent-execution/input/agent-run-input-admission-state.ts` | 486 | 462 | Pass | Pass | Pass | Pass | - | None |
| `T/agent/loop/llm-phase.ts` | 467 | 468 | Pass | Pass | Pass | Pass | - | None |
| `T/agent/loop/tool-phase.ts` | 422 | 423 | Pass | Pass | Pass | Pass | - | None |
| `W/stores/agentTeamRunStore.ts` | 499 | 498 | Pass | Pass | Pass | Pass | - | None |
| `W/components/agentInput/AgentUserInputTextArea.vue` | 413 | 414 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Grok 1's second `session/prompt` is the standard ACP path of a supported version |
| No legacy old-behavior retention in changed scope | Pass | - |
| Dead code removed in the touched files and modules | Pass | No use of `isSendCancelled`, `isClaimForEntry`, `queuedEntryCount`, `isInterruptRequested`, the two `pendingCount` getters or `setMcpServers?` is left. `activeTurnOrigin` still has a reader (`acp-agent-run-backend.ts:178`). Round 4: the Team store's status call, the refusal's `handleError` call and the draft rule in `interruptGeneration` are gone; `withdrawOwnSend` still serves the not-delivered path |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, and done in this change
- Why: `agent_execution.md` has the table per runtime and the calls that still hold a message (AC-014). `grok_build_runtime.md`, `terminal_tools.md`, the other runtime pages and `GLOSSARY.md` match the code. The box's rule is in `W/docs/agent_execution_architecture.md`, `agent_integration_minimal_bridge.md` and `chat.md`.
- Files or areas likely affected: `docs/design-cases.md` needs new case numbers at integration (Residual Risks).

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | `Confirmed` | A failed resent prompt fails the turn once: `AcpTurnPrompts.promptEnded`, `acp-join-running-turn.test.ts:187`, and the recording `evidence/grok-names-error.log` |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-003 |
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

Overall: `9.7` / 10. Round 5 changes category 1 only; the others are carried from CRR-004.

## Findings

### CR-003 — High, category 1: on Antigravity, Stop loses the messages that wait for the turn's end

- Protects: REQ-010 and UC-010 ("never lost, in order"); scenario SC-6; candidate C-14.
- Problem: the user's message shows "Queued". He presses Stop. The message leaves the conversation, the box stays empty, nothing is stored, and the page shows only "AGY is unavailable or already running a turn."
- Cause, read in the code and matched with the recorded frames:
  1. Antigravity's Stop ends its process. `interrupt` sets the backend inactive for good (`agy-agent-run-backend.ts:138-150`); the next message normally starts a new run instance (`antigravity_cli_runtime.md:135-136`, "until it is started again").
  2. The waiting message lives only in the queue of the old `AgentRun`. When the turn's end is published, `claimNextInput` (`agent-run.ts:357`) takes it as the next turn's start. It does not ask whether the backend is still active.
  3. The backend refuses it (`agy-agent-run-backend.ts:111`) without saying that nothing was delivered. `applyDispatchResult` then ends the entry as failed and removes it (`agent-run-input-admission-state.ts`).
  4. The page drops the entry with the next input state and shows only the error. Nothing puts the text back.
- Only Antigravity among the backends sets itself inactive on Stop; the others keep the run and its queue. Grok 1.x uses the same ACP backend as DeepSeek Harness, which keeps the message; it was not run.
- Old or new: the node behaves the same on the base. New is the way in: before, Enter in the box stopped the agent and kept the text. By the code, a teammate's message waiting there meets the same end; not run.
- Not decided: what should happen. REQ-008 and UC-009 say it only for Claude, Grok and AutoByteus. The choices are: it starts the next turn on a new run instance; it stays in the conversation as not delivered; or it comes back into the box.
- Required action:
  1. Decide the behavior of Stop with a waiting message on a runtime whose Stop ends the run, and give it an acceptance criterion.
  2. Then design it at the owner of the queue. Two traps: marking the refusal `undeliveredRetryAsStart` alone would claim and refuse the same message again and again, because the backend never becomes active; and a fix only in the page does not cover a teammate's message.
- Classification and owner: `Requirement Gap`, Solution Designer; the design changes with it.

### Resolved in round 3

- **CR-002** (was High, category 1): on AutoByteus the end of a stopped moved command was missing from the stop call. Its four points hold:
  1. The stop call has the end and nothing is left for a notice: 20 of 20 with the note's command (`evidence/review-stop-forms.log`), 30 of 30 in `IMP-26`, and BAM-03 passes.
  2. Other calls do not wait while a moved command runs: the "no wait" case covers `echo`, `tail`, `kill -0` and a longer pid.
  3. The end no longer depends on the 300 ms limit; a case delays the process table by 700 ms.
  4. The tests stop the command through `run_bash` and read its result.
- **CR-001** (was Low, category 11): the plan now picks `skills`, `server-lifecycle` and `runtime-management` and decides on their four files. It also lists three live-gated files that were not run.

## Follow-ups

- Follow-ups this review added: None. `FU-016` (Codex, API/E2E) is rightly outside this ticket: no Codex source changes

## Classification

`Requirement Gap`, Solution Designer (CR-003). `Large` / `High` stay right.

I chose it over the proposed `Design Impact` because the intended result comes first: "never lost" is approved, but not which form it takes at this Stop. The design follows from that answer. Both go to the same owner.

### Failure origin (round 5)

- Origin: a pre-existing loss that this change exposes, not a defect the implementation added. The implementation follows the design, which leaves Antigravity "unchanged".
- It is this ticket's, not a follow-up: an in-scope requirement fails, and the new message box makes it reachable for every user.
- A gap of my reviews: yes, it could be seen in the source. In round 4 I traced a send and a Stop, each for itself, and called UC-010 "as before". I did not follow a waiting message through Stop on the runtimes that queue. Lines 111 and 140 of the Antigravity backend show the end.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- Not run by anyone: WSL and live Antigravity. By the code, the fix also covers a moved command on WSL: it waits for the shell's exit as the executor reports it, not for a host pid. My round 2 text said the opposite. A `run_in_background` task on WSL keeps its old limit.
- The accepted limits C-07 and C-08.
- `design-spec.md:578` still describes the first mechanism ("watches the shell's pid"). Its promise holds; `terminal_tools.md` has the current rule.
- No real node refusal was provoked. The tests and `IMP-31` make the refused answer on the page's side, in each stream's own shape.
- AC-015 is now proven on Claude, Codex, Grok 2 and AutoByteus (API-REV-003).
- FU-013 (Enter of an input method) and FU-014 (peer run) stay follow-ups: both behave the same for an idle agent. For a working agent the old Enter was worse, because it stopped the agent.
- Grok's extension methods are not a public contract (RSK-001). Only 2.0.25 was run.
- `acp-agent-session.ts` (495) and `agent-run.ts` (496) have room for about five lines. The next addition to either needs its own file.
- Merge with `origin/personal` @ `6a569d8bd7` (trial): conflicts in `claude-session.ts` (autobyteus-687 moved the open-process state; the handoff says what to keep) and in `docs/design-cases.md` (Cases 64 to 67 need new numbers). `claude-session.ts` is at 494 lines, so check its size after the merge. The web files merge cleanly, and the target's changes to them do not touch the box's rule.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`, round 5
- Supported Product Scenario Gate: `Pass` (the failing scenario is supported)
- Material-Premise Gate: `Pass`
- Score: overall `9.7` / 10; category 1 is `7` (CR-003)
- Failure Origin: pre-existing loss on Antigravity's Stop, exposed by the message box; the behavior is not decided
- Recommended Recipient: `/solution_designer`
- Notes: `task_size=Large`, `architectural_risk=High`, unchanged. `SDD-20` stays as the test of this case.
