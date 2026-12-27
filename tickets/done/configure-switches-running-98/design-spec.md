# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-017` (SR-017 answers ARCH-REV-014: the end of a run whose start fails, and a refused message's reason; SR-016: the platform's standard switch and nothing beside it: no way back, no stored switch; SR-015 answers ARCH-REV-012; SR-014: the user's change of DEC-001, a Save stops a working agent; builds on autobyteus-87 and autobyteus-97)
- Approved requirements baseline: `requirements-doc.md`, SR-016; the user, 2026-12-26 (DEC-002, DEC-003 and the pick saved in Configure) and 2026-12-27 (DEC-001, DEC-011, DEC-016); DEC-004 to DEC-021 otherwise by the Solution Designer within that direction
- Behavior-defining supplements: `None`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `tickets/in-progress/configure-switches-running-98/investigation-notes.md`
- Authorities read, 2026-12-26: `references/design-principles.md`; `DESIGN.md`; `docs/design-cases.md` cases 42, 53, 58; `autobyteus-server-ts/docs/design/data_migration_guideline.md` sections 1 to 4
- Project documents created or changed here: `autobyteus-server-ts/docs/design/runtime_switch.md` (new, asked for by the user), its link in `DESIGN.md` and in `docs/design/README.md`; `docs/design-cases.md` case 89
- Conflicts with project principles: `None`

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

**Builds on autobyteus-97** (merged, and in this branch). This design takes these results of it as given:

- `ObservedRunLifecycle` (`runtime-management/domain/observed-run-lifecycle.ts`) is the only place that builds an `ObservedRunLifecycleEvent`; both reporters use it. The team's reporter is `agent-team-execution/services/team-run-lifecycle-observer.ts`, no longer in `TeamRunService`.
- The report goes on after `FAILED`; a failed run that works again is `ATTACHED` again. `FAILED` says what happened last, not that the run ended.
- For a single agent `FAILED` is told while its status `error` is handled; a failed run whose program is gone stays `FAILED`.

**Builds on autobyteus-87** (merged, `origin/personal` `802029f87b`; its `design-spec.md`, Risks). What it changes for this design:

- An application's Team run follows its definition: at a restore, and live. A member that left, or whose address has another agent now, is a **former member**; the new agent has a run of its own; a member that returns with the same agent gets its old run back (`team-membership-change.ts`). The binding's `members` are the current ones, told as `MEMBERS` before the first `ATTACHED` and after each change. So an address does not name one conversation for good. An **ended** conversation still has the members from before an update, in its binding and in its stored Team, until it is restored (`followStored`, then `MEMBERS`).

**What changes in what is built (`342f52c95c`; SR-014 to SR-016).** This design is the standard of `docs/design/runtime_switch.md`: stop, update, hand over. A Save stops a working agent and sets it to work again on the new launch, as an account change does. When the new runtime does not start, nothing goes back. A Save applies to each conversation once: there is no stored switch, no waiting and no retry. The Removal Plan lists what goes. History: `solution-revision-record.md`.

## Current-State Read

- Save and Reset (`api/rest/application-execution-resources.ts`) reach `ApplicationLaunchConfigurationService.upsertOverride` / `removeOverride`. They write the slot's row in the application's `platform.sqlite` and answer the new view. Nothing reads the existing bindings.
- A pick in a chat reaches `ApplicationOrchestrationHostService.switchConversationModel` → `ApplicationRunBindingContinuationService.switchModel`, in the binding's operation queue. For an agent it **ends** a live binding as idle (TERMINATED, the application is told `RUN_TERMINATED`) and commits on the stopped run. For a team it switches the member in the live Team, and starts an ended Team for it. Configure is not written.
- An application's bound agent run must stay live: when its `AgentRun` is inactive and no lane turn brings another, the observer reports `TERMINATED` (`agent-run-lifecycle-observer.ts`, `checkEnd`). An account change already replaces such a run inside one lane turn; observer and streams follow the run ID (`stopForAccountChange`).
- A member's launch can be saved in a stopped Team without starting it, and in a live one when that member is quiet: `AgentTeamRunManager.updateSelections`, the Settings Save's owner.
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
| `agent-execution/services/standalone-in-place-runtime-switch.ts` | Checks and commit for application runs; needs the run stopped. The checks do not compare the launches; `same_launch` is known only at the commit | Reused; the saved launch is compared with `factsOf` before any stop | — |
| `run-history/domain/runtime-selection-rule.ts` `applyRuntimeSelection`; `activateInFreshSession` | Another runtime (native: also a smaller model) commits `hand_over` with a pending switch; another model of the same runtime commits `same_session` with none. Saving the old launch with `same_session` undoes both: the old session goes on. A start that fails before the marker leaves no trace | A conversation whose new runtime does not start can be saved or picked onto any launch again | — |
| `runtime-handover-notices/services/runtime-handover-notice-builder.ts` | The hand-over names the newest closed journal that holds work, not the last runtime's | Two switches without a message between keep the first agent's work | 959 changes this file: check at the merge |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` `switchModel`, `continueTurn`; run: `evidence/API-20-29-browser-run-2.log` | After `SWITCHED` a single agent's chat disconnects, reads once and never connects by itself; a member's chat stays connected | DS-007 | — |
| `agent-execution/domain/agent-background-task-count.ts`, `codex-thread.ts` `inspectBackgroundTasks`, `agent-run-termination.ts`; run: `evidence/API-31-32-live-codex-run-2.log`; the callers of `tryPrepareAgentRunTerminationIfQuiescent` | Codex counts 0 tasks but answers when asked (5 s limit). The quiet check is shared with idle shutdown, the Settings Save, picks and automatic switches | A Save asks before it stops (`workOf`, DS-002), so that the agent is told | A Codex that gives no answer counts as at rest |
| `restart-resume/runtime-account-restart.ts`, `account-change-notice.ts`; `agent-execution/services/busy-runs.ts`; `agent-run-manager.ts` `stopForAccountChange` | After an account change a working run (`busyStatusOf`, or Codex asked for at most 1 s) is interrupted (10 s at most), released, started and told to go on by a SYSTEM notice; idle ones are not woken. An application's own runs are left out of the continuing | The same steps and words for a Save | — |
| `agent-team-execution/services/team-launch-save.ts`, `mayStop: "all"`; `change-run-selection.ts` | The platform's "stop working and save": checks first, then interrupts, releases, saves; answers whom it interrupted. In a live Team only the changed members are stopped | A member's stop | — |
| `runtime-handover-notices/…-notice-builder.ts`; `standalone-agent-run-lifecycle-service.ts` | The hand-over rides in front of the run's **next input**, of a notice too. Without an input a stopped agent stays silent. It says that an interrupted step was cut off and that background tasks may have been stopped. A same-session change has no hand-over | A notice is needed, DS-002 | — |
| `configured-agent-execution-handle.ts` `postMessage`, `startForInput` | A notice to a stopped member starts it; a start that fails answers `accepted: false` with the reason | A member's failed start is known, DS-003 | — |
| `application-agent-conversation-mapper.ts` `toNotice` | An application's chat shows the hand-over and the continue notices of two senders; others are left out | A sender of its own needs no SDK change | The live stream: to be tested |
| `run-model-selection-service.ts` `continuationFor`; `activateOnce`; run: `evidence/API-08-unspoken-run-2.log` | On AutoByteus's own runtime an unknown or smaller context size makes a pending switch, which is activated before the question whether anybody spoke | The question moves to `activateOnce`, DS-002 | — |
| `standalone-agent-run-lifecycle-service.ts` `restoreStarted`, `activatePrepared`, `renewLostSession`; `agent-collaboration/execution/backends/configured-agent-activation-planner.ts` `resolvePlan`; `agent-memory/services/agent-conversation-activity-inspector.ts`; run: `evidence/IMP-01-probe-before.json`, `IMP-01-probe-after-trial-fix.json` | A started run nobody has spoken in is always restored; that fails, or is a lost session. A team member asks first and starts plainly; the account case of a single agent too. The base has the fault without any switch (S0) | One rule in `restoreStarted`, for every standalone run | Claude and the other external runtimes: read, not run; the plain start is the one every new run takes |
| `agent-team-execution/services/agent-team-run-manager.ts` `updateSelections`, `team-launch-save.ts` | One member, `mayStop: "idle"`: live and quiet → stopped, saved, used from its next message; live and working → `MEMBERS_RUNNING`, nothing changed; no live Team → stored | One operation for a team's member in every state | — |
| `application-run-observer-service.ts` `attachBinding`, `handleAttached`; 97's `attached()` | Observing a run again stores ATTACHED and clears the error, with no `RUN_STARTED` and no `RUN_TERMINATED`; a reopen does the same | A failed agent is switched like any live one and is ATTACHED again | — |
| 97's `follow-ups.md` FU-002; `application-agent-conversation-service.ts` `ended` | Both samples, and the conversation read, take `FAILED` as ended. The SDK's contract says `ended` is "not live (no connection until it is reopened)"; a live failed run takes a connection and messages, and a reopen returns it as it is | Why a switched agent does not stay FAILED; the read is corrected | — |
| Readers of `ended`, searched | The released chat's `load` (connects unless ended); it keeps the fact and uses it for nothing else. No installed application and no sample reads it. Tests that say it for FAILED: `application-agent-conversation.e2e.test.ts` (CONV-03), `application-agent-conversation-codex-failure.e2e.test.ts` (CONV-C01) | Only the read changes | — |
| `agent-execution/domain/agent-run-termination.ts` `tryPrepareIfQuiescent`; `events/dispatch-processed-agent-run-events.ts` | The quiet check runs in the run's dispatch queue, after the batch that delivered the idle status settled its inputs. An input dispatch that has not returned yet still counts as work | A pick stops through it | — |
| Application manifests of five known applications | Each lists one agent or team, once | The slot is found by the binding's `executionResourceRef` | See Risks |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` `connect`, `settle`; `agent-chat-model.ts` `apply` | A `TURN_COMPLETED` while no turn runs changes nothing in the chat, makes it read its page again and keeps it connected. With the panel closed the launcher shows its dot | DS-006 without closing anything | — |
| Installed applications' pages (searched); `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.ts` | The installed ones use the ready-made chat. The sample listens itself, and takes such a turn end for its answer's: it would wait for a saved answer | The sample is corrected here | Unknown pages of others: Key Tradeoffs |

