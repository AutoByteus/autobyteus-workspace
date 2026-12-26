# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (built on autobyteus-97's design; requirements unchanged since SR-002)
- Approved requirements baseline: `requirements-doc.md`, SR-002; the user, 2026-12-26 (DEC-001 to DEC-003 and the pick saved in Configure); DEC-004 to DEC-009 by the Solution Designer within that direction
- Behavior-defining supplements: `None`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `tickets/in-progress/configure-switches-running-98/investigation-notes.md`
- Authorities read, 2026-12-26: `references/design-principles.md`; `DESIGN.md`; `docs/design-cases.md` cases 42, 53, 58; `autobyteus-server-ts/docs/design/data_migration_guideline.md` sections 1 to 4
- Conflicts with project principles: `None`

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

**Builds on autobyteus-97** (its `design-spec.md`, branch `codex/autobyteus-97-application-tools-after-error`, `0530e63095`, in review; not merged). It lands first. This design takes these results of it as given:

- `ObservedRunLifecycle` (`runtime-management/domain/observed-run-lifecycle.ts`) is the only place that builds an `ObservedRunLifecycleEvent`; both reporters use it. The team's reporter is `agent-team-execution/services/team-run-lifecycle-observer.ts`, no longer in `TeamRunService`.
- The report goes on after `FAILED`; a failed run that works again is `ATTACHED` again. `FAILED` says what happened last, not that the run ended.
- For a single agent `FAILED` is told while its status `error` is handled; a failed run whose program is gone stays `FAILED`.

## Current-State Read

- Save and Reset (`api/rest/application-execution-resources.ts`) reach `ApplicationLaunchConfigurationService.upsertOverride` / `removeOverride`. They write the slot's row in the application's `platform.sqlite` and answer the new view. Nothing reads the existing bindings.
- A pick in a chat reaches `ApplicationOrchestrationHostService.switchConversationModel` → `ApplicationRunBindingContinuationService.switchModel`, in the binding's operation queue. For an agent it **ends** a live binding as idle (TERMINATED, the application is told `RUN_TERMINATED`) and commits on the stopped run. For a team it switches the member in the live Team, and starts an ended Team for it. Configure is not written.
- An application's bound agent run must stay live: when its `AgentRun` is inactive and no lane turn brings another, the observer reports `TERMINATED` (`agent-run-lifecycle-observer.ts`, `checkEnd`). An account change already replaces such a run inside one lane turn; observer and streams follow the run ID (`stopForAccountChange`).
- A member's launch can be saved in a stopped Team without starting it, and in a live one when that member is quiet: `AgentTeamRunManager.updateSelections`, the Settings Save's owner.
- Nothing tells the application platform that **one member** of a working Team came to rest: `observeTeamRunLifecycle` reports the Team's first start and last stop only.
- The page's chat reads the model with the stored page, at load, at a turn's end and when its connection closes.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 12 server files in the application platform and the run lifecycles, 5 web files, one contract file; inside existing owners.
- Architectural risk: `High`
- Risk rationale: a new stored record; live runs are stopped and replaced while other operations and turns arrive; a changed REST answer; the chat pick's effect on an application's binding changes.
- Escalation trigger: any need to change an `@autobyteus/application-*` package, an existing stored shape, or to start an ended Team for a Save.

## Architecture Investigation Evidence

All `Read` in the code at `a7fef927d4`; nothing was run for this design.

