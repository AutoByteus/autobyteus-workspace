# Agent Streaming

## Scope

Bridges canonical `AgentRunEvent` / root event streams to strict chat WebSocket
clients: standalone Agent (`/ws/agent`), AgentTeam (`/ws/agent-team`), AgentOrg
(`/ws/agent-org`) and the delegated agents of a standalone run
(`/ws/agent-collaboration`). Provider parsing, run-owned lifecycle admission,
Team execution correlation, transport projection, and presentation cadence are
separate boundaries.

## TS Source

- `src/services/agent-streaming`
- `src/services/agent-streaming/websocket-egress`
- `src/agent-execution/events`
- `src/agent-execution/events/processors/segment-lifecycle`
- `src/agent-team-execution/services/team-agent-event-adapter.ts`
- `@autobyteus/team-stream-contracts`
- `@autobyteus/collaboration-stream-contracts`
- `src/config/streaming-content-flush-interval-setting.ts`
- `src/api/websocket/agent.ts`
- `src/api/graphql/types/agent-run.ts`
- `src/api/graphql/types/agent-team-run.ts`

## Canonical Event Pipeline

Every runtime converts provider-native output into source `AgentRunEvent`s.
`AgentRun` serializes those batches through its per-run
`AgentRunEventDispatchQueue`, then the default `AgentRunEventPipeline` applies
canonical lifecycle admission and downstream processors before listener fanout.
Persistence, memory, file-change derivation, application producers, Team
adaptation, and WebSocket mapping consume only post-pipeline events.

The segment lifecycle is owned by exactly one non-persisted
`AgentSegmentLifecycleState` per `AgentRun`:

- identity is the compound `{ turnId, segmentId }`;
- type is the finite `text | tool_call | write_file | edit_file | run_bash |
  reasoning | media` vocabulary;
- provider source `SEGMENT_START` carries `id`, `turn_id`, and `segment_type`;
- provider source `SEGMENT_CONTENT` carries only `id`, `turn_id`, and `delta`;
- provider source `SEGMENT_END` carries `id`, `turn_id`, and terminal metadata;
- the lifecycle transformer admits a valid start, derives the canonical type
  onto each content event, and emits a type-less canonical end;
