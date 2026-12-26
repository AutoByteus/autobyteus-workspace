# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/configure-switches-running-98/requirements-doc.md` (SR-002, `Approved`)
- Upstream Investigation Notes: `investigation-notes.md` (same folder)
- Upstream Solution Revision Record: `solution-revision-record.md` (same folder)
- Reviewed Design Spec: `design-spec.md` (same folder)
- Supplemental Task Artifacts Reviewed: `None` exist; `solution-handoff.md` and `follow-ups.md` read
- Relevant Solution Revision IDs: `SR-003` (replaces SR-002, which was read first; no result on SR-002 was handed off)
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the Solution Designer's handoff of SR-002, replaced by SR-003 during the review
- Prior Review Round Reviewed: `None`
- Latest Authoritative Round: 1
- Current-State Evidence Basis: branch `codex/autobyteus-98-configure-switches-running` at `e37c314643`, code as at `a7fef927d4` (the branch changes only the ticket's documents). autobyteus-97's design at `0530e63095` was read for what this design takes from it; it is in review and not merged, so those parts are judged on its text. The code was read and its import graph built. Nothing was started or tested in this review.

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a new stored record; live runs stopped and replaced while operations and turns arrive; a changed REST answer; the pick's effect on a binding changes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design is `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Contradicted` for UC-006 (AR-001, AR-002); one requirement question is open (AR-004). The rest is confirmed.
- Approved requirements / intended behavior understood: one runtime and model per agent or team member, changed in Configure or in a chat, and all its conversations follow. Working agents finish first. A conversation that cannot switch goes on with its old model.
- Relevant existing behavior and evidence confirmed: Save, Reset, pick, reopen, idle shutdown, input, observer, stream, page session, released SDK chat, team selection save, account change: read in the code.
- Scope guardrail confirmed: yes. Folders, delegated runs, other products' runs and the SDK are outside.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: AR-004
- Use cases missing from the design: none. A run that works on after a failed turn, missing in SR-002, is covered by autobyteus-97's report going on after `FAILED`.
- Statements about existing code the design relies on: opened at their places. True, except that `same_launch` answers "already on it" in time (AR-003). `RUN_TERMINATED` after a pick, the account change in one lane turn, the team's one-member save, the transactional stores, and the composition order all hold. A status is sent with every processed event and carries the current count of background tasks, so the end of a background task does give a signal (`lifecycle-status-event-transformer.ts`, `dispatch-processed-agent-run-events.ts`).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Fail | Needs Correction | AR-004 |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | New | Pass | Pass | Fail | Needs Correction | AR-003 |
| UC-004 | New | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Fail | Pass | Fail | Needs Correction | AR-002, AR-001 |
| UC-007 | New | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | Early proof stays in step 2 |
| UC-009 | Changed | Pass | Pass | Fail | Needs Correction | AR-003, AR-005 |
| UC-010, UC-011 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-012 | Preserved | Fail | Pass | Fail | Needs Correction | AR-002, AR-004, AR-005 |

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
| `ConversationSwitch` | Pass | Fail: "removed when already there, no switch" has no step that knows it before the run is stopped (AR-003) | Fail: UC-003 "saved back" and UC-009 | Pass | Pass | Fail |
| `ApplicationConversationSwitches` | Pass | Pass | Pass | N/A | Pass | Pass |
| `ObservedRunLifecycleEvent` `AGENT_AT_REST` | Pass | Pass | Pass | Pass: 97's design; the statuses of agents and members carry the count of background tasks | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `__autobyteus_conversation_switches` | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | New table; the stores beside it create theirs the same way |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded Local | Pass | Pass | Pass | Pass | Fail: it answers before the step that decides the outcome (AR-002) | Pass | Pass | Fail |
| DS-003 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass; before an input on a FAILED binding: AR-001 | Pass | N/A | Pass |
| DS-006 | Return-Event | Pass | Pass | Pass | Pass | Pass; which connections: AR-005 | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Continuation service, `applyWaitingSwitches` | Pass | Pass | Pass | Pass | Queue, rows, both switches and the retry stay inside |
| Launch save service | Pass | Pass | Pass | Pass | — |
| Lifecycle, `switchQuietRunAsOwner` | Pass | Pass | Pass | Pass | — |
| Team run manager, `updateSelections` | Pass | Pass | Pass | Pass | Reached through the execution scope |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent switch, replacement of a bound run | Pass | Pass | Pass | Pass | Same lane pattern as `stopForAccountChange` |
| Team member's save | Pass | Pass | N/A | Pass | Works live and stopped; `UNCHANGED` is found before any stop; `canSwitchRuntime` is not on this path |
| A switch that waits | Pass | Pass | Pass | Pass | `pendingRuntimeSwitch` cannot say it: it is the launch of a stopped run |
| At rest | Pass | Pass | N/A | Pass | Extends 97's `ObservedRunLifecycle`; the reason not to use `delegatedRunStatusOf` holds (`initializing` counts as running there) |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| How a live application agent switches | `orch/services/application-run-binding-continuation-service.ts` `switchAgent` | One owner | Pass | — |
| What a conversation runs on, what it shall switch to | Run metadata; the new row | Separate owners | Pass | — |
| Saving a slot | Launch save service | One owner | Pass | — |
| "The run works", "an agent is at rest" | 97's `ObservedRunLifecycle` | One owner, two facts | Pass | — |
| A member's switch | `switchMemberRuntime`; `updateSelections` | Separate owners | Pass | The pick has two conditions a Save has not |

## Dependency Graph Verdict

Module graph of the current code, type-only imports included: TypeScript parser over `autobyteus-server-ts/src` at `a7fef927d4`: 86 modules, 61 pairs that import each other, one cyclic group of 80. `application-orchestration ↔ application-platform` is one of the pairs. The new edges between modules all exist today (`application-platform → application-orchestration`, `agent-execution → agent-team-execution`, both reporters → `runtime-management`). None adds a pair or a cycle.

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
| `applyWaitingSwitches` | Pass | Pass | Pass | Low | Pass |
| `switchQuietRunInPlace` | Pass | Pass | Pass | Low | Pass; its answer changes with AR-002 |
| `saveMemberLaunch` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `saveMemberLaunch` maps the Team's results.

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
| `ConversationSwitch` | Pass | Pass | Pass | N/A | Pass | — |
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
| The pick's end of a live binding; 86's sentence; comments and docs | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Pick path, page event | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Six steps, the riskiest premise proved in step 2; step 4 waits for the merged 97, with the facts to check named | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Rows, answer, before an input | Yes | Pass | Pass | Pass | "Before an input" lacks the FAILED case: AR-001 |

## Design Walk Verdict

`Fail`: AR-001 and AR-005.

- FAILED, quiet, at the Save: ended as idle and committed; the next message from the SDK's chat reopens it. Works, as REQ-009 allows.
- Failed, working again, at the Save (with 97): ATTACHED again at `running`, the row waits, at rest applies it. Works.
- The working agent fails: `FAILED` is told and stored, then at rest applies the row. Works.
- FAILED, the switch was refused at the Save, then his next message: the walk breaks when the switch succeeds this time (AR-001).
- ATTACHED, idle, new runtime does not start: the walk breaks (AR-002).
- Pick on an ATTACHED run, then its own save: a second stop (AR-003). A message right after it: AR-005.
- Team, one member works; member at rest; ended Team; unchanged member: works.
- Restart while a switch waits; Stop of a working agent; folder only: works.

## Material Premise Validation

### `MP-1` — a refused switch is tried again before an input on a FAILED binding

- Related approved requirement or established contract: REQ-006 ("those are tried again with their next message"), UC-006
- Relevant use case(s): UC-006
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: a turn fails (a usage limit). He saves another runtime. It cannot be used at that moment, and Configure says so with the reason. He puts it right and writes his next message
- Support evidence: Configure's Save and the text of REQ-006; the chat's message box
- Forward path: failure → `FAILED` stored → Save → `checkRuntimeSwitch` refuses, the binding stays FAILED, the row stays → message → `sendRunInput` → `applyWaitingSwitches` → the check passes now → `prepare` → `endAsIdle` → TERMINATED → commit → the input queued behind it → `authorizeTarget`
- Lifecycle preconditions and material consequence: `authorizeTarget` refuses a TERMINATED binding with `TARGET_NOT_AVAILABLE`, so the message the switch was tried for is refused
- Reachability: `Reachable`
- Review consequence: AR-001

### `MP-2` — the new runtime does not start after the commit

- Related approved requirement or established contract: UC-006 ("the new runtime refuses"), REQ-006, REQ-009
- Relevant use case(s): UC-006, UC-009, UC-012
- Initiating basis kind: `System`
- Independent product-supported initiating trigger: the approved use case names it. The checks before the commit ask only whether the model is offered and its settings are valid; an expired sign-in or a program that does not start shows only at the start
- Support evidence: `standalone-in-place-runtime-switch.ts` `plan`; `activateInFreshSession` throws from `operation.prepare()`
- Forward path: Save or pick → quiet stop → commit → answered `switched` → start throws → run inactive, not failed (so 97's rule for a failed run does not hold it) → `checkEnd` → `TERMINATED` → `RUN_TERMINATED` to the application
- Lifecycle preconditions and material consequence: a working conversation is down, counted as switched, and its next message fails
- Reachability: `Reachable`
- Review consequence: AR-002

### `MP-3` — a turn the open page did not start

- Related approved requirement or established contract: UC-012 ("its chat goes on working"), AC-009
- Relevant use case(s): UC-001, UC-012
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: he saves another model, goes back to the open application and uses its button that gives the agent work; or he writes in the same chat on his phone while it is open on his computer
- Support evidence: `autobyteus-application-backend-sdk/README.md` (`agentExecution.sendInput`); the SDK's chat handles other devices' claims
- Forward path: Save → idle run switched → page connection closed → SDK `onClose`: `connection = null`, "Read once; no reconnect" → backend `sendInput` → the turn runs → the page receives no event
- Lifecycle preconditions and material consequence: the chat shows neither the work nor the answer until he writes in it or reloads. Today the idle open chat stays connected and shows both
- Reachability: `Reachable`
- Review consequence: AR-004

### `MP-4` — a message right after a pick

- Related approved requirement or established contract: REQ-010 (the result is seen as soon as the conversation is switched)
- Relevant use case(s): UC-009
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: he picks a model and writes at once
- Support evidence: the chat's model picker and message box
- Forward path: `switchModel` answers at the commit → the chat disconnects itself → message → `reopen` → `connect` → `subscribePaused` awaits `whenSettled`, that is the end of the new runtime's start → at the same end `restarted` leads to `readAgain`
- Lifecycle preconditions and material consequence: the start takes as long as the runtime needs, and both sides wait for the same moment. The new connection holds no input yet, so the design's rule lets it be closed; the message shows a send error
- Reachability: `Reachable` by the order of the waits; not run
- Review consequence: AR-005

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| After a Save an idle open chat no longer shows work it did not start itself | The approved requirements name one gap only: a team that still works | The Solution Designer clarifies it (AR-004) | Open |

## Review Decision

`Fail`. Main classification `Design Impact` (AR-001, AR-002, AR-003, AR-005); AR-004 is a `Requirement Gap`.

The architecture itself is sound: owners, the stored row, the queue, the team path and the dependencies hold against the code. Building on 97 is sound, and both faults the designer found in the new walk are fixed. The findings are about what happens to one agent conversation in four situations, and to an open chat.

## Findings

### AR-001 — `Design Impact`, `High`, category 11: on a failed agent, the message that retries the switch is refused

- Protects: REQ-006 ("tried again with their next message"), UC-006, AC-006 ("a lost conversation" excluded)
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Affected behavior: the next message to an agent whose turn failed and whose switch was refused at the Save
- Problem: DS-005, trigger 2, applies the row and then posts the input. On a FAILED binding a switch that now succeeds ends the binding (DS-002), and `authorizeTarget` refuses the post behind it with `TARGET_NOT_AVAILABLE`. The person sees a send error for the very message that should have run on the new model. The design's walk of UC-006 covers only a retry that is refused again. Trigger 3 does not settle it: the design applies rows "before it restores the run", while `reopenEnded` returns a FAILED binding as it is and restores nothing. A backend that sends without a reopen is refused in any case.
- Evidence: `orch/services/application-run-binding-continuation-service.ts` `reopenEnded`, `switchAgent`, `endAsIdle`; `orch/services/application-orchestration-host-service.ts` `sendRunInput`; `application-agent-target-authorization-service.ts`
- Material premise: MP-1
- Required update: after a switch made before an input, the binding takes that input. The continuation service drives it in the binding's queue: apply, bring an ended binding back with its own `reopenEnded`, then the post. Say also what trigger 3 does for a FAILED binding.
- Proportionate because: one more step in the owner that already has both operations.
- Resolved by SR-003, no longer part of this finding: a run that works on after a failure and never told that it came to rest.
- Recipient: Solution Designer

### AR-002 — `Design Impact`, `High`, category 3: a new runtime that does not start takes the conversation down and is counted as switched

- Protects: UC-006 ("It goes on with its old model; Configure says how many could not be switched and why"), REQ-006, REQ-009, AC-006, AC-013
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Affected behavior: a live conversation at rest whose Save or pick leads to a runtime that does not start
- Problem: DS-002 answers `switched` at the commit, before the start that decides it. If the start fails, the design accepts that the run is down with its switch committed. Then Configure says "switched", the application is told `RUN_TERMINATED` for a run that had not failed, and the next message fails instead of being answered by the old model. A pick is also saved in Configure and spread to the other conversations.
- Evidence: design spec, DS-002 narrative, last two sentences (unchanged in SR-003); `standalone-agent-run-lifecycle-service.ts` `activateInFreshSession` (a failure before the marker discards everything and leaves the switch pending); `agent-run-lifecycle-observer.ts` `checkEnd`
- Material premise: MP-2
- Required update: the switch of a live run is answered when its start is known. If the start fails, the run is on its old launch again and live, the answer is a refusal with the reason, the row stays, and a pick is not saved. The lifecycle drives this inside its one lane turn. An undo exists: `run-history/domain/runtime-selection-rule.ts` takes a pending switch back to its `from`. Say what happens if the failure comes after the marker, and state the cost: a Save and a pick wait for the start.
- Proportionate because: the approved use case names exactly this outcome. An ended conversation is not meant here; it starts on its next message, as after a pick today.
- Recipient: Solution Designer

### AR-003 — `Design Impact`, `Medium`, category 2: "already on it" is known only after the run was stopped

- Protects: UC-009, UC-003 (saved back while it waits), REQ-001; the design's own contract "already there → row removed, no switch"
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Affected behavior: every pick on a live agent, and a Save back to the old model
- Problem: `same_launch` comes only from `commit()`, which refuses a live run first. `check()` does not compare the launches. So the row of the picked conversation, written by `savePick`, stops and restarts a run that is already on that launch: each pick restarts it twice. The second restart restores a session in which nobody has spoken. By the code, a runtime that reports such a session as missing is renewed with the visible line "The saved … session of this run was no longer available, so a new session continues from the work journal." (read, not run). The design also does not say where the switch's `from` comes from when a row is applied.
- Evidence: `agent-execution/services/standalone-in-place-runtime-switch.ts` `check`, `plan`, `commit`; `standalone-agent-run-lifecycle-service.ts` `renewLostSession`; `agent-execution/domain/runtime-switch.ts`
- Required update: compare the row with what the run is on, runtime, model and settings, before any stop, and take `from` from the same reading. `conversationRuns.factsOf` already supplies all three to the continuation service.
- Proportionate because: one comparison in the owner that applies the row.
- Recipient: Solution Designer

### AR-004 — `Requirement Gap`, `High`, category 1: after a Save an open chat no longer shows work it did not start

- Protects: UC-012 ("its chat goes on working"), REQ-007, AC-009
- Scope status: `Requirement Gap — User Approval Required`
- Changes approved behavior: `Yes`, if the closed connection is kept; user approval is open
- Affected behavior: an idle open chat, which today stays connected and shows every turn live
- Problem: the released SDK's chat does not connect again after a close, only with the person's next message in that chat. After DS-006 a turn started by the application's backend, or from his phone, does not appear in the open chat until he writes or reloads. The design and FU-001 name the reconnect with the next message, but REQ-007 and DEC-009 tell the user of one gap only, a team that still works.
- Evidence: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` `onClose` ("Read once; no reconnect"), `load`, `defaultSend`
- Material premise: MP-3
- Required update: either show that an open chat of the released SDK reads its page again and stays connected, or ask the user whether he accepts this second gap until the next SDK. Which of the two he prefers is his: a new header at once, or a chat that stays live. This report prescribes neither.
- Proportionate because: the consequence is a chat that looks dead right after a Save, near his original report.
- Recipient: Solution Designer

### AR-005 — `Design Impact`, `Medium`, category 11: `readAgain` can close a connection made after the switch

- Protects: UC-009, REQ-010, UC-012
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Affected behavior: a message sent right after a pick, while the new runtime starts
- Problem: DS-006 closes "each open page session" that holds no unanswered input, after `restarted`. A chat that was connected anew after the pick waits for the same moment, holds no input yet, and already reads the new state. Closing it makes the message fail. The design does not say which connections are meant, and `abort()` works in every state.
- Evidence: `application-agent-streaming/services/application-agent-stream-subscription.ts` `establishPaused` (`whenSettled`); `application-agent-communication-session.ts` `abort`, `finish`; `agent-chat.ts` `switchModel`, `defaultSend`
- Material premise: MP-4
- Required update: name the rule: only connections that were open before the switch are closed, never one that is being established. The session service, which holds the sessions, decides it. If AR-004 or AR-002 removes the close or its timing, this finding goes with it.
- Proportionate because: one condition in the owner that already decides about unanswered inputs.
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-004 |
| 2 | `Data Contract And Persisted Data` | 8 | AR-003 |
| 3 | `Data-Flow Spines` | 7 | AR-002 |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 7 | AR-001, AR-005 |

- Pass bar: `9.5` in every applicable category; categories 1, 2, 3 and 11 are below it.
- Overall: `9.0/10`

## Classification

`Design Impact`, with one `Requirement Gap` (AR-004).

## Recommended Recipient

Solution Designer

## Residual Risks

- Not findings; for the next revision or for implementation:
  - `application-orchestration-host-service.ts` has 493 non-empty lines and `standalone-agent-run-lifecycle-service.ts` 498. Keep the new steps in the planned helper files.
  - The 1 s retry belongs to the continuation service by the boundary table; say that disposal clears it.
  - UC-008 with another model on the **same** runtime also goes through a switch of a run nobody has spoken in. Include that case in the early proof of step 2.
  - 959 is not merged; the design's check at the merge stays necessary.
  - 97 is in review. If its rules change, the parts of this design that rest on them are reviewed again; the design's Risks name them.
- Every statement about behavior here comes from reading. The dependencies are not installed in the worktree, so nothing was run.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-1 to MP-4 reachable; no machinery of the design rests on an unsupported premise)
- Score: overall `9.0/10`; category 1: 7 (AR-004); 2: 8 (AR-003); 3: 7 (AR-002); 11: 7 (AR-001, AR-005)
- Notes: the requirements and the design were not edited.
