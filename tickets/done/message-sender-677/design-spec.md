# Design Spec

## Basis

- SR-003 (the founder: a one-time migration replaces the read-time rules; backups removed automatically). SR-002 (AR-002: the post function carries the observer to Team and Org members; AR-003: the pending input state carries the peer sender; N-1, N-2). SR-001. Requirements approved within the direction.
- Authorities read: architecture-design, design-principles (11, 13, 15, 17), `DESIGN.md` (rules 9, 10, 11), the data migration guideline (a registered one-time migration, SR-003), 674 and 646 designs.

## Data Contract (Principle 17)

| Surface | Change | Validation |
| --- | --- | --- |
| Delegation input metadata (in-process) | `presentAsNoticeMetadata({ senderId: "system.task_delegation" })` replaces `task_delegation_system_task_notification` (removed) | Unit |
| Peer owner input metadata (in-process) | Adds `peer_owner: { node_name }` beside `input_origin: "user_message"` | Unit |
| Raw trace (`traceType: "user"`) | New optional field `peerOwnerNode: string`. Absent on every existing trace; tolerant reader. Rule 10: a new name, not a reused one | Store spec |
| Raw trace `system_task_notification` | Sender `system.task_delegation` added to `RECORDED_SYSTEM_NOTICE_SENDER_IDS` | Spec |
| Live stream: `SYSTEM_TASK_NOTIFICATION` | Published once the packet is forwarded, on every run kind (standalone `/ws/agent`, Team and Org streams): `{ sender_id: "system.task_delegation", content, message_id, turn_id }` | E2E |
| Live stream: `MEMBER_INPUT_MESSAGE` (Team and Org) | Adds optional `sender_peer_node: string \| null` (contracts, tracked dist). A present-as-notice input is **not** published as member input: its notice is | Contract spec; `check:contract-dist` |
| History replay (server) | A `user` message gains optional `peerOwnerNode` from its trace. Notices come from notice traces. **No old-shape rule** (the migration converted old runs) | Replay spec |
| Web `UserMessage` model | Optional `peerOwnerNode?: string` | Web spec |
| Stored data | **A one-time registered migration** (S-6) rewrites old matching traces. Backups are made per file and removed automatically after each file verifies (the founder's decision) | Migration specs; startup E2E |

## Task Size And Architectural Risk

- Size: `Large`. Server: input marking on two delivery paths, notice publication, memory recording (native and external), the member adapter, the one-time migration of stored runs, contracts. Web: rows and labels, desktop and phone.
- Risk: `High`. It changes how inputs are recorded and streamed on every runtime and stream kind, with contract fields and a one-time migration of stored traces (backups removed after each file verifies).
- Escalation trigger: a runtime records its input outside the two recording paths named; a stream kind gets no notice once the packet is forwarded.

## Design

| D | Owner | Change |
| --- | --- | --- |
| S-1 | `task-execution-input.ts` (`buildTaskAssigneeWorkPacket`) | Tags the packet with `presentAsNoticeMetadata({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID })` (a new constant in `system-task-notification-senders.ts`) plus its `message_id`. `task-system-input-presentation.ts`'s delegation key and its helpers are removed |
| S-2 | One helper beside `present-as-notice-metadata` (server side), **shaped around a post function** (SR-002, AR-002): `postAsNotice(post: (message, postOptions) => Promise<…>, message)` | It posts with the lifecycle observer that, once the input is `forwarded`, publishes the `SYSTEM_TASK_NOTIFICATION` through the existing `showNotice` path (`run-events-composition.ts:136`). **The post options reach every run kind:** standalone `run.postUserMessage(message, options)`. For Team and Org members, the delivery's `post(message, agentRunId)` becomes `post(message, agentRunId, postOptions)`, routed through the command path that already carries post options (`executeAgentCommand` `post_message`, `team-member-execution-command.ts:9`, `configured-agent-execution-handle.ts:156-157`, `live-agent-org-container.ts:152`) instead of `RootTeamRun.postMessage`, which takes none (`root-team-run.ts:268,348,351`). The usage-limit switch adopts the helper with its exact `message_id`, `turn_id` and suppression unchanged (N-2) |
| S-3 | `runtime-memory-event-accumulator.ts` | `TASK_DELEGATION_NOTICE_SENDER_ID` joins `RECORDED_SYSTEM_NOTICE_SENDER_IDS`. The native path already records present-as-notice inputs as notices |
| S-4 | `collaboration-agent-presentation-event-adapter.ts` | The delegation branch goes. A `member_input` whose message is present-as-notice is not published (its notice is). A peer owner's input is published with `sender_peer_node` |
| S-5 | `run-agent-access.ts` (`remoteOwnerUserMessage`) and the recording paths | Adds `peer_owner: { node_name }`. Both recorders write `peerOwnerNode` on its user trace. The heading text stays (the agent reads who wrote it) |
| S-6 | New registered migration `app-data-migrations/migrations/message-sender-marks/` (the guideline's checklist answered in the design notes the implementation adds; registry and released order) | **Replaces SR-001's read-time rules** (no recognizer in the runtime; AR-001). It scans stored runs' raw-trace files (agents, Team and Org members). A `user` trace whose content matches the full generated shape of the task header (built by `buildTaskWorkText`; frozen in the migration as its own copy, per the guideline's frozen-source rule) becomes a `system_task_notification` trace from `system.task_delegation` with the same content, ts, turn and identity. One matching the full peer heading (`remoteOwnerUserMessage`) gains `peerOwnerNode`. Everything else is byte-identical. Per file: backup → atomic rewrite → re-read and verify → **delete the backup** (the founder's rule). On any failure the file is restored from its backup and the migration reports itself failed; the runner retries at the next start. When it completes, `app-data-migration-backups/<id>/` is removed. Measure the founder-sized cost (§9) on a synthetic data root |
| S-7 | Agent input state (SR-002, AR-003): `agent-input-state-dto.ts` (contracts, tracked dist) and the admission state that writes it | A pending entry gains optional `sender_peer_node: string \| null`, written from `peer_owner` when the input is admitted. Derived consumers: web `upsertPendingUserMessage` (the standalone live path) and the Team/Org input-state handler. A peer owner's message on a standalone run therefore never shows "You" or this node's picture while it is pending |
| W-1 | `SystemTaskNotificationSegment.vue` | Sender `system.task_delegation` gets the label "New task" (en, zh-CN) |
| W-2 | `memberInputMessageHandler.ts`, `runProjectionConversation.ts`, `types/conversation.ts`, `UserMessage.vue`, `AgentConversationFeed.vue` / `AgentEventMonitor.vue` | A user message with `peerOwnerNode` renders with the label "Owner of node <name>" (localized) and the **default icon**. The person's picture and "You" are passed only for messages without it, on runs of this node (674's rule) |

### Walks (SR-002)

| Run | Delegation packet live | Read back | Peer owner message live | Read back |
| --- | --- | --- | --- | --- |
| Standalone agent (local delegation) | `postAsNotice(run.postUserMessage)` → forwarded → `SYSTEM_TASK_NOTIFICATION` on `/ws/agent`; the input state never shows it as a user row (present-as-notice is not a pending user entry) | Notice trace → notice row | Pending entry with `sender_peer_node` → "Owner of node X" | `user` trace with `peerOwnerNode` |
| Team member (local and remote packet: `acceptWorkPacket`, `acceptRemoteWorkPacket`) | `post(message, agentRunId, postOptions)` → `executeAgentCommand(post_message)` → forwarded → notice on the Team stream; the adapter publishes no member input | Notice trace | `MEMBER_INPUT_MESSAGE.sender_peer_node` | As above |
| Org-hosted Team / Org agent unit | The same command path through `live-agent-org-container.ts:152` | Notice trace | As Team | As above |

## Change Scope

- In scope: the files above, the contracts (tracked dist), their specs, a built-server E2E (a delegation on standalone and Team, live and reload; two paired nodes for the peer owner), the probe (desktop and phone, synthetic picture), and docs (the conversation rows doc; `docs/design-cases.md` gains the case "a delegated run's first message").
- Left alone:
  - the packet's text;
  - other notices;
  - 674's profile and privacy.

## Guidance

- Verify on a real rendered delegated run, not by code branches. That is this ticket's design case: run the scripted CLI delegation probe the repository already has.
- **The migration's checklist:** answer the data migration guideline §2 in the implementation notes, and measure the one-time pass on a synthetic data root the size of the founder's (§9). The founder's real data is never used.
- **N-1:** the migration's matcher matches the generated header's full shape (built from the real `buildTaskWorkText` and `remoteOwnerUserMessage`), never a prefix alone.
- **Demo:** if the phone demo has a delegated run, its stored shapes must read back as notices too.
