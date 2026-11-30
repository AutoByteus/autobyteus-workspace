# Investigation Notes

## Meta

- Package: `message-sender-677`. Task autobyteus-677: fix before the next beta carries autobyteus-674. It merges 674's FU-001 and FU-002. Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/message-sender-677`
- Branch: `codex/message-sender-677`
- Base: `origin/personal` @ `a6fbab07eb` (2026-11-30). Finalization target: `origin/personal`.
- Authorities read: the solution-designer skill and its references, `DESIGN.md`, `TESTING.md`, 674's package.
- Rendered evidence: autobyteus-673 `tickets/done/context-file-limit-673/evidence/api-e2e/API-002-desktop/disk-full-composer-zh-CN.png` shows a local delegated run's first message in a person-icon row (Measured, by someone else; I opened it). Everything else below is Read (code).

## Where a delegation's work packet goes

- `buildTaskAssigneeWorkPacket` (`agent-collaboration/execution/task/task-execution-input.ts:83-84`) builds `AgentInputUserMessage(text, SenderType.SYSTEM, null, markTaskDelegationSystemTaskNotificationMetadata({}))`.
  - That sets `task_delegation_system_task_notification: true` and `suppress_system_task_notification: true`.
  - It is posted by `team-run-message-delivery.ts:140,147` and `standalone-root-message-delivery.ts:172,180`.
- **Live, Team and Org member path:** `collaboration-agent-presentation-event-adapter.ts:63-73` publishes it as `SYSTEM_TASK_NOTIFICATION` (a notice row). This is the only reader of the delegation key.
- **Recorded:** `runtime-memory-event-accumulator.ts:78-101` (external runtimes) appends `traceType: "user"`, with `senderId` from the inter-agent metadata, which is null here. The native runtime records its input in `memory-ingest-input-processor.ts:61-64`, also as user unless `present_as_notice`.
  - **So a stored delegated run replays the packet as a `role: user` message** (`raw-trace-to-historical-replay-events.ts:203-207`, then the web's `runProjectionConversation.ts:375-383`): a "You" row. That is the 673 screenshot.
  - A standalone delegated run's own stream (`/ws/agent`) does not pass the member adapter either.
- **An existing generic mechanism fits** (autobyteus-646 R-10): `autobyteus-ts/agent/message/present-as-notice-metadata.ts`. "An input the person sees as a platform notice, not as a message from the person":
  - the model reads it;
  - memory records it as a `system_task_notification` trace from `senderId`, native (`memory-ingest-input-processor.ts:61-94`) and external (the accumulator skips the user trace, `:85`);
  - the producer publishes the notice once it is forwarded (the usage-limit switch: `usage-limit-switch-listener.ts:117-131`, `lifecycleObserver` `forwarded` → `showNotice`, `run-events-composition.ts:136-141`);
  - the accumulator records that notice for allow-listed senders (`RECORDED_SYSTEM_NOTICE_SENDER_IDS`, `:32-41`).
- **The web's notice row:** `SystemTaskNotificationSegment.vue` labels by `senderId` (runtime changed, restart, skills, tools, background tasks; else "Platform notice"), with an info icon in the avatar slot.

## Another node's owner (674 FU-001)

- `remoteOwnerUserMessage` (`agent-collaboration/execution/remote/run-agent-access.ts:44-52`) posts `From the owner of node "<name>":\n\n<text>` as `input_origin: "user_message"`, with no sender field. It is stored and replayed as `role: user`, so it renders as "You", with this node's picture since 674.

## Stored runs before the fix

- Delegated runs and peer-owner messages already stored hold `user` traces with no mark. "Read back as notices" for them needs a read-time rule; changing stored traces would need a migration and the founder's approval.
- Both texts have one owner each: the task header in `buildTaskWorkText` (`task-execution-input.ts:72-77`) and the peer heading in `remoteOwnerUserMessage`.

## Rows that are not the person's (Read)

- Team or Org members' messages from other agents are `inter_agent_delivery`, shown as AI segments ("From <Sender>").
- Platform notices (skills, tools, restart, usage limit, background tasks) are already notices.
- Team members' and Org members' first messages are deliveries from their coordinator: inter-agent, not "You".

## Base change to integrate (from the PM, 2026-11-30)

- autobyteus-546 Round B (`origin/personal` `0c7f18de9d`) removed the test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection`, with their types and `StandaloneRootMemberViewProjectionService`. `AgentRunService.restoreAgentRun` stays.
- Files this branch changed that name them: `autobyteus-server-ts/tests/e2e/app-data-migrations/task-agent-own-run-startup.e2e.test.ts`, `tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts`, `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`, and `autobyteus-web/generated/graphql.ts` (regenerate after the merge).
- After integrating the base, such calls use the shared helper `autobyteus-server-ts/tests/e2e/helpers/restore-agent-run.ts`.
- The PM's scan: `/Users/normy/autobyteus_org/autobyteus-delivery-records/test-maintenance-546-roundB-20261130/archive/tickets/done/test-maintenance-546-round-b/evidence/delivery/other-worktrees-using-removed-fields.txt`.