## Intended Change

Saving a launch for an application's agent or team, in Configure or by a pick in a chat, switches every existing conversation it reaches, at once. An agent that works is stopped, switched and told to go on; the hand-over message comes with that notice. The Save's answer waits for the start of a live agent's new runtime. If it does not start, the conversation stays on the new launch and the answer says so.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-009, UC-013. Areas: the ready-made chat's connection after a pick (`@autobyteus/application-frontend-sdk`) and one comment in `@autobyteus/application-sdk-contracts`, released together as SDK 0.7.1; the application's launch configuration and orchestration, the standalone run lifecycle's owner operations and how it starts a run nobody has spoken in (**every** standalone run, not only applications'), the stop of one team member (`releaseRuntimeForUserStop`, which gets the time limit; it is also the person's Stop of a member and "stop working and save" in the main app: they no longer hang on a program that does not answer, and are otherwise as before), the application page's event stream and conversation read, Configure on computer and phone, one sample application's page.
- Derived consumers: of a turn end without a turn (DS-006): the ready-made chat (nothing to change), `socratic-tutor-session.ts` (corrected). Of the PUT/DELETE answer: `useApplicationLaunchSetup.ts` only. The new notice: agent memory records it; the main app's notice row labels it; the application chat's mapper leaves it out.
- Deliberately left alone: everything else of the `@autobyteus/application-*` packages; the shared quiet check `tryPrepareIfQuiescent` (FU-007); the hand-over message; `observed-run-lifecycle*.ts` and both lifecycle observers (as on `origin/personal` again); a pick in the chat of a working agent (`WORKING`); `updateSelection` and its rule that Studio's Settings cannot switch an application's run (`canSwitchRuntime`); Model Routing's automatic switches; `switchMemberRuntime`, the pick's switch of a team member; folders.
- Follow-ups: FU-001, FU-007 to FU-012 (`follow-ups.md`); FU-003 is done here

## Terminology

- **Works** (an agent): `busyStatusOf` says busy (its status is `initializing` or `running`, or a background task of it runs), or, asked for at most a second, its runtime names a running background task (Codex). The platform's own measure for an account change.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Save → override row | Save → override → each conversation's switch → counts | DS-001, DS-002 |
| UC-002 | Changed | As UC-001 | The same, one switch per changed member | DS-001, DS-003 |
| UC-003 | New | — | As UC-001; the working agent is stopped at once, switched, and told to go on | DS-001, DS-002, DS-003 |
| UC-004 | New | — | As UC-001: the conversation's own launch does not matter | DS-001 |
| UC-005 | Changed | DELETE removes the row | As UC-001, to the application's own launch | DS-001 |
| UC-006 | New | — | Refused, or not saved → on its old launch, reason in the answer. Saved but not started → on the new launch, reason in the answer | DS-001, DS-002, DS-003 |
| UC-007 | Withdrawn | — | — | — |
| UC-008 | Changed | — | As UC-001; a bound run has `startedAt` from its launch, so another runtime is accepted. Its start: UC-013 | DS-002 |
| UC-009 | Changed | Pick → this conversation | Pick → this conversation → saved as a Save of its slot → the others | DS-004 |
| UC-010, UC-011 | Passing through | — | No launch difference → nothing is switched | DS-001 |
| UC-012 | Preserved | — | Binding stays, or is again, ATTACHED, no event to the backend; page connections stay open and use known messages only | DS-002, DS-006 |
| UC-013 | Changed | Restore → error, or lost session → marker and hand-over | Nothing said → plain start | DS-002 |

## Relevant Supplemental Task Artifacts

`None`

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`, small: the pick ends an application agent's binding (ATTACHED or FAILED) and tells the application so, only because a switch needs a stopped run. With a Save that keeps the binding there would be two ways to switch the same live run.
- Structural triggers: *a second path for one operation*: fires; the pick and the Save share `switchAgent`, and its live case is changed for both. *A second owner of a fact*: ruled out; what a conversation runs on stays the run's, what is wanted stays the slot's launch.
- Deliberate deviations: `None`
- Root cause classification: `Missing Invariant` (nothing connected a saved launch to the conversations already there)
- Refactor needed now: `Yes`, limited to the live case of `switchAgent`
- Evidence and response: `application-run-binding-continuation-service.ts` `switchAgent`; see DS-002
- Rejected: **a stored switch per conversation, tried again until it is done** (SR-002 to SR-015): needed only while a Save waited for working agents; the platform has nothing like it (DEC-021).
- Rejected: **"run ≠ Configure → switch" at every occasion.** It would undo Model Routing's switch to a model that still works, bringing the conversation back to the exhausted one, and it would overrule an application that starts an agent on a model of its own. Only a person's Save or pick may move a conversation.
- Rejected: **switch only at the next message.** Agents of a team also start by themselves, and the header would show the old model until then.
- Rejected (DI-01, option B): **the plain start only for an application's runs.** Two rules for one fact, and the known fault stays in every other chat.

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: in the message that reports this design; no answer needed

| Record / Message | Stored Where, Or Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationConversationSwitches` (new) | Answer of PUT and DELETE `…/execution-resource-configurations/:slotKey`, beside the view's fields as `conversationSwitches` | `switched` | Number of conversations on the saved launch now because of this Save: a live agent has started on it; a stopped conversation and a team member start on it with their next message | Launch save service | Web Configure |
| | | `notStarted[]` `{count, reason}` | Number that are on the saved launch, but whose new runtime did not start, by reason (plain text, through `applicationErrorText`) | same | same |
| | | `notSwitched[]` `{count, reason}` | Number that could not, by reason (plain text) | same | same |
| Notice to a stopped agent (new) | The agent's input, and its raw traces | `sender_id` `system.runtime_change`, SYSTEM, shown as a notice, one `message_id` | "You were stopped for a change and now continue", see DS-002. Tells the agent; recorded with its sender | The switch | The agent; agent memory. An application's chat leaves it out |
| `TURN_COMPLETED` on a page's stream (existing) | Page connection | One more occasion | Sent without a turn when the conversation's runtime or model was changed: read the conversation again. Every turn that starts still has exactly one end | The page's subscription | Application pages |

