# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/configure-switches-running-98/requirements-doc.md` (SR-013, `Approved`)
- Upstream Investigation Notes: `investigation-notes.md` (same folder)
- Upstream Solution Revision Record: `solution-revision-record.md` (same folder)
- Reviewed Design Spec: `design-spec.md` (same folder)
- Supplemental Task Artifacts Reviewed: `evidence/IMP-01-unspoken-conversation.md`, its two probe results, `evidence/IMP-01-trial-fix.patch`, `evidence/IMP-02-pick-taken-back.md`, `code-review-report.md` (CRR-003), `evidence/code-review/CRR-001-pick-not-saved-result.txt`, `evidence/API-31-32-live-codex-run-2.log`; DI-01 in `implementation-revision-record.md`
- Relevant Solution Revision IDs: `SR-013` (difference to `SR-012`)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-011`
- Current Review Round: 11
- Trigger: SR-013, the Solution Designer's answer to AR-012 (ARCH-REV-010, Fail)
- Prior Review Round Reviewed: 10 (`ARCH-REV-010`, Fail on SR-012)
- Latest Authoritative Round: 11
- Current-State Evidence Basis: branch `codex/autobyteus-98-configure-switches-running` at `c12ee2b503`, and `origin/personal` at `802029f87b` for autobyteus-87, which is not in the branch yet; design base `a7fef927d4`. The implementation of SR-009 is committed; it was read only where SR-008 to SR-010 speak of it, which is no code review. SR-010 and SR-011 are being implemented; nothing of SR-012 and SR-013 is built. Two built classes were run on invented records in round 4; the Code Reviewer's probe shows CR-001; in round 8 the installed Codex (0.180.0) was asked for the background commands of a thread nobody has spoken in; everything else was read. Sections not touched by SR-006 to SR-013 are carried from ARCH-REV-003.

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a new stored record; live runs stopped and replaced while operations and turns arrive; a changed REST answer; the pick's effect on a binding changes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design is `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: one runtime and model per agent or team member, changed in Configure or in a chat, and all its conversations follow. Working agents finish first. A conversation that cannot switch goes on with its old model.
- Relevant existing behavior and evidence confirmed: Save, Reset, pick, reopen, idle shutdown, input, observer, stream, page session, released SDK chat, team selection save, account change: read in the code.
- Scope guardrail confirmed: yes. Folders, delegated runs and other products' runs are outside. The SDK is inside only as DS-007 says.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: `None`. The requirement changes of SR-004 to SR-013 stay inside the user's direction; the Solution Designer tells the user of DEC-010 to DEC-018. DEC-014 replaces a detail of autobyteus-844; it follows from what the user asked for here (stop, switch, start when he saves). UC-013 reaches past applications, but UC-008 needs the rule, and one rule for one fact is right.
- Use cases missing from the design: none. The Model Router's own run, missing in SR-006, is covered. A run that works on after a failed turn, missing in SR-002, is covered by autobyteus-97's report going on after `FAILED`.
- Statements about existing code the design relies on: opened at their places, and true. New in this round: "every other platform notice goes to an agent that has worked before". Checked for each sender: skill and tool-list notices are posted only while the run's status is `running`, else they wait for its next input; usage-limit, continue, restart, delegation and background-task notices follow the agent's own work; the runtimes' own notices follow a turn; team changes reach team members only. Checked in this round: both kinds of commit (`continuationFor`, `applyRuntimeSelection`), every failure in and after `persistAndPublish`, and the readers of `ended` in the packages, samples and server (only the released chat's `load`; the server's own `working` is computed from it).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002, UC-004 to UC-009 | New, Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass | Pass: API-32 | Pass | Confirmed | — |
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
- `Reset` already writes an override's removal and its waiting switches without this check.
- A pick cannot make an application less ready: it only replaces one launch by one that has just been accepted.

Checked for SR-010, in the code. The three questions of the handoff:

