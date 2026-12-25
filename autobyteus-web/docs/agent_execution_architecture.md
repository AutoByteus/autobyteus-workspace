# Agent Execution Architecture

## Overview

This document outlines the end-to-end architecture of how Agent and Agent Team executions are managed in the frontend. The architecture has evolved to offload complex parsing to the backend. The frontend now acts as a **Renderer** of structured events rather than a parser of raw text.

For `antigravity_cli`, the backend converts provider steps into these same
structured events; the frontend does not parse AGY stream-JSON. AGY always
runs with auto-approve: every launch and configuration surface shows the
auto-approve control on and locked for `antigravity_cli`
(`isAutoApproveLockedForRuntime`) and submits `autoExecuteTools: true`. AGY tool `DONE` without explicit error renders canonical
success, but must not be labeled as a verified shell exit-zero; explicit
denial/error remains non-green. The server-owned runtime contract is in
[Antigravity CLI Runtime](../../autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md).

For newly recorded AGY native calls, existing Activity Arguments render the
typed inputs already supplied by canonical events and saved projections. The
frontend does not read native transcripts, infer omitted fields or repair old
calls. Live and reopened cards therefore use the same recorded input snapshot;
unsafe or unavailable detail remains the backend's verified summary. This adds
no diff/output recovery, completeness badge or new expand/collapse interaction.

For `grok_build` (Grok Build over ACP stdio), the backend likewise converts
ACP session updates into these structured events, with Grok tools under
canonical names (`run_bash`, `write_file`, `edit_file`, and Agent Tools such
as `send_message_to` instead of Grok `use_tool`). Grok launch drafts use the
standard auto-execute default (off); with it off, Grok permission requests
arrive as ordinary tool-approval requests answered allow-once/reject-once. A
denied tool renders as denied and the turn as completed. The server-owned
contract is in
[Grok Build Runtime](../../autobyteus-server-ts/docs/modules/grok_build_runtime.md).
`deepseek_harness` (DeepSeek Harness, `dsh`, over ACP stdio) goes through the
same conversion. dsh asks for approval only to escalate out of its sandbox;
with auto-execute off, those requests arrive as ordinary tool-approval
requests. See
[DeepSeek Harness Runtime](../../autobyteus-server-ts/docs/modules/deepseek_harness_runtime.md).
The opt-in web-equivalent restart journey has also verified that a fresh
browser can focus the original Team/direct Org/nested Org member after a clean
backend process restart, display its old answer, send a new message, and keep
both answers visible. This does not assert Electron-shell or crash recovery.
For a large AGY AgentOrg launch, the backend validates every placement with
request-local catalog sharing and an asynchronous bounded CLI probe; the
frontend does not run discovery itself. A failed probe is reported as a safe,
addressed `createAgentOrgRun` message and rendered in the existing launch
alert, distinct from a valid catalog missing the selected model. The launch
control leaves its loading state after either failure. A real-browser
18-placement regression observed active persisted topology and responsive
health during delayed discovery, plus finite safe timeout/nonzero/missing-
model alerts. This remains web-equivalent evidence, not a manual packaged
Electron journey.

The data flow follows a top-down approach:

1.  **Orchestration Layer (Stores)**: Manages lifecycle, user input, and WebSocket streaming connections.
2.  **Server WebSocket Egress**: Shapes fine-grained canonical content into a
    configurable client-delivery cadence while preserving semantic boundaries.
3.  **Service Layer (Event Routing)**: Immediately dispatches the already-shaped
    structured WebSocket events to specific handlers; it owns no second timer.
4.  **Segment Processing And Presentation**: Updates reactive state immediately,
    uses cheap escaped text while text/reasoning is active, and selects rich
    Markdown when the segment or message is complete.

```mermaid
graph TD
    User-->|Input| Store[Pinia Store Layer]
    Store-->|Mutation| Backend[Backend API]
    Backend-->|Canonical run events| Egress[Server WebSocket Egress]
    Egress-->|Shaped content and semantic events| Service[Service Layer]
    Store-->|Connection and context ownership| Service
    Service-->|Immediate dispatch| Handler{Event Handlers}

    Handler-->|Segment Created/Updated| Context[Agent Context State]
    Handler-->|File changes / outputs| RunFileChangeStore[Run File Change Store]
    Handler-->|Team communication messages| ParticipantMessages[Collaboration Participant Messages]
    Handler-->|Activity Log| ActivityStore[Activity Store]
    Handler-->|Background task snapshot| BackgroundTaskStore[Background Task Store]
    Handler-->|Token usage| UsageMeterStore[Token Usage Meter Store]

    Context-->|Reactivity| UI[Vue Component UI]
    RunFileChangeStore-->|Reactivity| UI
    ParticipantMessages-->|Reactivity| UI
    ActivityStore-->|Reactivity| UI
    UsageMeterStore-->|Reactivity| UI
```

---

## Level 1: Orchestration Layer (Stores)

The Pinia stores act as the primary interface for the UI components to interact with the agent backend. They are responsible for initiating actions (Mutations) and listening for updates (WebSocket streams).

### `agentRunStore.ts` (Single Agents)

