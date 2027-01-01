# Tool List Updates

## Scope

When an agent definition's tools change, its
[Team's tools](./agent_team_definition.md#team-tools) change, or the configured
MCP tools available change (the startup load, a re-discovery, a server enabled,
disabled or deleted; autobyteus-741), every running agent concerned gets its new
tool list, with its conversation kept:

- at once where its runtime can take a new list in a running session
  (AutoByteus, Claude, Antigravity): from the runtime's next model call;
- at its next message otherwise (Codex, Grok): the runtime session is reopened
  inside the next turn-start dispatch.

A removed tool stops working at once on every runtime, because the Agent Tools
MCP endpoint refuses it from the next request on. The agent gets one short
notice of what changed, and the user sees a "Tools updated" notice row in the run.

Two limits:

- A run that an application starts is not updated while it runs: the
  application execution profile composes no tool list updates. The
  application's next run has the new list.
- Claude Code (seen on 2.1.358) keeps a removed MCP tool's definition in its
  model requests while the session's process runs. The agent is told the tool
  is gone, and a call of it is refused.

## TS Source

- `src/tool-list-updates/tool-list-updates.ts` (composition: create, subscribe, close)
- `src/tool-list-updates/services/tool-list-update-service.ts`
- `src/tool-list-updates/services/tool-list-diff.ts`
- `src/tool-list-updates/services/tool-list-update-notice-builder.ts`
- `src/tool-list-updates/providers/seen-tool-names-store.ts`
- `src/agent-definition/services/agent-definition-change-signal.ts`
- `src/mcp-server-management/services/configured-mcp-tool-change-signal.ts`
  (written only by `McpConfigService`)
- `src/agent-execution/domain/agent-run-platform-notices.ts`
- backends: `applyDefinitionTools` / `getToolNames` on each `AgentRunBackend`;
  `src/agent-execution/backends/shared/runtime-session-reopen.ts` (the failed
  dispatch); `src/agent-execution/backends/acp/session/acp-session-launcher.ts`
- A failed message that was not sent, as a run `ERROR`: `src/agent-execution/input/unsent-input-failure-observer.ts`, used by `AgentRunCommandCoordinator` (single runs) and `ConfiguredAgentExecutionHandle.postMessage` (Team members)
- Agent Tools endpoint: `replaceForRun` / `describeForRun` and
  `AgentToolsMcpSessionStreams` (see [Agent Tools MCP Server](./agent_tools_mcp_server.md#live-tool-list))

## Change Signals

Two signals start a pass: `onDefinitionsChanged` for definition changes and
`onAvailableToolsChanged` for a change of what can be given: the configured MCP
tools (see [Configured MCP Tools](#configured-mcp-tools)) or the
[extensions' tools](./extensions.md#tools-and-skills-for-agents) (their agent
kits tell it after every reload, also when nothing in them changed). Both request
the same coalesced pass.

`AgentDefinitionChangeSignal` is one signal for every way an agent definition
can change. It carries no IDs: definitions are read on demand by ID, so the
service re-reads each tracked run's own definition. That covers shared,
team-local, org-owned and application-owned agents alike. Its sources:

- the agent package definition reloader's publisher (in-app saves, file edits
  and Reload; `agent-package-definition-feed-composition.ts`);
- `AgentDefinitionService.updateAgentDefinition` for application-owned agents,
  and `AgentTeamDefinitionService.updateDefinition` for application-owned Teams,
  which have no folder reload;
- `ApplicationPackageCommandService` after a committed import, reload or removal.

## Applying A Change

On each signal `ToolListUpdateService` runs one pass over the tracked runs (a
signal during a pass asks for exactly one more pass). For each run it re-reads
the run's definition (a missing definition leaves the run as it is) and calls
`AgentRun.applyDefinitionTools(definition)`. The backend resolves it with the
member context, so a team member's run also reads its
[Team's tools](./agent_team_definition.md#team-tools) as they are now: a change
of a Team's tools reaches its running members in the same pass, with the same
notice as a change of an agent's own tools. The backend always resolves the
definition against the tools available now, even an unchanged definition (a
configured MCP tool may have come or gone), and returns `{ kind, toolNames }`.
Whether anything changed is decided by the owner of the resolution:
`AgentToolMcpSessionService.replaceForRun` replaces and notifies nothing when
the exposure, the enabled tools and the route table are the same (application
routes compared by identity and `declarationSnapshot.fingerprint`); the native
backend compares the names before and after `Agent.replaceTools`. A run's
applies run one after another.

| Runtime | How it takes the list | Result |
| --- | --- | --- |
| AutoByteus | `Agent.replaceTools`: the next LLM call lists the new tools; a tool whose name stays keeps its existing instance; removed and unused instances are cleaned up | `applied` (`unchanged` when the names are the same) |
| Claude | the Agent Tools session is replaced (the CLI re-lists over its held GET stream); the run context keeps the exposure for later process generations; tools in the current descriptor are allowed without asking | `applied` (`unchanged` when the names are the same) |
| AGY | the Agent Tools session is replaced (AGY re-lists over its held GET stream) | `applied` (`unchanged` when the names are the same) |
| Codex | the session is replaced (removal enforced at once); `reopenPending` is set | `on_next_turn` |
| Grok | the session is replaced (removal enforced at once); `reopenPending` is set | `on_next_turn` |

An unchanged list (a save without tool changes, or a change reverted before the
next turn start) returns `unchanged` and needs no reopen.

## Configured MCP Tools

`McpConfigService` is the only code that changes configured MCP tools in the
tool registry, and it signals every change through its
`ConfiguredMcpToolChangeSignal` (`toolChanges`): an operation that replaces a
server's tools (the startup load `loadAllAndRegister`, a re-discovery, the
re-registration after a move to the vault) runs inside `runReplacement`, which
tells the listeners when it ends, with success or failure; an unregistration
(a server disabled or deleted) calls `notifyChanged`. The signal carries no
data. `createToolListUpdates` subscribes `onAvailableToolsChanged` to it.

The configured MCP tools are **settled** when no declared startup load is
pending and no replacement runs. A new signal is settled. The Studio start path
(`server-runtime.ts`) declares the startup load with
`getMcpConfigService().declareStartupLoad()` right after `buildStudioServer`,
before restart resume and the background task that runs the load; the load
completes it when it ends, also when it fails (a failing config read included).
A host that runs no startup load declares nothing: the in-process E2E host is
settled, and the standalone application host, which registers no configured MCP
tools, passes `NO_CONFIGURED_MCP_TOOL_CHANGES`.

A removal is announced only when it is **confirmed** for the run: the tools are
settled, and the run was re-resolved after the last configured-tool change
(`onAvailableToolsChanged` counts each change at once; each run keeps the count
it read before its last re-resolution). Until then neither the notice nor the
seen record changes, so a run restored before its MCP servers are loaded never
hears that their tools are gone; if the load ends without a tool, the removal is
announced then. Additions are announced at once.

Every run is re-resolved once when it is tracked, before its tracking settles:
a run whose tools were resolved in its preparation, before a change, still gets
them, and its first input waits for that.

## Reopen (Codex, Grok)

A reopen happens only inside a `start_turn` dispatch, with no active turn. An
`append_to_active_turn` is sent on the current session unchanged.

- **Codex** (`CodexThreadManager.reopenThread`): the run's preparation (client,
  lease, skills, thread object) is kept. With a conversation:
  `thread/unsubscribe`, then `thread/resume` of the same thread with the
  rebuilt config. Without one (no rollout yet): `thread/unsubscribe`, then
  `thread/start`; the run takes the new thread ID.
- **Grok** (`AcpAgentRunBackend`): end first, then load. The open session's
  sinks are detached (its exit is not a run failure), the process is ended, and
  `AcpSessionLauncher` loads the same session in a new process into the run's
  `AcpPreparationOwner`, the single holder of the process.

On success the backend recomputes `reopenPending` (a save during the reopen is
not lost). On failure the input is not sent, and there is no notice: the
dispatch fails with `RUNTIME_SESSION_REOPEN_FAILED` and the message "Couldn't
give this run its new tools (<cause>). Send your message again to retry, or stop
and resume the run." The next turn start tries again. A Grok run with a failed
reopen stays active and idle with no runtime session.

A failed message that was **not sent** is otherwise silent on the run's stream,
so one shared rule shows it, `createUnsentInputFailureObserver`
(`agent-execution/input/unsent-input-failure-observer.ts`): a lifecycle
observer that publishes a run `ERROR { code, message }` (no error evidence)
only when no `forwarded` fact came before the `failed` one and the failure is
not derived from the run's own `ERROR` event (`RUN_EVENT_INPUT_FAILURE_CODES`).
A message that was sent and whose turn then failed, or one failed by the run's
own runtime error, is not published again: the run's own `ERROR` already
reached the stream. It is never published through `AgentRun.publishEvent`, so
nothing records it, and it is not replayed. The web shows it through
`handleError` as an error in the conversation.

- A single run: `AgentRunCommandCoordinator.post` composes its input lifecycle
  handling (the command is marked failed with that message) with the shared
  observer, for both the standalone-owned and the direct branch. The observer
  sends the mapped `ERROR` through the run's stream broadcaster
  (`publishToRun`), as the coordinator publishes command status (SR-010).
- A Team member: `ConfiguredAgentExecutionHandle.postMessage` passes the shared
  observer, which publishes to the Team stream through `publishAgentEvent`
  (SR-009).

Stop, then resume, stays the user's manual way to restart a run.

## Notice

What the agent hears is the difference between the names it was last told
about (its seen record) and the names it has, or will have at its next turn
start:

```text
[Platform notice — tools updated]

Your tools changed. Now available: get_project_task. No longer available: open_tab.
```

A run restored after `search_memory` became a platform-given tool hears "Now available:
search_memory." once, when its seen record was written before that.

- An idle run gets it combined into its next external input, through the
  `AgentRunPlatformNotices` (before any skill notice). The input can itself
  be a notice, such as a restart wake.
- A run waiting for a reopen gets it only with a `start_turn` dispatch, the one
  that reopens its runtime.
- A busy run whose runtime took the change at once gets it now through
  `AgentRun.postUserMessage`, as skill notices do. It is offered after every
  apply, whatever the kind, so a removal that a later pass confirms reaches a
  busy run too; a notice already on its way is not sent twice.
- A delivered notice publishes the run's `SYSTEM_TASK_NOTIFICATION`; the web
  shows it as a "Tools updated" notice row (its own light row, autobyteus-585) with "Now available: … No longer
  available: …". A notice not delivered stays pending for the next input, also
  when a Stop or Terminate ended its turn before its text reached the program
  (Antigravity).

## Persisted State

`<memoryDir>/seen_tool_names.json`, shaped `{ "version": 1, "toolNames": [...] }`,
written by `SeenToolNamesStore` with the seen skill versions rules: reads are
tolerant (missing, unreadable or invalid mean "no record"), writes are atomic
and never create or re-create the memory folder (a missing folder is retried
while the run is tracked). It is written for a new run (its current names), when
a notice is delivered, and for a restored run without a record (its current
names, no notice). A restored run whose record differs from its tools hears
what changed with its first input. "No record" means "has seen the current
list", so runs from before this feature get no false notice and need no
migration. Runs without a memory folder keep the record in memory only.

## Lifecycle And Composition

Both hosts (`build-studio-server.ts`, `start-standalone-application-host.ts`)
create it through `compositions/platform-notice-sources.ts`, with the host
definition services' change signal and the host's configured MCP tools (the
Studio: `getMcpConfigService().toolChanges`; the standalone host:
`NO_CONFIGURED_MCP_TOOL_CHANGES`), together with skill and background task
notices, and pass `new AgentRunPlatformNotices([...sources])` (tool list first)
as `platformInputNotices`. Shutdown closes it first (both subscriptions end, no
new passes; it waits for passes and record writes in progress).

The same signal also drives [Skill Update Notices](./skill_update_notices.md):
a skill added to or removed from the definition is set up on the runtime and
announced by that subsystem, with the same coalesced pass. When both changes are
pending, the next input carries both notices in that order, except that a
tool change requiring a reopen still waits for a turn start.

## Ownership Rules

- The service never touches runtime details; it calls
  `AgentRun.applyDefinitionTools` and `getToolNames`. It is the only caller of
  `AgentRun.applyDefinitionTools`.
- Only `McpConfigService` changes configured MCP tools in the registry and
  writes their change signal; `mcp-server-management` knows nothing of tool
  list updates or runs.
- Backends never diff or notify the agent, and publish no notice events: a
  failed reopen is only a failed dispatch.
- Only the session service changes a session's exposure, and only
  `AgentToolsMcpSessionStreams` writes to the held GET streams.
- `AgentRun` knows only the composite port, never the sources.
