# Design Spec

## Basis

- SR-001. Requirements approved within the direction.
- Authorities read: architecture-design, design-principles (11, 13, 15, 17), `DESIGN.md` (rules 9, 10, 11), the data migration guideline (no migration: read-time rule), 674 and 646 designs.

## Data Contract (Principle 17)

| Surface | Change | Validation |
| --- | --- | --- |
| Delegation input metadata (in-process) | `presentAsNoticeMetadata({ senderId: "system.task_delegation" })` replaces `task_delegation_system_task_notification` (removed) | Unit |
| Peer owner input metadata (in-process) | Adds `peer_owner: { node_name }` beside `input_origin: "user_message"` | Unit |
| Raw trace (`traceType: "user"`) | New optional field `peerOwnerNode: string`. Absent on every existing trace; tolerant reader. Rule 10: a new name, not a reused one | Store spec |
| Raw trace `system_task_notification` | Sender `system.task_delegation` added to `RECORDED_SYSTEM_NOTICE_SENDER_IDS` | Spec |
| Live stream: `SYSTEM_TASK_NOTIFICATION` | Published once the packet is forwarded, on every run kind (standalone `/ws/agent`, Team and Org streams): `{ sender_id: "system.task_delegation", content, message_id, turn_id }` | E2E |
| Live stream: `MEMBER_INPUT_MESSAGE` (Team and Org) | Adds optional `sender_peer_node: string \| null` (contracts, tracked dist). A present-as-notice input is **not** published as member input: its notice is | Contract spec; `check:contract-dist` |
| History replay (server) | A `user` message gains optional `peerOwnerNode` (from the trace, or the read-time rule) and is replaced by a notice when the trace is a present-as-notice input or matches the task header (DEC-002) | Replay spec with old-shape fixtures |
| Web `UserMessage` model | Optional `peerOwnerNode?: string` | Web spec |
| Stored data | **None changes. No migration** | — |

## Task Size And Architectural Risk

- Size: `Large`. Server: input marking on two delivery paths, notice publication, memory recording (native and external), the member adapter, replay with the read-time rules, contracts. Web: rows and labels, desktop and phone.
- Risk: `High`. It changes how inputs are recorded and streamed on every runtime and stream kind, with a contract field and a read-time interpretation of stored data.
- Escalation trigger: a runtime records its input outside the two recording paths named; a stream kind gets no notice once the packet is forwarded.

## Design

| D | Owner | Change |
| --- | --- | --- |
| S-1 | `task-execution-input.ts` (`buildTaskAssigneeWorkPacket`) | Tags the packet with `presentAsNoticeMetadata({ senderId: TASK_DELEGATION_NOTICE_SENDER_ID })` (a new constant in `system-task-notification-senders.ts`) plus its `message_id`. `task-system-input-presentation.ts`'s delegation key and its helpers are removed |
| S-2 | One helper beside `present-as-notice-metadata` (server side, for example `agent-execution/services/present-as-notice-post.ts`): `postInputAsNotice(run, message)` | Posts the message with the lifecycle observer that, once it is `forwarded`, publishes the `SYSTEM_TASK_NOTIFICATION` through the existing `showNotice` path (`run-events-composition.ts:136`). The usage-limit switch and the two delegation deliveries use it, so there is one owner of "publish the notice once forwarded" |
| S-3 | `runtime-memory-event-accumulator.ts` | `TASK_DELEGATION_NOTICE_SENDER_ID` joins `RECORDED_SYSTEM_NOTICE_SENDER_IDS`. The native path already records present-as-notice inputs as notices |
| S-4 | `collaboration-agent-presentation-event-adapter.ts` | The delegation branch goes. A `member_input` whose message is present-as-notice is not published (its notice is). A peer owner's input is published with `sender_peer_node` |
| S-5 | `run-agent-access.ts` (`remoteOwnerUserMessage`) and the recording paths | Adds `peer_owner: { node_name }`. Both recorders write `peerOwnerNode` on its user trace. The heading text stays (the agent reads who wrote it) |
| S-6 | `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts` and beside the text owners | **The read-time rules (DEC-002):** `isTaskWorkPacketText(content)` beside `buildTaskWorkText`, and `peerOwnerNodeOfText(content)` beside `remoteOwnerUserMessage`. A `user` trace that is a task packet replays as a `system_task_notification` from `system.task_delegation`; one with a peer heading gets `peerOwnerNode`. New traces carry the marks; the rules cover old ones |
| W-1 | `SystemTaskNotificationSegment.vue` | Sender `system.task_delegation` gets the label "New task" (en, zh-CN) |
| W-2 | `memberInputMessageHandler.ts`, `runProjectionConversation.ts`, `types/conversation.ts`, `UserMessage.vue`, `AgentConversationFeed.vue` / `AgentEventMonitor.vue` | A user message with `peerOwnerNode` renders with the label "Owner of node <name>" (localized) and the **default icon**. The person's picture and "You" are passed only for messages without it, on runs of this node (674's rule) |

## Change Scope

- In scope: the files above, the contracts (tracked dist), their specs, a built-server E2E (a delegation on standalone and Team, live and reload; two paired nodes for the peer owner), the probe (desktop and phone, synthetic picture), and docs (the conversation rows doc; `docs/design-cases.md` gains the case "a delegated run's first message").
- Left alone:
  - the packet's text;
  - other notices;
  - 674's profile and privacy;
  - stored data.

## Guidance

- Verify on a real rendered delegated run, not by code branches. That is this ticket's design case: run the scripted CLI delegation probe the repository already has.
- **Old-shape replay:** build fixtures from the real `buildTaskWorkText` and `remoteOwnerUserMessage`, not hand-typed strings.
- **Demo:** if the phone demo has a delegated run, its stored shapes must read back as notices too.