- Identities: a conversation = binding + member (`memberAddress` with the agent there, `agentDefinitionId`).
- Counting: a binding counts once: `notSwitched` if a member was refused, else `notStarted` if a new runtime did not start, else `switched`; a binding on which nothing had to change is not counted.
- `ApplicationConversationSwitches` is in `@autobyteus/agent-presentation-contracts` (server and web both use it; no published SDK depends on it). `GET` is unchanged.

Examples:

```json
// PUT answer, three conversations, one of them was working
{ "applicationId": "…", "slots": ["…"], "readiness": {}, "defaultWorkspaceRootPath": "…",
  "conversationSwitches": { "switched": 3, "notStarted": [], "notSwitched": [] } }
// one refused
{ "conversationSwitches": { "switched": 1, "notStarted": [],
  "notSwitched": [{ "count": 1, "reason": "model-b can't run now: its runtime does not offer it" }] } }
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001, 005, 008 | Save, all at rest | Launch before and after, bindings | Override; each run's launch | Yes |
| UC-002 | One member changed | Leaves by `memberAddress`, the member's agent | That member's launch in each binding | Yes |
| UC-003 | One works | The live run | As above; the notice | Yes |
| UC-006 | Refused; not started | The switch's answer | The reason is only in the answer (not started: again with the next message) | Yes: nothing else reads it |
| UC-009 | Pick | Slot's override | Override with the pick; the other conversations' launches | Yes |
| UC-010 | Folder only | No leaf differs | Nothing | Yes |

- Checks run against existing data: none needed; no stored shape changes.

## Persisted Data / State Transition Decision (Mandatory)

- Decision: `Directly Usable — No Migration`. No new record and no changed shape: overrides and run launches are written as today. Conversations that already differ from Configure stay so until a Save or pick (DEC-006).
- The table `__autobyteus_conversation_switches` of SR-002 to SR-015 was never released; it exists in test data only.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 004 to 006, 010 | - | Save or Reset in Configure | Counts in Configure | `ApplicationLaunchSaveService` |
| DS-002 | Bounded Local | UC-001, 003, 006, 008, 009, 012 | DS-001, DS-004 at the conversation's switch, agent | One agent conversation's switch | The run on the new launch, at work again if it worked | `ApplicationRunBindingContinuationService` |
| DS-003 | Bounded Local | UC-002, 003 | DS-001 at the conversation's switch, team | One member's switch | The member's launch saved | same |
| DS-004 | Primary End-to-End | UC-009 | - | Pick in the chat | Configure and the other conversations | Host service, then `ApplicationLaunchSaveService` |
| DS-005 | Withdrawn (SR-016) | | | | | |
| DS-006 | Return-Event | UC-001 to 003, 009, 012 | DS-001, DS-004 after a conversation switched | Conversation switched | The open chat reads its page again and stays connected | `ApplicationAgentStreamSubscription` |
| DS-007 | Bounded Local | UC-009, 012 | - | `SWITCHED` in the page's chat | The chat connected again | The ready-made chat (SDK) |

**Area:** the owners in the Ownership Map.

## Primary Execution Spine(s)

- DS-001: `Configure → REST → HostService.upsert/removeApplicationLaunchOverride → LaunchSaveService → LaunchConfigurationService (evaluate before and after) → OverrideStore → Continuation.switchToSaved(…) per reached binding → DS-002 | DS-003 → counts → answer`
- DS-004: `Chat → HostService.switchConversationModel → Continuation.switchModel → SWITCHED → LaunchSaveService.savePick → as DS-001 from "evaluate"; the pick's answer waits for the stored override, not for the other conversations`

## Return Or Event Spine(s)

- DS-006: `Continuation.onConversationSwitched → CommunicationService.conversationChanged(applicationId, address) → each OPEN page session of exactly that conversation without an unanswered input → its PausedApplicationAgentStream.conversationChanged() → subscription: no turn of that agent open on it → TURN_COMPLETED with the next sequence number → the chat reads its page`

## Bounded Local / Internal Spines

- DS-002, DS-003, first, for a Save, in the binding's queue: `read the launch Configure gives this agent or member now → factsOf the run → the same: nothing to do → else switch`.
- DS-002, by the binding's status, in its queue:
  - ATTACHED, FAILED: `check → isTaken (pick only) → works? (Save only) → lifecycle.switchBoundRunAsOwner(…, mayStop)` → a binding that is FAILED now, its new runtime started, is observed again (`attachBinding`, `awaitInitialAttached`), which makes it ATTACHED. No event to the application, no page connection ends. FAILED is read after the switch, so a failure stored meanwhile counts. A run that the switch leaves down (`notStarted`): its binding is **ended here**, see *When something fails*.
  - after it, for an agent that worked: `told (onConversationSwitched) → notice posted`.
  - `switchBoundRunAsOwner`, one lane turn: `stop ("idle": only a quiet run, else not_quiet; "all": interrupt, 10 s at most, then release; a run that is not live needs none) → commit → start → switched`. A commit that fails or changes nothing after a stop: start again on the launch it has. Whichever start fails is answered as `notStarted: reason`; nothing is written again.
  - TERMINATED: `commit`; the next message reopens it.
  - TERMINATING: `refused`, "its run is ending".
- DS-003, any status but TERMINATING: `works? (Save only) → teamExecution.saveMemberLaunch(…, mayStop) → AgentTeamRunManager.updateSelections({one member, mayStop, launchSource: settings}) → for a member that worked: told → notice posted, which starts it`. A stopped Team is not started.

## Spine Narratives (Mandatory)

**DS-001.** `LaunchSaveService.save` gives the configuration service the slot's change. That service evaluates the effective launch before and after, validates as today (a Save of Configure; for a pick see DS-004), stores the override, and answers the view and both launches. The save service takes each non-ORPHANED binding of the slot's `defaultExecutionResourceRef` and the slot's leaves whose runtime, model or model settings differ before and after; an unreadable launch before (an invalid saved override) counts as "every leaf changed", an unusable launch after switches nothing. For each such binding it calls `Continuation.switchToSaved`, at most 4 at once (each may start a runtime), and builds the counts from the outcomes. One conversation's failure never fails the Save.

*What a conversation is switched to* is read inside its queue, through a function that `switchToSaved` is given: the launch Configure gives that leaf **then**. So with a second Save, or a pick, during the first, the last choice counts everywhere. It is compared with `conversationRuns.factsOf` before anything is stopped, runtime, model and settings (no settings and empty settings are the same); equal → `already`. The same reading gives the switch's `from`.

*Which member:* the binding's current member at the leaf's address, if its `agentDefinitionId` (from `factsOf`) is the leaf's. Another agent there, or nobody: `already`. That is an ended conversation from before an update of the application; the member that joins at its next opening gets its launch by autobyteus-87's rule (FU-010).

