# Agent WebSocket Streaming Protocol (TypeScript)

## Scope

Defines current chat WebSocket message ownership (standalone Agent, AgentTeam,
AgentOrg and delegated agents) after provider normalization and canonical
`AgentRun` lifecycle admission. It covers transport identity, strict Team DTOs,
commands, segment/error semantics, presentation cadence, and close behavior.

## Endpoints

- standalone Agent: `/ws/agent/:runId` (the Agent's own chat);
- AgentTeam: `/ws/agent-team/:teamRunId` (`@autobyteus/team-stream-contracts`);
- AgentOrg: `/ws/agent-org/:orgRunId`, and
- delegated agents of a standalone run: `/ws/agent-collaboration/:runId`,
  both with the `ROOT_EXECUTION_EVENT` envelope of
  `@autobyteus/collaboration-stream-contracts`.

The Team, Org and delegated-agent streams are **sequenced**: every root event a
frame carries has the root's `change_sequence`, and clients require every
sequence after their snapshot's `base_change_sequence` exactly once and in order
(a gap or reorder makes them reopen). The standalone stream is not sequenced.

A root's change sequence belongs to its event publisher and starts at 0 for each
one: a stop and resume, or a server restart, starts another. Every snapshot (and
the active view a GraphQL inspection returns) therefore names its sequence with
`live_sequence_id`; a stored view carries `null`. With it comes
`last_message_change_sequence`: the sequence of the root's latest message event
through the base (0 when none; `null` in a stored view). Each root's publisher
is given its message predicate (`isStandaloneRootMessageEvent`,
`isAgentOrgMessageEvent`, `isTeamRunMessageEvent`): the events a client adds to
its participant message lists. The Team open read (`getTeamRunResumeConfig`)
gives a running Team's `liveSequenceId`, `baseChangeSequence` and
`lastMessageChangeSequence`, read together from its publisher (`null`, `0` and
`null` when the Team is not running). Clients compare sequence numbers
only within one `live_sequence_id` (autobyteus-358: the Team tab keeps its loaded
message lists across a reconnect only within one).

A WebSocket session is a transport subscriber. It does not own provider parsing,
turn/segment lifecycle, persistence, Team topology, task delegation, or runtime
identity.

## Core Components

- `src/services/agent-streaming/agent-stream-handler.ts`
- `src/services/agent-streaming/agent-team-stream-handler.ts`
- `src/services/agent-streaming/agent-org-stream-handler.ts`
- `src/services/agent-streaming/agent-collaboration-stream-handler.ts`
- `src/services/agent-streaming/agent-run-event-message-mapper.ts`
- `src/services/agent-streaming/team-agent-event-websocket-projector.ts`
- `src/services/agent-streaming/team-agent-status-websocket-projector.ts`
- `src/services/agent-streaming/team-execution-view-projector.ts`
- `src/services/agent-streaming/team-remote-event-projector.ts`
- `src/services/agent-streaming/team-agent-run-command-parser.ts`
- `src/services/agent-streaming/team-interrupt-generation-command-handler.ts`
- `src/services/agent-streaming/team-tool-approval-command-handler.ts`
- `src/services/agent-streaming/websocket-egress`
- `@autobyteus/team-stream-contracts`
- `@autobyteus/collaboration-stream-contracts`

## Canonical Upstream Boundary

Provider converters emit source `AgentRunEvent` batches. `AgentRun` serializes
those batches through `AgentRunEventDispatchQueue`, and the default pipeline
applies the run-owned segment and turn lifecycle before any WebSocket subscriber
receives an event. Transport mappers must not accept source-only aliases, infer
missing lifecycle, or reclassify errors.

For Team runs, the concrete member handle verifies the real AgentRun binding and
supplies one `TeamAgentExecutionBinding`. `TeamAgentEventAdapter` maps the finite
post-pipeline Agent event into a correlated Team domain event. The strict Team
projector is then the only server owner of snake-case wire serialization.

## Team Execution Identity

A Team member is identified on the wire by its **AgentRun ID** (`agent_run_id`),
which is unique within the WebSocket-bound root TeamRun: a configured member, a
delegated task Agent and an Agent inside a delegated task Team all have their
own. Every Agent-originated Team message carries the member's `agent_run_id`
beside the root's `change_sequence`; every Team command names its target by
`agent_run_id`. Where the member sits (its address, its task-Team chain) is read
from `execution_tree` in the view, not repeated on each message.

The server resolves a command's `agent_run_id` only inside the connected root
TeamRun. A missing, malformed or foreign run ID is refused with
`INVALID_TARGET`; it is never retargeted to a coordinator, name or path. No Team
wire message or command uses member/source paths, route keys, task-instance IDs,
execution-kind aliases, generated identity, or name targets.

## Team Server Messages

`@autobyteus/team-stream-contracts` is the strict DTO authority. Server messages
include:

- a member's frames (autobyteus-688 C-6): its `AGENT_STATUS` (folded into the member's
  view) and its `TOKEN_USAGE_UPDATED` (that member's own usage summary), each the root-neutral Agent
  payload plus `change_sequence` and the member's `agent_run_id`. A member's
  conversation (turns, segments, tools, notices, input state, background tasks, file
  changes, errors) is its own stream's: `/ws/agent/:agentRunId?root_kind=agent_team&root_run_id=…`.
  A Team-hosted member's stream follows the member through its Team root (`followTeamMember`): it binds the member's
  run when one is published, an idle shutdown and a restore follow the root, and while no run of the member is bound
  its failed start's error card (the root's `readiness_failure` `ERROR`) is relayed to it, live only and unnumbered
  (DEC-018). Once a run is bound, the run is the only source; the card is not stored, so a reopen does not show it.
  The Team's view stream numbers only the frames it shows (`isTeamRunViewEvent`), so
  its sequence has no gap; the node's own readers of the Team (its lifecycle, idle
  shutdown, run status, an Org holding it, an application's stream) observe every
  event (`RunViewStream.observe`). An event with no frame is not numbered either
  (autobyteus-688 F-API-10): a membership change, which the view session observes and
  answers with a new live snapshot. The Org's view does the same (`isAgentOrgViewEvent`:
  an agent's `agent_presentation` is its status or its token usage only; the Org's
  `lifecycle` and a `composition_changed` are not numbered, and the session observes a
  composition change and answers with an in-band snapshot);