- a repeated identical active start or repeated end is an idempotent no-op;
- a missing start, ended (retired) turn, mismatched type, surplus source field,
  missing identity, or conflicting lifecycle is rejected with no segment
  mutation. The run's current turn gets at most one
  `AGENT_SEGMENT_LIFECYCLE_INVALID` diagnostic ("Some of the agent's output in
  this turn could not be shown."); rejections for other turns or without a turn
  id get none. Rejections are logged with a reason code, the first per turn in
  detail and the rest as one count per turn at the next turn end or run
  release (see [Agent Execution](agent_execution.md#runtime-segment-identity-and-ordering));
- matching turn terminal events, runtime-global terminal errors, offline/error
  status, or accepted run termination clear the applicable live lifecycle.

This state is live-only. Restore and history replay do not reconstruct or resume
partial segments. Consumers must not synthesize turns, IDs, types, missing
starts, end text, or provider-specific aliases.

Instruction transparency is a separate run-scoped semantic event, not a
segment. After a newly created strict raw trace is committed, Native, Claude,
and Codex normalize it to
`SYSTEM_INSTRUCTIONS_SUPPLIED { trace_id, content, ts }` with `statusHint: null`.
Native and Codex stage the newly created fact until the `AgentRun` listener is
bound, then publish it once before the first backend input. Claude publishes
after the SDK query is usable and persistence succeeds; a persistence failure
closes that query and emits no event. Reusing an unchanged active capture emits
no duplicate event. The runtime memory accumulator ignores this already-
persisted event so the WebSocket pipeline cannot write a second raw row.

## Team Stream Contract

The Team transport uses strict DTOs from `@autobyteus/team-stream-contracts`.
A Team member is identified by its AgentRun ID, unique within the root TeamRun
(a configured member, a delegated task Agent, or an Agent inside a delegated task
Team). A member's frames on the Team's view are its `AGENT_STATUS` and its
`TOKEN_USAGE_UPDATED` only (autobyteus-688 C-6), each the root-neutral Agent payload
plus the root's `change_sequence` and the member's `agent_run_id`; the member's
conversation is its own stream's (`/ws/agent/:agentRunId` with its root). The view
stream numbers only the events the view sends a frame for (`RunViewStream` with
`isTeamRunViewEvent`; the Org's `isAgentOrgViewEvent`), so its sequence has no gap,
and the node's own readers of the run observe every event (`RunViewStream.observe`:
the Team's lifecycle and idle shutdown, its workers' status notice, an Org holding it,
an application's stream). A membership change, an Org's lifecycle and a composition
change have no frame: the view sessions observe the first and the last and answer each
with an in-band snapshot (autobyteus-688 F-API-10: numbered, they left a gap that a
stopped Org's restore made visible, and the page rejected the restoring send). A member's
placement (rooted address, task-Team chain) lives in the snapshot's
`execution_tree`, not on each message. Team-only messages name runs the same way:
`TEAM_COMMUNICATION_MESSAGE` by sender and receiver run IDs, `MEMBER_INPUT_MESSAGE`
by recipient (and nullable sender) run ID (it settles the web's send; the member's row
is its own stream's `USER_MESSAGE`), delegated children by `agent_run_id`
or `team_run_id`. The transport does not expose or accept member/source paths,
route keys, task-instance IDs, generated identity, or name targets.

Every message a client turns into a conversation row carries the node's time
(`occurred_at`, or `accepted_at` on an input-state entry), set once by `AgentRun` when it
delivers the event and formatted by the three mappers; see [Row Times](../design/agent_websocket_streaming_protocol.md#row-times).

`TeamAgentEventAdapter` verifies the AgentRun binding and maps post-pipeline
Agent events into the finite Team domain without owning lifecycle state. The
Team WebSocket projector then emits exact strict payloads. Segment start/content
carry required non-empty turns and the finite type; segment end carries the same
turn and ID without repeating type. `ERROR` carries required nullable
`error_scope`, `error_effect`, and `turn_id` evidence. Turn/runtime diagnostics
remain visible and non-terminal; only explicit terminal evidence can settle
lifecycle.

For `SYSTEM_INSTRUCTIONS_SUPPLIED`, Team transport preserves the exact common
`trace_id`, `content`, and `ts` payload and adds only the existing Team routing
envelope. The browser Team adapter removes that routing before using the same
common Activity handler as a standalone run. There is no Team-specific prompt
shape, redacted-content variant, turn identity, or compatibility alias.

## Commands And Connection

- Standalone WebSocket connection (`/ws/agent/:runId`) binds to the durable run
  identity and projects current status; it does not restore or start a runtime.
  `SEND_MESSAGE` routes through `AgentRunCommandCoordinator`, which owns
  idempotency, prepared/historical activation, command overlay, typed command
  lifecycle, and activity recording. The resolved AgentRun—not the coordinator
  or WebSocket—owns FIFO admission and start/append/wait dispatch selection.
- Team WebSocket connection (`/ws/agent-team/:teamRunId`) resolves through
  `TeamRunService.resolveActiveTeamRun(...)`, because supported restore belongs
  to the Team container. An unmanaged persisted root may be restored, but a
  manager-owned root that is stopping/non-command-active is not replaced. The
  handler subscribes to events and manager lifecycle before reading a fresh
  snapshot.
- An installed application's run (autobyteus-80 UC-004, UC-021): the node's one
  run manager runs it, so both connections see it live, read-only. The
  standalone connection asks `ApplicationRunVisibility.ownerOfRun` (any binding
  state) and hands the session to `ApplicationRunStreamSessions`: it follows
  the run's stream sequence across its starts and stops
  (`followApplicationRun`), sends the run's live status (stored status while it
  is stopped) and a snapshot with `input_state: null`, and answers every
  command with `ERROR { code: "RUN_OWNED_BY_APPLICATION" }` ("This run belongs
  to <app>; it is read-only here."). The Team connection streams an app team
  as any team and refuses its commands the same way. Only the application
  drives its runs; the user's Stop goes through its run service (routed to the
  app's host).
- Team `SEND_MESSAGE`, `INTERRUPT_GENERATION`, `APPROVE_TOOL`, and `DENY_TOOL`
  name their target by one exact `agent_run_id`, which must be a member run of
  the WebSocket-bound root TeamRun; otherwise the command is refused with
  `INVALID_TARGET`. The backend never falls back to a structural template,
  coordinator, name, path, route key, or generated ID.
- Team `SEND_MESSAGE` additionally carries content, context paths, image URLs,
  `message_id`, `dedupe_key` and optional `@` mentions, and dispatches through
  `RootTeamRun.executeAgentCommand(...)` to the same exact member AgentRun
  admission owner. Acceptance is input ownership, not provider completion.
- Team interrupts and tool decisions remain active-only. Interrupt
  acknowledgements echo the client `command_id` and `agent_run_id`; the frontend
  accepts an acknowledgement only when both match its pending command.
- Manager lookup distinguishes a command-**active** root from a **managed** root
  that is still owned during initialization, Stop, or a nonterminal Stop
  failure. Root `TEAM_RUN_LIFECYCLE { is_active }` represents that manager
  ownership and stays true until exact unregister. It is separate from exact
  leaf `AGENT_STATUS`; an all-`offline` member projection does not make the root
  inactive. Connection state, root liveness, Agent lifecycle, delegated-child
  liveness, and open work must not be inferred from one another.
- Stop is a non-destructive exact-root lifecycle operation: it interrupts and
  terminates the admitted recursive runtime, retains Team history, and only
  then emits terminal inactive. Permanent Delete is not a WebSocket command.
  It is available only on the later inactive `READY` history row, requires a
  separate confirmation, and runs through the GraphQL/history catalog boundary.
  The transport never composes Stop and Delete.

## WebSocket Content Egress

Every chat session (all four sockets) owns one `AgentStreamWebSocketEgress`
between mapped messages and `connection.send(...)`; handlers send nothing to the
socket around it. Runtime publication, persistence, memory, raw traces,
applications, the Team lifecycle observer, inspections and other non-WebSocket
subscribers remain unthrottled. A first pending content message opens a fixed,
non-sliding window using `AUTOBYTEUS_STREAMING_CONTENT_FLUSH_INTERVAL_MS`
(default 500 ms; accepted range 100–2,000 ms).

The egress composition depends on the socket:

- Standalone `/ws/agent` (default composition): adjacent `SEGMENT_CONTENT`
  coalesces only when every payload field except `delta` is deeply equal;
  `CONNECTED`, acknowledgements, token usage and non-terminal status pass
  immediately without altering the pending content lane; exact repeated
  statuses are suppressed; segment/tool/lifecycle boundaries, terminal
  statuses, errors, completion, interruption and unknown types flush earlier
  content first.
- An agent's own sequenced stream (`/ws/agent`; `SequencedContentCadenceScheduler`
  with `agentStreamSequencedShape`): the window's content forms one batch that
  leaves as one `SEGMENT_CONTENT_BATCH` covering the contiguous sequences it
  absorbed. Identical repeated statuses are absorbed into that range while a batch
  is pending. Nothing sequenced overtakes a pending batch; only `CONNECTED` and
  `AGENT_COMMAND_ACK` may pass it. The composition has no suppressing filters,
  because a suppressed message would leave its sequence uncovered.
- A root's view (`/ws/agent-team`, `/ws/agent-org`, `/ws/agent-collaboration`;
  `createRootViewStreamEgressControlComposition`): no agent content to coalesce
  (autobyteus-688 C-6), so every frame leaves as published, in order.
- Disposal of an already-lost socket cancels its timer and discards unsendable
  connection-local presentation state; the transport does not claim replay. A
  server-initiated close sends its final `ROOT_LIFECYCLE` or `ERROR` through the
  egress (pending text first) before closing.

The wire rules are in
[Agent WebSocket Streaming Protocol](../design/agent_websocket_streaming_protocol.md#client-bound-content-cadence).

## Consumer Rules

- Browser state keys a segment by exact turn plus segment ID and retains the
  admitted canonical type. Existing-segment mutation requires type agreement.
  A late subscriber may create the exact typed segment from canonical content;
  missing/unknown type is rejected rather than treated as text.
- Content/end consumers must not read provider aliases or recover an omitted
  start. End resolution is exact turn plus segment ID and does not infer type.
- `RuntimeMemoryEventAccumulator` and run-history projection consume admitted
  canonical segment events and preserve tool/reasoning ordering without segment
  fallback.
- `SYSTEM_INSTRUCTIONS_SUPPLIED` is admitted directly to Activity by raw trace
  ID. It does not alter conversation, Event Monitor, lifecycle, or runtime
  status. Supported server/browser streaming debug modes log only its type,
  trace ID, timestamp, and derived Unicode code-point length; they must never
  serialize the instruction body to diagnostic output.
- `FILE_CHANGE`, Team Communication, task delegation, external messages,
  application events, and token usage retain their own canonical identities and
  do not become segment-lifecycle authorities.

## Failure And Close Semantics

Missing or unrestorable runs close with `AGENT_NOT_FOUND` or `TEAM_NOT_FOUND`
and code `4004`. A resolved run whose event stream cannot be subscribed closes
with the corresponding `*_STREAM_UNAVAILABLE` error and code `1011`. Invalid
Team messages fail strict parsing or return an execution-target error; they do
not trigger compatibility routing. Runtime diagnostics remain visible without
closing an open segment/tool or changing status, while turn-terminal and
runtime-global evidence follow their explicit lifecycle effects.
