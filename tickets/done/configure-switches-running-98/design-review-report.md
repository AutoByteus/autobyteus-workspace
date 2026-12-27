# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/configure-switches-running-98/requirements-doc.md` (SR-017, `Approved`, unchanged since SR-016; DEC-011 decided anew by the user, 2026-12-27; DEC-021 by the Solution Designer within his words)
- Upstream Investigation Notes: `investigation-notes.md` (same folder)
- Upstream Solution Revision Record: `solution-revision-record.md` (same folder)
- Reviewed Design Spec: `design-spec.md` (same folder)
- Supplemental Task Artifacts Reviewed: `autobyteus-server-ts/docs/design/runtime_switch.md` (new project document), `docs/design-cases.md` case 87; from earlier rounds: `evidence/IMP-01-unspoken-conversation.md`, its two probe results, `evidence/IMP-01-trial-fix.patch`, `evidence/IMP-02-pick-taken-back.md`, `code-review-report.md` (CRR-003), `evidence/code-review/CRR-001-pick-not-saved-result.txt`, `evidence/API-31-32-live-codex-run-2.log`; DI-01 in `implementation-revision-record.md`
- Relevant Solution Revision IDs: `SR-017` (difference to `SR-016`)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-015`
- Current Review Round: 15
- Trigger: SR-017, the Solution Designer's answer to AR-017 to AR-020
- Prior Review Round Reviewed: 14 (`ARCH-REV-014`, Fail on SR-016)
- Latest Authoritative Round: 15
- Current-State Evidence Basis: branch `codex/autobyteus-98-configure-switches-running`, code at `342f52c95c` (SR-013 built, autobyteus-87 and 97 merged), documents at `518979d4ad`; design base `a7fef927d4`. For SR-014 the stops of an agent and of a team member, the interrupt of every runtime, the notice's way into a run, the page's stream and the run's report were read; nothing was run in rounds 12 to 15. In round 14 the end of a run that did not start, a page's connection and its refusals, the SDK's chat, the Settings Save and the account change were read, against `origin/personal`; the worktree is being built on, so its unfinished files served only as a hint. The evidence of autobyteus-498 on an interrupt without an answer was used. Sections not touched by SR-014 are carried from the earlier rounds.

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: live runs stopped and replaced (the new stored record of the design's rationale is withdrawn; `High` stands without it) while operations and turns arrive; a changed REST answer; the pick's effect on a binding changes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design is `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: one runtime and model per agent or team member, changed in Configure or in a chat, and all its conversations follow. A Save stops a working agent, switches it and sets it going again. A conversation whose switch was not saved goes on with its old model. One whose new runtime does not start stays on the new one, stopped, and its next message tries again (DEC-011).
- Relevant existing behavior and evidence confirmed: Save, Reset, pick, reopen, idle shutdown, input, observer, stream, page session, released SDK chat, team selection save, account change: read in the code.
- Scope guardrail confirmed: yes. Folders, delegated runs and other products' runs are outside. The SDK is inside only as DS-007 says.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: `None`. The requirement changes of SR-004 to SR-013 stay inside the user's direction; DEC-001 and DEC-011 are his own decisions, in his words. The Solution Designer tells him of DEC-010 to DEC-021. DEC-014 replaces a detail of autobyteus-844; it follows from what the user asked for here (stop, switch, start when he saves). UC-013 reaches past applications, but UC-008 needs the rule, and one rule for one fact is right.
- Use cases missing from the design: none. The Model Router's own run, missing in SR-006, is covered. A run that works on after a failed turn, missing in SR-002, is covered by autobyteus-97's report going on after `FAILED`.
- Statements about existing code the design relies on: opened at their places, and true. New in this round: "every other platform notice goes to an agent that has worked before". Checked for each sender: skill and tool-list notices are posted only while the run's status is `running`, else they wait for its next input; usage-limit, continue, restart, delegation and background-task notices follow the agent's own work; the runtimes' own notices follow a turn; team changes reach team members only. Checked in this round: both kinds of commit (`continuationFor`, `applyRuntimeSelection`), every failure in and after `persistAndPublish`, and the readers of `ended` in the packages, samples and server (only the released chat's `load`; the server's own `working` is computed from it).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002, UC-004, UC-005, UC-008, UC-009 | New, Changed | Pass | Pass | Pass | Confirmed | — |
| UC-006 (a) | New | Pass | Pass | Pass | Confirmed | — |
| UC-006 (b) | New | Pass | Pass: DEC-011 | Pass, since SR-017 | Confirmed | — |
| UC-007 | Withdrawn | Pass | DEC-021 | N/A | Confirmed | — |
| UC-003 | New | Pass | Pass: DEC-001 | Pass | Confirmed | — |
| UC-013 | Changed | Pass | Pass: reproduced by the probe, S0, S2, S4 | Pass | Confirmed | — |
| UC-010 to UC-012 | Passing through, Preserved | Pass | Pass | Pass | Confirmed | — |

Checked for SR-008, in the code: where a switch still waits for the next message, taking it back leaves no trace.