| Source | Observation | Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` `stopForAccountChange`, `resolveInsideTransition`, `activateSwitched` | A live application run is stopped and activated again in one lane turn; an activation with a pending switch writes the marker and starts the new runtime, without an input | The agent switch that keeps the binding ATTACHED | An activation of a switched run without input is new in this combination; AC-001 and AC-008 prove it first (Change Sequence, step 2) |
| `agent-execution/services/standalone-in-place-runtime-switch.ts` | Checks and commit for application runs; needs the run stopped; `same_launch` when nothing changes | Reused unchanged | — |
| `runtime-handover-notices/services/runtime-handover-notice-builder.ts` | The hand-over names the newest closed journal that holds work, not the last runtime's | Two switches without a message between keep the first agent's work | 959 changes this file: check at the merge |
| `agent-team-execution/services/agent-team-run-manager.ts` `updateSelections`, `team-launch-save.ts` | One member, `mayStop: "idle"`: live and quiet → stopped, saved, used from its next message; live and working → `MEMBERS_RUNNING`, nothing changed; no live Team → stored | One operation for a team's member in every state | — |
| autobyteus-97 `follow-ups.md` FU-002; `docs/custom-application-development.md`, "Write to a stopped run" | Both sample applications treat a `FAILED` run as unusable for good; an ended one is reopened | A failed agent's binding is ended by a switch, so its next message reopens it | — |
| `agent-execution/domain/agent-run-termination.ts` `tryPrepareIfQuiescent`; `events/dispatch-processed-agent-run-events.ts` | The quiet check runs in the run's dispatch queue, after the batch that delivered the idle status settled its inputs. An input dispatch that has not returned yet still counts as work | Trigger on the at-rest status, with one retry | A very fast turn may need the retry |
| `orch/stores/application-launch-override-store.ts`, `application-run-binding-store.ts` | Same database; a store already calls another's row helper in its transaction (`deleteLaunchRequestJournalEvents`) | Save and its waiting switches in one transaction | — |
| Application manifests of five known applications | Each lists one agent or team, once | The slot is found by the binding's `executionResourceRef` | See Risks |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` | Any close but `BINDING_ENDED` makes the chat read its page again; it connects again with the next message | The open chat's header without an SDK change | — |

## Intended Change

Saving a launch for an application's agent or team, in Configure or by a pick in a chat, records for every existing conversation it reaches the launch that conversation shall switch to. Conversations at rest switch at once; one that works switches when it comes to rest. The record is stored, so it outlives a restart.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-009. Areas: the application's launch configuration and orchestration, the standalone run lifecycle's owner operations, the observed-lifecycle event, the application page connection, Configure on computer and phone.
- Derived consumers: of the PUT/DELETE answer: `useApplicationLaunchSetup.ts` only. Of `ObservedRunLifecycleEvent`: `application-run-observer-service.ts` only.
- Deliberately left alone: the `@autobyteus/application-*` packages (no SDK release); `updateSelection` and its rule that Studio's Settings cannot switch an application's run (`canSwitchRuntime`); Model Routing's automatic switches; `switchMemberRuntime`, the pick's switch of a team member; folders.
- Follow-ups: FU-001 (`follow-ups.md`)

## Terminology

- **Waiting switch:** the stored launch that one conversation shall switch to. It exists until the conversation runs on it, or a later Save or pick replaces it. Added to `GLOSSARY.md` beside *Conversation*.
- **At rest** (an agent): its status is not `running` and no background task of it runs.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Save → override row | Save → override + waiting switches → each conversation's switch → counts | DS-001, DS-002 |
| UC-002 | Changed | As UC-001 | The same, one waiting switch per changed member | DS-001, DS-003 |
| UC-003 | New | — | The waiting switch stays; the agent comes to rest → applied | DS-005 |
| UC-004 | New | — | As UC-001: the conversation's own launch does not matter | DS-001 |
| UC-005 | Changed | DELETE removes the row | As UC-001, to the application's own launch | DS-001 |
| UC-006 | New | — | Refused → old launch, reason in the answer, the waiting switch stays and is tried before its next input | DS-001, DS-005 |
| UC-007 | New | — | Recovery → waiting switches applied | DS-005 |
| UC-008 | Changed | — | As UC-001; a bound run has `startedAt` from its launch, so another runtime is accepted | DS-002 |
| UC-009 | Changed | Pick → this conversation | Pick → this conversation → saved as a Save of its slot → the others | DS-004 |
| UC-010, UC-011 | Passing through | — | No launch difference → no waiting switch | DS-001 |
| UC-012 | Preserved | — | Binding stays ATTACHED, no event; page connections use known messages only | DS-002, DS-006 |

## Relevant Supplemental Task Artifacts

