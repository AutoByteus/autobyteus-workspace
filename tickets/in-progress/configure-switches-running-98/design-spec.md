# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-013` (answers ARCH-REV-010; builds on autobyteus-87 and autobyteus-97)
- Approved requirements baseline: `requirements-doc.md`, SR-013; the user, 2026-12-26 (DEC-001 to DEC-003 and the pick saved in Configure); DEC-004 to DEC-018 by the Solution Designer within that direction
- Behavior-defining supplements: `None`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `tickets/in-progress/configure-switches-running-98/investigation-notes.md`
- Authorities read, 2026-12-26: `references/design-principles.md`; `DESIGN.md`; `docs/design-cases.md` cases 42, 53, 58; `autobyteus-server-ts/docs/design/data_migration_guideline.md` sections 1 to 4
- Conflicts with project principles: `None`

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

**Builds on autobyteus-97** (merged, and in this branch). This design takes these results of it as given:

- `ObservedRunLifecycle` (`runtime-management/domain/observed-run-lifecycle.ts`) is the only place that builds an `ObservedRunLifecycleEvent`; both reporters use it. The team's reporter is `agent-team-execution/services/team-run-lifecycle-observer.ts`, no longer in `TeamRunService`.
- The report goes on after `FAILED`; a failed run that works again is `ATTACHED` again. `FAILED` says what happened last, not that the run ended.
- For a single agent `FAILED` is told while its status `error` is handled; a failed run whose program is gone stays `FAILED`.

**Builds on autobyteus-87** (merged, `origin/personal` `802029f87b`; its `design-spec.md`, Risks). What it changes for this design:

- An application's Team run follows its definition: at a restore, and live. A member that left, or whose address has another agent now, is a **former member**; the new agent has a run of its own; a member that returns with the same agent gets its old run back (`team-membership-change.ts`). The binding's `members` are the current ones, told as `MEMBERS` before the first `ATTACHED` and after each change. So an address does not name one conversation for good. An **ended** conversation still has the members from before an update, in its binding and in its stored Team, until it is restored (`followStored`, then `MEMBERS`).
- After an application was replaced (`ApplicationReentryService.recoverParticipants`), `takeUpOpenConversationsAgain` runs after `resumeApplication`: first it ends **every** open conversation at rest, then it restores them. A run that starts in between can hold, or miss, the workspace's skill folders of the version in place.
- A running application is stopped before it is replaced: its conversations are ended, their waiting switches stay.

## Current-State Read

- Save and Reset (`api/rest/application-execution-resources.ts`) reach `ApplicationLaunchConfigurationService.upsertOverride` / `removeOverride`. They write the slot's row in the application's `platform.sqlite` and answer the new view. Nothing reads the existing bindings.
- A pick in a chat reaches `ApplicationOrchestrationHostService.switchConversationModel` → `ApplicationRunBindingContinuationService.switchModel`, in the binding's operation queue. For an agent it **ends** a live binding as idle (TERMINATED, the application is told `RUN_TERMINATED`) and commits on the stopped run. For a team it switches the member in the live Team, and starts an ended Team for it. Configure is not written.
- An application's bound agent run must stay live: when its `AgentRun` is inactive and no lane turn brings another, the observer reports `TERMINATED` (`agent-run-lifecycle-observer.ts`, `checkEnd`). An account change already replaces such a run inside one lane turn; observer and streams follow the run ID (`stopForAccountChange`).
- A member's launch can be saved in a stopped Team without starting it, and in a live one when that member is quiet: `AgentTeamRunManager.updateSelections`, the Settings Save's owner.
- Nothing tells the application platform that **one member** of a working Team came to rest: `observeTeamRunLifecycle` reports the Team's first start and last stop only.
- The page's chat reads the model with the stored page: at load, at a turn's end, and when its connection closes. After a close it connects again only with the person's next message; after a turn's end it stays connected. After a pick in a single agent's chat it closes the connection **itself** (`agent-chat.ts` `switchModel`), because the pick used to end the run. Configure can be open beside the application (`ApplicationFullModeHost.vue`), so the chat is often open during a Save.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 15 server files in the application platform and the run lifecycles, 5 web files, one contract file, one sample page; inside existing owners.
- Architectural risk: `High`
- Risk rationale: a new stored record; live runs are stopped and replaced while other operations and turns arrive; a changed REST answer; the chat pick's effect on an application's binding changes.
- Escalation trigger: any need to change more of an `@autobyteus/application-*` package than DS-007 says, an existing stored shape, or to start an ended Team for a Save.

## Architecture Investigation Evidence

`Read` in the code at `a7fef927d4`, except the rows that name a run.