- Stopped conversation, pick or Save: `switchRuntimeInPlace` commits with `re_edit` and starts nothing. `selectionContextFor` takes the pending switch's `from` as the reference, so the old model is `same_session`, and `applyRuntimeSelection` clears the pending switch and keeps the old session.
- Team member, pick: `TeamMemberRuntimeSwitch` with `re_edit` uses the same two functions and starts nothing.
- Team member, Save: `updateSelections` → `planTeamLaunchSave` uses them too.
- The hand-over after two switches names the newest closed journal with work entries (`runtime-handover-notice-builder.ts`), not the empty one between: true.
- Resuming the session that was left needs new stored state: true. After the start neither its ID nor the pending switch is stored.

Checked for SR-009, in the code:

- The switch checks the picked model before it answers `SWITCHED`, for a live and a stopped agent (`StandaloneInPlaceRuntimeSwitch.plan`) and for a member (`TeamMemberRuntimeSwitch`): true.
- The switch of the other conversations checks the changed member only: true. `saveMemberLaunch` sends one patch; `resolveTeamRunSelectionTargets` makes targets of the patches only, and `planTeamLaunchSave` validates those. It is the one plan for a live and a stopped Team.
- Readers of a saved override that could rely on its models having been usable: none. The only reader is the launch configuration service's own view. It works the state of the models out again at each read (`hostCapabilityValidator`), and a new conversation starts only if that reading is `RUNNABLE` (`requireRunnableConfiguration`). `application-definition-runtime-readiness.ts` uses the same view. A model can go down after any Save, so no reader could rely on it before either.
- A pick cannot make an application less ready: it only replaces one launch by one that has just been accepted.

Checked for SR-010, in the code. The three questions of the handoff:

1. *Reach of the plain start with a pending switch.* `pendingRuntimeSwitch` on a standalone run comes from the Settings Save, the Model Router's launch change, a pick, the automatic switch and this ticket's switch. Every one of these runs is started by `activateOnce`, so one place serves all. What each holds:
   - Nobody spoke: Studio's or an application's run after a Save, the router never asked: `none`, plain start on the saved launch. Nothing is lost.
   - Work came as a notice (delegated run, the router after a request): counted, `present`, the switch as today.
   - Automatic switch: follows a failed turn, so an input is recorded: `present`.
   - An earlier attempt had written the marker and then failed: the work is in the closed segment, which is read: `present`; the attempt is completed as today.
   - `activatePrepared` keeps the pending field in its target today; the design says it is cleared in the same commit. `persistAndPublish` already passes `clearPendingRuntimeSwitch`, and a commit that did not land leaves the record with the pending switch, so the next try finds the launch it committed.
   - The two checks: the switch path does not ask today either whether the model is offered. The token-usage check it drops protects the older usage of a run; a run nobody has spoken in has none, and `assertCurrentSchemaReady` stays.
2. *Can the repetition go on for something else than work?* Withdrawn: SR-014 removes the repetition.
3. *A team member's live run:* reached. `ConfiguredAgentExecutionHandle` starts members through the same `AgentRunManager`, and the busy-run recorder and the background-task query already ask them by their run ID. `createApplicationRunAccess` holds the manager and builds `createApplicationConversationRuns`; the design names both since SR-011.

Checked for SR-011 (which waits get no signal): withdrawn, SR-014 waits for nothing.

Checked for SR-012 and SR-013: what they said of stored switches is withdrawn by SR-016. What stays true of autobyteus-87's code, and SR-016 uses: an ended conversation keeps the members from before an update until it is restored, so a leaf's address can name another agent there. `switchToSaved` compares the agent (`agentDefinitionId`) and leaves that conversation alone. Both IDs come from `resolveScopedAgentMemberRef`. A repeated `ATTACHED` keeps the members.

Checked for SR-014, in the code at `342f52c95c`. The three places the handoff names:

1. *A member whose new runtime does not start.* `ConfiguredAgentExecutionHandle.postMessage` → `startForInput` answers `AGENT_RUN_ACTIVATION_FAILED` with the reason, so the Save knows it. The Team stays live and reports `FAILED`. The way back is withdrawn.
2. *A stop that fails after the interrupt.* The run is closed for input, so the notice is refused and logged, and the Save says it. The next Save or pick finds the same prepared release and repeats it. As after an account change. A member's interrupt could also never end (AR-014); SR-015 gives it the limit.
3. *The page around the interrupted and the continued turn.* Works. Every runtime delivers the turn's end before its stop answers (Codex's release waits for it, Claude, Antigravity and the ACP runtimes close the turn, the native one drains its stream). So no turn is open when the page is told, for an agent and for a member. The page reads the new model; the continued turn, starting meanwhile, is not ended by that read (`settle` compares the turn). The notice does not reach the live stream: both projections answer `null` for what they do not know. That settles the open point of the investigation notes by reading.

Also:
- A message in `sendRunInput` holds the queue until its turn has started, so a Save never meets a person's message half given.
- The hand-over in front of a platform notice works for the account change's notice today; the new one takes the same way.
- "Works": an agent whose turn failed counts only if a background task of it runs.
- `interruptedAddresses` does not mean what SR-014 read from it (AR-013, corrected by SR-015). It is made from `runningMemberAddresses` → `delegatedRunStatusOf`, which says `running` also for a member that only has a background task.

