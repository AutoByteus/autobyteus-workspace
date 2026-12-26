# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/configure-switches-running-98/requirements-doc.md` (SR-004, `Approved`)
- Upstream Investigation Notes: `investigation-notes.md` (same folder)
- Upstream Solution Revision Record: `solution-revision-record.md` (same folder)
- Reviewed Design Spec: `design-spec.md` (same folder)
- Supplemental Task Artifacts Reviewed: `None` exist; `solution-handoff.md` and `follow-ups.md` read
- Relevant Solution Revision IDs: `SR-004`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (same folder)
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-004, the Solution Designer's answer to ARCH-REV-001
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail on SR-003)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/autobyteus-98-configure-switches-running` at `4f2b2c1bf3`, code as at `a7fef927d4` (the branch changes only the ticket's documents). autobyteus-97's design at `0530e63095` was read for what this design takes from it; it is in review and not merged, so those parts are judged on its text. The code was read and its import graph built. Nothing was started or tested in this review.

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: a new stored record; live runs stopped and replaced while operations and turns arrive; a changed REST answer; the pick's effect on a binding changes
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design is `Not required`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Contradicted` for UC-006 with another model of the same runtime (AR-002) and for REQ-007 in a chat opened after a failure (AR-006). The rest is confirmed.
- Approved requirements / intended behavior understood: one runtime and model per agent or team member, changed in Configure or in a chat, and all its conversations follow. Working agents finish first. A conversation that cannot switch goes on with its old model.
- Relevant existing behavior and evidence confirmed: Save, Reset, pick, reopen, idle shutdown, input, observer, stream, page session, released SDK chat, team selection save, account change: read in the code.
- Scope guardrail confirmed: yes. Folders, delegated runs, other products' runs and the SDK are outside.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: `None`. The requirement changes of SR-004 stay inside the user's direction; the user is told of DEC-010 and DEC-011.
- Use cases missing from the design: none. A run that works on after a failed turn, missing in SR-002, is covered by autobyteus-97's report going on after `FAILED`.
- Statements about existing code the design relies on: opened at their places. True, except that a start's failure can always be recognised by a pending switch (AR-002). `applyRuntimeSelection`, `attachBinding` on a live run, the turn-end filter, the released chat's `apply` and `settle`, and the sample's listener are as the design says. A status is sent with every processed event and carries the count of background tasks.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Fail | Needs Correction | AR-006 |
| UC-002 to UC-005 | New, Changed | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Fail | Needs Correction | AR-002 |
| UC-007, UC-008 | New, Changed | Pass | Pass | Pass | Confirmed | Early proof stays in step 2 |
| UC-009 | Changed | Pass | Pass | Fail | Needs Correction | AR-002 (a pick of another model of the same runtime) |
| UC-010 to UC-012 | Passing through, Preserved | Pass | Pass | Pass | Confirmed | — |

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
| DS-002 | Bounded Local | Pass | Pass | Pass | Pass | Fail: the way back never runs for a same-runtime change (AR-002) | Pass | Pass | Fail |
| DS-003 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-006 | Return-Event | Pass | Pass | Pass | Pass | Pass; who is connected: AR-006 | Pass | Pass | Pass |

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
| The pick's end of an ATTACHED or FAILED binding; 86's sentence; comments and docs | Pass | Pass | Pass | Pass | — |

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
| Rows, answer, before an input | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`: AR-006, and AR-002 in UC-006.

- FAILED, quiet, chat connected: switched live, observed again, ATTACHED; the chat is told and stays connected. Works.
- FAILED, switch refused, next message: retried in the input's own queue operation; the binding stays open; the message is taken. Works.
- FAILED, page loaded after the failure: not connected, so not told (AR-006).
- Another runtime, start fails: pending switch undone, old session starts, `refused`, row kept, a pick not saved. Works.
- Another model of the same runtime, start fails: the walk breaks (AR-002).
- Reopen and Continue with a waiting row; pick, then a message at once; unanswered input; a turn started by the backend after the Save: work.
- A turn end told between a backend's send and the turn's start: the ready-made chat keeps the pending message and shows "working" again at the turn's start. Works.
- Team, one member works; ended Team; restart while a switch waits; Stop; folder only: as in round 1, work.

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
- Review consequence: AR-002

### `MP-5` — the application is opened after the agent failed

- Related approved requirement or established contract: REQ-007 ("also in a chat that is open at the time"), AC-015
- Relevant use case(s): UC-001
- Initiating basis kind: `User`
- Independent product-supported initiating trigger: a turn fails at a usage limit. Later he opens the application, sees the error, opens Configure beside it, saves another runtime and looks at the chat
- Support evidence: the application's page, Configure in the entered application
- Forward path: binding FAILED (autobyteus-97 keeps it so until the next work or a restart of AutoByteus) → `application-agent-conversation-service.ts`: `ended = binding.status !== "ATTACHED"` → `agent-chat.ts` `load`: `if (!ended) await connect()` → no connection → Save → switched live → `conversationChanged` finds no open session
- Lifecycle preconditions and material consequence: the header keeps the old model until he writes or reloads
- Reachability: `Reachable`
- Review consequence: AR-006

MP-1, MP-3 and MP-4 of round 1 are answered by SR-004 (see `architecture-review-revision-record.md`).

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Fail`, `Design Impact` (AR-002, AR-006).

