# Investigation Notes

## Investigation Meta

- Package identifier: `configure-switches-running-98`; Task autobyteus-98
- Workspace root: the ticket worktree; repository mode `Git`
- Task branch: `codex/autobyteus-98-configure-switches-running`; base `origin/personal` at `a7fef927d4`; finalization target `origin/personal`
- Bootstrap result: passed; `Blocker: None`
- Current solution revision ID: `SR-002`
- Authorities read, 2026-12-26: `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `handoff.md`; for the design: `design-principles.md`, `DESIGN.md`, design cases 42, 53, 58, Data Migration Guideline sections 1 to 4
- Status: requirements and architecture phases complete

## Initial Request And Clarifications

- The user, dictated, 2026-12-26 (Task): after changing runtime or model in Configure, the running agents and agent teams should do a runtime switch, as for other agents and teams; earlier that day: it switches automatically.
- Project Task Manager, 2026-12-26: the Mac's autobyteus-959 (not merged) changes `agent-memory/services/runtime-handover-reader.ts`, `runtime-handover-notices/services/runtime-handover-notice-{builder,service}.ts`, moves the wake logic into `restart-resume/run-waker.ts` and changes `backends/shared/conversation-account.ts`. Check before the merge. No pushed branch was found.

## Findings (all `Read` unless said otherwise; paths under `autobyteus-server-ts/src`)

| Source | Finding |
| --- | --- |
| `api/rest/application-execution-resources.ts`, `application-platform/launch-configuration/application-launch-configuration-service.ts` | Save is `PUT …/execution-resource-configurations/:slotKey`, Reset is `DELETE`. Both only write the override and answer the view, whose `effectiveConfiguration.leaves` holds each agent's or member's runtime, model and settings. The effect of a Save is the difference of these before and after. |
| `application-orchestration/domain/models.ts` | A binding keeps `executionResourceRef`, not the slot. Which slot it belongs to follows from the slot's `defaultExecutionResourceRef`. Two slots with the same agent are to be looked at in the design. |
| `application-orchestration/services/application-run-binding-continuation-service.ts`, `switchModel` | One conversation's switch exists, in the binding's queue; it answers `SWITCHED`, `WORKING`, `REFUSED`, `ALREADY_SWITCHED`. An agent's switch ends the binding (TERMINATED, the app is told `RUN_TERMINATED`) and expects the application to reopen it. That does not fit a Save (REQ-009). A team's member is switched while the team runs on, but an ended team is started for it. |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts`, `stopForAccountChange` | An application's live run is already replaced in its lane without its binding ending: the followers go on with the new run. The way for REQ-009. |
| `agent-execution/services/standalone-in-place-runtime-switch.ts` | A run that never started refuses another runtime. A live run has started, also with no message, so UC-008 is expected to work; to be proved. |
| `agent-team-execution/services/agent-team-run-manager.ts`, `updateSelections` | A stopped team's members can be saved without starting the team. |
| `agent-execution/runtime/application-conversation-runs.ts`, `factsOf` | What a conversation runs on now, live or not. |
| `run-history/domain/runtime-selection-rule.ts` | Launches record who chose them. Not needed with DEC-002 A. |
| `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` | The header's model is read with the stored page: at load, at a turn's end and when the connection closes. An open chat learns of a switch only then (REQ-007). |
| `agent-runtime-model-management` skill, `mayStop` | Elsewhere a person is asked whether running work may be stopped; the default changes nothing while an agent runs. In Settings a running agent cannot be changed. An account change interrupts a turn. |

Reproduced in autobyteus-86 (`tickets/done/app-agent-model-change-86`): a Save reaches new conversations only (C2, C3), a switch in the chat works (C4). Its probes are the start for this ticket's.

## Persisted Data And State Facts

- Overrides: `__autobyteus_resource_configurations`; bindings: `__autobyteus_run_bindings`, both in the application's platform database.
- No record of a switch that waits for a working agent exists today.

## Supplemental Artifact Inventory

`None`

## Architecture Investigation (2026-12-26, all `Read` at `a7fef927d4`; nothing was built or run)

- The user's answer of 2026-12-26 (requirements, Approved by) adds: a pick in the chat is saved in Configure.
- What the code showed, with the decision each finding supports, is in `design-spec.md`, Architecture Investigation Evidence. In addition:
  - Five application manifests on this computer were read: each has one slot, no agent twice. No name or content of them is used here.
  - `application-agent-server-frame-parser.ts` and `application-agent-event-validator.ts` of the SDK refuse unknown close reasons and events, so a new page message would break chats built with today's SDK.
  - The page's session holds the IDs of unanswered inputs (`pendingRequestIds`); a close while one is open shows a false send error.
  - An agent binding becomes FAILED when a turn fails; its observer then ends (until autobyteus-97 is in, see below).
  - `teamExecution.switchMemberRuntime` needs a live Team; `updateSelections` does not.
- To be proved by the implementation first: a bound run nobody has spoken in switches runtime without an input (design, Change Sequence step 2). Done, see "DI-01" below.

### autobyteus-97 (Project Task Manager, 2026-12-26; its `design-spec.md` at `0530e63095`, `Read`)