- **Role**: Manages the execution lifecycle of individual agents.
- **Key Actions**:
  - `sendUserInputAndSubscribe()`: After validation, immediately begins a local user submission by appending the user message, clearing the composer/staged context files, and setting `isSending`. For a new temporary run it calls `PrepareAgentRun` to create a durable prepared run identity without starting runtime, promotes the local context to that run id, finalizes attachments, opens the WebSocket stream, waits until it is bound (`ensureAgentStreamConnected`: the node's `CONNECTED` on the current connection, not the open socket; 10 s), and sends `SEND_MESSAGE` with required `message_id` / `dedupe_key`, awaiting the node's acknowledgement (autobyteus-540, see "A message that does not reach the node" below). Existing inactive runs are not restored before send (the server has no GraphQL restore); backend `SEND_MESSAGE` owns restore/start/send lifecycle. Finalized attachment locators reconcile onto the same canonical reactive UserMessage retained by the submission handle and visible conversation, updating its mounted chip rather than a raw alias or duplicate row. The current first text Send/Open scope is recorded below; storage and opener behavior are unchanged. The visible lifecycle status remains backend-owned and comes from streamed `AGENT_STATUS` / `AGENT_COMMAND_ACK.status` payloads, not a frontend lifecycle placeholder.
  - Activation-pending marker (`markActivationPending` / `clearActivationPending` / `isActivationPending`): a send to a run the client does not consider live (a first send, marked with the permanent id right after promotion, or a resume of an Offline/Error run) is marked before the stream connects. History reconcile (`reconcileDiscoveredActiveRuns`) skips a marked run: a snapshot taken before activation must not disconnect it or apply Offline cleanup. The marker ends when a snapshot lists the run as active (`isActive || shouldConnectStream`), on a handled send failure (including the connect timeout), on a rejected `SEND_MESSAGE` ack (`AgentStreamingService` `onSendMessageCommandAck`), and on terminate/close. Live `AGENT_STATUS` events never end it: the backend reports `offline` as soon as the stream connects, before `SEND_MESSAGE`. `submissionPending` keeps its UI meaning and is not a reconcile guard. The workspace branch of `fetchRunHistoryTree` carries a request generation, like the Agent Org branch, so an older snapshot is never applied or reconciled after a newer one.
  - `connectToAgentStream(runId)`: Listens for real-time events specific to an agent run via WebSocket. For standalone runs, connect attaches to a durable run identity and receives backend status projection without forcing runtime restore; the later `SEND_MESSAGE` command performs backend-owned activation/restore when needed.
  - `interruptGeneration()`: Generates a fresh `client_interrupt_*` command id, sends the backend `INTERRUPT_GENERATION` control command through `AgentStreamingService`, and resolves with the Stop's `InterruptOutcome` (`not_sent` when the run has no stream). It presents nothing: `runInterrupt` owns what the user sees (see Interrupt dispatch below).
  - `terminateRun(runId)`: Sends backend `TerminateAgentRun` for persisted runs before local teardown, then disconnects the stream, marks the run inactive in history, and refreshes the history tree. A stop reports success when the node stopped the run: the local teardown still belongs to the run unless a known start instance differs from the current one, so an input-state that arrives during the stop (the interrupt's) does not count as another run (`sameRunInstance`, `utils/runInstanceOwnership.ts`; the same rule for a Team's members in `agentTeamRunStore`; autobyteus-458 REQ-011). Row-level terminate actions delegate here without selecting the row; follow-up chat recovery still uses the restore-aware send path rather than treating terminate as a local-only close.
  - `postToolExecutionApproval()`: Sends user decisions (Approve/Deny) for "Awaiting Approval" tool calls through the backend active-runtime approval command; it is not a restore or turn-starting operation.
  - `closeAgent()`: Cleans up local state and unsubscribes.

### `agentRunCollaborationStore.ts` (Standalone Agent-run children)

This store owns collaboration contexts, exact child selection and ephemeral
Team disclosure beneath standalone Agent runs. Disclosure is keyed by
`runId` and `teamRunId`, not a displayed name or shared logical address.
An absent choice means collapsed. Stored inspection and stream publication never open member lists; explicit
toggles retain their choices across same-session refresh/reselection. Fresh
frontend sessions start collapsed again. There is no automatic-opening helper,
suppression Set or policy callback.

`AgentRunTaskRows` uses the existing exact disclosure/selection actions;
`useTaskRootNavigation` deliberately reveals only its target Team and selects
its coordinator. Status, closure recovery, conversations and execution remain
separate from disclosure. Agent Team and Agent Org roots keep their own policies.

Disclosure and loading are separate. A stored inspection or stream snapshot
publishes the run's own context from its collaboration view alone
(`AgentRunCollaborationContext`): the run's own agent and its Messages tab (autobyteus-565: every message its agent
sent or received; the message event's parties name an agent the tab does not know yet).
The rows of the runs it delegated are the run's tree (`stores/runTreeStore.ts`, see
[Run trees](#run-trees-autobyteus-461)), drawn with no conversation, activities or
artifacts fetched, so their cost does not grow with the number of copies.

A delegated run is a run of its own (rule 2). Selecting its row opens it as its own
run (`stores/delegatedRunsStore.ts`, `ensureOpen`): its own context, conversation,
artifacts and stream, read by its own subject (`browse`: `run` for an agent run,
`teamMember` for a delegated team's member, `peerRun` for a peer's run on its node).
Unopened runs are never loaded; the view shows nothing of a selected run until its
own run is open. This replaced the per-child loading inside the delegator's view
(`buildAgentRunCollaborationContext` with one child context per child, and the
delegator-scoped `agentRunCollaborationMemberFileChanges`).
  A live event or a shown local message during
  the fetch retries the load within the same context, at most three attempts. Live
  presentation reaches every child's context, loaded or not. A failure is logged with the host and child
  and leaves the child unloaded, so selecting it again retries.
- **Shown content.** A republication carries a loaded child's shown conversation into
  the new context (not its loaded mark), so the opened copy does not flash empty.
  Until a copy loads, the center view shows its empty or previous conversation; there
  is no separate loading state. Held or queued input the view or the stream showed
  stays shown when the stored conversation arrives.

Host selection, collaboration publication and child readiness are distinct
boundaries. See [Projects](./projects.md#delegated-team-disclosure-under-agent-runs)
for the user interaction contract.

### `agentTeamRunStore.ts` (Agent Teams)

- **Role**: Owns Team launch, restore, exact execution focus, Team stream
  attachment, message submission, interrupt, and termination.
- **Key Actions**:
  - `launchDraft()`: synchronously admits the selected immutable draft before
    allocation, validates rooted member-address launch readiness, creates the
    backend TeamRun, hydrates its canonical topology/execution state, transfers
    draft inputs, promotes the draft exactly once, and releases the launch lock
    on success or failure. Pending edits, focus/input/workspace/removal/clear,
    selection changes, and duplicate launch allocation are rejected.
  - `connectToTeamStream(rootTeamRunId)`: attaches one `TeamStreamingService` to
    the root TeamRun and its canonical `AgentTeamContext`, for the open Team run
    whether it runs or not (autobyteus-461 SR-045: a stopped Team's child rows are
    runs of their own, so its view keeps its stream; connecting never starts it).
    Transport readiness is separate from root Team liveness and leaf Agent status.
    The service accepts the initial structural snapshot as its sequence base, and
    each later in-band snapshot (the Team started or stopped) as a new base, and
    then requires exact next-sequence admission for every live execution message. The first gap is
    rejected before Team or Agent conversation mutation, enters the persistent
    `reopen_required` phase once, closes the stale transport, and blocks commands
    and ordinary reconnect rather than silently dropping later output. An invalid
    in-band snapshot on a stream past its candidate readiness (one that cannot be parsed,
    comes in a wrong phase, names another base, or that the view rejects) is treated like a
    gap, because the view can no longer be trusted: the stream enters `reopen_required`
    (autobyteus-654 H3); any other invalid message is logged and dropped.
  - A Team stream that needs recovery recovers by itself, on desktop and phone,
    with no reselect (autobyteus-541), as the Org stream does. The service
    enters `reopen_required` once and its required option `onStreamRecoveryRequired`
    publishes `required` for the Team to `stores/teamStreamRecoveryStore.ts`
    (`required` → `recovering` → `exhausted`, cleared at the commit or when the
    Team's stream is disconnected); publishing with no owner registered throws,
    so a missing wiring fails loudly. The one owner,
    `services/runOpen/teamStreamAutoRecovery.ts`, is started by the client plugin
    `plugins/teamStreamRecovery.client.ts` (the desktop and the phone load the same
    app). It watches the store and runs one recovery per Team on the shared reconnect
    schedule ([Live Run Stream Reconnection](#live-run-stream-reconnection)). Each
    attempt is `reopenTeamRunAfterStreamLoss` with `selectRun: false`; success ends
    the recovery, a failed attempt calls `connectionLost()`, and at the fifth
    consecutive failure the state becomes `exhausted` and the attempts go on. A Team still
    in its turn (`TEAM_STREAM_RECOVERY_WAIT`) is waited for: it is asked again every 10 s
    (`waitAndAttemptAgain`) and never counted as a failure (autobyteus-654 H4). A
    recovery ends without counting a failure when the Team's context is gone or its
    current service no longer needs one. A stopped Team's open view keeps its
    stream, so it is recovered too.
  - The verified replacement is the one a reselect always ran: a root execution
    checkpoint, a second checkpoint, and then the focused member's own stream on the
    committed context (autobyteus-688 C-6). It refuses to commit while the Team has open work
    (`TEAM_STREAM_RECOVERY_WAIT`, a wait, not a failure) or when the checkpoint changed
    (`TEAM_STREAM_RECOVERY_CHECKPOINT_CHANGED`, a failed attempt that tries again), so a
    gap in the middle of a long turn recovers only after the turn ends, and the
    "could not recover" notice does not show while the Team is only working. A user's own reselect that meets either shows
    the localized wait or retry message (`stream_recovery_wait`, `stream_recovery_retry`:
    the Runs view, the run list and the phone's run opening) and leaves the failed
    context selected. A member open that meets the retry message because the recovery
    committed meanwhile (the run tree, an in-app execution link) does not show it at once:
    it waits for the recovery to end (`TEAM_RECOVERY_OPEN_WAIT_MS`, 30 s; at once when the
    recovery is `exhausted`), then retries once on the context the recovery committed,
    still under the same selection intent; otherwise the message shows as before
    (autobyteus-654 H2; `stores/runHistorySelectionActions.ts`). Only a candidate stream whose snapshot base
    equals the stable checkpoint atomically replaces the failed service and the
    fully hydrated context. `reopenTeamRunAfterStreamLoss` is single-flight per Team:
    a user's reselect during a recovery joins it, then loads and focuses the member
    the user chose (when the joined recovery failed, it runs its own attempt).
    A member the user moved to while the recovery's read ran, by any path (the run
    tree, an execution link, a mounted Team's inspection), stays focused: the commit
    reads the focus from the context being replaced and
    `keepFocusAcrossRecovery` focuses that member on the recovered context once its
    own stream's first snapshot is applied (DEC-016).
  - The page's own state survives the commit. In the same synchronous commit of
    `agentTeamRunStore.replaceFailedTeamStream`, for every member in both contexts
    (by agent run ID), `carryAgentContextPageState` moves the draft being typed
    (`requirement`, context file paths, requested skills and mentions), a returned
    draft's `messageNotDelivered`, `collaboratorAddFailure` and `submissionPending` to
    the new member context; a member that left the tree loses them. `interruptPending`
    is not carried: the failed service settled its Stops (`connection_lost`) first, and
    the new context's status decides the button.
  - While a Team stream recovers, its members keep their last known status, Stop
    answers `not_sent` ("Stop was not sent: not connected…"), and a send waits in
    `ensureTeamStreamConnected` (up to 10 s, for the Team's current service, which
    after a commit is the replacement; never "Select this Team member again"). A send
    in flight follows the member: when the wait returns, and again before a failure is
    shown, `sendMessageToFocusedMember` resolves the member's current context, and
    `retargetLocalUserSubmissionContext` moves the handle there (a shown message's
    row moves unless the server's echo is already there; a held send with mentions
    shows no row until the root accepts it), so the outcome lands on the context the
    user sees. Past 10 s the send ends `not_sent` with the text back (autobyteus-540).
    Only at `exhausted` do the Team views (desktop `TeamWorkspaceView`, phone
    `MobileRunTargetView`) show the localized notice
    `workspace.team.recovery.exhausted` ("Live updates could not recover automatically.
    Select this Team member again to reload the complete conversation."); a commit
    clears it.
  - `sendMessageToFocusedMember()`: uses the focused exact
    `TeamExecutionAddress` (`rootTeamRunId`, ordered `taskTeamRunIds`, rooted
    `memberAddress`, and nullable `taskAgentRunId`). It launches or restores when
    necessary and resolves the focused AgentRun through the canonical execution
    view to an exact attachment location (`containingTeamRunId` plus canonical
    `agentRunId`) before local admission. Draft attachment ownership remains
    launch/root scoped, while the `team_member_final` owner uses that containing
    TeamRun; a task-Team Agent below the flat configured root must not substitute the
    root TeamRun id. It then begins one local submission,
    finalizes attachments, and emits `SEND_MESSAGE` with `execution_address`,
    required `message_id`, and required `dedupe_key`. Missing execution location
    and invalid, stale, non-Agent, or cross-root identity fail closed; there is
    no root-id, structural-template, route-key, display-name, or generated-id
    fallback.
  - `interruptFocusedMemberGeneration()`: emits `INTERRUPT_GENERATION` with a
    fresh command id and the exact execution address. `TeamStreamingService`
    settles the pending command with its `InterruptOutcome` only when
    `AGENT_COMMAND_ACK` matches both (`runInterrupt` presents it; see Interrupt
    dispatch). Accepted acknowledgement is admission, not an optimistic status
    change.
  - `postToolExecutionApproval()`: reuses the exact execution address captured
    from the authoritative `agent_execution` event. It never rebuilds a target
    from current focus or invocation-id/display aliases.
  - `terminateTeamRun()`: calls backend termination before local teardown for a
    persisted TeamRun and preserves the active local state on failure.

### `agentOrgRunStore.ts`, `agentOrgContextsStore.ts`, And `agentOrgLaunchDraftStore.ts`

- **Role**: Keep AgentOrg definition/configuration, root lifecycle/history, and
  live execution context separate from the standalone Team store.
- `agentOrgLaunchDraftStore` (formerly `agentOrgRunConfigStore`) owns the Org
  launch page's draft: phases (`preparing` → `ready` → `launching`), the Org
  card's settings with a `RunWorkspaceChoice` (temp workspace by default), sparse
  placed-Team and exact-Agent overrides, a placed Team's own workspace, and
  readiness through the shared `resolveScopesReadiness` rule. `launch()` hands
  a snapshot to the stateless `agentOrgLaunchService`, which resolves or creates
  the workspaces, serializes the placements and calls
  `agentOrgRunStore.launch()`. See
  [Agent Orgs](./agent_orgs.md#org-launch-page).
- `agentOrgRunStore.launch()` sends one complete projected payload and records
  only the returned `agentOrgRunId`. `restore()`, `terminate()`, and
  `fetchHistory()` use the AgentOrg GraphQL operations and the
  `root_subject_kind: "agent_org"` history projection.
- `agentOrgContextsStore` owns one `AgentOrgStreamingService` per open Org, active
  or stopped (autobyteus-461 SR-045: a stopped Org's child rows are runs of their
  own; its stream serves the stored mode and takes an in-band snapshot when the Org
  starts or stops).
  Launch establishes the full coordinator-free scope without focus; `select()`
  later focuses an exact Agent or mounted Team. A mounted Team selection resolves
  to its direct coordinator but does not create a standalone Team lifecycle.
- The store also owns the session lifetime of every opened Org root and its exact
  member `AgentContext` objects. Ordinary workspace navigation, a root change, or
  `AgentOrgWorkspaceView` unmount changes presentation only; it must not release
  that retained state. Full `releaseContext(orgRunId)` cleanup is reserved for an
  authoritative successful archive/delete boundary (or application-session
  teardown), and it remains deferred while an owned operation or submission is
  completing.
- `AgentOrgStreamingService` fails closed on current-generation correlation,
  schema, root, sequence, snapshot-barrier, or acknowledgement violations. It
  retires that exact generation, schedules transparent recovery before asking
  the browser to close the retired socket, and uses application close code
  `4000` (`1002` is reserved and is never sent by the browser client). A stale
  socket cannot reacquire ownership or mutate the replacement context.
- Transparent recovery is private and automatic-only; no public/manual
  **Reconnect** control is exposed. It checkpoint-verifies and hydrates a
  replacement candidate, atomically publishes the verified context while
  preserving exact focus, and clears any prior notice only after success. The
  attempts follow the shared reconnect schedule
  ([Live Run Stream Reconnection](#live-run-stream-reconnection)). They never
  give up while the page is visible. At the fifth consecutive failure the
  service shows one localized notice and rejects readiness, and recovery goes
  on.
- These stores never import the Team draft/config store as configuration
  authority, synthesize an Org coordinator, or convert AgentOrg persistence into
  Team V2 state.

### AgentOrg Workspace Subject And Current-Member Configuration

Standalone Agent/Team selection and AgentOrg selection are mutually exclusive
center subjects. `AppLeftPanel` routes a running-run selection through
`resolveSelectionRoute()`: a standalone agent run opens `/chat?id=<runId>` (see
`chat.md`) and a team run opens query-free `/workspace`, so selecting a run
removes any stale AgentOrg query before the standalone selection owns the
center. In the reverse direction,
`useWorkspaceHistorySubjectActions` clears the standalone selection before it
connects/selects the exact Org context and publishes the typed AgentOrg route.
URL, center content, and one highlighted history row consequently describe the
same root/member for active, inactive/Restore, and return transitions.

Composer text and selected context files are local fields on the exact
`AgentContext`. Standalone Agent, standalone Team-member, and AgentOrg-member
contexts therefore retain independent unsent drafts across supported navigation
for the current application session, for both new and existing runs. AgentOrg
retention is keyed by exact Org root plus AgentRun identity; a same-root member,
another Org, Agent, or Team cannot receive the draft or a delayed upload that was
captured for another owner. A successful send still clears the admitted draft,
and rejection still restores only an untouched draft while newer edits win.
Stopping a run does not discard the draft. A successful archive/delete releases
the owning local context; reload/restart persistence and a longer draft-file TTL
are not part of this frontend lifecycle contract.

`AgentOrgWorkspaceView` keeps **Edit config** and **New** separate. Gear on any
configured direct or mounted-Team Agent normalizes immediately to the enclosing
`{ kind: 'agent_org', orgRunId }` existing-run subject. `ExistingRunConfigEditor`
loads the stopped canonical tree and renders the shared AgentOrg configuration
form. Tool policy remains locked, and so does the Org root's own agent runtime; a direct or mounted-Team Agent can switch its agent runtime
with its model while the Org is stopped. Workspace remains locked for the
Org root, direct Org Agents, and individual Team Agents; an eligible stopped
Org exposes the mounted Team's existing Workspace Directory selector. One Save
submits compatible model/settings patches plus mounted-Team workspace patches
as one aggregate command. A Team workspace patch updates that Team default and
every configured child without changing siblings, historical task snapshots,
run identities, provider bindings, or existing launch drafts. The center store's
**Back** action returns to chat/Event Monitor without changing focus. **New**
remains a fresh AgentOrg launch route and never reuses the stopped editor's
persistence path.

After canonical publication, an AgentOrg member's Files target is explicit. A
known workspace id is passed normally; an unresolved saved target is represented
as `null`, causing `FileExplorerLayout` to omit both the tree and editor instead
of falling back to an unrelated active workspace or retained launch draft.
`FileExplorer` registers metadata on demand and observes target identity,
metadata readiness, canonical root and panel visibility as separate reactive
inputs. Same-id metadata arrival must therefore retry activation. Every current
attempt settles loading or error state, stale async completions cannot reacquire
the target, and inactive/unmounted consumers release their live-session lease.
Reopening Settings may refresh canonical metadata, but Files recovery never
replays the configuration mutation.

### Org Observational Inspection And Deliberate Continuation

History selection reads the exact retained package without Restore or provider
activation, and the open Org's view keeps its stream. `agentOrgContextsStore.accessFor`
distinguishes live, continuable inactive configured Agents, and delegated children,
which take input over the view's stream whether the Org is active or stopped (each
is a run of its own; a message wakes only it). A deliberate configured Send goes
over the same stream and the server starts the Org on that input (autobyteus-461
SR-046); the client makes no Restore call. A member whose own send is pending is
`read_only` until the send is acknowledged, refused or failed. `accessFor` reads that
pending-send registry (`submissions`) as tracked state (a `shallowReactive` Map), so the
composer follows the end of the send even when the Org's view takes a new snapshot
meanwhile (a unit's liveness change publishes one in-band): with an untracked registry,
a snapshot published during the send left the composer read-only, Stop disabled and Send
never back, until the view was reopened (autobyteus-684). Captured AgentContext/AgentRun/owner and
newer drafts are preserved across failure. Existing
reopen-required copy takes priority over generic historical recovery text.
Successful Stop keeps the same monitor, immediately publishes inactive activity,
then stages final retained content. Exact Org history and inspection queries use
scoped `queryDeduplication: false`; logical generation
checks alone do not prove a response was acquired after Stop. Staged activity
replacement remains guarded by current generation and activity revision, with
no global client switch or new persistence/lifecycle owner.

### Retained Activity After Termination

Runtime termination and Activity disposal are separate responsibilities. Successful
Team termination keeps the open view's stream (its stored-mode snapshot follows) and
applies existing Offline/terminal cleanup to the Team's own members, not its child
rows (runs of their own), without clearing any retained member's Activity. Standalone Agent termination
also keeps its Activity; Org termination retains the monitor and uses its existing
staged inspection owner. Do not replace these distinct lifecycle paths with a
shared stop-time cache or a provider restart merely to display history.

Completed tool arguments/results and System instructions remain inspectable for
the same selected run without Send, reload or refocus. Activity remains keyed by
exact AgentRun identity: another member's entries must not fill an empty member's
panel. The view's window (autobyteus-688 C-5) still applies; this is
not a new unlimited event journal or a promise to freeze all final event updates.
A rejected/failed Stop preserves retained content and existing uncertainty/error
handling; failure alone must not be presented as confirmed Offline.

Historical cards do not authorize execution. Existing Team inline conversation
approval buttons can still look enabled after Stop; an old decision reaches the
server over the kept stream and is refused for a stopped member (`TEAM_RUN_STOPPED`),
starting nothing. A later deliberate Send goes over the same stream: the server
starts the Team on that input and the view continues after one in-band snapshot.
Compare exact Activity identities to detect duplication: a legitimately new
System capture or tool event is new Activity, not a duplicate of an old card.

### Stopped-Run Follow-Up Recovery

Single-agent and team follow-up chat share the same backend-owned recovery
principle, but the standalone runtime activation boundary is now the
`SEND_MESSAGE` command:

- frontend single-agent stores do not restore a run before sending (the server has no GraphQL restore: a stopped run is restored by the `SEND_MESSAGE` itself); team stores may still use the team restore/resolve path owned by the team container;
- standalone WebSocket connect can attach to an inactive durable run identity without restoring it, and standalone `SEND_MESSAGE` is the backend-owned recoverable command that publishes `initializing`, restores/activates, and forwards the message;
- team WebSocket connect and `SEND_MESSAGE` remain restore-aware through the team container, so follow-up chat can still recover stopped-but-persisted team runs when the frontend cache is stale, missing, or was updated after a local stop;
- accepted follow-up messages mark the run/team active in run history and refresh the history tree; and
- interrupt/tool-approval control messages are active-only and should not be used as implicit restore operations.

Tool approval controls use the selected active context only. Inline approval
buttons route `APPROVE_TOOL` / `DENY_TOOL` through the appropriate streaming
service. A Team or Org member's tool card is in the member's own view, folded
from its own stream (autobyteus-688 C-6), so the decision names that member's
AgentRun: approval/denial goes on the root's stream as
`{invocation_id, agent_run_id, reason}` for the view that shows the card. A
focus change cannot retarget the command. Missing or malformed execution identity fails closed; the frontend does
not reconstruct it from member paths, route aliases, generated instance ids, or
invocation ids. Authoritative lifecycle remains the backend's later
`TOOL_APPROVED`, `TOOL_DENIED`, `TOOL_EXECUTION_*`, `ERROR`, and status events.
A visible tool card is not by itself approval authority.

**The composer's one button (autobyteus-925).** While the agent works, the run view's composer shows Stop when there is
nothing to send, and Send as soon as there is something; Enter only sends and never stops
(`resolveAgentPrimaryAction`, `AgentUserInputTextArea.vue`). A Stop asks only whether the run is `running`, whatever the
box holds (`activeContextStore.interruptGeneration`). A message sent to a working agent goes into its running turn:
"sending" (`submissionPending`) ends once the node has it, because the run may send no further status for hours (the
standalone `AGENT_COMMAND_ACK`; `acceptLocalSubmission` for Team, Org and held sends). A send that fails, or that the
node refuses, shows the message and its error as rows of their own (`showFailedSend` in
`services/agentStreaming/pendingTray.ts`): the running turn's cards are left alone, and a working agent keeps its status,
its waiting messages and its background task count.

Interrupt dispatch and interrupt result are control traffic, not lifecycle or
transcript events (autobyteus-533). The composer's Stop, on desktop and phone and
for every run kind, goes `activeContextStore.interruptGeneration` → `runInterrupt`
(`services/runInterrupt/runInterrupt.ts`) → the target's
`AgentInteractionPort.interrupt()`, which resolves with an `InterruptOutcome`:
`accepted`, `not_sent`, `connection_lost` or `refused` (the route of each run kind:
`agentRunStore` and `agentTeamRunStore` over their streaming services,
`orgInterruptOutcome` over the Org stream, the peer run's own `AgentStreamingService`).

- `runInterrupt` is the one owner of what the user sees. The press sets
  `AgentContext.interruptPending`, so `resolveAgentPrimaryAction` answers
  `stopping` (the button shows a spinner, "Stopping…", disabled) and a second
  press sends nothing. Stopping ends with the run's status (the first status
  that is not `running`, watched from the press), or with `not_sent`, `refused` or
  `connection_lost`. `accepted` (the node stopped a turn, or found nothing to stop)
  and `connection_lost` show nothing; `not_sent` and `refused` show one plain
  message naming the agent as the view does (`targetDisplayName`), never a run id;
  the node's detail goes to the console.
- The streaming services register the command id and exact target before send,
  answer `not_sent` for a non-connected stream or a send that throws, and settle
  each Stop once from its matching acknowledgement. They present nothing. A Stop
  waiting when the connection is lost is held (`HeldUntilRebind`) while
  the same service reconnects, and settled `connection_lost` only after the
  rebind's status is applied (agent and peer: the new connection's first
  `AGENT_STATUS`; Team and Org: the snapshot that makes the stream ready), so the
  composer stays Stopping until the current status decides; it is settled at once
  when the stream is closed for good (`disconnect()`, a non-retryable loss, a Team
  stream that needs reopening, an Org release or credential refusal).
- Nothing about a Stop appends an `ErrorSegment`, changes agent/member/root
  activity, retries, or fabricates a server acknowledgement.

`SEND_MESSAGE` acceptance is likewise admission rather than completion. Once an
exact live AgentRun exists, the server owns one ordered FIFO and may retain an
accepted entry while another turn or interrupt is active. The browser does not
choose provider start/append/wait policy, reject a second backend command as
"run busy", or infer a new turn id. It continues to correlate acknowledgements
by command/message identity and renders lifecycle from the later canonical
status/turn/error stream. Accepted waiting input is not duplicated locally when
the server later forwards or associates it with a turn.

A message that does not reach the node (autobyteus-540). The run stream takes
commands only after its `CONNECTED` (Team and Org: after their view snapshot), so
an agent send (standalone, delegated, peer) waits for
`AgentStreamingService.whenBound`, and every agent send resolves at the node's
`AGENT_COMMAND_ACK` for it. A send waiting when its connection is lost is held
and decided after the rebind's `AGENT_STREAM_SNAPSHOT` is applied: its `frames`
(the stored window's history frames, then its unconfirmed turns' frames, folded
by the stream handlers; autobyteus-688 C-1), then its `input_state` (the run's
current queued and held input, which the node puts in an active run's snapshot;
`null` for a stopped run and a peer's relay). The message is found by its id
(stored, live turn or queued) → delivered; missing with an input state → not sent; missing without
one → unknown. A final close settles held and waiting sends as unknown. Team and
Org classify their own transport failures the same way (not ready, socket refused
→ not sent; lost before admission → unknown). Every route ends in
`MessageNotDeliveredError` (`services/runSubmission/messageNotDelivered.ts`), and
the shared failure owner `failLocalSubmission` presents it once: for "not sent"
the shown message is removed; the draft (text, attachments, mentions, skill tags)
comes back when the box is empty; `context.messageNotDelivered` drives the plain
notice above the box (`MessageNotDeliveredNotice.vue`, desktop and phone), which
the next send or its dismiss clears; the run's status is left alone. A first
message of a new run keeps its prepared run, so it can be sent again on it.

A message not yet in a turn is not a row of the conversation (autobyteus-688
C-3): it waits in the run's pending tray (`AgentRunState.pendingMessages`,
`services/agentStreaming/pendingTray.ts`), which every feed shows after the rows
(`buildRecentEventMonitorPresentation`), never among them. The tray holds the
run's input state (queued, held, forwarded entries, each labelled) and this
page's own sends the node has not shown yet. An input's `USER_MESSAGE` row takes
its entry out (keeping what only the page knew, its mentions) and goes where the
fold reaches it, at its turn's start. So a message typed while a turn runs never
splits that turn's output, live as on a reload. A snapshot drops the own sends
the node has not shown (the snapshot is the truth the held sends are decided
from); its input state, when it has one, replaces the tray's entries. A failed
send no turn takes becomes a row, with its error after it.

### Runtime Status And Interrupt Authority

The frontend lifecycle model deliberately separates leaf status, root liveness,
and transport state:

- single-agent and exact leaf-agent status uses `offline`, `initializing`, `idle`, `running`, and `error`;
- single-agent `AGENT_STATUS` payloads are
  `{ status: "offline" | "initializing" | "idle" | "running" | "error", background_tasks_running: number, recoverableBlock?, agent_id?, agent_name? }`;
- `background_tasks_running` (autobyteus-448) is kept as `AgentRunState.backgroundTasksRunning`, and per agent and
  run state in `runStatusStore` from `/ws/run-status`; `utils/agentActivityPresentation.ts` is the one mapping from
  status and count to text, dot and icon: an `idle` agent with a count above 0 shows "Background task running" /
  "{count} background tasks running" with the active, non-pulsing dot; a Team row shows its agents' sum by
  busy > background > error > idle > offline (`teamActivityOf`). The Stop button and the input read the status
  word, not the count (with something to send, the button is Send);
- root team liveness uses `TEAM_RUN_LIFECYCLE { team_run_id, is_active }` and is
  stored as `AgentTeamContext.isActive`;
- WebSocket connection state is stored separately as `AgentTeamContext.isSubscribed`;
- the Stop button for a team member, as for a single run, comes from the selected
  member's most recent `AGENT_STATUS.status` (`running` shows Stop,
  `resolveAgentPrimaryAction` in `services/runSubmission/agentPrimaryAction.ts`),
  never from root liveness; and
- legacy transition-field names and detailed runtime
  phases such as `bootstrapping`, `awaiting_llm_response`, or `executing_tool`
  are not part of the frontend WebSocket status contract.

Runtime adapters may still use richer provider/native status internally. The
server boundary projects those details into the coarse API status from the
runtime-owned active-turn/snapshot source. `isSending`
remains a local submit-flight and disabled-input signal only; it must not be
used to show the stop button or to infer that an interrupt can be accepted.
When the backend accepts a standalone `SEND_MESSAGE` command for an inactive or
prepared run identity, `AgentRunCommandCoordinator` is responsible for
publishing non-interruptible `initializing` before slow restore/start/activation
work; the frontend displays that streamed status or `AGENT_COMMAND_ACK.status`
instead of inventing a lifecycle placeholder. Restored runtime readiness or a
restored status snapshot is not a frontend-visible replacement for this
overlay; keep showing backend `initializing` until command-correlated
`TURN_STARTED`, `AGENT_STATUS`, terminal/error, or coordinator failure evidence
arrives. When the backend accepts a
focused team-member command for an `offline` or `idle` member, the team backend
publishes member-scoped non-interruptible `initializing` before slow member
startup/send work.
Startup tokens such as `bootstrapping`, `starting`, `startup`, `initializing`,
and active `uninitialized` project as active non-interruptible
`initializing`; they keep send readiness blocked without granting the red
interrupt affordance. Active processing/tool/LLM tokens project as `running`.
When the selected context is a Team, text send and stop/interrupt dispatch use
the same focused exact `TeamExecutionAddress`, but remain separate commands.
`SEND_MESSAGE` carries that address with message/dedupe identity;
`INTERRUPT_GENERATION` carries it with a fresh command id. The focused address
must resolve to an exact Agent execution in the current root TeamRun. Missing,
stale, structural-Team, or cross-root targets are rejected locally or by the
strict server boundary instead of falling back to another member. Tool approval
uses the execution address recorded for the invocation rather than current focus.

Run-history refresh, active recovery, and run-open hydration must preserve an
already-live `initializing` or `running` single run or focused team member while
that live stream remains authoritative, but terminal `offline` or `error` history
projections replace a stale `running` even when a caller asks to preserve live
state, which removes the Stop button. A later live `AGENT_STATUS { status: "idle" }`
likewise removes it.

A history refresh of a run or Team whose context already exists changes no status
(autobyteus-541): the context keeps the last status shown, and its stream's snapshot
sets the truth. The refresh locks the context and reconnects a stream that is merely
disconnected; it does not write an `Initializing` placeholder (which had overwritten the
last status and disabled Send for nothing, for a standalone run and a Team member alike),
and a recovering Team stream is its recovery owner's, not the refresh's. Opening a run
that is live shows its real status: `openAgentRun` takes the run's own status as the
page knows it (`runStatusStore.statusOf`, the one the Runs row showed when it was
clicked) and uses `Initializing` only until the stream's first status when that is
unknown; never a `Running` placeholder, so an idle run never offers Stop at open. A stopped
run opens `Offline`. When another part of the page built the run's context while the open
read it, the open reads once more with the context it now holds; if that changed again, it
keeps and selects the current context and patches nothing. "changed before projection
commit" is no longer thrown, and only a failed read is an error.

Standalone run-history termination eligibility is a separate lifecycle fact from
the displayed five-state health value and from the Stop button. A current local run
in `error` remains active for the existing exact-run Terminate action until
termination succeeds or an authoritative inactive/offline result settles it. When
an Error live context overlays a persisted history row, it preserves that row's
authoritative `isActive` value: an active Error row remains red and stoppable, while
an inactive historical Error row remains red but exposes only the existing inactive
actions. A failed or rejected termination must leave the active Error row retryable;
only confirmed success marks the retained history row inactive. This policy is for
standalone run termination and does not alter TeamRun or generation-interrupt
authority.

Active team recovery and refresh must keep root liveness, transport state, and
member status separate. `isActive=true` does not imply that any particular
member is `running` or `initializing`; members keep their own scoped status or
default to `offline` until an exact `AGENT_STATUS` arrives.
Frontend reconciliation must never fan root activity out to member rows.

Every Team row in the Workspaces tree shows one universal, presentation-only
Team status. A Team reads like one big Agent: it shows the highest state among
the Agents it counts, ranked

```text
busy (running or initializing) > error > idle > offline
```

with the Agent status colours: busy is a pulsing blue dot, error red, idle
green, offline gray. Missing or unknown statuses count as offline. When the run
that contains the Team is not alive, the Team is offline whatever its Agents
last reported. A Team run's row, a delegated team included, shows that team run's
own status, computed on the server by its root from its own agents (autobyteus-461
SR-086 G-A4) and received on `/ws/run-status`; the client never folds it. An Org's
mounted Team, one of the Org's own parts, counts its members' statuses.

One web owner holds the rule:
`resolveTeamStatus(agentStatuses, runAlive): TeamStatus` in
`utils/workspaceTeamAggregateStatus.ts`. It returns `offline` when the run is not
alive. Otherwise it applies the shared contract fold (`foldTeamAggregateStatus`,
authority `live`) and maps `initializing` to `running`. `TeamStatus` therefore
has four values (`running | error | idle | offline`). Agent rows keep their own
five-state dot, so a starting Agent row stays amber while its Team reads busy.
No Team row calls the shared fold directly. Where the client folds (an Org's
mounted Team, a group row, a Team run's own rows), it passes the statuses and the
liveness to the rule:

- Team runs (`workspaceHistoryTeamBranchStatus.ts`): `teamRunStatus` is a Team
  run's row status, its own (`runStatusStore.runStateOf({ kind: 'agent_team' })`;
  offline until answered); `teamDefinitionGroupStatus` gives a TEAMS group row the
  highest status among its listed runs; `teamBranchStatus` folds the Agent rows
  beneath a Team row of a Team run's own execution rows.
- Delegated Team rows in every tree (Agent, Team and Org runs, the phone): a row of
  kind `team` or `peer_team` shows its team run's own status the same way, by the
  run ID the server named in its `statusIds`.
- Org runs: a mounted Team row folds its members' statuses (`resolveTeamStatus`
  over the row's `statusIds`), gated by the Org's own liveness. The Org root row is
  an Org, not a Team, and keeps its own dot.

These replaced the client-side folds over delegated rows
(`AgentRunCollaborationContext.listTaskRows`, `agentOrgTeamBranchStatus.ts`).

`TeamAggregateStatusDot` draws the status before the unchanged slate
people-group icon on stable rows (`WorkspaceStableExecutionRow`), transient task
rows (`WorkspaceDelegatedRunRow`, `team-status` prop), Org Team rows and
the TEAMS run and group rows. The dot is non-interactive. Each row's accessible
label and tooltip state the status in words. A restored Team run that is alive
but has no started member reads gray while its Stop button remains. Stop,
archive and delete availability is still driven by the run being alive, not by
the Team status.

The Team status does not change status authority. It is neither a Team-root
lifecycle nor a replacement for exact leaf `AGENT_STATUS`, `TEAM_RUN_LIFECYCLE`
or the AgentOrg root lifecycle. It is not persisted or transported, adds no
request or polling, and cannot affect focus, readiness, command admission,
interrupt/Stop, archive, delete or lifecycle decisions. A Team dot is only as
fresh as the Agent statuses it is built from. Standalone TeamRuns and Teams
inside them are live. Delegated Teams under an Agent run are live once that run
has been selected in the session, and show a one-time snapshot before that.
Teams inside an Org are live once the Org has been opened, and read gray before
that. The server's Project Task worker status keeps the shared fold unchanged,
so a starting delegated Team still reads `initializing` there.

Delegated task executions are task-scoped execution projections rather than
structural topology. Every Team Agent event carries one `agent_execution`
binding with `kind`, exact `execution_address`, and an `agent_run_id` only when
that execution owns an Agent runtime. A task-Agent address keeps the rooted
logical member and sets `taskAgentRunId`; a task-Team child appends the concrete
child TeamRun id to ordered `taskTeamRunIds` and carries the rooted child Agent
address. The strict contract contains no task instance ids, execution-kind
aliases, member/source path or route-key fallbacks, represented-Team compatibility fields,
or generated-run-id inference. Complete snapshots and live events reconcile
through the same execution model and exact serialized address.

A run that left the server's history is not a top-level row, even when this session still holds its context (it
was deleted or archived from another window or client). `runHistoryRetiredRuns` holds the retired run ids, and the
navigation projection builds top-level rows without them (`withoutRetiredRuns`): a run a history read listed is
retired when a later read no longer lists it although it would have (agent history lists only the newest runs per
agent, so a run that merely fell out of that window stays). A run listed again is shown again; runs no read has listed
yet (drafts, runs created this session) keep their local rows.

Delegated children are shown only in the global Workspaces/run-history tree,
as ordinary rows. That tree composes stable history rows with pure
renderer-only transient display rows from the execution view in
`AgentTeamContext.view`, keeps durable members visually solid, and renders
task-agent, task-team root, and task-team child executions inline with explicit
transient row kinds. AgentOrg mounted-Team rows use an unboxed filled user-group
icon and semibold name, while configured Agent rows retain their circular
avatar. Delegated (transient) rows under Agent, Team and Org roots use the
ordinary tree-row style: no border or tint at rest, `gray-50` hover, a 2px
`indigo-500` `:focus-visible` ring, and the same selected treatment as a member
row. A transient task-Team row uses an unboxed 16px `slate-500` filled
people-group icon (`heroicons:user-group-20-solid`) and a semibold name. Team
identity uses this group glyph regardless of configured or delegated
role, as the fallback of the one avatar component (`DefinitionAvatar`): where the
Team's definition has a picture, every row of it (member, delegated, a copy among
many) shows that one picture in the same slot (autobyteus-669; see
[Avatars](./agent_management.md#avatars)); existing image-first Team avatars remain unchanged. Project/Temp Task Team
workers and Memory Team groups use the same glyph, retaining their existing sizes
and Memory task-role boxes/colors. Unrelated capability icons, including the model
Fast/service-tier bolt, are unchanged. A transient task-Agent shows the member marker (solid
`StatusDot` plus initials) centered on its name line, so its exact status color
remains visible. Neither role adds visible `Temp` / `Temporary` or `Task:` copy
to the row body, and neither shows a visible "Started by" line. The starter of a
direct delegated task-Agent or task-Team row ("Started by <delegator>",
resolved through the tree) is kept in its aria-label only; a child without a
recorded `delegatorAgentRunId` (created before the resource lifecycle) has no
starter. Branch lines run straight through member and task rows.

A delegated task-Agent or task-Team row in a live run has a small stop icon
(`DelegatedStopButton`) while the copy runs. All actionable sidebar Stops—Agent,
Team and Org roots as well as Agent and whole-Team copies—are red at rest
(`text-red-500`, `#ef4444`), darker red on a pale-red background on hover
(`hover:text-red-600 hover:bg-red-50`), and red again on pointer leave.
Disabled/pending sidebar Stops are muted (`text-gray-400`, project `#999999`)
with their existing reduced opacity and cursor; even on hover they remain gray
on a transparent background. Each control keeps its existing transition and
native button semantics: roots retain native focus, copies their focus-visible
ring, pending pulse and reduced-motion override. This applies under Agent,
Team and Org roots (`WorkspaceDelegatedRunRow`,
`WorkspaceAgentOrgHistoryCollection`). It stops only that delegated run, as its own
ordinary Stop (`terminateAgentRun` / `terminateAgentTeamRun`; it replaced
`stopDelegatedExecution`); the runs it delegated keep working. The copy stays
restorable and the delegator keeps running. Task-Team child rows have no icon,
because a Team copy is stopped as a whole. Its Settings row has the same action.
See [Settings → Existing Run Configuration](./settings.md#existing-run-configuration).

In the AgentOrg Workspaces rows, a delegated task-Team row with children has the
mounted-Team chevron and `aria-expanded`. It starts expanded on the desktop; a row
click expands it (never folds it) and opens its coordinator, and only the chevron
folds it (CR-461-108). Its expansion state is keyed by `rootRunId` + the row's tree
key in `useWorkspaceHistoryTreeState`, so it is independent of a same-address
mounted Team and of sibling delegations. The shared tree rows
(`runTreeDisplayRows`) omit a folded row's descendants.

`WorkspaceTeamExecutionTree.vue` applies the existing local disclosure state to
the depth-first execution projection and derives sibling continuation metadata.
`WorkspaceHierarchyBranches.vue` renders continuous ancestor rails and a
right-only current elbow from that metadata; the current vertical continues to
the next sibling or stops at the current row midpoint for the last sibling.
A two-line Task-worker row (with its [Task summary](./projects.md#task-summaries-in-the-workspaces-tree))
uses `anchor="name-line"`: the elbow, and a last sibling's vertical, meet the
name line instead of the row midpoint.
These branches are presentation-only and do not create or rewrite topology.
Selecting either a stable or transient Workspaces row uses the existing
team-member inspection path. `TeamExecutionViewState` is the sole authority for
the focused exact Agent execution; the run-history navigation projection derives
its current row from that view only after inspection succeeds. A team-member row
is current only when its owning `teamRunId` is the authoritative selected TeamRun
and the view's exact focused AgentRun matches that row. An address alone must not
select the same placement in another historical TeamRun, and navigation code must
not patch a second focus value. Stable and transient current rows expose the
single `aria-current="true"` navigation state, while focus, hover, status, and
transient presentation remain separate visual states.

Mounted task contexts are not automatically retained history. A live activation
may materialize the exact task AgentRun with default empty and `offline`
presentation before its conversation and Activity are loaded. Selecting such a
row keeps the previous coherent row current, shows row-scoped loading state, and
opens that run's own stream, with its root for a Team or Org member
(`/ws/agent/<run>?root_kind=...&root_run_id=...`, autobyteus-688 C-6). The
selection commits at the stream's first applied snapshot (DEC-016): the
snapshot's frames, folded, are the run's conversation and Activity. A refusal or a
failure before that snapshot (`AGENT_NOT_FOUND`, an unavailable stream, a snapshot
that cannot be applied) keeps the prior focus and exposes an error with a retry
action; a lost connection after it is the stream's reconnection. A snapshot with
no frames is the only authoritative empty state.

A fresh Team open commits the Team's context, and its focused member then shows
from its own stream (`showFocusedTeamMember`). The focus is the view's own, not a
new selection, so a failed open there is only reported; the member's stream
retries when it is shown again. A member that is not focused has no stream and
opens when it is selected. Idle shutdown never removes delegated children from the
tree, so it preserves focus (Task closure is the one case where they leave; see
"Task closure" below); when focus repair chooses a different AgentRun, that run
shows from its own stream.

A newly delegated run reaches an open view as its tree's next change (a numbered
`RUN_TREE_CHANGED`, see [Run trees](#run-trees-autobyteus-461)); it replaced
`TASK_EXECUTION_STARTED`. The delegated run is a run of its own: its status comes
on `/ws/run-status`, and its conversation, Activity and output on its own stream
once its row is opened, so a selected delegated run advances without refocus or
reload, and two same-address runs never share updates.

The expanded execution subtree exposes localized `tree` and `treeitem`
semantics. Every row reports its localized role, name, exact address, level,
status, selection, and applicable expanded state; row bodies and independent
disclosures remain operable with pointer, Enter, and Space without disclosure
clicks bubbling into selection. A native title and focus-visible tooltip recover
the complete role/name/address when a label truncates. The
`workspace-history-panel` container preserves the supported 260/320/520px and
Default/Large/Extra Large matrix: repeated member age yields at 320px and below,
depth-2 status may yield below 280px, and hidden metadata returns on hover or
keyboard focus. Selected execution rows keep a straight 2px indigo inset rule,
`#eef2ff` background, and zero corner radius so selection does not erase the
tree grammar or node role.

`CollaborationOverviewPanel` renders only the Messages section
(`CollaborationMessagesSection`). There is no Tasks section, task navigator,
task detail pane, task reference viewer, `taskDelegationStore`, or
`getTaskDelegationRecords` hydration; everything exchanged with a delegated
child is ordinary conversation and Messages history. Old conversations that
contain task notifications or submit/review tool calls still render as
history.

Messages rendering is bounded by what is visible, not by history size.
`CollaborationMessagesSection` computes `listMessages()` once per view and
passes the rows to `CollaborationMessagesPanel`. Each message row shows a
reference count. Only the selected message lists reference rows, capped at 20
until the user chooses `Show all N files`. AgentOrg reference identity is
derived on demand: `projectAgentOrgReference` exposes `referenceId`
(`sha256(messageId + "\0" + path)`, the same value the server uses) as a
memoized getter, so only displayed or opened references are hashed. Do not add
consumers that read `referenceId` across every reference of every message.
That would bring back the per-switch hashing cost this design removed.

The Org index (`AgentOrgExecutionViewIndex`) records configured and delegated
executions with their actual host binding, captured launch configuration, and
delegation binding (`executionRunId`, nullable `delegatorAgentRunId`). Every
recorded placement is navigable. Participant links select the exact AgentRun,
never another run at the same address. Read-only `getAgentOrgRunInspection`
uses the existing root transition lane and package families without
activating, restoring, or repairing them. Missing history is not replaced with
fabricated emptiness. The unified Workspaces collection is the history owner;
the parallel `AgentOrgRunHistoryPanel.vue` was removed.

The global Workspaces/run-history tree remains the navigation and execution-focus
surface for workspaces, runs, teams, durable members, and task execution
identities. `runHistoryStore` owns one cached, indexed navigation read model that
includes completed stable-plus-transient `executionRows`; its focused-member
presentation is derived from the owning `AgentTeamContext.view`. Components
consume those rows rather than reading live contexts or rebuilding rows per
workspace, but the cached projection is never an independent focus authority.

`TeamExecutionViewState` treats every placement in the execution tree,
including shut-down delegated children, as navigable; there is no separate
live-versus-historical navigation purpose or retained-inspection mode. Focus
repair only runs when the focused AgentRun leaves the tree. Every snapshot must
carry a status for every placement; shut-down children report `offline`. The
shut-down state reuses the standard `offline` status with no separate label.
In an active root, selecting a shut-down child keeps the composer usable, and
sending wakes the child on the server (restoring its conversation) before the
message is delivered.

The projection may reuse the shared status-dot presentation for workspace rows
and stable member rows, but task executions remain navigation-only rows rather
than ordinary durable `TeamMemberTreeRow` history rows. Task-team roots with
child rows are collapsed by default; their user-controlled disclosure state is
keyed by the execution row identity so simultaneous task-team executions do not
accidentally share expansion state. When a task-team row has children,
activating the row body toggles that identity-keyed disclosure state while also
selecting/focusing the row;
the explicit disclosure control remains a stopped toggle-only target.
Delegated rows show only the exact Agent execution status (`Initializing`,
`Running`, `Idle`, `Error`, or `Offline`); there is no task-lifecycle label.
Workspaces must not render delegated-task summary blocks, task reference rows,
raw task arguments, approval controls, or delegated-task Technical details.
Activity remains the owner for Approve/Deny controls and approval command
routing. The center workspace remains the focused conversation/event/composer
surface and must not render `TeamActiveTaskExecutionsBar` or any replacement
center list.

Stream routing is projection-first: task-team root/scoped child identity wins
before task-agent identity, then exact logical route/path identity, then
compatible run-id fallback. The frontend must not recreate the removed
`isTaskAgentRunId` generated-run-id heuristic or any other run-id-format parser
as a routing authority. Idle shutdown does not remove delegated rows; they stay
in the tree with `offline` status, in active and historical views alike.

Task closure: when a Project Task becomes DONE or CANCELLED, a run whose last open
Task it was leaves the tree of its delegator and of every run above it, together
with the rows under it, as the trees' next change (`removed`; see
[Run trees](#run-trees-autobyteus-461)). The server publishes it before the runs are
stopped, so a failed stop does not keep them listed. There is no closed set in the
trees or the stored reads: they replaced `closed_task_executions` and the
`TASK_EXECUTIONS_CLOSED` / `TASK_EXECUTIONS_REOPENED` events. Leaving rows use
`useLeavingTreeRows` and `treeRowLeave.css`: a 200 ms ease-out fade and collapse
while the remaining rows move up, at once under `prefers-reduced-motion`. New
rows appear without motion. A selected run whose row left hands selection to the
Agent run's own agent (Agent root), to the Team's focused member (Team root), or
to the Org agent that delegated it (Org root, CR-461-109), and keyboard focus on a
leaving row moves to that row. Messages with closed runs stay in the Team tab (an Agent run's Messages tab),
which reads the names of agents that left the tree from the server
(`reloadNamingUnknown`, autobyteus-469 AC-011), and nothing is deleted from disk.
Reactivation reverses closure for one run: after the Task leaves DONE, the
assigning run messages the run's ID, its entry opens again, and its row comes back
as the trees' next change (`added`), without a manual reload; its own closed
helpers stay out.

When a single-agent run is terminated successfully, the backend publishes
`AGENT_STATUS { status: "offline" }` to the already-open
stream before teardown. Frontend live state and history merge logic should treat
`offline` as the canonical inactive non-error terminal state instead of waiting
for a socket close or a later history reload to infer that transition.

### Run trees (autobyteus-461)

A view shows its run's own parts; the runs it delegated, at every depth, are the
rows of its **tree**, built on the server (wire contract and sequencing:
[Run trees](../../autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md#run-trees-autobyteus-461)).
Every client shows those rows as sent and derives nothing about a run from them.

- **One store.** `stores/runTreeStore.ts` keeps each run's rows by `{kind, runId}`,
  fed one of two ways:
  - **stream**: the run's open view sends `RUN_TREE_SNAPSHOT`
    (`streamSnapshot`) and then each numbered change (`streamChange`, applied with
    the contracts' `applyRunTreeChange`);
  - **query**: a run that is shown but not open is read with `runTree(kind, runId)`
    when first held (`hold(ref)`, which returns its release) and again on
    `/ws/run-status`'s `RUN_TREE_CHANGED` for it. A read never replaces a tree
    its view feeds.

  When a view's stream closes, for any reason, its tree is handed to query reads
  (`streamEnded`, CR-461-111); a view that opens again sends its own snapshot.
  When the window's node binding changes, every tree is dropped and the held ones
  are read again.
- **The view clients** (`agentRunCollaborationStreamingService.ts`,
  `TeamStreamingService.ts`, `agentOrgStreamingService.ts`) take `RUN_TREE_SNAPSHOT`
  only at their view snapshot's base and each change at the next number of the
  view's sequence; another base or a gap reopens the stream. A view whose run
  stops keeps a stream on the stopped run's view, so its tree stays live (SR-045):
  a Team or Org view switches to stored mode in-band; an Agent view reconnects when
  the Stop finishes (CR-461-111).
- **Statuses** are not in the rows: each row's `statusIds` are held on
  `/ws/run-status` (`runStatusStore`), an agent by `statusOf`, a team run by
  `runStateOf`. The phone holds each listed run's tree per run, so a list reload
  does not read it again (CR-461-112).
- **Rendering.** `utils/runTree/runTreeDisplayRows.ts` turns the rows into display
  rows for every surface: the Agent tree (`AgentRunTaskRows`), the Team tree
  (`WorkspaceTeamExecutionTree`), the Org tree (`AgentOrgRunMemberTree`), the
  phone (`utils/mobile/mobileRunListRows.ts`) and Settings
  (`utils/runSettings/delegatedLaunchRows.ts`). A row's name is the server's
  (`name`; a delegated run's slot, SR-091).
- **Opening a row** is one path, `openRunTarget(ref, row)`
  (`composables/useRunOpening.ts`), by the row's `openTarget`: the view's own part
  is selected in the view; a delegated run opens as its own run
  (`delegatedRunsStore.ensureOpen`); a peer's run by its own identity on its node.
  Opening a row reveals what it opens: a Team row expands and selects its
  coordinator, and only its chevron folds it (CR-461-108).

These replaced the views' child rows (`task_executions`) and `CHILD_RUNS_CHANGED`.

### Remote Delegated Runs In The Tree

A run that another node runs for this node's delegation (autobyteus-278; server
mechanics in
[Remote Collaboration](../../autobyteus-server-ts/docs/modules/remote_collaboration.md#remote-runs-in-the-run-tree))
is a row of its delegator's tree (Agent, Team and Org runs, the phone), a
`peer_agent` or `peer_team` row, a remote Team with its members as `peer_member`
rows (see [Run trees](#run-trees-autobyteus-461)).

- **Data.** The row carries `peer` (`nodeId`, `nodeName`, the node's `title`, and
  `reachable`, `null` until the node answered) and its `openTarget` with its
  `nodeId`. `runTreeStore.peerRunOf(agentRunId)` finds a peer run from the shown
  trees' rows; `useRemoteRun` reads it for a row or a surface.
- **Status and Retry.** A peer run's state and its agents' statuses come on
  `/ws/run-status` like every run's (`runStatusStore`: `runStateOf`, `statusOf`).
  Retry is `runStatusStore.retryPeers(runIds)` (`RETRY_PEERS`): the run shows
  `Checking <node>…` until its state is told again, whether or not it changed.
- **Opening.** A peer row opens the run by its own identity
  (`delegatedRunsStore.ensureOpen`, `services/peerRuns/peerRunStreams.ts`): a stream
  `/ws/peer-run/:nodeId/:runKind/:runId/:agentRunId` on this node relays the
  agent's own stream from its node, in the `/ws/agent` protocol (its snapshot,
  then live frames), into a context with no local definition
  (`peerAgentContext.ts`). Its browse subject is `peerRun`: its files are read on
  its node; a message or an interrupt goes to its node.
- **Row** (`WorkspaceDelegatedRunRow`, `row.remote = {runId, nodeName}`).
  The `RemoteNodeChip` sits between the status dot and the identity. Members of a
  remote Team carry no chip of their own. Under the row:
  - the Task line, or else the node's title;
  - `Checking <node>…` while Retry waits;
  - a red `role="alert"` line "Couldn't reach <node>." with Retry, or the
    stop-failed line.

  The aria-label adds "on <node>". Stop terminates the run through its node.
- **Run view.** One owner, `useRemoteRunView`, used by the agent and Team member
  surfaces (`AgentWorkspaceSurface`, `TeamWorkspaceSurface`), so every family's view
  of a remote run is the same:
  - the header shows the node chip and no ⚙ or ＋;
  - `RemoteRunNotice` (red, Retry) shows while the node is unreachable;
  - the composer's placeholder is `Message <name> on <node>…`, with no context
    files and no @-mentions;
  - the right panel shows `RemoteRunPanelNote` ("On <node>"): the run's terminal
    and other node-local panels are on that node.

These replaced the views' `remote_task_executions` and its events
(`remote_task_execution_started`, `remote_task_execution_summary`), the
window-wide `useRemoteRunsStore`, each root's `RemoteRunRetryAdapter`
(`refreshOnStream`, `rereadAgent`, `teamRemoteRunRegistry`, `readRemoteTeamMember`)
and `REFRESH_REMOTE_TASK_EXECUTIONS`.

### Compaction Lifecycle Activity And Center Feed

Native compaction projects one Activity row per operation with requested/start
and terminal completed/failed/stopped phases, timestamps and diagnostic facts.
It is runtime feedback, not LLM-facing text or a replacement memory artifact.
Requested/queued phases stay out of the center feed so pending tool protocol is
not split; execution starts a new visual boundary after the preceding tool
block. Terminal rows may remain visible, with failure details or neutral Stopped
presentation as appropriate.

A provider compaction (a `COMPACTION_STATUS` that names its `provider`: Claude,
Codex, Grok, DeepSeek Harness, Antigravity) ends the agent's block where it
happened, when its operation first enters a center-feed phase
(`handleCompactionStatus`): the block is marked `AIMessage.endedAtCompaction`
(in memory only, never stored or sent), and the rest of its turn opens a new
block ([Run Reopen](#run-reopen)). The card is placed by its time, before the
first block with a later time, so it sits between the output before and after the
compaction, also for several compactions in one turn (autobyteus-60). Claude,
Grok, DeepSeek Harness and Antigravity keep the turn id across a compaction, so
the turn alone does not separate the two parts. Live frames, a load and a
reconnect go through this one handler; a snapshot folded into an open view first
clears the view's compaction state, so it ends the same blocks as a first open.
What a view shows is what the node serves: a successful provider compaction can
move the records before it into an archive segment the chat does not read, so a
view that connects after the turn was stored then starts at the last such card
([Run History](../../autobyteus-server-ts/docs/modules/run_history.md),
Archive / Rotation / Retention Boundaries).

Historical conversation content is the run's stored history, sent as frames
(autobyteus-688). The Event Monitor shows the newest whole turns holding at least
100 rows and reads earlier turns by page ([Event Monitor Window And Earlier
History](#event-monitor-window-and-earlier-history)); the history is the chat's
records (the runtime-switch segments, then the active file), and compaction
archives are not paged. A snapshot never invents native compaction cards on cold
reopen from Offline or latest status alone.
Provider compaction-boundary traces remain their separate durable evidence family.
See [Run-Level Compaction Activity](#run-level-compaction-activity) for identity,
termination, retention and recovery rules.

### System Instruction Activity

Activity also exposes one run-scoped `system_instruction` variant for each
strict captured `SYSTEM_INSTRUCTIONS_SUPPLIED` fact. Live standalone and Team
streams both use the raw trace ID as `activityId`; history hydration reuses the
same persisted ID, exact content, and timestamp. The row is not a chat message,
turn, tool, compaction phase, status change, or Event Monitor visual.

`SystemInstructionActivityItem.vue` renders a collapsed **System instructions**
summary with runtime-aware source copy, capture time, Unicode code-point count,
and an `Available` status. Its button exposes `aria-expanded` and
`aria-controls`; expansion shows the exact selectable text in a labeled,
pre-wrapped region, whole and in the Activity's own flow: no height cap and no
inner scroll, so the Activity scrolls through it, and the header collapses it again
(autobyteus-435). Desktop and mobile
dispatch through their shared discriminated `RunActivity` contract and retain
the same content/identity semantics.

The row follows the existing Activity bounds: at most 100 activities are kept,
and mobile presents the existing first-ten window. It is not pinned. Normal
reopen reads only active raw traces, so rotation or compaction can make the row
honestly disappear; archives remain Memory Inspector evidence rather than an
Activity fallback. Missing or malformed rows produce no placeholder, current-
definition reconstruction, or legacy compatibility entry. Source labels refer
only to the captured AutoByteus-owned Native prompt, Claude SDK system prompt,
or Codex base instructions—not provider-hidden/effective context.

Native AutoByteus memory ingestion persists every non-empty completed reasoning
value as a distinct replay-authoritative `reasoning` raw trace immediately
before its ordinary assistant trace. The pair shares turn, source-event, and
timestamp identity while retaining unique trace IDs and monotonic sequence
order; working-context provenance references both. The history converter
therefore replays reasoning and assistant rows in order, as the frames a live run
sends, allowing Thinking to survive history reopen, hard reload, and member
reselection. Pre-contract raw traces that omitted reasoning remain readable but
incomplete; the product does not rewrite them, infer reasoning from ordinary
assistant narration, or fall back to working-context snapshots.

### Run Reopen

A run reopens from its own stream's snapshot (autobyteus-688 C-1): its `frames`
are the stored window's history frames, then the frames of the turns not yet
confirmed, and `applyAgentStreamSnapshot` folds them by the same handlers as live
frames. The conversation and the Activity list come from that one fold, so a
reopen has no second set of rows to apply beside it. A view is replaced as a
whole by a snapshot (an open, a reconnect, a restart, the run starting) and is
never patched from stored rows, so a live conversation cannot be kept while its
Activity is replaced, and the other way round. A reopened active Team shows its
focused member from that member's own stream; the Team's other members have no
stream until one is selected.

One agent response is one block, live and after a load (autobyteus-681). A
block continues while the output is the same turn: an agent block remembers the
turn of its latest output (`AIMessage.turnId`, from its frames' `turn_id`; never
stored), and `findOrCreateAIMessage`
continues the last block when it is still open or holds the event's turn. So a
run opened mid-turn, whose loaded blocks are complete, continues its last block
with the rest of that turn. A block a provider compaction ended is never
continued, even for the same turn
([Compaction Lifecycle Activity And Center Feed](#compaction-lifecycle-activity-and-center-feed)).
Another turn, a notice, a person's message, or an event with no turn id after a
finished block starts a new block, as before. The
running turn's own input is never placed after its output: an input-state entry
the rows do not hold is appended as before, except a `forwarded` one whose node
time is before every shown row's (the window starts mid-turn, or the live window
evicted it). The stored history keeps it (`applyPendingUserMessage`). A
live member load never makes a block of one tool call: see
[Historical Content And Current Tool Decisions](agent_teams.md#historical-content-and-current-tool-decisions).

### Event Monitor Window And Earlier History

The Event Monitor shows a window of the run's conversation, and scrolling up reads
the history before it (autobyteus-688 C-4, C-5, DEC-006, DEC-015).

**The window.** A view holds its newest whole turns that together hold at least
`HISTORY_WINDOW_ROWS` (`100`) rows. A row is a person's message or one segment of
the agent's (text, thinking, a tool card, a notice). A turn is never split, and a
row with no turn is its own unit. The node cuts the agent stream snapshot by this
rule (`readHistoryByTurns`, `history-window.ts` on the server), and the view trims
itself live by the same rule (`trimToHistoryWindow`,
`services/agentStreaming/historyWindow.ts`), so a reopened view and a live one
show the same rows. The run's system instructions are run-scoped and always in
the window.

**Earlier history.** The snapshot carries `earlier`, an opaque cursor of what lies
before its window (`null`: the run's beginning). The cursor binds the run (named
with its Team or Org for a member) and the stored trace it was made on; it
expires when the trace is rewritten or compacted. Scrolling up to the top reads
`agentRunHistoryPage(agentRunId, root, before, beforeTurnId)`, where
`beforeTurnId` is the view's first shown turn, so a page after the view's own
live trim has no gap. The answer is the whole earlier turns' history frames and
the cursor before them. `useEarlierHistory` (`services/agentStreaming/earlierHistory.ts`)
folds the page into a fresh view of the run by the same handlers as a snapshot,
then puts its rows and Activity before the view's. A first row with no turn is
named by the next turn, so a page may repeat it: the view drops a row it already
shows, by its identity. A run on a peer node keeps its trace there and has no
earlier pages here. A stored platform notice (a delegation's "New task", a
background-task notice) reaches an earlier page as its history frame, so it shows
as the same notice row as the latest feed, labelled by the same sender rule: a
delegated run whose first turn is on an earlier page still shows its "New task"
there (autobyteus-685 D1).

While earlier pages are loaded the view does not trim (rows or Activity). It keeps
them until it returns to its latest edge with the arrow, is reopened, or gets an
in-band snapshot (reconnect, restart, the run starting), which gives it its window
only. When the node answers that the cursor expired (`HISTORY_PAGE_EXPIRED`: the
run's stored history changed since the view read it, as a runtime switch or a
compaction does), the view takes a new snapshot: the stream that folds into it
drops and opens again (`renewViewSnapshot`), the loading dots show meanwhile, and
the snapshot gives the view its window and a fresh cursor, so scrolling up reads on.
Another failure shows the retry control.

Paging is feed-native rather than a visible load control: one fresh bounded
direct-input session that crosses the top threshold may request one page. Wheel,
touch, keyboard, and an actually exposed native scrollbar are supported input
sources; mount, selection, automatic bottom-follow, anchor restoration, queued
scroll delivery, layout reflow, continued momentum, or remaining near the top
cannot request or chain another page. A 24 px entry / 96 px exit hysteresis,
input-quiet period, and two stable frames keep each session single-use. The rows
are keyed by their own identity (a person's message by its id, a segment by its
stream or tool identity), so a row keeps its key and its component when earlier
rows are put before it or older rows are trimmed, and the scroll anchor holds the
row the person was reading in place. Paging states consume no normal-flow height:
a delayed three-dot loading indicator and compact retry affordance occupy one
absolute top overlay slot, and the run's beginning is silent.

One icon-only downward arrow is the only persistent recovery overlay: it shows for
ordinary unseen updates, and while earlier pages are loaded and the view is away
from its latest edge. It is centered against the feed at an 8 px bottom inset,
with a minimum 44 px target, a quiet neutral 36 px white circular surface, and a
simple dark 16 px glyph. Every state shares the same treatment: no visible label,
tooltip, badge, count, pulse, warning color, or right-side fallback. The button keeps a localized non-visual
accessible name and visible keyboard focus. It remains independent from the
right-aligned conditional **improve skills** composer action and the two must not
overlap or create horizontal overflow at wide or narrow widths.

Per-run Activity state is capped at 100 with its completion rules (the oldest
completed record first) while the view shows its latest edge.

`eventMonitorPresentationRevision` describes the final bounded center
presentation, not transport traffic. The shared stream projector receives an
explicit `NONE`, `PRESENTATION`, or `STRUCTURAL` Event Monitor effect from the
handler transaction. `NONE` performs no witness or window work;
`PRESENTATION` compares the final display against the cached baseline; and
`STRUCTURAL` first trims the view to its window (only while no earlier page is
loaded), then compares the final display. The coordinator increments the revision once only when the final
lightweight ordered witness differs. The witness uses shallow rendered and
retained-interaction values such as content, attachment identity and preview
inputs, displayed usage text, and tool name/summary/status/error/action state.
It excludes generic timestamps, raw object identity, tool logs/results that are
Activity-only, and recursive argument serialization. Equal retained
member-echo attachment metadata is therefore revision-neutral, while adding,
refreshing, or removing a rendered executable attachment revises the
presentation.

The witness baseline is keyed by `AgentContext`. Context/open/hydration owners
reset it before wholesale replacement or removal and prime it only after both
conversation and Activity hydration have reached their final state. Active and
historical open, live recovery, and lazy member hydration each have one final
prime owner; already-subscribed live contexts preserve their final baseline.
This prevents a partial hydration witness and removes the former full
before/after rebuild from every background message.

When pinned, a real presentation change follows the bottom, and your own send
follows its new row from anywhere (DC-007). Manual return to the bottom clears
ordinary unseen state. With earlier pages loaded, scrolling to the bottom keeps
them; the arrow drops them and trims the view to its window. Net no-op protocol
traffic does not show the arrow, and streaming tokens are not exposed through a
feed-wide live region. Thinking and tool disclosures remain collapsed by default.
The former conversation-copy control and its eager full-conversation string were
removed without a replacement export action, and usage totals shown in this
surface describe only the rows the view holds.

### Workspace History Row Titles

Workspace history rows render `RunTreeRow.summary` as the visible one-line task
title. For standalone agent runs that title should represent the initial
non-empty user message, not the latest follow-up. For an Agent or Team run that
a peer node started by delegation, the server records the delegated task
description as the title when the run accepts the work packet (autobyteus-269).
The packet itself reaches the run's conversation as a `user` message on the
observed runtimes, so the window never derives a peer-started run's title from
its conversation.

The stored title is the one source whenever it has a value (autobyteus-269,
SR-004). The live first-user-message summary only fills a row while its stored
title is still empty, as for a run that has just started:

- `mergeRunTreeWithLiveContexts(...)` overlays active status and the live
  context's activity timestamp on history rows, and uses the live conversation's
  first non-empty user message as the row summary only when the row's stored
  summary is empty;
- a local submission's navigation patch (`runHistoryNavigationPatches`) applies
  the live summary to a standalone row only when the row is not a history row
  with a stored title;
- the standalone conversation header (`useStandaloneRunTitle`) shows the stored
  history title first and the live first user message only while there is none.

A stored title reads through the same cleaning as the live summary. The server
keeps the content the window sent, compacted to one line, so a skill-tagged
title starts with the skill instruction; `resolveStoredTitleSummary` (in
`utils/runTreeSummary.ts`) drops it with `skillRequestInstruction.parseSingleLine`,
the single-line form of the instruction. A stopped skill-tagged run therefore
reads the same as when it was active. The collaborator mention note never
reaches a stored title, because the server adds it later. Team rows show the
stored Team title as before.

Persisted standalone rows arrive from GraphQL with `createdAt` plus
derived live status fields. Team rows arrive with `createdAt`, binary
`isActive`, and exact leaf-member statuses. Neither catalog persists
`lastActivityAt`, `lastKnownStatus`, or delete-lifecycle fields. The frontend
read model maps
`createdAt` into the shared tree sort field for stored rows and derives local
team-tree `lastActivityAt` / `lastKnownStatus` / delete readiness from V2
catalog facts plus live status. This keeps backend history catalogs out of
live-status storage.

AgentOrg rows use the same stable first-accepted-message presentation while
retaining separate family ownership. A new row keeps an empty backend summary
and renders `New - <AgentOrg name>` until one successfully accepted non-empty
external `SEND_MESSAGE` reaches an exact configured direct Agent or an Agent in
a directly mounted Team. After that acknowledgement,
`AgentOrgStreamingService` invokes its accepted-message callback and the
existing mixed history owner performs one `network-only` AgentOrg-family read.
The submitted text is never applied optimistically; the durable server winner
is the only title source. Full and focused Org reads share a monotonic request
generation so a stale response cannot replace the newest slice, while a failed
refresh preserves the last good Org rows and family-scoped error. Later or
task-scoped messages and non-user command traffic never become title sources.

### Workspace History Progressive Disclosure

The Workspaces sidebar history tree uses progressive disclosure for its
ordinary desktop render. `RunSectionPanel.vue` wires the tree state
from `useWorkspaceHistoryTreeState(...)`, and
`WorkspaceHistoryWorkspaceSection.vue` renders only the visible level for the
current expansion state.

- Top-level workspace rows come from `workspaceStore.allWorkspaces`, which is
  loaded from the backend `workspaces()` query and its registered/visible
  workspace list. The run-history read model accepts registered filesystem
  workspaces and the fixed default temp workspace (`temp_ws_default`) as run
  workspace descriptors, ignores unrelated transient descriptors such as skill
  workspaces, and does not let history-only roots for unregistered or removed
  workspaces create desktop top-level rows.
- The panel delegates its initial workspace-catalog transaction to
  `runHistoryStore.loadWorkspaceCatalogForNavigation()`. If the catalog has not
  yet been fetched, that transaction awaits the backend load and performs one
  navigation-topology refresh only after successful population. Later calls
  are no-ops once `workspacesFetched` is true. This prevents an empty cached
  navigation projection created before the asynchronous catalog response from
  remaining stale, without adding a watcher, eager global history fetch, or
  per-read topology rebuild.
- If multiple visible descriptors resolve to the same normalized root, the tree
  renders one workspace row for that root. The fixed temp descriptor wins over a
  same-root filesystem descriptor so the default temp workspace stays
  non-removable.
- Workspace rows default collapsed after history loads, so the initial tree
  shows workspace names only.
- Expanding a workspace reveals the next-level standalone-agent groups and
  team-definition groups for that visible workspace. Registered filesystem ids
  resolve through the backend workspace registry; `temp_ws_default` resolves
  through the temp workspace lifecycle.
- Local standalone run rows are projected under their visible workspace
  descriptor even after a draft run is promoted from a `temp-...` id to its
  permanent run id, then deduplicated when backend history catches up. Local
  draft/live rows without a matching visible workspace descriptor are ignored
  instead of creating their own top-level workspace.
- Standalone run rows and team-run rows stay collapsed until the user expands
  the specific agent group or team-definition group.
- Team-definition group rows and individual team-run rows use the same compact
  standalone chevron size, shape, and gray color. A group row is one button that
  folds. A team-run row has two: its arrow, which only folds or unfolds the run,
  and the row button, which opens it
  ([run-row arrows](./workspace_layout.md#run-row-arrows)). Both expose
  `aria-expanded` so visual, keyboard, and assistive-technology state stay in
  sync.
- Manual workspace, definition-group, root-run, mounted-Team, and task-execution
  expansion choices are kept in component-local tree state and are not reset by
  quiet history refreshes while the relevant history panel remains mounted.
- Newly added workspaces are explicitly opened after creation so the add flow
  still lands the user in the workspace they just created.

When an existing standalone run or TeamRun is selected before its history
ancestry is visible, `useWorkspaceHistoryTreeState(...)` performs a one-shot
selected-path reveal. It expands only the selected root's workspace, containing
definition group, root row, and task ancestors needed for an exact task Agent.
After the stable selection key has been revealed, quiet refreshes do not reopen
branches that the user manually collapsed.

Standalone Team execution-row selection derives from the same exact
`TeamExecutionViewState` focus used by the workspace and command surfaces; there
is no separate roster/history visual-focus authority. Team V2 projects a flat
configured-Agent roster plus task-scoped execution rows. Direct Agent rows are
select-only; task-Team disclosure rows expand their runtime children but do not
become configured focus targets. Exact Agent selection waits for authoritative
projection before changing the current-row state, and an offline Agent may be
focused when retained projection is authoritative.

Cold Org participant links resolve a missing history row through the existing
`refreshAgentOrgHistory` read owner before navigation. Family errors and missing
exact roots fail explicitly; no drawer mount, live-context inference or Restore
fallback is required. Emitted-route Back/Refresh can therefore retain the exact
read-only task at narrow widths without reactivation.

The same always-mounted Workspaces panel also projects the AgentOrg family.
Inside each Workspace, existing Agent groups remain first, **Teams** remains its
existing category, and **Orgs** (**组织** in zh-CN) is a distinct sibling
immediately below Teams. Only this history heading changes; main navigation
continues to say Agent Orgs, with unchanged root kinds and category membership. The Org collection renders the coordinator-free root, direct Agents, and
direct mounted Teams from the Org V1 projection. Mounted Teams start collapsed
and disclose their direct Agents and task rows. Selecting a mounted Team focuses
its exact direct coordinator through the active Org context; it does not create
or replace a standalone TeamRun. Stable normalized Workspace/root/member keys
preserve expansion, scroll, and exact selection across catalog, configuration,
active, and history routes. Workspace-history and AgentOrg-history fetches
commit independent slices and errors, so one family failure retains the other
family and the last good data instead of replacing the tree.

Topology operations build and index the complete run-history navigation
projection once, retaining equal workspace/team branches by reference. The
indexes cover standalone runs, team runs, team members, ancestry, completed
execution rows, and cached focus. Actual activity/status/summary/focus changes
patch only the indexed row and its containing branches; repeated or final-equal
updates are no-ops. Task source projection classifies identity/path/kind/order/
depth/child changes as `TOPOLOGY`, existing-row display-name or visible-status
changes as field-tight `PRESENTATION`, and other changes as `NONE`.
The router reports that result on every outcome, `TeamStreamingService`
commits it before returning, and member resolution is read-only. Selection
reveal consumes ancestry indexes, while labels that depend on elapsed time use
a minute clock rather than background stream traffic.

### Explicit User Selection Ownership

`agentSelectionStore` owns one ephemeral `WorkspaceSelectionIntent`, represented
by a token with an `isCurrent()` guard. Explicit Agent, Team, Org, history, draft
and participant-link selection begins the intent at the selecting ingress.
Selecting hydration/focus, recovery and candidate commits carry that guard;
outer shell navigation, loading and error completion also obey their current
attempt. Superseded work returns without reclaiming the newer selection.

Background publication and temporary-ID promotion do not begin a user intent.
They can update real messages, delegated rows and statuses without becoming an
implicit navigation command. Existing exact-identity, activity-revision and
request-generation guards remain independent protections; this adds no global
queue/router owner, persisted intent, publication suppression or polling.

Controlled delayed explicit-selection regression tests and current real
publication/leave-return journeys cover different boundaries. The latter passed
repeatedly without a selecting writer; they do not identify the writer of the
historical single mounted-publication redirect or prove this guard repaired that
original incident. Its cause remains unassigned.

### Workspace History Archive And Delete Actions

`components/workspace/history/RunSectionPanel.vue` owns the
workspace history tree wiring and delegates row rendering to
`WorkspaceHistoryWorkspaceSection.vue`. The row actions intentionally keep
archive, termination, draft removal, and permanent delete separate:

- active standalone runs and active team runs expose stop/terminate actions, not
  archive;
- temporary draft rows use local remove/discard behavior and are not sent to the
  archive API;
- inactive persisted standalone runs call `runHistoryStore.archiveRun(runId)`,
  which uses the backend `archiveStoredRun` mutation; and
- inactive persisted team runs call `runHistoryStore.archiveTeamRun(teamRunId)`,
  which uses the backend `archiveStoredTeamRun` mutation.

Successful archive removes the row from the current default history tree,
clears selected/open local context for the hidden run or team when applicable,
and refreshes history from the backend. Failed archive leaves the visible tree
and current selection unchanged and reports the error. The destructive delete
affordance remains separate and continues to use the existing permanent-delete
confirmation path for users who intend to remove stored memory. There is
currently no archived-history browser or unarchive UI in this frontend slice.

When the archived or deleted run is the one currently open, the user lands on
the `/workspace` empty view. Nothing is opened in its place:

- `agentContextsStore.removeRun` and
  `agentTeamContextsStore.removeTeamContext` clear the selection when the
  removed run was selected. They never auto-select another loaded run or team.
- `pages/chat.vue` leaves to `/workspace` (`leaveToWorkspace()`) when the
  displayed stored run's context disappears and the run was not promoted. It
  never re-opens the removed run. A discarded `temp-*` draft still returns to
  New chat.
- Team and member views fall to the `WorkspaceAdaptiveLayout` empty state, and
  an open Org route is left as before.

This applies to the per-run Archive, the group-header **Archive all runs**, and
permanent Delete. Archiving or deleting a run that is not open leaves the open
run as it is. Running runs still expose no archive or delete.

The open coordinator also guards stale addresses (a window reload, browser Back
or an old link to an archived run). `openAgentRun` throws
`ArchivedAgentRunOpenError` when the server resume config reports
`modelConfigEditability.reason === 'RUN_ARCHIVED'` with `isActive === false`,
before any Activity, context, selection or stream change. Chat maps that error
to the `/workspace` empty view, and other callers treat it as an ordinary open
failure. An archived run that is still active opens normally. A deleted run's
stale address still shows the missing-chat state. The server half of this
contract is pinned by
`autobyteus-server-ts/tests/unit/run-history/services/agent-run-resume-config-service.test.ts`.

#### Archive All From A Group Header

Every agent, agent team and Agent Org group header in the Workspaces sidebar
has an **Archive all runs** icon when the group has saved runs. Drafts and
unsaved local runs do not count. `composables/useWorkspaceHistoryGroupArchive.ts`
owns the UI policy:

- If any run in the group is running, nothing is archived. The user sees one
  warning toast, "Stop running runs first.", and no dialog.
- Otherwise a confirmation dialog opens. Agent groups say "all runs", because
  runs beyond the 6-run listing cap are included. Team and Org groups show the
  run count.
- While the group is being archived its header is pending, and a second
  request is ignored.
- One summary toast reports the result: "Archived N runs.", "Archived N runs.
  M failed.", or "Archive failed. Try again.".

The composable dispatches by group kind to `runHistoryStore`:

- `archiveAgentRunGroup(workspaceRootPath, agentDefinitionId)` calls the
  server `archiveStoredAgentRunGroup` mutation, which selects the runs itself.
  If the server returns `activeRunIds`, the UI shows the same blocked toast.
- `archiveTeamRuns(teamRunIds)` and `archiveAgentOrgRuns(orgRunIds)` reuse the
  per-run archive cores (mutation and local cleanup) for each listed root.
  After a successful Org archive, the open Org route is left.

Each path refreshes history and run-navigation topology once per group, not
once per run. The per-run row Archive action keeps its own behaviour.

## Recorded Non-Media Attachment Lifetime

Core `RawTraceItem.file_attachments` retains immutable non-media URI/type/name
facts on the existing user trace. External observer/FIFO input and native
triggering-message recording use the original accepted input, not a provider's
working-context copy or a fabricated second user row. Media and TOOL semantics
are unchanged. The history frames and the live conversation share
these facts through the snapshot's fold and identity-aware recent-event witnesses.
Complete raw-trace archive segments preserve the same associations; historical
missing associations are not synthesized on read or repaired by backfill.

Org draft/final owners include exact root plus AgentRun identity; the shared
chooser captures ownership before awaiting preparation/upload and captured Send
finalizes only that pair. Saved attachments are not rebound to the current
viewer. Friendly recognized-upload labels preserve raw storage names and genuine
custom names. Unsupported local metadata remains separate from admitted
recorded non-media attachments.

**Canonical local-message ownership:** `beginLocalUserSubmission` creates a
Vue `reactive<UserMessage>` before appending it to the conversation and returns
that same proxy in the submission handle. `finalizeLocalSubmissionAttachments`
updates its descriptors through the existing presentation effect; the rendered
chip observes the new final locator without remounting or creating a second
message. The former raw-handle alias is not another message owner.

Current follow-up evidence includes an actual AutoByteus/DeepSeek standalone
first text Send, reply and immediate sent-chip Open with final200/original bytes,
plus narrow and ordinary same-input reopen. The archived API-FIND-040 failure
remains a historical observation, not a current limitation declared by these
docs or an attribution to an introducing revision. Storage, separate text/JSON
links and backend ownership did not change. Unknown-file ingestion, additional
media/providers and native Electron-shell validation are not inferred.

### Uploaded Context Attachment Orchestration

Browser-uploaded composer files now follow the same high-level orchestration pattern across single-agent, Team, AgentOrg, and application-backed conversations:

1. UI surfaces work against the shared discriminated attachment model (`workspace_path`, `uploaded`, `external_url`) instead of raw path strings.
2. `ContextFileUploadStore` owns upload, delete, and finalize transport. It stages browser uploads under an explicit draft owner and returns descriptors that keep `storedFilename` separate from the user-visible `displayName`.
3. Shared UI helpers (`useContextAttachmentComposer` and `contextAttachmentPresentation`) own attachment-list mutation, display-label rendering, preview/open behavior, and pending-upload coordination so individual components do not parse locators themselves.
   `useContextAttachmentComposer` also owns the pick sequence: it uploads every picked file in parallel (no size limit, autobyteus-673) with per-item progress and an `AbortController` (`cancelUpload`), and groups failures (`ContextFileUploadFailure`: the node's disk full, interrupted, other; any file type is accepted, autobyteus-101) into the localized lines the component renders. Cancel removes the item without a message; the server's own error text is never shown.
4. `hydrateContextAttachment` is the single persisted-locator convergence boundary. It transforms a valid legacy absolute POSIX or Windows-drive `local-file://` locator into the canonical fixed-authority form before normal classification/presentation, leaves canonical locators unchanged, and classifies opaque, adorned, or malformed local locators as `unsupported_local_file` rather than guessing a filesystem identity.
5. Send stores create or restore the final run/team identity and then finalize through exact logical ownership. Standalone final owners use the AgentRun id. Team-member final owners use the focused AgentRun's canonical execution location (`containingTeamRunId` plus canonical `agentRunId`) rather than assuming the root TeamRun owns every member it shows (a delegated Team copy's members belong to that copy's TeamRun); the draft owner remains the launch/root draft scope. Org owners use the exact `orgRunId` plus canonical `agentRunId`, captured before awaiting preparation. A missing exact Team location or Org owner fails rather than guessing a configured member. After local admission, `/context-files/finalize` receives `attachments[{ storedFilename, displayName }]`, and the store replaces draft uploaded descriptors with final run/member locators on the already-visible canonical reactive local message before runtime send. The submission handle retains that same proxy so the mounted chip observes the update.
6. After finalization, `contextAttachmentSend.planContextAttachmentSubmission` is the only executable partition. The optimistic local message retains every current attachment, while only eligible current kinds enter `context_file_paths` or `image_urls`. A newly unsupported local locator remains visible/removable in the current composer/message and identity-matched live echo, but is excluded from every runtime/server media array and may disappear after a fresh reload because there is deliberately no metadata-only persistence transport. Historical unsupported records remain readable as non-executable metadata.
7. The stable `storedFilename` remains the attachment identity key while `displayName` preserves the original uploaded filename even when the stored path has been sanitized.
8. Removal follows one rule for every run kind: standalone, New chat, Team member, Org member, delegated Agent copy and delegated Team-copy member. `ContextFileUploadStore.deleteDraftAttachment(attachment)` sends `DELETE` to the attachment's own draft locator. It resolves the locator with `utils/contextFiles/contextAttachmentUrl.ts` and sends the request through `authorizedFetch`, and it throws the server `detail` on a non-2xx response. No client code rebuilds a draft URL from an owner; the per-kind endpoint builder was removed.
   - The composer (`useContextAttachmentComposer`) deletes the server copy only when the attachment's locator owner equals the target's `draftOwner`.
   - A draft from another composer, or any draft in a composer without an upload owner, leaves the list without a server call. That file is reclaimed by the 24 h draft TTL.
   - Path attachments never call the server.
   - A draft URL pasted from another composer is cloned into the target's own draft. Removing the clone therefore never deletes the source.
9. Attach and remove failures are composer-local and visible. The composable exposes `attachmentError`, and `ContextFilePathInputArea` renders it as a `role="alert"` line in the Context Files tray naming the file.
   - A failed delete keeps the item so the user can retry.
   - The error clears on the next successful attach or remove, or when the target changes.
   - When the target has no upload owner (`canUpload` false), `+` is disabled with its reason. A pasted or dropped file then shows a message and uploads nothing, while path attachments are still accepted. For example, this applies to an Org task agent while its message is pending.
   - The store keeps no global error state.

This separation keeps draft attachment transport concerns out of UI components,
keeps runtime consumers dependent only on finalized eligible locators, and
prevents an unsupported local URL from becoming executable merely because its
inferred file type is an image or another supported viewer family.

### Start Surfaces And Run Workspace Choice

New chat (`/chat`, Agents and Agent Teams) and the Org launch page
(`/workspace?…mode=configuration`, Agent Orgs) are the only start surfaces.
Every Run, **+** and heading-switch intent goes through
`composables/runSettings/useRunStart.ts`, which picks the draft owner
(`chatDraftStore` or `agentOrgLaunchDraftStore`), its initial settings and the
route. It owns no draft state and launches nothing. The two draft owners never
call each other; only `useRunStart` coordinates them. Launch side effects go
through `chatLaunchService` and `agentOrgLaunchService` only.

Both drafts store the workspace as one `RunWorkspaceChoice`
(`types/runSettings/RunWorkspaceChoice.ts`): `{ kind: 'existing', workspaceId }`
or `{ kind: 'folder', rootPath }`. The `ChatWorkspaceMenu` control picks an
existing workspace or accepts an absolute folder path; a typed folder that
matches a known workspace becomes that existing choice on **Use folder**. Native
browsing can fill the same input, but only explicit confirmation selects it. A
folder is not loaded when typed or browsed: it becomes a workspace at launch.

`services/workspace/runWorkspaceChoice.ts` is the single owner of
`RunWorkspaceChoice` resolution and of the conversions to and from the older
workspace shapes that survive in owners this design did not replace:

- `resolveRunWorkspaceChoice(choice)` returns `{ workspaceId, workspaceMetadata }`
  and creates a folder workspace at most once per path. It is called by
  `chatLaunchService` and `agentOrgLaunchService`. A failure leaves the start
  page and its values intact.
- `runWorkspaceChoiceFromRootPath` (Agent **+**),
  `runWorkspaceChoiceFromTeamWorkspace` (Team **+**) and
  `runWorkspaceChoiceFromSelection` (Org **+** seed and the saved placed-Team
  workspace) convert into a choice; `toWorkspaceSelection` converts a choice
  back for `existingRunConfigStore`.
- `knownRunWorkspaceOf` is a read-only lookup (no creation) used by the
  start-surface tools to show the chosen workspace in Files and Terminal.

Views, `runMemberTree` and `components/run-settings/*` never import
`WorkspaceSelectionState` or `TeamWorkspaceSelection`.

#### Run Workspace Choice On Start Surfaces

New chat (Agents and Agent Teams) and the Org launch page (Agent Orgs) choose
the workspace with the chat **Workspace** control (`ChatWorkspaceMenu`). Its
value is one `RunWorkspaceChoice`: an existing workspace or an absolute folder
path. A start defaults to the temp workspace; **+** copies the source run's
workspace. A typed folder is not loaded when entered: at launch
`resolveRunWorkspaceChoice` (`services/workspace/runWorkspaceChoice.ts`)
creates or reuses its workspace once, and a failure keeps the start page and its
values. The bound server remains authoritative for interpreting and
canonicalizing an absolute path.

In **Open another folder**, local embedded-node Electron windows offer
**Browse…** beside the editable path. Choose a directory in the native dialog,
then explicitly press **Use folder**: choosing a directory only fills the input,
not the selected workspace. Manual typing remains available. Browser, remote-node
and mobile-runtime contexts keep manual server-side path entry without Browse;
a narrow desktop window alone does not disable it.

While the chooser is open, Browse shows **Opening…** and Browse/Use folder are
disabled. Native Cancel/Escape or an empty result preserves the path and current
workspace silently. Failure shows a localized inline error without replacing
either; retry or type the path instead. Selection focuses the input; cancel or
failure returns focus to Browse. Typing clears stale feedback.

The same interaction serves editable Org-root and placed-Team rows, including
allowed stopped saved-Org member edits. Browse never registers a workspace,
sends a message, starts a run or saves configuration. **Use folder** changes only
the existing setting/draft owner; saved-Org member changes still require
**Save**. Saved Agent/Team/Org root locks and active/read-only member restrictions
are unchanged. See the [native input contract](#native-folder-input-contract).

A Team started from New chat uses one workspace for the whole Team: the chat's
choice is applied to the root and every member (`buildChatTeamLaunchConfig`),
and `chatLaunchService.launchTeamChat` creates the Team launch draft in
`teamRunConfigStore` and sends the first message through
`agentTeamRunStore.sendMessageToFocusedMember()`. Only an Org's placed Team can
choose its own workspace (Member settings drawer); it is kept only where it
differs from the Org's. See [Agent Orgs](./agent_orgs.md#org-launch-page).

#### Native Folder Input Contract

`ChatWorkspaceMenu.vue` owns this input aid across Chat, `RunSettingsCard` and
editable placed-Team rows. It reuses `canUseLocalFolderPicker`, the actual
`windowNodeContextStore.isEmbeddedWindow` binding and bridge availability;
only embedded-node Electron outside mobile runtime may invoke
`window.electronAPI.showFolderDialog()`. Browser and remote paths are interpreted
by their connected server, never by the client's native filesystem chooser.

The existing preload/main boundary returns `{ canceled, path, error? }`. The
menu checks **error-member presence before cancellation**, including an empty
error string, because main failures can also set `canceled: true`. Rejected
invocations show the same localized error, not raw native details. Without an
error, cancel/empty leaves input and selection intact; success changes only
input text. The path-only `pickFolderPath` convenience used elsewhere is not
used here because it discards the failure distinction. No bridge, IPC, backend
or persisted-data contract changes are needed.

Pending state prevents duplicate Browse and Use-folder/Enter submission. Local
form generation, node-binding and selected-workspace identity checks discard
late replies after dismissal, unmount or a destination change; they do not
create a global dialog manager or cancellation IPC. Focus returns only to the
still-current form (input on success; Browse on cancel/error).

Only **Use folder** emits the existing `RunWorkspaceChoice`. The existing Chat,
Org-root/addressed-member and saved-config owners retain draft, registration,
locking and explicit Send/Run/Save policy. Saved roots do not become editable.
This replaces the shared form's text-only presentation, not its owners or the
retired configuration-form stack. See [Run Workspace Choice On Start Surfaces](#run-workspace-choice-on-start-surfaces)
and the [native-picker regression probe](../tests/e2e/workspaces/workspace-folder-picker-probe.mjs)
for user behavior and the separate native/controlled test boundaries.

The Existing workspace picker used elsewhere is the shared
`components/common/SearchableSelect.vue`, which is keyboard-operable as a
combobox/listbox (including inside modal dialogs). ArrowUp/ArrowDown on the
trigger opens it. In the search input, ArrowUp/ArrowDown/Home/End move the
active option (`aria-activedescendant`) and Enter selects it. Escape closes only
the popover and does not propagate to the enclosing dialog. Tab closes the
popover. Selection, Escape, and Tab return focus to the trigger because the
popover is teleported to `body`, outside any dialog focus scope.

### Existing Run Model Configuration

`RunConfigPanel.vue` is only the panel chrome for a selected saved run: it has
no launch branch. It mounts `ExistingRunConfigEditor.vue` (container), which maps
`existingRunConfigStore` state to the `components/run-settings/ExistingRunSettings.vue`
view. The container reads the focused agent from each root's own store (a hub's selected
copy, a Team's focused member, an Org's selection) and resolves its row with
`utils/runSettings/settingsSubject.ts`; the view draws that one agent, or its group
when asked (autobyteus-366). Selecting another agent of the selected run keeps
Settings open, so its unsaved edits stay (`agentSelectionStore.selectRun`). A standalone `temp-*` context (a New chat whose first send failed) has no
saved settings, so its ⚙ is hidden. The container and `existingRunConfigStore`
own a Settings-scoped canonical network load, local draft, schema readiness,
mutation state, and reconciliation; the view only renders state and emits
intents. `existingRunConfigStore.discardChanges()` backs Cancel, and
`reloadCanonical()` refreshes editability after the view's stop action
(`useRunStopAction` selects `stopTeamRunMember` for one member and Team
termination for the Team view). Cached
history lifecycle state may conservatively relock the current target but cannot
unlock it or supersede the Settings-owned read.

For every run kind, Settings' delegated rows are the run's tree rows
(`composables/runSettings/useDelegatedRunRows.ts`, the tree held while Settings show
it), each with the launch its run has now (the row's `launch`); a save's change
reaches them as the tree's next change. Settings load no delegated run's
conversation and attach no runtime. This replaced the Agent draft's
`delegatedSnapshot`.

Delegated Save waits for `reloadCanonical(true)` before announcing success.
The save lock covers mutation and readback, and same-target refresh preserves
the mounted editor/disclosures. Failed writes retain edits; accepted writes
with failed readback clear committed drafts but require read-only Refresh before
more editing. Retry uses the same complete canonical read, including when the
initial draft is unavailable. Request IDs and window-node binding revisions
reject stale completions after root/node changes. No persistence format,
launch-default policy, conversation identity or stop/resume contract changes.

Run IDs, definition identity, automatic-tool policy, Team topology and
addresses are fixed. The Members list stays readable while locked. Eligible
stopped subjects can change runtime, model and settings without launching;
only a stopped Org's placed-Team workspace is editable.

Saved standalone Team root/member workspaces use the canonical execution
tree's `workspace_root_path` as the sole displayed value, shown as a locked
row. The saved-run member tree (`buildRunMemberTree` saved-run variant in
`utils/runSettings/runMemberTree.ts`) performs no workspace-ID lookup or
physical availability check. A stopped AgentOrg's placed Team keeps its
editable workspace, converted through `runWorkspaceChoice.ts`. Model Save does
not mutate saved Team workspace paths.

`existingRunModelOptionsClient` reads server-owned Agent or configured-Team
options for the saved subject. It receives self-contained current and
replacement descriptors; it does not intersect server choices with a second
frontend catalog. Model offers are scoped to the selected runtime. Claude Agent
SDK, Codex App Server, Antigravity CLI, Grok Build and DeepSeek Harness use the backend's distinct offered
IDs without a platform capacity comparison. For AutoByteus, a replacement with verified
positive non-decreasing context capacity keeps the session; one with a smaller or unknown
capacity is still offered and starts a fresh session that continues from the work journal
(the native help text says so; the Save message of a standalone run says "Model saved.
Your next message starts a fresh session…"). An exact saved
Claude `default` can remain current-only with its schema, but a filtered alias
is not a new choice. Advisory options are rechecked by the server on Save.
Unavailable native capacity does not block same-model settings when ordinary
exact-current/schema/editability checks pass. No extra derived budget, output,
tokenizer, or compaction-threshold compatibility gate exists.

Existing-run consumers subscribe to one coherent `selection-change` pair.
Changing model clears old explicit config to null before target-schema/default
presentation; changing settings keeps the selected model. Dirty/no-op compares
both model identity and semantic settings. Launch consumers retain their
existing event contract; model defaults displayed by the shared controls are
not implicitly persisted. Option results are scoped to the current subject and
saved identifier so stale reads do not authorize another target's draft.

The server composes General Process liveness with the separate Application
ownership lease. `ATTACHED`, `TERMINATING`, and `FAILED` Application bindings
lock the exact Agent/Team identity; `TERMINATED` and `ORPHANED` release it.
Startup recovery, lookup/provenance disagreement, or unreadable binding evidence
fails closed. The user journey is sequential: complete Stop/terminalization,
enter Settings for a fresh read, edit, Save, then let a later message restore the
same identity with the saved model/settings pair.

For Team runs, `existingTeamModelConfigDraft.ts` projects the exact flat V2 root
and direct configured Agents. A stopped member is editable even in a live
Team. A root change requires the Team itself to be stopped. It previews on
every member except direct edits in this draft. Reverting the root restores
each untouched member's original selection. Reset uses the current Team
selection, not the definition. Save asks before overwriting saved differences;
a restart while confirmation is pending closes it and retains edits.
`updateTeamRunSelections` takes exact configured-Team/configured-Agent patches.
Task nodes and fixed launch identity are not patch targets. All intended scopes must validate against their own original saved
baseline before the one tree write; incompatible direct Agents are not silently
removed from the patch set.

`projectHistoricalModelConfigFields(...)` still owns residual safety. Explicit
values that current controls can represent remain normal fields; stale, removed,
or unrepresentable values remain visible once as historical residuals. Catalog
or schema unavailability keeps Save locked, and the server validates every
submitted scope against its requested runtime and selected model before persistence.
Historical residuals belong to the unchanged canonical model; replacement does
not transfer its old explicit keys into the target schema.

Save requires a stopped, editable, schema-ready, changed draft. The
revision-free Agent/Team mutations return canonical state, editability, outcome,
and field errors. Both commands require `runtimeKind`, `llmModelIdentifier` and explicitly
present nullable `llmConfig` per selection. Agent `canonicalSelection` replaces
the former config-only response; Team retains `canonicalExecutionTree`. A
supported restore that wins the General lifecycle lane
relocks the client with `RUN_ACTIVE`; a persistence-indeterminate response forces
canonical verification before another Save. Post-write Team read uncertainty
can return the last known tree without claiming rollback. The existing client
verification lock persists through failed reads; Retry rereads canonical state,
installs the pair/tree, and clears stale feedback without a second mutation.
Navigation discards unsaved values.
There is no configuration revision, retained-draft rebase, or browser
multi-writer merge policy. A successful Settings save records the launch choices;
the next message uses them on the same run, with any pending runtime switch.
It never starts/hot-mutates a backend or performs
Save-time compaction, history conversion, or reset. Existing runtime compaction
algorithms remain; future model-specific budgets/timing need not be identical.
Frontend and backend use the complete-pair API together, without an old-client
adapter or persisted-data migration. See [Settings](./settings.md#existing-run-configuration)
for the user workflow and [server model-selection policy](../../autobyteus-server-ts/docs/modules/llm_management.md#persisted-run-model-selection-validation)
for runtime-specific authority and uncertainty limits.

The model-config surface is schema-driven, not thinking-only. It renders
explicit `llmConfig` values first and valid schema defaults second; showing a
default does not write that value into the launch buffer. The top-level
**Thinking** state is computed from provider schema keys such as
`reasoning_effort`, `thinking_enabled`, `thinking_type`, `thinking_level`, and
`include_thoughts`, not from model/display names. If a schema-backed model has
reasoning enabled by default but no supported off value, the UI can show
**Thinking** on in a non-disable-capable state instead of emitting an unsupported
off payload.

Runtime-scoped model catalog rows can also carry an optional plain-text
description independently from their display name and executable identifier.
Every LLM model picker (run config, team member override, existing-run
Settings, application launch profile) builds its options
through the single `buildModelSelectionGroups` owner in
`utils/modelSelectionOptions.ts` and renders them with the shared
`SearchableGroupedSelect`: the open option list renders a wrapping secondary
line and search matches the identifier, display/selected labels, description,
and the Recommended badge text case-insensitively. The closed control remains
compact, and selection still emits only the model identifier. Null, empty, or
whitespace-only descriptions fall back to the existing name-only row without a
placeholder. Claude Agent SDK descriptions come from its live runtime catalog
and must not be hard-coded in the frontend.

For Claude Agent SDK, options are labeled by the server-provided canonical
model ID (`canonicalName`, e.g. `claude-opus-5-5[1m]`, falling back to the SDK
value), with `<Claude display name> · <description>` below and
`Anthropic / <canonical ID>` when selected. The backend owns the offered set:
it omits a proven redundant `default` alias and recommends its listed sibling,
or keeps `default` offered when no matching sibling is proven. The frontend
orders `selectionPresentation.recommended` rows first but does not infer or fold
aliases. For a server-origin saved/seeded ID absent from offered rows,
`SearchableGroupedSelect` renders a separate selected-value display and the
exact-current descriptor supplies schema. This retains a saved `default` ID
without turning it into a new choice or silently persisting the sibling. Agent,
Team, mobile Run setup and Application Setup request batched
`runtimeCurrentModelDescriptors` for their server-origin current IDs; stopped
Settings receives its current descriptor directly in run options. Missing exact
detail remains visibly unavailable rather than guessed. Other runtimes keep
their existing labels and receive `selectionPresentation: null`.

Where `ModelConfigSection` is still used (mobile run setup, definition launch
preferences), editable agent and team launch config initializes **Advanced**
from effective **Thinking** state. Effective **Thinking** ON opens **Advanced**
by default so users can see defaults such as Codex `reasoning_effort: "medium"`
or DeepSeek `reasoning_effort: "high"`. Effective **Thinking** OFF or
unavailable leaves **Advanced** collapsed initially, but still openable.
Toggling a supported **Thinking** control ON opens **Advanced** automatically;
toggling OFF after inspection does not force-collapse the section.

Start surfaces and launch config intentionally do not expose a skill-access dropdown.
Standalone runs inherit the selected agent definition's configured skills, and
team runs apply each leaf member's configured skills. Launch, edit and restore
payloads carry no skill field.

Desktop start surfaces and saved-run settings use the chat-composer controls
(`ChatWorkspaceMenu`, `ChatApprovalToggle`, `ChatModelMenu`,
`ChatThinkingControl`, `ChatModelOptionControl`) as labelled rows in
`components/run-settings/RunSettingsCard.vue`. Member customization lives in
the Member settings drawer (see [Agent Orgs](./agent_orgs.md#member-settings)),
not in long per-member forms. A member's thinking is customized only when its
thinking settings differ from its parent's.

Non-thinking model parameters are **other model settings**
(`utils/runSettings/modelOptions.ts`): every config-schema enum or boolean that
is not a thinking key, labelled by its schema title. For Codex, a fast-capable
model exposes `service_tier` as **Fast mode**. In the message box each is its
own chip after Thinking (a toggle "⚡ Fast" for a default-or-one-value setting, a
menu for multi-value settings); on labelled surfaces (Org card, member rows,
saved-run settings) it is a row under Thinking. Default leaves the parameter
unset. Thinking and other settings are independent (changing one keeps the
other); choosing another model resets both. Thinking semantics stay in
`llmThinkingConfigAdapter`; `service_tier` is not a thinking key.

`ModelConfigSection` / `RuntimeModelConfigFields` remain only for mobile run
setup and definition launch preferences.


### New Run From Existing Run

**+** on a run starts another run like it, through `useRunStart`:

- **Agent** (the Chat run view, including a delegated child's view):
  `copyAgentFromConfig(displayed config)` opens New chat for the agent on
  screen, prefilled with its workspace (temp when it has none), runtime, model,
  `llmConfig` (thinking and other model settings) and tool approval.
- **Team:** `copyTeamRun` reads the run's canonical resume configuration
  (`loadTeamRunLaunchSeed`) and opens New chat for the Team with its root
  settings and member overrides.
- **Org:** `copyOrgRun` opens the Org launch page with `sourceOrgRunId`;
  `agentOrgLaunchDraftStore` reads the run and copies its settings and member
  overrides. A placed team keeps its workspace only where it differs from the
  Org's.

The source run itself remains a persisted existing-run context whose eligible
model settings can be edited only through Settings. If the source cannot be read
or copied, the start surface opens with the definition's defaults instead of
inventing historical config.

Copied settings are kept as they are, including backend-provided thinking
fields such as `reasoning_effort: "xhigh"` and other settings such as
`service_tier: "fast"`; the copied runtimes' availability and model catalogs load
before Send/Run is offered. Choosing another model is the cleanup boundary: it
resets thinking and the other model settings to the new model's defaults, so a
stale key such as `service_tier` is not carried to a model whose schema lacks it.

---

## Level 2: Service Layer (Event Routing)

The service layer bridges the gap between the WebSocket transport and the application's business logic. It essentially functions as a router.

### `AgentStreamingService.ts`

- **Role**: WebSocket facade for single-agent streams.
- **Responsibilities**:
  1.  Maintains the WebSocket connection (`transport/WebSocketClient`).
  2.  Parses raw JSON messages into typed `ServerMessage` objects (`protocol/messageTypes`).
  3.  Passes generic standalone messages to the shared
      `applyLiveAgentFrame(...)` projector: the fold (`foldAgentFrame`, which a
      snapshot's frames also go through) plus the live-only effects (browser
      focus on an `open_tab` success, the run list's row). Team routing resolves exact
      task/member identity and required task-navigation mutation first, then
      uses the same projector for the resolved context.
  4.  Applies each `SEGMENT_CONTENT` message once and immediately because the
      server has already shaped the transport cadence. On the sequenced Team,
      Org and delegated-agent streams, content arrives as a content batch, and
      each of its items is applied as one `SEGMENT_CONTENT` (see below).

### Live Run Stream Reconnection

The four live run streams (standalone agent, Team, Org, and a run's delegated-agent
collaboration stream) share one rule for *when* to try again. Each stream owner still
decides how it connects, what counts as success, and how it catches up.

- `transport/WebSocketClient` is a plain socket. It never retries and has no
  `RECONNECTING` state. `onDisconnect(reason, retryable)` tells the owner that a close was
  not intended and whether it may be retried. Close codes 4004 and 4005 are not retryable,
  nor is a credential-refusal close. An intentional `disconnect()` emits nothing.
- A **credential-refusal close** (`services/liveStreamLifecycle/credentialRefusalClose.ts`,
  autobyteus-435): 4401, or 4403 with `REMOTE_ACCESS_DEVICE_REVOKED`, `NODE_CREDENTIAL_REVOKED`,
  `NODE_CREDENTIAL_INVALID` or `PEER_UNPAIRED` as the reason. Every owner (agent, Team, Org,
  collaboration, file explorer) starts over instead of retrying after one; 4403 for Phone Access
  off or a network refusal stays retryable, so those streams resume when it changes back. Each
  owner keeps its own other final codes. On the phone, the end of the session also closes every
  live stream (`closeAllLiveStreams.ts`: each registry's close-all action).
- Each owner holds one `LiveStreamReconnectScheduler`
  (`services/liveStreamLifecycle/liveStreamReconnectScheduler.ts`). Its states are `idle`,
  `attempting`, `connected`, `waiting` and `held`.
  - While the page is visible it waits 1, 2, 4, 8 and 16 s after consecutive failures, then
    30 s, and repeats that forever. It never gives up.
  - At the fifth consecutive failure it reports a persistent failure once per failure
    streak, and retrying goes on.
  - While the page is hidden it holds: a loss or an ended wait makes no attempt.
  - On a page resume it attempts at once. `pageResumeSignal.ts` owns the one set of DOM
    listeners: `visibilitychange` to visible, or `online` while visible.
  - After the page was hidden for 30 s or more, it asks the owner to re-synchronize a
    stream that still looks connected, because the socket may have died while the page
    was hidden.
- The owners, per stream:

  | Stream | An attempt | Success | Re-synchronize |
  | --- | --- | --- | --- |
  | Agent run (`AgentRunStreamReconnection`) | Opens the socket; its snapshot is the catch-up (autobyteus-688 C-1), nothing is read beside it | The socket is open | `dropConnection()`, then attempt |
  | Team (`TeamStreamingService`) | Reconnects the transport | The snapshot is accepted | Quiet close, then attempt |
  | Org (`AgentOrgStreamingService`) | Transparent recovery | The snapshot is accepted | Retires the generation (pending commands are rejected with "re-synchronizing"), then attempt |
  | Collaboration (`AgentRunCollaborationStreamingService`) | Opens the socket | The snapshot is accepted | Closes the socket, then attempt |

  Further rules per owner:
  - Team: `connect()` starts the scheduler over. `reopen_required` stays terminal for the
    service itself, with no transport retries: a separate recovery owner
    (`teamStreamAutoRecovery`, one scheduler per Team on this same schedule) replaces the
    failed service with a verified one, as the rules under
    [`agentTeamRunStore.ts`](#agentteamrunstorets-agent-teams) describe.
  - Org and collaboration: a persistent failure reports the error and rejects readiness.
    A 4004 close starts the collaboration scheduler over; a credential-refusal close starts
    either one over (the Org's context still requires a reopen).
  - Agent run: whether the node is reachable is the reconnection's fact (autobyteus-738).
    It counts retryable losses since the node last bound the stream; at the second one it
    marks the agent run in `stores/agentRunStreamReachabilityStore.ts`, and a bind, a
    non-retryable close (the node answered) or the stream's disposal clears the mark. A
    re-synchronization drops on purpose and counts nothing. The store holds data only and
    this owner alone writes it; the phone's run screen reads it for its "Not reachable"
    bar.
- The store's Agent Connect Rule (`agentRunStore.connectToAgentStream` →
  `requestConnect()`):
  - while `waiting`, it catches up now;
  - while `held`, `attempting` or `connected`, it does nothing;
  - while `idle`, it makes a plain connect.
- An agent run's attempt reads nothing before its socket: it opens the socket, and the
  stream's first snapshot (its stored part, its unconfirmed turns' frames and its base,
  then the frames after the base) is the catch-up
  (`services/agentStreaming/agentRunStreamReconnection.ts`).

### Server-Owned Stream-Content Cadence And Immediate Frontend Projection

Every chat WebSocket session (standalone Agent, AgentTeam, AgentOrg and the
delegated agents of a standalone run) uses the same server-side
`AgentStreamWebSocketEgress`. Runtime and provider adapters still publish every
fine-grained canonical event; only the client-bound WebSocket content lane is
shaped. The policy does not select a different path for AutoByteus, Codex,
Claude, a particular provider, or a particular model.

- The shared per-connection presentation pipeline runs identity-aware filters,
  one content scheduler, the terminal sink, and non-mutating observers. Its
  default status filter forwards the first and every changed `AGENT_STATUS` for
  an exact standalone/member/task identity and suppresses only an exact repeated
  payload. Reconnect starts with fresh filter state; canonical runtime status
  companions and non-WebSocket subscribers remain unchanged.
- The first pending `SEGMENT_CONTENT` receipt opens a fixed, non-sliding window.
  The interval is read when that window opens from
  `AUTOBYTEUS_STREAMING_CONTENT_FLUSH_INTERVAL_MS`; the effective default is
  500 ms and valid configured values are whole milliseconds from 100 through
  2,000. A setting change therefore applies to the next newly opened window of
  an already-active stream without a restart.
- Adjacent content messages are mergeable only when every payload field other
  than `delta` is equal. Their delta bytes are concatenated in receipt order;
  different run/turn/segment/member/task identity remains a separate ordered
  content group.
- Policy-declared routine companions (`CONNECTED`, command acknowledgements,
  token-usage updates, and non-terminal `initializing`/`running` status) remain
  immediate and visible without flushing, resetting, or splitting the pending
  content lane. Terminal/dependent status, segment boundaries, tool/lifecycle
  transitions, errors, completion, interruption, and conservative unknown
  messages flush earlier content before they are sent.
- `AgentStreamingService`, `TeamStreamingService`, and the team generic
  dispatcher pass each shaped content message through the shared projector's
  normal immediate handler transaction. There is no frontend stream-content
  scheduler, presentation timer, or second cadence delay.
- Team routing still resolves structural members and transient task-agent or
  task-team children before applying the message. The server egress preserves
  the mapped identity and does not guess frontend context.
- The Team, Org and delegated-agent streams are sequenced: the client needs
  every root `change_sequence` after its snapshot exactly once and in order, and
  reopens on a gap (`sequencedStreamRange.ts`, `advanceSequencedStream`). They carry
  no agent's conversation (autobyteus-688 C-6): a Team's member frames are its
  `AGENT_STATUS` (folded into the member's context) and its `TOKEN_USAGE_UPDATED`
  (the Team meter only), its `MEMBER_INPUT_MESSAGE` settles a send, and an Org's
  `agent_presentation` is an agent's status or token usage. So no content batch
  reaches them; each frame covers its one sequence. An agent's own stream keeps its
  `SEGMENT_CONTENT_BATCH`. The server rules are in
  `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md`
  (Client-Bound Content Cadence).

The standalone payload type and the final content remain unchanged. Raw runtime
events, internal subscribers, raw traces, working-context snapshots, run
history, and other persisted data remain fine-grained/unchanged and require no
migration. A physically lost/closed socket still has no replay guarantee; the
session disposes pending unsendable state instead of claiming delivery.

### Explicit Stream Mutation Effects

`agentStreamMessageProjector.ts` is the single generic message-to-context
projection boundary for standalone and team-member streams. Each handler
reports actual effects instead of relying on message type alone:

- `conversationChanged` controls the one authoritative `conversation.updatedAt`
  assignment;
- Event Monitor work is `NONE`, `PRESENTATION`, or `STRUCTURAL`; and
- run-history work is `NONE` or `PRESENTATION` (the row's status and title). The
  row's time is never a frame's: it is the node's `lastActivityAt` on
  `/ws/run-status` (autobyteus-688 C-8), which `runStatusStore` hands to
  `runHistoryStore.applyRunActivity`; the row keeps the later minute
  (`isLaterRunActivity`). The run list holds every listed run's state for it.

The projector commits those effects once after the handler transaction.
Duplicate, invalid, final-equal, Activity-only-detail, or other unrepresented
traffic remains a no-op for unrelated consumers. A Team view's tree change
(`RUN_TREE_CHANGED`) is one effect (`apply_run_tree_change`) that updates the run's
tree in `runTreeStore`; the cached navigation reads the tree, and visible
display/status changes patch an exact indexed row. This prevents an
unfocused stream from multiplying complete Event Monitor and workspace-tree
projections while preserving the selected stream's progressive rendering.

### Progressive Rich Text/Reasoning Presentation

The frontend presents active, completed, historical, and hydrated text through
one rich path. `AIMessage.vue` dispatches typed segments without deriving a
presentation-completion selector. `TextSegment.vue` passes the current
accumulated text directly to the reactive `MarkdownRenderer.vue` on each
server-shaped revision. `ThinkSegment.vue` remains collapsed by default; while
expanded, it passes current accumulated reasoning through the same renderer and
updates it progressively. Markdown parsing, sanitization, syntax highlighting,
math, Mermaid, images, links, and enabled file actions therefore retain one
authoritative owner throughout the segment lifecycle.

`SEGMENT_END`, turn completion, interruption, and error paths still finalize
segment and message state for lifecycle, terminalization, and Event Monitor
consumers. That completion metadata no longer chooses a presentation renderer
or causes a live-to-final renderer switch. Server-owned WebSocket cadence is
the only normal content-shaping delay; the frontend adds no presentation timer.
Background streams now avoid blanket Event Monitor witness work and dynamic
run-history reconstruction through explicit mutation effects and the cached
navigation projection. Very large or feature-heavy focused Markdown revisions
can still be expensive; higher-scale parsing/worker isolation remains a
separate deferred optimization rather than part of this contract.

### Dispatch Logic

Incoming events are routed based on their `type`:

| Event Type                | Handler Function                                   | Purpose                                                         |
| :------------------------ | :------------------------------------------------- | :-------------------------------------------------------------- |
| `SEGMENT_START`           | `segmentHandler.handleSegmentStart`                | Creates or merges a transcript UI segment (Text, Code, Tool) and seeds/hydrates a pending Activity row for eligible displayable tool segments. |
| `SEGMENT_CONTENT`         | `segmentHandler.handleSegmentContent`                | Immediately appends the already server-shaped ordered delta to the existing segment; the frontend has no additional cadence scheduler. |
| `SEGMENT_END`             | `segmentHandler.handleSegmentEnd`                  | Finalizes transcript segment state/metadata, including interrupted/failed terminalization, and hydrates the matching Activity row without inventing execution success. |
| `TURN_STARTED`            | inline lifecycle handling                          | Marks a new turn boundary in the protocol; current clients treat it as an observable lifecycle checkpoint. |
| `TURN_COMPLETED`          | `agentStatusHandler.handleTurnCompleted`           | Marks the current AI message complete for that turn without waiting only for idle inference. |
| `AGENT_STATUS`            | `agentStatusHandler.handleAgentStatus`             | Updates run/member status (`offline`, `initializing`, `idle`, `running`, or `error`) and its running background task count (`background_tasks_running`); no legacy transition-field names. Team payloads with explicit task-agent or task-team identity update the transient task execution projection and remove it after terminal cleanup; projection routing must not depend on generated run-id patterns or structural team names alone. |
| `AGENT_COMMAND_ACK`       | command-specific correlation before generic dispatch | Handles the discriminated `SEND_MESSAGE` and `INTERRUPT_GENERATION` arms separately. Send acknowledgements preserve their status/error behavior. Interrupt acknowledgements must match command id plus exact standalone/team-member target; the streaming service settles the Stop as `accepted` (also for a Stop that found nothing to stop) or `refused`, without lifecycle or transcript mutation; `runInterrupt` alone presents it (no toast for `accepted`, one localized toast for `refused`). |
| `TEAM_RUN_LIFECYCLE`      | `teamHandler.handleTeamRunLifecycle`                | Validates `team_run_id` and updates only root `AgentTeamContext.isActive`; subscription and exact member status remain independent. |
| `COMPACTION_STATUS`       | `agentStatusHandler.handleCompactionStatus`        | Normalizes compaction lifecycle payloads into latest run state plus `kind: 'compaction'` activity rows (`requested`, `started`, `completed`, `failed`, `stopped`). |
| `SYSTEM_INSTRUCTIONS_SUPPLIED` | `systemInstructionActivityHandler.handleSystemInstructionsSupplied` | Upserts one completed `kind: 'system_instruction'` Activity row by raw trace ID without mutating conversation, Event Monitor, or lifecycle. |
| `ASSISTANT_COMPLETE`      | `agentStatusHandler.handleAssistantComplete`       | Legacy completion signal that still marks the current AI message complete. |
| `ERROR`                   | `agentStatusHandler.handleError`                   | Surfaces unrecoverable agent/runtime errors into the conversation and terminalizes still-open tool-like rows as errors. |
| `TOOL_APPROVAL_REQUESTED` | `toolLifecycleHandler.handleToolApprovalRequested` | Sets segment status to `awaiting-approval`; task-agent approval payloads retain concrete task-agent run id and logical member route/path, while task-team scoped approvals retain task-team run id plus relative child selector for card-level approve/deny routing. |
| `TOOL_APPROVED`           | `toolLifecycleHandler.handleToolApproved`          | Marks invocation as approved before execution starts.           |
| `TOOL_DENIED`             | `toolLifecycleHandler.handleToolDenied`            | Marks invocation as terminal denied immediately.                |
| `TOOL_EXECUTION_STARTED`  | `toolLifecycleHandler.handleToolExecutionStarted`  | Sets segment status to `executing`.                            |
| `TOOL_EXECUTION_SUCCEEDED`| `toolLifecycleHandler.handleToolExecutionSucceeded`| Sets terminal `success` + stores result payload; hydrates arguments when the terminal payload carries them. |
| `TOOL_EXECUTION_FAILED`   | `toolLifecycleHandler.handleToolExecutionFailed`   | Sets terminal `error` + stores failure details; hydrates arguments when the terminal payload carries them. |
| `TOOL_LOG`                | `toolLifecycleHandler.handleToolLog`               | Appends diagnostic execution logs only.                         |
| `ARTIFACT_PERSISTED`      | inline no-op compatibility                         | Ignored by the current client; published artifacts are not displayed in the current web UI. |
| `FILE_CHANGE`             | `fileChangeHandler.handleFileChange`        | Syncs touched files and generated outputs into the run-scoped Agent Artifact store. |
| `SYSTEM_TASK_NOTIFICATION` | `systemTaskNotificationHandler.handleSystemTaskNotification` | Appends backend-provided system-task notification content as a `system_task_notification` AI message segment without rewriting the display text; a notice whose `message_id` the conversation already shows (a snapshot's stored copy, a replayed frame) adds nothing (autobyteus-526: one card per notice). The feed draws each notice as its own labelled row, never inside the agent's message (autobyteus-585). The restart reminder's card shows the stored UTC restart time in the viewer's own time zone (`utils/restartReminderLocalTime.ts`); the stored and model-facing text stay UTC. |
| `INTER_AGENT_MESSAGE`      | `teamHandler.handleInterAgentMessage`       | Preserves existing conversation rendering only. |
| `TEAM_COMMUNICATION_MESSAGE`| `teamHandler.handleTeamCommunicationMessage` | Upserts normalized Team Communication messages and child reference files into the Team Communication store. |
| `BACKGROUND_TASK_UPDATED` | `backgroundTaskHandler.handleBackgroundTaskUpdated` | Upserts one background-task snapshot (by `task_id`, with its `end_reason` and `exit_code`, both `null` when unknown) into `agentBackgroundTaskStore` for the receiving run; it never changes run status or the active right-panel tab. |
| `TOKEN_USAGE_UPDATED`    | `tokenUsageHandler.handleTokenUsageUpdated`        | Applies server-accounted token/cost deltas to `tokenUsageMeterStore`; the frontend does not compute authoritative accounting or pricing. |

---

## Level 3: Segment Processing & State Management

Unlike the previous architecture, the frontend **does not** parse raw text/XML tags. The backend is responsible for all parsing and sends "Segments" as its primary unit of communication.

### Segment Handlers (`services/agentStreaming/handlers`)

These handlers are pure functions that take a payload and an `AgentContext`, and mutate the context.

#### `segmentHandler.ts`

- **`handleSegmentStart`**: Finds the current AI message (or creates one) and pushes/merges a new Segment object (e.g., `ToolCallSegment`, `WriteFileSegment`) for transcript structure. When that segment is an eligible displayable tool invocation with a stable invocation id and tool identity, it delegates to `toolActivityProjection.ts` to seed or hydrate the matching pending Activity row. File-change sidecar state is still not inferred here; the backend emits dedicated `FILE_CHANGE` events for the Artifacts experience.
- **`handleSegmentContent`**: Finds the segment by backend-provided
  `segment_type` + `id`, appends string deltas, and reports whether visible
  presentation state changed. Live services call it once per already-shaped
  WebSocket message and commit that normal handler transaction immediately.
  The server egress—not a frontend projector—decouples Vue mutation cadence
  from provider chunk size. The frontend intentionally trusts the identity contract; provider
  adapters must emit different ids for distinct text blocks that belong on
  different sides of tool cards instead of relying on frontend runtime-specific
  reorder logic.
- **`handleSegmentEnd`**: Performs transcript cleanup, sets the final tool name if it was streamed lazily, preserves final metadata such as arguments, and marks the segment as "parsed" (ready for execution state changes). When the backend sends `interrupted` or `failed` terminal metadata, it marks the segment/tool row terminal (`interrupted` or `error`) and stores the reason/error instead of leaving a spinner. It also delegates segment metadata hydration to `toolActivityProjection.ts`; lifecycle events remain authoritative for successful execution and terminal result/error state.

Reasoning/Thinking rendering follows the same generic identity contract. Live
`SEGMENT_CONTENT(segment_type=reasoning)` events with the same backend-provided
id append to one `ThinkSegment`, while a different id creates a distinct
Thinking block in stream order. A stored run's history frames carry the same
segment ids, so the snapshot's fold likewise creates one `ThinkSegment` per
stored reasoning row. Runtime adapters therefore own
contiguous reasoning-block identity and semantic boundaries; the frontend must
not parse Codex provider item ids, infer adjacency, merge neighboring reasoning
rows, or repair pre-fix history. For Codex, allocator-owned ids let consecutive
completed provider reasoning items remain one live/persisted block until a new
ordered conversation card, assistant text, turn boundary, or terminal error.
A matching result/status/log/completion that updates an already-positioned tool
card is not a new ordered boundary; a result-first lifecycle event that causes
the generic handlers to synthesize a missing tool card is. The Codex adapter
uses completed reasoning item snapshots as the sole supported summary-content
source and permanently ignores `item/reasoning/summaryTextDelta` with no output
or state effect. The frontend neither consumes that provider method nor adds a
fallback for it.

Card synthesis depends on valid normalized invocation identity and tool name,
not on argument readiness. Therefore an unseen terminal with identity/name but
absent arguments is already a visible boundary. A later matching terminal that
supplies authoritative arguments updates that card and must not move the
boundary past reasoning rendered after the first terminal. A malformed terminal
that lifecycle parsing rejects creates no card and has no grouping effect.

Live/reload Thinking-boundary equivalence depends on durable normalized
evidence. If a provider tool card was observed while authoritative call
arguments were unavailable and the process fails before any physical call can
be written, that process-local observation is intentionally not reconstructed;
reload must not fabricate a missing tool card or promise exact boundary parity
for that evidence-free case.

#### `systemTaskNotificationHandler.ts`

- **`handleSystemTaskNotification`**: Preserves backend-authored `SYSTEM_TASK_NOTIFICATION` payload content and sender identity by appending a `system_task_notification` segment to the current AI message. The frontend must not rewrite task-delegation display copy or convert these notifications into user/member input rows.
- **A notice is its own conversation row (autobyteus-585).** The notice stays a segment of the AI message in the conversation model (live handler and history hydration alike). The feed's row builder, `buildRecentEventMonitorPresentation` (`services/eventMonitor/recentEventMonitorWindow.ts`), turns each `system_task_notification` segment into a `notice` item. That item ends the agent's run of segments, so the agent's content before and after it becomes separate agent rows, in order. `AIMessage.vue` never receives a notice segment. A message split into several rows shows and counts its token usage once, on its last row (`showsUsage`). The feed draws a notice row with `data-speaker="system"` (desktop and phone); on the phone the agent row after it shows the agent's avatar and name again.
- **The feed keeps the conversation's own order, and every row's time is the node's (autobyteus-628).** `buildRecentEventMonitorPresentation` shows the messages in the conversation array's order and never sorts them by their times. Only a compaction row is placed by time (before the first message row with a later time). Every time a row shows comes from the node: `occurred_at` on the timed live messages, `accepted_at` on a pending input-state entry, `received_at` on a member's input echo, and the stored `ts` after a reload; the strict stream parsers (`messageParser`, the Team and Org parsers) refuse a timed frame without `occurred_at`, and the app stamps no row with its own clock. An own send has no time (`Message.timestamp` is `null`) until the node confirms it, and a conversation's `updatedAt` is derived from its row times. A viewer whose clock is behind or ahead of the node's therefore draws the user's message, its platform notice and the agent's reply in the order the node recorded them, live and after a reload (the node's replay builder puts a preface notice right after its input, [Run History](../../autobyteus-server-ts/docs/modules/run_history.md); the wire fields are in [Row Times](../../autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md#row-times)). The run list's own "last activity" time still reads the viewer's clock (a follow-up).
- `SystemTaskNotificationSegment.vue` is the notice row's content: a small icon in the avatar column, the label as its speaker line (above the body on the desktop, beside the icon on the phone), and a muted body rendered through the normal markdown message renderer. It keeps `system-task-notification`, its test id, `role="note"`, and an aria-label equal to the label. It is light, like chat content, not a prominent alert card. Every notice is labelled: by sender, then by header, otherwise **Platform notice**:
  - **Application restarted**: `system.restart_resume`, or `[Platform notice — application restarted]`;
  - **Skill updated**;
  - **Tools updated**;
  - **Agent runtime changed**: `system.runtime_handover`;
  - **Background tasks finished**: `system.background_task_notifier`, or `[Platform notice — background tasks finished]`;
  - **New task**: `system.task_delegation`, a delegation's work packet, the delegated run's first row (autobyteus-677). It is
    never a "You" row: the server presents the packet as a notice, live (its own stream, a Team's or an Org's, which carry
    the notice's `sender_id`) and read back; runs stored before were converted once by `20261130_message_sender_marks`.

  A first line `[Platform notice — …]` (and the blank line after it) is not repeated in the body.
- **Skill update notices** use the same segment. When the sender is `system.skill_update_notifier`, or the content starts with `[Platform notice — skill updated]` (replayed history), the segment shows the label and aria-label **Skill updated**. The key is `workspace.components.conversation.segments.SystemTaskNotificationSegment.skillUpdated` (en "Skill updated", zh-CN "技能已更新"). The user's message that carried the notice still renders as typed. See the server's [Skill Update Notices](../../autobyteus-server-ts/docs/modules/skill_update_notices.md).
- **Tool list notices** use the same segment. When the sender is `system.tool_list_update_notifier`, or the content starts with `[Platform notice — tools updated]` (replayed history, Team streams), the segment shows the label **Tools updated** and only what changed ("Now available: a, b. No longer available: c."); the header and its lead sentence are not shown. A failed Codex/Grok reopen is not a notice: the message fails like any failed message: the server sends one run `ERROR` (no evidence) for the message that was not sent, on a single run's stream and a Team member's Team stream alike, shown in the conversation through `handleError`. See the server's [Tool List Updates](../../autobyteus-server-ts/docs/modules/tool_list_updates.md).

#### `toolLifecycleHandler.ts`

- Routes explicit lifecycle events through dedicated parse/state modules.
- Enforces normal non-terminal progress while allowing provider order where `TOOL_EXECUTION_STARTED` can arrive before `TOOL_APPROVAL_REQUESTED`; in that case `awaiting-approval` remains the active UI state until approval/denial/terminal events arrive.
- Enforces terminal precedence: `success` / `error` / `denied` are terminal and cannot be regressed by later non-terminal events or logs.
- Hydrates arguments from lifecycle payloads. `TOOL_APPROVAL_REQUESTED` and `TOOL_EXECUTION_STARTED` are the primary sources; `TOOL_EXECUTION_SUCCEEDED` and `TOOL_EXECUTION_FAILED` may also carry arguments as a defensive result-first recovery path for runtimes whose start event is missed or arrives out of order.
- Owns lifecycle state transitions and delegates Activity projection to `toolActivityProjection.ts`. Lifecycle events create the row if no segment has seeded it yet, and otherwise update the same Activity row by exact invocation id only.

#### `toolActivityProjection.ts`

- Owns the shared live Activity projection policy used by both segment and lifecycle handlers.
- Seeds pending/running Activity visibility from eligible tool-like `SEGMENT_START` payloads so the right-side Activity panel appears when the middle tool card appears.
- Deduplicates segment-first and lifecycle-first paths by exact invocation id only, merges arguments and tool names, projects logs/result/error updates, and preserves terminal status precedence.
- Treats backend/provider invocation ids as opaque identity tokens for distinct tool calls. Colon suffixes are never stripped or aliased by frontend projection: provider-generated ordinals such as `run_bash:0`, `run_bash:1`, semantic-looking suffixes such as `call_1:write_file`, and approval metadata suffixes such as `call_1:approval-1` are distinct ids unless the backend emits the same canonical id on every related event. Producer adapters must keep approval ids and other provider metadata out of public `invocation_id`.
- Skips placeholder or missing generic tool names to avoid noisy blank Activity rows.

#### `systemInstructionActivityHandler.ts`

- Accepts only the parsed strict `{ trace_id, content, ts }` semantic payload.
- Uses `trace_id` as the stable Activity identity and converts the epoch seconds
  to the shared `Date` timestamp.
- Upserts through `AgentActivityStore` for both standalone and Team-adapted
  messages; no runtime-specific UI or duplicate transport shape is introduced.
- Reports only an Activity mutation. It does not create conversation content,
  Event Monitor work, run-history activity, or lifecycle/status effects.

#### `turnFailureHandler.ts`

- `handleTurnFailed` folds `TURN_FAILED` into one `turn_failure` segment per turn
  (and removes the turn's diagnostic `error` rows with the same code);
  `failureCardShowsError` keeps the terminal `ERROR` from adding a second row;
  `handleContinueTurnResult` folds this client's `CONTINUE_TURN_RESULT` into the
  same card. The card, its Continue and Switch model, and the Error status rule
  are described in [A Failed Turn: The Card, Continue And Switch Model](#a-failed-turn-the-card-continue-and-switch-model).

### Sidecar Store Pattern

A key architectural pattern is the **Sidecar Store Pattern** for runtime data. Instead of keeping all state in a monolithic `AgentContext` (which is optimized for Chat UI), distinct data streams are routed to dedicated stores:

1.  **Run File Changes (`RunFileChangesStore`)**:
    - Listens to `FILE_CHANGE` plus reopen hydration from the run owner's list query (`fetchRunFileChanges(subject)`: `getRunFileChanges(runId)` for a standalone run, the team-, org- or copy-scoped query for a member).
    - Owns the run-scoped projection for touched files and generated outputs.
    - Tracks latest-visible discoverability so desktop and mobile Artifacts surfaces can select/refresh the newest row after the user opens them, without stealing focus from other tabs.
    - Keeps transient `write_file` buffers only until committed previews are fetched from the server-backed run preview route.
2.  **Root Collaboration Communication**:
    - The owner is `CollaborationParticipantMessages` (`services/collaborationMessages/`, autobyteus-358): one list per root kind, root run and participant, loaded through `collaborationParticipantMessages(rootKind, rootRunId, agentRunId, before)` when the Team tab or a mobile message screen shows it, a page at a time (autobyteus-565: the newest 50, then 50 older ones per `loadMore`, after the last loaded message; `hasMore` says older ones follow). The answer's `counterparts` name the other agents of a page its root's tree does not (`past`, another local `run`, or `remote` with its node); a standalone run's own list also names the other agent of a live message from the event's parties until the next load. A Team or Org list keeps its rows as before. Live `communication` / `TEAM_COMMUNICATION_MESSAGE` events are buffered from before the request and merged by message ID; every rebuild of a root's context (reconnect, gap or checkpoint reopen, recovery, stop/inspect) reloads its lists only when a message could have been missed. The lists hold every message through a sequence C, which advances on every applied stream event and on a seen single `checkpoint_required` event. A rebuild in the same live sequence (`live_sequence_id`) whose latest message (`last_message_change_sequence`) is at or before C keeps the lists and their loads in flight, and C becomes its base; a stored view, another live sequence (a stop and resume, or a restart) or a message past C reloads them. So a new delegation, whose copy's output moves the base but writes no message, refetches nothing. The hub and Org inspections and the Team open read (`getTeamRunResumeConfig`) name a running root's live sequence, base and latest message too, so the stream snapshot that follows an open keeps a list loaded in between. No root view carries a message log.
    - Owns the canonical team-level address-first message projection and child `referenceFiles` declared by explicit `send_message_to.reference_files` on `recipient_address` deliveries.
    - Exposes focused-member sent/received message perspectives by comparing the focused `TeamExecutionAddress` with each message's `senderAddress` and `receiverAddress`, grouped by counterpart address label.
    - Keeps reference files under their parent message in the Team tab instead of inserting them into `RunFileChangesStore` or the Artifacts tab.
    - Opens reference content by persisted message identity (the list's `rootKind + rootRunId`, then `messageId + referenceId`) through `/rest/collaboration-messages/:rootKind/:rootRunId/messages/:messageId/references/:referenceId/content`, built by `messageReferenceContentPath` from the key the list was loaded with (autobyteus-615).
    - Does not parse chat text in the frontend and does not make raw paths in `InterAgentMessageSegment` clickable.
    - AgentOrg contexts retain their own strict root-sidecar payload and build a
      `CollaborationMessagesContextView` with
      `agentOrgCommunicationPerspective.ts` and the retained
      `AgentOrgExecutionViewIndex`. Every admitted ordinary configured/task pair
      is eligible; the exact selected sender/receiver AgentRun determines
      relevance. Unknown, duplicate, or mismatched identities fail closed.
      Same-address delegated children remain distinct and counterparts retain
      host/delegation identity. The delegation work packet (a task-system
      input) belongs in the event monitor, not ordinary Messages.
      AgentOrg references open through the AgentOrg-rooted message route; no
      Team store or second ledger is created. The client-side AgentOrg
      `referenceId` is computed lazily on first read
      (`agentOrgReferenceProjection.ts`) and is never persisted.
3.  **Activity (`AgentActivityStore`)**:
    - Tracks run activities as a discriminated `RunActivity` history. Tool calls, file writes, and terminal commands are `kind: 'tool'`; compaction lifecycle/boundary rows are `kind: 'compaction'`; exact run-scoped instruction captures are `kind: 'system_instruction'`.
    - Is updated through shared tool Activity projection from eligible live transcript segment events and lifecycle events, through `compactionActivityProjection.ts` for live `COMPACTION_STATUS` payloads, and through `systemInstructionActivityHandler.ts` for live/replayed exact instruction facts.
    - Segment events provide immediate pending tool visibility and metadata hydration; lifecycle events provide approval/execution/terminal status, result/error, logs, and additional argument hydration. Tool mutations are constrained to `kind: 'tool'` rows.
    - Tool display names and statuses are backend-provided canonical values. Runtime-specific transport names such as Agent Tools MCP-prefixed Claude/Codex tool names must be normalized before streaming; frontend Activity and conversation components should render `toolName` and lifecycle state directly instead of stripping provider prefixes or inferring execution from presentation-only segments.
    - Powers the right-side Progress/Activity feed UI and the mobile run Activity list.
    - Feeds intentionally different presentation surfaces:
      - `components/conversation/ToolCallIndicator.vue` renders compact inline tool cards in the conversation and routes non-awaiting cards into the matching tool activity item by `activityId`/invocation id.
      - `components/workspace/agent/CompactionStatusRow.vue` renders compact compaction rows inside the event monitor feed.
      - `components/progress/ToolActivityItem.vue` renders the right-side tool activity row, including the textual status chip and short invocation id.
      - `components/progress/CompactionActivityItem.vue` renders the right-side compaction activity row without pretending it is a tool invocation.
      - `components/mobile/views/MobileRunActivityItem.vue` renders the phone's Activity rows (a tool row's name, shared summary and status; a compaction row) and `MobileActivityDetail.vue` one row's details, full screen over the list, read live from the run's activities (autobyteus-590). The phone and the desktop read the same builders, one owner per derived fact: `utils/toolDisplaySummary.ts` (the one-line summary of a call's arguments: the phone's rows and details, and the inline `ToolCallIndicator.vue` through `utils/toolCardPresentation.ts`; it reads the summary argument keys from `TOOL_SUMMARY_ARGUMENT_KEYS` in `@autobyteus/agent-presentation-contracts`, the one list the node's earlier-trace page cards also read, so a page card and a live card show the same summary, autobyteus-609), `utils/activity/toolActivityPresentation.ts` (the status label, tone and icon, and the details sections Arguments, Logs, Result and Error: the phone's rows and details and the right-side `ToolActivityItem.vue`; a call the user stopped has the status `interrupted`, "Stopped" with a stop icon, which the conversation card shows too) and `utils/compactionActivityPresentation.ts` (a compaction's phase and detail rows: the phone and `CompactionActivityItem.vue`). Each surface maps the tone to its own classes and derives none of these facts itself; the right-side `ToolActivityItem.vue` shows no summary line (name, status and the sections), and the activity row carries no precomputed `contextText`. A stopped call reads "Stopped" live and after the run is read back from the node: the node decides it from what its writers stored (`isInterruptedToolResult`, [Run History](../../autobyteus-server-ts/docs/modules/run_history.md)) and sends it as the outcome of the call's history frame (autobyteus-688 C-2: a stopped call's `TOOL_EXECUTION_INTERRUPTED`), which the one fold shows as the card's status, live, on a reload and on an earlier page alike; a Team member's view is folded from its own stream (C-6), so no stored tool state is reconciled into it.
    - Failed-tool `error` is already the canonical diagnostic string, but the
      two UI surfaces intentionally use progressive disclosure. The inline
      `ToolCallIndicator` renders only the compact failed state, tool name, and
      context summary; it never copies the diagnostic into the center event
      stream. The right-side `ToolActivityItem` retains the exact diagnostic in
      its Error subsection, which starts collapsed even when the item is
      selected or highlighted and preserves multiline whitespace after the
      user explicitly expands it. Frontend code must not truncate the stored
      value, parse raw provider envelopes, or reconstruct the diagnostic
      independently.
    - Presentation-density changes for inline chat cards should stay in `ToolCallIndicator.vue`; textual tool activity-status changes should stay in `ToolActivityItem.vue`; compaction row presentation should stay in the compaction row components.
4.  **Token Usage Meter (`TokenUsageMeterStore`)**:
    - Listens to live `TOKEN_USAGE_UPDATED` events through the standalone/team handlers and hydrates reopened/focused subjects through current-run-record GraphQL summary queries. An individual live update becomes display-ready only from the strict post-persist `run_summary_after_event` cumulative snapshot; raw meter deltas are not treated as durable hydration.
    - The server summary builder narrows the broader statistics aggregate to the exact public cumulative-summary contract before either transport branches. Statistics-only `observed_*` diagnostics must never leak into standalone or Team events; strict transport parsing remains fail-closed rather than loosening the DTO to admit internal aggregate fields.
    - Maintains record-backed standalone summaries by exact AgentRun id and Team-member summaries by the compound TeamRun/AgentRun identity. Missing, malformed, unsafe, or identity-mismatched cumulative snapshots are not admitted, so a partial live event cannot suppress the GraphQL fallback. Higher-only `revision` admission for exact-run and Team-member summaries prevents an equal or older GraphQL/live result from replacing a newer cumulative summary; model-call count alone cannot order context-only updates.
    - Team aggregates use explicit `live_partial`, `refresh_required`, and `record_backed` states. Persisted Team events may extend a provisional aggregate before hydration; after a record-backed aggregate exists, a later event marks it refresh-required instead of blindly adding a delta to a result that may already include that event. The store permits at most one aggregate request at a time and repeats the GraphQL refresh sequentially until no Team event arrived during the request; only the stable response marks the Team total hydrated.
    - Preserves gross input, standard/uncached input, cache-read/cache-write input, cache state, cache hit rates, output/reasoning/billable output, nullable component costs, server-provided component `unitPrices`, `apiCostStatus` (`estimated`, `price_missing`, `partial_price_missing`, `local_no_api_bill`, or `mixed`), missing price dimensions, latest prompt/context-window fields, latest model/runtime, and `usageReportCount`.
    - Missing price data is rendered as price missing/partial rather than `$0`; local runtime rows are rendered as `Local / no API bill`; mixed-currency/provider aggregates keep token totals but no fake aggregate monetary total.
    - Powers the right-side `Token` tab (`TokenUsageMeterPanel.vue`). The internal tab id may remain `usage`; the user-visible label is token-oriented. Workspace headers intentionally do not render token/cost chips; token usage detail belongs in the Token tab rather than the agent/team top header.
    - `useTokenUsageWorkspaceScope.ts` owns the Token tab subject boundary. Single-agent workspaces display the selected host's standalone usage/cost roll-up, which may include its delegated copies; team workspaces resolve the focused leaf member's agent run as the primary summary. TPS uses the exact selected run separately, never that roll-up. Team aggregates must not override a focused member primary summary; if a focused route is not a leaf run, the panel shows a focused-run unavailable state instead of falling back to the aggregate.
    - `TokenUsageMeterPanel.vue` is presentation-only: it renders the `TPS` card independently of totals availability, followed by the existing hierarchy (`Latest prompt`, `Gross input`, `Output`, `Total estimate`, `Input breakdown`, `Pricing details`, and collapsed `Calculation details`). It never imports provider pricing metadata or recalculates model prices.
    - TPS is a real-time fact of each model call, not accounting or a Team aggregate. The runtime integration measures the call and its usage event carries `output_throughput` (method, output tokens, integer duration ms), already accepted or nulled on the server. `tokenUsageThroughput.ts`, private to the meter, keeps the newest TPS per run: both live intakes record it right after the seen-key de-duplication (so Team's two effects record one value), independent of the summary. `getRunTps` and the scope composable use the selected target's exact `context.state.runId`, even where the cost summary rolls up other agents. The card shows "TPS", the value, the call's reported model and, for end-to-end readings only, "incl. time to first token"; with no received value (including after reload and for history) it shows "—". See [TPS](token_meter.md) for the methods per runtime. The unchanged empty Team summary builder lives in `tokenUsageTeamAggregate.ts`.
    - For Claude Agent SDK runs, the server's selected-model-only canonical and raw identity, configured API-equivalent estimate, and cache-write-rate assumption flow through the strict cumulative DTO into `TokenUsageMeterStore`. The panel labels this as a configured estimate rather than a subscription charge, shows the selected raw model, and visibly marks any cache writes priced at the assumed 1-hour rate. Auxiliary-model usage is not silently merged into the selected run meter; the browser does not recompute the price or infer the cache duration.
    - `TeamTokenUsageSummary.vue` renders the subordinate team comparison as one semantic grouped-metric table for team workspaces. The table keeps `Member`, `Gross input`, `Output`, and `Total` columns available at all widths; each metric cell pairs the token count with its matching API cost subline, the Team subtitle explains once that costs are estimated and that Total cost is input plus output cost, horizontal scrolling is scoped to the Team table region when the right-side panel is too narrow, visible focused-member state is preserved, and the explicitly labeled `Team total` aggregate remains the final row when available.
    - `Gross input` is cumulative input sent to provider context and may include discounted cache-hit tokens. It is distinct from `latestPromptTokens`, which is the latest model-call prompt/context size used for the latest prompt progress bar.
    - `Input breakdown` renders server-owned uncached/full-price input, cache hits/discounted input, cache writes, input cache rate, and component costs only when meaningful; zero/unknown rows remain hidden instead of fabricated.
    - `Calculation details` is the explicit unit-price disclosure. It shows component rows with tokens, server-provided unit price, cost, and the formula `tokens ÷ 1,000,000 × unit price`; mixed, missing, partial-missing, and local/no-bill unit-price states render as labels such as `varies by call`, `unpriced`, `partially missing`, or `Local / no API bill` instead of a frontend price table or blended rate.
    - After a completed compaction on the native runtime or the Claude Agent SDK (whose new context size arrives only with the next model call), the `Latest prompt` value and bar stay at the previous reading, greyed, with the note `Compacted — updates on the next model call`. The mark is live-session state in `tokenUsageCompactionMarks.ts` (owned by `tokenUsageMeterStore`), set by `agentStatusHandler` on a newly completed `COMPACTION_STATUS` (failed or stopped compactions never mark). Only that run's next live token-usage event with `reports_model_call` clears it; fetched or hydrated summaries and reading-only events (Codex post-compaction size, Claude turn-end remainder) do not. Codex shows no note because it reports its post-compaction size directly. A native compaction summary call counts as a model call with tokens and cost but carries no reading, so it never changes the displayed reading.
    - `Usage reports` in pricing details is `usageReportCount`, the number of model calls (reading-only updates such as a Codex post-compaction size and Claude SDK turn-end reconciliation do not count). It is not user messages, chat rows, or a raw primary `events` label.
    - Reasoning output appears only inside the Output card and only when the server summary reports positive reasoning output tokens. The copy states that thinking tokens are included in output tokens and estimated output cost; calculation details show the reasoning unit price as the output price / included in output cost so users do not double-count thinking.
    - The `Latest prompt` block renders when latest-prompt tokens are present. It is the runtime's own count of tokens in context for its latest model call, measured against the window that runtime uses (server-owned `latestPromptTokens`, `effectiveContextWindowTokens`, `contextWindowUsagePercent`); it drops after a compaction. Known context capacity shows percentage/progress; unknown capacity (AGY, Grok 1.x) shows the prompt-token count with explicit `contextLimitUnavailable` copy and never fabricates a denominator or percentage.
    - Grok 2.x reports a turn total, not a call count or prompt size. The total contributes to usage, but the panel hides an unavailable count and latest prompt. Continuing a 1.x conversation keeps historical call counts, not a stale prompt reading.
    - When the runtime reports its auto-compaction threshold (`contextCompactionThresholdTokens`: Claude Agent SDK, and the native runtime when automatic compaction is enabled), the bar shows a marker at threshold ÷ window and an `Auto-compacts at <tokens>` label. A runtime's own reading can exceed its window (Codex just before it compacts, the Claude SDK after a failed compaction): the percentage shows the true value, the bar stays clamped at 100 % in amber, and `Over the runtime's window` is shown. See `autobyteus-server-ts/docs/modules/token_usage.md` for each runtime's source.
    - For Claude Agent SDK runs, the server publishes every main-loop model call live during the turn with the SDK's own context reading (`getContextUsage()`: tokens in context, raw window, auto-compaction threshold) and supplies the exact percentage (`100 × prompt ÷ window`) in the strict stream/GraphQL summary; the turn-end result only reconciles totals. The panel's one-decimal label and exact progress width render that server value (for example, `22,135 / 1,000,000` displays `2.2%` with `2.2135%` progress). Readings of Claude SDK rows written before the token-meter-accuracy change were cleared once (they summed every call of a turn) and show as unavailable until the next call. Missing/zero/unsafe capacity remains unavailable; no `[1m]` model-name assumption, cross-record stitching, or frontend price/context recomputation is allowed.
    - Browser-facing proof should validate clean agent/team headers with no token chip and validate the Token tab against server/GraphQL-backed summaries, including focused member primary selection, the scoped horizontally scrollable grouped Team table at constrained widths, absence of a standalone Cost column, the `Total` grouped metric column remaining reachable and row-associated, normal estimated rows omitting repeated status copy, subordinate final-row team total, price-missing, partial-price, local/no-bill, mixed-currency, cache-positive, unit-price calculation details, reasoning-token included-in-output copy, model/runtime, usage-report, and latest-prompt display where present.
    - Live store coverage must preserve the complete strict cumulative snapshot from server events, including Codex-style cache/reasoning tokens/cost, component unit prices, latest runtime/ingestion/model metadata, and latest prompt/context-window fields used by the Token Meter. Post-persist event snapshots and hydrated GraphQL summaries converge to the same display shape and generation rules. The durable Team transport regression must construct its snapshot through the production observation/fold/record/aggregate/public-summary builders and parse the final strict stream message, proving both complete field preservation and absence of aggregate-only diagnostics.
    - Current durable regression coverage includes GraphQL E2E for cached gross input, provider-specific semantics, local/no-bill, custom missing price, mixed currency, runtime field names, unit-price hydration across run/team/member/statistics summaries, and built-process restart reads of existing current records. Frontend store/component tests cover null/partial live events before reopen hydration, exact Team/member identity, higher-only individual generations, stable single-flight Team refresh, focused team member primary selection, grouped Team table headers/rows, paired token+cost metric cells, absence of a standalone Cost column, scoped table-scroll hooks, clean header rendering, Token Meter hierarchy, calculation details, cache-aware rows, price-status labels, localization catalog coverage, and latest prompt fields. Latest visual evidence for the cache-aware Token Meter is under `tickets/token-input-prompt-discrepancy-analysis/implementation-evidence/`.
5.  **Settings Token Statistics (`tokenUsageAnalytics` and `tokenUsageRunStatistics`)**:
    - Owns Settings > Token Statistics separately from the live/focused Token Meter. The page exposes sibling `Analytics` and `Run details` views and defaults to Analytics.
    - The view switcher is a semantic tablist. The selected Analytics or Run-details tab keeps a transparent background with blue text and a visible 2px blue bottom border; inactive tabs remain transparent, keyboard focus stays visible, and the former dark filled selected state is not part of this surface.
    - `tokenUsageAnalytics` owns one coherent latest-request state. It defaults to the current UTC month through today; supports This month, Last month, Last 3 months, Last 12 months, and Custom; and sends inclusive date inputs as an exact half-open UTC range. Runtime, Provider, and Model filters use backend-provided opaque keys. Filter edits remain draft-only until Apply; changing the Tokens/Cost presentation or Detailed-usage grouping does not refetch.
    - The server result, not the frontend, owns applied/comparison ranges, day/week/month granularity, tracking coverage, filter options, active-day count, accounting reconciliation, and cost quality. Comparison fields remain in the server contract but are intentionally not presented. Stale responses cannot partially replace the current cards, daily line, or evidence table.
    - Analytics starts with six equal summary peers in this order: Total tokens, Uncached input (`standardInputTokens`), Cached input, Output, Estimated API cost, and Cache hit rate. The responsive grid reflows from six to three or two columns without making Total visually dominant. Input/Output ratio, prior-period comparison, ranked contributor/driver content, and cumulative pace are not part of the current presentation.
    - Tokens and Cost switch one chronological open-top daily line. The line uses visible point markers, explicit left/bottom axes, restrained UTC date guides, one midpoint guide, locale-aware labels, and an exact on-page daily-bucket disclosure. Unsafe monetary buckets stay null and split the path; they are never plotted as zero. Partial known cost remains numeric while unpriced buckets retain `MISSING`/`price_missing` evidence.
    - `Detailed usage` remains visibly present below the line. It defaults to Runtime + model and supports Runtime, Provider, and Model grouping. Rows show authoritative tokens, estimated-cost state/currency, share when safe, and expandable uncached/cache-read/cache-write/gross-input/output/reasoning evidence; the table owns its horizontal scrolling on narrow layouts.
    - Coverage states distinguish full tracking, partial tracking, ranges before tracking, and covered ranges with no admitted usage. Cache states distinguish positive, reported zero, not reported, unsupported/local, and unknown. Pre-feature lifetime totals are never allocated across days or presented as historical analytics, and application-observed estimates never claim provider quota, entitlement, invoice, or misconduct evidence.
    - There is no CSV/export action or replacement download/share workflow. The removed CSV helper, Blob/object-URL/download path, pace chart, and separate exact-breakdown component must not be reintroduced implicitly; exact evidence stays on page in the daily disclosure and Detailed usage.
    - Visible numbers, currency, percentages, and UTC dates use the active locale while exact token/accounting evidence remains available. English and Simplified Chinese layouts must avoid document-level overflow; keyboard focus and disclosure restoration remain visible.
    - `Run details` preserves the current-run-record investigation path under `tokenUsageRunStatistics`. Its date range selects records by `runCreatedAt` (falling back to `firstObservedAt`), and selected rows retain lifetime cumulative totals.
    - Run-details Task rows are standalone agent runs or root Team runs with backend-provided concrete member `children`; exact `rootTeamRunId`/`runId` identity prevents double-counting. Model remains the secondary runtime/model diagnostic. Sorting, expansion, created-time fallback, cost disclosure, mixed identity summaries, retained loading/error/empty states, and history-migration guidance remain intact.
    - The expanded cost disclosure (`TokenUsageCostBreakdown.vue`) splits cache writes like the live Token Meter: **Cache write 5m** and **Cache write 1h** rows with their tokens and costs when the aggregate has them, and one **Cache writes** row for writes outside that split (its cost is the cache-write cost the split rows do not carry). An aggregate without a split keeps the single **Cache writes** row.
    - Run-details labels use token-usage-owned display fields. Model rows show server-owned `modelDisplayName` beside raw `llmModel`; Task rows keep positional `modelDisplayNames` beside raw models. Custom-provider labels prefer persisted provider-name snapshots, with current metadata only as the established no-snapshot fallback.
    - The Task table retains its nine-column scan view (`Task / Run`, `Runtime`, `Model(s)`, `Input`, `Output`, `Input Cost`, `Output Cost`, `Total Cost`, `Created Time`), accessible sortable headers, and the value-plus-disclosure control for detailed cost status. Complete estimates stay quiet in main rows while non-complete states remain visible.
    - Run details keeps explicit creation-time/lifetime-total helper copy and sends no analytics `rangeMode`; observation-time claims belong only to the Analytics query/projection. It does not add inactive no-usage roster rows or rebuild deeper Team topology, and changing Task/Model presentation does not refetch.
    - Frontend code must not reconstruct Team topology, parse opaque identity keys, infer pricing/coverage/comparison facts, reprice captured costs, or round unsafe primary token totals. Generated GraphQL types must stay synchronized with the matching server schema.
    - Durable coverage includes real-SQLite policy/GraphQL reconciliation, preserved Run-details queries, focused component/store/state/accessibility/localization checks, a strict negative export/file boundary, and a self-starting built-server/Nuxt/Chromium journey covering default/custom/filter/retry/partial-pricing/Detailed-usage/Run-details behavior at desktop and 390px widths. Browser proof does not imply packaged Electron execution.
6.  **Live background tasks (`agentBackgroundTaskStore`)**:
    - Keeps each run's background tasks (Claude background shell commands; Antigravity daemons; AutoByteus `run_bash` background commands and `&` jobs) keyed by `task_id`, newest first, with running/total counts. Live-session state only: it is not persisted. When a run's live status becomes Offline, every task of it still shown running ends as stopped with the reason `run_ended`, whether or not the Activity panel is open (`endRunTasksOnOffline`, `services/runStatus/agentRuntimeStatusState.ts`, autobyteus-654 L2; a snapshot that only confirms Offline changes nothing). After a reload, and for any viewer that opens a run after its tasks started, the background-task view's answer seeds it (`seedTasks`, autobyteus-473): an event-stream run's answer carries the tasks its runtime knows now; an unknown task is added, a running one takes an end the answer shows, an ended one is never replaced.
    - `ProgressPanel` (the Activity tab) shows it in the `BackgroundTaskPanel` section above the Activity feed. The two sections share one accordion (Activity expanded by default); the section is always present and shows "No background tasks" when empty. With no agent run selected it shows "Select an agent to see its background tasks." (mode `no-run` of `useBackgroundTaskPanelView`) and no count, instead of waiting for a run (autobyteus-483).
    - An ended row shows one plain line saying why it ended (`describeBackgroundTaskEnd`, `utils/backgroundTaskEnd.ts`, shared with the phone): the snapshot's `endReason` first, else its `exitCode`, else the runtime's summary as it is. `time_limit` reads "Stopped: it reached its time limit — not a failure of the command", `low_memory` "Stopped: the computer was low on memory", `run_ended` "Stopped: the run ended" (a user Stop of the run, or the run's process ending), an exit code "Exit code N". The views never read the summary text for a reason; the server's producers set the fields (see [Agent Execution](../../autobyteus-server-ts/docs/modules/agent_execution.md)). Codex snapshot rows carry no reason and keep their exit-code line. Strings are in the `workspace` catalogs (`en`, `zh-CN`).
    - Each row shows the description as its title and the kind label below it. When the snapshot's `command` is known and differs from the trimmed title, the kind line reads `<Kind> · <command>`: the command is monospace, truncated to one line with the full text in its tooltip, and is a button (`aria-expanded`) that expands it to the full wrapped command, like the finished-task summary. A null or blank command, or one equal to the title (Antigravity, whose title already is the command line), leaves the row unchanged. A command reported by a later snapshot fills in the existing row.

### Run-Level Compaction Activity

`AgentRunState` holds latest status; `AgentActivityStore` holds operation rows.

- The shared `compactionPhase` contract has `requested`, `started`, `completed`,
  `failed`, `stopped`. Native operation identity is `compaction_operation_id`;
  requested/execution turn IDs and isolated LLM invocation metadata enrich it.
  There is no child compactor run/task identity in the direct strategy.
- Provider-native boundary identities remain separate. Run-scoped Activity keys
  use actual run IDs, not display conversation IDs or parsed Team route strings.
- Only `started` animates. `stopped` is neutral/static; known completed/failed
  outcomes and accumulated diagnostic facts are retained, not reclassified.
- A confirmed terminate action reconciles only unresolved native operations for
  the exact captured context/service/generation/node/member identities. Team/Org
  and standalone Agent-root reconciliation cover all loaded retained children,
  including hosted-Team native members, not just the selected member. The host
  retains its standalone lifecycle; child snapshots never duplicate the host. Retired/replaced contexts and failed commands cannot mutate
  successors. Org retires its stream before the mutation and reconciles success
  before historical marking/inspection refresh; it cannot depend on a late event.
- Backend terminal latching/pump drain and client reconciliation are complementary.
  A late summary cannot resurrect a stopped row or produce a false completion.
- Projection replacement is revision-guarded and atomic within the Activity store.
  It preserves uncovered terminal native rows already held in memory and applies
  the existing bounded 100-item window. This is not durable native cold replay.
  Cold readers must not synthesize a native compaction event from Offline.
- Failure uses backend recovery facts to display `Compaction failed — send a
  message to retry`. The backend holds a turn (the block names `heldTurnId`)
  only when its next model request cannot be sent without compaction; a failure
  before a request that still fits, or after visible final output, is a
  diagnostic: the turn goes on and the next turn is not blocked. Accepted A held
  before parent dispatch keeps its content, identity and attachments. Later user
  B can permit the exact failed epoch; successful recovery dispatches A then B
  once each. Stale permits, agent/system input and input queued before failure
  are not retry authority.
- Queue ownership is live-runtime only; no same-ID replay across backend restart,
  universal model success or immediate preparation/shutdown latency is promised.
  Detailed budget figures remain runtime diagnostics, not a live debug panel.

### Saved Input Identity And Live Pending Overlay

New native history carries the accepted input's optional `messageId` and
`dedupeKey` through typed server replay into browser hydration. The shared pure
presentation-contract helper selects a trimmed, nonblank **tagged** primary key:
`messageId` first, otherwise `dedupeKey`. History dedupe is scoped to the exact
recipient conversation plus kind/role/sender facts. Different IDs, key types or
senders stay distinct; equal body/time or a shared secondary token is not a join.
Old keyless history is not repaired or backfilled.

On a fresh renderer document connected to the **same live native instance**,
strict child input snapshots overlay a saved accepted user row as Held once,
while separately accepted B remains Queued. Pending upsert preserves the saved
timestamp, mention/sender presentation and richer attachment names, unions exact
locator/type attachments, and applies live original text and pending state. It
never sends input, creates a retry permit or starts compaction by itself. An
unmatched identified input appends once; unknown identity does not authorize a
heuristic match. Normal accepted echoes use their existing replacement policy
for executable attachments, not the pending-overlay union.

Agent-root binding revisions guard async hydrate/refresh/termination writes.
Saved projection and live input/Activity state remain different authorities:
renderer reload/reconnect is supported, not queue persistence across backend
restart or cold reconstruction of native terminal cards.

Boundary validation follows repository `TESTING.md`: the native producer/history
integration harness lives at workspace `test-support/native-input-history`, not
inside web. Web source and web-owned tests may not depend on native core; the
unchanged web-boundary guard runs before `pnpm test:native-input-history`.

---

## A Failed Turn: The Card, Continue And Switch Model

A turn that ends with an error and without an answer is one **failure card** at
its turn (`TurnFailureSegment.vue`, segment type `turn_failure`), live and after
a reload alike. The server stores the failure with the run and sends it as
`TURN_FAILED { turn_id, code, message, error_kind, runtime_kind,
llm_model_identifier, occurred_at }`
([server protocol](../../autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md),
[run events](../../autobyteus-server-ts/docs/modules/run_events.md#a-failed-turn-the-failure-the-card-continue-autobyteus-83)).

- **One card per turn** (`services/agentStreaming/handlers/turnFailureHandler.ts`,
  `handleTurnFailed`). The same turn again is the failure classified later (a
  usage limit found afterwards): it updates its card and keeps what the user
  already did with it. The turn's diagnostic `error` rows with the failure's code
  are the card's own text and are removed. `failureCardShowsError` makes the
  terminal `ERROR` that ends the turn add no row when the card already shows it
  (Codex sends three). A usage-limit card shows the runtime's name, the reset time
  (read from the node's runtimes when the card is shown; it is not stored with the
  failure) and the provider's message behind "Show the message".
- **Continue and Switch model sit on the latest failed turn's card only.** An
  older card keeps its text. The card is open while its message is the
  conversation's last, this continue was not taken yet (here or on another screen),
  and the shown run takes a Continue: it is the run the card belongs to, not
  read-only, not a run of another node, not an installed application's run
  (`activeContextStore.canContinueFailedTurn`).
- **Another account in use** (autobyteus-902). When the failed turn's account is
  known and another account of that runtime is in use and signed in, Continue uses
  it: the card with Continue says "Agents now use <account>. Continue to use it."
  (a usage limit and a signed-out card alike), and a card without Continue says
  nothing. The card reads the node again when the node's readings are forgotten
  after a switch (`nodeRuntimeReadingVersion`), and keeps what it shows until the
  new reading is there, or when that reading fails. On the paired phone
  (`isMobileRemoteAccessRuntime`) a signed-out card says to sign in on the
  computer and, with Continue and no other account in use, offers **Open
  Accounts** ([Phone Access](./remote_access.md)).
- **One click is one command** (`services/runContinuation/continueFailedTurn.ts`).
  The card is pending while the command is in flight; the command goes through
  the run's own stream (`CONTINUE_TURN { turn_id, switch_to? }` on the agent, Team
  and Org streams) and the answer `CONTINUE_TURN_RESULT { turn_id, outcome,
  reason? }` is folded into the same card (`handleContinueTurnResult`):
  `accepted` ends the pending state and takes the buttons away; `already_continued`
  and `not_continuable` take them away with their line; every other outcome
  (`already_switched`, `switch_refused`, `not_accepted`, `switched_not_continued`)
  is one line on the card and the buttons stay, so a refused switch keeps its form.
  A command that cannot be sent ends the pending state at once with the "nothing
  changed" line. The node decides the claim: two screens clicking at the same time
  get one `accepted` and one `already_continued`.
- **Switch model** opens `TurnFailureSwitchPicker.vue` under the buttons. It uses
  Settings' `RunSettingsCard` on desktop and `MobileRuntimeModelRows` on the phone.
  Only alternatives the node can run now appear. A usable suggestion comes first
  and starts selected; otherwise pick a model. Each new selection starts with that
  model's defaults. Set Thinking, Fast mode or other options the model offers.
  Workspace and tool approval stay unchanged. **Switch and continue** sends the
  selection and its settings in `switch_to`. A refusal leaves the form open with
  the node's reason. With no available alternative, only Cancel appears in the
  form. If the switch succeeded but the continuation failed, use Continue on the
  new model. [Open Settings](./settings.md#existing-run-configuration) follows
  the committed change independently of the card.
- **The proposal** ([contract](../../docs/model-routing-contract.md#5-what-happens-with-a-proposal)).
  The open failed-turn card, not the picker, owns the suggestion.
  `TurnFailureSegment.vue` reads `switchProposal(root, agentRunId, turnId)`
  if a usage limit is known but the card has no state yet. A late classification
  also starts this read. For other failures it waits until the picker opens.
  A Team refresh or opening the picker on a populated card does not read again.
  `SWITCH_PROPOSAL_UPDATED` reaches the same card on each connected screen.
  `services/runContinuation/switchProposalState.ts` keeps the greater revision;
  on a tie it accepts only `ASKING` → `READY`. While waiting the picker offers
  a fallback. It follows the new suggestion and settings until the person edits it.
  The card shows the router's reason or failure. After server restart a previous
  failure has only a fallback, not an old router answer.
- **Missing final event.** If still asking, the mounted card makes at most one
  settling read after `askMsLeft` plus 3 seconds, using elapsed client time.
  The budget survives a remount. A newer state or continuation cancels the old
  timer. A failed or still-asking read never starts polling.
- **The delegation card** (autobyteus-771 UC-007). A `delegate_task` result
  `{delegated: false, pending_start_id, node}` (`utils/delegationToolResult.ts`)
  mounts `DelegationLaunchCard.vue` under the tool call (`ToolCallSegment.vue`):
  per agent that needs a launch on that node, why and the node's proposal, and a
  runtime/model selector from that node's runtimes (`DelegationLaunchRow.vue`,
  `remoteLaunchOptions`); **Start** or **Cancel**; it reads again every 5 s while
  waiting or starting, and shows how it ended (started with the run ID, cancelled,
  a refusal, an undelivered notice). Service:
  `services/delegationCard/pendingRemoteStarts.ts`; server side:
  [Remote Collaboration](../../autobyteus-server-ts/docs/modules/remote_collaboration.md#the-delegation-card-autobyteus-771).
- **The hand-over preface** (REQ-011). When a row's input carried a platform
  preface (the text a runtime hand-over puts in front of the user's message), the
  row keeps it beside its text (`preface` on the user message, the notice and the
  agent message) and offers "Show the full message", collapsed, through one
  component (`FullMessageToggle.vue`, `utils/conversation/fullMessage.ts`). The
  combined text is never stored; an old record has no preface and shows no toggle.

### A failed run reads Error, not Offline

The run's status word comes from the same two facts everywhere
(`utils/runStatusDisplay.ts`, `displayedRunStatus`): the run reads **Error** when
its status is `error`, or when it is `offline` and its latest turn failed with the
failure still open (`last_turn_failed`, which the server sends beside `status`
wherever a status goes to a client, such as `/ws/run-status`). Everything else
shows its own status. This is for display only: liveness (is the run running, can
it be stopped, does it take input) keeps reading the raw `status`, where `offline`
always means not live.

- A Team reads Error exactly when a member's last turn failed and the Team's own
  status is idle or offline (`displayedTeamStatus`, `utils/workspaceTeamAggregateStatus.ts`;
  Error ranks above idle and offline and below running). An Org's row reads Error
  (red dot, "Error") when one of its units is offline with its failure open and none
  is working, live or stopped; a working unit keeps it Running, and otherwise it shows
  Running or Stopped as before (`agentOrgRunShowsError`,
  `components/workspace/history/workspaceHistoryTeamBranchStatus.ts`); it has no
  background-work presentation of its own. The desktop run list and the phone's run
  list (`utils/mobile/mobileRunListRows.ts`) read the same helpers.
- A newer turn clears the flag (Continue starts one, so does a typed message); a
  closed Task's worker stays offline (see [Projects](./projects.md)).

---

## Error Event Nuance (Tool vs System)

The backend can emit:

- Explicit tool terminal lifecycle events (`TOOL_EXECUTION_FAILED`, `TOOL_DENIED`) for invocation-scoped failures.
- A generic `ERROR` event for visible runtime/turn failures and diagnostics.
  Additive `error_scope`, `error_effect`, and conditional `turn_id` fields
  distinguish turn diagnostics from matching turn-terminal and runtime-terminal
  evidence; an unclassified error has no lifecycle authority.
- Explicit turn-scoped lifecycle events (`TURN_STARTED`, `TURN_COMPLETED`,
  `TURN_INTERRUPTED`) for one accepted user turn.
- `TURN_FAILED` (autobyteus-83) for a turn that ended with an error and without
  an answer. It is stored with the run (a `turn_failure` raw-trace record), so the
  live stream and a reload fold the same frame into the same card; see
  [A Failed Turn: The Card, Continue And Switch Model](#a-failed-turn-the-card-continue-and-switch-model).
  The terminal `ERROR` that follows it adds no row of its own.

`AGENT_STATUS` is run-scoped or exact team-member state.
`TEAM_RUN_LIFECYCLE` is only the root team active/inactive fact.
`TURN_COMPLETED` is the preferred signal when a client needs to know that one
exact turn has finished. Correlate terminal boundaries
and turn-scoped errors by `turn_id`; delayed events for turn A must not settle a
newer turn B. Ordinary segment/tool/inter-agent/system-task activity is
content/progress only and must not infer `running` or recover/reopen a terminal
turn.

`TOOL_LOG` is diagnostic-only and never the lifecycle authority for completion/failure.

## Related Documentation

- **[Agent Management](./agent_management.md)**: Defines the agents whose execution is described here.
- **[Agent Teams](./agent_teams.md)**: Describes the orchestration of multiple agents.
- **[Content Rendering](./content_rendering.md)**: Details how the parsed segments (Markdown, Mermaid, etc.) are visualized.

### Exact Team attachment execution ownership

Team final owners are `{ kind: 'team_member_final', teamRunId, agentRunId }`, where
`teamRunId` is the containing TeamRun, not necessarily the root. Final locators use
`/rest/team-runs/:teamRunId/agent-runs/:agentRunId/context-files/:storedFilename`.
Drafts retain their separate temporary scope and member address. Send captures the
selected AgentRun before awaits; hydration focus changes cannot retarget it.

The existing startup-only `20260926_team_context_file_execution_locators_v1`
migration retains the same ID. Eligible pending/failed attempts transform each
source once and use the existing atomic writer only for changed files. Terminal
SUCCEEDED/SUCCEEDED_WITH_WARNINGS installations stay skipped; no new migration or
forced replay is introduced. Unavailable references preserve their source and
warn; real IO/commit failures remain FAILED. Attachment blobs and unrelated data
remain unchanged. The old hash/journal/backup machinery is removed; any already
created originals/manifests remain inert and untouched, never restored over newer
writes.

Studio and standalone retain structural current-package admission but no longer
scan all historical attachment references at startup or unrelated run creation.
There is no dependency closure or background audit. Exact execution ownership and
physical containment are enforced when the requested attachment is accessed;
a missing attachment fails that operation, not the otherwise valid conversation
or unrelated new work. Structurally invalid roots remain preserved and excluded.
Runtime provides no old-format address fallback.

Upgrade matching web/Electron and server together. Stop writers and use the normal
operator snapshot procedure when an eligible migration will run; do not reset the
live ledger to test it. The converter's temporary atomic-write file is not a backup.

Operational procedure: [Team attachment cutover and recovery](../../autobyteus-server-ts/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md#exact-team-attachment-cutover-and-operations). Migration success on disposable test data is not installed-data rollout evidence.
