# Design Review Report

Paths: `W/` = `autobyteus-web/`, `S/` = `autobyteus-server-ts/src/`, `B/` = `S/agent-execution/backends/`, `T/` = `autobyteus-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-012)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-012)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `probes/`, `evidence/`
- Relevant Solution Revision IDs: `SR-001` to `SR-012`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-008`
- Current Review Round: 8
- Trigger: SR-012, Stop with a waiting message on Antigravity (CR-003, API-REV-003)
- Prior Review Round Reviewed: 7 (`ARCH-REV-007`)
- Latest Authoritative Round: 8
- Current-State Evidence Basis: worktree at `cdbdf7898f` (base `3060fe3960`). Round 8 reviewed SR-012 only: every document change since `5dd55bd5b6`, and the code it rests on (Antigravity backend, factory, process and task monitor; `AgentRun` with its interrupt, termination, fence, lifecycle and admission; the registry's release; the member's stop; Claude's and ACP's reopening). I modelled the design's program states over the real `AgentRun` and `AgyAgentRunBackend` with a fake program (`probes/review-agy-stop-reopen.spec.ts`, `evidence/review-agy-stop-reopen.log`). The runtime part and the message box are carried from ARCH-REV-005 and ARCH-REV-007; their implementation was not reviewed here. Not run: the real or scripted `agy`, the repository's test suites, the full app.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three runtimes in two packages; several messages wait in one turn; a command outlives its call; a turn stays open for an undecided message; external contracts that are partly not public.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a message to an agent that waits for a shell command is read within 6 s, in the same turn; the command goes on; the agent decides.
- Relevant existing behavior and evidence confirmed: yes, at the lines cited below.
- Scope guardrail confirmed: yes. Other long tools, Antigravity, DeepSeek Harness, a Grok task panel and a release are outside.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity, if any: none. The correction of SR-003 (DEC-007: AutoByteus starts the next turn with an unread message after Stop) matches the code: `T/agent/agent-turn.ts:132` closes the intake, and the refused entry is queued again.
- Use cases missing from the design: none
- Statements about existing code the design relies on: opened; they hold, also the one about notice services (a service with a notice on its way gives none to the next message).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Changed | Pass | Pass | Pass | Confirmed | none for the runtimes of rounds 1 to 5; two waiting messages and a moved command were probed too |
| UC-009, 010 on Antigravity (SR-012) | Changed | Pass: DEC-013 | Pass: `R3-J3-STOPQ-AGY.md`, CR-003 | Pass for the message's way; Fail for ending the agent after a Stop | Confirmed | AR-011 |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-013 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-014 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-015 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-016 | Changed | Pass | Pass: DEC-009 by Ryan; `W/services/runSubmission/agentPrimaryAction.ts:29`; `J-CL-composer-while-running.md` | Pass | Confirmed | none |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/`, `evidence/` | Pass | Pass | Pass | Pass | Pass | none; my own files are named `review-*` |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | none |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | `design-spec.md` L79-93 | none |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant` | none |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | the capability check and the entry file of the admission | none |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | file mapping, removal plan | none |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `RunningCommandMoved`, `CommandNotStarted` | Pass | Pass | Pass | Pass | Pass | Pass |
| `MovedShellCall`, `FollowedCallEnd` | Pass | Pass | Pass | Pass: the executor already holds buffers | Pass | Pass |
| `AgentRunBackendInputWaiting` | Pass | Pass: one per message, never rejects | Pass | Pass | Pass | Pass |
| `BackgroundTaskStart.stopCommand?` | Pass | Pass | Pass | Pass: `kill -- -<pid>` run in macOS bash 3.2, parsed by dash | Pass | Pass |
| Claude `updatedToolOutput` | Pass | Pass | Pass | Pass: `claude-hooks-by-id.log` | Pass | Pass |
| `message_settled`, `prompt_running` as today, `prompt_completed.mayBeResentMessage` | Pass | Pass | Pass | Pass: two messages each settle and run once (`review-grok-two-idle.log`, `-two-cancel.log`, `-two-taken.log`) | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Tool results in saved conversations | `Not Affected` | Pass | Pass | N/A | Pass | Results are stored as returned |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-008 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-009 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-010 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-011 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-012 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ClaudeCommandBackgrounding` | Pass | Pass | Pass | Pass | |
| `AcpAgentSession` | Pass | Pass | Pass | Pass | Grok's names stay in `B/grok/` |
| `Agent` | Pass | Pass | Pass | Pass | Same shape as `appendToActiveTurn` |
| `BackgroundProcessManager` | Pass | Pass | Pass | Pass | |
| `AgentRunInputAdmissionState` | Pass | Pass | Pass | Pass | The backend offers and answers; it keeps no queue of its own |
| `resolveAgentPrimaryAction`, `localUserSubmission` | Pass | Pass | Pass | Pass | The box, the store and New chat ask one rule |
| `AgyAgentRunBackend.terminate` | Pass | Pass | Fail | Fail | The registry and the member's stop take its answer as proof that no program is left. As designed it no longer is (AR-011) |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing of unread messages | Pass | Pass | Pass | Pass | My own search for timers in the backends and the input folder found none with this meaning |
| Extension requests on ACP | Pass | Pass | N/A | Pass | `AcpClientConnection.extension` exists |
| Background tasks, their end and notices | Pass | Pass | N/A | Pass | |
| Texts | Pass | Pass | Pass | Pass | |
| Opening the conversation again inside the run (SR-012) | Pass | Pass | N/A | Pass | Claude (`claude-session.ts:374`) and ACP (`acp-session-launcher.ts:125`) do the same |
| Several messages waiting in one turn | Pass | Pass | N/A | Pass | The admission and the intake are extended; no second queue |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Held-back rule | `ClaudeCommandBackgrounding`, `TurnForegroundCommands` (planned) | Separate owners | Pass | None. "Unread" lives in the CLI's frames on Claude and in the turn's intake (`T/agent/turn-input-intake.ts:38`) on AutoByteus. `autobyteus-ts` can't import the server, and each side must answer where the command starts. The shared parts, time and text, have one owner. A change that touches only one: Claude's CLI starts holding queued commands itself |
| Undecided messages on ACP | `UnreadMessageWatch`, `AcpTurnPrompts` | Separate owners | Pass | None. Stop clears the first at once, the second only when Grok has settled the message |
| Is this uuid still open? | `B/claude/session/claude-turn-tracker.ts:178` | One owner | Pass | None. One caller, `claude-session.ts:248` |
| Command start on Claude | `B/claude/session/claude-background-task-registry.ts:309` | One owner | Pass | None |
| How a moved command ended | `T/tools/terminal/background-process-manager.ts:175` (`own`), the executor's rest of the call | One owner | Pass | None, because `own()` runs only after the rest of the call |
| "Moved" on Claude | registry, `ClaudeCommandBackgrounding` | Separate owners | Pass | None |
| A message waiting in an AutoByteus turn | `S/agent-execution/input/agent-run-input-admission-state.ts:162`, `T/agent/turn-input-intake.ts:31`, the watch | Separate owners | Pass | None. A change that touches only one: the turn takes only one message per request, then only the intake changes |
| When "sending" ends | `W/services/runSubmission/localUserSubmission.ts:139`, `W/services/agentStreaming/agentStreamMessageProjector.ts:132`, `W/services/runStatus/agentRuntimeStatusState.ts:57` | One owner for an accepted send | Pass | None. Each only clears the flag. For a running member nothing else would |
| Status after a failed send | `failLocalSubmission`, `W/stores/agentTeamRunStore.ts:357` | One owner | Pass | None after the store's call goes |
| How a failed or refused send is shown | `W/services/runSubmission/localUserSubmission.ts:230`, `agentStreamMessageProjector.ts:147` | One owner, `showFailedSend` in `pendingTray.ts` | Pass | None. The tray already owns when an own send leaves it |
| Whether the old program is gone | `B/antigravity/stream/agy-stream-process.ts:131`, the program state of the backend (planned) | One owner per fact: the process proves it, the backend keeps the process | Fail | `stopped` holds only a promise and `ended` holds nothing, so after a failed Stop nobody can ask the process again (AR-011) |
| Reopening after a Stop | the backend; the registry's retire and restore (`S/agent-execution/services/agent-run-manager.ts:415`) | Separate owners | Pass | None. The first inside a living run, the second for a run that has ended |
| One dispatch at a time | `S/agent-execution/domain/agent-run.ts:380,437,439` | One owner, `claimNextInput` | Pass | None. It also closes a small gap of today: `postUserMessage` doesn't check for a running dispatch |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `af7447b019`, type-only imports included, in a throwaway clone with every import planned in SR-003 stubbed, also `agent-run-input-entry.ts` and `AgentRunBackendInputWaiting`. Folder pairs that import each other: 76, 220 and 254 at depth 1, 2 and 3, the same before and after. 0 new pairs, exit 0.

- The new ACP and Grok files join the existing big server group (430 to 432 files) through `acp-agent-session-profile.ts`, as their neighbors do. No new break. The implementer will see this as one "review" line of the check; this is its disposition.
- SR-010 (web) adds no edge: `AgentStatus` in `localUserSubmission.ts` is imported today as a type and becomes a value, from a file that imports nothing of the app's stores or services. SR-011 adds projector -> `pendingTray.ts`; the projector reaches that file today through its handlers, and `pendingTray.ts` imports only types, the presentation contracts and a utility, so no cycle.
- SR-012: the factory needs `getRuntimeAccounts` (`S/runtime-management/runtime-accounts/runtime-accounts.ts`) for `launchFor`. It reaches that file today through `B/shared/conversation-account.ts`, so no new folder pair and no cycle. The backend gets the opener as a function and must not import the factory, which imports it. Neither edge stands in the design's table (AR-013).

The planned graph is explicit: `Pass` but for AR-013. Edges, their steps and the forbidden shortcuts are listed; collaborators come by constructor; `agentInitialized` is set before any turn can exist.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | checker run above; the terminal layer imports neither `T/tools/foreground-command-control.ts` nor `T/tools/base-tool.ts` | - | Pass |
| An edge pointing back against a spine | No | - | - | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | the watch imports no runtime | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | `agentInitialized` meets Principle 13 | - | Pass |
| An edge no step uses, or a missing edge | No | - | - | Pass |

Claims about imports (the watch imports no runtime; ACP code has no Grok names; tools don't import the turn), checked with the stubbed graph: `Pass`

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `UnreadMessageWatch` | Pass | Pass | Pass | Low | Pass |
| Opener function given to the backend (SR-012) | Pass | Pass | Pass: the run's own conversation and account | Low | Pass |
| `ClaudeSdkStreamingSession.moveCommandToBackground` | Pass | Pass | Pass | Low | Pass |
| `AcpRunningTurnMessages`, `runningTurnMessages?` | Pass | Pass | Pass | Low | Pass |
| `AcpAgentSession.joinTurn` | Pass | Pass | Pass | Low | Pass |
| `Agent.moveRunningCommandsToBackground` | Pass | Pass | Pass | Low | Pass |
| `ForegroundCommandControl` | Pass | Pass | Pass | Low | Pass |
| `BackgroundProcessManager.run` outcome, `onMovable` | Pass | Pass | Pass | Low | Pass |
| `dispatchUserInput` with `{ settled }` | Pass | Pass | Pass | Low | Pass |
| `keepWaitingInTurn(claim)`, `awaitsResult(claim)` | Pass | Pass | Pass | Low | Pass |
| `resolveAgentPrimaryAction`, `acceptLocalSubmission`, `failLocalSubmission` (signatures unchanged) | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/agent-execution/input`, `B/shared`, `B/claude/session`, `B/acp`, `B/grok`, `T/agent`, `T/tools/terminal` | Pass | Pass | Pass | Pass | The watch gets the move function because the three movers are its owners' own work |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing rule | Pass | Pass | Pass | Pass | |
| Texts | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `prompt_completed.mayBeResentMessage` | Pass | Pass | Pass | Pass | Pass | It says only what the name allows |
| `BackgroundTaskStart` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers listed with a decision for each: `Pass`