| Source | Observation | Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` `stopForAccountChange`, `resolveInsideTransition`, `activateSwitched` | A live application run is stopped and activated again in one lane turn; an activation with a pending switch writes the marker and starts the new runtime, without an input | The agent switch that keeps the binding ATTACHED | None: proved on a real node with scripted runtimes (`evidence/IMP-01-unspoken-conversation.md`, S1, S6) |
| `agent-execution/services/standalone-in-place-runtime-switch.ts` | Checks and commit for application runs; needs the run stopped. The checks do not compare the launches; `same_launch` is known only at the commit | Reused; the row is compared with `factsOf` before any stop | — |
| `run-history/domain/runtime-selection-rule.ts` `applyRuntimeSelection`; `activateInFreshSession` | Another runtime (native: also a smaller model) commits `hand_over` with a pending switch; another model of the same runtime commits `same_session` with none. Saving the old launch with `same_session` undoes both: the old session goes on. A start that fails before the marker leaves no trace | The way back when the new runtime does not start | — |
| `runtime-handover-notices/services/runtime-handover-notice-builder.ts` | The hand-over names the newest closed journal that holds work, not the last runtime's | Two switches without a message between keep the first agent's work | 959 changes this file: check at the merge |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` `switchModel`, `continueTurn`; run: `evidence/API-20-29-browser-run-2.log` | After `SWITCHED` a single agent's chat disconnects, reads once and never connects by itself; a member's chat stays connected | DS-007 | — |
| `agent-execution/domain/agent-background-task-count.ts`, `codex-thread.ts` `inspectBackgroundTasks`, `agent-run-termination.ts`; run: `evidence/API-31-32-live-codex-run-2.log`; the callers of `tryPrepareAgentRunTerminationIfQuiescent` | Codex counts 0 tasks but answers when asked (5 s limit). The quiet check is shared with idle shutdown, the Settings Save, picks and automatic switches | Asked for waiting switches only, DS-005 | A Codex that does not know the request: read, not run; covered by the minute |
| `run-model-selection-service.ts` `continuationFor`; `activateOnce`; run: `evidence/API-08-unspoken-run-2.log` | On AutoByteus's own runtime an unknown or smaller context size makes a pending switch, which is activated before the question whether anybody spoke | The question moves to `activateOnce`, DS-002 | — |
| `standalone-agent-run-lifecycle-service.ts` `restoreStarted`, `activatePrepared`, `renewLostSession`; `agent-collaboration/execution/backends/configured-agent-activation-planner.ts` `resolvePlan`; `agent-memory/services/agent-conversation-activity-inspector.ts`; run: `evidence/IMP-01-probe-before.json`, `IMP-01-probe-after-trial-fix.json` | A started run nobody has spoken in is always restored; that fails, or is a lost session. A team member asks first and starts plainly; the account case of a single agent too. The base has the fault without any switch (S0) | One rule in `restoreStarted`, for every standalone run | Claude and the other external runtimes: read, not run; the plain start is the one every new run takes |
| `agent-team-execution/services/agent-team-run-manager.ts` `updateSelections`, `team-launch-save.ts` | One member, `mayStop: "idle"`: live and quiet → stopped, saved, used from its next message; live and working → `MEMBERS_RUNNING`, nothing changed; no live Team → stored | One operation for a team's member in every state | — |
| `application-run-observer-service.ts` `attachBinding`, `handleAttached`; 97's `attached()` | Observing a run again stores ATTACHED and clears the error, with no `RUN_STARTED` and no `RUN_TERMINATED`; a reopen does the same | A failed agent is switched like any live one and is ATTACHED again | — |
| 97's `follow-ups.md` FU-002; `application-agent-conversation-service.ts` `ended` | Both samples, and the conversation read, take `FAILED` as ended. The SDK's contract says `ended` is "not live (no connection until it is reopened)"; a live failed run takes a connection and messages, and a reopen returns it as it is | Why a switched agent does not stay FAILED; the read is corrected | — |
| Readers of `ended`, searched | The released chat's `load` (connects unless ended); it keeps the fact and uses it for nothing else. No installed application and no sample reads it. Tests that say it for FAILED: `application-agent-conversation.e2e.test.ts` (CONV-03), `application-agent-conversation-codex-failure.e2e.test.ts` (CONV-C01) | Only the read changes | — |
| `agent-execution/domain/agent-run-termination.ts` `tryPrepareIfQuiescent`; `events/dispatch-processed-agent-run-events.ts` | The quiet check runs in the run's dispatch queue, after the batch that delivered the idle status settled its inputs. An input dispatch that has not returned yet still counts as work | Trigger on the at-rest status, with one retry | A very fast turn may need the retry |
| `orch/stores/application-launch-override-store.ts`, `application-run-binding-store.ts` | Same database; a store already calls another's row helper in its transaction (`deleteLaunchRequestJournalEvents`) | Save and its waiting switches in one transaction | — |
| Application manifests of five known applications | Each lists one agent or team, once | The slot is found by the binding's `executionResourceRef` | See Risks |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` `connect`, `settle`; `agent-chat-model.ts` `apply` | A `TURN_COMPLETED` while no turn runs changes nothing in the chat, makes it read its page again and keeps it connected. With the panel closed the launcher shows its dot | DS-006 without closing anything | — |
| Installed applications' pages (searched); `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.ts` | The installed ones use the ready-made chat. The sample listens itself, and takes such a turn end for its answer's: it would wait for a saved answer | The sample is corrected here | Unknown pages of others: Key Tradeoffs |

## Intended Change