Checked for SR-015, in the code:

- `releaseRuntimeForUserStop` with the manager's interrupt and its limit is what `stopForAccountChange` of the same handle does. Its callers are the person's Stop of a member (`team-run-service.ts`, command `stop`) and `TeamLaunchSave` with "all"; both are named in Change Scope and in the tests.
- What it changes for them besides the limit: the input is closed before the interrupt, not after it, so a message still waiting cannot start one more turn in between. The release closes it today anyway. An idle member is quiet at once, so nothing takes longer.
- An unanswered interrupt: Claude's release closes the turn as interrupted and ends the process, so the page's turn ends and the member can be told. Codex counts as not stopped after up to 20 s; the Save says so, and the next Save or pick repeats the release.
- The new sender in `turn-failure-records.ts`: only the state of a failed turn that has a newer one reads that list (`turnFailureStateOf`, used by the claims behind Continue). It answers "continued" there. Whether a failure is still open does not depend on it. Right.

Checked for SR-016, in the code. The three places the handoff names:

1. *The end of a run that does not start.*
   - An `ATTACHED` binding: right after at most a second. `checkEnd` finds the run inactive, `handleTerminated` writes TERMINATED and tells the application. The next message reopens it: `bringBack` → `restoreAgentRun` → `RUN_NOT_RESTORED` with the reason, which the chat shows.
   - A `FAILED` binding: never. `checkEnd` returns while `lifecycle.failed`, and only a run that works again clears that. A chat without a connection can't start it then, and an open one doesn't show the reason: AR-017, MP-11; answered by SR-017.
   - "It activates the run or shows the reason, whatever the binding says" is true for `sendRunInput`, not for the chat. The chat goes `reopen → connect → sendInput`; `reopen` answers a binding that is not TERMINATED as it is, and `connect` is refused without a live run (`ApplicationAgentStreamRuntimeSource.attach`: `RUNTIME_NOT_ACTIVE`). With a connection from before, the input arrives, the start fails, and the page gets the fixed text "Application agent input was rejected."
   - On `origin/personal` a pick ends the binding first (`endAsIdle`, for ATTACHED and FAILED), so the next message always meets TERMINATED and shows the reason. SR-016 lost that; SR-017 has it again.
2. *A second Save, or a pick during a Save.* Holds.
   - Save A → B, then B → A at once: each conversation reads A in its queue; the second finds `already`.
   - A pick on P while a Save is applied: the pick switches P; the Save, next in P's queue, reads Configure and may switch it back; then the pick is stored, its difference reaches P too, and P ends on the pick. If the pick is what Configure showed before the Save, the Save is the later choice and counts.
   - The function given to `switchToSaved` adds no import from the continuation to the launch save or the configuration service.
3. *`runtime_switch.md`.* Five of six rows held; the rest was AR-019, corrected by SR-017.
   - Settings: the web client's Save sends `mayStop: "none"`, so a live run is refused with "Stop it to change settings": true.
   - `stop_if_running`: "all", saved, used from the next message, says whom it interrupted: true.

Also:
- Going without a stored switch is right for what is left: a refused switch is rare, because Configure checks the models before it saves, and the Save names it. An end of AutoByteus in the middle of a Save leaves the other conversations on their old model: one crash in some seconds, accepted.
- AR-012's case: Configure does not count that conversation, and REQ-002 says that a joining member starts on its default. True to the requirement as it is now.
- A Save of the same launch again reaches nothing; said in Key Tradeoffs.

Checked for SR-017, in the code:

- *The end in the queue operation.* `transition` writes once: a second end finds TERMINATED and tells nothing. It keeps a failed conversation's record as FAILED and marks one stopped at work as STOPPED (`endedAs`), so `interrupted` is the right source for `endedWhileWorking`. It closes the page's connection by itself (`publishTerminal`), before the page is told of the switch.
- *`detachBinding`* waits for what the observer is just storing, so a failure told at that moment is stored before the end. It does not wait for the binding's queue.
- *Not ended:* a run that could not be stopped is live; one that was down before a refused switch is as it was. Both right.
- *The reason of a member's failed start* arrives: `startForInput` → `AGENT_RUN_ACTIVATION_FAILED` with its message → `requireAcceptedInput` throws that text → `deliverInput`. A single agent's text over an open connection is only "Application runtime '…' is not available" (`postAgentInput` drops the cause); after a switch it does not come to that, because the conversation has ended and the reopen names the reason.
- `runtime_switch.md`: the three places say what the code does.

## Supplemental Artifact Coherence Verdict

