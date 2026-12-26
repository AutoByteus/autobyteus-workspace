# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/configure-switches-running-98/requirements-doc.md` (SR-009, `Approved`)
- Upstream Investigation Notes: `investigation-notes.md` (same folder)
- Upstream Solution Revision Record: `solution-revision-record.md` (same folder)
- Reviewed Design Spec: `design-spec.md` (same folder)
- Supplemental Task Artifacts Reviewed: `evidence/IMP-01-unspoken-conversation.md`, its two probe results, `evidence/IMP-01-trial-fix.patch`, `evidence/IMP-02-pick-taken-back.md`, `code-review-report.md` (CRR-001) and `evidence/code-review/CRR-001-pick-not-saved-result.txt`; DI-01 in `implementation-revision-record.md`
- Relevant Solution Revision IDs: `SR-009` (difference to `SR-008`, with its wording correction `462e126f58`)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: 7
- Trigger: SR-009, the Solution Designer's answer to CR-001 of the code review (CRR-001, Fail)
- Prior Review Round Reviewed: 6 (`ARCH-REV-006`, Pass on SR-008)
- Latest Authoritative Round: 7
- Current-State Evidence Basis: branch `codex/autobyteus-98-configure-switches-running` at `50308a159e`; design base `a7fef927d4`. The implementation is committed; it was read only where SR-008 and SR-009 speak of it, which is no code review. Two built classes were run on invented records in round 4; the Code Reviewer's probe shows CR-001; everything else was read. Sections not touched by SR-006 to SR-009 are carried from ARCH-REV-003.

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
- Scope guardrail confirmed: yes. Folders, delegated runs, other products' runs and the SDK are outside.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: `None`. The requirement changes of SR-004 to SR-009 stay inside the user's direction; the Solution Designer tells the user of DEC-010 to DEC-014. DEC-014 replaces a detail of autobyteus-844; it follows from what the user asked for here (stop, switch, start when he saves). UC-013 reaches past applications, but UC-008 needs the rule, and one rule for one fact is right.
- Use cases missing from the design: none. The Model Router's own run, missing in SR-006, is covered. A run that works on after a failed turn, missing in SR-002, is covered by autobyteus-97's report going on after `FAILED`.
- Statements about existing code the design relies on: opened at their places, and true. New in this round: "every other platform notice goes to an agent that has worked before". Checked for each sender: skill and tool-list notices are posted only while the run's status is `running`, else they wait for its next input; usage-limit, continue, restart, delegation and background-task notices follow the agent's own work; the runtimes' own notices follow a turn; team changes reach team members only. Checked in this round: both kinds of commit (`continuationFor`, `applyRuntimeSelection`), every failure in and after `persistAndPublish`, and the readers of `ended` in the packages, samples and server (only the released chat's `load`; the server's own `working` is computed from it).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 to UC-009 | New, Changed | Pass | Pass | Pass | Confirmed | — (UC-008: proved with the trial fix, 16 of 16) |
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
| `ConversationSwitch` | Pass | Pass: compared with `factsOf` before any stop | Pass | Pass | Pass | Pass |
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
| DS-002 | Bounded Local | Pass | Pass | Pass | Pass | Pass: the way back serves both kinds of commit; the question comes after the two checks and before any start | Pass | Pass | Pass |
| DS-003 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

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

Module graph of the current code, type-only imports included: TypeScript parser over `autobyteus-server-ts/src` at `a7fef927d4`: 86 modules, 61 pairs that import each other, one cyclic group of 80. `application-orchestration ↔ application-platform` is one of the pairs. The new edges between modules all exist today (`application-platform → application-orchestration`, `agent-execution → agent-team-execution`, both reporters → `runtime-management`). None adds a pair or a cycle. SR-006 adds no edge: the lifecycle service imports the inspector today.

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
| `renewLostSession`'s question for the account case | Pass | Pass: `restoreStarted` asks first, for every reason | Pass | Pass | `ConversationOnAnotherAccountError` comes only from a started restore, so the order holds |
| The pick's end of an ATTACHED or FAILED binding; 86's sentence; comments and docs | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Pick path, page event | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Six steps, the riskiest premise tried in step 2, which found DI-01; step 4 waits for the merged 97, with the facts to check named | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Rows, answer, before an input | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. Walked for SR-006 to SR-009:

- Which runs reach the question: every started standalone run without a pending switch: Studio's, applications', delegated copies, the Model Router's.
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

MP-1, MP-3 and MP-4 of round 1 are answered by SR-004 (see `architecture-review-revision-record.md`).

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Pass`. CR-001 is resolved in the design. Leaving out the check is right: a check of the picked member would repeat the switch's own and could only refuse what has already happened. No finding is open.

## Findings

`None`. AR-009 is resolved: DEC-014 and Key Tradeoffs name a row only for a switch that starts a new session.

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

- Pass bar: `9.5` in every applicable category: met. Categories 1, 3, 4, 7, 8 and 11 were checked again for SR-009; the others are carried from ARCH-REV-006.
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
  - After its own pick the released chat disconnects by itself and connects with the next message, as today.
  - 959 is not merged; the design's check at the merge stays necessary.
- Apart from the two classes run in round 4 and the engineer's probe, statements about behavior come from reading.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; every category 10
- Notes: the requirements and the design were not edited.