**DS-002.** `switchAgent` keeps its checks. The live case no longer ends the binding: it calls one new owner operation of the lifecycle, which answers `not_quiet` (only with "idle"), `refused` or `switched`, when the start is known, and whether it interrupted the run. A message arriving meanwhile waits in the lane and is answered by the runtime the lane turn ends with.

**When something fails (DEC-011).** There is no way back to the old launch.
- *Refused by the checks:* nothing was stopped. `refused`.
- *The commit fails after the stop:* nothing was saved, so the run is started again on the launch it still has; `refused`. A run that worked gets the notice. If that start fails too, the outcome stays `refused` with the commit's reason, and the binding is ended as below, without a notice.
- *The new runtime does not start,* agent or member: the launch stays saved, outcome `switched` with `notStarted: reason`. The run is down. No notice. A member's Team lives on, so its binding stays open; an agent's binding is ended (next point). The next message tries the start and shows the reason if it fails again; a pending switch and the hand-over stay for the start that succeeds. Saving or picking another launch, the old one included, commits on the stopped run (`re_edit`; the old one is the undo).
- *An agent's binding whose run the switch leaves down is ended by the continuation service, in the same queue operation* (AR-017): whenever `switchBoundRunInPlace` answers `notStarted`, for a Save and for a pick, ATTACHED or FAILED. Otherwise nobody ends a FAILED one (`checkEnd` leaves a failed run alone), and a chat can bring back only a TERMINATED conversation, so it could not be used any more. On `origin/personal` the pick ends the binding first. Order: detach the observer (the end is told once) → the terminal transition, `TERMINATED`, reason `runtime_terminated`, `endedWhileWorking` = the result's `interrupted` → `onConversationSwitched`. The next message or Continue reopens it, tries the start and shows the reason (`RUN_NOT_RESTORED`). A failure of this step is logged and does not change the outcome. Not ended this way: a run that could not be **stopped** (it is still live), and a run that was down before a switch that was refused.
- *A quarantined run:* as today, `refused`, before anything is written.
- *A pick whose runtime does not start* answers `SWITCHED` and is saved in Configure: as on `origin/personal`, whose pick starts nothing. "Switch and continue" then shows the reason from its Continue, which reopens the ended conversation.
- *How the reason reaches the chat* (AR-018). A reopen carries it already. A message over an open connection (a team member's always) lost it: `application-agent-communication-session.ts` `deliverInput` answered `INPUT_REJECTED` with one fixed text. It now puts the failure's text into that `message`, through `applicationFailureText` as for `RUN_NOT_RESTORED`, at most 500 characters; an empty text keeps the fixed one. The code and the frame stay, so the released chat shows it without an update.

**DS-002 and DS-003, an agent that works (UC-003).** Only a Save, or a pick's save for the other conversations, passes `mayStop: "all"`. It is the platform's way after an account change:
1. *Checks first,* as built (`checkRuntimeSwitch`, `planTeamLaunchSave`): a switch that would be refused stops nothing.
2. *Did it work?* `conversationRuns.workOf(run)` → `null | {interruptedTurn}` just before the stop, for an agent and a member alike, by the live run's ID: `busyStatusOf(run)`; not busy → `inspectBackgroundWork([run], 1 s)`, `running` counts, no answer does not. `interruptedTurn`: the status was `initializing` or `running`. The stop itself also says whether it interrupted the run (`interrupted`; an agent: its status was `initializing` or `running` when the stop began; a member: it is in `stopped.interruptedAddresses`). That word counts **only when `workOf` answered `null`**: a turn began in between, so `interruptedTurn` is true. When `workOf` answered, its `interruptedTurn` stands, because the Team's list also names a member that has only a background task (AR-013).
3. *Stop, commit, start.* An agent: `AgentRunManager`'s stop for an account change, under a neutral name (`interruptAndRelease`) that both callers use. A member: `updateSelections` with "all", which stops this member only, through `releaseRuntimeForUserStop`. That one waited for the interrupt without a limit, so a program that does not answer would have held the Save, the conversation's queue and the Team for good (AR-014). It now takes the two steps its handle already has in `stopForAccountChange`: the manager's interrupt with its limit, then its own release. *How long a stop takes:* 10 s at most for the interrupt; Claude, Grok Build and Antigravity are then ended. Codex's program serves other runs and is not ended: its release waits up to 10 s more, then the run counts as not stopped (autobyteus-498).
4. *Go on.* For one that worked, `conversationRuns.continueStopped(run, {interruptedTurn})` posts the notice through the existing `postNoticeTo`, inside the binding's queue operation, so before any person's message. One at rest gets none.

The notice (`agent-execution/input/runtime-change-notice.ts`), its last two sentences shared with the account change's text, one copy:

```text
[Platform notice — agent runtime or model change]

You were stopped because your agent runtime or model was being changed, and now continue.
Your previous turn did not finish; check the results of any tool calls that were running before you repeat them.   (only if interruptedTurn)
If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.
```

It is also true when the change was not saved after the stop. After a switch to another runtime the hand-over message, unchanged, comes in front of it; within the same runtime (another model or setting) the session goes on and this is all the agent is told. Not `buildContinueNotice`: it is shown as "Continued after an error", and says nothing of background tasks, which an agent whose session goes on would then wait for.

When its new launch is not saved, a stopped agent still goes on, on the launch it has:
- *An agent's commit fails, or answers `already_switched`:* started again, notice.
- *A member's save fails after its stop* (`STOP_FAILED`, a failed write, with `interruptedAddresses`): notice, `refused`.

When it is saved but does not start, it stays stopped, see *When something fails*. A member's failed start is known from the notice that was not accepted: `switched`, `notStarted` with that reason; its Team reports the failed start as FAILED, as with any.
When the stop itself failed: `refused`; the run is as after an account change that could not stop it (Risks).

`onConversationSwitched` is told **before** the notice, also when the runtime did not start. So the open chat reads the new model at once, and not only when the continued work ends, which can take hours: no turn is open on its stream at that moment (DS-006).

A message that a runtime had accepted but not started (Antigravity, DeepSeek Harness, sent during the turn) is dropped by the stop, as by every Stop (DEC-020, FU-012).

A stopped conversation (TERMINATED) and a team member at rest start with their next message, as after a pick or a Settings Save today. If the new runtime does not start then, the chat shows the reason, and saving or picking another model puts it right: the same rule.

**DS-002, a run nobody has spoken in (UC-008, UC-013).** Such a run has nothing to resume and nothing to hand over: AutoByteus's own runtime keeps no snapshot before the first message and Codex no session, so a restore fails or counts as a lost session, and a hand-over names a journal without work. So **every** way of starting it again is the plain start, also one with a pending switch: another runtime, or on AutoByteus's own runtime another model whose context size is smaller or not known (CR-006). `activateOnce` decides it in one place, before it chooses between `activateSwitched` and `restoreStarted`, for a run with a `startedAt`. `restoreStarted`'s two checks (token usage, the model is offered) stay before it when nothing is pending; a pending launch was checked when it was saved. It asks `AgentConversationActivityInspector`: `none` → `activatePrepared`, the plain start, which keeps `startedAt`, stores the new session's ID and clears a pending switch in the same commit, as a team member's does (`beginSwitch` without a conversation); no marker, no archive, no hand-over. A start that fails leaves the pending switch stored, for the next try or for another choice; `present` → the switch or the restore as today; `indeterminate` (damaged history) → also as today, so an unreadable conversation is never taken for an empty one. It is the rule a team member's activation already follows for `none` and `present`. `renewLostSession` then never meets such a run, so its own question for the account case goes.

What counts as conversation: a message, an answer, and an input that gives the agent its work but is shown as a notice. There are two of those: a delegation's work packet, counted today, and Model Routing's request to its router (`MODEL_ROUTER_REQUEST_SENDER_ID`), which the inspector now counts too. Without it a router that had only used its tool would lose its session at the next start. Every other platform notice goes to an agent that has worked before, so none of them is counted (all senders in `system-task-notification-senders.ts` checked).

**DS-004.** Only a `SWITCHED` pick is saved. `savePick` finds the slots whose `defaultExecutionResourceRef` equals the binding's; none: nothing more happens. It takes the slot's saved override, sets runtime, model and settings (for a team in `memberProfiles` for that member, everything else kept) and runs the same save, with one difference: **whether the models can be used now is not checked.** The switch has just accepted the picked model, and for a live agent started it. The other members' and the team's shared models are not what the person chose here; one of them may be down, and that is often why he picks (CR-001). What stays checked: the entry, its package defaults and the shape of the override. `upsertOverride` gets this as an explicit argument, so Configure's Save keeps its check and no caller skips it unnoticed. A member that is still on a model that is down stays so in Configure, which shows it as today. When Configure already shows that launch nothing is saved. The picked conversation is reached like the others and is `already` on it; a `REFUSED` pick is not saved. A failing save is logged; the pick itself stands.

**DS-005** (a stored switch and its triggers) is withdrawn: DEC-021.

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
- Starts: each reached conversation's switch after a save
- Used by: host service (DS-001, DS-004)
- Does not own: validation and the override's effect (launch configuration service); how and when a conversation switches (continuation service)

ApplicationRunBindingContinuationService (existing, modified)
- Now: decides reopen, idle shutdown, a pick's switch, continue
- After: also switches a conversation to the saved launch and sets an agent it stopped to work again. Tells onConversationSwitched
- Does not own: whether an agent works (the run); the notice's words (runtime-change-notice.ts)

ApplicationLaunchConfigurationService (existing, modified)
- After: upsert/remove also evaluate the launch before, and answer both

StandaloneAgentRunLifecycleService (existing, modified) + switch-bound-run-as-owner.ts (helper, its steps; built as switch-quiet-run-as-owner.ts)
- After: one more owner operation: stop (quiet or at once), commit and start, in one lane turn. The steps are in the helper; the service (498 lines) only opens the lane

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
| `ApplicationOrchestrationHostService` | Launch save and continuation services | Ready and availability checks | Which conversations |
| `PausedApplicationAgentStream.conversationChanged` | The subscription | The session's only handle to its stream | Whether to tell |
| Execution scope (`switchBoundRunInPlace`, `saveMemberLaunch`) | Lifecycle service, Team run manager | The platform's one port to runs; admission; maps the Team result to `switched / unchanged / working / refused`, with `interrupted` | Stop rules |

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| `same_launch` | DS-002 | Continuation service | A stopped run's refusal with this code means "already on it", as the comparison before: `already` |
| Logging | All | — | One warning per failed attempt with binding and reason; no model settings |

## Existing Capability / Subsystem Reuse Check

| Need | Places Searched | Existing Holder | Decision |
| --- | --- | --- | --- |
| Switch an agent in place | `agent-execution/services` | `StandaloneInPlaceRuntimeSwitch` | Reuse |
| Replace a bound run without an end | same | `stopForAccountChange`, `resolveInsideTransition` | Extend: same lane pattern |
| Save one team member | `agent-team-execution/services` | `updateSelections` | Reuse |
| One operation per conversation | `orch/services` | `ApplicationBindingOperationQueue` | Reuse |
| Stop a working run and set it to work again | `restart-resume/runtime-account-restart.ts`, `RunWaker`, `AccountChangeNotices`; `updateSelections` "all" | The account change's stop, the Team's "stop working and save" | Reuse the stops, the measure and the words. Not `RunWaker`: it finds runs by their collaboration root, which an application's agent run has not, and starts many at once |
| Does a run work | `agent-execution/services/busy-runs.ts` | `busyStatusOf`, `inspectBackgroundWork` | Reuse both, as the account change does |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? |
| --- | --- | --- | --- |
| The notice's sender | `RUNTIME_CHANGE_NOTICE_SENDER_ID`, `system.runtime_change` | Yes | Beside `ACCOUNT_CHANGE_NOTICE_SENDER_ID` |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | How a live application agent switches | pick (`endAsIdle`), Save | One owner | `switchAgent` | The pick keeps the binding too |
| 1 | Saving a slot | Configure, pick | One owner | `ApplicationLaunchSaveService` | — |
| 1 | A member's switch | `switchMemberRuntime` (pick), `updateSelections` (Save) | Separate owners | The pick must refuse when the member left the launch the person saw or its failed turn was taken; a Save has neither condition. They already are the product's two owners | — |
| 1 | What a stopped agent is told | hand-over message, account change notice, runtime change notice | Separate owners, shared sentences | The hand-over introduces a new agent to the work; the notices say why it was stopped. The two sentences both notices need are in one function | — |
| 2 | Nothing new | | | | |

## Ownership Boundaries And Encapsulation

| Boundary | Encapsulates | Callers | Forbidden |
| --- | --- | --- | --- |
| `Continuation.switchToSaved` | Queue, comparison, both switches, the notice | Launch save service | A second way to switch a bound conversation |
| `LaunchSaveService` | Diff, reached conversations, counts | Host | A caller of the configuration service's writes beside it |
| `switchBoundRunAsOwner` | Lane, stop, commit, restart | Execution scope | `prepareIdleShutdown` + `switchRuntimeInPlace` for an ATTACHED binding |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| Host service | Launch save service | DS-001, DS-004 | Allowed |
| Launch save service | Launch configuration service, binding store, continuation service | DS-001 | Allowed |
| Continuation, configuration service | Launch save service | — | Forbidden |
| Continuation service | Communication service | — | Forbidden: it only tells `onConversationSwitched`; the composition connects them |

All collaborators come by constructor from `create-application-orchestration-services.ts`. Connected after construction, as `onWorkingChanged` is today: `onConversationSwitched`, with one listener, unsubscribed at disposal. No new import cycle.

| Contract | Owner | Files That Import It | Spine |
| --- | --- | --- | --- |
| `ApplicationConversationSwitches` | `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts` | Launch save service, `useApplicationLaunchSetup.ts` | DS-001 |

## Interface Boundary Mapping And Check

| Interface | Responsibility | Identity | Singular / Explicit |
| --- | --- | --- | --- |
| `LaunchSaveService.save(applicationId, slotKey, override \| null)` | Save or Reset | slot | Yes / Yes |
| `LaunchSaveService.savePick(applicationId, {bindingId, memberAddress}, launch)` | A pick into Configure | conversation | Yes / Yes |
| `Continuation.switchToSaved(applicationId, bindingId, memberAddresses, launchNow(memberAddress))` → per member `switched(notStarted: reason \| null) \| already \| refused(reason)` | A binding's conversations onto the saved launch; stops what works | binding + member addresses | Yes / Yes |
| `agentExecution.switchBoundRunInPlace(input, mayStop)` → `{kind:"not_quiet"} \| refused \| already_switched \| switched`, the last three with `interrupted` and `notStarted: {reason, keyProblem?} \| null` (why the run it stopped, or was to start, is down: on the new launch, or on the old one after a commit that failed), when the start is known | Agent run of an open binding | run ID in `InPlaceRuntimeSwitchInput` | Yes / Yes |
| `conversationRuns.workOf(run)` → `null \| {interruptedTurn}` | Does the live run work; no live run → `null` | `ApplicationConversationRun` | Yes / Yes |
| `conversationRuns.continueStopped(run, {interruptedTurn})` → `{accepted} \| {accepted:false, reason, keyProblem?}` | The notice to it | same | Yes / Yes |
| `teamExecution.saveMemberLaunch(teamRunId, memberAddress, launch, mayStop)` | One member | Team run + member | Yes / Yes |

`updateSelections` results, for a Save: `UPDATED` → switched; `UNCHANGED` → already; all others → refused with `message` (`RUN_ACTIVE` comes only from a Team that is just starting or stopping).

`switchBoundRunInPlace` `already_switched` (something else, such as Model Routing, changed the stored launch between the reading and the commit): `refused`, "its model was changed at the same moment", with the notice if the run was stopped at work. `not_quiet` comes for a pick only → `WORKING`.

## Target Subsystem / Folder / File Mapping

| Path | Change | What Changes |
| --- | --- | --- |
| `orch/services/application-launch-save-service.ts` | Add | See Ownership Map |
| `orch/stores/application-conversation-switch-store.ts`, `orch/services/application-waiting-switch-follow-up.ts`, their tests | Remove (built) | DEC-021 |
| `orch/stores/application-launch-override-store.ts`, `application-run-binding-store.ts`, `orch/services/application-orchestration-recovery-service.ts`, `application-reentry-service.ts`, `application-run-observer-service.ts` | Restore | As on `origin/personal` |
| `application-platform/launch-configuration/application-launch-configuration-service.ts` | Modify | Launch before and after, in the answer; the model check is an explicit argument of `upsertOverride`, off only for a pick |
| `orch/services/application-run-binding-continuation-service.ts` | Modify | `switchToSaved`, `onConversationSwitched`; live `switchAgent`; the end of a binding whose run the switch leaves down; reopen and Continue as on `origin/personal` |
| `orch/services/application-saved-launch-switches.ts` (built as `application-waiting-switches.ts`) | Rename, modify | One conversation's switch for a Save, for the continuation service: compare, works, stop, notice, `notStarted`. No rows. `domain/conversation-switch.ts` keeps its two comparisons only |
| `agent-execution/runtime/application-conversation-runs.ts`, `application-run-access.ts`, `application-platform/execution/application-execution-scope{,-contracts}.ts` | Modify | `workOf` instead of `backgroundWorkOf`; `continueStopped`; its input `getActiveRun`, passed on by the scope |
| `agent-execution/input/runtime-change-notice.ts` | Add | The notice; `stoppedWorkLines({interruptedTurn})`, which `restart-resume/account-change-notice.ts` uses too, its text unchanged |
| `agent-execution/domain/system-task-notification-senders.ts`, `agent-memory/services/runtime-memory-event-accumulator.ts` | Modify | The sender, recorded |
| `autobyteus-web/components/conversation/segments/SystemTaskNotificationSegment.vue`, its catalog keys and test; `GLOSSARY.md` | Modify | The sender beside the account change's, wherever that one is named; label "Agent runtime or model changed" ("智能体运行时或模型已更改") |
| `agent-execution/services/agent-run-manager.ts` | Modify | `interruptAndRelease`, the body of `stopForAccountChange`, which goes; its callers use the new name; likewise `interruptForAccountChange` → `interruptWithLimit` |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` and its test | Modify | `releaseRuntimeForUserStop`: the interrupt with the limit |
| `agent-execution/turn-failures/turn-failure-records.ts` and its test | Modify | The new sender among those whose notice continues a failed turn, beside the account change's: an agent whose turn failed while its background task runs goes on by this notice, so that failure reads "continued". `docs/modules/run_events.md` names it in the same list |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` and its test; `autobyteus-application-sdk-contracts/src/index.ts` (comment) | Modify | DS-007 |
| `orch/services/application-orchestration-host-service.ts` | Modify | Delegates save and reset; saves a `SWITCHED` pick |
| `runtime-management/domain/observed-run-lifecycle{,-event}.ts`, `agent-execution/services/agent-run-lifecycle-observer.ts`, `agent-team-execution/services/team-run-lifecycle-observer.ts`, their tests | Restore | As on `origin/personal`: no `AGENT_AT_REST`, no `agentActivity` |
| `agent-execution/services/switch-bound-run-as-owner.ts` | Rename (built as `switch-quiet-run-as-owner.ts`), modify | The lane steps; `mayStop`; `interrupted`; without `goBack`, `isSameLaunch` and the reading of the launch before |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `agent-execution/runtime/application-run-access.ts` | Modify | The operation and its narrowed access (`updateSelections` for teams). `activateOnce`: a run nobody has spoken in starts plainly, with or without a pending switch, which `activatePrepared` then clears; `renewLostSession` loses its question for the account case |
| `agent-memory/services/agent-conversation-activity-inspector.ts` | Modify | A runtime request to the Model Router counts as conversation; its comment names both inputs and the rule |
| `application-platform/execution/application-execution-scope{,-contracts}.ts` | Modify | The two ports |
| `application-agent-communication/services/application-agent-communication-{service,session}.ts`, `application-agent-streaming/services/application-agent-{stream-subscription,streaming-service}.ts` | Modify | `conversationChanged`; the session: a refused message's reason in `INPUT_REJECTED` |
| `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.ts` and its test | Modify | A turn end without a `TURN_STARTED` before it changes nothing. Not its `livePhase`: that is `streaming` as soon as a message is claimed |
| `application-agent-communication/services/application-agent-conversation-service.ts` | Modify | `ended` not for FAILED |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | Composition |
| `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts`, `index.ts` | Add, modify | The contract |
| `autobyteus-web/composables/useApplicationLaunchSetup.ts` | Modify | Message from the counts; a failure is not shown in the success color; also for the phone's `saveAll` |
| `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`, `components/mobile/applications/MobileApplicationConfigure.vue` | Modify | The phone shows the message at its agent or team; comments |
| `autobyteus-web/localization/messages/{en,zh-CN}/applications.ts` | Modify | REQ-005's sentence; REQ-006's texts |
| `GLOSSARY.md` | Modify | *Conversation* (a pick is saved in Configure), *Waiting switch* goes; *Agent runtime switch* (an application's agent, link to `docs/design/runtime_switch.md`) |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `autobyteus-web/docs/applications.md`, `docs/custom-application-development.md` | Modify | The rule, short, with a link to `docs/design/runtime_switch.md`; the pick no longer ends an agent's binding; "Turn ends": `TURN_COMPLETED` can come without a turn, read the conversation again; `ended` not for a failed run (both also in `application_communication_model.md`) |

Texts of REQ-006 (Chinese likewise, singular and plural): "{n} conversations switched." · "{n} conversations switched, but the new runtime could not start: {reason}. They try again with their next message." ("{n} 个对话已切换，但新的运行时无法启动：{reason}。它们会在收到下一条消息时重试。") · "{n} conversations could not switch: {reason}. Choose the model in their chat to try again." ("{n} 个对话无法切换：{reason}。可在对话中重新选择模型再试。") The last two are not shown in the success color. They follow "Saved." or "Defaults restored."

## Derived Layering

`N/A`: existing layers.

## Legacy Removal Policy And Removal Plan (Mandatory)

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| Ending an ATTACHED or FAILED agent binding in `switchAgent`, and its tests' expectation of `RUN_TERMINATED` | One way to switch a live run | `switchBoundRunInPlace` |
| Of this ticket, built and not released: `AGENT_AT_REST`, `agentActivity`, `onAgentAtRest`; `ApplicationWaitingSwitchFollowUp`, its timers and the minute; `backgroundWorkOf`; the `waiting` count and its texts in both languages; the table, its store and rows, `beforeInput`, `applyAllWaitingSwitches` and its callers, the outcomes `waiting`, `busy` and `joins`, the second try after a reopen; `goBack`; their tests, fixtures' waits and docs (`GLOSSARY.md`, `application_orchestration.md`, `codex_raw_event_mapping.md`, `docs/applications.md`) | A Save applies once and does not wait | DS-001, DS-002 |
| `renewLostSession`'s question whether anything was said (account case only) | Asked earlier, for every reason | `activateOnce` |
| The meaning of autobyteus-86's sentence, and its tests' expectations | Untrue now | REQ-005 |
| Comments and docs that say Configure never reaches existing conversations, or a pick never changes Configure | Untrue now | The new rule |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision |
| --- | --- | --- |
| A new page event "model changed" | The header at once in every case | Rejected here: chats built with today's SDK refuse unknown messages. FU-001 |
| Closing the page's connection, so that the chat reads again (SR-002, SR-003) | A known reason | Rejected: the released chat then no longer shows turns it did not start (AR-004) |
| The old pick path as a fallback | 844's tests | Rejected |
| Going back to the old launch when the new runtime does not start (SR-004 to SR-015) | Built for an agent | Rejected by the user: as `origin/personal` (DEC-011) |
| Waiting for the agent's end as a second way (SR-004 to SR-013) | Built | Rejected: one way, the user's |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| Failed switch | The outcome says why; an agent whose launch was not saved goes on | Throwing out of the Save; storing the wish; going back |

## Change / Refactor Sequence

1. Steps 1 to 8 of SR-001 to SR-013 are built and reviewed (`342f52c95c`).
2. Removal, as the Removal Plan says: the signal, the repetition, the stored switch, the way back. Files that had only these changes go back to `origin/personal`.
3. `switchToSaved` with `mayStop: "all"` and the notice, for an agent, then for a member; `notStarted`.
4. The member's stop with its limit.
5. Texts, `GLOSSARY.md`, module docs.

## Key Tradeoffs

- A Save and a pick answer when the new runtimes have started: some seconds, for many live conversations longer (four at once), so that Configure and the chat say truly what happened. Configure shows "Saving…" meanwhile. A working agent adds its stop: normally moments, 10 s when its program does not answer, 20 s for Codex.
- Each live agent at rest gets a new runtime process at the Save, not at its next message: its binding must stay live.
- A turn end without a turn stretches a public event. It is the only one that makes the released chat read again and stay connected. A page that listens itself and takes every turn end for its own answer's can be confused; of the known applications only the sample does so, and it is corrected. FU-001 replaces it with an event of its own.
- A live agent's switch leaves nothing pending, so autobyteus-844's re-edit of a pending pick no longer applies to it: two switches that each start a new session give two rows without a message between, and one taken back does not return to the old session: the next message carries the hand-over. A change within the same session writes no row, as today (DEC-014, `evidence/IMP-02-pick-taken-back.md`). A stopped conversation and a team member keep the re-edit.
- A conversation that could not be switched stays on its old model until the person chooses the model in its chat, or saves another one; saving the same one again reaches nothing, because it changes nothing (DEC-021).
- A stopped conversation's open chat shows the new model only with its next message or when it is opened again (FU-001).

- A Save of a runtime that does not start leaves the agents it reached stopped until somebody writes or saves a usable one; Configure says so at once. The user decided so (DEC-011).
- A pick of a runtime that does not start is saved like any pick (DEC-007, DEC-011), so the agent's other conversations are switched to it as well and stay stopped, working ones included; only the log names them, because a pick has no counts to show. Rare: the pick offers only checked runtimes. The user is told (AR-020).
- A Save cuts off work in hand: the current step, background commands, and on two runtimes a message not started yet. The user decided so (DEC-001); the agent is told what to check.
- A pick in one chat stops the same agent's other conversations that work, as a Save does (DEC-007), while in the chat itself the person presses Stop first.
- An application that is not rebuilt with SDK 0.7.1 keeps the gap after a pick in its chat (DEC-015).

## Risks

- **The plain start of a run nobody has spoken in reaches every standalone run.** What could go wrong is a run that did hold a conversation and is taken for empty. Every user message, answer and work packet is recorded, archived journals are read too, and damage keeps the restore. A new kind of input that gives an agent its work as a notice must be added to the inspector; its comment says so.
- **A new member of an application's team starts on its agent's own default or the run's first launch, not on what Configure shows** (87's rule for members that join). That holds for a Save made before it joined, also for one between the update and the next opening of an ended conversation. FU-010.
- **A live team changes its members in the milliseconds before the binding is told:** a Save in that moment could name an address that has just got another agent. Accepted: it needs an edit of a shared team at the instant a switch is applied, and the member's model can be saved again.
- **959 (merged, in this branch)** changed the hand-over notice, the wake after a restart and `conversation-account.ts`. API/E2E repeats AC-001 and the A → B → C hand-over.
- **A provider that does not answer the interrupt:** released after 10 s. If the release fails too (Codex, after 10 s more), the run stays, takes no message, and the Save says so; as after an account change. The next Save or pick repeats the release.
- **Two slots with the same agent:** no known application has this. A Save on either reaches all its conversations; a pick is saved in both. The last one counts.
- **Two Saves of one slot at the same moment** (two windows): the last write wins; the difference of the earlier may name a leaf too many, which costs one check.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 live, ended, FAILED binding | `Fixed` | SR-003 ended a FAILED one: the open chat then read its page before the commit and kept the old model (AR-001). It is switched live and attached again |
| UC-001 a turn the page did not start, after the Save | `Fixed` | The closed connection hid it (AR-004): a turn end instead of a close |
| UC-001 failed agent, program gone (97) | `Pass` | Nothing to stop: committed, started, attached again |
| UC-003 an agent in a turn, another runtime | `Fixed` | It waited for hours (the user): stopped, switched, notice with the hand-over in front |
| UC-003 the same, another model of the same runtime | `Pass` | No hand-over; the notice alone says it, background tasks included |
| UC-003 the open chat during the continued turn | `Fixed` | It would have named the old model until that turn's end: told before the notice |
| UC-003 stopped, then the new runtime does not start: agent, member | `Pass` | Stays on the new launch, stopped, named in Configure; the next message tries again (DEC-011) |
| UC-006 the same, then a usable model saved, or the old one picked again | `Pass` | Committed on the stopped run, the next message reopens it: hand-over from the last journal with work, or the old session again |
| UC-006 a runtime that does not start, after a failed answer; by a Save, a pick, "Switch and continue" | `Fixed` | Nobody ended a FAILED binding, and the chat could send nothing (AR-017): ended with the switch, reopened by the next message |
| UC-006 a message that waits in the queue meanwhile | `Pass` | Refused, its text goes back into the box; sent again, it shows the reason |
| UC-006 a team member's start fails with a message | `Fixed` | The chat got a fixed text (AR-018): the reason is in the refusal |
| UC-003 a turn begins between the question and the stop | `Pass` | The stop itself says that it interrupted |
| UC-003 a member with a background task only | `Fixed` | The Team's list names it too, so it was told that its turn did not finish (AR-013): `workOf`'s answer stands |
| UC-003 a member whose program does not answer the interrupt | `Fixed` | The Save never ended (AR-014): the stop has the limit |
| UC-003 Model Routing changes the launch at the same moment | `Fixed` | The answer had no outcome (AR-016): refused, told to go on |
| UC-003 the turn ends by itself between them | `Pass` | A notice too much: the agent looks and stops |
| UC-003 an agent whose last turn failed, at rest | `Pass` | It does not work: switched, no notice; its Continue stays |
| UC-006 saved back to the launch a conversation still has | `Pass` | Compared first (AR-003): nothing stopped |
| UC-003 a team: A, B work, C at rest; Save for A and C | `Pass` | A stopped and told; C saved, silent; B untouched. The binding stays ATTACHED |
| UC-006 commit fails after the stop | `Pass` | Started on its old launch; told to go on if it worked |
| UC-003 a background task runs, the turn has ended | `Fixed` | It ends with the stop, and nobody would have told the agent: it counts as work, so the notice is sent |
| UC-003 user stops the agent just before the Save | `Pass` | At rest: switched, no notice, as every Stop |
| UC-004, UC-005 | `Pass` | |
| UC-006 refused at the Save, new message | `Pass` | The old model answers; the chat's picker switches it |
| UC-006 new runtime not starting | `Fixed` | It was counted as switched without a word (AR-002): the answer waits for the start and names it |
| UC-006 another model of the same runtime does not start | `Pass` | The same; no pending switch, the session is resumed by the next start that succeeds |
| UC-001 application opened after the failure, then the Save | `Fixed` | The read called the live failed run ended, so the chat had no connection (AR-006) |
| UC-006 old runtime gone, conversation ended | `Pass` | The Save commits on the ended conversation; it opens on the new runtime |
| UC-007 | — | Withdrawn; AutoByteus ends in the middle of a Save: the conversations not reached keep their model, visibly |
| UC-002 an ended conversation from before an update, another agent at a member's address; Save for the team | `Pass` | That agent is not the leaf's: left alone (AR-012). The joining agent starts on its default: FU-010, not "switched" by this Save |
| UC-001 a failed Team binding is attached again (87) | `Pass` | `MEMBERS` comes before `ATTACHED`; each event reads the stored binding, so the members stay |
| UC-009 pick in the chat, then the application gives work, or Configure saves another model | `Fixed` | The chat had closed its own connection (CR-004): it connects again. Released chat: stated exception. New chat on an older AutoByteus: the page reads ended, as today |
| UC-003 Codex command outlives the turn; Save | `Fixed` | Codex does not report it (CR-005): asked for a second, then as any background task |
| UC-003 Codex does not answer in a second | `Pass` | At rest: switched, no notice; the hand-over tells it with the next message |
| UC-008 another model of AutoByteus's own runtime; another runtime | `Fixed` | A pending switch went past the plain start (CR-006): decided before both |
| UC-008, UC-013 | `Fixed` | The proof of step 2 failed (DI-01): a failed start ended in a dead conversation (AutoByteus's own runtime), a model change in a lost-session line (Codex). A plain start; proved with the trial fix |
| UC-013 damaged history; delegated run before its first answer; spoken, then switched, then nothing said | `Pass` | Restore as today; the work packet counts; the closed journal counts |
| UC-013 the Model Router answered a request with its tool only, then a restart | `Fixed` | It read as empty and would have lost its session (AR-008): its request counts |
| UC-009 pick, "Switch and continue", team member, refused, agent at work | `Pass` | As built: Continue follows in the queue; `WORKING` for an agent at work, nothing changes |
| UC-009 pick while the same agent works in another conversation | `Pass` | That one is stopped, switched and told, as by a Save |
| UC-009 a pick in another chat while a Save is being applied | `Pass` | Each conversation reads Configure in its queue: the pick, once stored, reaches all, the picked one included |
| UC-009 two picks, or a pick taken back, no message between | `Fixed` | The change from 844 was not named (DI-02): accepted, DEC-014 |
| UC-009 pick for a team member while another member's, or the shared, model is down | `Fixed` | The save checked every model and was refused; only the log said so (CR-001): a pick's save checks none. The other conversations' switch checks the changed member only (`planTeamLaunchSave`), so they follow |
| UC-009 pick, message at once | `Fixed` | The new connection could be closed (AR-005): nothing is closed |
| UC-012 page with an unanswered input | `Pass` | Not told; its turn's end makes the page read |
| UC-012 page that listens itself (the sample) | `Fixed` | It would wait for an answer that does not come: corrected |
| Overlap, dependencies, inventory | `Pass` | |

## Guidance For Implementation

- Reproduction to start from: `tickets/done/app-agent-model-change-86/probes/configure-existing-conversation.mjs` (agent) and `api-e2e-team-conversation.mjs` (team): real node, web and Chrome, invented application, scripted runtimes, no account. Their "existing conversation keeps its model" must turn into "switches".
- Tests of the stop, for an agent and for a member of a team: a turn held open (scripted), another runtime and another model of the same; a background task of a reporting runtime, with the exact text (no sentence on the turn), for the member too; a scripted Codex terminal; a program that never answers the interrupt (agent, member; also the person's Stop of a member and "stop working and save" in a Team); at rest (no notice); the new runtime does not start (stays on the new launch, no notice, named in the answer, then usable again after another Save, a pick, or a pick of the old one: AC-023); the commit fails after the stop. The other member's turn is never interrupted.
- AC-023 also after a failed answer, by a Save, a pick and "Switch and continue": the backend is told one end (`runtime_terminated`), a chat opened later sends and shows the reason, and answers after a usable model is saved. The same when the commit fails and the old launch does not start. The refusal's text with a member, in the released chat.
- On the built server also: with a runtime that starts, the backend is told no `RUN_TERMINATED`; the released SDK's chat takes the interrupted turn, the new one and the hidden notice, live and after a reload; the header names the new model while the continued turn still runs; a page whose own message was being answered at the Save.
- Durable tests that become untrue: SV-01, SV-04, SV-07 (its working-lead step), SV-08 in `application-agent-conversation-switch.e2e.test.ts`, and all of the stored switch, its restart and its update cases. SW-05 stays (a pick while the agent works).
- `switchToSaved`: two Saves in a row and a pick in between end on the last choice in every conversation; a member with another agent is left alone; one refused member and one switched in the same Team.
- `activatePrepared` must drop the pending field from its target; the comparison after the commit fails otherwise.
- Fixtures: the scripted Codex app servers keep answering `thread/backgroundTerminals/list`; without an answer each Codex Save takes a second longer. A test of a pending switch on an empty memory folder needs one `user` record.
- `docs/design/codex_raw_event_mapping.md`: the Save is one more reader of the view, beside the account change.
- SDK tests: the chat after a pick on a page that reads `ended: false` (connects) and `ended: true` (does not); after a Continue that is refused behind a switch. The compatibility table gets its row with the release.
- A Save on a failed agent (its chat open: header and row without a reload) and on a team with a failed member: both answer on the new model, the binding ATTACHED again, the backend told no `RUN_TERMINATED`.
- After a Save the open chat still shows a turn that the backend starts. A new runtime that does not start: Configure names it; a pick of it is saved. SV and unit tests that expect the way back become untrue.
- Unit tests of `standalone-agent-run-lifecycle-service.test.ts` that restore a run from an empty folder: give the fixture one `user` record; do not weaken the rule for them. New tests: `none` (own runtime, external runtime, another account) starts plainly, keeps `startedAt`, writes no marker; `indeterminate` is restored; a lost session with a conversation is renewed as before.
- Inspector tests, beside those of the work packet: a runtime request with tool records and no text is `present`; other notices still `none`. `docs/modules/agent_memory.md` names what counts.
- `application-agent-conversation-switch.e2e.test.ts` SW-04, SW-06, SW-07: expect DEC-014. Keep one case of a stopped conversation, or a member, whose pick is taken back without a trace. `application_orchestration.md` names both.
- `savePick` with the **real** configuration service, a team and a model server that is off: one member picked; both picked one after the other; the shared default on it too. Each time Configure holds the pick and the other conversation is switched. Configure's own Save is still refused then. One of these on the built server (AC-012).
- One type for a conversation's launch: the SDK's `ApplicationAgentModelChoice`; `ConversationLaunch` and `ApplicationMemberLaunch` go (CR-002).
- Docs of the rule: `docs/modules/run_history.md` (session renewal), `docs/modules/agent_runtimes.md` (its last sentence on accounts), `GLOSSARY.md`, *Session renewal*. `run_history.md` also says "an application run never has a pending switch": untrue, correct it.
- Merge of autobyteus-87 (`802029f87b`): both split the continuation service's reopen and idle end. Keep 87's `bringBack`, `endRun` and `endAsIdle`, which `takeUpOpenConversationsAgain` uses; one copy of each step. `ObservedRunLifecyclePhase` is 87's.
- The probe `probes/implementation-switch-at-save.mjs` stays as the ticket's proof of AC-016.
- `application-orchestration-host-service.ts` has 493 lines: it only delegates.
- Test data and instances on the HDD, never the user's running AutoByteus. No private application's name anywhere.
- Never write a run's or an override's settings to a log.