| Artifact | Linked From | Agrees With The Core Artifacts? | Verdict |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/design/runtime_switch.md` | `DESIGN.md`, `docs/design/README.md`, design spec | Yes, since SR-017 | Pass |
| `docs/design-cases.md`, case 87 | Design spec | Yes | Pass |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec, Task Design Health | — |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant` | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | The live case of `switchAgent` | — |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | DS-002, Removal Plan | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationConversationSwitches` | Pass: `notStarted` has its own meaning beside `notSwitched` | Pass | Pass | N/A | Pass | Pass |
| `TURN_COMPLETED` without a turn | Pass: one more occasion, written into the documents | Pass | Pass | Pass: contract, validator, chat model, sample | Pass | Pass |
| Notice to a stopped agent | Pass: the third line's condition holds for an agent and a member | Pass | Pass | Pass | Pass: the two shared sentences have one place | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Overrides and run launches | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | No new record. The withdrawn table was never released |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded Local | Pass | Pass | Pass | Pass | Pass: the continuation service ends the binding of a run that is down | Pass | Pass | Pass |
| DS-003 | Bounded Local | Pass | Pass: the member's stop has the limit | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-007 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Continuation service, `switchToSaved` | Pass | Pass | Pass | Pass | Queue, comparison, both switches and the notice stay inside; Configure's launch comes through the function it is given |
| Launch save service | Pass | Pass | Pass | Pass | — |
| Lifecycle, `switchBoundRunAsOwner` | Pass | Pass | Pass | Pass | — |
| Stream subscription, `conversationChanged` | Pass | Pass | Pass | Pass | The session's one handle; the subscription decides |
| Team run manager, `updateSelections` | Pass | Pass | Pass | Pass | Reached through the execution scope |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent switch, replacement of a bound run | Pass | Pass | Pass | Pass | Same lane pattern as `stopForAccountChange` |
| Stop a working run and set it going again | Pass | Pass: agent and member use the account change's two steps | Pass | Pass | Reason against `RunWaker` is right: an application's agent run has no root |
| Team member's save | Pass | Pass | N/A | Pass | Works live and stopped; `UNCHANGED` is found before any stop; `canSwitchRuntime` is not on this path |
| What happens when a switch is refused or does not start | Pass | Pass: the platform's own behavior | N/A | Pass | With the end of the binding, as on `origin/personal` |
| "Has anyone spoken?" | Pass | Pass: the inspector that team members and the account case already use | N/A | Pass | Extended by the router's request; its other readers never see the router's run |
| What a runtime says only when asked | Pass | Pass: the run's own question; `inspectBackgroundWork` answers `unknown` for runtimes that report by themselves, where `none` is needed | Pass | Pass | — |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| How a live application agent switches | `orch/services/application-run-binding-continuation-service.ts` `switchAgent` | One owner | Pass | — |
| What a conversation runs on, what is wanted | Run metadata; the slot's launch | Separate owners | Pass | — |
| "This run holds a conversation" | `agent-memory` `AgentConversationActivityInspector` | One owner | Pass | — |
| Saving a slot | Launch save service | One owner | Pass | — |
| "The run works" | 97's `ObservedRunLifecycle` for the application; `busy-runs.ts` for a stop | Two facts: the second counts background tasks and asks Codex | Pass | The second is the account change's own measure, reused |
| A member's switch | `switchMemberRuntime`; `updateSelections` | Separate owners | Pass | The pick has two conditions a Save has not |

## Dependency Graph Verdict

Module graph of the current code, type-only imports included: TypeScript parser over `autobyteus-server-ts/src` at `a7fef927d4`: 86 modules, 61 pairs that import each other, one cyclic group of 80. `application-orchestration ↔ application-platform` is one of the pairs. The new edges between modules all exist today (`application-platform → application-orchestration`, `agent-execution → agent-team-execution`, both reporters → `runtime-management`). None adds a pair or a cycle. SR-006 adds no edge: the lifecycle service imports the inspector today. SR-014 adds none between modules: `restart-resume` → `agent-execution` and `agent-memory` → `agent-execution` exist, the rest is inside `agent-execution`.

SR-016 adds none.

The planned graph is explicit: `Pass`. `ObservedRunLifecycle` is as on `origin/personal` again.

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | Graph above | — | Pass |
| An edge pointing back against a spine | No | Continuation → communication and continuation → launch save are forbidden | — | Pass |
| A shared or lower-level module depending on a higher one | No | — | — | Pass |
| A boundary bypass | No | The override and binding stores are as on `origin/personal` again | — | Pass |
| A hidden dependency | No | `onConversationSwitched` is connected as `onWorkingChanged` is, before use | — | Pass |
| An edge no step uses, or a missing one | No | — | — | Pass |

Each claim in the design about imports: `Pass`. No application SDK depends on `@autobyteus/agent-presentation-contracts`; no new module cycle.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `save`, `savePick` | Pass | Pass | Pass | Low | Pass |
| `upsertOverride`, the model check as an explicit argument | Pass | Pass | Pass | Low | Pass |
| `switchToSaved` | Pass | Pass | Pass | Low | Pass |
| The page's `INPUT_REJECTED` (existing) | Pass | Pass | Pass | Low | Pass: carries the reason since SR-017 |
| `switchBoundRunInPlace` | Pass | Pass | Pass | Low | Pass |
| `saveMemberLaunch` | Pass | Pass | Pass | Low | Pass |
| `conversationRuns.workOf`, `continueStopped` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `saveMemberLaunch` maps the Team's results; `conversationChanged` on the stream handle is the session's only way to its subscription.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `application-orchestration` | Pass | Pass | Pass | Pass | — |
| `agent-execution`, `agent-team-execution` | Pass | Pass | Pass | Pass | — |
| `application-agent-communication` | Pass | Pass | Pass | Pass | — |
| Web Configure | Pass | Pass | Pass | Pass | One consumer of the changed answer, as the design says |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The counts, server and web | Pass | Pass | Pass | Pass | One contract file |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ApplicationConversationSwitches` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Pass`

Each domain word keeps one meaning: `Pass` (*Waiting switch* goes)

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The added server files, the contract file | Pass | Pass | N/A | Pass | — |
| The modified files | Pass | Pass | N/A | Pass | `turn-failure-records.ts` and the member's handle are named since SR-015 |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the design's file mapping | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `renewLostSession`'s question for the account case | Pass | Pass: `activateOnce` asks first, for every reason and also with a pending switch | Pass | Pass | `ConversationOnAnotherAccountError` comes only from a started restore, so the order holds |
| `AGENT_AT_REST`, `agentActivity`, `onAgentAtRest`, the follow-up and its timers, `backgroundWorkOf`, the `waiting` count, their texts, tests and docs | Pass | Pass: DS-002, *an agent that works* | Pass | Pass | Searched in the code: nothing else uses them |
| The table, its store and rows, `beforeInput`, `applyAllWaitingSwitches`, `joins`, the second try after a reopen, `goBack` | Pass | Pass | Pass | Pass | Five files go back to `origin/personal` |
| The pick's end of an ATTACHED or FAILED binding; 86's sentence; comments and docs | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Pick path, page event | No | Pass | Pass | — |
| The SDK's chat keeps its disconnect after a pick | No: one path, it follows what the page says | N/A | Pass | A published SDK must work on an older AutoByteus; no version is asked |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Five steps on the built state, the removal first | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Answer of a Save | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. Walked for SR-017:

- *Any single agent, the new runtime does not start* (last answer fine or failed, at rest or at work, never spoken with; by a Save or a pick): run down → observer detached → TERMINATED, the application told once → the page's connection ends, it reads its page → next message: reopened, start tried, reason in the chat → usable model saved: committed, next message answers. Works. A chat opened later reads "ended" and sends by the same way.
- *"Switch and continue":* the pick ends the binding; the Continue reopens it and shows the reason. Released and new chat. Works.
- *The commit fails and the old launch does not start either:* `refused` with the commit's reason, ended, no notice; the next message tries the old launch. Works.
- *Member, at work or at rest, or of a stopped Team:* saved; at work the Save names the reason; with a message the refusal carries it. The Team lives on. Works.
- *A message waiting in the queue meanwhile:* refused, back in the box; sent again, it shows the reason. Accepted.
- *The end itself fails:* logged. The observer is off then, so the conversation stays open until AutoByteus starts again or the next Save or pick. It takes a failing database write; accepted.

Walked for SR-016:

- *Refused by the checks; the commit fails after the stop, the old one starts:* works, told if it worked.
- *Second Save; pick during a Save; Reset; another agent at the address; nobody there:* work, see *Checked for SR-016*.
- *A pick onto a runtime that does not start:* `SWITCHED`, saved in Configure; then the agent's other conversations are stopped for it too, those at work included, and stay stopped. Follows from DEC-007 and DEC-011; said in Key Tradeoffs and to the user.
- *A member with only a background task; a turn that begins between the question and the stop; a program that does not answer:* as in SR-015. Work.

Walked for SR-014 and SR-015, still valid:

- *Agent in a turn, another runtime:* checks → works → interrupted, released, committed, started → page told → notice with the hand-over in front → new turn. *Another model of the same runtime:* the same without a hand-over. *Member in a turn:* the same with `updateSelections` "all"; the others are not touched; the notice starts it. Work.
- *Turn ended, a background command runs:* told without the sentence on the turn, agent and member; Codex by its answer. Works.
- *At rest; stopped by the user before; last turn failed:* switched, no notice. *A pick, the same agent working in another conversation:* that one as by a Save. Work.
- *Model Routing changes the launch at the same moment:* `refused`, started again on what is stored now, told. Works.
- *A and C of a team are changed, A works, C rests:* A is told first and may write to C while C is switched; C's activation fence holds that message. Works.
- *An agent stopped but not yet told when AutoByteus ends:* silent until the next message; accepted.

The walks of SR-012 and SR-013 were of stored switches and are withdrawn.

Walked for SR-010 and SR-011 (what waited for a command is withdrawn by SR-014):

- *A pick in the open chat:* closed, read, not ended → connected; the catch-up reads what came between. A stopped conversation, a chat on an older AutoByteus: reads ended, waits. A refused connection: one more read, no loop. A member's chat keeps its connection. A Continue that is refused behind a switch: ends with the same rule. All work.
- *Nobody has spoken, another model or runtime:* plain start, live and stopped; the new runtime does not start: the next try is a plain start on the saved launch. Works.

Walked for SR-006 to SR-009:

- Which runs reach the question: every started standalone run, since SR-010 also with a pending switch: Studio's, applications', delegated copies, the Model Router's.
- What each holds after its first input: a person's, an application's or another agent's message is a `user` record, written before the model answers. A delegation's work packet counts. So a stop, a crash or a failed turn after the input leaves `present`. AutoByteus's own runtime writes an `assistant` record for each answer of the model, also an empty one.
- Archived records: complete segments are read; a pending segment's records are still in the active file. After a switch the closed journal counts.
- Runs from older versions: `startedAt` (May 2026) is younger than the recorder of Codex and Claude (April 2026), and `activateOnce` refuses a started run without it. The active file's old name is migrated.
- Damage: `indeterminate`, so the restore as today. A team member refuses there; the difference is said in the design ("for `none` and `present`") and right, since refusing would be new behavior.
- The Model Router's run: its request counts now. Answered with its tool only, stopped before its closing line, or not answered at all: `present`, so it resumes as today. A router run created and never asked: `none`, plain start, nothing lost. The account case is corrected by the same condition.
- The plain start itself: `activatePrepared` keeps `startedAt`, stores the new session's ID, and an uncommitted record leaves the run as it was. AutoByteus's own runtime and Codex: proved by the trial fix.
- Two switches of a live agent without a message, or one taken back (SR-008): each stops, commits and starts; nothing is pending; the next message carries one hand-over that names the journal with the work. A stopped conversation and a member: no trace. Works as DEC-014 says.
- A pick for a member while another member's or the shared model is down (SR-009): switched → saved, the other launches as they were → the other conversations are switched for that member only → its own check passes → they follow. Configure shows the pick and, as today, the model that is down. Both members picked one after the other, and the shared default down too: works. A new conversation starts once every model can be used, as today. Works.
- For an unspoken run: reopen, another account, a second switch: work.
- The walks of rounds 2 and 3 that passed are unchanged.

## Material Premise Validation

### `MP-2` — the new launch does not start, with the same runtime

- Related approved requirement or established contract: UC-006 ("does not start"), REQ-006, AC-006, DEC-011
- Relevant use case(s): UC-006, UC-009
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: the approved use case names a runtime that does not start. The person changes only the model, the most common change, and the restarted program fails with it or fails at that moment
- Support evidence: Configure's model list and the chat's picker offer other models of the same runtime
- Forward path: `plan` → `RunModelSelectionService.continuationFor`: same runtime, not the native one → `same_session` → `applyRuntimeSelection` writes the new model with **no** pending switch → start fails → the design's condition "only while the stored record still has the pending switch of this attempt" is false → no way back
- Lifecycle preconditions and material consequence: the run is down with the new model stored, while the answer says "could not switch". At the next message `factsOf` equals the row, the row is removed as "already on it", and the message meets the same start
- Reachability: `Reachable`
- Review consequence: AR-002, resolved by SR-005. Since SR-016 there is no way back; this case and the other runtime are treated alike

### `MP-5` — the application is opened after the agent failed

- Related approved requirement or established contract: REQ-007 ("also in a chat that is open at the time"), AC-015
- Relevant use case(s): UC-001
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: a turn fails at a usage limit. Later he opens the application, sees the error, opens Configure beside it, saves another runtime and looks at the chat
- Support evidence: the application's page, Configure in the entered application
- Forward path: binding FAILED (autobyteus-97 keeps it so until the next work or a restart of AutoByteus) → `application-agent-conversation-service.ts`: `ended = binding.status !== "ATTACHED"` → `agent-chat.ts` `load`: `if (!ended) await connect()` → no connection → Save → switched live → `conversationChanged` finds no open session
- Lifecycle preconditions and material consequence: the header keeps the old model until he writes or reloads
- Reachability: `Reachable`
- Review consequence: AR-006, resolved by SR-005

### `MP-6` — the Model Router worked, and its run is started again

- Related approved requirement or established contract: REQ-011 ("nobody has spoken in"; DEC-013: "nothing can be lost"); `docs/modules/model_routing.md`: "Talk or the next request resumes the same conversation"
- Relevant use case(s): UC-013
- Initiating basis kind: `System`, then `User`
- Independent product-supported initiating trigger: a runtime request (a delegation without a usable default, or a usage limit), then a restart of AutoByteus or a Stop of the router, then Talk or the next request
- Support evidence: `model-routing/services/model-router-agent.ts` `ensureOnce` → `resolveInputReadyAgentRun`; the Model Routing page's Talk
- Forward path: `model-router.ts` `send` posts the request with `originalContent: null` → recorded only as `system_task_notification` from `system.model_router` → the router reads, searches and answers with the tool `propose_runtime_and_model`; its skill asks for no closing text → started again → `restoreStarted` → inspector `none` → plain start, the old session's ID replaced
- Run on invented records with the built classes: notice, tool call, tool result → `none`; with one line of text → `present`
- Lifecycle preconditions and material consequence: a router on an external runtime (Claude, Codex, …) that has not yet written any text: its first requests, or one stopped before its closing line. That is the one coincidence. The chat still shows the request and the tool calls, but the agent has lost them for good: asked "why this model?", it does not know. Today it resumes
- Reachability: `Reachable`
- Review consequence: AR-008, resolved by SR-007

### `MP-7` — a pick while another member's model is down

- Related approved requirement or established contract: REQ-010, AC-012
- Relevant use case(s): UC-009
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: the application's team runs on the user's own model server, the server is off, a member's answer fails, he taps "Switch and continue"
- Support evidence: UC-009 names the failed answer; Configure offers such models
- Forward path: `switchModel` → `SWITCHED` → `savePick` → `upsertOverride` → `requireApplicationCurrentModelSelections` over every leaf and team scope → refused → only a log line
- Lifecycle preconditions and material consequence: none beyond the trigger; the chat switches, Configure and the other conversations do not
- Reachability: `Reachable`
- Review consequence: CR-001 of the code review, resolved in the design by SR-009. ARCH-REV-001 to ARCH-REV-006 passed "runs the same save" without asking what that save refuses

### `MP-8` — a Codex member's command ends while another member works

- Related approved requirement or established contract: REQ-003 ("In a team each member is switched when it has finished itself. A command it still runs in the background is work too"), AC-003
- Relevant use case(s): UC-003
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: he saves another model for one member while the team works
- Support evidence: AC-003 names a team with one member working and Codex with a background command that outlives its turn; members hand work to each other and work at the same time
- Forward path: member A (Codex) starts a command, ends its turn and hands over to B → Save → A `running`, waits → `isWorking(bindingId)` is true, because `ObservedRunLifecycle` counts every member → no timer → A's command ends; Codex sends nothing, so no `AGENT_AT_REST` → nothing until some member of the team ends a turn
- Lifecycle preconditions and material consequence: B's turn is longer than A's command, the one coincidence. A has finished but stays on the old model until then. If B writes to A in that time, A answers with the old model: this message does not pass the application's `beforeInput`. A member on Claude, Antigravity or AutoByteus's own runtime is switched at once, because its end of a task is an event
- Reachability: `Reachable` (read, not run)
- Review consequence: AR-010, resolved by SR-011

### `MP-9` — a Save after an update that replaced or added a member

- Related approved requirement or established contract: REQ-002 with UC-002 ("in every existing conversation of that team"), REQ-006 (Configure says what happened), REQ-005's sentence ("the conversations you already have switch to it and continue")
- Relevant use case(s): UC-002, UC-009 (the other conversations of a pick)
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: he updates an application whose new version has another agent at `/writer`, opens Configure and saves another model for the team. Later he continues an older conversation
- Support evidence: autobyteus-87 exists so that updated members reach existing conversations; an application's conversations are ended when idle, and by the update itself
- Forward path: conversation ended, its binding and stored Team still have the old agent W at `/writer` → `waitingSwitches` finds the leaf of the new agent X by address and writes a row for W's run → `applyOne`: W is among the binding's members → `saveMemberLaunch("/writer")` → `saveStoppedTeamLaunches` writes the launch on W → `switched`, row removed → the next message restores the Team → `followStored`: W becomes a former member, X joins with its agent's default or the run's first launch → X answers on that, not on what he saved. A member the update **added** gets no row at all
- Lifecycle preconditions and material consequence: the conversation was not opened between the update and the Save, the one coincidence, and the usual state of an older conversation. Configure counts it as switched, and nothing corrects it
- Reachability: `Reachable` (read, not run)
- Review consequence: AR-012, resolved by SR-013. Since SR-016 that conversation is left alone and not counted; the joining member starts on its default (REQ-002, FU-010)

### `MP-10` — the program of a working team member does not answer the interrupt

- Related approved requirement or established contract: REQ-003 ("stopped at once"), REQ-006 (Configure says what happened); the design's own risk "a provider that does not answer the interrupt"
- Relevant use case(s): UC-003
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: he saves another model while a member of an application's team works; that member's program hangs. One coincidence
- Support evidence: autobyteus-498, `design-spec.md` line 660: "Without the limit, a program that doesn't answer an interrupt held Switch for ever", run with Claude. That is why the account change has its limit
- Forward path: `saveMemberLaunch(…, "all")` → `updateSelections` → `TeamLaunchSave.saveFenced` → `releaseRuntimeForUserStop` → `await this.agentRun.interrupt()`, no limit → Claude: `interruptActiveTurn` awaits the SDK's answer and then the turn's end, which only the release would bring
- Lifecycle preconditions and material consequence: the Save never answers and "Saving…" stays. The binding's queue and the Team's transition lane are held, so every later message, pick and stop of that conversation waits too, until AutoByteus is restarted
- Reachability: `Reachable`
- Review consequence: AR-014, resolved by SR-015

### `MP-11` — a failed conversation is put on a runtime that does not start

- Related approved requirement or established contract: REQ-006 ("their next message tries the start again"), REQ-009 ("then the run has ended, and is told like any other end"), AC-023, whose excluded failure is "a conversation that can't be used any more"
- Relevant use case(s): UC-006 (b), with UC-001 after a failed answer (AC-015) and UC-009 ("Switch and continue")
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: an answer fails, at a usage limit for example; that is when a person chooses another runtime. The one he chooses does not start: the one coincidence, and the approved use case itself
- Support evidence: the chat offers "Switch and continue" only after a failed answer; UC-006 (b)
- Forward path: `TURN_FAILED` → binding FAILED, run live (autobyteus-97) → Save or pick → run stopped, launch committed, start fails → the design ends nothing → `agent-run-lifecycle-observer.ts` `checkEnd`: `if (… lifecycle.failed …) return` → the binding stays FAILED → message in the chat: `agent-chat.ts` `defaultSend` → `reopen` → `reopenEnded` answers FAILED as it is → `connect` → `application-agent-stream-runtime-source.ts` `attach`: no live run → `RUNTIME_NOT_ACTIVE` → `sendInput` is never reached. (A chat connected since before the Save keeps its connection: there the input arrives, the start fails again, and the page gets a fixed text.)
- Lifecycle preconditions and material consequence: the chat is opened after the Save, or the change was a pick or "Switch and continue" in it, which closes its connection. It says "The application agent runtime is not active." to every message, also after the missing program was installed. Only another Save or pick frees it, and saving the same model again reaches nothing
- Reachability: `Reachable` (read, not run)
- Review consequence: AR-017, resolved by SR-017

MP-8 (another member works while a command is waited for) no longer applies: SR-014 waits for nothing.

MP-1, MP-3 and MP-4 of round 1 are answered by SR-004 (see `architecture-review-revision-record.md`).

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Pass`. AR-017 to AR-020 are resolved. No finding is open. SR-014 to SR-017 are ready for implementation together, on the built SR-013.