1. *Reach of the plain start with a pending switch.* `pendingRuntimeSwitch` on a standalone run comes from the Settings Save, the Model Router's launch change, a pick, the automatic switch and this ticket's switch. Every one of these runs is started by `activateOnce`, so one place serves all. What each holds:
   - Nobody spoke: Studio's or an application's run after a Save, the router never asked: `none`, plain start on the saved launch. Nothing is lost.
   - Work came as a notice (delegated run, the router after a request): counted, `present`, the switch as today.
   - Automatic switch: follows a failed turn, so an input is recorded: `present`.
   - An earlier attempt had written the marker and then failed: the work is in the closed segment, which is read: `present`; the attempt is completed as today.
   - `activatePrepared` keeps the pending field in its target today; the design says it is cleared in the same commit. `persistAndPublish` already passes `clearPendingRuntimeSwitch`, and a commit that did not land leaves the record with the pending switch, so the way back finds the launch it committed.
   - The two checks: the switch path does not ask today either whether the model is offered. The token-usage check it drops protects the older usage of a run; a run nobody has spoken in has none, and `assertCurrentSchemaReady` stays.
2. *Can the repetition go on for something else than work?* It never stops or starts anything by itself: `refused` is not repeated, `getBinding` without a result ends it, and the platform's shutdown answers `refused`. Other sources of `waiting`:
   - `already_switched`: only when the record changes between two reads in one attempt; the next attempt reads anew.
   - `TERMINATING`, and a Team "starting or stopping": pass; the attempt after them commits the switch. One read every 2 s if such a state stays.
   - A turn held for the person's retry: until he acts. One quiet check and one model check every 2 s. Accepted.
   - A Codex command without an end: stated in the design.
   - So it can last, but not do harm. SR-010 did not run it where it is needed (AR-010); SR-011 does.
3. *A team member's live run:* reached. `ConfiguredAgentExecutionHandle` starts members through the same `AgentRunManager`, and the busy-run recorder and the background-task query already ask them by their run ID. `createApplicationRunAccess` holds the manager and builds `createApplicationConversationRuns`; the design names both since SR-011.

Also checked: a Codex command of a turn is marked as background at that turn's end, before `AGENT_AT_REST` is told, so the first question after a turn finds it. A Codex thread nobody has spoken in answers an empty list at once (3 ms, run in round 8), so UC-008 does not wait a minute. Members of a team reach each other through the Team root, not through the application's input.

Checked for SR-011, in the code: which waits get no signal, now that the reason decides.

- Its own background command (`running`, `unknown`): asked again, whatever others do. Codex is the only runtime with this answer.
- Its own turn: the turn's end is told.
- Messages queued behind that turn: the next turn starts by itself and its end is told.
- A dispatch that has not returned at the turn's end: every runtime answers a dispatch when the turn has started or the message is taken, not when it ends. So this needs an answer that ends before its message is acknowledged. While the binding does no turn it is tried again; while another member works it waits for the next rest. Two coincidences at once, and only a delay: no finding.

Checked for SR-012, in the code of autobyteus-87 (`802029f87b`):