Each domain word keeps one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files (`agent-run-input-entry.ts`, `unread-message-watch.ts`, `claude-command-backgrounding.ts`, `acp-running-turn-delivery.ts`, `grok-build-running-turn-messages.ts`, `turn-foreground-commands.ts`, `foreground-command-control.ts`, `running-command-notes.ts`) | Pass | Pass | Pass | Pass | |
| Three Antigravity files (SR-012) | Pass | Pass | Pass | Pass | 281, 222 and 128 lines today; a file of its own for the state is allowed |
| Changed files | Pass | Pass | Pass | Pass | `claude-session.ts` must not grow. `agent-run.ts` has 481 non-empty lines and the admission 486; the entry's types and view move out first |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All new files | Pass | Pass | Low | Pass | `foreground-command-control.ts` is right beside `base-tool.ts`; only `run_bash`, `base-tool.ts` and the turn import it |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `isSendCancelled`, `capabilitiesChecked`, `isClaimForEntry`, the second dispatch check | Pass | Pass | Pass | Pass | All uses found by search are in the plan's files |
| `queuedEntryCount`, `isInterruptRequested`, `pendingCount`, `setMcpServers?` | Pass | Pass | Pass | Pass | Search repeated: no caller in the product. `drainForProviderTurn()` and `pendingSnapshot()` can replace the test reads |
| Kept: `processState`, `setCachedModuleForTesting` | Pass | N/A | Pass | Pass | Reasons hold: tests watch the CLI process, and tests put in a fake SDK |
| `active`, `processAlive`; the monitor's `stopped` (SR-012) | Pass | Pass | Pass | Pass | `track` after a Stop is needed: step numbers go on, so a second program's task is new to the list |
| `handleError` for a refused send in the projector; the row markup in `failLocalSubmission` | Pass | Pass | Pass | Pass | `handleError` stays for `ERROR` frames |
| `applyOfflineOrTerminalCleanup(…, Error)` in the Team store's send | Pass | Pass | Pass | Pass | The import stays for the Team's stop (`agentTeamRunStore.ts:243`) |
| Kept: `Agent.postInterAgentMessage`, `Agent.postToolExecutionResult` | Pass | N/A | Pass | Pass | Public methods of the exported `Agent` class; code outside the repository can call them, so they aren't dead in the sense of principle 17. FU-003 is rightly outside this ticket: removing them is a decision about the library and touches mostly other files. The reference of AR-007 is corrected |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Grok 1.x, `/compact`, agents without `runningTurnMessages` | No | Pass | Pass | The second `session/prompt` is the standard ACP path, not a leftover |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Five steps, runtime by runtime | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Early return, held back, read or not, two messages | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Fail` for SR-012 (AR-011); `Pass` for everything before.