SR-004 resolves AR-001, AR-003, AR-004 and AR-005, and AR-002 for a change of runtime. The three points the designer asked about hold: the borrowed turn end works with the released chat, and of the three turn ends it is the only one that shows nothing else in the chat; the way back is right where a pending switch exists; observing a FAILED run again on top of 97's rules stores ATTACHED and tells the application nothing. Both remaining findings are small.

## Findings

### AR-002 — `Design Impact`, `High`, category 3: with another model of the same runtime there is no way back

- Protects: UC-006 ("It goes on with its old model"), REQ-006, AC-006, AC-013, DEC-011
- Scope status: `Within Approved Scope`. Changes approved behavior: `No`
- Status: open from round 1, narrowed. A change of runtime is resolved.
- Affected behavior: a live agent whose Save or pick changes only the model, or only its settings
- Problem: DS-002 goes back "only while the stored record still has the pending switch of this attempt" and stores "the pending switch's `from`". For another model of the same runtime (Claude, Codex and the others except the native one, and the native one when the new model has at least the same capacity) the commit is `same_session` and leaves no pending switch. If the start then fails, nothing goes back: the run is down with the new model stored, and the answer says it could not switch. The next message finds the run "already on" the row's launch, removes the row and meets the same failure. The conversation is not on its old model, and the retry the text promises is gone.
- Evidence: `llm-management/services/run-model-selection-service.ts` `continuationFor`; `run-history/domain/runtime-selection-rule.ts` `applyRuntimeSelection` (`same_session` answers without a pending switch); design spec, DS-002, "The way back"
- Material premise: MP-2
- Required update: the condition must hold for both kinds of commit: go back while the stored launch is still the one this attempt committed, and take the launch to go back to from the reading before the commit, not from the pending switch. `applyRuntimeSelection` with `same_session` already serves both. Add the case to the walk and to step 2's early proof.
- Proportionate because: one condition in the planned helper.
- Recipient: Solution Designer

### AR-006 — `Design Impact`, `High`, category 11: a chat opened after the failure is not connected, so it keeps the old model

- Protects: REQ-007, AC-015, UC-001
- Scope status: `Within Approved Scope` for the first way below. Changes approved behavior: `No`
- Affected behavior: the open chat of a failed agent that is still live
- Problem: DS-006 tells connected pages only. The released chat connects at its load only when the page does not say `ended`, and the conversation read answers `ended` for every binding that is not ATTACHED, FAILED included. So after a usage limit, a page opened or reloaded since then has no connection. The Save switches the live agent, and the header still names the old model until he writes. That is the user's own case, and DEC-010 covers a stopped conversation only.
- Evidence: `application-agent-communication/services/application-agent-conversation-service.ts` `find` (`ended`); `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` `load`; `docs/custom-application-development.md` defines `ended` as "the run is stopped", which is untrue for a live failed run
- Material premise: MP-5
- Required update: decide it. One way inside the server: the conversation read does not call a FAILED binding ended while its run is live, as 97 now says of `FAILED`; its owner is the conversation service, and the readers of `ended` are to be listed. The other way is to accept it as DEC-010's limit: then REQ-007 and AC-015 say so and the user is told, as he was for the stopped conversation.
- Proportionate because: one fact in one reader, or one sentence to the user.
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 7 | AR-002 |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 7 | AR-006 |

- Pass bar: `9.5` in every applicable category; categories 3 and 11 are below it. Categories 4 to 10 were checked again where SR-004 changes them (stream handle, sample, removal) and are otherwise carried from ARCH-REV-001.
- Overall: `9.5/10`

## Classification

`Design Impact`

## Recommended Recipient

Solution Designer

## Residual Risks

- Not findings; for the next revision or for implementation:
  - The sample's "no turn under way" must come from `TURN_STARTED`. Its `livePhase` is already `streaming` when a message is claimed, and a waiting switch applied before that message sends the turn end just then.
  - Tell `onConversationSwitched` after the FAILED binding is observed again, so that the page reads ATTACHED.
  - A turn that failed counts as ended on the stream (`ERROR` is an end). Codex sends nothing after it.
  - After its own pick the released chat disconnects by itself and connects with the next message, as today. The server cannot change that.
  - 959 is not merged, and 97 is in review; the design's checks stay necessary.
- Every statement about behavior here comes from reading. The dependencies are not installed in the worktree, so nothing was run.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-2 and MP-5 reachable)
- Score: overall `9.5/10`; category 3: 7 (AR-002); category 11: 7 (AR-006)
- Notes: the requirements and the design were not edited.