`None`

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`, small: the pick ends an application agent's binding and tells the application so, only because a switch needs a stopped run. With a Save that keeps the binding there would be two ways to switch the same live run.
- Structural triggers: *a second path for one operation*: fires; the pick and the Save share `switchAgent`, and its live case is changed for both. *A second owner of a fact*: ruled out; what a conversation runs on stays the run's, what is wanted stays the slot's launch, and the waiting switch is only the open difference that one Save made.
- Deliberate deviations: `None`
- Root cause classification: `Missing Invariant` (nothing connected a saved launch to the conversations already there)
- Refactor needed now: `Yes`, limited to the live case of `switchAgent`
- Evidence and response: `application-run-binding-continuation-service.ts` `switchAgent`; see DS-002
- Rejected: **no stored record, but "run ≠ Configure → switch" at every occasion.** It would undo Model Routing's switch to a model that still works, bringing the conversation back to the exhausted one, and it would overrule an application that starts an agent on a model of its own. Only a person's Save or pick may move a conversation.
- Rejected: **switch only at the next message.** Agents of a team also start by themselves, and the header would show the old model until then.

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: in the message that reports this design; no answer needed

| Record / Message | Stored Where, Or Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ConversationSwitch` (new) | Application's `platform.sqlite`, table `__autobyteus_conversation_switches`, key (`binding_id`, `member_address`) | `binding_id` | The conversation's binding | The launch save's transaction | Continuation service |
| | | `member_address` TEXT NOT NULL | The team member; `''` for an agent's binding | same | same |
| | | `runtime_kind`, `llm_model_identifier` | The launch to switch to | same | same |
| | | `llm_config_json` | Its model settings; NULL: none | same | same |
| | | `saved_at` | When it was saved; a delete names it, so a newer one is never removed by an older attempt | same | same |
| `ApplicationConversationSwitches` (new) | Answer of PUT and DELETE `…/execution-resource-configurations/:slotKey`, beside the view's fields as `conversationSwitches` | `switched` | Number of conversations that run on the saved launch now because of this Save | Launch save service | Web Configure |
| | | `waiting` | Number that switch when an agent of theirs has finished | same | same |
| | | `notSwitched[]` `{count, reason}` | Number that could not, by reason (plain text) | same | same |
| `ObservedRunLifecycleEvent.phase` | In process | `AGENT_AT_REST` (new) | One agent of the run stopped working: sent once, on the change from working to at rest, after a `FAILED` of the same status | `ObservedRunLifecycle` | Run observer service |

- Identities: a conversation = binding + member. A conversation has at most one waiting switch.
- Lifecycle: **created or replaced** in the transaction that writes or removes the override, for each non-ORPHANED binding of the slot's `defaultExecutionResourceRef` and each of its leaves whose runtime, model or model settings differ before and after. **Removed** when the run is on that launch (switched now, or already there), when a pick switched that conversation, and with its binding. **Kept** when the agent works or the switch was refused.
- Counting: a binding counts once: `notSwitched` if a member was refused, else `waiting` if a member works, else `switched`; a binding on which nothing had to change is not counted.
- `ApplicationConversationSwitches` is in `@autobyteus/agent-presentation-contracts` (server and web both use it; no published SDK depends on it). `GET` is unchanged.

Examples:

```json
// PUT answer, one of three conversations works
{ "applicationId": "…", "slots": ["…"], "readiness": {}, "defaultWorkspaceRootPath": "…",
  "conversationSwitches": { "switched": 2, "waiting": 1, "notSwitched": [] } }
// one refused
{ "conversationSwitches": { "switched": 1, "waiting": 0,
  "notSwitched": [{ "count": 1, "reason": "model-b can't run now: its runtime does not offer it" }] } }
```