Saving a launch for an application's agent or team, in Configure or by a pick in a chat, records for every existing conversation it reaches the launch that conversation shall switch to. Conversations at rest switch at once; one that works switches when it comes to rest. A live agent counts as switched when its new runtime has started; if it does not start, the agent goes on on its old one. The record is stored, so it outlives a restart.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-009, UC-013. Areas: the ready-made chat's connection after a pick (`@autobyteus/application-frontend-sdk`) and one comment in `@autobyteus/application-sdk-contracts`, released together as SDK 0.7.1; the application's launch configuration and orchestration, the standalone run lifecycle's owner operations and how it starts a run nobody has spoken in (**every** standalone run, not only applications'), the observed-lifecycle event, the application page's event stream and conversation read, Configure on computer and phone, one sample application's page.
- Derived consumers: of a turn end without a turn (DS-006): the ready-made chat (nothing to change), `socratic-tutor-session.ts` (corrected). Of the PUT/DELETE answer: `useApplicationLaunchSetup.ts` only. Of `ObservedRunLifecycleEvent`: `application-run-observer-service.ts` only.
- Deliberately left alone: everything else of the `@autobyteus/application-*` packages; the shared quiet check `tryPrepareIfQuiescent` (DS-005, FU-007); `updateSelection` and its rule that Studio's Settings cannot switch an application's run (`canSwitchRuntime`); Model Routing's automatic switches; `switchMemberRuntime`, the pick's switch of a team member; folders.
- Follow-ups: FU-001, FU-007 to FU-009 (`follow-ups.md`); FU-003 is done here

## Terminology

- **Waiting switch:** the stored launch that one conversation shall switch to. It exists until the conversation runs on it, or a later Save or pick replaces it. Added to `GLOSSARY.md` beside *Conversation*.
- **At rest** (an agent): its status is not `running` and no background task of it runs. For the signal: as far as its runtime reports tasks by itself. For a waiting switch: also as far as the runtime answers when asked (Codex).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Save → override row | Save → override + waiting switches → each conversation's switch → counts | DS-001, DS-002 |
| UC-002 | Changed | As UC-001 | The same, one waiting switch per changed member | DS-001, DS-003 |
| UC-003 | New | — | The waiting switch stays; the agent comes to rest → applied | DS-005 |
| UC-004 | New | — | As UC-001: the conversation's own launch does not matter | DS-001 |
| UC-005 | Changed | DELETE removes the row | As UC-001, to the application's own launch | DS-001 |
| UC-006 | New | — | Refused, or its new runtime does not start → live on its old launch, reason in the answer, the waiting switch stays and is tried before its next input | DS-001, DS-002, DS-005 |
| UC-007 | New | — | Recovery → waiting switches applied | DS-005 |
| UC-008 | Changed | — | As UC-001; a bound run has `startedAt` from its launch, so another runtime is accepted. Its start and the way back: UC-013 | DS-002 |
| UC-009 | Changed | Pick → this conversation | Pick → this conversation → saved as a Save of its slot → the others | DS-004 |
| UC-010, UC-011 | Passing through | — | No launch difference → no waiting switch | DS-001 |
| UC-012 | Preserved | — | Binding stays, or is again, ATTACHED, no event to the backend; page connections stay open and use known messages only | DS-002, DS-006 |
| UC-013 | Changed | Restore → error, or lost session → marker and hand-over | Nothing said → plain start | DS-002 |

## Relevant Supplemental Task Artifacts

`None`

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`, small: the pick ends an application agent's binding (ATTACHED or FAILED) and tells the application so, only because a switch needs a stopped run. With a Save that keeps the binding there would be two ways to switch the same live run.
- Structural triggers: *a second path for one operation*: fires; the pick and the Save share `switchAgent`, and its live case is changed for both. *A second owner of a fact*: ruled out; what a conversation runs on stays the run's, what is wanted stays the slot's launch, and the waiting switch is only the open difference that one Save made.
- Deliberate deviations: `None`
- Root cause classification: `Missing Invariant` (nothing connected a saved launch to the conversations already there)
- Refactor needed now: `Yes`, limited to the live case of `switchAgent`
- Evidence and response: `application-run-binding-continuation-service.ts` `switchAgent`; see DS-002
- Rejected: **no stored record, but "run ≠ Configure → switch" at every occasion.** It would undo Model Routing's switch to a model that still works, bringing the conversation back to the exhausted one, and it would overrule an application that starts an agent on a model of its own. Only a person's Save or pick may move a conversation.
- Rejected: **switch only at the next message.** Agents of a team also start by themselves, and the header would show the old model until then.
- Rejected (DI-01, option B): **the plain start only for an application's runs.** Two rules for one fact, and the known fault stays in every other chat.

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: in the message that reports this design; no answer needed

| Record / Message | Stored Where, Or Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ConversationSwitch` (new) | Application's `platform.sqlite`, table `__autobyteus_conversation_switches`, key (`binding_id`, `member_address`) | `binding_id` | The conversation's binding | The launch save's transaction | Continuation service |
| | | `member_address` TEXT NOT NULL | The team member's place; `''` for an agent's binding | same | same |
| | | `agent_definition_id` TEXT NOT NULL | The agent the Save was for: the leaf's. An update can put another agent at the address (autobyteus-87) | same | same |
| | | `runtime_kind`, `llm_model_identifier` | The launch to switch to | same | same |
| | | `llm_config_json` | Its model settings; NULL: none | same | same |
| | | `saved_at` | When it was saved; a delete names it, so a newer one is never removed by an older attempt | same | same |
| `ApplicationConversationSwitches` (new) | Answer of PUT and DELETE `…/execution-resource-configurations/:slotKey`, beside the view's fields as `conversationSwitches` | `switched` | Number of conversations on the saved launch now because of this Save: a live agent has started on it; a stopped conversation and a team member start on it with their next message | Launch save service | Web Configure |
| | | `waiting` | Number that switch when an agent of theirs has finished | same | same |
| | | `notSwitched[]` `{count, reason}` | Number that could not, by reason (plain text; a failed start's reason through `applicationErrorText`) | same | same |
| `ObservedRunLifecycleEvent.phase` | In process | `AGENT_AT_REST` (new) | One agent of the run stopped working: sent once, on the change from working to at rest, after a `FAILED` of the same status | `ObservedRunLifecycle` | Run observer service |
| `TURN_COMPLETED` on a page's stream (existing) | Page connection | One more occasion | Sent without a turn when the conversation's runtime or model was changed: read the conversation again. Every turn that starts still has exactly one end | The page's subscription | Application pages |

- Identities: a conversation = binding + member. A row is for the agent `agent_definition_id` there. A conversation has at most one waiting switch: a newer Save replaces the row, whichever agent it was for.
- Lifecycle: **created or replaced** in the transaction that writes or removes the override, for each non-ORPHANED binding of the slot's `defaultExecutionResourceRef` and each of the **slot's** leaves whose runtime, model or model settings differ before and after. **Removed** when the run is on that launch (started on it now, or already there), when a pick switched that conversation, when its agent has left an open Team, and with its binding. A pick's own save writes no row for the picked conversation. **Kept** when the agent works, the switch was refused, the new runtime did not start, or its agent has not joined the ended conversation yet.
- Counting: a binding counts once: `notSwitched` if a member was refused, else `waiting` if a member works, else `switched`, which a `joins` counts as too: like any stopped conversation it uses the launch from its next message; a binding on which nothing had to change is not counted.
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
binding_id | member_address | agent_definition_id | runtime_kind | llm_model_identifier | llm_config_json          | saved_at
b-1        | ''             | assistant           | codex_...    | model-b              | NULL                     | 2026-12-26T10:00:00Z
b-2        | /writer        | writer              | claude_...   | model-c              | {"reasoning_effort":"…"} | 2026-12-26T10:00:00Z
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001, 005, 008 | Save, all at rest | Launch before/after, bindings | Override + rows; rows removed when switched | Yes |
| UC-002 | One member changed | Leaves by `memberAddress` | One row per binding for it | Yes |
| UC-003 | One works | Row | Kept, removed at rest | Yes |
| UC-003 | Saved back to the old model while waiting | Row replaced by the old launch; `factsOf` | Run is on it → row removed, nothing stopped | Yes |
| UC-006 | Refused | Row | Kept; the reason is only in the answer | Yes: a stored reason was dropped, nothing reads it |
| UC-007 | Restart | Rows | As UC-003 | Yes |
| UC-007 | The application's update replaces the agent at a waiting member's address, or removes the member | Row, current members, their agents | Team open: another agent or nobody there → row removed, the new agent untouched. Ended: the old agent is there still → its stored launch, row removed | Yes: with the address alone it reached the new agent (SR-012) |
| UC-002 | An update replaced or added a member; an older conversation is ended; then a Save for the team | Row, members, their agents | Row kept (`joins`) and counted; applied after the restore | Yes: with the run as key it reached the agent that leaves (AR-012) |
| UC-009 | Pick while a refused switch is stored | Row | Removed by the pick; its save writes rows for the others only | Yes: "removed by a pick" added |
| UC-006 | New runtime does not start, agent live | Row, the run's launch before | Launch written, then the launch before again; row kept | Yes |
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
| DS-006 | Return-Event | UC-001 to 003, 009, 012 | DS-001, DS-004, DS-005 after a conversation switched | Conversation switched | The open chat reads its page again and stays connected | `ApplicationAgentStreamSubscription` |
| DS-007 | Bounded Local | UC-009, 012 | - | `SWITCHED` in the page's chat | The chat connected again | The ready-made chat (SDK) |

**Area:** the owners in the Ownership Map.

## Primary Execution Spine(s)

- DS-001: `Configure → REST → HostService.upsert/removeApplicationLaunchOverride → LaunchSaveService → LaunchConfigurationService (evaluate before and after) → OverrideStore (one transaction: override + rows) → Continuation.applyWaitingSwitches per binding → DS-002 | DS-003 → counts → answer`
- DS-004: `Chat → HostService.switchConversationModel → Continuation.switchModel → SWITCHED → LaunchSaveService.savePick → as DS-001 from "evaluate"; the pick's answer waits for the transaction, not for the other conversations`
- DS-005: `trigger → Continuation.applyWaitingSwitches(applicationId, bindingId) → binding queue → rows → factsOf: already on it? → DS-002 | DS-003 → row removed or kept`

## Return Or Event Spine(s)

- DS-006: `Continuation.onConversationSwitched → CommunicationService.conversationChanged(applicationId, address) → each OPEN page session of exactly that conversation without an unanswered input → its PausedApplicationAgentStream.conversationChanged() → subscription: no turn of that agent open on it → TURN_COMPLETED with the next sequence number → the chat reads its page`

## Bounded Local / Internal Spines

- DS-002, by the binding's status, in its queue:
  - ATTACHED, FAILED: `check → isTaken (pick only) → lifecycle.switchQuietRunAsOwner` → a binding that is FAILED now is observed again (`attachBinding`, `awaitInitialAttached`), which makes it ATTACHED. No event to the application, no page connection ends. FAILED is read after the switch, so a failure stored meanwhile counts.
  - `switchQuietRunAsOwner`, one lane turn: `quiet stop (a run that is not live needs none) → commit → start → switched`. The start fails: `the launch it had is stored again (same_session) → start → refused, with the reason`.
  - TERMINATED: `commit`; the next message reopens it.
  - TERMINATING: waits.
- DS-003, any status but TERMINATING: `teamExecution.saveMemberLaunch → AgentTeamRunManager.updateSelections({one member, mayStop: "idle", launchSource: settings})`. A stopped Team is not started.

## Spine Narratives (Mandatory)

**DS-001.** `LaunchSaveService.save` gives the configuration service the slot's change and a function that turns "effective launch before, after" into rows. The service evaluates both, validates as today (a Save of Configure; for a pick see DS-004), and writes override and rows in one transaction. It then applies the waiting switches of the reached bindings, at most 4 bindings at once (each may start a runtime), and builds the counts from their results. An unreadable launch before (an invalid saved override) counts as "every leaf changed"; an unusable launch after yields no rows. A failure in one conversation never fails the Save.

**DS-002.** `switchAgent` keeps its checks. The live case no longer ends the binding: it calls one new owner operation of the lifecycle, which answers `not_quiet`, `refused` or `switched`, when the start is known. A message arriving meanwhile waits in the lane and is answered by the runtime the lane turn ends with.

The way back, when the start fails: before its commit the helper reads the launch the run is on (runtime, model, settings, launch source). It stores that launch again through `commitRunRuntimeSwitch` with `same_session`, which serves both kinds of commit: with a pending switch it is the undo, without one a model edit on the same session. It does not validate again: nothing of the new launch was used. Then it starts the run. It goes back only while the stored launch is still the one this attempt committed. The other ends:
- The commit itself failed: the run starts on its old launch, `refused`.
- The start failed after the marker was written (the record could not be stored, moments after it could): also back. The chat keeps the line "Agent runtime changed …" of a change that did not last. Accepted: a disk that fails between two writes.
- The old runtime does not start either, or the run is quarantined (then nothing is stored again): `refused`; the run is down, and its binding ends as for any run that dies; one that was FAILED stays FAILED. The next message tries again and shows the reason.

A stopped conversation (TERMINATED) and a team member start with their next message, as after a pick or a Settings Save today. If the new runtime does not start then, the chat shows the reason; saving or picking another model puts it right (DEC-011).

**DS-002, a run nobody has spoken in (UC-008, UC-013).** Such a run has nothing to resume and nothing to hand over: AutoByteus's own runtime keeps no snapshot before the first message and Codex no session, so a restore fails or counts as a lost session, and a hand-over names a journal without work. So **every** way of starting it again is the plain start, also one with a pending switch: another runtime, or on AutoByteus's own runtime another model whose context size is smaller or not known (CR-006). `activateOnce` decides it in one place, before it chooses between `activateSwitched` and `restoreStarted`, for a run with a `startedAt`. `restoreStarted`'s two checks (token usage, the model is offered) stay before it when nothing is pending; a pending launch was checked when it was saved. It asks `AgentConversationActivityInspector`: `none` → `activatePrepared`, the plain start, which keeps `startedAt`, stores the new session's ID and clears a pending switch in the same commit, as a team member's does (`beginSwitch` without a conversation); no marker, no archive, no hand-over. A start that fails leaves the pending switch stored, so DS-002's way back is unchanged; `present` → the switch or the restore as today; `indeterminate` (damaged history) → also as today, so an unreadable conversation is never taken for an empty one. It is the rule a team member's activation already follows for `none` and `present`. `renewLostSession` then never meets such a run, so its own question for the account case goes.

What counts as conversation: a message, an answer, and an input that gives the agent its work but is shown as a notice. There are two of those: a delegation's work packet, counted today, and Model Routing's request to its router (`MODEL_ROUTER_REQUEST_SENDER_ID`), which the inspector now counts too. Without it a router that had only used its tool would lose its session at the next start. Every other platform notice goes to an agent that has worked before, so none of them is counted (all senders in `system-task-notification-senders.ts` checked).

**DS-004.** Only a `SWITCHED` pick is saved. `savePick` finds the slots whose `defaultExecutionResourceRef` equals the binding's; none: nothing more happens. It takes the slot's saved override, sets runtime, model and settings (for a team in `memberProfiles` for that member, everything else kept) and runs the same save, with one difference: **whether the models can be used now is not checked.** The switch has just accepted the picked model, and for a live agent started it. The other members' and the team's shared models are not what the person chose here; one of them may be down, and that is often why he picks (CR-001). What stays checked: the entry, its package defaults and the shape of the override. `upsertOverride` gets this as an explicit argument, so Configure's Save keeps its check and no caller skips it unnoticed. A member that is still on a model that is down stays so in Configure, which shows it as today. When Configure already shows that launch nothing is saved. The picked conversation is on it already, so its save writes no row for it; a `REFUSED` pick, a runtime that did not start included, is not saved. A failing save is logged; the pick itself stands.

**DS-005.** Four triggers, one operation:
1. *At rest:* the observer service tells `AGENT_AT_REST` as `onAgentAtRest(applicationId, bindingId)`. `ObservedRunLifecycle` gets `agentActivity(agentRunId, status, backgroundTasksRunning)`: an agent works while its status is `running` or a background task runs; it emits `AGENT_AT_REST` when an agent that worked no longer does. Both reporters call it with each status, and with the first snapshots, as the last step of handling that status. So a single agent's `FAILED` is stored before the attempt reads the binding, and a run that was stopped or started again without work gives no signal: a switch that fails after the stop can't start itself again and again. A conversation that still waits and gets no such signal is asked again: see *Codex* below.
2. *Before an input:* `sendRunInput`, in its one queue operation: authorize, `Continuation.beforeInput(applicationId, bindingId)` (for a caller already in the queue), post. The binding is open before and after it, so the message is always taken. If it could not switch, the message goes to the old model.
3. *Before a reopen or a Continue:* `reopen` and `continueTurn` apply the rows first, read the binding again, then go on as today. A TERMINATED one is committed, then restored, so a conversation whose old runtime is gone can still be opened; ATTACHED and FAILED are switched live.
4. *Start, and return after an update:* `applyAllWaitingSwitches` for the application's rows, not waited for. Its two callers start it, not `resumeApplication` itself: `resumeStartupApplication` after `resumeApplication`, and `ApplicationReentryService.recoverParticipants` after `takeUpOpenConversationsAgain`, so no switch of this trigger starts a run between that operation's two passes. Of an application that was stopped for its update the rows are committed on the ended conversations; nothing starts.

*Whose switch it is.* A row is for one agent at one place: `member_address` with `agent_definition_id`, which is how autobyteus-87 tells members apart; the same pair keeps, or gets back, its run. For a Team binding an attempt takes the binding read inside the queue, its current member at that address, and that member's `agentDefinitionId` from `factsOf` (already read for the comparison):
- *The same agent:* as described.
- *Another agent there, or nobody, and the binding is TERMINATED:* the row is **kept**, outcome `joins`. A stopped Team follows its definition only when it is restored, so the agent the Save is for has not joined yet. Nothing of the present member is changed.
- *The same, and the binding is ATTACHED or FAILED:* the Team follows its definition already, so the agent has left: the row is removed, nothing is switched or counted.

A `reopen` or `continueTurn` whose first attempt answered `joins` tries the rows once more after the restore, when the binding's new members are stored, before the binding is answered or the turn goes on. So the agent that joins is on the saved launch before anybody gives it work; nobody has spoken in it, so it starts plainly. If that switch is refused, the agent works on the launch it joined with, the reason is logged, and the next input tries again (UC-006). An agent's binding has one agent for good; its row is not checked.

A switch while another trigger runs is impossible: all pass the binding's queue. Attempts read the rows inside the queue and remove by `saved_at`. Before any stop an attempt compares the row with `conversationRuns.factsOf`, runtime, model and settings (no settings and empty settings are the same): equal → the row is removed, nothing else happens. The same reading gives the switch's `from`. The observer service does not wait for the attempt, so an attempt may observe the run again. Disposal clears the follow-up timers.

*Codex, and every wait without a signal (CR-005).* Codex tells of no background command, so its run looks at rest while one runs. Two additions, both only for waiting switches:
- **Ask before the switch.** For a conversation whose run is live, an attempt asks `conversationRuns.backgroundWorkOf(run)` → `running | none | unknown`, after the comparison with `factsOf` and before the switch, for an agent and a team member alike. It finds the live run by its ID, an agent's or a member's alike, through `Pick<AgentRunManager, "getActiveRun">`, a new input of `createApplicationConversationRuns` that `createApplicationRunAccess` passes; no live run → `none`. The execution scope's narrowed `conversationRuns` passes the question on. It uses `AgentRun.inspectBackgroundTasks()` and answers from a `snapshot` view only: a task with status `running` → `running`; an answer without one → `none`; no answer (`unavailable`) → `unknown`, but `inactive` → `none`. A runtime that reports by itself, and one that can't be asked, answer `none` here: the quiet check of the stop counts the first, and the second is as today. `running` and `unknown` → the switch waits, nothing is stopped.
- **Ask again.** After any attempt, whoever made it (Save, at rest, input, reopen, start), the binding's rows are tried again after 2 s (the interval at which the busy-run recorder asks) when a conversation of it waits for one of two reasons: **its own background command**, the answer `running` or `unknown`, whether or not another member of the team works, because no signal will come; or its quiet check said no while the binding does no turn. A member that waits for its own turn while the binding works needs no timer: its rest is the signal. So the waiting outcome says which of the two it is. One timer per binding; it ends when neither reason holds any more, or at disposal. It replaces the single retry after 1 s and also covers a dispatch that has not returned yet. Only `waiting` is repeated; `refused` waits for the next input as before, so a runtime that does not start is not started over and over. If the answer has been `unknown` for a whole minute of these attempts, it counts as `none`.

Why not in the shared quiet check: idle shutdown, the Settings Save, a pick and the automatic switch after a usage limit use it too. With Codex counted there, an automatic switch away from an exhausted Codex would not happen while a command runs. That is a decision of its own (FU-007).

**DS-006.** After a conversation switched, its open pages are told with an event every released chat understands: a turn end. It reads the stored page, the new model and the "Agent runtime changed" row included, and stays connected, so it also shows turns it did not start. Nothing is closed, so no connection made after the switch can be hurt.
- The subscription builds the event as its others, with its own sequence, but past the one-end-per-turn filter, which would drop it after a failed turn. It remembers whose turn is open on this stream (`TURN_STARTED` without an end; `ERROR` is an end) and tells nothing then: that turn's end does it.
- The session tells nothing while an input of its page is unanswered: the turn it starts will end.
- Only connections with exactly the conversation's address: a page that follows a whole team is not told.
- Backends are not told.

`onConversationSwitched` is told last, after a FAILED binding is observed again, so the page reads ATTACHED.

A chat opened after the failure is connected too: the conversation read answers `ended` only for a binding that takes no message until it is reopened (TERMINATING, TERMINATED, ORPHANED), no longer for FAILED. If the failed run's program is gone, the connection is refused as today and the chat stays as it is.

A chat whose conversation had been stopped, or whose failed agent's program was gone when it was opened, has no connection; it shows the new model when it is opened again or with its next message (DEC-010).

**DS-007.** *A pick in a single agent's chat (CR-004, DEC-015).* `Chat.switchModel → SWITCHED → disconnect → settle (reads the page) → the page says not ended → connect`. The rule in the chat: **a conversation that is not ended has a connection.** Both handlers, the pick and the Continue, end with it: no connection and `ended` false → `connect()`, whose catch-up reads the page again. Its failure shows nothing, as after a load.
- The disconnect stays: on an AutoByteus from before this ticket a pick ends the run; the page then reads `ended`, and the chat waits for the next message as today. So one chat serves both, without asking for a version.
- Not in `settle` itself: `onClose` calls it, and a refused connection would then connect again without end.
- No contract changes: a fix release, 0.7.1; it also carries autobyteus-87's additions (`applicationMemberOfRun`, `formerMembers`), which are merged and not published. The release owner sets the number by `RELEASE.md`. `switchModel`'s comment in the contracts is corrected in it (FU-003): on this AutoByteus the binding stays attached and the choice is saved in Configure; on an older one it is ended, so reopening and subscribing again stays right for both.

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
- After: one more owner operation: quiet stop, commit, start, and the way back, in one lane turn. The steps are in the helper; the service (498 lines) only opens the lane

ObservedRunLifecycle (from autobyteus-97, modified)
- After: also decides when one agent of the run came to rest (`agentActivity`)
- Holds in addition: which of its agents work, background tasks included

agent-run-lifecycle-observer.ts, team-run-lifecycle-observer.ts (as autobyteus-97 leaves them, modified)
- After: pass each status on to `agentActivity`, last

ApplicationRunObserverService (existing, modified)
- After: tells `onAgentAtRest`

ApplicationAgentStreamSubscription (existing, modified)
- After: also tells its page that the conversation changed, unless a turn of it is open
- Holds in addition: whose turn is open on this stream

ApplicationAgentCommunicationService / Session (existing, modified)
- After: finds the open pages of a conversation; the session holds it back while an input is unanswered

useApplicationLaunchSetup.ts (web; existing, modified)
- After: builds the message from the counts for Save and Reset, on computer and phone
```

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why | Must Not Own |
| --- | --- | --- | --- |
| `ApplicationOrchestrationHostService` | Launch save and continuation services | Ready and availability checks | Which conversations, any row |
| `PausedApplicationAgentStream.conversationChanged` | The subscription | The session's only handle to its stream | Whether to tell |
| Execution scope (`switchQuietRunInPlace`, `saveMemberLaunch`) | Lifecycle service, Team run manager | The platform's one port to runs; admission; maps the Team result to `switched / unchanged / working / refused` | Quiet rules |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| `same_launch` | DS-002 | Continuation service | A stopped run's refusal with this code means "already on it", as the comparison before: the row is removed, nothing is counted |
| Logging | All | — | One warning per failed attempt with binding and reason; no model settings |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Existing Holder | Decision |
| --- | --- | --- | --- |
| Switch an agent in place | `agent-execution/services` | `StandaloneInPlaceRuntimeSwitch` | Reuse |
| Replace a bound run without an end | same | `stopForAccountChange`, `resolveInsideTransition` | Extend: same lane pattern |
| Save one team member | `agent-team-execution/services` | `updateSelections` | Reuse |
| One operation per conversation | `orch/services` | `ApplicationBindingOperationQueue` | Reuse |
| Is an agent at rest, for the signal | `agent-collaboration/running` `delegatedRunStatusOf`; 97's `ObservedRunLifecycle` | `ObservedRunLifecycle` | Extend. `delegatedRunStatusOf` counts `initializing` as running, which would make each restart a signal, and 97 keeps the class free of execution code. The quiet check of the run or Team still decides every switch |
| What a run does in the background, asked | `agent-execution/services/busy-runs.ts` `inspectBackgroundWork`; `AgentRun.inspectBackgroundTasks` | `AgentRun.inspectBackgroundTasks` | Use the run's own question. `inspectBackgroundWork` is made for many runs at a shutdown, with one time limit for all, and answers `unknown` for runtimes that report by themselves; here those must be `none`, or a Claude agent would wait a minute. Codex's own read has its 5 s limit |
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
| Recovery service, reentry service | `Pick<Continuation, "applyAllWaitingSwitches">` | DS-005 | Allowed |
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
| `Continuation.applyWaitingSwitches(applicationId, bindingId)` → per member `switched \| already \| waiting \| joins \| refused(reason)` | Apply | binding | Yes / Yes |
| `agentExecution.switchQuietRunInPlace(input)` → `{kind:"not_quiet"} \| refused \| already_switched \| {kind:"switched"}`, when the start is known | Agent run of an open binding | run ID in `InPlaceRuntimeSwitchInput` | Yes / Yes |
| `conversationRuns.backgroundWorkOf(run)` → `running \| none \| unknown` | What a runtime says only when asked | `ApplicationConversationRun` | Yes / Yes |
| `teamExecution.saveMemberLaunch(teamRunId, memberAddress, launch)` | One member | Team run + member | Yes / Yes |

`updateSelections` results: `UPDATED` → switched; `UNCHANGED` → already; `MEMBERS_RUNNING`, `RUN_ACTIVE` → waiting; all others → refused with `message`.

## Target Subsystem / Folder / File Mapping

| Path | Change | What Changes |
| --- | --- | --- |
| `orch/services/application-launch-save-service.ts` | Add | See Ownership Map |
| `orch/stores/application-conversation-switch-store.ts` | Add | Table, list, remove, row helpers |
| `orch/stores/application-launch-override-store.ts` | Modify | Upsert and remove take the rows, same transaction |
| `orch/stores/application-run-binding-store.ts` | Modify | `deleteBinding` removes the rows |
| `application-platform/launch-configuration/application-launch-configuration-service.ts` | Modify | Launch before and after; answers view and reached bindings; the model check is an explicit argument of `upsertOverride`, off only for a pick |
| `orch/services/application-run-binding-continuation-service.ts` | Modify | `applyWaitingSwitches`, `beforeInput`, `applyAllWaitingSwitches`, `onConversationSwitched`; live `switchAgent`; reopen and Continue apply first; a pick removes its row |
| `agent-execution/runtime/application-conversation-runs.ts`, `application-run-access.ts`, `application-platform/execution/application-execution-scope{,-contracts}.ts` | Modify | `backgroundWorkOf(run)`, its input `getActiveRun`, passed on by the scope |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` and its test; `autobyteus-application-sdk-contracts/src/index.ts` (comment) | Modify | DS-007 |
| `orch/services/application-orchestration-host-service.ts` | Modify | Delegates save and reset; saves a `SWITCHED` pick; applies before input |
| `orch/services/application-run-observer-service.ts` | Modify | `onAgentAtRest` |
| `orch/services/application-orchestration-recovery-service.ts`, `application-reentry-service.ts` | Modify | Each starts the waiting switches where DS-005 says; `resumeApplication` does not |
| `runtime-management/domain/observed-run-lifecycle{,-event}.ts`, `agent-execution/services/agent-run-lifecycle-observer.ts`, `agent-team-execution/services/team-run-lifecycle-observer.ts` | Modify, as autobyteus-97 leaves them | `AGENT_AT_REST`, also when a background task ends. `team-run-service.ts` is not touched |
| `agent-execution/services/switch-quiet-run-as-owner.ts` | Add | The lane steps |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `agent-execution/runtime/application-run-access.ts` | Modify | The operation and its narrowed access (`updateSelections` for teams). `activateOnce`: a run nobody has spoken in starts plainly, with or without a pending switch, which `activatePrepared` then clears; `renewLostSession` loses its question for the account case |
| `agent-memory/services/agent-conversation-activity-inspector.ts` | Modify | A runtime request to the Model Router counts as conversation; its comment names both inputs and the rule |
| `application-platform/execution/application-execution-scope{,-contracts}.ts` | Modify | The two ports |
| `application-agent-communication/services/application-agent-communication-{service,session}.ts`, `application-agent-streaming/services/application-agent-{stream-subscription,streaming-service}.ts` | Modify | `conversationChanged` |
| `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.ts` and its test | Modify | A turn end without a `TURN_STARTED` before it changes nothing. Not its `livePhase`: that is `streaming` as soon as a message is claimed |
| `application-agent-communication/services/application-agent-conversation-service.ts` | Modify | `ended` not for FAILED |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | Composition |
| `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts`, `index.ts` | Add, modify | The contract |
| `autobyteus-web/composables/useApplicationLaunchSetup.ts` | Modify | Message from the counts; a failure is not shown in the success color; also for the phone's `saveAll` |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`, `components/mobile/applications/MobileApplicationConfigure.vue` | Modify | The phone shows the message at its agent or team; comments |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | Modify | REQ-005's sentence; REQ-006's texts |
| `GLOSSARY.md` | Modify | *Conversation* (a pick is saved in Configure), *Waiting switch*, *Agent runtime switch* (an application's agent) |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `autobyteus-web/docs/applications.md`, `docs/custom-application-development.md` | Modify | The rule; the pick no longer ends an agent's binding; "Turn ends": `TURN_COMPLETED` can come without a turn, read the conversation again; `ended` not for a failed run (both also in `application_communication_model.md`) |

Texts of REQ-006 (Chinese likewise, singular and plural): "{n} conversations switched." · "{n} conversations switch when their agent has finished." · "{n} conversations could not switch: {reason}. They are tried again with their next message." They follow "Saved." or "Defaults restored."

## Derived Layering

`N/A`: existing layers.

## Legacy Removal Policy And Removal Plan (Mandatory)

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| Ending an ATTACHED or FAILED agent binding in `switchAgent`, and its tests' expectation of `RUN_TERMINATED` | One way to switch a live run | `switchQuietRunInPlace` |
| `renewLostSession`'s question whether anything was said (account case only) | Asked earlier, for every reason | `activateOnce` |
| The meaning of autobyteus-86's sentence, and its tests' expectations | Untrue now | REQ-005 |
| Comments and docs that say Configure never reaches existing conversations, or a pick never changes Configure | Untrue now | The new rule |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision |
| --- | --- | --- |
| A new page event "model changed" | The header at once in every case | Rejected here: chats built with today's SDK refuse unknown messages. FU-001 |
| Closing the page's connection, so that the chat reads again (SR-002, SR-003) | A known reason | Rejected: the released chat then no longer shows turns it did not start (AR-004) |
| The old pick path as a fallback | 844's tests | Rejected |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| Before an input | One queue operation: authorize, `beforeInput`, post | A second queue operation, between which the binding can change |
| Failed attempt | Row stays, message goes on | Throwing out of `sendRunInput` or the Save |

## Change / Refactor Sequence

Take `origin/personal` with autobyteus-97 in it as the base when it is merged. Steps 1 to 3 do not need it and may start before; step 4 and the FAILED tests start only on the merged 97. This branch does not take 97's unmerged branch, and is not merged before it.

1. Contract file, table, store helpers, diff and rows in the configuration service (unit tests).
2. `switchQuietRunAsOwner` and `switchAgent`'s live case; prove early, on a real node with scripted runtimes, that a bound run nobody has spoken in switches without an input and stays ATTACHED, to another runtime and to another model of the same one; then a new runtime, and another model of the same one, that do not start: live on the old one, with the old launch stored. Done: it showed DI-01; `evidence/IMP-01-trial-fix.patch` is the fix (16 of 16 checks), taken over with its tests.
3. `saveMemberLaunch`, `applyWaitingSwitches`, Save and Reset with counts.
4. With autobyteus-97 merged: `AGENT_AT_REST`; reopen, input, recovery; the FAILED cases.
5. `savePick`; `conversationChanged`, the sample.
6. Web, texts, glossary, docs.
7. After API/E2E round 1: DS-002's one place for a run nobody has spoken in; DS-005's question and repetition; DS-007 with the version step left to the release (`RELEASE.md`).
8. With autobyteus-87 merged: the row's agent and `joins`, the two callers of the start trigger, the merge checks (Guidance).

## Key Tradeoffs

- A Save and a pick answer when the new runtimes have started: some seconds, for many live conversations longer (four at once), so that Configure and the chat say truly what happened. Configure shows "Saving…" meanwhile. As long as the reason stands, each message to a conversation that could not switch tries it first and waits that long.
- Each live agent at rest gets a new runtime process at the Save, not at its next message: its binding must stay live.
- A turn end without a turn stretches a public event. It is the only one that makes the released chat read again and stay connected. A page that listens itself and takes every turn end for its own answer's can be confused; of the known applications only the sample does so, and it is corrected. FU-001 replaces it with an event of its own.
- A live agent's switch leaves nothing pending, so autobyteus-844's re-edit of a pending pick no longer applies to it: two switches that each start a new session give two rows without a message between, and one taken back does not return to the old session: the next message carries the hand-over. A change within the same session writes no row, as today (DEC-014, `evidence/IMP-02-pick-taken-back.md`). A stopped conversation and a team member keep the re-edit.
- A stopped conversation's open chat shows the new model only with its next message or when it is opened again (FU-001).

- A Codex command that never ends, such as a development server, holds a waiting switch until it is stopped, as a background task of Claude does. The messages go to the old model meanwhile, and Configure says that the conversation waits.
- An application that is not rebuilt with SDK 0.7.1 keeps the gap after a pick in its chat (DEC-015).

## Risks

- **The plain start of a run nobody has spoken in reaches every standalone run.** What could go wrong is a run that did hold a conversation and is taken for empty. Every user message, answer and work packet is recorded, archived journals are read too, and damage keeps the restore. A new kind of input that gives an agent its work as a notice must be added to the inspector; its comment says so.
- **A new member of an application's team starts on its agent's own default or the run's first launch, not on what Configure shows** (87's rule for members that join). That holds for a Save made before it joined; one made after the update reaches it (DS-005, `joins`). FU-010.
- **A live team changes its members in the milliseconds before the binding is told:** an attempt in that moment could name an address that has just got another agent. Accepted: it needs an edit of a shared team at the instant a switch is applied, and the member's model can be saved again.
- **959 (merged, in this branch)** changed the hand-over notice, the wake after a restart and `conversation-account.ts`. API/E2E repeats AC-001, AC-007 and the A → B → C hand-over.
- **Two slots with the same agent:** no known application has this. A Save on either reaches all its conversations; a pick is saved in both. The last one counts.
- **Two Saves of one slot at the same moment** (two windows): the last write wins; the difference of the earlier may name a leaf too many, which costs one check.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 live, ended, FAILED binding | `Fixed` | SR-003 ended a FAILED one: the open chat then read its page before the commit and kept the old model, and a retry before an input refused that input (AR-001). It is switched live and attached again |
| UC-001 a turn the page did not start, after the Save | `Fixed` | The closed connection hid it (AR-004): a turn end instead of a close |
| UC-001 failed agent, program gone (97) | `Pass` | Nothing to stop: committed, started, attached again |
| UC-003 the working agent fails (97) | `Fixed` | At rest told before FAILED could leave FAILED behind: at rest is told last, and FAILED is read after the switch |
| UC-003 saved back to the old model while it waits | `Fixed` | It was stopped and started for nothing (AR-003): compared first |
| UC-003 a team member fails, another works (97) | `Pass` | The binding's status plays no part for a Team; the failed member switches at its own rest |
| UC-006 commit fails after the stop | `Fixed` | The restart's own statuses would have been "at rest" again, an endless restart: only the change from working counts |
| UC-002 one member works | `Fixed` | No signal for one member: `AGENT_AT_REST` |
| UC-003 a background task holds the agent | `Fixed` | The signal is judged with background tasks, so it comes when the last one ends |
| UC-003 user stops the working agent | `Pass` | Ended; applied at reopen |
| UC-004, UC-005 | `Pass` | |
| UC-006 refused at the Save, new message | `Pass` | Tried; then answered by the new model, or by the old one if refused again. Also on a failed agent |
| UC-006 new runtime not signed in or not starting | `Fixed` | It was counted as switched and the conversation was down (AR-002): the answer waits for the start, with the way back |
| UC-006 another model of the same runtime does not start | `Fixed` | No pending switch, so nothing went back (AR-002, round 2): the launch is read before the commit |
| UC-001 application opened after the failure, then the Save | `Fixed` | The read called the live failed run ended, so the chat had no connection (AR-006) |
| UC-006 old runtime gone, conversation ended | `Fixed` | Applied before the restore |
| UC-007 | `Pass` | A run woken by the restart works first, then switches |
| UC-007 the application is updated while a switch waits (87): running → stopped first | `Pass` | Ended conversations, rows committed after the return; the next message is on the saved model |
| UC-007 the same, its program off, conversations open and at rest (87) | `Fixed` | The trigger in `resumeApplication` could start a run between the two passes: started after them |
| UC-002, UC-007 the update gives the waiting member's address to another agent, or removes it (87) | `Fixed` | The row named only the address and would have reached the new agent, or stayed for a later one: it names the agent too |
| UC-002 an update replaced W by X and added Y; an older conversation is ended; Save for the team; message, or Continue | `Fixed` | The Save reached W, said "switched", and X answered on its default (AR-012): the rows wait for X and Y and are applied after the restore, before the message or the turn |
| UC-002 the same, the Team cannot follow the new version | `Pass` | It opens with W: another agent in an open Team, row removed; W keeps its model |
| UC-001 a failed Team binding is attached again (87) | `Pass` | `MEMBERS` comes before `ATTACHED`; each event reads the stored binding, so the members stay |
| UC-009 pick in the chat, then the application gives work, or Configure saves another model | `Fixed` | The chat had closed its own connection (CR-004): it connects again. Released chat: stated exception. New chat on an older AutoByteus: the page reads ended, as today |
| UC-003 Codex command outlives the turn: Save during it; it ends; AutoByteus restarts during it; a message during it | `Fixed` | The Save ended it (CR-005): asked, waits, asked again every 2 s. Restart: the run is not live, applied at the start. Message: old model, then at rest, asked again |
| UC-003 in a team: A's Codex command runs, A has handed over to B, who works; Save for A; the command ends while B still works | `Fixed` | The repetition stopped while the binding worked, and Codex gives no signal (AR-010): A's own command decides, so A switches within 2 s and answers B's next message on the new model |
| UC-003 Codex does not answer; the task list has a changed form | `Pass` | Waits a minute, then as today |
| UC-008 another model of AutoByteus's own runtime; another runtime | `Fixed` | A pending switch went past the plain start (CR-006): decided before both |
| UC-008, UC-013 | `Fixed` | The proof of step 2 failed (DI-01): the way back ended in a dead conversation (AutoByteus's own runtime), a model change in a lost-session line (Codex). A plain start; proved with the trial fix |
| UC-013 damaged history; delegated run before its first answer; spoken, then switched, then nothing said | `Pass` | Restore as today; the work packet counts; the closed journal counts |
| UC-013 the Model Router answered a request with its tool only, then a restart | `Fixed` | It read as empty and would have lost its session (AR-008): its request counts |
| UC-009 pick, "Switch and continue", team member, refused | `Pass` | Continue follows in the queue as today |
| UC-009 two picks, or a pick taken back, no message between | `Fixed` | The change from 844 was not named (DI-02): accepted, DEC-014 |
| UC-009 pick for a team member while another member's, or the shared, model is down | `Fixed` | The save checked every model and was refused; only the log said so (CR-001): a pick's save checks none. The other conversations' switch checks the changed member only (`planTeamLaunchSave`), so they follow |
| UC-009 pick, message at once | `Fixed` | The new connection could be closed (AR-005): nothing is closed |
| UC-012 page with an unanswered input | `Pass` | Not told; its turn's end makes the page read |
| UC-012 page that listens itself (the sample) | `Fixed` | It would wait for an answer that does not come: corrected |
| Overlap, dependencies, inventory | `Pass` | |

## Guidance For Implementation

- Reproduction to start from: `tickets/done/app-agent-model-change-86/probes/configure-existing-conversation.mjs` (agent) and `api-e2e-team-conversation.mjs` (team): real node, web and Chrome, invented application, scripted runtimes, no account. Their "existing conversation keeps its model" must turn into "switches".
- The repetition: a team with A waiting for its command while B works (tried again), with A waiting for its own turn while the binding works (no timer), a single agent, and the end of the timer. On the built server the team case with a scripted Codex.
- `activatePrepared` must drop the pending field from its target; the comparison after the commit fails otherwise.
- Fixtures: a scripted Codex app server that does not answer `thread/backgroundTerminals/list` makes every Codex switch wait a minute; let the scripted ones answer it, empty or with a running terminal. A test of a pending switch on an empty memory folder needs one `user` record.
- `docs/design/codex_raw_event_mapping.md` says that the view does not change idle work policy: still true, name the waiting switch as its reader. `GLOSSARY.md`, *Busy run* and *Background task running*: "Codex always counts 0" stays true for the status.
- SDK tests: the chat after a pick on a page that reads `ended: false` (connects) and `ended: true` (does not); after a Continue that is refused behind a switch. The compatibility table gets its row with the release.
- Unit tests for the signal: turn ends; background task outlives the turn; failure, then rest, in this order (single agent); two members, one at rest; a stop and a start without work give no signal. A Save on a failed agent (its chat open: header and row without a reload) and on a team with a failed member: both answer on the new model, the binding ATTACHED again, the backend told no `RUN_TERMINATED`.
- After a Save the open chat still shows a turn that the backend starts. A new runtime that does not start: Configure names it, the old one answers, a pick of it is not saved.
- Unit tests of `standalone-agent-run-lifecycle-service.test.ts` that restore a run from an empty folder: give the fixture one `user` record; do not weaken the rule for them. New tests: `none` (own runtime, external runtime, another account) starts plainly, keeps `startedAt`, writes no marker; `indeterminate` is restored; a lost session with a conversation is renewed as before.
- Inspector tests, beside those of the work packet: a runtime request with tool records and no text is `present`; other notices still `none`. `docs/modules/agent_memory.md` names what counts.
- `application-agent-conversation-switch.e2e.test.ts` SW-04, SW-06, SW-07: expect DEC-014. Keep one case of a stopped conversation, or a member, whose pick is taken back without a trace. `application_orchestration.md` names both.
- `savePick` with the **real** configuration service, a team and a model server that is off: one member picked; both picked one after the other; the shared default on it too. Each time Configure holds the pick and the other conversation gets its waiting switch. Configure's own Save is still refused then. One of these on the built server (AC-012).
- One type for a conversation's launch: the SDK's `ApplicationAgentModelChoice`; `ConversationLaunch` and `ApplicationMemberLaunch` go (CR-002).
- Docs of the rule: `docs/modules/run_history.md` (session renewal), `docs/modules/agent_runtimes.md` (its last sentence on accounts), `GLOSSARY.md`, *Session renewal*. `run_history.md` also says "an application run never has a pending switch": untrue, correct it.
- Merge of autobyteus-87 (`802029f87b`): both split the continuation service's reopen and idle end. Keep 87's `bringBack`, `endRun` and `endAsIdle`, which `takeUpOpenConversationsAgain` uses, and this ticket's `requireSwitchedBinding` in front of a reopen; one copy of each step. `AGENT_AT_REST` joins 87's `ObservedRunLifecyclePhase`; `MEMBERS` stays a variant of its own. The composition builds the continuation service once, before recovery and reentry.
- Tests of it: another agent at the row's address, and nobody there: open Team → removed; ended → kept, counted as switched; in both `saveMemberLaunch` is not called for it and the others are switched. Reopen, and Continue, after a kept row: applied after the restore and before the turn, once. A removed member that comes back. The order after an update: no switch before `takeUpOpenConversationsAgain` has resolved; at the start of AutoByteus as before. On the built server (AC-018, AC-019), from 87's update tests.
- The probe `probes/implementation-switch-at-save.mjs` stays as the ticket's proof of AC-016.
- `application-orchestration-host-service.ts` has 493 lines: it only delegates.
- Test data and instances on the HDD, never the user's running AutoByteus. No private application's name anywhere.
- Never write a run's or an override's settings to a log.
