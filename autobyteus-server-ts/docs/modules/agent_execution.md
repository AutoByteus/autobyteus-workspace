# Agent Execution

## Scope

Manages runtime agent runs and message execution flow.

## TS Source

- `src/agent-execution/services/agent-run-manager.ts` (`AgentRunManager`)
- `src/agent-execution/domain/agent-run.ts` (`AgentRun`)
- `src/agent-execution/domain/agent-run-termination.ts` (`AgentRunTermination`, internal to `AgentRun`)
- `src/agent-execution/services/agent-run-activation-candidate.ts`
- `src/agent-execution/services/standalone-agent-run-lifecycle-service.ts`
- `src/agent-execution/services/agent-run-command-coordinator.ts`
- `src/agent-execution/services/agent-run-command-registry.ts`
- `src/agent-execution/services/agent-run-command-status-overlay-store.ts`
- `src/agent-execution/services/agent-run-provisioning-service.ts`
- `src/agent-execution/services/agent-run-status-projection-service.ts`
- `src/agent-execution/providers/agent-provider-factory-builder.ts`
- `src/agent-execution/input/agent-run-provider-input-normalizer.ts`
- `src/agent-execution/runtime/process-run-supervisor.ts`
- `src/api/graphql/types/agent-run.ts`
- `src/services/agent-streaming/agent-stream-handler.ts`
- `src/api/websocket/agent.ts`

## Notes

Runtime managers compose definitions, prompts, tools, processors, and workspace context.

For the `antigravity_cli` provider's run-owned project capsule, exact provider
conversation binding, headless tool policy, and canonical event mapping, see
[Antigravity CLI Runtime](./antigravity_cli_runtime.md). It joins the existing
manager/factory boundary rather than defining a second Agent lifecycle.

For the `grok_build` provider (Grok Build over ACP stdio), including the
runtime-neutral ACP layer, the Grok profile, exact `session/load` binding,
per-call approvals, turn-end classification, and per-call usage, see
[Grok Build Runtime](./grok_build_runtime.md). It also joins the existing
manager/factory boundary through `AcpAgentRunBackendFactory`.

The `deepseek_harness` provider (DeepSeek Harness, `dsh`, over ACP stdio) runs
on the same ACP layer with its own session profile; its model calls go through
the credential proxy's provider relay, which also supplies its usage,
compaction and liveness. See
[DeepSeek Harness Runtime](./deepseek_harness_runtime.md).

## Execution Family Composition

`AgentProviderFactoryBuilder` freezes process-wide provider primitives and
creates AutoByteus, Codex, and Claude backend factories only from an explicit
execution-family `AgentDefinitionService` and
`AgentToolMcpRunSessionActivator`.
Provider construction does not read a process-global application manager or
session scope. Codex and Claude materializers therefore receive the exact
activation boundary owned by the General Process or Application execution
family that created the run.

`ProcessRunSupervisor` owns the General Process Agent/Team managers,
history services, task identity, context-file normalization, run resources, and
its independent scoped Agent Tools authority. Application execution constructs
the same provider backends beneath a private `ApplicationExecutionScope` with
application-local definition services and publication capability. The families
share provider implementation but not manager identity, active-run registries,
session authority, definition graph, or publication authority.

`AgentRunProviderInputNormalizer` is injected into each manager and resolves
current-turn context-file locators against that family's explicit path
environment before provider dispatch. This normalization is not a static or
process-global provider lookup.

## Carpenter Runtime Instructions

Before creating any native AutoByteus, Codex, or Claude backend, the runtime
resolves the selected agent definition and validated team context. Native
AutoByteus then resolves its exact absolute workspace and calls
`composeNativeAutoByteusPrompt(...)`; Codex and Claude call
`composeSharedCarpenterPrompt(...)` and retain ownership of their provider
working-directory fields. A team run supplies its validated `MemberTeamContext`
so every composition includes the exact selected Team instruction
and the collaboration sections for the member's role. No
flat communication or delegation roster is injected.