- An address does not name one agent for good, and a member that returns with the same agent gets its old run (`planTeamMembershipChange`): true. A row that names the run can't reach another agent through the binding's members.
- The start trigger: `resumeApplication` has the two callers the design names; the reentry already holds the continuation service. After `takeUpOpenConversationsAgain`, not waited for: right. If the return fails after that, a switch has been made for nothing worse than a stopped application.
- An attempt between the two passes (a repetition for a Codex command): the binding still reads open, its run is ended, so the run is started before the others are ended. If that start fails, the row stays and the second pass brings the conversation back. Harmless, as the notes say.
- A repeated `ATTACHED` keeps the members: `handleMembers` stores them on the stored binding, `handleAttached` reads it again. True.
- **SR-012's sentence "A save's leaf is still found by address: it is the application's present agent there" is not true for an ended conversation.** Its binding's members and its stored Team are the ones from before the update. They follow the definition only when the Team is restored (`AgentTeamRunManager` restore → `followStored`; `MEMBERS` at the observer's attach); the live pass (`TeamDefinitionChangeListener`) covers live runs only, and `takeUpOpenConversationsAgain` only open bindings. See MP-9, AR-012; corrected by SR-013.
- FU-010's "the next Save or pick for that member puts it right" was therefore true only for a conversation opened since the update. SR-013 makes it exact.

The two limits the handoff asks to judge:
- *A live team changes its members in the milliseconds before the binding is told:* accepted. It takes an edit at that instant, and the consequence is a model that the next Save corrects.
- *A joining member starts on its agent's default, not on Configure's:* accepted for a Save made **before** it joined (87's rule, FU-010). Not for a Save made after the update: that Save is for this member (AR-012, answered by SR-013).

Checked for SR-013, in the code of autobyteus-87:

- The agent of a row and the agent of a member are the same kind of ID: Configure's leaf (`ApplicationLaunchResourceBaselineBuilder`) and the Team's definition (`FlatTeamDefinitionResolver`) both get it from `resolveScopedAgentMemberRef`. So a row is never taken for another agent's by its form.
- After a restore the new members are stored before the reopen goes on: `MEMBERS` is told before the first `ATTACHED`, in the observer's one order, and `bringBack` waits for `ATTACHED`. The second attempt sees them.
- A pick on another member of an ended Team opens it without trying the rows. Nothing is lost: each later input, reopen or Continue tries them first, and a member gets work from another one only after one of these.
- `joins` is not repeated by the timer: only `waiting` is.

## Supplemental Artifact Coherence Verdict

`None`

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
| `ConversationSwitch` | Pass | Pass: place and agent name it, also before the agent has joined; compared with `factsOf` before any stop | Pass | Pass | Pass | Pass |
| `ApplicationConversationSwitches` | Pass | Pass | Pass | N/A | Pass | Pass |
| `TURN_COMPLETED` without a turn | Pass: one more occasion, written into the documents | Pass | Pass | Pass: contract, validator, chat model, sample | Pass | Pass |
| `ObservedRunLifecycleEvent` `AGENT_AT_REST` | Pass | Pass | Pass | Pass: 97's design; the statuses of agents and members carry the count of background tasks | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `__autobyteus_conversation_switches` | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | New table; the stores beside it create theirs the same way |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded Local | Pass | Pass | Pass | Pass | Pass: the way back serves both kinds of commit; the question whether anybody spoke comes before both the switch and the restore | Pass | Pass | Pass |
| DS-003 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass: the reason of the wait decides whether it is asked again | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-007 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Continuation service, `applyWaitingSwitches` | Pass | Pass | Pass | Pass | Queue, rows, both switches and the retry stay inside |
| Launch save service | Pass | Pass | Pass | Pass | — |
| Lifecycle, `switchQuietRunAsOwner` | Pass | Pass | Pass | Pass | — |
| Stream subscription, `conversationChanged` | Pass | Pass | Pass | Pass | The session's one handle; the subscription decides |
| Team run manager, `updateSelections` | Pass | Pass | Pass | Pass | Reached through the execution scope |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent switch, replacement of a bound run | Pass | Pass | Pass | Pass | Same lane pattern as `stopForAccountChange` |
| Team member's save | Pass | Pass | N/A | Pass | Works live and stopped; `UNCHANGED` is found before any stop; `canSwitchRuntime` is not on this path |
| A switch that waits | Pass | Pass | Pass | Pass | `pendingRuntimeSwitch` cannot say it: it is the launch of a stopped run |
| "Has anyone spoken?" | Pass | Pass: the inspector that team members and the account case already use | N/A | Pass | Extended by the router's request; its other readers never see the router's run |
| What a runtime says only when asked | Pass | Pass: the run's own question; `inspectBackgroundWork` answers `unknown` for runtimes that report by themselves, where `none` is needed | Pass | Pass | — |
| At rest | Pass | Pass | N/A | Pass | Extends 97's `ObservedRunLifecycle`; the reason not to use `delegatedRunStatusOf` holds (`initializing` counts as running there) |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| How a live application agent switches | `orch/services/application-run-binding-continuation-service.ts` `switchAgent` | One owner | Pass | — |
| What a conversation runs on, what it shall switch to | Run metadata; the new row | Separate owners | Pass | — |
| "This run holds a conversation" | `agent-memory` `AgentConversationActivityInspector` | One owner | Pass | — |
| Saving a slot | Launch save service | One owner | Pass | — |
| "The run works", "an agent is at rest" | 97's `ObservedRunLifecycle` | One owner, two facts | Pass | — |
| A member's switch | `switchMemberRuntime`; `updateSelections` | Separate owners | Pass | The pick has two conditions a Save has not |

## Dependency Graph Verdict

Module graph of the current code, type-only imports included: TypeScript parser over `autobyteus-server-ts/src` at `a7fef927d4`: 86 modules, 61 pairs that import each other, one cyclic group of 80. `application-orchestration ↔ application-platform` is one of the pairs. The new edges between modules all exist today (`application-platform → application-orchestration`, `agent-execution → agent-team-execution`, both reporters → `runtime-management`). None adds a pair or a cycle. SR-006 adds no edge: the lifecycle service imports the inspector today. SR-010 adds none between modules: `backgroundWorkOf` stays inside `agent-execution`.

The planned graph is explicit: `Pass`. `ObservedRunLifecycle` stays free of execution code, as 97 demands: `agentActivity` takes plain values.

| Common Dependency Break | The Change Adds Or Extends It? | Evidence | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | Graph above | — | Pass |
| An edge pointing back against a spine | No | Continuation → communication and continuation → launch save are forbidden | — | Pass |
| A shared or lower-level module depending on a higher one | No | — | — | Pass |
| A boundary bypass | No | Binding store and override store use only the switch store's row helpers | — | Pass |
| A hidden dependency | No | `onAgentAtRest`, `onConversationSwitched` are connected as `onWorkingChanged` is, before use | — | Pass |
| An edge no step uses, or a missing one | No | — | — | Pass |

Each claim in the design about imports: `Pass`. No application SDK depends on `@autobyteus/agent-presentation-contracts`; no new module cycle.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `save`, `savePick` | Pass | Pass | Pass | Low | Pass |
| `upsertOverride`, the model check as an explicit argument | Pass | Pass | Pass | Low | Pass |
| `applyWaitingSwitches` | Pass | Pass | Pass | Low | Pass |
| `switchQuietRunInPlace` | Pass | Pass | Pass | Low | Pass |
| `saveMemberLaunch` | Pass | Pass | Pass | Low | Pass |
| `conversationRuns.backgroundWorkOf` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `saveMemberLaunch` maps the Team's results; `conversationChanged` on the stream handle is the session's only way to its subscription.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `application-orchestration` | Pass | Pass | Pass | Pass | The function that turns "before, after" into rows is a question its receiver asks inside its transaction |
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
| `ConversationSwitch` | Pass | Pass | Pass | N/A | Pass | Built on the one launch type, the SDK's `ApplicationAgentModelChoice` (CR-002); no new edge |
| `ApplicationConversationSwitches` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Pass`

Each domain word keeps one meaning: `Pass` ("waiting" beside "pending" is explained; `AGENT_AT_REST` beside `WAITING` too)

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The three added server files, the contract file | Pass | Pass | N/A | Pass | — |
| The modified files | Pass | Pass | N/A | Pass | Two are near the size limit: see Residual Risks |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All rows of the design's file mapping | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `renewLostSession`'s question for the account case | Pass | Pass: `activateOnce` asks first, for every reason and also with a pending switch | Pass | Pass | `ConversationOnAnotherAccountError` comes only from a started restore, so the order holds |
| The single retry after 1 s | Pass | Pass: the repetition | Pass | Pass | — |
| The pick's end of an ATTACHED or FAILED binding; 86's sentence; comments and docs | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Pick path, page event | No | Pass | Pass | — |
| The SDK's chat keeps its disconnect after a pick | No: one path, it follows what the page says | N/A | Pass | A published SDK must work on an older AutoByteus; no version is asked |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Seven steps; step 7 is SR-010, its SDK version left to the release | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Rows, answer, before an input | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. Walked for SR-013:

- *An update replaced W by X and added Y, conversation ended, Save for the team:* rows for X and Y → another agent, or nobody, in an ended Team → kept, `joins`, counted as switched; the others are saved. Next message: reopen → `joins` → restored, members stored → rows tried again → X and Y on the saved model → answer. The same before a Continue. Works, AC-019.
- *A second Save before he continues:* replaces the rows. *AutoByteus restarts in between:* the rows stay. Works.
- *A row for W waits, then the update:* as SR-012. AC-018 holds.
- *X can't be started or can't join, or the Team can't follow:* refused → kept and tried at the next input; not in an open Team → row removed, W keeps its model. Accepted.
- *A removed member comes back:* the row waits for it and it gets its old run back; a normal switch. Works.
- *A single agent:* its row is not checked for the agent; it can't change. Works.

Walked for SR-012:

- *Waiting row, the update replaces or removes the member:* Team open → the run is no current member → row removed, the new agent untouched. Team ended by the update → the row is saved on the old agent's stored launch and removed; at the next restore it becomes a former member. The unchanged member keeps its row and is switched. Works, AC-018.
- *Update with the program off, open conversations:* ended, brought back, then switches. Works.
- *Start of AutoByteus:* as before. Works.
- *A pick on a member:* the row of its run goes; its save finds the slot's leaf by address. Works while the Team is open, and a pick opens it.
- *An update replaced or added a member, conversation ended, then a Save for the team:* works since SR-013 (MP-9).

Walked for SR-011: member A's Codex command ends while B works → asked within 2 s → `none` → `saveMemberLaunch` for A only → switched; B's next message is answered on the new model. A starts a turn of its own meanwhile → not quiet → its rest is told. A and B both wait, A for its command and B for its turn: both rows are tried, B answers not quiet, nothing is stopped. Codex silent for a minute while B works: counts as `none`, switched. The binding ends or is deleted: no live run, or no binding, so the timer ends. All work.

Walked for SR-010:

- *A Codex command outlives the turn, single agent:* Save → `running` → waits → every 2 s → ended → switched. A message meanwhile goes to the old model; its rest asks again. AutoByteus restarts: the run is not live, switched. Codex does not answer: a minute, then as today. The application ends the idle run: not live, committed. All work.
- *The same in a team, nobody else working:* works. *Another member working:* works since SR-011 (MP-8).
- *A pick in the open chat:* closed, read, not ended → connected; the catch-up reads what came between. A stopped conversation, a chat on an older AutoByteus: reads ended, waits. A refused connection: one more read, no loop. A member's chat keeps its connection. A Continue that is refused behind a switch: ends with the same rule. All work.
- *Nobody has spoken, another model or runtime:* plain start, live and stopped; the new runtime does not start: the old launch is stored, plain start on it. All work.

Walked for SR-006 to SR-009:

- Which runs reach the question: every started standalone run, since SR-010 also with a pending switch: Studio's, applications', delegated copies, the Model Router's.
- What each holds after its first input: a person's, an application's or another agent's message is a `user` record, written before the model answers. A delegation's work packet counts. So a stop, a crash or a failed turn after the input leaves `present`. AutoByteus's own runtime writes an `assistant` record for each answer of the model, also an empty one.
- Archived records: complete segments are read; a pending segment's records are still in the active file. After a switch the closed journal counts.
- Runs from older versions: `startedAt` (May 2026) is younger than the recorder of Codex and Claude (April 2026), and `activateOnce` refuses a started run without it. The active file's old name is migrated.
- Damage: `indeterminate`, so the restore as today. A team member refuses there; the difference is said in the design ("for `none` and `present`") and right, since refusing would be new behavior.
- The Model Router's run: its request counts now. Answered with its tool only, stopped before its closing line, or not answered at all: `present`, so it resumes as today. A router run created and never asked: `none`, plain start, nothing lost. The account case is corrected by the same condition.
- The plain start itself: `activatePrepared` keeps `startedAt`, stores the new session's ID, and an uncommitted record leaves the run as it was. AutoByteus's own runtime and Codex: proved by the trial fix.
- Two switches of a live agent without a message, or one taken back (SR-008): each stops, commits and starts; nothing is pending; the next message carries one hand-over that names the journal with the work. A stopped conversation and a member: no trace. Works as DEC-014 says.
- A pick for a member while another member's or the shared model is down (SR-009): switched → saved, the other launches as they were → the other conversations get a row for that member only → its own check passes → they follow. Configure shows the pick and, as today, the model that is down. Both members picked one after the other, and the shared default down too: works. A new conversation starts once every model can be used, as today. Works.
- The way back to the old launch for an unspoken run, reopen, another account, a second switch: work.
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
- Review consequence: AR-002, resolved by SR-005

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
- Review consequence: AR-012, resolved by SR-013

MP-1, MP-3 and MP-4 of round 1 are answered by SR-004 (see `architecture-review-revision-record.md`).

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Pass`. AR-012 is resolved. No finding is open. SR-010 to SR-013 are ready for implementation together.

## Findings

`None`. AR-012 (Medium) is resolved: the row names place and agent, waits for a member that has yet to join, and is applied after the restore, before a message or a Continue.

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

- Pass bar: `9.5` in every applicable category: met. Categories 1, 2, 3, 7 and 11 were checked again for SR-013; 5, 6 and 9 are carried from ARCH-REV-010, 4 and 10 from ARCH-REV-008, 8 from ARCH-REV-007.
- Overall: `10/10`

## Classification

`N/A` (Pass)

## Recommended Recipient

Implementation Engineer; the Solution Designer is informed

## Residual Risks

- For implementation; not findings:
  - `autobyteus-server-ts/docs/modules/application_orchestration.md`, *A pick in a chat*: say that a pick's save does not check whether the models can be used.
  - Make the argument of `upsertOverride` required, without a default, so that a new caller has to choose.
  - A wrong pick on a live agent, corrected at once, costs the old session's own memory of details. The user should hear this in these words when DEC-014 is reported to him.
  - `docs/modules/agent_memory.md`: that `indeterminate` restores a single agent (round 5) is for the code review to check.
  - Step 4 and the FAILED tests rest on autobyteus-97, which is in review and not merged. The design's Risks say what to check on the merged code, and to return a changed rule as a Design Impact.
  - Claude and the other external runtimes: the plain start of an unspoken run is read, not run. It is the start every new run takes.
  - A session with only side notices (skill, tool list) and no answer is started new. Nothing a person or an agent said is lost.
  - 97 asserts "read as ended" for a failed run (its AC-006, test CONV-03). This ticket changes that answer afterwards; both test files are named in the design.
  - A live team that changes its members at the instant a switch is applied, or a Save is made (see *Checked for SR-012*).
  - A member whose stored facts can't be read is not "another agent": the attempt is refused and the row stays, as today.
  - The second attempt after a restore belongs to `reopen` and `continueTurn` only, not to the shared `bringBack`: `takeUpOpenConversationsAgain` uses that too, and its switches start after it.
  - `applyWaitingSwitches` answers `waiting` with its reason; the Save counts both reasons as waiting.
  - A dispatch that has not returned at its turn's end, while another member works: the switch waits for the next rest (see *Checked for SR-011*).
  - `activatePrepared`: its target copies the stored record. Without removing the pending switch there, the comparison after the commit fails and the start is refused.
  - `autobyteus-server-ts/docs/modules/run_history.md` (about line 243) and `GLOSSARY.md` (about line 966) speak of a run nobody has spoken in; add that it holds with a pending switch too.
  - A pick in the chat still ends a Codex command that runs in the background (DEC-016, FU-007). The user should hear it when DEC-016 is reported to him.
  - A command that Codex starts between the answer and the stop: a few milliseconds, and it needs a turn, which the quiet check sees.
  - The question can take 5 s if Codex hangs; messages and picks of that conversation wait behind it.
  - 959 is not merged; the design's check at the merge stays necessary.
- Rounds 1 to 7 did not see CR-004, CR-005 and CR-006. CR-004's cause stood in this report as a residual risk; CR-005's in a comment of the quiet check; CR-006 was accepted with the design's own exception.
- Apart from the two classes run in round 4, the question to Codex in round 8 and the engineer's probe, statements about behavior come from reading.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; every category 10
- Notes: the requirements and the design were not edited.