- Team-only events: `TEAM_COMMUNICATION_MESSAGE` (a message between members, by
  `sender_agent_run_id` and `receiver_agent_run_id`) and `MEMBER_INPUT_MESSAGE` (an
  input a member received, by `recipient_agent_run_id` and nullable
  `sender_agent_run_id`; its one reader is the send's settlement: the member's row is
  its own stream's `USER_MESSAGE`);
- the view: `TEAM_EXECUTION_VIEW_SNAPSHOT` (`root_team_run_id`,
  `base_change_sequence`, `live_sequence_id`, `last_message_change_sequence`,
  `execution_tree`, `agent_statuses`, `agent_input_states`; no message log,
  autobyteus-358; the Team's own members only, autobyteus-461);
- the run's tree: `RUN_TREE_SNAPSHOT {base_change_sequence, rows}` right after the
  view snapshot, then `RUN_TREE_CHANGED {change_sequence, added, removed, updated}`
  (see Run trees below);
- control: `CONNECTED {session_id, root_team_run_id}`, `TEAM_RUN_LIFECYCLE
  {is_active}`, `AGENT_COMMAND_ACK`; and
- `ERROR`, with nullable `change_sequence` and `agent_run_id`: correlated to one
  member run, or uncorrelated when both are null.

Unknown fields and invalid union combinations are rejected. The browser parses
the same shared schema before mutating application state.

### Run trees (autobyteus-461)

A view shows its run's own parts only (an agent run's agent, a Team's members, an
Org's agents and mounted Teams). The runs it delegated, at every depth, are the
rows of the run's **tree**, built once on the server by `RunTreeView`
(`agent-collaboration/delegation/run-tree-view.ts`) and shown by every client as
sent. A delegated run is a run of its own: its row opens it through its own stream
and commands (rule 2). The tree replaced the views' `task_executions` /
`remote_task_executions` rows and the `CHILD_RUNS_CHANGED` and
`REMOTE_TASK_EXECUTION_SUMMARY` events.

- **The rows.** `RunTreeRowDto` (`@autobyteus/collaboration-stream-contracts`,
  `run-tree-dtos.ts`): `key` (from identities only: kind and run ID, plus the agent
  run ID for a member row), `parentKey`, `depth`, `kind` (`agent`, `team`,
  `team_member`, `org_agent`, `org_team`, `peer_agent`, `peer_team`,
  `peer_member`), `name`, `address`, `openTarget` (the run and the agent to focus;
  a team's coordinator; a peer's run with its `nodeId`; `null` is a row error,
  shown and never opened), `statusIds`, and optionally `launch` (the run's launch as
  it has it now) and `peer` (its node, and the node's last answer). The tree is the
  run's own parts first, then each delegated run under the agent or member that
  delegated it, a delegated team with its members. A run is in its delegator's tree
  while a Task it works on is open; it leaves when its last open Task closes or its
  Task is deleted, and comes back when reopened.
- **Statuses are not in the rows.** A row names the agent run IDs whose statuses it
  shows (`statusIds`); each run's status is its own, on `/ws/run-status`
  (`RUN_STATUS_SNAPSHOT`, `RUN_STATE_CHANGED`, `RUN_STATUS_CHANGED`). Each agent
  entry carries its running background task count (`backgroundTasksRunning`); a
  run state carries the sum over its own agents (autobyteus-448), and its
  `lastActivityAt` (autobyteus-688 C-8): the node's time of its own agents' latest
  event (`AgentRunActivity`, every agent run's events on the node), told at most
  once a minute and never back in time; `null` until one has an event while the run
  is held. The run list keeps the later of it and its own time.
- **On an open view's stream.** The session takes its snapshot's base and the
  tree's delegated rows in one step (`RunTreeView.readAtBase`), then sends the view
  snapshot and `RUN_TREE_SNAPSHOT` with the same `base_change_sequence`. A change
  is a notice in the run's one view sequence (`run_tree_changed` in its
  `RunViewStream`); the session reads the tree again when it sends that notice and
  sends what changed since the rows it sent last: `added` (in the tree's order),
  `removed` (keys) and `updated` (a moved parent, a peer's answer, a saved launch).
  It is numbered like every other frame of the view, so an empty change still
  counts. The Team stream sends it as `RUN_TREE_CHANGED {change_sequence, …}`; the
  agent and Org collaboration streams as `ROOT_EXECUTION_EVENT` with `event: {kind:
  "run_tree_changed", added, removed, updated}`.
- **Order against the snapshot.** A change after the base comes as a numbered frame
  after the snapshot, in sequence order; a change at or before the base is already
  in the tree snapshot. A client applies `RUN_TREE_SNAPSHOT` only at its view
  snapshot's base and each change at the next number; anything else (another base,
  a gap) closes the stream to reopen it with a fresh snapshot.
- **Who publishes.** `ChildRowsFeed` (`agent-collaboration/delegation/child-rows-feed.ts`)
  follows the `DelegationIndex`: when a run's delegated rows change (a delegated run
  started, closed, reopened or deleted, at any depth), and when a row's content
  changes (`rowChanged`: a saved launch, a peer's answer), it publishes
  `run_tree_changed` on the stream of each run whose tree holds the row
  (`DelegationIndex.chainOf`), and tells `RunStatusService`, which sends
  `RUN_TREE_CHANGED {kind, runId}` on `/ws/run-status` to the clients that hold
  that run.
- **A listed run that is not open** has no view stream: a client reads its tree
  with the GraphQL query `runTree(kind, runId)` when it shows it, and again on
  `/ws/run-status`'s `RUN_TREE_CHANGED` for it.
- **Usage works the same way (autobyteus-687).** After a saved model call
  `RUN_USAGE_CHANGED {kind, runId}` goes out on `/ws/run-status` for the agent's run,
  each run above it and its Org. It carries no figures: the client reads the sum again
  ([Token Usage](../modules/token_usage.md)).
- **Applying a change** is the shared `applyRunTreeChange` (the same package): the
  removed rows dropped, the updated ones replaced in place, the added ones appended,
  then the rows in display order (each row's children after it).

### A view's stream lives with the open view (autobyteus-461 SR-045, SR-046, SR-048)

An open view keeps its stream whether its run is active or stopped: the runs a
stopped delegator delegated are runs of their own, so its tree stays live and a
delegated run's row opens that run's own stream. No stream restores or starts its
run to serve a view.

- **Agent run (collaboration stream).** The snapshot's `is_active` and the
  `ROOT_LIFECYCLE` frame say whether the run's own agent runs; a stopped one is an
  ordinary snapshot. The run's agent starts on its first input (its own stream).
- **Team and Org runs: two modes, per connection.** While the run is not managed,
  the session serves **stored mode**: a snapshot from the run's own stored file
  through the same projection (its own members offline; a stopped Org carries no
  statuses), and its tree's changes, numbered by the session from the snapshot's
  base (`live_sequence_id: stored-…`). While the run is managed, it
  serves **live mode**: the live root's snapshot and events. The session follows the
  run's registration; each switch sends a fresh snapshot in-band (a new
  `change_sequence` base), then the lifecycle frame (`TEAM_RUN_LIFECYCLE` /
  `ROOT_LIFECYCLE`). Clients take an in-band snapshot as they take the first one.
- **Commands to a stopped run.** A command to a delegated run goes to that run's own
  stream and leaves the delegator stopped. A message to one of the run's own agents starts
  the run on that first input: a team is restored, its view brought live (snapshot
  sent, live root followed), and only then is the message posted, so the
  `MEMBER_INPUT_MESSAGE` echo that settles the web's send arrives as an ordinary live
  event (SR-048); the Org stream acknowledges `SEND_MESSAGE` (`AGENT_COMMAND_ACK`).
  An interrupt for an agent of a stopped run finds nothing to stop and is
  answered `accepted` (it restores nothing); a tool approval is refused
  (`TEAM_RUN_STOPPED` on the team stream, `AGENT_ORG_STOPPED` on the Org stream).
- **Delegated runs' output.** A view carries no delegated run's output: each
  delegated run's statuses, output and commands are on its own stream (rule 2),
  and the view shows it only as a row of its tree, changed by the tree's
  changes.

## Segment Contract

The finite segment type vocabulary is:

```text
text | tool_call | write_file | edit_file | run_bash | reasoning | media
```

Segments are an agent's own stream's (`/ws/agent`, a Team or Org member's too, named
with its root: autobyteus-688 C-6). A root's view (Team, Org, Agent collaboration)
carries none, so it has no content batch: each of its frames covers its one sequence,
and its egress forwards them as published (`createRootViewStreamEgressControlComposition`).

Standalone transport exposes the equivalent canonical Agent payload. A turn is
required for every segment event. Type is required on start and content but is
not repeated on end.

The type on content is derived by the run-owned lifecycle from the admitted
start. It is not provider padding and cannot be inferred by the Team adapter,
transport, application projection, memory, or browser. Missing IDs/turns,
unknown type, content/end without a start, conflicting type, ended-turn input,
and surplus source fields produce no segment mutation. At most one non-terminal
`AGENT_SEGMENT_LIFECYCLE_INVALID` diagnostic is sent per turn, only while that
turn is the run's current turn, with the message "Some of the agent's output in
this turn could not be shown."; the payload shape (`code`, `message`,
`error_scope: turn`, `error_effect: diagnostic`, `turn_id`) is unchanged.

Browser mutation uses exact turn plus segment ID and retains canonical type.
Existing-segment content requires type agreement. Canonical typed content may
create a late-subscriber segment. There is no ID-only lookup/removal,
type-plus-ID serialized key, missing-type text default, unknown-to-text mapping,
end-text recovery, or consumer-side missing-start synthesis.

## Turn, Status, And Error Evidence

Visible Agent status is `offline | initializing | idle | running | error`.
Turn lifecycle and status are owned upstream by `AgentRun`; Team root liveness is
separately emitted as `TEAM_RUN_LIFECYCLE {is_active}`. Transport connection,
root liveness, Agent status, delegated-child liveness, and open work are not
substitutes for one another.

Every canonical Agent error carries nullable evidence fields:

```text
error_scope:  "turn" | "runtime" | null
error_effect: "diagnostic" | "terminal" | null
turn_id:      string | null
```

The canonical error payload also requires a non-empty protocol `code`, separate
from the user-visible `message`. The message is the safe provider/runtime text
after secret redaction; transport must not replace a meaningful provider
message with a locally invented balance, quota, or authentication message.
Native standalone and Team wire payloads may additionally carry safe
`provider_status`, `provider_code`, `provider_request_id`, and redacted
`details`. Raw exceptions, stacks, causes, authorization headers, and secret
values never cross this boundary. The application-agent projector deliberately
narrows the same event to `{ type: "ERROR", message: string }` and does not
expose native/provider metadata.

A turn that ends with an error and without an answer is also told once as
`TURN_FAILED {turn_id, code, message, error_kind, runtime_kind, llm_model_identifier, occurred_at}`
(autobyteus-83), before the error that ends the turn, live and in a history
page or a snapshot alike; `error_kind` is `usage_limit` or null. It does not
change `status`. `AGENT_STATUS` carries `last_turn_failed` (boolean): the
agent's latest turn failed and the failure is still open. A client reads it
only while `status` is `offline`, to show Error for a stopped run; `offline`
always means not live. The status of a Team, an Org and a run list follows the
same rule on their own contracts (`last_turn_failed` / `lastTurnFailed`).

Evidence must be absent together or complete together. Turn scope requires a
turn ID; runtime scope forbids one. Turn/runtime diagnostics are visible without
closing an open segment/tool, failing an application, or changing status.
Turn-terminal evidence can settle only its matching turn. Runtime-terminal
evidence clears the run-level lifecycle. Unclassified errors remain visible but
carry no lifecycle authority.

## Client Commands

### Standalone `SEND_MESSAGE`

Standalone send carries stable `message_id` and `dedupe_key` and routes through
`AgentRunCommandCoordinator`. The coordinator owns idempotency, prepared or
historical activation, command overlay, typed command observation, activity
recording, and `SEND_MESSAGE` acknowledgement. After activation, the exact
AgentRun owns FIFO admission and provider dispatch selection. Multiple distinct
commands can be admitted; the transport does not impose a run-busy policy.

### Team `SEND_MESSAGE`

```text
{
  type: "SEND_MESSAGE",
  payload: {
    content,
    context_file_paths,
    image_urls,
    agent_run_id,
    message_id,
    dedupe_key,
    mentions?        // shared definitions the user @-mentioned; admitted before delivery
  }
}
```

`agent_run_id` must name a member run of the URL's root TeamRun; otherwise the
server answers `ERROR` with `INVALID_TARGET` and posts nothing. It never
retargets a stale or malformed ID. The exact member AgentRun owns admission and
may append or retain the entry according to its canonical turn and backend
capability.

### `CONTINUE_TURN` (autobyteus-83)

The person's Continue on a run's latest failed turn. Standalone:
`{turn_id, switch_to: null | {runtime_kind, llm_model_identifier, llm_config?}}`.
A null switch continues without changing the model. For a switch, `llm_config`
is an object of model settings; omitting it or sending null uses the chosen
model's defaults. Invalid values are refused before changing the launch. The Team
stream adds the member's `agent_run_id`; the Org stream carries the root, the
`target_agent_run_id` and the `command_id` of any Org agent command. It is admitted and restores a
stopped run as `SEND_MESSAGE` does. It is answered with `CONTINUE_TURN_RESULT
{agent_run_id, turn_id, outcome, reason}` to the client that asked, whose
`outcome` is one of `accepted`, `already_continued`, `not_continuable`,
`already_switched`, `switch_refused` (`reason` carries the node's words),
`not_accepted`, `switched_not_continued`. A pick switches the agent in place
first, then continues. `/ws/agent-collaboration` and a peer's stream refuse it
(`CONTINUE_TURN_NOT_AVAILABLE`): a run of another node continues on its node.

### The shown preface on an input's row (autobyteus-83 REQ-011)

`USER_MESSAGE`, `INTER_AGENT_MESSAGE` and `SYSTEM_TASK_NOTIFICATION` carry an optional `preface` (a non-empty string; the key is
absent for none): the runtime hand-over text the agent read in front of that input, when the hand-over has no row of its own.
Live frames, history frames and a Team's or an Org's presentation messages carry it alike; a client shows the row's own text and
offers the preface, a blank line and that text as "Show the full message".

### Team interrupt and tool decisions

`INTERRUPT_GENERATION` carries `{command_id,agent_run_id}`.
`APPROVE_TOOL` / `DENY_TOOL` carry `{invocation_id,agent_run_id,reason}`.
These controls are active-only and never restore stopped work. A peer run's Retry
is `RETRY_PEERS` on `/ws/run-status` (it replaced `REFRESH_REMOTE_TASK_EXECUTIONS`).

`AGENT_COMMAND_ACK` for Team interrupt repeats the exact `command_id` and
`agent_run_id` with `accepted`, or `rejected` / `failed` with a `code` and
`message`. A client accepts the response only when both match its pending
command. Acceptance confirms request admission; later runtime events own
terminal status.

**A user's Stop with nothing to stop is accepted** (autobyteus-533), on every
stream that takes `INTERRUPT_GENERATION` (`/ws/agent`, `/ws/agent-team`,
`/ws/agent-org`, `/ws/agent-collaboration`, `/ws/peer-run`): the run has no
active turn, its turn ended in the runtime before the interrupt reached it
(every backend answers `NO_ACTIVE_TURN` then), or the run, Team or Org is not
running (`RUN_NOT_ACTIVE`, or not active on this node). Its goal, nothing
generating, holds, so the answer is `accepted` and the run is not started or
restored. One rule applies it at these command boundaries
(`userInterruptOutcome`, `services/agent-streaming/user-interrupt-outcome.ts`);
the domain `AgentRun.interrupt()` keeps answering `NO_ACTIVE_TURN` to its
internal callers (termination, the root shutdown fence). Every other answer that
is not `accepted` is a real failure. A malformed command or a target that is not
a member of the addressed root stays rejected.

## Row Times

The node records the time of every row a client shows, and a client only shows it
(autobyteus-628). A viewer's own clock never places or stamps a row, so a phone
whose clock is behind still draws the user's message above the agent's reply.

- **`occurred_at`** (ISO 8601 UTC, `serverTimeSchema` in
  `@autobyteus/agent-presentation-contracts`) is the time the run's node recorded
  the event. It is required on the messages a client turns into a row:
  `SEGMENT_START`, `SEGMENT_CONTENT` (and each item of a `SEGMENT_CONTENT_BATCH`),
  `TOOL_APPROVAL_REQUESTED`, `TOOL_APPROVED`, `TOOL_DENIED`,
  `TOOL_EXECUTION_STARTED`, `TOOL_EXECUTION_SUCCEEDED`, `TOOL_EXECUTION_FAILED`,
  `TOOL_EXECUTION_INTERRUPTED`, `TOOL_LOG`, `SYSTEM_TASK_NOTIFICATION`, `INTER_AGENT_MESSAGE`, `ERROR` and
  `COMPACTION_STATUS`, on `/ws/agent` (including the snapshot's `frames`),
  `/ws/agent-team` and the Org and collaboration streams, which share the per-type
  payload schemas (a root's view carries an agent's status and token usage only, C-6). A timed message a stream handler builds itself, without an
  `AgentRunEvent` (a stream's own `ERROR`, such as `createErrorMessage`'s), is stamped by
  that producer with the node's time when it builds it.
- **`accepted_at`** (ISO 8601 UTC) on each entry of an `AGENT_INPUT_STATE` is the
  time the node admitted that input. `MEMBER_INPUT_MESSAGE` keeps its `received_at`.
- **One stamp, one place.** `AgentRun` stamps every event it delivers to its
  listeners exactly once (`stampForDelivery`, `AgentRunEvent.occurredAt`, epoch
  ms): the processed pipeline, the input state, the canonical status and the
  subscribe snapshot all pass through one delivery method, and an event that
  already has a time keeps it. The three mappers only format it. A timed event
  without a time is a producer bug and fails loudly.
- **A client refuses a timed message without `occurred_at`** (the web's
  `messageParser`) and stamps nothing with its own clock. A peer run's frames are
  relayed unchanged, so its times are its own node's.
- This is a clean cut across versions (DESIGN.md rule 9): a client of an earlier
  release cannot read a node of this one, and the reverse. The desktop app, its web
  UI and the node ship from one release.

## Connection And Restore

A standalone connection binds to the durable run ID, emits `CONNECTED`, projects
current status, and subscribes if a runtime is active. It does not restore or
start the runtime. A Team connection resolves through
`TeamRunService.resolveActiveTeamRun(...)`, because the Team container owns
supported restore. It may restore an unmanaged persisted root, but it does not
create a replacement while the exact root is still manager-owned and
stopping/non-command-active. Team event and lifecycle listeners bind before a
fresh snapshot is read, preventing create/restore/termination races.

If a send materializes or restores a runtime, the existing socket is rebound to
that stream. Command overlays remain until command-correlated runtime evidence
or coordinator failure replaces them.

A standalone run's stream takes commands only after its `CONNECTED`: a command
sent while the session connects is answered `ERROR` `SESSION_NOT_READY`, so a
client sends only on a bound stream and waits for the command's
`AGENT_COMMAND_ACK` (autobyteus-540). Its `AGENT_STREAM_SNAPSHOT` (on every
connection, including a rebind) carries `input_state`: for an active run the
run's current input state, which includes a message the run holds until its
running turn ends (queued, forwarded or held input stays in it until that turn's
end); `null` for a stopped run and for a peer's relay of the run, which cannot
tell. A client whose send lost its answer with the connection reads the
snapshot's `frames` (the stored window's history frames, then its unconfirmed
turns' frames; autobyteus-688 C-1) and its `input_state`: a message found in any
of them was delivered; a message missing from a snapshot that has an
`input_state` was not; a missing message with `input_state: null` is unknown.

Manager lookup distinguishes a command-**active** root from a **managed** root
still owned during initialization, Stop, or a nonterminal Stop failure. The
wire `TEAM_RUN_LIFECYCLE {is_active}` reports manager ownership, remains true
through Stop, and becomes false only after exact unregister. Leaf
`AGENT_STATUS: offline` is not root terminality.

Stop and permanent history deletion are not one protocol operation. Stop
terminates the exact admitted recursive runtime and retains its stored history;
only after authoritative terminal inactivity may the user separately confirm
Delete on the `READY` history row through the GraphQL/history catalog boundary.
The Team WebSocket defines no Delete command, combined confirmation, or
stop-then-delete sequence.

## Client-Bound Content Cadence

Every chat socket sends through its own presentation-only egress
(`AgentStreamWebSocketEgress`), after the root's snapshot barrier. The first
pending content opens a fixed window using
`AUTOBYTEUS_STREAMING_CONTENT_FLUSH_INTERVAL_MS` (the Live response streaming
setting; default 500 ms, range 100–2,000 ms). A changed setting applies to the
next newly opened window.

Standalone `/ws/agent` (unsequenced):

- adjacent content coalesces only when every payload field except `delta` is
  deeply equal, so exact execution/turn/segment/type identity remains distinct;
- `CONNECTED`, acknowledgements, token usage and running/initializing status
  pass immediately without sealing or resetting pending content; exact repeated
  statuses are suppressed; and
- lifecycle, tool boundaries, errors, terminal status, completion,
  interruption, and unknown types flush earlier content first.

`AGENT_INPUT_STATE` is sent only for a revision the subscriber has not yet
received (its subscribe snapshot counts), so routine event batches do not end a
window early; a new revision is a boundary that flushes earlier content first.

An agent's own sequenced stream (`/ws/agent`, numbered by `AgentStreamSequence`).
Nothing may leave a sequence uncovered or overtake earlier sequences, so the rules
differ:

- while a window is open, content of its segments joins one pending batch
  (`SEGMENT_CONTENT_BATCH`) with one ordered item per content identity (turn,
  segment, type), in order of first appearance; each item's text stays in order;
- a status identical to the last status this connection forwarded or absorbed is
  absorbed into the batch's range while a batch is pending; with no pending batch,
  or with no earlier status on this connection, it is forwarded;
- at the window's end, or when any other sequenced message or a sequence that
  does not continue the range arrives, the batch leaves as one frame covering
  everything it absorbed; the other message follows it;
- only `CONNECTED` and `AGENT_COMMAND_ACK` (unsequenced) may pass a pending
  batch. Token usage, statuses that changed, `ERROR`, lifecycle and every other
  message flush it first; and
- clients apply a frame only when its first sequence is the next expected one,
  then continue after its last.

A root's view (Team, Org, Agent collaboration) carries no agent content
(autobyteus-688 C-6): its frames leave as published, each covering its one
sequence.

This cadence does not affect runtime listeners, memory, history, file-change
projection, application output, the Team lifecycle observer, inspections, or
Team adaptation: they read the root's events directly and unthrottled.

## Error And Close Semantics

- missing/unrestorable run: `AGENT_NOT_FOUND` or `TEAM_NOT_FOUND`, close `4004`;
- resolved run with unavailable stream: `*_STREAM_UNAVAILABLE`, close `1011`;
- malformed Team DTO or wrong/missing execution address: reject without
  compatibility repair;
- server-initiated close (an inactive root, a projection failure): the closing
  `ROOT_LIFECYCLE` or `ERROR` is sent through the egress, which sends pending
  text first, and then the socket closes. A root `lifecycle` event takes a root
  sequence but leaves as the unsequenced `ROOT_LIFECYCLE`; an inactive root
  ends the stream;
- socket loss: dispose connection-local cadence/status filter state; do not
  claim delivery or replay of unsendable buffered output.

## Related Documentation

- [Agent Streaming](../modules/agent_streaming.md)
- [Agent Execution](../modules/agent_execution.md)
- [Agent Team Execution](../modules/agent_team_execution.md)
- [Streaming Parsing Architecture](./streaming_parsing_architecture.md)
- [Run History](../modules/run_history.md)

## Background inspection is not a stream lifecycle

The typed `agentBackgroundTaskView(agentRunId)` GraphQL query provides a read-only
selected-run snapshot for Codex. It uses an observational published-run lookup
and exact-instance/active recheck, never restoring a run. Claude, Antigravity and
AutoByteus (native `run_bash` background commands and `&` jobs) use the
background-task stream (`BACKGROUND_TASK_UPDATED`) and its store instead. No new WebSocket
event, streamed task status, idle timer reset or process-control permission is
introduced. View-only `unknown` does not extend the streamed lifecycle enum.