Walked in round 8 for DS-012. "Model" is `evidence/review-agy-stop-reopen.log`.

| Case | Result |
| --- | --- |
| Point 1: two messages wait, Stop, the old program needs 400 ms | Right (model). The turn's end frees the interrupt reservation, `claimNextInput` takes the first message at once, the start waits for the old program, then "first" and "second" run in order in the second program. Shown: idle, initializing, running |
| The same if the state became `stopped` only after `TURN_INTERRUPTED` | The offer would meet a stopping program and fail. The owner's text can be read that way (AR-012) |
| Point 2: terminate while the Stop still runs | Fail: accepted while the old program lives (AR-011) |
| Point 2: terminate while a start waits or opens | Fail: refused by `AgentRun`, because the message is still undecided (AR-011) |
| A Stop whose program isn't proven gone, then the registry's release | Fail: accepted while the old program lives (AR-011). The waiting messages end with an error, as today |
| The user ends the agent, or the node quits, while it reopens | Works, but not as the walk says: `AgentRun`'s fence waits for the start, and `terminate` comes after it (AR-012) |
| Stop pressed again while it reopens | Right: no turn exists, so "no active turn", as on Claude and ACP while they reopen |
| Stop right after `TURN_STARTED`, before the text is written | The present `catch` ends the run. It must stay `stopped` (AR-012) |
| Point 3: idle instead of offline | Right. Idle shutdown, a new message, a teammate's message and a definition change treat it as any idle run |
| Point 3: conversation or sign-in gone at the next message | Accepted. The user reads the reason and sends again; the second message gets the hand-over. Two facts to keep: the reason must be shown (today's text is fixed, "Antigravity could not accept this message."), and all messages waiting behind it fail too |
| Account switch; the run's relay | Right: a run without a program is still listed as live and is stopped. ACP already asks the relay again for a living run |
| Late messages or the close of the old program | Right with Guidance 15 |
| Background tasks | Right. The Stop ends them with the program, as documented today; the next program's are tracked |
| Tool session, capsule, skills, brain folder | Right: they belong to the run or the account, and neither changes |
| Point 4, DEC-014: the program dies by itself | Fine as a follow-up: nobody's action causes it, and nothing changes |

Walked in rounds 6 and 7 for UC-016:

| Case | Result |
| --- | --- |
| Point 1, `acceptLocalSubmission` ends "sending" for a running agent | Right and needed. A Team or Org member that is already running gets no `initializing` (`configured-agent-execution-handle.ts:501`) and no repeated status, so nothing else would end it. The accept comes when the message is in the queue, not when it is read |
| The turn ends between the send and the accept; the agent starts meanwhile; the Team's context was replaced meanwhile | Right: the status has ended "sending" already, or the handle points to the new context |
| Org member | While its own send is pending the box is read-only (`accessFor`); it comes back at the accept |
| The two Org tests that keep "sending" until the status | They stay green: the agent isn't Running when the answer comes |
| Point 2, status after a failed send | Right for every failure that goes through `failLocalSubmission` |
| A send the node refuses, standalone run or peer run, while a command runs | Right with SR-011 (AR-009 resolved): the message leaves the tray and becomes a row, its error follows as a finished block; the card runs on and shows its success; the turn's later text comes in a new block |
| The same for an agent that isn't running | The message now stands above its error, as for every other failed send. A better order than today's |
| A refused `@` or peer send, which has no entry in the tray | Only the error is added; a refused `@` send shows it twice, as today |
| Point 3, `interruptGeneration` asks only for Running | Right. A second press is refused by `runInterrupt`; the target check stays |
| Point 4, Enter never stops | Right. Enter twice: the second meets an empty box and does nothing, in the box and in the store |
| A failed send of a Team or Org member | The text comes back into the box, so the button is Send, and Stop once the box is empty (AR-010 resolved) |
| `@` mentions, upload, "Stopping…", attachment without text, New chat | As the design says |

Walked in rounds 4 and 5 for the Grok rule of SR-005 and SR-006, with the recorded frames:

| Case | Result |
| --- | --- |
| A missed message; it fails; its first answer is empty | One turn; failed once when the prompt fails |
| Two missed messages, and a command's wake after them | Both messages in this turn; the wake opens the next turn with its note |
| A goal's wake before the message | The wake runs in this turn with its note and isn't counted; the turn stays open for the message |
| Stop with a waiting message and a running background command | The message's prompt is cancelled in this turn; the wake opens its own |
| An empty wake that ends before the message is settled (`grok-names-goal-empty.log`, 5043 to 5121) | One turn, U5 to U7, with the answer in it: the end finds no settled message and uses up none (AR-008, resolved) |
| Wakes without a waiting message | As today: their own turn and note |

- A `remote-turn-` announcement carried a text only for a user's own message, in every recording, so dropping that notice loses nothing. The wake's note comes with the wake's real name.
- In every recording the settlement comes before the message's prompt starts, so a rule that counts settled messages always finds one.

Walked in round 2 for SR-003; SR-004 changes none of it:

- **UC-013, AutoByteus:** m1 is offered and waits, the claim is free, m2 is offered. `TurnInputIntake.take()` gives both to the next request, in order. The two results are applied one after the other in the run's queue, so rows and notices keep the order.
- **Order after a refusal:** the walk skips only entries that wait in the active turn; an entry of an ended turn stops it, and `notInto` keeps the refused one first. I tried all 24 orders of "m1 refused, m2 refused, the turn ends, m3 arrives" in a model of these rules: always m1, m2, m3 (`probes/review-admission-order.mjs`).
- **Stop:** no claim while the interrupt is reserved; the closed intake refuses both; m1 starts the next turn after the terminal, m2 joins it. A message that is still being sent when Stop comes meets a closed intake and is refused at once.
- **A terminal seen before the result:** it stays on the entry. After `taken` it is applied, a new queueing drops it (`requeue`).
- **Server shutdown, terminate, forced release:** a waiting message is an entry, so `isQuiescent`, `waitForQuiescence` and `isRootShutdownQuiescent` wait for it. The refusal is cancelled under the fence. `tryPrepareIfQuiescent` also refuses, though no dispatch is running.
- **Runtime failure:** all entries fail; a late result finds none and only settles its notice.
- **A turn held for a compaction retry:** the waiting entry shows as `held`, as a claimed one does today, because it has the turn's id.
- **Other backends:** they never answer `{ settled }`, so no entry is ever `waiting_in_turn` and the walk is today's.
- **UC-012, a failed resent prompt:** its own end signal ends the turn as failed. **UC-004, a cut character:** the log gets the bytes.
- The other use cases: carried from ARCH-REV-001; nothing they rest on changed.

## Material Premise Validation (Only When Needed)

### `MP-001` — a message that Grok runs as its own prompt ends with an error

- Related approved requirement or established contract: REQ-007, AC-009; the existing rule "a failure of any message fails the turn" (`autobyteus-server-ts/docs/modules/grok_build_runtime.md`, Turn end classification)
- Relevant use case(s): UC-012
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the user sends a message to a working Grok agent
- Support evidence: UC-012; the message arrives after Grok's last step
- Forward current or approved target production caller/event path: `AcpAgentSession.joinTurn` -> interjection -> `steer_settled queued_for_next_turn` -> `prompt_running remote-turn-…` -> the provider answers this prompt with an error (usage limit, network) -> `turn_completed` with an error -> `onPromptCompleted` (`acp-agent-session.ts:394-401`)
- Lifecycle preconditions and material consequence at the claimed point: the message has no `session/prompt` request of its own, so this signal is the only report of its failure
- Reachability: `Reachable`. The provider-error path exists and is handled today for Grok's own prompts; I didn't provoke one in a resent prompt.
- Review consequence / proportionate response: decided at the prompt's own end signal (`AcpTurnPrompts`, DS-007); AR-002 stays resolved with SR-006

### `MP-002` — the node refuses a user's message to a standalone agent that is working

- Related approved requirement or established contract: UC-016, REQ-011, AC-015; the node's refusals of a send (`S/agent-execution/services/agent-run-command-coordinator.ts:63-125`)
- Relevant use case(s): UC-016
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the user sends to a working delegated agent run while a Task record on the node can't be read. The fence then refuses input to delegated runs by design (`closed-task-fence.ts`, autobyteus-469 DEC-010), and the run goes on working. Other refusals on the same path: the Task was closed and its Stop isn't done yet; resolving a mention failed; the run no longer accepts input
- Support evidence: the code above. I didn't provoke the refusal on a real node
- Forward current or approved target production caller/event path: Enter -> `activeContextStore.send` -> `agentRunStore.sendUserInputAndSubscribe` -> `SEND_MESSAGE` -> `inputRefusal` -> `AGENT_COMMAND_ACK` with `accepted: false` -> `agentStreamMessageProjector.ts:146` -> `handleError` -> `terminalizeOpenToolSegmentsForError`
- Lifecycle preconditions and material consequence at the claimed point: a turn with an open command. Until now the box could not send in that state, so this never happened
- Reachability: `Reachable`, rare
- Review consequence / proportionate response: handled by `showFailedSend` (AR-009 resolved)

### `MP-003` — a Stop on Antigravity ends without proof that the program is gone

- Related approved requirement or established contract: AC-016 ("Two programs never run on one conversation at the same time"); `autobyteus-server-ts/docs/modules/agent_execution.md`, Previous Runtime Release Before Restore ("until that release has proven the old runtime stopped")
- Relevant use case(s): UC-009, UC-010
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the user presses Stop; `ps` doesn't answer twice, or a program or background command doesn't end within 5 s. The product documents both failures and what the user reads (autobyteus-685 E-2, E-7: a stalled `ps` was seen under load)
- Support evidence: `agy-stream-process.ts:155,162`; `antigravity_cli_runtime.md`, Stopping AGY. Not provoked with a real `agy`
- Forward current or approved target production caller/event path: Stop -> `AgentRun.interrupt` -> `stopExact` throws -> the run is `ended` -> the next message -> `releaseRetiredRun` or the member's `startRun` -> `releaseExactRun` -> `backend.terminate`
- Lifecycle preconditions and material consequence at the claimed point: the old program or its commands still run. Today `terminate` asks the same process again and refuses; as designed it accepts, and a second program opens the conversation
- Reachability: `Reachable`, rare
- Review consequence / proportionate response: AR-011

### `MP-004` — an Antigravity agent is ended while its next start waits or opens

- Related approved requirement or established contract: AC-016 ("Shutting the agent down still ends it, and nothing starts afterwards")
- Relevant use case(s): UC-009, UC-010
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the user saves new model settings for a running Team while a message waits for an Antigravity member, and confirms that working members are stopped. An account switch cancels the waiting messages first, so it meets this only when a start is already opening
- Support evidence: `team-launch-save.ts:96`; `configured-agent-execution-handle.ts:230-236`: `interrupt()`, then at once `releaseExactRun`
- Forward current or approved target production caller/event path: `interrupt` -> the waiting message is claimed at the turn's end -> the Stop's end lets the start open -> `forceReleaseRuntime` -> `backend.terminate` -> `settleAcceptedTermination`
- Lifecycle preconditions and material consequence at the claimed point: the interrupt answers in the same moment in which the opening begins, so the release meets it every time a message waits, not by chance. `AgentRun` then throws "termination cannot settle while submitted input remains unresolved", and the save says "Could not stop a member … Nothing was saved."
- Reachability: `Reachable`, normal use
- Review consequence / proportionate response: AR-011

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, `Design Impact`, for SR-012 only. The decision, the place of the change and the order at Stop are right. What `terminate` proves is missing. The runtime part and the message box stay passed.

## Findings

### AR-011 — Medium, category 4: after a Stop, `terminate` no longer proves that no program is left

- Protects: AC-016 (never two programs on one conversation; ending the agent still ends it), UC-009, UC-010. Premises: MP-003, MP-004.
- Problem: callers take an accepted `terminate` as proof. The registry then opens a new program on the same conversation; the member's stop forgets the run. Today it is proof, because `terminate` always asks the same process (`agy-agent-run-backend.ts:190`). The design's states drop that: `ended` holds no process, "Terminate from `stopped` ends at once", and nothing says that `terminate` waits for a start that hasn't answered.
- Evidence, `evidence/review-agy-stop-reopen.log`, the design as written beside today's code:

| Case | Today | As designed |
| --- | --- | --- |
| The Stop failed, then the release before the next start | Refused, program 1 alive | Accepted, program 1 alive |
| Release while the Stop still runs | Accepted after program 1 is gone | Accepted 350 ms before it is gone |
| Stop with a waiting message, then the release (Team settings saved) | - | `AgentRun` throws "termination cannot settle while submitted input remains unresolved" |

- Cause: the state says which program runs, but nobody owns the fact "this program is proven gone" once the Stop is over.
- Required update: the backend keeps each program it started until its end is proven, also in `ended`. `terminate` drives, in this order: the run is `ended`, so no start may open a program or publish a turn from then on; then it ends what there is; then it answers.
  - `running`: stops the program.
  - `stopped`: waits for the same end; its failure is `terminate`'s failure.
  - a start that waits or opens: the opener refuses before it spawns (its `assertAccepting` of today), a program that exists is stopped, and `terminate` waits until the start has given its answer.
  - `ended` with an unproven program: asks that program again, as today.
- With this rule the same three cases come out right in the model ("proving"). Correct the walk rows "Stop, then shutdown…" and "Stop cannot confirm…", and add the three cases to Guidance 16.

### AR-012 — Low, category 11: three sentences that can be read wrongly

1. "closes the turn before it delivers TURN_INTERRUPTED …; then `stopped`": the state must be `stopped` before the delivery too, because the delivery brings the next message. DS-012 says it right.
2. "an opening program is stopped" holds for the forced release only. When the user ends the agent or the node quits, `AgentRun`'s fence first waits for the start (up to its 60 s limit); the turn then appears and is interrupted at once, and the text doesn't reach the agent. Claude and ACP do the same with a slow start, so it can stay. Say so, and that "nothing starts afterwards" in AC-016 means after the end is reported.
3. A Stop between `TURN_STARTED` and the writing of the text isn't a failed start: the run stays `stopped`. The present `catch` (L121 to 128) would end it and lose the messages behind.

### AR-013 — Low, category 6: SR-012's edges are missing in the dependency table

- Add: factory -> `S/runtime-management/runtime-accounts/runtime-accounts.ts` (`launchFor`, DS-012), allowed; backend -> factory, forbidden, because the factory imports the backend and gives it the opener. Both are free of cycles as planned.

## Review Scorecard

| # | Category | From the verdicts above (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | Routing Classification, Use Cases And Behavior Basis, Supplemental Artifacts, Task Design Health, Material Premise, Unresolved Gaps (1, 2) | 10 | - |
| 2 | `Data Contract And Persisted Data` | Data Contract, Persisted-Data Transition (3, 4) | 10 | - |
| 3 | `Data-Flow Spines` | Spine Inventory (5, 7) | 10 | - |
| 4 | `Boundary Encapsulation` | Boundary Encapsulation (6) | 8 | AR-011 |
| 5 | `Ownership Overlap And Reuse` | Existing Capability Reuse, Ownership Overlap (6–10) | 10 | - |
| 6 | `Dependency Graph` | Dependency Graph (11, 13) | 9.5 | AR-013 (Low) |
| 7 | `Interface Boundaries` | Interface Boundary (8, 12) | 10 | - |
| 8 | `Shared Structures` | Reusable Owned Structures, Shared Structure Tightness (14) | 10 | - |
| 9 | `Owner-To-File Mapping` | Subsystem Allocation, File Responsibility, Placement (15) | 10 | - |
| 10 | `Removal And Legacy` | Removal / Decommission, Legacy (16, 17) | 10 | - |
| 11 | `Design Walk` | Change / Refactor Safety, Example Adequacy, Design Walk (18, 19) | 9.5 | AR-012 (Low) |

Overall: `9.7` / 10. All categories were checked again for SR-012; what it doesn't touch is carried from ARCH-REV-007.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- A real `agy` was not reopened inside a living run. The same opening works today in a new run, also right after a Stop (`agy-interrupt-resend-transport`), so I expect no difference; `J3-STOPQ-AGY` will show it.
- Suggestion: the failed start after a Stop should show its own reason. `runtimeSessionReopenFailedResult` isn't right as it is, because it speaks of new tools.
- FU-014 (outside this ticket): a second Enter on a peer node's run before its node answers sends the message twice.
- For the implementer: two tests of `AgentStreamingService.spec.ts` that send a refusal fail with the new form, only because their fixture has no `pendingMessages`. With the field they pass unchanged.
- `origin/personal` also changed two of the docs in the plan, `W/docs/agent_execution_architecture.md` and `W/docs/chat.md`. Expect a merge there.
- Accepted, as the design records it: an empty wake that runs after the settlement and before the message's prompt is taken for the message. Nothing is lost.
- The rule needs the settlement of a message before the end of its prompt. All recordings show this order. If Grok ever changed it, the turn would stay open until the 300 s idle timeout, which fails the session, as with a missing settlement.
- `acp-agent-session.ts` has 496 non-empty lines of 500. The new field fits, but not much more.
- On AutoByteus and Grok a quick command that starts after a message has already waited 3 s is moved within a second. The design records this tradeoff.
- If Grok never settles an interjection, the turn ends through the 300 s idle timeout, and that fails the session. The design names it.
- Grok's extension methods aren't a public contract (RSK-001). The probes ran against the CLIs, not in the full app (RSK-002). WSL and Antigravity weren't probed.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`), SR-012 only
- Material-Premise Gate: `Pass` (MP-003, MP-004 reachable)
- Score: overall `9.7`/10; Boundary Encapsulation 8 (AR-011), Dependency Graph 9.5 (AR-013), Design Walk 9.5 (AR-012)
- Notes: AR-001 to AR-010 stay resolved. ARCH-REV-005 and ARCH-REV-007 stay valid for the runtime part and the message box. Rounds 1 to 7, mine included, passed "Antigravity: as today, never lost" without walking Stop there