The shared order is Agent Identity, optional Team Instruction, the
collaboration sections for the agent's role, optional Project, Episodic Memory
(only when the agent's catalog exists in the run's memory home), Semantic Memory
and Global Semantic Memory (see [Agent Memory](./agent_memory.md#episodic-memory)).
Codex adds both semantic folders to its `workspace-write` sandbox's
`writable_roots`, and Claude gets both as additional directories, so the run can
write there. A run's workspace ID is resolved through
`WorkspaceManager.getOrCreateRunWorkspace`, which refuses the Memory page's
read-only semantic memory workspace (`WORKSPACE_NOT_RUNNABLE`) and never replaces
it with the temp workspace. Native AutoByteus appends Working Environment,
Bash Operating Practice, and File And Directory Practice, then the native core
appends its one terminal Skills catalog. Native AutoByteus places the Carpenter
text in `AgentConfig.systemPrompt`; Codex passes shared text as thread
`baseInstructions`; Claude passes shared text as SDK query
`options.systemPrompt`. Codex/Claude configured skills use their
provider-specific discovery/materialization paths rather than an eager prompt
body.

The composition boundary fails before provider invocation when a required name,
native workspace, team member/delivery binding, or dynamic value is invalid. It
also contains authored `agent.md` and `team.md` headings beneath their owning
section and rejects unresolved Carpenter placeholders. Stable Claude
instructions are not rebuilt in user turns.

See
[Prompt Engineering And Runtime Instruction Composition](./prompt_engineering.md)
for the authoring contract and concrete foundation, Bash, skill, and tool
examples.

Configured agent skills are resolved before runtime-specific bootstrap against
the one-skill-per-name catalog (see [Skills](./skills.md)). Native AutoByteus consumes
`SkillService.resolveConfiguredSkillsForAgent(agentDefinition, run)`, the
resolved-only `Skill[]` projection. Codex and Claude consume
`resolveConfiguredSkillBindingsForAgent(agentDefinition, run)`, which preserves safe
unresolved names so their workspace materializers can reconcile stale broken
links before omitting an unavailable optional skill. AGY also consumes these
bindings for its run-owned capsule. No runtime should call the global skill
catalog lookup by name. This preserves package-private and owning-team-shared
skill context while still allowing configured skill-directory fallback for
explicitly named skills. AGY links each resolved skill folder into its
private capsule instead of the selected workspace; see the
[AGY runtime guide](./antigravity_cli_runtime.md#run-owned-project-and-workspace).
Codex/Claude retain their own materialization semantics.

Launch flows no longer expose a user-facing skill-access choice. A standalone
agent run receives the skills configured on its selected agent definition, and a
team run gives each leaf member only the skills configured on that member's
agent definition. An agent with no configured skills receives no
AutoByteus-managed skills by default. There is no run-level skill setting at
all: the former `skillAccessMode` input (`PRELOADED_ONLY` / `NONE`, and the
earlier `GLOBAL_DISCOVERY` / "all installed skills" mode) is removed from every
launch input, GraphQL type, SDK contract and runtime backend. A GraphQL launch
input that still names the field fails schema validation, so the web client and
server must be the same version. Persisted run history
that still stores a value is loaded and the value is ignored; see
[run history](./run_history.md).

Native AutoByteus runs consume the resolved `Skill.rootPath` values directly in
`AgentConfig.skills`. For imported package agents this includes exact canonical
package-private skill roots under `skills/<skillName>`. Runs and the Skills page
use the same catalog copy of every name; application-owned agents resolve from
their own bundle first.

`AgentRunManager` also owns active-run sidecars that must be attached independently of websocket clients. For Codex and Claude runs with a `memoryDir`, it attaches `AgentRunMemoryRecorder` so accepted user commands and normalized runtime events are written to server-owned local memory even when no browser is subscribed to the live stream. Native AutoByteus runs keep their memory owned by the native `autobyteus-ts` memory manager; the recorder attaches to them for one record only, a failed turn's `turn_failure` (autobyteus-83).

Both `AgentRun` input entry points (`postUserMessage(...)` and `reserveUserMessage(...)`) feed an internal command-observer seam. Observers are notified only when an admitted input is forwarded to the runtime, and observer failures are isolated from the input result.

Current user context-file references are part of runtime input construction, not
Team Communication metadata. For native AutoByteus turns, the shared
`autobyteus-ts` message builder appends a generated `Reference files:` block
after context-file resolution. Server-owned direct runtimes with their own input
mapping, including Codex and Claude Agent SDK sessions, must use the same
context-file reference-section utility with `ContextFileLocalPathResolver` so
finalized `/rest/.../context-files/...` locators become model-visible absolute
local paths when they resolve. This intentionally exposes server filesystem
paths to the selected runtime/model provider for attached current-turn context
files; unresolved or non-local values must be omitted rather than rendered as
reference files.

See [Agent Memory](./agent_memory.md) for the external raw-trace-only recorder contract and memory-file boundaries.


## Runtime Identity Allocation

New concrete `AgentRun` identities are allocated by the server before any
runtime backend is created. `AgentRunIdentityAllocator` resolves the supplied
`agentDefinitionId` to the current agent definition name and produces a
folder-safe `<agent_definition_name_slug>_<uuid-without-dashes>` value. The slug
is readability metadata only; routing, task ownership, restore, and storage
logic must treat the whole `agentRunId` as opaque and must not parse the slug or
assume a runtime-specific prefix.

The same stateless allocation boundary is used for standalone prepared/created
runs, Team/Org members, delegated task Agents, and application
scopes. It loads the current definition and generates a fresh UUID; it does not
scan active runs, saved execution trees, metadata/directories, or reservations
to check candidate-ID collisions. UUID uniqueness is probabilistic, not a
mathematical zero-collision guarantee. The old allocator membership readers and
their constructor wiring are removed, not retained as compatibility APIs.
`AgentRunManager` rejects duplicate active registrations instead of replacing an
existing run. Runtime backend factories receive the canonical id from the
manager/config and fail fast when production code omits it; provider/native
identities such as Codex thread ids, Claude session ids, and AutoByteus native
agent ids remain separate metadata.

Historical restore paths continue to use stored run ids as data. Old readable,
deterministic, or otherwise legacy ids are not rewritten and are not validated
against the new generated shape.

## Independent Runtime Readiness

GraphQL `runtimeAvailabilityKinds` lists configured runtime kinds without
probing their providers. `runtimeAvailability(runtimeKind)` verifies one kind
and returns its `enabled` flag and unavailable `reason`; it replaces the old
aggregate availability query. An unknown kind is unavailable, not implicitly
enabled. Availability discovery is not model inference or model-weight loading.

The renderer publishes each kind independently through
`runtimeAvailabilityStore`. Verified Codex readiness need not await unrelated
runtime discovery. The collection operation still waits for all inventoried
kinds; its loading/error state is not the selected kind's readiness gate.
Per-kind request sequence and state-incarnation checks reject superseded or
reset-state responses. Existing synchronous provider probes and event-loop
scheduling remain; this is not a new concurrency framework or absolute latency
guarantee.

Model catalogs and exact schemas remain separate requirements. Configuration
consumers observe the current shared selected-runtime catalog publication, not
a sticky consumer-local copy of its failure. Targeted Retry refreshes that
kind's capability and catalog. Accepted same-kind evidence can recover inherited
views without resetting model/configuration/override intent; it does not heal
different runtimes or discard an explicit failed edit. Missing exact models,
invalid schemas, required owned references and structural admission still block
launch. See the [Org configuration contract](../../../autobyteus-web/docs/agent_orgs.md#readiness).

## Activation Publication And Exact Continuation

`AgentRunManager` constructs new and restored runtimes as private
`AgentRunActivationCandidate`s. A candidate exposes only its local run ID,
runtime kind, optional external-provider identity, `commitPublication()`, and
`abort()`. It is absent from active-run lookup and cannot receive input or
publish events until its governing owner has durably committed the metadata or
Team execution-tree state that makes the run discoverable. Cleanup uncertainty
quarantines the run ID in-process instead of permitting a replacement runtime.

`StandaloneAgentRunLifecycleService` owns one activation attempt per run ID
across command, prepared-run activation, and history restore callers. It
reactivates the persisted workspace, reconstructs the exact stored run config,
prepares the private candidate, commits `startedAt` and the external provider ID
when applicable, and only then publishes the run. A started external run
requires a non-local persisted provider ID and restores that exact identity; a
native AutoByteus run restores by its local run ID and memory directory.
Missing, unreadable, conflicting, or indeterminate durable state fails closed.

Codex restoration sends the stored thread ID to `thread/resume`; failure never
falls back to `thread/start`. Claude reserves one valid UUID before first input:
the first process open receives only `sessionId`, later and restored opens receive
only `resume`, and every provider-reported session ID must confirm the same UUID.
The local AgentRun ID is never a Codex/Claude provider binding or placeholder.

A restore whose saved session is missing or cannot use the required provider throws
`SavedRuntimeSessionMissingError` from the backend that knows the answer
(autobyteus-599): Codex `no rollout found for thread id <id>` for the saved
thread or a [provider refusal or mismatch](codex_integration.md#authentication-and-environment-boundary)
on `thread/resume`;
Antigravity's `conversation "<id>" not found`, in either shape the CLI answers it:
agy 1.5.14 warns on stderr and opens another conversation (any other mismatch
stays `AGY_CONVERSATION_ID_CONFLICT`); agy 1.5.22 refuses before `init` with a
`result` ERROR naming the conversation and exits 1 (autobyteus-718). Any `result`
before `init` fails the start as `AgyStartupRefusedError`
(`AGY_STARTUP_REFUSED: <the CLI's reason>`, e.g. an unknown model or agent), and
only a refusal of exactly the restored conversation is a missing session; any
other event before `init` stays `AGY_STREAM_BEFORE_INIT`; Grok's
`FS_NOT_FOUND` and DeepSeek Harness's `session is not resumable: <id>` through
the ACP profile's `isMissingSession`; Claude through `verifyResumable`, which
opens a restored session's process at activation and awaits the SDK's
initialization (a new session still opens at its first input). Only the
activation owners act on it, by a session renewal (see `run_history.md`); every
other restore error still fails closed.

### Previous Runtime Release Before Restore

When a published run's backend reports inactive (for example after an
Antigravity program exit or a Codex app-server exit), the activation registry
parks that exact run as *retired*: it owes an exact release, and the registry
refuses any claim for the same run ID until that release has proven the old
runtime stopped. A replacement never starts beside the previous process.

A run whose own stop is under way (`AgentRun.isTerminating()`) is not retired
when it reports inactive, because retiring releases its attachments and would cut
its viewers off before the last events. It stays published until the stop removes
it. Once its runtime has ended, a read answers that no run is active, a claim is
refused as above, `releaseRetiredRun` joins the stop under way, and a node
shutdown still lists the run. If the stop fails after the runtime has ended, the
next read retires the run.

Before activating, `StandaloneAgentRunLifecycleService` calls
`AgentRunManager.releaseRetiredRun(runId)` inside the run's transition lane and
waits up to 30 s. The manager is the only reader of the registry's retired
entry; it applies `releaseExactRun` (force-terminate, which joins an in-flight
interrupt or termination, then release attachments and clear the entry) and is a
no-op when nothing is owed. Then the run restores in the same provider
conversation and the message is posted, so a send right after that is accepted.

A failed, not-accepted or timed-out release raises
`AGENT_RUN_PREVIOUS_RUNTIME_RELEASE_PENDING` with the plain chat text "The
agent's previous session was still shutting down, so this message couldn't be
delivered. Please send it again." That code is always retryable and is never a
quarantine: nothing is cached, a timed-out release keeps running, and the next
send joins or repeats it. The registry's claim guard raises the same code as the
last line of defence. A configured Agent execution (Team member,
task copy) keeps the exact previous run and marks the attempt retry-safe when
its release fails, so the next work retries the same release.

## Published-Run Termination And Resource Finalization

`AgentRunManager.prepareAgentRunTermination(expectedRun)` is the only
termination preparation entrypoint for a published `AgentRun`. Direct stop,
Mixed Team-member stop, and `stopAllAgentRuns()` all use the same exact-instance
wrapper around `AgentRun.prepareTermination()`. Concurrent preparation and
finish calls coalesce per exact run.

Inside the run, `AgentRun` delegates its four termination methods
(`prepareTermination`, `tryPrepareTerminationIfQuiescent`,
`fenceInputAndInterruptForRootShutdown`, `terminate`) to its internal owner
`AgentRunTermination` (`domain/agent-run-termination.ts`). That owner holds the
termination lifecycle (preparation, cancel, commit, finish retry) and the
root-shutdown fence attempts, and reaches the run's state only through the
options `AgentRun` constructs it with. It is not used outside `agent-run.ts`;
callers keep using `AgentRun`.

Cancellation reopens the underlying run and removes the reusable preparation.
A committed finish that returns `accepted: false` keeps the run current and the
finish retryable. An accepted provider/runtime finish is not returned to the
caller until the run is inactive, exact-current removal succeeds, and the
activation registry's cleanup result is successful. That removal releases the
same run's resources once: it deactivates the deterministic Agent Tools MCP
run-session, starts closing the external MCP server instances opened for the
run (in the background, never failing the release; see
[MCP Server Management](./mcp_server_management.md#server-instance-lifetime)),
and detaches file-change, artifact-relay, and memory observers.
Replacement runs are never released by stale cleanup. Thrown finalization,
identity mismatch, or accepted-but-active outcomes are terminal for the
committed attempt rather than being converted into success.

### Root Shutdown Fence

When a Team, Org or standalone Agent root stops, every configured Agent
execution it hosts (`ConfiguredAgentExecutionHandle`: members
and task copies; the standalone host stops separately) first calls
`AgentRun.fenceInputAndInterruptForRootShutdown()`. On the run's serialized
dispatch lane it fences new input admission and, through `AgentRunTermination`,
selects one `AgentRunRootShutdownFence` attempt
(`domain/agent-run-root-shutdown-fence.ts`): the current attempt is reused while
pending or accepted and replaced once it ended. Run lifecycle changes schedule
a microtask that evaluates whichever attempt is current when it runs. The
attempt interrupts an active turn at most once and settles `{ accepted: true }`
only when the run is
quiescent. A rejected interrupt (for example "no active turn" because the turn
completed between the snapshot and the interrupt) is not a result. The
attempt stays open until the local turn-completion dispatch makes the run
quiescent, or until `ROOT_SHUTDOWN_REJECTED_INTERRUPT_QUIESCENCE_TIMEOUT_MS`
(5 s) expires, when it settles the original rejected result. Only acceptance
is final; after a not-accepted or failed attempt, the next Stop opens a new
attempt.

**Stop now: Terminate and server shutdown interrupt a busy turn.**
`AgentRunManager.terminateAgentRun` (user Terminate, history delete/archive and
an application's terminate) first runs the same fence
(`fenceInputAndInterruptForRootShutdown`): it interrupts the active turn and
cancels queued input that has not started, then prepares and finishes the
termination as before. An input a backend returns undelivered after the fence
(a native message offered to the turn the fence interrupts) is cancelled the
same way (`AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD`) instead of requeued, so
no new turn starts (autobyteus-90 AR-002). Without the fence such an input is
requeued as above. `stopAllAgentRuns` (server shutdown) fences every run
at once, then finishes them one by one. A fence that is not accepted leaves the
run root-fenced but active: Terminate reports the existing not-found/rejected
result, a retry runs a new fence attempt, and shutdown reports that run as not
stopped. Neither path writes run history; only the Terminate, delete and archive
callers record `terminatedAt`, so runs stopped by a shutdown stay resumable.

**Bounded server shutdown.** `ServerProcessShutdown` (`src/shutdown/`) gives the
server's own cleanup (`app.close()`) at most 10 s
(`SERVER_SHUTDOWN_TIMEOUT_MS`), counted from when startup has settled. That
cleanup (`server-runtime.ts`) records the busy runs, then ends the package-folder
and skill-folder watchers (`studioServer.stopFileWatchesForProcessExit()`), then
calls `app.close()`. The watcher stop ends event handling without closing the OS
watches: closing a recursive watch blocks the main thread for seconds while
macOS's file-event service is busy, and the process exit that follows releases
them. Every other close of these watchers (an in-process server closed by a
test, the startup-failure path, a package folder removed while the server runs)
still closes the OS watches. It then
always runs one process-tree sweep (`server-process-tree-sweep.ts`): it records
the server's descendants in its own process group and the groups led by a
descendant, sends SIGTERM, waits up to 1.5 s, SIGKILLs the recorded
survivors, and waits up to 0.5 s more for them to be gone (a killed direct
child stays visible until the server reaps it). The server's own group and
anything selected by port are never signalled. The exit code is 1, and the
Windows IPC result `failed`, when the cleanup failed, the bound expired, or the
sweep could not confirm that every target is gone (for example when `ps` cannot
be read). On Windows the sweep is not applicable: there the exit code depends
only on the cleanup, the bound and the IPC, and nothing is swept after a clean
exit. The IPC `ready` message the server sends at start has no time limit of
its own, because start-up blocks synchronously right after it (the migrations)
and on Windows the pipe confirms the send only after the timers that fell due
meanwhile (autobyteus-790); a send error ends the server with exit 1 and the
logged line `Shutdown IPC readiness failed: <error>`, and a stop waits at most
250 ms for a confirmation still missing, then ends with exit 1 and `failed`. A
busy shutdown normally exits in about a second once its turns are interrupted;
the worst case is about 14.5 s (the 10 s bound, one `ps` read of up to 2 s,
the 1.5 s grace, the 0.5 s kill confirmation, the readiness wait and the IPC
flush), inside the desktop's 20 s wait.
A parent channel that breaks is a stop too (autobyteus-927): the parent is
gone, so no result is sent. No production parent of the server opens such a
channel; an [evaluation instance](./evaluation_instances.md) has one, so it
ends itself when its node is gone. The same process-tree sweep, pointed at an
instance's process ID, ends an instance that does not stop when asked.

**Closing never waits on a client beyond a short grace.** Fastify runs
`onClose`, where the studio's run cleanup lives, only after the HTTP server has
closed, and with default options a client connection that never sent a request
held that close until the 10 s bound (autobyteus-339). Every Fastify server the
node runs (the studio server, the standalone application server and the local
Agent Tools MCP and credential proxy servers) therefore installs
`installClientConnectionClose` (`src/shutdown/client-connection-close.ts`) as
its last `preClose` hook, after the native command drain and the WebSocket
plugin's client close. At close it destroys connections that never sent a
request, and any connection that arrives from then on; lets requests already in
progress finish within 2 s (`IN_FLIGHT_REQUEST_GRACE_MS`), so a `createAgentRun`
in progress still completes and its client gets the run ID; and then closes
every remaining connection, so the run cleanup starts at once. A new request on
an open connection during the grace gets Fastify's 503. A request still running
after the grace is cut; its handler may keep running beside the cleanup. A
long-lived HTTP stream must be closed by its owner before the server closes (as
`AgentToolsMcpHost` does), or it spends the whole grace.

**Busy runs are recorded, and told after a restart.** While the node runs, the
runs held by a collaboration root that are mid-turn or have a running background
task are kept in a live record (checked every 2 s); the shutdown cleanup writes
its final list before `app.close()` interrupts anything. After any restart each
is told once by a restart reminder: woken with it after an update, otherwise with
its next input. See [Restart Resume](./restart_resume.md).

## Stopped Model Configuration And Restore Serialization

`StandaloneAgentRunLifecycleService` also owns the narrow stopped-run
model/settings-pair update. Update and restore share the same per-run transition lane,
so the supported General Process orders are deterministic: Save can commit
before restore reads the config, or restore can make the run active before Save
rechecks and returns `RUN_ACTIVE`. This lane is not a browser multi-writer or
revision protocol.

The update keeps runtime kind, workspace, provider
conversation identity, tool policy, and local run ID fixed. It requires a
current, cataloged, unarchived, manager-inactive run; validates the submitted
`llmModelIdentifier` + `llmConfig` against the selected model's current schema
within that fixed runtime; and writes/rereads the pair together. Replacement
requires fresh runtime-catalog membership and target-schema validity. Only
AutoByteus compares context capacity: a verified positive target capacity at least
the fresh saved-model capacity keeps the session; a smaller or unknown one is a model
hand-over (autobyteus-53), a pending switch on the same runtime that the next message
turns into a fresh session continuing from the Work Journal. Same-model settings
updates bypass that replacement comparison, not
ordinary availability/schema checks. No-op and canonical confirmation compare
both fields. See [LLM Management](./llm_management.md#persisted-run-model-selection-validation).

The same run's next normal message/restore consumes the saved pair without a
new provider conversation. Save neither activates a backend nor compacts,
converts, or resets history. Existing WorkingContext and raw evidence remain in
place; historical category/lineage files are not rewritten or made current
continuation dependencies. Ordinary later execution uses its runtime compaction
path with the selected model, without promising identical future timing.

Studio adds a separate owner-aware guard before this General lane. A live
Application binding locks configuration without exposing Application managers
to General execution. See [Run History](./run_history.md) and
[Application Orchestration](./application_orchestration.md).

## Standalone Command Lifecycle

Standalone user-message activation is owned by the backend command boundary,
not by frontend restore/start orchestration. `AgentRunCommandCoordinator` accepts
`SEND_MESSAGE` commands for a durable `runId`, validates required
`message_id` and `dedupe_key`, publishes command-level lifecycle status when an
inactive run must be activated, resolves the active runtime, forwards the
message, records activity, and returns an `AGENT_COMMAND_ACK`.

The command registry is scoped by `(runId, message_id)`. A retry with the same
message id is idempotent and returns the current/original acknowledgement state.
Distinct commands may coexist: activation is single-flight, then every command
enters the same `AgentRun` admission boundary in arrival order. The registry
tracks `STARTING -> ADMITTED -> FORWARDED -> COMPLETED | FAILED | REJECTED |
CANCELLED` through a per-entry typed lifecycle observer; it does not select
active-turn behavior or maintain a second input queue. Terminal command records
are retained in process for at least 15 minutes.

For inactive historical runs and prepared-new identities, the coordinator
publishes a command overlay `AGENT_STATUS { status: "initializing" }` before
runtime restore/start work. During an
inactive-start command, runtime readiness remains an internal fact until the
accepted message has been handed to the runtime. The overlay is replaced only by
command-correlated post-handoff lifecycle signals: command-start `AGENT_STATUS
initializing`, explicit `TURN_STARTED`, command-correlated `AGENT_STATUS`,
terminal/error events after handoff, or coordinator activation/post failure
handling. Restored runtime snapshots/readiness, WebSocket bind success,
`statusHint=ACTIVE` alone, persisted metadata, and active runtime snapshot
availability do not clear or replace the overlay. If activation fails
before runtime command evidence is available, the overlay moves to
non-interruptible `error` and the acknowledgement includes the failure
code/message.

Unexpected backend preparation failures are logged by `AgentRunManager` with
the run ID, runtime kind, and original error object before failed-candidate
cleanup. The command/WebSocket boundary still exposes the stable generic
preparation failure rather than the private filesystem/provider cause; the
status and acknowledgement therefore remain user-safe while server diagnostics
retain the actionable cause and stack.

New standalone first-message flow uses `prepareAgentRun(...)`, not
`createAgentRun(...)`, before the WebSocket command. Preparation creates a
durable run identity, V2 history catalog row, run metadata, and memory directory
with `preparedAt`, `preparedExpiresAt`, `platformAgentRunId: null`, and no active
runtime. The first accepted `SEND_MESSAGE` activates that prepared identity
(through the root that holds the run, else `resolveInputReadyAgentRun(...)`) and
records `startedAt` plus the platform run id when one exists. Prepared runs can be explicitly cancelled before activation.
Standalone `activationState` is not persisted; the `prepareAgentRun` response may
still return `activationState: "PREPARED"` as a launch API response field.

**One-call creation is all or nothing.** `createAgentRun(...)` (GraphQL, an
application, Model Routing) prepares and then activates. When activation fails,
it cancels the prepared run (`cancelPreparedAgentRun`) and rethrows the
activation error. A run whose start was already recorded is refused by the
cancel and kept; the refusal is logged with the run ID and reason. GraphQL
`createAgentRun` is the supported one-call API for tests, scripts and
integrations; the chat uses `prepareAgentRun` and its first message.

**Empty never-started runs are removed at startup.** Before the server accepts
requests (after `buildStudioServer`, before `prepareBeforeListen`), it removes
each standalone run that was prepared, never started, and whose folder holds
nothing but its record (`removeEmptyNeverStartedRuns`): only directories and the
top-level `run_metadata.json`, walked without following symbolic links. Any other
entry is content, and the run is kept: an older record without `startedAt` next
to a conversation stays. An unreadable record, a folder without a standalone
record, a folder that cannot be fully read, an active run, or a refused cancel
also keeps the run; each removal and each kept run with an unreadable record or
folder is logged. The removal never fails startup. There is no age-based removal:
`preparedExpiresAt` is still written and returned but nothing enforces it.

Once an `AgentRun` exists it is the runtime-level input-admission, status, and
turn authority. Its runtime events are the source that replaces command overlays
and drives later `running`, `idle`, `offline`, and `error` projections. Input
enters through one of two entry points:

- `postUserMessage(...)` admits and dispatches in one serialized step. It is
  used for operator and application input, delegated-task seeds, Skill
  Improvement and skill-update notices, and run-ID messages to a run in another
  root. Only an immediately admitted `USER` input here may authorize a
  failed-compaction retry.
- `reserveUserMessage(...)` holds a FIFO slot that stays invisible and
  undispatchable until the caller commits and releases it, or cancels it without
  trace. Teammate delivery uses it (see
  [Agent Communication](./agent_communication.md#teammate-delivery-path)): the
  slot is committed only after the message is saved to the root's log. A held
  slot never authorizes compaction recovery, and root shutdown drops held slots.

Either entry point accepts the `onlyAsFirstInput` option: the input is admitted
only as the run instance's first input, else refused with
`AGENT_RUN_INPUT_NOT_FIRST`. Restart resume's notice uses it
([Restart Resume](./restart_resume.md)).

## Active Input And Interrupt Command Results

Each live `AgentRun` owns one non-persisted `AgentRunInputAdmissionState` behind
both entry points. Its `reserve` step holds the only admission validation
(accepting input, non-empty content); posting is reserve, commit and release in
one step. It admits a private FIFO entry, owns one
provider-dispatch claim at a time, and selects exactly one explicit
`start_turn` or `append_to_active_turn` dispatch from canonical turn state plus
the backend's declared `activeTurnAppend` capability. `accepted: true` means the
run owns the ordered, at-most-once forwarding attempt; it does not mean the
provider completed the turn. A non-null immediate `turnId` is returned only for
an entry atomically claimed as an exact active-turn append. Other admissions
return `turnId: null` and gain their identified turn through canonical lifecycle
observation.

Claim rule: the FIFO is walked in order. Entries already forwarded into the
active IDENTIFIED turn are skipped, because they finish at that turn's terminal,
and so are entries waiting in it (`waiting_in_turn`, below). The first queued
entry is the candidate; any other non-queued entry ahead (reserved, committed,
claimed, or in a different or unknown turn) stops the walk. With no active turn the candidate becomes `start_turn`. With an
IDENTIFIED active turn and `activeTurnAppend: "supported"` it becomes
`append_to_active_turn(T)`. Otherwise it waits.

Which turn a message belongs to (autobyteus-695). Every `TURN_STARTED` carries a
required `origin`: `"input"`, the turn was opened for a message the platform
sent, or `"provider"`, the runtime started it on its own (Claude after a
background task or a Monitor event, Grok Build after a background command).
`resolveAgentRunTurnStartOrigin` (`domain/agent-run-event-turn-id.ts`) reads it
and throws on a missing or unknown value: every producer sets it. Claude takes it
from its turn tracker, ACP from the session's prompt origin; Codex, Antigravity
and native AutoByteus start turns only for input. The admission never takes a
provider-origin start as a message's turn: the backend's dispatch result
(`turnId`) decides, as its turn owner reported it, so a message sent while or
right after Claude ran a turn of its own joins that turn or opens a new one
without an error. An input-origin start during a `start_turn` claim is the
claim's turn and must equal the result's `turnId`; a difference still fails the
message with `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION` "Provider input result
conflicted with the canonical turn identity.". A provider-origin start does not
associate a forwarded, still-unassociated entry either.

Codex and Claude declare exact active-turn append support. Codex maps the
dispatch to `turn/steer(expectedTurnId=T)`; Claude writes the message into its
live streaming session. A successful append preserves T without a new
turn-start transition. A rejection, mismatch, or failure never falls back to
start unless the backend proves the input was not delivered: such a result
sets `undeliveredRetryAsStart` (Claude `CLAUDE_APPEND_TURN_MISMATCH`, Codex
`CODEX_TURN_STEER_TURN_NOT_ACTIVE`, both raised before any provider I/O). The
entry then returns to its FIFO position, marked as never to be appended into T
again. It starts the next turn after T's terminal, or appends into a different
later turn. An RPC-level steer rejection or a post-RPC steer id mismatch stays a
visible failure.

Native AutoByteus also declares append support (autobyteus-90). The backend
offers the message to the running turn (`Agent.appendToActiveTurn(T, message)`);
the turn takes it at its next request boundary, after that boundary's
compaction step and before the request is sent, and the dispatch then resolves
as forwarded into T. A turn that ends, is stopped, or whose runtime stops before
taking the message refuses it, and the backend reports it undelivered
(`AUTOBYTEUS_TURN_NOT_ACCEPTING_INPUT`, "Turn 'T' ended before it took this
message.", `undeliveredRetryAsStart`): nothing of it was recorded or sent, so
the entry returns to its FIFO place and starts the next turn.

A message the running turn holds does not block the next one. Such an append
answers `{ settled }` at once (only AutoByteus does), and `AgentRun` marks the
entry `waiting_in_turn`, still shown as `queued`: the claim is free, so the next
message is offered to the same turn too, and one request boundary takes all that
wait. `settled` never rejects; its result is applied by the rules of a direct
one. A taken message is forwarded into T. A refused one returns to its place,
never to be appended into T again, or is cancelled under a root shutdown. A turn
terminal or failure seen while a message waits is applied once it is known to
have been taken, and a runtime failure fails every waiting message. Termination
waits for waiting messages as for any other input.

Grok Build 2 or later accepts an append in any turn: the ACP backend interjects
the message into the running turn and `AgentRun` takes that as forwarded once
Grok confirms the request. Grok Build 1 accepts an append only during a turn
Grok started itself, as another prompt; its input turn holds later messages
until it ends. DeepSeek Harness has only input turns and takes none. The ACP
backend reads the session's answer (`acceptsJoin`) on each claim.
If a claimed `start_turn` meets a provider turn before sending, the backend
refuses it as undelivered (`undeliveredRetryAsStart`). An entry that saw no
input start of its own keeps its FIFO place. The next claim reconciles with
the live snapshot, so the message can join that turn immediately even before
its start event arrives. If the targeted turn ends or is stopping before
`joinTurn` sends the message, the append is undelivered and is not retried
into that same turn. See [Grok Build Runtime](./grok_build_runtime.md#messages-into-a-running-turn).

### When A Busy Agent Reads A Message

This holds for every sender: the user, another agent and the platform share one
queue.

| Runtime | While a shell command runs | While another long tool runs (web fetch, image generation, a tool of an MCP server) |
| --- | --- | --- |
| Codex | At once, in the same turn | At once, in the same turn |
| Claude | In the same turn, 3 to 6 seconds later: the command moves to the background | When the tool ends |
| Grok Build 2 or later | In the same turn, 3 to 6 seconds later: the command moves to the background | When the tool ends |
| Native AutoByteus | In the same turn, 3 to 6 seconds later: the command moves to the background | When the tool ends |
| Antigravity | After the turn ends | After the turn ends |
| DeepSeek Harness | After the turn ends | After the turn ends |
| Grok Build 1 | After the turn ends; a turn Grok started itself takes it, and Grok runs it after its current prompt | The same |

A move never stops the command. The command's result tells the agent that it
still runs, where its output goes and how to stop it, and the agent decides. A
command that ends within three seconds of the message returns its normal result.
The moved command is a background task: it is listed in Background Tasks
(Claude and AutoByteus) and its end is reported to the agent.

- **Who counts the three seconds.** One `UnreadMessageWatch`
  (`backends/shared/unread-message-watch.ts`) per owner: the Claude session, the
  ACP session and the AutoByteus backend. It tries again every second while a
  message is unread.
- **What is moved.** Claude: the main agent's `Bash` calls, not a subagent's
  (`ClaudeCommandBackgrounding`; a CLI with background tasks disabled refuses,
  and the message waits for the command). Grok: every running
  `run_terminal_command` call. AutoByteus: running `run_bash` commands
  ([Terminal Tools](../../../autobyteus-ts/docs/terminal_tools.md#a-message-moves-the-running-command)).
- **Held back.** Claude and AutoByteus do not start the agent's next command of
  the same step while the message is unread, and say so in its result.
- **`/compact`** to a busy Grok agent is not interjected. It runs as a prompt of
  its own.
- **Stop.** A message handed to the turn but not read ends with the turn on
  Claude and Grok; on AutoByteus it starts the next turn. A command already in
  the background keeps running, like every background task. On Antigravity,
  where every message waits, the first one starts the next turn and the others
  follow: Stop ends the turn and the AGY program (with its background commands),
  not the run
  ([Antigravity CLI Runtime](./antigravity_cli_runtime.md#stop-ends-the-turn-and-the-program-not-the-run)).

The `turnId` returned by `postUserMessage` for an append is only a claim-time hint;
consumers observe input lifecycle facts instead. Provider I/O stays outside
the serialized critical section, while admission, claims, result application,
terminal observation, and drain re-enter the per-run event queue. User-message
memory/sidecar observation occurs only when the entry is actually forwarded.

An active interrupt reservation temporarily makes every queued entry ineligible
for provider dispatch, including append-capable Codex input. Rejected or thrown
interrupt work releases only that matching reservation and drains the original
FIFO; an accepted interrupt holds the reservation until the exact canonical
terminal, which is projected before the next start. Termination first quiesces
new admission, waits for a claimed provider call, cancels undispatched entries
once after accepted termination, and reopens the original order if termination
is rejected. No provider queue, retry, persisted inbox, or provider-specific
caller policy is used.

`INTERRUPT_GENERATION` is command-correlated control traffic. Standalone and
exact team-member requests carry a fresh client `command_id`; the originating
WebSocket receives one discriminated `AGENT_COMMAND_ACK` with `accepted`,
`rejected`, or `failed`, the same command id, and the exact standalone-run or
team-member target. A Stop with nothing to stop (no active turn, the turn
already ended in the runtime, or the run not running) is `accepted`; a malformed
command or a target that is not a member stays `rejected`, and a runtime failure
is `failed`. These are result arms rather than fabricated lifecycle events (see
"A user's Stop with nothing to stop is accepted" in
[Agent WebSocket Streaming Protocol](../design/agent_websocket_streaming_protocol.md)).
Accepted means the runtime accepted the interrupt request or there was nothing
to stop: later `TURN_INTERRUPTED`/terminal
`AGENT_STATUS` remains responsible for clearing running/Stop state. A closed
socket cannot receive a server result, so client disconnect completion is a
separate local transport failure, not a synthetic acknowledgement.

### The Node's Time Of An Event

`AgentRun` is the one place that gives an event its time (autobyteus-628).
`AgentRunEvent.occurredAt` (epoch ms) is set by `stampForDelivery` in the single
private method every delivery to listeners passes through (`deliverToListeners`):
the processed pipeline, the input state, the canonical status and the subscribe
snapshot. An event that already has a time keeps it, so one event has one time.
Listeners read it with `serverTimeOf` / `serverTimeMsOf`, which throw for a timed event
that has none. The streams carry it as `occurred_at` ([Row Times](../design/agent_websocket_streaming_protocol.md#row-times)).
The memory recorder does not read it (SR-007): a stored trace keeps the time it had before
the node stamped events, the payload's own time when the payload has one, else the time the
trace is written (`extractTimestamp`; the writer's `toTimestampSeconds`), so traces written
for one run stay in the order they were written. The one exception is the user's message,
below. A live row's time (the stream's `occurred_at`) and a reloaded row's time (the stored
`ts`) can therefore differ for the same row; the order of the rows is the same.

Admission has its own time. `postUserMessage` admits an input (`admit`), then claims it and
takes the platform preface for that dispatch (`claimNextInput`, `startInputDispatch`), so the
admission time (`acceptedAt`, the pending entry's `accepted_at`) is earlier than the
notice's delivery time. An external runtime's user trace is written from the input's row event
(autobyteus-688 C-3: `USER_MESSAGE`, or `INTER_AGENT_MESSAGE` for an agent's message, published
right after its turn's start and before the notice it carried; `RuntimeMemoryEventAccumulator`'s
`recordInputRow`), so the stored order is the order the run published, the user's message then
its platform notice. It keeps its write time, as every other trace does (above).

### Platform Input Preface And Run Lifecycle Observer

`AgentRunManager` accepts two optional generic ports. Neither carries any
feature knowledge. The compositions pass one implementation of both,
`AgentRunPlatformNotices` (`domain/agent-run-platform-notices.ts`), composed of
the notice sources in order: [Tool List Updates](./tool_list_updates.md), then
[Skill Update Notices](./skill_update_notices.md), then the
[background task notices](#native-background-task-notices) (the studio host and the
standalone application host put the agent runtime hand-over first; the Application
run execution profile has only it, autobyteus-599, and the team change notice,
autobyteus-87).

- **`AgentRunLifecycleObserver`** (`domain/agent-run-lifecycle-observer.ts`):
  - `runPublished(run, kind)` is reported from the single activation point,
    after `registry.publish`, for kinds `new`, `restore` and
    `platform_restore`;
  - `runReleased(run)` is reported by `AgentRunResourceManager` after a
    successful release. Every removal path goes through it.
- **`AgentRunInputPreface`** (`domain/agent-run-input-preface.ts`):
  `takePreface(run, { dispatchKind })`, `prefaceDelivered(run, preface, turnId)`
  and `prefaceReturned(run, preface)`. `dispatchKind` is `start_turn` or
  `append_to_active_turn`; a source whose notice belongs to a turn start (a
  Codex or Grok run waiting for a reopen) returns nothing for an append.
  - In `executeInputDispatch`, after normalization, `AgentRun` asks the port
    for a pending preface. It does so only when the claimed message is an
    **external** input. Compaction-recovery dispatches
    (`ClaimedInputDispatch.recovery`), TOOL continuations and messages that
    already are or carry a preface never take one.
  - The provider message becomes the preface text, a blank line, then the
    input unchanged (sender, context files, recording attachments, metadata),
    tagged `platform_input_preface { content, sender_id, original_content, notice_id }`.
    It is one dispatch, so one turn.
  - Every platform notice has one id (autobyteus-526): the preface's `id` here,
    the in-flight id for a notice-only input (tool list, skill, background
    task), the wake's `message_id` for the restart reminder, one per request for
    the Model Router and one per Claude background notice. The same id is the
    message's `notice_id`, the stored notice trace's `message_id`, the
    projection entry's `messageId` and the published notice's `message_id` on
    the agent, collaboration and team streams, so the web shows the notice once
    (its live copy and a snapshot's stored copy). A notice without one carries
    `message_id: null` (traces stored before, a native unsuppressed SYSTEM
    input, a task input shown as a notice).
  - The preface is settled `delivered` only when the dispatch is forwarded. On
    delivery, `AgentRun` publishes `SYSTEM_TASK_NOTIFICATION` with the
    preface's sender, its id as `message_id` and the turn ID. Every other outcome (not forwarded,
    failed, uncertain, `undeliveredRetryAsStart`) returns it. So does a turn a Stop or
    Terminate ended before the input's text reached the provider (`interruptedBeforeDelivery`,
    Antigravity). A notice that is the input itself learns that from its `forwarded` fact, which
    then carries the same field, and stays pending.
  - **Shown preface** (autobyteus-83 REQ-011, "Show the full message"). A preface with `recordAsNotice: false` is a notice that
    has no row of its own (today only the runtime hand-over: its marker is its one row). When it rode on an input that has content
    of its own, that input's row carries its text as an optional `preface`: the `USER_MESSAGE`, `INTER_AGENT_MESSAGE` or
    presented-as-notice `SYSTEM_TASK_NOTIFICATION` payload that `inputRowEvents` builds, then the trace the recorder stores and the
    replayed row (the one rule is `prefaceShownWithInput`, autobyteus-ts `platform-input-preface-metadata.ts`). A notice that is its
    own row (a skill update, a restart notice) is never repeated on the input. The web shows the preface, a blank line and the row's
    text under "Show the full message"; the combined text is never stored a second time.
  - A failing port never affects the input.
  - Admission state and the backend dispatch contract are unchanged.
- **`AgentRunPlatformNotices`** asks its sources in order and hands over the
  first notice, so one dispatch carries at most one notice; another source's
  notice waits for the next input. It remembers which source handed which
  notice and settles only that source, and it fans the lifecycle calls out to
  every source, each guarded.

### Tool List Changes On The Backend Contract

`AgentRunBackend` (and `AgentRun`, as a thin boundary) has two operations for
[Tool List Updates](./tool_list_updates.md):

- `applyDefinitionTools(definition)` resolves the runtime's tools from the
  definition and gives them to the runtime. It returns
  `{ kind: "unchanged" | "applied" | "on_next_turn", toolNames }`, where
  `toolNames` are the names the agent calls, now or at its next turn start.
  `AgentRun` rejects it on a stopped run.
- `getToolNames()` returns the names the runtime has now.

AutoByteus (`Agent.replaceTools`), Claude and AGY apply at once (`applied`).
Codex and Grok set `reopenPending` (`on_next_turn`) and reopen their runtime
session inside the next `start_turn` dispatch; a failed reopen fails that
dispatch with `RUNTIME_SESSION_REOPEN_FAILED` and a plain message (the input is
not sent; no notice). An input that failed before it was sent is shown once as a
run `ERROR`, on a single run's stream (`AgentRunCommandCoordinator`) or a Team
member's Team stream, by the shared `createUnsentInputFailureObserver` (see
[Tool List Updates](./tool_list_updates.md)).

### Skills Added To A Running Agent's Definition

`AgentRunBackend.applyDefinitionSkills(definition)` (with `AgentRun` as the thin
boundary that rejects a stopped run) sets up the definition's skills that the run
does not have yet, as its runtime does at activation, for
[Skill Update Notices](./skill_update_notices.md). It never removes a skill, and a
skill that cannot be set up is logged; the promise does not reject for it.

- Claude, Codex, Grok and DeepSeek: `backends/shared/run-workspace-skills.ts`
  (`RunWorkspaceSkills`) is the **single holder of a run's workspace skill links,
  from preparation to release**. The factory creates it when preparation starts;
  preparation acquires through it (`acquire`), a mid-run add goes through it
  (`addFrom`: one name per acquisition, adds one after another, Codex asking its
  `CodexWorkspaceSkillRequestPlanner` which copies it discovers itself), and every
  release path calls its `release()`: Claude's cleanup `skills` stage, Codex's
  `releasePreparation`, ACP's `releaseResources`, and each factory's failed
  preparation. `release()` sets `closed` first, waits for the add in flight (which
  stops at its next check; the materializer rolls that link back), then releases
  every held link; a failed release can be retried. Its guard reads `closed`,
  never the backend's `isActive()`, which stays true on Claude and Codex until
  their cleanup has ended. Claude's `Skill` tool is allowed per CLI process
  generation from `hasSkills()`.
- Claude: every preparation (new and restore) makes sure
  `<workspace>/.claude/skills` exists before the session starts, because the
  Claude CLI watches that folder only when it exists as its process starts; a
  run that started with no skills then still lists a skill linked mid-run. The
  folder is never removed (the materializer leaves it too). A failure to create
  it is logged (`CLAUDE_WORKSPACE_SKILLS_FOLDER_FAILED`) and never fails the run.
- Antigravity: links into its own run capsule (`addAgyRunCapsuleSkills`), one
  skill per linker call, and rewrites `manifest.json` atomically with the linked
  names, so a resume keeps them. The capsule is the run's own and kept for resume,
  so it needs no release ordering.
- AutoByteus native: nothing (the notice gives the `SKILL.md` path; the system
  prompt is not changed mid-run, FU-006).

`ProcessRunSupervisor` receives both ports as `platformInputNotices` from
the studio and standalone compositions.

## Canonical Turn Lifecycle And Failure Authority

Runtime lifecycle projection is boundary-owned. A live run is `running` only
while it has an authoritative active turn and is `idle` when it remains reusable
with no active turn. `initializing` covers accepted activation/start work before
an active turn opens, `offline` means that the runtime is unavailable, and
`error` represents an accepted lifecycle failure. The public status vocabulary
is unchanged.

Provider adapters normalize their base events, then
`AgentRunEventDispatchQueue` serializes pipeline processing and final listener
dispatch for each run. Different runs remain concurrent. Within one run,
`LifecycleStatusEventTransformer` and `AgentTurnLifecycleState` own the
identified/anonymous/ended (retired) turn state:

- `TURN_STARTED` opens the supplied `turn_id` and establishes `running` when an
  accompanying explicit status is absent.
- Only the run's ordered evidence ends a turn: its own terminal event or
  turn-terminal error, a newer turn start in the event stream or from an
  accepted command (which supersedes and ends a turn left without a terminal),
  or the runtime going offline or failing globally (including an `offline` or
  `phase: error` lifecycle snapshot). The turn a live runtime lifecycle snapshot
  names as current is provisional, because the snapshot can be ahead of the
  queued events: it names the active turn only while the stream holds none
  (restore/attach mid-turn, runtimes that report their turn only by state), is
  replaced without being ended when the stream reports a turn, and never ends a
  turn. `AgentTurnLedger` owns this rule; the turn state and the segment
  lifecycle state each hold their own ledger.
- A matching `TURN_COMPLETED` or `TURN_INTERRUPTED` ends the current turn and
  establishes `idle` when an accompanying explicit status is absent.
- Duplicate boundaries and boundaries for an already ended turn are
  idempotent lifecycle no-ops. A terminal boundary for turn A cannot close a
  newer active turn B.
- Ordinary segment, tool, inter-agent, and system-task activity remains
  observable but cannot establish or reopen a turn. Same-turn activity may only
  recover an `error` projection when it carries the current identified, still
  open turn id.
- `AGENT_STATUS` is the only event shape that updates
  `AgentRun.statusOverride`. Raw activity, `statusHint`, and unclassified error
  events are not parallel lifecycle authorities.

Turn correlation uses `payload.turn_id` as the canonical event field. The
shared internal resolver tolerates `payload.turnId` while runtime/provider
boundaries are normalized, but new publishers should emit `turn_id`. Runtime
contexts retain ended identified turn ids for their lifetime so arbitrarily
late content can still be delivered without reopening completed work.

Canonical `ERROR` payloads add structured lifecycle evidence:

```ts
type AgentErrorLifecycleEvidence =
  | { error_scope: "turn"; error_effect: "diagnostic"; turn_id: string }
  | { error_scope: "runtime"; error_effect: "diagnostic" }
  | { error_scope: "turn"; error_effect: "terminal"; turn_id: string }
  | { error_scope: "runtime"; error_effect: "terminal" };
```

A turn diagnostic is content-only for lifecycle purposes. A turn-terminal
error can settle only its matching identified turn; an old turn error cannot
settle a newer command/turn. A runtime-terminal error has no `turn_id`, clears
the active runtime turn, and establishes `error`. Missing fields, an empty turn
id, a runtime-scoped payload with a turn id, or any unsupported scope/effect
combination has no lifecycle or command-settlement authority. Runtime adapters
emit an authoritative `ERROR` before any companion `AGENT_STATUS error` so the
transformer can validate that status against the same evidence. A status-only
`AGENT_STATUS error` remains a valid runtime snapshot but cannot settle an
identified command by itself.

## Runtime Error Message Presentation

Public error text is selected at the owning runtime adapter and travels through
the existing canonical `ERROR`, Agent/member projection, streaming handler and
shared chat error card. The card can retain its generic heading while showing
the actual supplied explanation as inert text. Message selection does not
change the lifecycle authority, codes, scopes/effects or identity rules above.
It is not a new diagnostic/log feed or recovery policy.

- AGY terminal results select the `error` string or `error.message`, trim outer
  whitespace and apply the existing `redactProviderSecrets`. Missing, empty or
  unusable text retains `Antigravity could not complete this turn.`. The provider
  `response` and private diagnostics are not copied into public errors. Native
  image failure/denial controls are separate and unchanged. See
  [Antigravity CLI Runtime](antigravity_cli_runtime.md#terminal-error-messages).
- Claude terminal results retain scalar precedence: `result`, `message`,
  `error_message`, then string `error`. When none supplies usable text, non-empty
  string entries from the SDK's `errors[]` are joined in source order with
  newlines; malformed entries are not serialized. The selected terminal text
  uses the same existing credential redaction. Existing authentication
  recognition, error-code/generic fallback and tracker settlement remain. An
  `errors[]` field alone does not make an unrelated event terminal.
- Only SDK error fields decide whether a Claude `result` is a turn error:
  `is_error: true`, or a non-empty string `error` or `code`. On a successful
  result, `result` is the agent's own final reply and is never scanned for
  failure, so a reply that mentions "not logged in", "please run /login" or
  `authentication_failed` completes the turn normally. The authentication
  markers only choose `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` over
  `CLAUDE_RUNTIME_RESULT_ERROR` for a result that is already an error, such as
  an invalid API key (`Invalid API key · Please run /login`).
- A runtime that is not signed in on the node the agent runs on reports one
  shared text, the same for every client: "`<Runtime>` isn't signed in on the
  node this agent runs on. Sign in to `<Runtime>` in Settings → Agent Runtimes
  for that node." (`runtime-not-signed-in-error.ts`). `<Runtime>` is the
  runtime's glossary name from `agentRuntimeName` (for example "Codex App
  Server", "Grok Build"). No sign-in URL is shown.
  - Codex: a turn's first 401 retry notice (`willRetry`, `codexErrorInfo`
    `unauthorized` or any variant with `httpStatusCode: 401`) makes
    `CodexSignInFailure` ask Codex (`account/read`) on the thread's own
    app-server. Only an explicit signed-out reading for a turn still active
    interrupts the turn and emits one terminal turn `ERROR` with code
    `RUNTIME_NOT_SIGNED_IN` and Codex's own 401 text as `details`; Codex's
    retry notices, its own error and its turn end for that turn are not shown.
    While the reading runs, the turn's 401 retry notices are held back; any
    other reading (signed in, not required, failed read, turn ended) leaves
    Codex's own errors as they were.
  - Claude: an error result or API-error message with `api_error:
    "no_credential"` or the text "Not logged in" ends the turn with one
    `RUNTIME_NOT_SIGNED_IN` `ERROR`, Claude's redacted text as `details`; the
    API-error message is not shown as agent text.
  - Grok (`session/new` or `session/load` refused with `-32000`
    `Authentication required…`) and Antigravity (`agy models` refused with the
    sign-in diagnostic before start, or a start refused with an
    authentication reason) fail the start with `RuntimeNotSignedInStartError`.
    It has no `code`, so the start failure shows its message unchanged: the
    shared text, followed by "(`<Runtime>` said: …)" when the runtime gave its
    own reason (Antigravity's from its result error only, never stderr).
  - Before a run exists (delegation admission on a peer or the same node,
    collaborator add, launch fallback), `LaunchUsabilityCheck` refuses a
    signed-out runtime as `signed_out` with one sentence that the callers'
    frames embed: "`<Runtime>` isn't signed in on the node the agent would run
    on (sign in to `<Runtime>` in Settings → Agent Runtimes for that node)."
    A runtime is signed out there when its availability says so
    (`RuntimeAvailability.signedOut`, in-process, set by the Antigravity CLI
    provider for `AGY_SIGN_IN_REQUIRED`) or Model Routing's node facts list it.
    Settings → Agent Runtimes keeps the runtime's own availability reason.
- Native AutoByteus, Codex and ACP/Grok keep their existing informative error
  paths. There is no recognized-cause allowlist or quota-specific translation,
  invented reset time/code, whole-response dump or arbitrary ordinary-message
  truncation. Existing redaction is not universal secret detection.

The improved explanation does not retry, switch runtimes/models/accounts,
reset a conversation or discard successful work. Explicit next input uses the
existing dispatch/restore path with the same run/provider identity; external
provider capacity and recovery are not guaranteed. Existing persisted string
fields and historical generic messages are directly usable without migration.

## Runtime Segment Identity And Ordering

The provider boundary supplies truthful source identity, while `AgentRun` owns
canonical segment admission. A source start must carry non-empty `id`,
`turn_id`, and one finite segment type. Source content/end carry only their
non-empty ID and turn plus content/terminal facts; they do not repeat type.
Missing provider identity remains missing and becomes a non-terminal
`AGENT_SEGMENT_LIFECYCLE_INVALID` diagnostic. No provider or consumer may
generate a fallback identity, use the turn as segment ID, infer a type, or
synthesize a missing start.

Each `AgentRun` owns one non-persisted lifecycle map keyed by exact
`{turnId,segmentId}`. The first pipeline transformer admits valid starts,
derives their type onto canonical content, preserves a type-less canonical end,
and rejects conflicting/replayed/ended-turn lifecycle mutations as specified by
the common state machine. A rejected event is never displayed. The run's current
turn gets at most one `AGENT_SEGMENT_LIFECYCLE_INVALID` notice ("Some of the
agent's output in this turn could not be shown."); rejections for any other
turn, or without a turn id, produce no chat notice. The server log records the
first rejection of each turn (or of events without a turn id) as
`[AgentSegmentLifecycleRejected]` with run id, runtime kind, turn id, event
type, segment id and a reason code (`TURN_ENDED`, `TURN_NOT_CURRENT`,
`SEGMENT_NOT_STARTED`, `SEGMENT_ENDED`, `SEGMENT_TYPE_CONFLICT`,
`PAYLOAD_INVALID`). Later rejections are counted and reported as one
`[AgentSegmentLifecycleRejectedSummary]` line per turn at the run's next
lifecycle boundary (a turn ending, or the run releasing its runtime, including
termination), so log volume never grows with the number of rejected events. Browser and transport coalescing also require exact
turn, segment, and type agreement; equal deltas remain distinct events unless
the presentation egress joins adjacent messages with every other payload field
equal.

Adapters also own the ordering boundary between assistant text and tool
lifecycles. If a provider emits `assistant text -> tool_use/tool_result ->
assistant text`, the runtime must emit separate text segment completion events
at the provider text-block boundaries so live streaming, team fanout,
run-history projection, and external raw-trace recording all preserve the same
assistant/tool/assistant order without frontend provider-specific repair logic.

## Runtime Tool Lifecycle Normalization

Provider adapters must keep tool calls on two runtime-neutral lanes:

- `SEGMENT_START` / `SEGMENT_END` owns transcript/conversation structure for a tool call and can provide enough normalized display facts for the frontend to seed a pending Activity row immediately.
- `TOOL_APPROVAL_*` and `TOOL_EXECUTION_*` owns execution/approval status, terminal result/error, logs, argument hydration, and durable tool traces.

Provider-specific tool identities and result envelopes must be canonicalized at
the runtime event-converter boundary before they become post-pipeline
`AgentRunEvent`s. Tool source events still cross the common segment lifecycle
when they use the segment lane.
Frontend streaming handlers, Activity rows, and conversation tool cards consume
the backend-provided tool name and result shape; they must not infer provider
wire protocols such as MCP prefixes.

After provider adapters produce a base normalized event batch, the shared
`AgentRunEventPipeline` runs before subscriber fan-out. The pipeline may append
derived normalized events such as `FILE_CHANGE` for explicit file mutations and
known generated-output tools. File-change projection is not inferred by
streaming handlers or by `RunFileChangeService`; that service consumes
`FILE_CHANGE` only and persists the run-scoped projection.

Claude Agent SDK sessions treat raw assistant `tool_use` blocks as authoritative invocation starts. `tool_use.input` / `tool_use.arguments` is tracked by invocation id, emitted on both the segment metadata lane and lifecycle argument lane, and preserved on terminal `TOOL_EXECUTION_SUCCEEDED` / `TOOL_EXECUTION_FAILED` events as a result-first recovery path. If the Claude SDK permission callback observes the same invocation, the coordinator must reuse that tracked state and suppress duplicate segment-start/lifecycle-start emissions independently.

Claude Agent SDK session options carry an explicit AutoByteus built-in tool
policy at the `ClaudeSdkClient` boundary. The SDK `tools` option enables exactly
these Claude Code built-ins: `Bash`, `Read`, `Edit`, `Write`, `Glob`, `Grep`,
`NotebookEdit`, `WebFetch`, `WebSearch`, `Skill`, `Monitor` and `TaskStop`.
`Monitor` and `TaskStop` are offered because the CLI's `Bash` tool directs waiting
to `Monitor` (it refuses long `sleep` chains) (autobyteus-622). A monitor is a
`local_bash` background task of the run like a background `Bash` command: it is
listed with its command and counted as running, each output line wakes the agent
on a turn the CLI starts itself, it ends `completed` when its stream ends, and
`TaskStop` ends it `stopped`. Both go through the CLI's permission path as `Bash`
does; AutoByteus adds no bypass. The CLI asks AutoByteus (`canUseTool`) only
where it would ask for `Bash`: a `Monitor` command that writes raises a tool
approval with auto-execute off, while read-only commands (such as `sleep` or
`echo`) run without asking, for `Bash` and `Monitor` alike. The CLI never asks
for `TaskStop`, as for `Read`, `Glob` and `Grep`. Anthropic can switch `Monitor` off for an account; the CLI then
leaves it out of the session's tools. Every other built-in,
including new ones added by future SDK releases, is absent from model context.
Claude's native subagent and multi-agent tools are not exposed; AutoByteus
`delegate_task`, `send_message_to`, and the other collaboration tools replace them. As a safety
net, `disallowedTools: ["AskUserQuestion", "Agent", "Task", "Workflow",
"SendMessage", "ListAgents"]` keeps the clarification-question tool and the
native multi-agent tools hidden and blocked even if the enabled list is widened.
Both lists are product constants, not caller inputs, and apply only to normal
turns; model discovery keeps its own options. These bare built-in names are not
AutoByteus MCP tool preapproval rules. AutoByteus MCP tools are unaffected by
`tools`. They continue to be supplied through `mcpServers` and pre-approved
through `allowedTools` according to the configured tool exposure. Claude Code
tool names can change between Claude Code releases. The CLI that actually runs
is resolved by `resolveClaudeCodeExecutablePath()`: an explicit
`CLAUDE_CODE_EXECUTABLE_PATH` / `CLAUDE_CODE_PATH` / `CLAUDE_CLI_PATH` override
first, then `claude` on `PATH`. It is therefore not necessarily the version the
pinned SDK was built with, and the SDK's own platform binary is never used: every
`query` passes this path (sessions, model catalog and usage), and the desktop
builds and the Docker server package no longer ship the SDK's
`@anthropic-ai/claude-agent-sdk-<platform>` packages (about 200 MB each; the SDK
package itself stays, and the build fails when it is missing; see
[Electron Packaging](../../../autobyteus-web/docs/electron_packaging.md)). A user
without an installed Claude Code sees Claude as not available. A future SDK that
looks up its binary even when a path is passed would fail with its own "Native CLI
binary … not found" error. Re-verify both lists against the CLI in use whenever the SDK
version changes and whenever the resolved Claude Code CLI is updated. Sessions
created before this policy keep any earlier agent-type listing in their
persisted transcript history. On resume, the tool list itself is still
restricted and native multi-agent calls still fail.

Claude Agent SDK `0.3.280` is used with the exact direct peer
`@anthropic-ai/sdk@0.132.1` in SDK streaming input mode. Its
`@modelcontextprotocol/sdk` peer (v1) is installed by the package manager and
used for types only; AutoByteus does not depend on it directly. Each Claude AgentRun keeps one Claude CLI process for its
whole life: `ClaudeSdkClient.beginStreamingSession({ resolveOptions }).open()` opens one
`query({ prompt: AsyncIterable, options })` lazily on the first input of a new
run (a restored run opens it at activation instead, to learn whether the CLI
still has the saved session: `ClaudeSession.verifyResumable`, autobyteus-599),
and `ClaudeSessionProcess` owns that process, its single frame
pump, and exit detection. There is no idle timer in the session itself. Run
terminate/close (standalone or team) and server shutdown close the process,
which stops its background tasks. A delegated copy is not idle-shut-down while
`ClaudeBackgroundTaskRegistry` shows a running background task
(its `backgroundTaskInspection` counts one, `runningBackgroundTaskCount`), so the task can finish and the agent can report
back; see [Delegated Child Lifecycle](./agent_team_execution.md#delegated-run-lifecycle). An unexpected exit fails the active turn with a turn-terminal `ERROR`
carrying stderr diagnostics, and the next input reopens the session with
`resume`. **Shell time limits.** AutoByteus gives every Claude Code child
two-hour shell limits: `withClaudeDefaults` in `claude-sdk-spawn-environment.ts` sets
`BASH_DEFAULT_TIMEOUT_MS` and `BASH_MAX_TIMEOUT_MS` to `7200000`
(`runtime-management/claude/claude-shell-time-limit-setting.ts`). Claude Code
(2.1.325) takes its foreground default and maximum from those two variables, its
background default from the larger of 30 minutes and `BASH_DEFAULT_TIMEOUT_MS`,
and its background maximum from the larger of 2 hours and `BASH_MAX_TIMEOUT_MS`,
so all four limits are 2 hours. A value the server environment already defines,
or the user's Claude Code settings `env` (which Claude Code applies over the
process value), is kept: AutoByteus only fills in a missing variable, and has no
setting of its own for it. Claude Code still stops a command at its limit and
notifies the agent, and a call's own `timeout` still shortens that command's
limit; the Background Tasks panel then reads "Stopped: it reached its time limit"
(end reason, below). The other runtimes stop no long command on a clock, so
AutoByteus changes none of their limits: Codex, Grok, Antigravity (daemon and
non-daemon) and the native runtime each ran a 35-minute background command to
completion in the live check
(`tests/e2e/runtime/agent-tools/long-command-time-limits-live.e2e.test.ts`, gate
`RUN_LONG_COMMAND_LIMITS_E2E`). An
operator's other environment passes through unchanged. If the server environment
sets `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`, Claude agents cannot run background
commands, and a warning is logged at each process open. Unset it (and any
`BASH_*_TIMEOUT_MS` you did not intend) to get AutoByteus' defaults. The
intrinsic Agent Tools MCP descriptor alone
is marked `alwaysLoad: true` so required collaboration tools are ready on the first
turn. Tool exposure, the MCP descriptor, system-prompt capture, and the
selected-model binding are resolved once per process open.

Canonical turns are derived from the stream by `ClaudeTurnTracker`, the single
owner of Claude turn identity. Turn ids are `${runId}:turn:${uuid}`.
- A turn opens on a `start_turn` input, or on `system/init` while idle: that is
  a turn the CLI starts itself, for example after a background task completes.
  The tracker knows which (`origin`), and `TURN_STARTED` carries it (`"input"` or
  `"provider"`; autobyteus-695): a message whose start was on its way meanwhile
  joins the turn the tracker reports for it, never one of Claude's own turns by
  guess (see input admission above).
- Every input is an `SDKUserMessage` with its own uuid. A canonical turn may span
  several CLI turns and settles only when no CLI turn is open and every written
  uuid is listed in a `result.user_message_uuids` or cancelled.
- Only `system/init` opens a turn. Content frames or results that arrive while
  no turn is active are logged and dropped.

`ClaudeBackgroundTaskRegistry` tracks the CLI's background set and completions
the model has not seen. A turn the CLI starts itself is preceded by a
`SYSTEM_TASK_NOTIFICATION` (`sender_id: "system.claude_background_task"`), for
example `Background task completed: <description> (<status>)`. For external
runtimes, agent memory records system notices from an allow-list of senders as
`system_task_notification` traces: these Claude background-task notices, the
Grok provider-turn notices (`system.grok_provider_turn`, see
[Grok Build Runtime](./grok_build_runtime.md#turns-grok-starts-itself)), skill
update notices (`system.skill_update_notifier`, see
[Skill Update Notices](./skill_update_notices.md)), tool list notices
(`system.tool_list_update_notifier`, see [Tool List Updates](./tool_list_updates.md)) and a
delegation's work packet (`system.task_delegation`, the delegated run's "New task" notice, see
[Agent Memory](./agent_memory.md#who-wrote-an-input-autobyteus-677)). Run-history replay shows
them in the conversation.

The registry also owns the live Background Tasks view. A task enters it when the
CLI lists it in `background_tasks_changed`, reports `task_started` with
`is_backgrounded: true`, or moves it to the background (`task_updated`
`patch.is_backgrounded`); foreground tasks never appear. A terminal
`task_updated` (`completed`, `failed`, `killed` → `stopped`) or
`task_notification` (`completed`, `failed`, `stopped`, with `summary`) finishes
it; `task_progress` is ignored. When the process closes or exits, running tasks
become `stopped` with end reason `run_ended`. A turn-level Stop leaves them
running, because the CLI keeps them alive. The end reason and exit code of an
ended task come only from the notification (`claude-background-task-end.ts`, the
one place that knows the CLI's wording, as of 2.1.325): `completed (exit code N)`
and `failed with exit code N` give the exit code; `stopped after reaching its
background time limit` gives `time_limit`; `stopped because the system is running
low on memory` gives `low_memory`; the SDK's `reason: worker_restart` gives
`run_ended`. Any other wording (a `TaskStop`, a later CLI version) gives neither,
and the panel shows the CLI's summary. Raw `task_type` maps to the shared kind: `local_bash` → `shell`,
`local_agent` → `subagent`, `local_workflow` → `workflow`, `monitor_*` →
`monitor`, anything else → `other`. Every change is emitted as one
`BACKGROUND_TASK_UPDATED` snapshot.

The registry also learns each task's shell command. The CLI's task frames never
carry the command; only the assistant `tool_use` block that started the task
does (`Bash` or `Monitor` `input.command`), and `task_started.tool_use_id` names
that block. The tracker passes every assistant/user frame to
`observeConversationFrame(frameKind, frame, interruptRequested)` (commands are
recorded even while a Stop is pending). The registry keeps the `input.command`
of each tool call in flight by tool_use id, moves it to the task on
`task_started` (whether or not the task is backgrounded yet), forgets it on the
call's `tool_result`, and clears everything in `clear()`. Frame order depends on
how the task became a background task. For an explicit `run_in_background`
Bash the CLI lists the task in `background_tasks_changed` before its
`task_started`, so the first snapshot usually has `command: null` and an updated
snapshot with the command follows at once. When the CLI moves a running
foreground Bash to the background (auto-background, e.g.
`CLAUDE_AUTO_BACKGROUND_TASKS=1`, or the platform's move for an unread message),
the order is `task_started` (foreground, with
`tool_use_id`) → `background_tasks_changed` → `task_updated`
(`is_backgrounded`), so the command is present from the first snapshot (CLI
2.1.283). Once known, the command stays on every later snapshot of the task,
including the completed, failed and stopped ones. A task without a correlated
tool call (subagents, workflows, or a CLI that drops `tool_use_id`) keeps
`command: null`. The registry does not filter by tool name, so any tool_use
with `input.command` is covered: `Bash` and `Monitor` both reach it. A monitor
started with `Monitor` arrives in the same frames as a background `Bash` command:
`background_tasks_changed` and `task_started` with `task_type: "local_bash"` and
the call's `tool_use_id`, then `task_updated`/`task_notification` `completed` when
its stream ends, or `killed`/`stopped` after `TaskStop`. Each output line starts
a CLI turn of its own (`result.origin.kind: "task-notification"`); the line itself
reaches only the model, so the conversation shows the turn's notice and the
agent's reply (CLI 2.1.280; `tests/e2e/runtime/claude-runtime/claude-monitor-tool.e2e.test.ts`).

`BACKGROUND_TASK_UPDATED` (`agent-execution/domain/agent-background-task.ts`)
is the runtime-neutral background-task event: `{task_id, kind, description,
command, status, summary, end_reason, exit_code, started_at}`, a full snapshot of
one task applied as an upsert by `task_id`. `command` is always present: the exact
shell command the task runs, or `null` when the runtime does not know one.
`end_reason` and `exit_code` (autobyteus-483) are always present too, `null` while
the task runs and when the runtime reports no cause or no exit code (a clean cut:
no optional reading). `end_reason` is `time_limit` (the runtime's time limit
stopped it; not a failure of the command), `low_memory` (the runtime stopped it
because the computer was low on memory) or `run_ended` (the run or its runtime
process ended); a stop the runtime gives no cause for, such as the agent's own
`kill <pid>` or Claude's `TaskStop`, has none and keeps its `summary`. The
desktop panel and the phone's Activity show one line from them (see
[Agent Execution Architecture](../../../autobyteus-web/docs/agent_execution_architecture.md)).
Claude, Antigravity and the native AutoByteus runtime produce it. It usually arrives between
turns, so it is not turn activity (it is not in `ACTIVITY_EVENT_TYPES` and
never changes run status), and it is not persisted in memory or run history.

### Native background task notices

A native run's background tasks are the commands its agent started with
`run_bash(run_in_background: true)`, the `&` jobs of a foreground `run_bash`
call still running when the call's foreground part ended, and the foreground
commands moved to the background for an unread message (see
[Terminal Tools](../../../autobyteus-ts/docs/terminal_tools.md#run_bash)). The
agent's `BackgroundProcessManager` (autobyteus-ts) is their one owner: start,
end (exit code, signal, or an unknown end) and whether the end was reported.

- **Publication.** `AutoByteusAgentRunBackend` subscribes to its manager
  (`autobyteus-background-task-reporter.ts`) and publishes every start and end
  as `BACKGROUND_TASK_UPDATED` (`taskId` = the pid, `kind: shell`, status
  `running`, then `completed` for exit code 0, `failed` for another exit code or
  an unknown end, `stopped` for a signal). An exit code is the `exitCode` field,
  not summary text (`summary` stays `null`); a signal or an error end has
  `summary` `signal X` / the error. Once the backend begins to end the run
  (`markRunEnding()`, before it stops the run's commands), every end without an
  exit code is the run's end: `stopped` with `end_reason: run_ended`; the agent's
  own `kill <pid>` has no reason. Its `backgroundTaskInspection` is
  `event-stream`, so the Background Tasks panel
  shows the rows, and `runningBackgroundTaskCount` counts it while it runs, so a
  delegated copy is not idle-shut-down meanwhile (see
  [Agent Team Execution](./agent_team_execution.md)).
- **Capability.** `AgentRunBackend.backgroundTaskNotices` is `platform` for the
  native backend (`takeUnreportedEnds()`, `listRunning()`, both answered by the
  manager) and `unsupported` for every other runtime. `AgentRun` exposes it as
  `backgroundTaskNoticesSupported`, `takeUnreportedBackgroundTaskEnds()` and
  `listRunningBackgroundTasks()`; the notice service depends on `AgentRun`
  only.
- **Delivery** (`background-task-notices/`, `BackgroundTaskNoticeService`). An
  end schedules a flush. A busy run waits for its turn to end; an idle run
  waits a 2 s settle period so near-simultaneous ends arrive together; the
  flush takes every unreported end and posts one SYSTEM notice
  (`system.background_task_notifier`, `[Platform notice — background tasks
  finished]`: per task its pid, command, how it ended, duration, output file
  and last lines, then the tasks still running). Posted to an idle native run
  it starts a turn. If an external input arrives first, the notice rides on it
  as its preface. Once forwarded, the run's `SYSTEM_TASK_NOTIFICATION` is
  published and memory records it; the journal shows `Notice:`.
- **Each end is reported once.** An end that happened while the agent's own
  `run_bash` call ran is reported in that call's result
  (`backgroundTasksEnded`) and is never in a notice. A notice that is not
  delivered (failed, not accepted, preface returned) keeps its ends for the
  next one; a cancelled one or a released run drops them. Ends of commands the
  platform stopped (run end, app quit) are never reported.
- **Run end.** Terminate, delete, Task DONE/CANCELLED release, root stop and
  idle shutdown end the native agent; its `BackgroundProcessCleanupStep` stops
  the run's commands through the host scope and removes their output files.
  Stop (interrupt) leaves background tasks running; their notices still
  arrive. An update or restart stops the commands at the app's graceful stop.
  After an unexpected stop (crash, forced quit, power loss) they may keep
  running, no longer tracked: nothing stops them at the next start. Either
  way the restart reminder tells the run ([Restart Resume](restart_resume.md)).

### A run's status carries its running background tasks

autobyteus-448 part 2 (REQ-006, DEC-004). `runningBackgroundTaskCount(inspection)`
(`agent-execution/domain/agent-background-task-count.ts`) is the one derivation of
how many background tasks a run has running: an `event-stream` view (AutoByteus,
Claude, Antigravity) counts its `current()` tasks that are `running`; a `snapshot`
view (Codex) and an `unsupported` one (ACP) count 0. The backend has no other
answer to it (`AgentRunBackend.hasRunningBackgroundTasks()` is gone): the idle
quiet check and `AgentRun.hasRunningBackgroundTasks()` (the restart recorder) use it.

`AgentRun` sets `AgentTurnLifecycleState.backgroundTasksRunning` from it at the
start of each source batch (inside the dispatch queue, so the count is read when the
batch runs) and before each `getStatusSnapshot()`. `buildAgentStatusPayload` requires
the count, so every `AGENT_STATUS` carries `background_tasks_running` (a positive
safe integer, else 0). A `BACKGROUND_TASK_UPDATED` already gets a status event
before it, so a task's start or end republishes the status with the new count; no
separate republish exists. An offline run, a command overlay (`initializing`,
`error`) and a stored run's status carry 0.

The count travels on every status route: the agent stream's `AGENT_STATUS`; the
collaboration presentation `AGENT_STATUS` and the Org view's `agent_statuses`
(`background_tasks_running`); the Team stream's `AGENT_STATUS` and
`TeamAgentStatusDto`; a paired agent's status frame and the peer summary statuses
(`backgroundTasksRunning`); and `/ws/run-status`, whose agent entries carry their own
count and whose run state carries the sum over the run's own agents
(`RunStatusService`, never a client). The web shows an idle agent with a count above
0 as "Background task running" / "N background tasks running" with the active dot;
the Stop button and the input read the status word only, so messages are delivered
at once (AC-006).

### Read-only Codex background-task inspection

`agentBackgroundTaskView(agentRunId)` inspects an already published, active run.
The resolver uses map-only `peekPublishedRun`, then checks the exact same run
instance and activity again after the read. It does not use lifecycle-pruning
getters, restore/start a run, send input, or trigger cleanup. Inactive or replaced
runs return unavailable. This lookup matters for local Agent, Team and Org
members: use the concrete selected `agentRunId`, not a guessed root identity.

Codex reads its provider-tracked shell work that continues beyond a turn;
foreground command Activity is not a background inventory. Turn completion
alone is not command completion. Rows carry opaque task identity, a safe shell
label, time, and confirmed running/completed/failed/stopped state where known.
A lost command without terminal evidence is unknown. Raw arguments,
environment, output and logs are excluded; `command` is null. Retained terminal
observations are bounded to 100 per live thread; live/unknown rows are not
removed to satisfy that terminal-history bound. This is runtime observation,
not persistent history or an OS-wide process list.

The selected expanded Background Tasks panel performs a network-only read on
entry/re-entry and refreshes snapshot views two seconds after a read completes.
Selection/node-binding generation checks and cancellation reject stale responses.
Reload re-reads the live runtime without another model turn. Unsupported,
inactive, failed or incomplete inspection is distinct from an empty successful
snapshot. The panel retains last-known rows only for the same selection and
labels their running count unconfirmed until recovery. No process stop button,
new kill authority, idle timer change or change to the running background task
count is introduced (a `snapshot` view counts 0, see below). Claude/Antigravity continue through their existing event-stream
view and `BACKGROUND_TASK_UPDATED` behavior.

An event-stream run answers the view with its current tasks (autobyteus-473):
the `event-stream` inspection's `current()` lists the tasks its runtime knows
now, and `AgentBackgroundTaskEventStream.tasks` carries them
(`AgentBackgroundTask`: `taskId`, `kind`, `description`, `command`, `status`,
`summary`, `endReason`, `exitCode`, `startedAt`). A viewer that opens the run, or reloads, after a task
started therefore sees it at once; later changes still arrive as
`BACKGROUND_TASK_UPDATED`. Claude lists its registry's view (running and ended
tasks until the process ends), AutoByteus its `BackgroundProcessManager.list()`
(none while the run has no manager), Antigravity its monitor's tasks (running
and ended, each as its latest snapshot with its exit code or `run_ended`, for the
life of the run; autobyteus-517). The web client seeds its store from the answer:
an unknown task is added, a running one takes an end the answer shows, and an
ended one is never replaced, so an older answer cannot undo a newer event.

### Native command scope at application shutdown

Studio and standalone hosts own `NativeCommandShutdown`, passing its scope into
native execution independently of individual agent lifetimes. The early close
hook drains tracked native work; final close collects unconfirmed outcomes and
still attempts the remaining host cleanup. Processes a run's commands detached
from tracking (while still in their command's process group) and any work whose
run-end stop was not confirmed therefore remain covered at backend
restart/application quit. A native run's own commands are stopped earlier, at its run end (see
[Native background task notices](#native-background-task-notices)). See
[Terminal Tools](../../../autobyteus-ts/docs/terminal_tools.md#owned-command-lifetime-and-host-shutdown)
for retained anchors, bounded collective drain and ownership checks. Existing
provider shutdown owners remain authoritative for non-native runtimes.

Image context files are sent inline as image content blocks. The Codex and
Claude paths share `agent-execution/shared/context-image-source.ts`. Local
files are read and base64-encoded (at most 20 MB); http(s) URLs and data URLs
pass through. An unreadable image becomes a visible text note, not a failure.
Non-image context files keep the "Reference files" path section.
Antigravity is the exception: its input is text-only, so it lists local image
paths under an explicit "Attached images" heading and the agent opens them
with its native `view_file` tool (see
[Antigravity CLI Runtime](antigravity_cli_runtime.md#user-input-and-context-files)).

For token accounting, each Claude process open resolves the selected model
value to one raw id through that session's supported-model metadata. Terminal
result `modelUsage` is reconciled by the server token-usage fold per session and
raw model; auxiliary-model usage is not charged to the selected-model meter.
The meter reports an AutoByteus-configured API-equivalent estimate, not the
Claude subscription's actual charge. See [Token Usage](token_usage.md) for
checkpoint, cache-write approximation, and migration details.
Context readings do not come from the result: every main-loop model call is
reported live from the stream's `message_start`/`message_delta` usage with the
SDK's own `getContextUsage()` reading (tokens in context, window and
auto-compaction threshold), and the result only reconciles what per-call data
cannot see, such as the SDK's own compaction calls.

Claude interrupt is owned by the session, not by WebSocket, GraphQL, or
frontend button state, and it ends only the current turn. The process, the
conversation, and running background tasks stay alive.
1. The session clears and flushes pending tool approvals.
2. Input still waiting for the process to open or for an image read is
   cancelled locally without an SDK call.
3. Unless no input of the turn was ever sent and no CLI turn is open, the
   session calls `Query.interrupt({ cancelQueued: true })`. The CLI advertises
   this with the `interrupt_cancel_queued_v1` capability; the SDK d.ts omits the
   parameter, so the call is isolated in `ClaudeSdkStreamingSession`. That
   atomically cancels messages the CLI has queued and aborts the running turn.
4. The turn settles by the tracker's uuid accounting:
   - `TURN_INTERRUPTED` when anything was cancelled or aborted;
   - `TURN_COMPLETED` when the Stop arrived before the CLI read the input.

Background completions that `cancelQueued` may have dequeued are announced in
the interrupted turn and carried into the next input as a system note. Active
terminate settles an active turn as `TURN_INTERRUPTED`, closes the process, and
only then does the manager emit `SESSION_TERMINATED`. The first process open
uses SDK `sessionId` with the UUID reserved before the first input; every later
open (after an exit or a restore) uses `resume`. A provider-reported session id
that conflicts with that UUID is fatal for the process. Re-verify the
`cancelQueued` contract after Claude CLI or Agent SDK bumps with the gated live
check in `claude-sdk-client.integration.test.ts` (`RUN_CLAUDE_E2E=1` with the
test vault's Anthropic key, PATH and bundled CLIs; it runs on a throwaway `HOME`
and `CLAUDE_CONFIG_DIR` with the test-only loopback provider, never the operator’s login,
autobyteus-685).

Native AutoByteus runs expose the same user-facing interrupt contract through
the `autobyteus-ts` runtime. `AgentRun.interrupt(...)` delegates to
`AgentRuntime.interrupt(...)`, which targets only the active `AgentTurn` and
leaves the worker/runtime alive for a later follow-up. The native runner passes
the active turn's `AbortSignal` through LLM, MCP, tool, and terminal execution
boundaries where supported, records already committed memory facts plus an
operation-boundary note, and rejects stale approvals/results after the turn
input box is closed. Interrupted-turn memory projection removes unsafe partial
native tool-call protocol from future provider prompts while retaining accepted
user input, interrupted streamed assistant text/reasoning, and completed
tool-result facts. This is distinct from `stop()`, which remains terminal
runtime shutdown and runs cleanup.

A non-interrupt native turn failure is also operation-scoped when memory repair
can complete. `AgentTurnRunner` terminalizes unmatched native calls through the
memory-owned protocol-safety boundary, publishes the error as the end of its turn
(effect `terminal`), settles the turn as recovered, and lets the still-live worker
return to idle for a later message. The run shows it as any failed turn
(`TURN_FAILED`, status `error`); it does not stay `running`. A missing persisted
result is represented as one matching raw
and working-context tool error, never fabricated success. If repair/persistence
itself fails, the turn remains terminally errored. This recovery rule does not
add a universal timeout to unrelated native tools.

Claude Agent SDK and Codex App Server expose in-scope effective backend agent
tools through the unified Agent Tools MCP route, not through runtime-owned
duplicated tool projections. The enabled set includes selected server-owned
tool families and selected configured MCP-origin registry tools. A valid team
context automatically unions `get_handoff_rules`, `send_message_to`, and
`delegate_task` into that effective set even when the agent definition omitted
them; configured duplicate names are deduplicated. Other tools remain explicitly
configured and availability-gated. When at least one effective and available tool is enabled,
the runtime materializer creates a live `autobyteus_agent_tools` descriptor:

- Codex passes it only as thread-scoped
  `config.mcp_servers.autobyteus_agent_tools` to `thread/start` /
  `thread/resume`.
- Claude passes it only through SDK `mcpServers` and pre-approves generated
  provider wire names such as
  `mcp__autobyteus_agent_tools__generate_image` in `allowedTools`.

The old migrated Codex `dynamicTools` builders and old Claude local MCP server
builders for browser, media, task delegation, `send_message_to`, and
`publish_artifacts` are removed and must not be restored as compatibility
fallbacks. Generic Codex dynamic-tool infrastructure remains valid for unrelated
custom dynamic tools.
Raw external MCP server configs are likewise not copied directly into Codex or
Claude provider-native MCP config for configured MCP-origin tools; the
registered tool name is exposed through `autobyteus_agent_tools`, and execution
delegates through the shared registry/MCP proxy owner.

Runtime converters must canonicalize all Agent Tools MCP provider identities
before emitting application-facing events. Provider/server-qualified names such
as `autobyteus_agent_tools` and
`mcp__autobyteus_agent_tools__delegate_task` normalize to canonical tool names
such as `delegate_task`; internal run-session IDs and provider configuration
details are not projected into events, run history, or memory traces.

Source-confirmed MCP terminal result lanes use the general MCP effective-result
projector before Activity, run history, and memory traces consume the result.
Codex proves source eligibility from MCP item families or raw
`mcp__server__tool` wire names; Claude proves it from raw MCP wire names or
explicit provider MCP markers. The projector is intentionally not a value-only
global unwrapping rule: non-MCP/source-unknown results that merely look like an
MCP envelope stay unchanged.

For successful source-confirmed MCP envelopes, application-facing
`TOOL_EXECUTION_SUCCEEDED.payload.result` is the effective result, not the raw
protocol envelope. Projection prefers non-null `structuredContent`, parses a
single JSON text block or returns single plain text, joins multiple text blocks
with `\n\n`, projects mixed/rich content as sanitized `{ items: [...] }`, and
projects empty content to `null`. Top-level MCP protocol fields such as
`content`, `structuredContent`, `_meta`, and `isError` must not appear in normal
successful Activity results. If a source-confirmed MCP envelope has
`isError: true`, converters emit `TOOL_EXECUTION_FAILED` with a deterministic
`error` and no successful `result`. Browser, media, task-delegation,
communication, published-artifact, and configured MCP proxy services continue to
own their family-specific execution semantics; the projector only translates
MCP protocol result envelopes into application-facing result/error payloads.

Family-specific execution ownership stays below the Agent Tools MCP adapter:

- `send_message_to` still runs through the shared
  `src/agent-communication` dispatcher, so `recipient_address` stays a
  team-context route and `target_agent_run_id` is the exact run-ID route
  (same-root targets go through the root and may wake a shut-down delegated
  child; other targets must be active).
- Browser tools use the shared browser service and normalize successful results
  into the standard browser result object before terminal lifecycle events are
  emitted.
- Media tools return the canonical `{ file_path }` result shape so generated
  media files continue to project as generated-output file changes. The
  server-owned `generate_image` capability applies its own validated
  10,000-3,600,000 ms operation deadline (saved
  `MEDIA_OPERATION_TIMEOUT_MS`, default 300,000 ms), propagates supported
  cancellation, stages bytes under a revocable publication lease, and suppresses
  late provider/download publication. This is media-service policy, not a
  runtime-wide tool deadline; other media operations retain their existing
  duration semantics.
- Task-delegation tools call `TaskDelegationToolService` with the current
  `MemberTeamContext` and inherit the canonical ready-to-run/no-dependencies
  guidance from the shared manifest/schema. AutoByteus native execution
  round-trips that context through `initialCustomData.teamContext`; the payload
  must preserve typed `agent` / `agent_team` member rows, team-definition ids,
  and ingress/coordinator identity so local AutoByteus `delegate_task` calls can
  resolve the same team targets advertised in server prompts. When these tools
  are reached through Agent Tools MCP, the MCP route still returns standard text
  content, but source-confirmed Codex and Claude lifecycle conversion projects
  successful task results back to the parsed task-domain object.
- `publish_artifacts` calls the published-artifact publication service for the
  active owning run and continues to drive published-artifact projection/events.
- Configured MCP-origin tools use their registered AutoByteus names, including
  any configured prefix. Their raw MCP result fields (`content`, `isError`,
  `structuredContent`, `_meta`) remain protocol-boundary data at the MCP route /
  provider boundary; source-confirmed Codex and Claude lifecycle events project
  those envelopes to effective results or failed tool events before user-facing
  Activity/history/memory surfaces consume them.

Non-MCP tools and source-unknown provider result lanes stay unchanged;
converters must not rewrite unrelated traffic just because a result value is
envelope-shaped.

The frontend consumes both normalized lanes through a shared Activity projection owner: eligible segment starts provide immediate Activity visibility, while lifecycle events update the same invocation through execution and terminal states. The external raw-trace recorder treats lifecycle events, not display-only segments, as durable tool-call/tool-result trace authority. This keeps transcript rendering, Activity argument rendering, run history, and memory traces runtime-neutral without requiring UI code to parse raw provider payloads.