- It changes the reporters this design extends, and merges first. What this design takes from it: `design-spec.md`, Current-State Read.
- The report goes on after `FAILED`, so no separate trigger for `FAILED` is needed: the status that carries the failure also ends the agent's work.
- For a single agent the reporter handles the status first and tells `FAILED` in the same event; the observer service stores events one after another, while a switch runs in another queue. So the order of the two signals matters.
- Applications that treat `FAILED` as the end exist: both samples (97, FU-002). They reopen an ended binding.

### After ARCH-REV-001 (2026-12-26, `Read` at `a7fef927d4`; nothing was run)

- All five findings hold against the code and pass the reality check: a runtime that is not signed in, a message after a failed answer, Configure open beside the chat, and an application's button that starts work are ordinary use.
- Found besides: ending a FAILED binding closes the page's connection before the commit, so the open chat reads the old model. After a usage limit that is the user's own case.
- `attachBinding` on a live run stores ATTACHED, clears the error and tells the backend nothing.
- The released chat settles from the stored page on `turn_ended`, on a close, when its connection is ready, and after its own pick or Continue. Only the first can be caused by the server without ending the connection.
- `ApplicationAgentTurnEndFilter` drops the first turn end after an `ERROR`; an announcement must not pass through it.
- Pages of the installed applications were searched for own listeners: none; three use the ready-made chat. One application stops quiet agents itself. The sample `socratic-math-teacher` listens itself.

### DI-01, a run nobody has spoken in (2026-12-26, from the implementation; run and `Read`)

- `Reproduced` by the Implementation Engineer on a real node with scripted runtimes: `evidence/IMP-01-unspoken-conversation.md`, `probes/implementation-switch-at-save.mjs`. Another runtime works; another model of Codex shows a lost session in the empty chat; the way back on AutoByteus's own runtime leaves a run that refuses every message. The last one happens at the base without any switch, when an application reopens such a run.
- Cause: `restoreStarted` resumes every run with a `startedAt`, and an application's run has one from its launch, before anything was said.
- `Read`: a team member's activation asks the activity inspector first and starts plainly for `none`; autobyteus-498 did the same for a single agent, for an account change only. autobyteus-599 (session renewal) says nothing about a run without a conversation.
- `Read`: the inspector reads the active and the closed journals; `user`, `assistant` and a delegation's work packet count; damage is `indeterminate`.
- After ARCH-REV-004 (`Read`): the Model Router's request is a notice (`model-routing/services/model-router.ts`, `originalContent: null`) that the inspector does not count; the reviewer ran it (notice, tool call, tool result: `none`). Of all platform notice senders only this one and the work packet can be an agent's first input. The account case (autobyteus-498) has the same gap today.

### CR-001, a pick refused by Configure's check (2026-12-26, `Read` at `eb28b719e8`; probe by the Code Reviewer)

- `requireApplicationCurrentModelSelections` checks every leaf and every team scope. Of AutoByteus's own runtime it asks the server of a dynamic model (own server, OpenAI-compatible endpoint), so one that is off refuses the save: `evidence/code-review/CRR-001-pick-not-saved-result.txt`.
- The switch checks the picked model itself before it answers `SWITCHED`: `standalone-in-place-runtime-switch.ts`, `team-member-runtime-switch.ts`. A follower's switch checks the changed member only: `planTeamLaunchSave`.
- A new conversation needs a runnable configuration (`requireRunnableConfiguration`), every member's model included; unchanged.

### After API/E2E round 1 (2026-12-27, `Read` at `e7e55ee211`; runs by the API/E2E Engineer)

- `F-1`, `F-2`, `F-3` are reproduced on a real node (`api-e2e-execution-coverage-report.md`); in all three my design took existing code for something it is not. What the code does: `design-spec.md`, Architecture Investigation Evidence.
- The chat's own disconnect came with autobyteus-844, when a pick ended the run. After `SWITCHED` nothing the server sends reaches it.
- `tryPrepareAgentRunTerminationIfQuiescent` has five callers: the owner's idle shutdown, the live switch of this ticket, the Settings Save (`change-run-selection.ts`), a standalone root's automatic switch, and a team member's handle (Save, pick, automatic switch).
- `inspectBackgroundTasks` on Codex: `running` rows are commands whose turn has ended; a command that is gone without a known end is `unknown`, which is no running work. The busy-run recorder already asks every 2 s and counts a missing answer as no evidence of rest.
- autobyteus-348 decided for team members that a switch without a conversation is a plain start without a marker; for single agents nobody had decided it. No earlier requirement asks for a line in an empty chat.
- SDK: 0.7.0 is the released version; its three `src` folders are unchanged since. A release needs an AutoByteus release that carries the change first (`RELEASE.md`).

### After the merge of autobyteus-87 (2026-12-27, `Read` at `802029f87b`; nothing run)

