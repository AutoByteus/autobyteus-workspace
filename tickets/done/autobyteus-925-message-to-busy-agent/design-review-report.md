# Design Review Report

Paths: `W/` = `autobyteus-web/`, `S/` = `autobyteus-server-ts/src/`, `B/` = `S/agent-execution/backends/`, `T/` = `autobyteus-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-016, with DEC-017 as changed in `b6740ab908`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-016)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `probes/`, `evidence/`
- Relevant Solution Revision IDs: `SR-001` to `SR-016`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-011`
- Current Review Round: 11
- Trigger: SR-016, the answer to IR-009 (the number of model calls when such a turn is stopped or fails)
- Prior Review Round Reviewed: 10 (`ARCH-REV-010`)
- Latest Authoritative Round: 11
- Current-State Evidence Basis: worktree at `5c99ba40df`. Round 11 read the changes of SR-016 and the code of SR-015 they touch (`acp-turn-prompts.ts`, `grok-build-usage.ts`), ran five new orders and the implementer's eight on the real Grok 2.0.25, and replayed the final rule (`evidence/review-grok-call-count.log`, second part). Round 10, at `b6740ab908` (`origin/personal` merged up to `5e77d09f71`), read SR-015 in every document, the ACP session and Grok's profile, the price step and the 19 recorded cases, and ran nine more frame orders on the real Grok 2.0.25 (`probes/review-grok-call-count.mjs`, `evidence/review-grok-call-count.log`). What does not name SR-015 is carried from ARCH-REV-009. Round 9, at `b86232e357`, read every change since `cdbdf7898f` and modelled the new rule over the real `AgentRun` (`probes/review-agy-terminate-sr013.spec.ts`, `evidence/review-agy-terminate-sr013.log`). Round 8 had reviewed SR-012: every document change since `5dd55bd5b6`, and the code it rests on (Antigravity backend, factory, process and task monitor; `AgentRun` with its interrupt, termination, fence, lifecycle and admission; the registry's release; the member's stop; Claude's and ACP's reopening). I modelled the design's program states over the real `AgentRun` and `AgyAgentRunBackend` with a fake program (`probes/review-agy-stop-reopen.spec.ts`, `evidence/review-agy-stop-reopen.log`). The runtime part and the message box are carried from ARCH-REV-005 and ARCH-REV-007; their implementation was not reviewed here. Not run: the real or scripted `agy`, the repository's test suites, the full app.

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
- Scope guardrail confirmed: yes. Other long tools, Antigravity, DeepSeek Harness, a Grok task panel and a stable release are outside; DEC-015 plans one beta release after the merge.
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
| UC-009, 010 on Antigravity (SR-012) | Changed | Pass: DEC-013 | Pass: `R3-J3-STOPQ-AGY.md`, CR-003 | Pass | Confirmed | none |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-001, 012 on Grok 2, usage (SR-015) | Changed | Pass: REQ-012, DEC-016, DEC-017 | Pass: `S/token-usage/pricing/token-cost-calculator.ts:22`, CR-006, the recordings | Pass | Confirmed | none |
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
| `callsAfterAnswer {count, toolCalled}`, `model_calls_in_total` (SR-015, SR-016) | Pass: written by `AcpTurnPrompts`, read by Grok's usage builder | Pass: belongs to the running prompt, ends with it | Pass | Pass: 24 recorded prompts, the implementer's 8 and 15 of mine | Pass: the readers of the total stay as they are | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Tool results in saved conversations | `Not Affected` | Pass | Pass | N/A | Pass | Results are stored as returned |
| Usage records of Grok 2 turns (SR-015) | `Not Affected` | Pass | Pass | N/A | Pass | Same field, same meaning. This ticket was never released with the wrong count |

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
| DS-013 | Return/Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass: at "message settled" of DS-002 | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ClaudeCommandBackgrounding` | Pass | Pass | Pass | Pass | |
| `AcpAgentSession` | Pass | Pass | Pass | Pass | Grok's names stay in `B/grok/`. With SR-015 the session says only which calls messages brought after an answer; what Grok's number leaves out is known only to Grok's builder |
| `Agent` | Pass | Pass | Pass | Pass | Same shape as `appendToActiveTurn` |
| `BackgroundProcessManager` | Pass | Pass | Pass | Pass | |
| `AgentRunInputAdmissionState` | Pass | Pass | Pass | Pass | The backend offers and answers; it keeps no queue of its own |
| `resolveAgentPrimaryAction`, `localUserSubmission` | Pass | Pass | Pass | Pass | The box, the store and New chat ask one rule |
| `AgyAgentRunBackend.terminate` | Pass | Pass | Pass | Pass | Its acceptance is the proof that no program is left; the registry and the member's stop rely on it (AR-011 resolved) |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing of unread messages | Pass | Pass | Pass | Pass | My own search for timers in the backends and the input folder found none with this meaning |
| Extension requests on ACP | Pass | Pass | N/A | Pass | `AcpClientConnection.extension` exists |
| Background tasks, their end and notices | Pass | Pass | N/A | Pass | |
| Texts | Pass | Pass | Pass | Pass | |
| Opening the conversation again inside the run (SR-012) | Pass | Pass | N/A | Pass | Claude (`claude-session.ts:374`) and ACP (`acp-session-launcher.ts:125`) do the same |
| Order of output and settlement in a prompt (SR-015) | Pass | Pass | N/A | Pass | `RunningPrompt` already knows the messages of the prompt; nothing else keeps the last output |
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
| Whether the old program is gone | `B/antigravity/stream/agy-stream-process.ts:131`, the program kept by the backend (planned) | One owner | Pass | None. The process proves it; the backend keeps the process until then and is the only one to ask |
| Reopening after a Stop | the backend; the registry's retire and restore (`S/agent-execution/services/agent-run-manager.ts:415`) | Separate owners | Pass | None. The first inside a living run, the second for a run that has ended |
| How many model calls a turn had (SR-015) | `AcpAgentSession` (`callOrdinal`, by `observeCallBoundary`), `AcpTurnPrompts` with `grok-build-usage.ts` | Separate owners | Pass | None. The first gives calls that Grok 1 reports one by one an identity; the second completes a total that Grok 2 reports. No turn uses both: `turn_completed` is not read when calls were reported |
| One dispatch at a time | `S/agent-execution/domain/agent-run.ts:380,437,439` | One owner, `claimNextInput` | Pass | None. It also closes a small gap of today: `postUserMessage` doesn't check for a running dispatch |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `af7447b019`, type-only imports included, in a throwaway clone with every import planned in SR-003 stubbed, also `agent-run-input-entry.ts` and `AgentRunBackendInputWaiting`. Folder pairs that import each other: 76, 220 and 254 at depth 1, 2 and 3, the same before and after. 0 new pairs, exit 0.

- The new ACP and Grok files join the existing big server group (430 to 432 files) through `acp-agent-session-profile.ts`, as their neighbors do. No new break. The implementer will see this as one "review" line of the check; this is its disposition.
- SR-010 (web) adds no edge: `AgentStatus` in `localUserSubmission.ts` is imported today as a type and becomes a value, from a file that imports nothing of the app's stores or services. SR-011 adds projector -> `pendingTray.ts`; the projector reaches that file today through its handlers, and `pendingTray.ts` imports only types, the presentation contracts and a utility, so no cycle.
- SR-012: the factory needs `getRuntimeAccounts` (`S/runtime-management/runtime-accounts/runtime-accounts.ts`) for `launchFor`. It reaches that file today through `B/shared/conversation-account.ts`, so no new folder pair and no cycle. The backend gets the opener as a function and must not import the factory, which imports it. Both edges stand in the design's table (AR-013 resolved).
- SR-015 adds no edge between files. `acp-turn-prompts.ts` and `grok-build-usage.ts` already import types from `acp-agent-session-profile.ts`, where the new type stands.

The planned graph is explicit: `Pass`. Edges, their steps and the forbidden shortcuts are listed; collaborators come by constructor; `agentInitialized` is set before any turn can exist.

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
| `AcpTurnPrompts.agentSent(kind)`, `callsAfterAnswer`; `buildGrokBuildTurnUsagePayload(usage, context, { promptId, stopReason })` (SR-015) | Pass | Pass | Pass: the running prompt; the completed prompt | Low | Pass |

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
| Four files of SR-015 | Pass | Pass | Pass | Pass | `acp-agent-session.ts` has 495 non-empty lines; the two planned lines fit |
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

`Pass`

Walked in round 11 for SR-016. After Stop or an error, Grok's number is its finished tool rounds, at least 1. The true number is the tool rounds plus the answers that were finished before a message. With a tool round, all these answers are missing in Grok's number; without one, the "at least 1" already stands for the first of them. So the condition follows from what Grok counts, and `toolCalled` is enough: without a tool call the last added call is always the one that was cut off. My round 10 missed this: I had a Stop during a command, but none with a tool call and a cut answer together.

| Case (real Grok 2.0.25) | Calls: true / Grok / rule |
| --- | --- |
| The implementer's eight orders, run again | all right |
| Message taken, then Stop while Grok still writes its first tool call | 1 / 1 / 1. Grok shows the `tool_call` only when it is fully written, so `toolCalled` isn't set too early |
| The same after an earlier tool call | 2 / 1 / 2 |
| Text and a tool call in one reply, an answer, message taken, Stop | 2 / 1 / 2 |
| Message taken, a tool call that is written slowly, normal end | 3 / 2 / 3 |
| Message taken, a reply with two commands, Stop after the first was shown and before the second is written; no tool call before | 1 / 1 / 2: one too many. See Residual Risks; accepted under DEC-017 |

Walked in round 10 for SR-015. The question was whether a real order of frames is missing from the 19 cases. One common order was: in all of them a scripted reply is either text or a tool call, while real models often write text and call a tool in the same reply. I ran it and other missing orders on Grok 2.0.25 and replayed the rule (`evidence/review-grok-call-count.log`):

| Case | Calls: true / Grok / rule |
| --- | --- |
| Text and a tool call in one reply; the message comes before the text, in the text, or during the command | 2 / 2 / 2 each. Grok always sends the tool call after the text and settles the message after the command |
| The same with two commands at once | 2 / 2 / 2 |
| Three such replies with messages, one more message after a full answer | 5 / 4 / 5 |
| Such a command is moved and ends while the next answer is written, into which a message comes | 3 / 2 / 3; the wake after it 1 / 1 / 1 |
| After the message, the added call writes text and calls a tool, then Stop | 2 / 1 / 2 |
| The added call fails once with an error 500 and is tried again | 2 / 1 / 2. The failed try has no tokens, so it is rightly not counted |
| A reply with the tool call first and text after it | 2 / 2 / 3: one too many. See Residual Risks: not found in real use, accepted under DEC-017 |

Read, not run: the usage is built from the prompt that is just ending, because `effectContext` is taken before the end signal is applied (`acp-agent-session.ts`, `onExtNotification`); a session that loads its history has no running prompt; the price step and the statistics need no change.

Walked in round 9 for SR-013, with the rule as the Ownership Map states it (`evidence/review-agy-terminate-sr013.log`):

| Case | Result |
| --- | --- |
| The exact release at 208 moments after a Stop with two waiting messages: with the Stop, at its end, while the start waits, before and after the spawn, while the next turn runs | Always accepted, no program left, no turn or program after the answer, never two programs at once |
| Does waiting for the start's answer settle the message in time? | Yes, also when the backend passes the answer on one step later |
| The Stop fails, then the release, twice; then the program ends after all | Refused twice while the program lives, accepted once it is gone |
| A Stop between `TURN_STARTED` and the text | The run stays; the message behind starts the next turn |
| Two messages wait, Stop, a slow end | As in round 8: both run in order |
| A failed reopening | The three known reasons are errors of their own in the factory (`startRefusal`, `lostSessionOr`). Keeping the fixed text for the rest is right: the exit error does hold stderr (`agy-stream-process.ts:82`) |

Walked in round 8 for DS-012 as SR-012 had it; what failed there is resolved above. "Model" is `evidence/review-agy-stop-reopen.log`.

| Case | Result |
| --- | --- |
| Point 1: two messages wait, Stop, the old program needs 400 ms | Right (model). The turn's end frees the interrupt reservation, `claimNextInput` takes the first message at once, the start waits for the old program, then "first" and "second" run in order in the second program. Shown: idle, initializing, running |
| The same if the state became `stopped` only after `TURN_INTERRUPTED` | The offer would meet a stopping program and fail. The owner's text can be read that way (AR-012, resolved) |
| Point 2: terminate while the Stop still runs | Failed in SR-012: accepted while the old program lives (AR-011, resolved) |
| Point 2: terminate while a start waits or opens | Failed in SR-012: refused by `AgentRun`, because the message is still undecided (AR-011, resolved) |
| A Stop whose program isn't proven gone, then the registry's release | Failed in SR-012: accepted while the old program lives (AR-011, resolved). The waiting messages end with an error, as today |
| The user ends the agent, or the node quits, while it reopens | Works, but not as the walk says: `AgentRun`'s fence waits for the start, and `terminate` comes after it (AR-012, resolved) |
| Stop pressed again while it reopens | Right: no turn exists, so "no active turn", as on Claude and ACP while they reopen |
| Stop right after `TURN_STARTED`, before the text is written | The present `catch` ends the run. It must stay `stopped` (AR-012, resolved) |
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
- Review consequence / proportionate response: handled by what `terminate` now proves (AR-011 resolved)

### `MP-004` — an Antigravity agent is ended while its next start waits or opens

- Related approved requirement or established contract: AC-016 ("Shutting the agent down still ends it, and nothing starts afterwards")
- Relevant use case(s): UC-009, UC-010
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the user saves new model settings for a running Team while a message waits for an Antigravity member, and confirms that working members are stopped. An account switch cancels the waiting messages first, so it meets this only when a start is already opening
- Support evidence: `team-launch-save.ts:96`; `configured-agent-execution-handle.ts:230-236`: `interrupt()`, then at once `releaseExactRun`
- Forward current or approved target production caller/event path: `interrupt` -> the waiting message is claimed at the turn's end -> the Stop's end lets the start open -> `forceReleaseRuntime` -> `backend.terminate` -> `settleAcceptedTermination`
- Lifecycle preconditions and material consequence at the claimed point: the interrupt answers in the same moment in which the opening begins, so the release meets it every time a message waits, not by chance. `AgentRun` then throws "termination cannot settle while submitted input remains unresolved", and the save says "Could not stop a member … Nothing was saved."
- Reachability: `Reachable`, normal use
- Review consequence / proportionate response: handled by what `terminate` now proves (AR-011 resolved)

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. SR-016 is ready for implementation; everything passed in earlier rounds stays passed.

## Findings

None.

## Review Scorecard

| # | Category | From the verdicts above (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | Routing Classification, Use Cases And Behavior Basis, Supplemental Artifacts, Task Design Health, Material Premise, Unresolved Gaps (1, 2) | 10 | - |
| 2 | `Data Contract And Persisted Data` | Data Contract, Persisted-Data Transition (3, 4) | 10 | - |
| 3 | `Data-Flow Spines` | Spine Inventory (5, 7) | 10 | - |
| 4 | `Boundary Encapsulation` | Boundary Encapsulation (6) | 10 | - |
| 5 | `Ownership Overlap And Reuse` | Existing Capability Reuse, Ownership Overlap (6–10) | 10 | - |
| 6 | `Dependency Graph` | Dependency Graph (11, 13) | 10 | - |
| 7 | `Interface Boundaries` | Interface Boundary (8, 12) | 10 | - |
| 8 | `Shared Structures` | Reusable Owned Structures, Shared Structure Tightness (14) | 10 | - |
| 9 | `Owner-To-File Mapping` | Subsystem Allocation, File Responsibility, Placement (15) | 10 | - |
| 10 | `Removal And Legacy` | Removal / Decommission, Legacy (16, 17) | 10 | - |
| 11 | `Design Walk` | Change / Refactor Safety, Example Adequacy, Design Walk (18, 19) | 10 | - |

Overall: `10` / 10. Categories 2, 3, 7 and 11 were checked again for SR-016; the rest is carried from ARCH-REV-010.

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- SR-016: a message is taken after an answer, the next reply calls several tools, they are the first of the prompt, and Stop comes between them while the reply is still being written. The count is then one too high, and the cost at most too low. It needs all of this at once; DEC-017 covers it and no change is needed.
- SR-015: if a model puts the tool call first and text after it in the same reply, and a message is taken after that command, the rule adds a call that Grok has already counted. In 514 local Grok sessions with 996 tool calls no reply did this, while 128 had text first. The cost is then at most too low for one turn. DEC-017 accepts such rare differences; no change is needed.
- For the implementer (SR-015): `callsAfterAnswer` must be zero when the running prompt has already ended and only waits for its message to settle. The interface table and Guidance 18 say it in different words.
- A suggestion for the unit tests (SR-015): add one case with text and a tool call in one reply. It is the most common reply in real use, and `evidence/grok-call-count.log` has none.
- A real `agy` was not reopened inside a living run. The same opening works today in a new run, also right after a Stop (`agy-interrupt-resend-transport`), so I expect no difference; `J3-STOPQ-AGY` will show it.
- For the implementer: `terminate` during a running turn must still publish `TURN_INTERRUPTED`, as today through `interrupt` (L187), but it leaves the run `ended`, not `stopped`. The Ownership Map names only the stop of the program there.
- For the implementer: `terminate` must wait for the promise of the dispatch itself, not only for the opening. Otherwise `AgentRun` may not have settled the message yet.
- FU-014 (outside this ticket): a second Enter on a peer node's run before its node answers sends the message twice.
- For the implementer: two tests of `AgentStreamingService.spec.ts` that send a refusal fail with the new form, only because their fixture has no `pendingMessages`. With the field they pass unchanged.
- `origin/personal` also changed two of the docs in the plan, `W/docs/agent_execution_architecture.md` and `W/docs/chat.md`. Expect a merge there.
- Accepted, as the design records it: an empty wake that runs after the settlement and before the message's prompt is taken for the message. Nothing is lost.
- The rule needs the settlement of a message before the end of its prompt. All recordings show this order. If Grok ever changed it, the turn would stay open until the 300 s idle timeout, which fails the session, as with a missing settlement.
- On AutoByteus and Grok a quick command that starts after a message has already waited 3 s is moved within a second. The design records this tradeoff.
- If Grok never settles an interjection, the turn ends through the 300 s idle timeout, and that fails the session. The design names it.
- Grok's extension methods aren't a public contract (RSK-001). The probes ran against the CLIs, not in the full app (RSK-002). WSL and Antigravity weren't probed.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10`/10
- Notes: AR-001 to AR-013 are resolved; SR-015 and SR-016 have no finding. ARCH-REV-005, ARCH-REV-007 and ARCH-REV-009 stay valid for the runtime part, the message box and Stop on Antigravity. Rounds 1 to 7, mine included, passed "Antigravity: as today, never lost" without walking Stop there; API/E2E found it