## Findings

`None`. Resolved by SR-017:

- AR-017 (High): the continuation service ends an agent's binding in the same queue operation whenever the switch leaves its run down.
- AR-018 (Medium): `INPUT_REJECTED` carries the reason.
- AR-019 (Low): `runtime_switch.md` corrected in the three places; FU-013 for its one exception.
- AR-020 (Low): what a pick onto a runtime that does not start does to the other conversations is in Key Tradeoffs.

`architecture-review-revision-record.md`, ARCH-REV-014 and ARCH-REV-015, says what each one was.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

- Pass bar: `9.5` in every applicable category: met. Categories 1, 3, 7, 9 and 11 were checked again for SR-017; the others are carried from ARCH-REV-014.
- Overall: `10/10`

## Classification

`N/A` (Pass)

## Recommended Recipient

Implementation Engineer; the Solution Designer is informed

## Residual Risks

- For implementation; not findings:
  - The end of a run that is down reads the binding as stored **now**, not as read before the switch; the switch takes seconds.
  - The end of AR-017 also serves a run nobody has spoken in: its next start is the plain one, from TERMINATED.
  - An agent stopped at work whose new runtime did not start does not go on by itself after a usable model is saved; it waits for a message. Said in Key Tradeoffs.
  - `autobyteus-server-ts/docs/modules/application_orchestration.md`, *A pick in a chat*: say that a pick's save does not check whether the models can be used.
  - Make the argument of `upsertOverride` required, without a default, so that a new caller has to choose.
  - A wrong pick on a live agent, corrected at once, costs the old session's own memory of details. The user should hear this in these words when DEC-014 is reported to him.
  - `docs/modules/agent_memory.md`: that `indeterminate` restores a single agent (round 5) is for the code review to check.
  - Step 4 and the FAILED tests rest on autobyteus-97, which is in review and not merged. The design's Risks say what to check on the merged code, and to return a changed rule as a Design Impact.
  - Claude and the other external runtimes: the plain start of an unspoken run is read, not run. It is the start every new run takes.
  - A session with only side notices (skill, tool list) and no answer is started new. Nothing a person or an agent said is lost.
  - 97 asserts "read as ended" for a failed run (its AC-006, test CONV-03). This ticket changes that answer afterwards; both test files are named in the design.
  - A live team that changes its members at the instant a switch is applied, or a Save is made (see *Checked for SR-012*).
  - A person who writes in the open chat in the seconds of a Save on a working agent: the page is not told while his message is unanswered, so its header names the new model only when that turn ends (DS-006).
  - `docs/custom-application-development.md`, "Turn ends": an application that waits for a turn's end should read there that a Save can end a turn as interrupted and that the work goes on in a new one.
  - `activatePrepared`: its target copies the stored record. Without removing the pending switch there, the comparison after the commit fails and the start is refused.
  - `autobyteus-server-ts/docs/modules/run_history.md` (about line 243) and `GLOSSARY.md` (about line 966) speak of a run nobody has spoken in; add that it holds with a pending switch too.
  - A pick in the chat still ends a Codex command that runs in the background (DEC-016, FU-007). The user should hear it when DEC-016 is reported to him.
- Not checked again: the merge of autobyteus-87 as built (source review round 5 passed it).
- Rounds 1 to 7 did not see CR-004, CR-005 and CR-006. CR-004's cause stood in this report as a residual risk; CR-005's in a comment of the quiet check; CR-006 was accepted with the design's own exception.
- Apart from the two classes run in round 4, the question to Codex in round 8 and the engineer's probe, statements about behavior come from reading.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; every category 10
- Notes: the requirements and the design were not edited.