```text
binding_id | member_address | runtime_kind | llm_model_identifier | llm_config_json          | saved_at
b-1        | ''             | codex_...    | model-b              | NULL                     | 2026-12-26T10:00:00Z
b-2        | /writer        | claude_...   | model-c              | {"reasoning_effort":"…"} | 2026-12-26T10:00:00Z
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001, 005, 008 | Save, all at rest | Launch before/after, bindings | Override + rows; rows removed when switched | Yes |
| UC-002 | One member changed | Leaves by `memberAddress` | One row per binding for it | Yes |
| UC-003 | One works | Row | Kept, removed at rest | Yes |
| UC-003 | Saved back to the old model while waiting | Row replaced by the old launch | Run is on it → row removed, no switch | Yes |
| UC-006 | Refused | Row | Kept; the reason is only in the answer | Yes: a stored reason was dropped, nothing reads it |
| UC-007 | Restart | Rows | As UC-003 | Yes |
| UC-009 | Pick while a refused switch is stored | Row | Removed by the pick, then written by its save for the others | Yes: "removed by a pick" added |
| UC-010 | Folder only | No leaf differs | No row | Yes |

- Checks run against existing data: none needed; the table is new and empty everywhere.
- Contract changes the validation caused: the two above.

## Persisted Data / State Transition Decision (Mandatory)

- Stored subject: a new table in each application's `platform.sqlite`; a few rows, normally none.
- Decision: `Directly Usable — No Migration`. The first write creates the table, as the stores beside it do; a reader without the table answers no rows, which is true. No existing row changes meaning. Existing overrides and runs are used as they are; conversations that already differ stay so until a Save or pick (DEC-006).
- Guideline checklist: need: none. Availability: a table that cannot be read stops neither a message nor the start; the failure is logged and the message goes on.
- An older version run after this one ignores the table; its rows apply after the next update. Accepted.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 004 to 006, 010 | - | Save or Reset in Configure | Counts in Configure | `ApplicationLaunchSaveService` |
| DS-002 | Bounded Local | UC-001, 003, 008, 009, 012 | DS-001, DS-004, DS-005 at the conversation's switch, agent | One agent conversation's switch | The run on the new launch | `ApplicationRunBindingContinuationService` |
| DS-003 | Bounded Local | UC-002, 003 | DS-001, DS-005 at the conversation's switch, team | One member's switch | The member's launch saved | same |
| DS-004 | Primary End-to-End | UC-009 | - | Pick in the chat | Configure and the other conversations | Host service, then `ApplicationLaunchSaveService` |
| DS-005 | Primary End-to-End | UC-003, 006, 007 | - | At rest, next input, reopen, or start of AutoByteus | Waiting switches applied | Continuation service |
| DS-006 | Return-Event | UC-001 to 003, 012 | DS-001, DS-005 after a conversation switched | Conversation switched | The open chat reads its page again | `ApplicationAgentCommunicationService` |

**Area:** the owners in the Ownership Map.

## Primary Execution Spine(s)

- DS-001: `Configure → REST → HostService.upsert/removeApplicationLaunchOverride → LaunchSaveService → LaunchConfigurationService (evaluate before and after) → OverrideStore (one transaction: override + rows) → Continuation.applyWaitingSwitches per binding → DS-002 | DS-003 → counts → answer`
- DS-004: `Chat → HostService.switchConversationModel → Continuation.switchModel → SWITCHED → LaunchSaveService.savePick → as DS-001 from "evaluate"; the pick's answer waits for the transaction, not for the other conversations`
- DS-005: `trigger → Continuation.applyWaitingSwitches(applicationId, bindingId) → binding queue → rows → DS-002 | DS-003 → row removed or kept`

## Return Or Event Spine(s)

- DS-006: `Continuation.onConversationSwitched → CommunicationService.readAgain(applicationId, address) → each open page session of that conversation, while its binding is not working and it holds no unanswered input → closed with the existing reason ABORTED → the chat reads its page`

## Bounded Local / Internal Spines

- DS-002, by the binding's status, in its queue:
  - ATTACHED: `check → isTaken (pick only) → lifecycle.switchQuietRunAsOwner: one lane turn: quiet stop → commit → activate again` → the binding stays ATTACHED, no event to the application.
  - FAILED: as the pick today: `prepare → end as idle → commit`; the next message reopens it, ATTACHED. Kept with autobyteus-97: a switch is no work, so the binding would stay FAILED on the new model, and an application that takes FAILED as the end would not write to it again. An ended binding it reopens.
  - TERMINATED: `commit`; the next message reopens it.
  - TERMINATING: waits.
- DS-003, any status but TERMINATING: `teamExecution.saveMemberLaunch → AgentTeamRunManager.updateSelections({one member, mayStop: "idle", launchSource: settings})`. A stopped Team is not started.

## Spine Narratives (Mandatory)

**DS-001.** `LaunchSaveService.save` gives the configuration service the slot's change and a function that turns "effective launch before, after" into rows. The service evaluates both, validates as today, and writes override and rows in one transaction. It then applies the waiting switches of the reached bindings, at most 8 bindings at once, and builds the counts from their results. An unreadable launch before (an invalid saved override) counts as "every leaf changed"; an unusable launch after yields no rows. A failure in one conversation never fails the Save.

**DS-002.** `switchAgent` keeps its checks. The live case no longer ends the binding: it calls one new owner operation of the lifecycle, which answers `not_quiet`, a refusal, or `switched` with `restarted`, a promise. The commit is answered at once; the new runtime starts in the same lane turn after it, as after an account change, so a message arriving meanwhile waits in the lane and is answered by the new model. If the commit fails after the stop, the run starts again on its old launch. If the new runtime does not start, the run is down with its switch committed: the observer ends the binding as for any run that dies, and the next message tries again and shows the reason.