- `planTeamMembershipChange` compares address **and** agent definition: another agent at an address is a new run; a returning member gets its former run ID.
- `applyOne` (this branch, `9391177a94`) found the member by address and answered `already` for a missing one without removing its row.
- `resumeApplication` has two callers: the start of AutoByteus and the reentry after a catalog change. Only the second is followed by `takeUpOpenConversationsAgain`. During the reentry the application is `REENTERING`, so Save, pick, input and reopen are refused; only a rest signal or a repetition can still try a switch. That is harmless: an ended Team is not started by it, and restoring an agent's run that is alive already gives that run (`activateRunAgent` → `resolveInsideTransition`).
- `ApplicationRunObserverService` stores `MEMBERS` on the stored binding and reads it again for `ATTACHED`.
- A joining member's launch: its agent's default, else the run's `defaultLaunchConfiguration` (`team-membership-planner.ts` `launchOf`); Configure is not read.
- Trial merge of `9391177a94` with `802029f87b` (`git merge-tree`): conflicts in the continuation service and its test, `create-application-orchestration-services.ts`, `observed-run-lifecycle-event.ts`, `application-configuration.e2e.test.ts`, `team-run-service.test.ts`.
- SDK: 87 changed the contracts and exports of all three `src` folders additively; its delivery published nothing.
- After ARCH-REV-010 (`Read`): an ended conversation's binding and stored Team change their members only at the restore. `factsOf` already gives a member's `agentDefinitionId`; the effective launch's leaf has it too, and it is the ID the Team is launched with (`application-run-binding-launch-service.ts`), so 87's comparison and this one use the same ID.

### A Save that stops a working agent (2026-12-27, `Read` at `342f52c95c`; nothing run)

- Asked by the user, what "finishes first" means. On `origin/personal` the main app locks an active run's settings; the person presses Stop, saves, and the new runtime takes over with the next message and the hand-over. He wants that way here, in one step.
- The platform has the step already for an account change (autobyteus-498, 959): `RuntimeAccountRestart` asks `busyStatusOf`, then `inspectBackgroundWork` for 1 s; `stopForAccountChange` interrupts for 10 s at most and releases; `AccountChangeNotices` sets the working ones going again. It leaves out an application's agent run: `stopForAccountChange` only starts it again.
- `updateSelections` and `changeRunSelection` with `mayStop: "all"` check first, stop after, and report whom they interrupted.
- The hand-over (`runtime-handover-notice-builder.ts`) is put in front of the next input; `buildAccountChangeNotice` already relies on it. It exists only for a new session: with another model of the same runtime the session is resumed, and nobody tells the agent that its background tasks ended.
- A failed start of a team member answers a notice with `AGENT_RUN_ACTIVATION_FAILED` and the reason (`configured-agent-execution-handle.ts`).
- Inputs: Codex, Claude, AutoByteus's own runtime and Grok Build take a message into the running turn, Antigravity and DeepSeek Harness do not. A stop cancels what has not started (`AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD`).
- An application chat's `toNotice` answers `null` for a sender it does not know. The live stream was not traced to the end: named as a test.
- After ARCH-REV-012 (`Read`): `runningMemberAddresses` counts background tasks as running. `releaseRuntimeForUserStop` awaits `interrupt()` without a limit; the account change's stop of the same handle has it. The reviewer traced the live stream: both live projections drop the hidden notice, and the turn's end is delivered before the stop answers.

### A new runtime that does not start (2026-12-27, `Read`; nothing run)

- `origin/personal`: a Settings Save or a pick checks that the model is offered, commits on the stopped run and starts nothing; a start that fails shows its reason with the next message, and the run stays on the saved launch. Usage limits are not checked at the save: the runtime starts, its first answer fails, and the failed turn's card offers "Switch and continue"; Model Routing with auto-approve switches by itself, never an application's run.
- `agent-run-lifecycle-observer.ts` `checkEnd` reports a run that is down once no lane turn is open; until then the binding reads ATTACHED, and a message goes through `resolveInputReadyAgentRun`, which starts the run or fails with the reason.
- After ARCH-REV-014 (`Read`): the line above holds for a message that `sendRunInput` gets, not for a chat without a connection: it goes `reopen` (answers a FAILED binding as it is) → `connect` (refused without a live run). `checkEnd` returns while the run counts as failed. `origin/personal`'s pick ends the binding before the commit (`endAsIdle`). The terminal transition writes once: a second end finds TERMINATED and tells nothing.
- `deliverInput` (`application-agent-communication-session.ts`) drops the error of a refused message; the released frame parser takes any text in `error.message`.

### `origin/personal` at v1.5.22-beta.1 (2026-12-27, `Read`; trial merge with `git merge-tree`, nothing run)

- New: autobyteus-979 (an agent switches the account on the user's word) and autobyteus-204 (old migrations removed). Neither changes this design; no migration of this ticket exists any more.
- 979 stops the asking agent last, after its turn or 60 s, and continues it also after a failed turn. Its stop goes through `stopNotingWork`, where this branch uses `runWorkOf`: both stay, `BACKGROUND_WORK_BUDGET_MS` goes from this file.
- Conflicts: `GLOSSARY.md`, `runtime-account-restart.ts`, `application-account-switch.e2e.test.ts`, `docs/design-cases.md`. 979 took design cases 87 and 88; this ticket's is 91 since the merge (978 took two more).