**DS-004.** Only a `SWITCHED` pick is saved. `savePick` finds the slots whose `defaultExecutionResourceRef` equals the binding's; none: nothing more happens. It takes the slot's saved override, sets runtime, model and settings (for a team in `memberProfiles` for that member, everything else kept) and runs the same save. When Configure already shows that launch nothing is saved. The picked conversation is already on it, so its row disappears unused. A failing save is logged; the pick itself stands.

**DS-005.** Four triggers, one operation:
1. *At rest:* the observer service tells `AGENT_AT_REST` as `onAgentAtRest(applicationId, bindingId)`. `ObservedRunLifecycle` gets `agentActivity(agentRunId, status, backgroundTasksRunning)`: an agent works while its status is `running` or a background task runs; it emits `AGENT_AT_REST` when an agent that worked no longer does. Both reporters call it with each status, and with the first snapshots, as the last step of handling that status. So a single agent's `FAILED` is stored before the attempt reads the binding, and a run that was stopped or started again without work gives no signal: a switch that fails after the stop can't start itself again and again. If an agent still counts as working although the binding does not, it is tried once more after 1 s (a dispatch that has not returned yet).
2. *Before an input:* `sendRunInput` queues the operation, then the input; the queue keeps the order. If it could not switch, the input goes on to the old model.
3. *Before a reopen:* `reopenEnded` applies the rows before it restores the run, so a conversation whose old runtime is gone can still be opened.
4. *Start:* `resumeApplication` starts it for the application's rows after its bindings are observed, without waiting for it.
A switch while another trigger runs is impossible: all pass the binding's queue. Attempts read the rows inside the queue and remove by `saved_at`.

**DS-006.** The server closes the page's connection after `restarted`, when nothing is lost by it: the chat reads the stored page, header and "Agent runtime changed" row included, and connects again with the next message, as after a pick today. While the binding works it is not closed; the chat reads its page at its next turn's end.

## Spine Actors / Main-Line Nodes

Host service, launch save service, launch configuration service, override store, continuation service, standalone run lifecycle, Team run manager.

## Ownership Map

```text
ApplicationLaunchSaveService (orch/services/application-launch-save-service.ts; planned)
- Decides: which conversations a changed launch reaches; what override a pick becomes; the counts
- Holds or writes: nothing itself
- Starts: the application of waiting switches after a save
- Used by: host service (DS-001, DS-004)
- Does not own: validation and the override's effect (launch configuration service); how and when a conversation switches (continuation service)

ApplicationConversationSwitchStore (orch/stores/application-conversation-switch-store.ts; planned)
- Holds: the table; row helpers for the override's and the binding deletion's transactions
- Used by: override store, binding store (helpers); continuation service (list, remove)

ApplicationRunBindingContinuationService (existing, modified)
- Now: decides reopen, idle shutdown, a pick's switch, continue
- After: also applies waiting switches: when one can be applied, and its removal. Tells onConversationSwitched
- Does not own: when an agent is quiet (the run)

ApplicationLaunchConfigurationService (existing, modified)
- After: upsert/remove also evaluate the launch before, and write the rows the caller's function returns with the override

StandaloneAgentRunLifecycleService (existing, modified) + switch-quiet-run-as-owner.ts (planned helper, its steps)
- After: one more owner operation: quiet stop, commit and restart in one lane turn

ObservedRunLifecycle (from autobyteus-97, modified)
- After: also decides when one agent of the run came to rest (`agentActivity`)
- Holds in addition: which of its agents work, background tasks included

agent-run-lifecycle-observer.ts, team-run-lifecycle-observer.ts (as autobyteus-97 leaves them, modified)
- After: pass each status on to `agentActivity`, last

ApplicationRunObserverService (existing, modified)
- After: tells `onAgentAtRest`

ApplicationAgentCommunicationService / Session (existing, modified)
- After: make an open page read its conversation again; the session decides whether it can be closed without losing an input

useApplicationLaunchSetup.ts (web; existing, modified)
- After: builds the message from the counts for Save and Reset, on computer and phone
```

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why | Must Not Own |
| --- | --- | --- | --- |
| `ApplicationOrchestrationHostService` | Launch save and continuation services | Ready and availability checks | Which conversations, any row |
| Execution scope (`switchQuietRunInPlace`, `saveMemberLaunch`) | Lifecycle service, Team run manager | The platform's one port to runs; admission; maps the Team result to `switched / unchanged / working / refused` | Quiet rules |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| `same_launch` | DS-002 | Continuation service | A refusal with this code means "already on it": the row is removed, nothing is counted |
| Logging | All | — | One warning per failed attempt with binding and reason; no model settings |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Existing Holder | Decision |
| --- | --- | --- | --- |
| Switch an agent in place | `agent-execution/services` | `StandaloneInPlaceRuntimeSwitch` | Reuse |
| Replace a bound run without an end | same | `stopForAccountChange`, `resolveInsideTransition` | Extend: same lane pattern |
| Save one team member | `agent-team-execution/services` | `updateSelections` | Reuse |
| One operation per conversation | `orch/services` | `ApplicationBindingOperationQueue` | Reuse |
| Is an agent at rest, for the signal | `agent-collaboration/running` `delegatedRunStatusOf`; 97's `ObservedRunLifecycle` | `ObservedRunLifecycle` | Extend. `delegatedRunStatusOf` counts `initializing` as running, which would make each restart a signal, and 97 keeps the class free of execution code. The quiet check of the run or Team still decides every switch |
| A switch that waits | whole server | `pendingRuntimeSwitch` | Create new: it says a **stopped** run's launch is already changed; it cannot be set while the old runtime works |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? |
| --- | --- | --- | --- |
| A launch a conversation shall switch to | waiting switch, `ConversationSwitch` | Yes | Yes; not "pending", which is `pendingRuntimeSwitch` |
| The new phase | `AGENT_AT_REST` | Yes | Beside `WAITING`, which means the whole run |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | How a live application agent switches | pick (`endAsIdle`), Save | One owner | `switchAgent` | The pick keeps the binding too |
| 1 | What the conversation runs on | run metadata, waiting switch | Separate owners | Rows are read only to apply them; header and options read the run | — |
| 1 | Saving a slot | Configure, pick | One owner | `ApplicationLaunchSaveService` | — |
| 1 | A member's switch | `switchMemberRuntime` (pick), `updateSelections` (Save) | Separate owners | The pick must refuse when the member left the launch the person saw or its failed turn was taken; a Save has neither condition. They already are the product's two owners | — |
| 1 | "The run works" (`WORKING` / `WAITING`) and "an agent is at rest" | `ObservedRunLifecycle` | One owner, two facts | The first is any agent's turn, the second one agent's turn and background tasks | — |
| 2 | Nothing new | | | | |

## Ownership Boundaries And Encapsulation

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `applyWaitingSwitches(applicationId, bindingId)` | Queue, rows, both switches, retry | Save, host, observer wiring, recovery | Another reader or remover of rows |
| `LaunchSaveService` | Diff, rows, counts | Host | A caller of the configuration service's writes beside it |
| `switchQuietRunAsOwner` | Lane, quiet stop, commit, restart | Execution scope | `prepareIdleShutdown` + `switchRuntimeInPlace` for an ATTACHED binding |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| Host service | Launch save service | DS-001, DS-004 | Allowed |
| Launch save service | Launch configuration service, binding store, continuation service | DS-001 | Allowed |
| Override store, binding store | Conversation switch store's row helpers | One transaction | Allowed |
| Recovery service | `Pick<Continuation, "applyAllWaitingSwitches">` | DS-005 | Allowed |
| Continuation, configuration service | Launch save service | — | Forbidden |
| Continuation service | Communication service | — | Forbidden: it only tells `onConversationSwitched`; the composition connects them |

All collaborators come by constructor from `create-application-orchestration-services.ts`, where the continuation service is built before the recovery service. Connected after construction, as `onWorkingChanged` is today: `onAgentAtRest`, `onConversationSwitched`; each with one listener, unsubscribed at disposal. No new import cycle.

| Contract | Owner | Files That Import It | Spine |
| --- | --- | --- | --- |
| `ApplicationConversationSwitches` | `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts` | Launch save service, `useApplicationLaunchSetup.ts` | DS-001 |

## Interface Boundary Mapping And Check

| Interface | Responsibility | Identity | Singular / Explicit |
| --- | --- | --- | --- |
| `LaunchSaveService.save(applicationId, slotKey, override \| null)` | Save or Reset | slot | Yes / Yes |
| `LaunchSaveService.savePick(applicationId, {bindingId, memberAddress}, launch)` | A pick into Configure | conversation | Yes / Yes |
| `Continuation.applyWaitingSwitches(applicationId, bindingId)` → per member `switched \| already \| waiting \| refused(reason)` | Apply | binding | Yes / Yes |
| `agentExecution.switchQuietRunInPlace(input)` → `{kind:"not_quiet"} \| refused \| already_switched \| {kind:"switched", restarted}` | Live agent run | run ID in `InPlaceRuntimeSwitchInput` | Yes / Yes |
| `teamExecution.saveMemberLaunch(teamRunId, memberAddress, launch)` | One member | Team run + member | Yes / Yes |

`updateSelections` results: `UPDATED` → switched; `UNCHANGED` → already; `MEMBERS_RUNNING`, `RUN_ACTIVE` → waiting; all others → refused with `message`.

## Target Subsystem / Folder / File Mapping

| Path | Change | What Changes |
| --- | --- | --- |
| `orch/services/application-launch-save-service.ts` | Add | See Ownership Map |
| `orch/stores/application-conversation-switch-store.ts` | Add | Table, list, remove, row helpers |
| `orch/stores/application-launch-override-store.ts` | Modify | Upsert and remove take the rows, same transaction |
| `orch/stores/application-run-binding-store.ts` | Modify | `deleteBinding` removes the rows |
| `application-platform/launch-configuration/application-launch-configuration-service.ts` | Modify | Launch before and after; answers view and reached bindings |
| `orch/services/application-run-binding-continuation-service.ts` | Modify | `applyWaitingSwitches`, `applyAllWaitingSwitches`, `onConversationSwitched`; live `switchAgent`; reopen applies first; a pick removes its row |
| `orch/services/application-orchestration-host-service.ts` | Modify | Delegates save and reset; saves a `SWITCHED` pick; applies before input |
| `orch/services/application-run-observer-service.ts` | Modify | `onAgentAtRest` |
| `orch/services/application-orchestration-recovery-service.ts` | Modify | Starts the waiting switches |
| `runtime-management/domain/observed-run-lifecycle{,-event}.ts`, `agent-execution/services/agent-run-lifecycle-observer.ts`, `agent-team-execution/services/team-run-lifecycle-observer.ts` | Modify, as autobyteus-97 leaves them | `AGENT_AT_REST`, also when a background task ends. `team-run-service.ts` is not touched |
| `agent-execution/services/switch-quiet-run-as-owner.ts` | Add | The lane steps |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `agent-execution/runtime/application-run-access.ts` | Modify | The operation and its narrowed access (`updateSelections` for teams) |
| `application-platform/execution/application-execution-scope{,-contracts}.ts` | Modify | The two ports |
| `application-agent-communication/services/application-agent-communication-{service,session}.ts` | Modify | `readAgain` |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | Composition |
| `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts`, `index.ts` | Add, modify | The contract |
| `autobyteus-web/composables/useApplicationLaunchSetup.ts` | Modify | Message from the counts; a failure is not shown in the success color; also for the phone's `saveAll` |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`, `components/mobile/applications/MobileApplicationConfigure.vue` | Modify | The phone shows the message at its agent or team; comments |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | Modify | REQ-005's sentence; REQ-006's texts |
| `GLOSSARY.md` | Modify | *Conversation* (a pick is saved in Configure), *Waiting switch*, *Agent runtime switch* (an application's agent) |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `autobyteus-web/docs/applications.md`, `docs/custom-application-development.md` | Modify | The rule; the pick no longer ends an agent's binding |

Texts of REQ-006 (Chinese likewise, singular and plural): "{n} conversations switched." · "{n} conversations switch when their agent has finished." · "{n} conversations could not switch: {reason}. They are tried again with their next message." They follow "Saved." or "Defaults restored."

## Derived Layering

`N/A`: existing layers.

## Legacy Removal Policy And Removal Plan (Mandatory)

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| Ending an ATTACHED agent binding in `switchAgent`, and its tests' expectation of `RUN_TERMINATED` | One way to switch a live run | `switchQuietRunInPlace` |
| The meaning of autobyteus-86's sentence, and its tests' expectations | Untrue now | REQ-005 |
| Comments and docs that say Configure never reaches existing conversations, or a pick never changes Configure | Untrue now | The new rule |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision |
| --- | --- | --- |
| A new page event "model changed" | The header at once in every case | Rejected here: chats built with today's SDK refuse unknown messages. FU-001 |
| The old pick path as a fallback | 844's tests | Rejected |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| Before an input | `void queue(apply); return queue(post)`: two operations in order | Applying inside `post` and failing the message with it |
| Failed attempt | Row stays, message goes on | Throwing out of `sendRunInput` or the Save |

## Change / Refactor Sequence

Take `origin/personal` with autobyteus-97 in it as the base when it is merged. Steps 1 to 3 do not need it and may start before; step 4 and the FAILED tests start only on the merged 97. This branch does not take 97's unmerged branch, and is not merged before it.

1. Contract file, table, store helpers, diff and rows in the configuration service (unit tests).
2. `switchQuietRunAsOwner` and `switchAgent`'s live case; prove early, on a real node with scripted runtimes, that a bound run nobody has spoken in switches without an input and stays ATTACHED.
3. `saveMemberLaunch`, `applyWaitingSwitches`, Save and Reset with counts.
4. With autobyteus-97 merged: `AGENT_AT_REST`; reopen, input, recovery; the FAILED cases.
5. `savePick`; `readAgain`.
6. Web, texts, glossary, docs.

## Key Tradeoffs

- A Save answers after every conversation at rest was stopped and committed (normally below a second each, eight at once), so that Configure can say truly what happened.
- Each live agent at rest gets a new runtime process at the Save, not at its next message: its binding must stay live.
- An open chat of a team that still works shows the new model only at its next answer (FU-001).

## Risks

- **97 (in review)** may still change `ObservedRunLifecycle` or its reporters. Before step 4: read what was merged and check the three facts in Current-State Read and the order "FAILED, then at rest". If one no longer holds, return it as a Design Impact. Both tickets also change `docs/custom-application-development.md` and `application_orchestration.md`: keep both rules.
- **959 (unmerged)** changes the hand-over notice, the wake after a restart and `conversation-account.ts`. Before the merge: fetch, and repeat AC-001, AC-007 and the A → B → C hand-over if it is in.
- **Two slots with the same agent:** no known application has this. A Save on either reaches all its conversations; a pick is saved in both. The last one counts.
- **Two Saves of one slot at the same moment** (two windows): the last write wins; the difference of the earlier may name a leaf too many, which costs one check.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 live, ended, FAILED binding | `Fixed` | FAILED through the live way would stay FAILED until its next work, and an application may not write to it: it is ended as today |
| UC-001 failed agent, program gone (97) | `Pass` | Nothing to stop: ended, committed, reopened by the next message |
| UC-003 the working agent fails (97) | `Fixed` | At rest told before FAILED could switch on the live way and leave FAILED behind: at rest is told last |
| UC-003 a team member fails, another works (97) | `Pass` | The binding's status plays no part for a Team; the failed member switches at its own rest |
| UC-006 commit fails after the stop | `Fixed` | The restart's own statuses would have been "at rest" again, an endless restart: only the change from working counts |
| UC-002 one member works | `Fixed` | No signal for one member: `AGENT_AT_REST` |
| UC-003 a background task holds the agent | `Fixed` | The signal is judged with background tasks, so it comes when the last one ends |
| UC-003 user stops the working agent | `Pass` | Ended; applied at reopen |
| UC-004, UC-005 | `Pass` | |
| UC-006 refused at the Save, new message | `Pass` | Tried, then answered by the old model |
| UC-006 old runtime gone, conversation ended | `Fixed` | Applied before the restore |
| UC-007 | `Pass` | A run woken by the restart works first, then switches |
| UC-008 | `Pass` | Early proof in step 2 |
| UC-009 pick, "Switch and continue", team member, refused | `Pass` | Continue follows in the queue as today |
| UC-012 page with an unanswered input | `Fixed` | Closing would show a false send error: the session keeps it open |
| Overlap, dependencies, inventory | `Pass` | |

## Guidance For Implementation

- Reproduction to start from: `tickets/done/app-agent-model-change-86/probes/configure-existing-conversation.mjs` (agent) and `api-e2e-team-conversation.mjs` (team): real node, web and Chrome, invented application, scripted runtimes, no account. Their "existing conversation keeps its model" must turn into "switches".
- Unit tests for the signal: turn ends; background task outlives the turn; failure, then rest, in this order (single agent); two members, one at rest; a stop and a start without work give no signal. A Save on a failed agent and on a team with a failed member: both answer on the new model, the binding ATTACHED again.
- Test data and instances on the HDD, never the user's running AutoByteus. No private application's name anywhere.
- Never write a run's or an override's settings to a log.
