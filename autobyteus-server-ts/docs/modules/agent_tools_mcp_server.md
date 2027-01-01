# Agent Tools MCP Server

## Scope

The AutoByteus Agent Tools MCP Server exposes selected server-owned agent tools
and selected configured MCP-origin registry tools to external runtimes through a
session-scoped Streamable HTTP MCP endpoint. It is a server-hosted tool surface
for runtimes that cannot call in-process AutoByteus tool wrappers directly.
Claude Agent SDK and Codex App Server are the first production runtime
materializers: configured Claude runs consume this endpoint through the SDK
`mcpServers` query option, and configured Codex runs consume it through
thread-scoped app-server `config.mcp_servers`.
AGY runs also receive the run-scoped descriptor in their own durable capsule
MCP configuration; see [Antigravity CLI Runtime](./antigravity_cli_runtime.md).
Grok Build runs receive it as an HTTP `mcpServers` entry on ACP
new, load and resume. The host tracks the next successful `tools/list`
answer per session, including an empty list. Invalid requests never
count. Closing a session drops the pending read. The run launcher, not
the tool server, sets the time limit. See
[Grok Build Runtime](./grok_build_runtime.md).
DeepSeek Harness runs receive the same entry on `session/new`/`session/resume`;
dsh connects it while opening the session, so there is no readiness wait; see
[DeepSeek Harness Runtime](./deepseek_harness_runtime.md).

This module is distinct from both [MCP Server Management](./mcp_server_management.md)
and the [General MCP Gateway](./mcp_gateway.md): MCP Server Management consumes
and registers external MCP servers as AutoByteus tools. The Agent Tools MCP
Server then exposes the agent-definition-selected registered tool names outward
to an MCP client through one runtime-scoped `autobyteus_agent_tools` descriptor.
It does not directly materialize raw external MCP server configs into Codex or
Claude provider-specific config. The General MCP Gateway, by contrast, is the
stable `/mcp/gateway` endpoint for external MCP clients and exposes only current
registered `ToolOrigin.MCP` tools, not AutoByteus internal run tools.

## TS Source

- `src/agent-tools/mcp`
- `src/agent-tools/mcp/providers`
- process host in `src/agent-tools/mcp/agent-tools-mcp-host.ts`
- session authority contract and implementation in
  `src/agent-tools/mcp/agent-tool-mcp-session-authority.ts` and
  `src/agent-tools/mcp/scoped-agent-tool-mcp-session-authority.ts`
- Claude runtime materializer in
  `src/agent-execution/backends/claude/agent-tools-mcp`
- Codex runtime materializer in
  `src/agent-execution/backends/codex/agent-tools-mcp`
- dedicated loopback listener in
  `src/agent-tools/mcp/agent-tools-mcp-local-server.ts`
- published-run finalization path in:
  - `src/agent-execution/services/agent-run-manager.ts`
  - `src/agent-team-execution/backends/mixed/members/mixed-agent-member-handle.ts`

## Process-Local Endpoint

Generated runtime descriptors use the reserved MCP server name
`autobyteus_agent_tools` and the Streamable HTTP transport:

```text
/mcp/agent-tools/:sessionId
```

`AgentToolsMcpHost` owns one dedicated Fastify listener for both run execution
profiles (General and Application) of the process's one run manager. The listener binds only to
`127.0.0.1` on an ephemeral port and registers only the Agent Tools MCP route,
its logging policy, and its route-parameter limit. It is not registered on the
Studio or standalone application's main Fastify instance, does not derive its
address from the public/main server base URL, and is independent of the
external `/mcp/gateway` route.

The endpoint handles the MCP Streamable HTTP methods:

- `POST` for JSON-RPC requests, notifications, and client responses.
- `GET` for the session's held server-to-client SSE stream (see
  [Live Tool List](#live-tool-list)). It requires `Accept: text/event-stream`
  (`406` otherwise), opens with an `: open` comment, sends a `: keepalive`
  comment every 15 seconds, and is ended when the run-session is deactivated or
  the host closes. Every client gets the same held stream; there is no
  per-client transport header.
- `OPTIONS` for local preflight handling.
- `DELETE` currently returns `405 Method Not Allowed`; AutoByteus published-run
  lifecycle remains the owner of run-session deactivation.

Every request is admitted before method handling or session lookup. Admission
requires the raw TCP client address to be loopback, the `Host` header to be
`localhost` or a loopback address, and any supplied `Origin` to be HTTP(S) on a
current loopback host. A failed local-admission check returns `403`; an admitted
request for an inactive run-session ID returns the redacted `404
session_unavailable`. No bearer token or Agent Tools authorization header is
used. The route supports the negotiated MCP protocol versions recognized by
the route dispatcher.

## Session And Descriptor Ownership

`AgentToolsMcpHost` owns the process-local registry, catalog, executor,
dispatcher, route dependencies, and `AgentToolMcpSessionAuthorityFactory`.
Every execution family begins a named authority assembly. The assembly is
completed only after the family's exact publication capability and readiness
assertion exist; aborting construction closes any partially assembled ledger.
The completed `ScopedAgentToolMcpSessionAuthority` is the only run-session
activation boundary exposed to provider factories and the only owner allowed
to deactivate that scope's sessions.

The authority delegates descriptor creation to `AgentToolMcpSessionService`.
Each active-run descriptor includes:

- `name: "autobyteus_agent_tools"`
- `transport: "streamable_http"`
- `serverUrl`
- `enabledTools`

The run-session ID is deterministic routing identity, not a secret. It is
`agtrun_` plus the base64url SHA-256 digest of the normalized `AgentRun.runId`.
The registry permits exactly one active entry for that derived ID and stores the
current owner/sender identity, runtime exposure, tool routes, configured MCP
source snapshots, execution context/capabilities, creation time, and optional
execution observer. Those live values are activation-only and are never
persisted.

Every external run gets an active session, even when its agent selects no
Agent Tools tools: an empty `enabledTools` list is a valid record, so a tool
added to the definition later is reachable without a restart. Activation fails
rather than replacing a current entry; the run's exposure is changed only
through `replaceForRun` (below). Authoritative
published-run termination deactivates the exact run-session as part of
`AgentRunResourceManager.release`; scope close is the fallback that removes any
remaining owned sessions, and host close clears the process registry. Within a
live process, stopping and later restoring the same run reactivates the same
route ID with fresh current execution context while the host-owned listener
address stays stable. A process restart creates a new listener address and an
empty registry, so restored or newly started runtimes materialize the current
descriptor during provider bootstrap/session setup. No Agent Tools session,
token, listener address, or descriptor is persisted.

## Live Tool List

The run-session authority (and its scoped form, for the sessions it owns) also
offers:

- `replaceForRun({ runId, runtimeExposure })`: the session service re-resolves
  the exposure through the catalog as activation does, the registry replaces the
  session record as one new frozen object (a request reads the old exposure or
  the new one, never a mix), and `AgentToolsMcpSessionStreams` sends
  `notifications/tools/list_changed` on the session's open GET streams. It
  returns the current descriptor.
- `describeForRun(runId)`: the current descriptor; it throws for a run without
  a session.

Removal is enforced at once on every runtime: from the next request on,
`tools/list` no longer lists a removed tool and `tools/call` refuses it with
"Tool is not enabled for this session". `initialize` advertises
`tools.listChanged: true`. Only sessions with the platform `request_user_action`
tool (`runtimeExposure.requestUserActionEnabled`) also receive `instructions`
to use it instead of asking the user in a reply.
Only `AgentToolsMcpSessionStreams` writes to the held
streams; the dispatcher does not. Which runtime re-lists on the notification and
which needs its session reopened is described in
[Tool List Updates](./tool_list_updates.md).

## Published-Run Finalization

`AgentRunManager.prepareAgentRunTermination(expectedRun)` is the single
published-run reversible prepare and committed-finalization boundary. Direct
Agent stop, Mixed Team-member stop, and `stopAllAgentRuns()` all use it. A
cancelled preparation or committed `accepted: false` result leaves the current
run, its run-session, and its attached resources active so the operation can be
retried. An accepted finish does not return success until the exact run is
inactive, `AgentRunActivationRegistry.removeIfCurrent(...)` removes that same
object, and resource release has deactivated the run-session and detached the
file-change, artifact-relay, and memory observers. The same release also starts
closing the external MCP server instances (stdio processes, HTTP sessions) that
the run's tool calls opened; that close runs in the background and is not
awaited (see [MCP Server Management](./mcp_server_management.md#server-instance-lifetime)).

`MixedAgentMemberHandle` delegates to that manager boundary and disposes its
local handle only after accepted managed finish. It does not own a second Agent
Tools cleanup path. Identity mismatch, cleanup failure, or an accepted finish
that leaves the run active is terminal for that committed attempt and cannot be
reported as successful Team stop.

## Runtime Materialization

Claude Agent SDK materialization is programmatic and provider-session scoped.
The Claude session activates the run-session once (on first tooling setup, or
when the run's tools are first read) and then reads the current descriptor with
`describeForRun` on every use, because the descriptor can change during the
run. Every process generation passes the materialized SDK config under the
reserved server name, even with an empty tool list:

```ts
{
  autobyteus_agent_tools: {
    type: "http",
    url: descriptor.serverUrl,
    alwaysLoad: true,
  },
}
```

Agent Tools are not listed in Claude's `allowedTools` (only `Skill` is), because
the list can change during the run. Instead the tool-use coordinator allows,
without asking, a tool that is in the run's **current** descriptor's
`enabledTools`, matched by its canonical name or its provider wire name such as
`mcp__autobyteus_agent_tools__generate_image` (reason `agent_tools_enabled`).
Any other tool goes through the existing approval path. Restored or newly
created Claude sessions reactivate current context instead of persisting or
refreshing descriptor credentials.

Codex App Server materialization occurs during run bootstrap and uses the app
server thread protocol. For every Codex standalone or team-member run,
`CodexThreadBootstrapper` activates the run-session and passes only a
thread-scoped config object into `thread/start` and `thread/resume` (and the
reopen of [Tool List Updates](./tool_list_updates.md)):

```ts
{
  mcp_servers: {
    autobyteus_agent_tools: {
      url: descriptor.serverUrl,
      enabled_tools: descriptor.enabledTools,
      startup_timeout_sec: 5,
    },
  },
}
```

Codex must not materialize this descriptor through shared process-wide launch
flags, `CODEX_APP_SERVER_ARGS*`, trusted
`.codex/config.toml`, or any other durable project file. With no supported tool
enabled the config is still passed, with `enabled_tools: []`; Codex 0.165.0
accepts it and reports the server ready (gated e2e
`tests/e2e/runtime/codex-runtime/codex-agent-tools-empty-list.e2e.test.ts`).

## Configured Tool Boundary

Local admission plus the active server-side run-session is the execution
boundary. `AgentToolMcpCatalog` derives
the enabled MCP tool list from the agent's configured AutoByteus tool exposure,
the server-supported MCP adapters, and the shared tool registry. It snapshots one
source-aware route per enabled wire tool name into the session, either a
`static_adapter` route for a server-owned adapter or a `configured_mcp_tool`
route for a selected registry tool.

Registry definitions with `ToolOrigin.MCP` and `metadata.mcp_server_id` are
eligible only when the registered tool name is selected by the agent definition.
Name-overlap behavior is adapter-policy driven: protected first-party
platform/control adapters such as `send_message_to`, `get_handoff_rules` and
the Project/Task tools reserve their names and block configured MCP collisions, while browser static adapters prefer the
selected configured MCP-origin route. That lets a Docker/remote BrowserServer
MCP tool such as `open_tab` route through its configured MCP source even though
an embedded Electron browser adapter with the same name exists in code. The
session route table also prevents duplicate `tools/list` definitions and makes
`tools/call` use the same source selected during exposure. A client-side
`enabled_tools` field in a runtime config is only a narrowing/materialization
convenience; editing it cannot grant access to tools that the session did not
enable.

`tools/list` returns only tools enabled for the resolved session, and
`tools/call` rejects unknown or unconfigured tools before reaching any executor.
Stale configured MCP snapshots fail closed if the current registry definition is
missing, no longer MCP-origin, or no longer belongs to the same MCP server id.

## JSON-RPC Methods

The v1 endpoint handles:

- `initialize`
- notifications such as `notifications/initialized` with `202 Accepted`
- `tools/list`
- `tools/call`
- `resources/list` with an empty resource list
- `resources/templates/list` with an empty template list
- `ping`

Malformed JSON, invalid JSON-RPC envelopes, unsupported protocol versions, bad
content negotiation, failed local admission, and unavailable sessions fail
before tool execution.

The supported MCP protocol versions are `2025-03-26`, `2025-06-18`, and
`2025-11-25`. For `2025-03-26`, `tools/list` omits `outputSchema`. For the two
later revisions, operation-owned Zod result contracts are projected as legal
object-root output schemas. When an output schema is advertised, the tool call
returns matching object `structuredContent`; its MCP text item is JSON for that
exact same object.

## Supported Tool Families

`AgentToolMcpCatalog` is adapter-backed for server-owned tool families and
registry-backed for configured MCP-origin tools. Each server-owned adapter
supplies the MCP tool definition, availability gate, and execution delegate for
one canonical AutoByteus tool name. The default adapter set
(`buildDefaultAgentToolMcpAdapterProviders` in
`src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.ts`) covers:

- `send_message_to` and `get_handoff_rules` from `src/agent-tools/agent-communication`
- `request_user_action` from `src/agent-tools/user-action`
- browser tools from `src/agent-tools/browser`
- media tools from `src/agent-tools/media`
- `delegate_task` from `src/agent-tools/task-delegation`
- `publish_artifacts` from `src/agent-tools/published-artifacts`
- `list_available_agents`, `list_peer_nodes` and `list_running_agents` from `src/agent-tools/agent-discovery`
- `list_available_agent_runtimes` and `switch_agent_runtime_account` from `src/agent-tools/agent-runtimes`
- `propose_runtime_and_model` (the Model Router's answer for starts and switches) from `src/agent-tools/model-routing`
- `list_projects`, `list_project_tasks`, `search_project_tasks`, `get_project_task`, `create_project`, `update_project`,
  `create_task`, `update_task` from
  `src/agent-tools/project-tasks`
- `search_memory` from `src/agent-tools/memory` (see [memory_search.md](./memory_search.md))
- `start_evaluation_instance` and `stop_evaluation_instance` from `src/agent-tools/evaluation-instances` (see
  [evaluation_instances.md](./evaluation_instances.md))

The catalog filters by the session's resolved effective tool names. That set is
the configured Agent tool set, plus the automatic Team collaboration trio when a
valid `MemberTeamContext` exists, plus `search_memory` for every session.
`request_user_action` and its `initialize` instructions require both selection
(by the agent or its Team) and a user chat (a member execution context and no
application execution context). A supported tool outside that effective set is
absent from `tools/list` and rejected by `tools/call`.

Configured MCP-origin tools are resolved from the shared `defaultToolRegistry`
rather than by re-reading persisted MCP config in provider runtime code. The
provider-facing tool name is the registered AutoByteus tool name, including any
configured `toolNamePrefix` such as `db_query`. Execution creates the registry
tool and delegates through the existing `GenericMcpTool` / MCP proxy path, so
remote tool-name mapping, transport ownership, connection reuse, and cleanup
remain with MCP Server Management and `autobyteus-ts`. A configured tool call
that fails, because the tool throws (for example `HTTP 401 Unauthorized: Error
POSTing to endpoint: …` after a revoked token) or because the tool is no longer
available for the session at call time, is answered with a tool result:
`isError: true` and one text item with the failure message, the same text the
native runtime shows. It is not a JSON-RPC `Internal error`
(`ConfiguredMcpRegistryToolAdapter`). The message carries no token or header
value. Text that a remote server puts in its own response body is passed on as
it is.

Family-specific behavior remains owned by the existing family services and
manifests:

- `send_message_to` delegates to the shared `SendMessageToDispatcher`.
  `recipient_address` requires an active `MemberTeamContext` and one canonical
  absolute non-root `/...` logical Agent-or-AgentTeam address;
  `target_agent_run_id` is an exact run-ID selector: same-root targets go
  through the root (waking a shut-down delegated child), other targets must be
  active.
- `get_handoff_rules` delegates to the shared read-only service, takes no
  arguments, and is available only when the sender has active member
  collaboration context. It returns only ordered `{ when, recipient_address }`
  entries for that Agent's outgoing compiled handoffs.
- Embedded Electron browser static adapters reuse the browser manifest,
  parameter schemas, serialization, and `BrowserToolService`. They are available
  only when `BrowserToolService.isBrowserSupported()` is true, which currently
  means the desktop-started server received Browser bridge environment
  variables at startup. Configured MCP-origin browser tools, such as
  BrowserServer MCP tools on Docker/remote nodes, are not gated by
  `BrowserToolService`; they route as configured MCP tools through the registry
  and MCP proxy path.
- Media tools reuse the media manifest, parsers, media-local path policy, and
  `MediaGenerationService`. The MCP session execution context supplies the run
  workspace root, run id, and sender identity used by media execution.
- `delegate_task` reuses the task-delegation manifest and
  `TaskDelegationToolService`. It is available only for sessions with an active
  `MemberTeamContext`. It is the only task-delegation tool; the retired
  `submit_task_result` / `review_task_result` tools are not registered.
- `publish_artifacts` reuses the published-artifact contract and
  `PublishedArtifactPublicationService`. It publishes against the owning active
  run id and uses session execution context as fallback runtime context for
  workspace, memory, and application-scoped publication.

### Project Task Data Tools

`ProjectTaskToolsMcpAdapterProvider` calls the same manifest/parser and
ProjectService/ProjectTaskService/ProjectTaskSearchService as the native tools; business behavior is not
implemented in MCP dispatch. Each canonical name must be explicitly selected;
these adapters require no MemberTeamContext and do not depend on the Projects UI,
which is always available on desktop (there is no visibility flag). An active run-session and normal
local admission are still required. One selected name cannot expose the rest.
All of them use protect_static_adapter collision policy; retired task tools and
category-wide native task exposure are not restored.

- `list_projects({})` → `{projects: [{projectId, name, description, workspaces: [{workspaceRootPath, description}]}]}`
  for all current-node Projects, sorted by name/ID: `workspaces` are the folders the Project is linked to, with
  each link's description. Empty fields are left out. It does not bind/select a Project.
- `list_project_tasks({project_id, status?})` → `{projectId, tasks}`. The explicit
  Project is required; status must be exact TODO, IN_PROGRESS, DONE or CANCELLED (CANCELLED = dropped as not needed).
  Each Task is a short entry `{taskId, title, status, dependsOn, partOf, parts, commentCount,
  assignments | assignmentsUnavailable}`.
- `get_project_task({project_id, task_id})` → one Project Task in full: `{projectId, taskId, title, status,
  description, dependsOn, partOf, parts, comments, contextFiles: [{name, path}], assignments, closedAssignments}`.
  `task_id` is a key (any letter case) or long ID of that Project; another Project's or an unknown Task fails with
  `TASK_NOT_FOUND`. A caller that works on a Task (a task agent, a task team's members, the agents a worker delegated
  to; its copy's current Task) reads only that Task: another fails with `TASK_READ_OUT_OF_SCOPE` and no data; when
  that can't be told (damaged run data) the call fails with `TASK_AGENT_RESOURCES_UNAVAILABLE`. A caller on no Task
  reads any. The provider asks the scope from `session.sender.memberExecutionContext`; the AutoByteus runtime gets
  the tool only as an instance bound to its member. Exposed only when the agent definition lists it.
- `search_project_tasks({project_id, query, limit?})` → `{projectId, tasks: [{taskId, status, partOf, parts, title, match, commentCount}],
  meaningSearch?: {state, note}}`: the Project's best-matching Tasks first, by exact text (title, description or a
  comment) and by meaning (at most `limit`, 1–30, default 10). `taskId` is the Task's key; `partOf` is the parent's
  key, `parts` the parts' keys in key number order; `meaningSearch` is present only when meaning search was not
  (fully) used. See [Project Task Search](./projects.md#project-task-search).
- `create_project({name, description?, workspaces?})` → `{project}`: creates with a
  required nonblank name; `project_id` is rejected as an unsupported argument.
- `update_project({project_id, name?, description?, workspaces?})` → `{project}`:
  patches a known Project, at least one field. Omitted fields persist; blank description clears.
  Workspaces are `[{workspace_path, description?}]`: absolute node-local paths;
  supplied list fully replaces, [] unlinks only, omission preserves. Retained links
  preserve omitted description; blank clears. Canonical duplicates reject the
  entire change. Registration/existence are not required; Save never registers or
  creates folders. Old workspace_id rows are rejected, not translated.
  Result is saved projectId/name/description and workspaceRootPath/description only.
- `create_task` → `{task}`. `{project_id, title, description, context_files?, depends_on?, part_of?}`:
  required nonblank title (no length limit) and description, **omit status** and `task_id` (new TODO with
  the Project's next key).
- `update_task` → `{task}`. `{task_id, title?, description?, status?,
  context_files?, depends_on?, part_of?, add_comment?}` with **no project_id**: the Task ID (a Project
  Task's key in any letter case or its long ID, or a Task with no Project's ID)
  patches title, text, status, dependencies and/or parent of a Project Task, or text
  and status of a Task with no Project (no `projectId` or `title` in the result; a
  `title` for it fails with `TASK_TITLE_INVALID`).
  Unknown IDs fail, never upsert.
  `depends_on` lists same-Project Task references (`[]` clears, omitted keeps);
  an invalid list fails with `TASK_DEPENDENCY_INVALID` and writes nothing.
  `part_of` is one same-Project Task reference, the Task's parent (`""` clears on
  update and is an argument error on create, omitted keeps); one level only, and
  an invalid parent, or `part_of` on a Task with no Project, fails with
  `TASK_PARENT_INVALID` and writes nothing. An `update_task` that sets a parent
  to DONE or CANCELLED sets its TODO and IN_PROGRESS parts the same way, closing
  their task agents too, and lists them in the result's `closedParts`; parts it
  could not close are listed in `partsNotClosed`. `add_comment` appends one
  comment to a Project Task (the description is not changed; blank text or a Task
  with no Project fails with `TASK_COMMENT_INVALID` and writes nothing); the
  result adds no field for it. See [Task comments](projects.md#task-comments). See
  [Task keys, "depends on" and "part of"](projects.md#task-keys-depends-on-and-part-of).
  Null/blank IDs are invalid, not omitted; hidden input keys (including
  `project_id` with `task_id`) fail. Omitted fields/context are preserved
  through a locked current-record patch. Neither task tool is added
  automatically: an agent has them only when its definition selects them.
  `context_files` (array of absolute node-local file paths, Project Tasks only)
  copies each file into the Task's saved context. A patch appends and never
  removes. The app's file types apply, with no size limit, and any invalid entry
  fails the whole call with no change. When files were attached, the result's
  `task` also lists them as `attachedContextFiles: [{name, path}]`. See
  [Projects](projects.md#project-and-task-agent-tools).

Task projections include taskId (a Project Task's key, see
[Task keys](projects.md#task-keys-depends-on-and-part-of)), title/status,
`dependsOn` keys, `partOf` (the parent's key) and, in lists, `parts` keys
for Project Tasks; full list entries add the description and saved context files as
`{name, path}` (`path` only when the bytes are available; missing bytes do not fabricate paths),
not timestamps. Every result follows the [Tool Result Rule](agent_tools.md#tool-result-rule): a field with
no value is absent.
No workspace discovery/registration, Task attachment removal, batch, delegation, automatic
status/linkage/quality assessment or resource-stopping operation is provided.
DONE and CANCELLED are business metadata, not proof of accepted work or execution cleanup.

Known domain errors preserve `{error:{code,message}}`; unexpected execution
errors redact to PROJECT_OPERATION_FAILED. Tool errors set isError:true; text
and structuredContent represent the same JSON object. Native projection is
shared, while inactive-session/unselected-tool/local-admission rejection remains
with the existing host/session boundary. See [Projects](projects.md#project-and-task-agent-tools)
for exact masks/errors, persisted continuity and context-byte ownership.

Server-owned structured-JSON adapters validate their operation result first,
then `toAgentToolsMcpStructuredJsonResult(value)` applies the
[Tool Result Rule](agent_tools.md#tool-result-rule) once, returns that compact JSON in MCP
text and its parse as object `structuredContent`. `send_message_to` exposes
`{accepted,code,message,target_agent_run_id}`: success contains the exact
existing AgentRun receiver, while rejection has no `target_agent_run_id` and
sets `isError:true`. `delegate_task` exposes a strict `anyOf` union:
`{delegated:true,target_kind:"agent",target_agent_run_id,task_id?,launches?,launch_notes?}`,
`{delegated:true,target_kind:"team",target_team_run_id,target_team_coordinator_agent_run_id,task_id?,launches?,launch_notes?}`,
or `{delegated:false,message}` when nothing was started. The last includes
a refused `runtime_model`; schema and protocol errors can still be tool errors.
The nested input (including `members[].settings`), focused `runtime` and `team`
reads, and new starts' `launches` follow the [native contract](agent_tools.md#choosing-the-launch-of-a-delegated-run).
`get_handoff_rules` retains its own `{handoffs}` object. The removed generic
communication-result envelope/mapper is not retained as a compatibility path,
and exact operation codes are not collapsed into provider-specific prose.

Configured MCP-origin tools may also return raw MCP tool results; their
`content`, `isError`, `structuredContent`, and `_meta` fields are preserved for
the provider runtime. This raw envelope behavior is the MCP protocol boundary
and must not be changed by application-facing result projection.

For Codex App Server and Claude Agent SDK, route-backed Agent Tools MCP
lifecycle events are normalized to canonical application-facing tool names such
as `send_message_to`, `open_tab`, `generate_image`, `delegate_task`, and
`publish_artifacts`. Provider/server-qualified names such as
`mcp__autobyteus_agent_tools__generate_image` and `autobyteus_agent_tools`, plus
internal run-session routing details, must not leak into frontend events, run
history, or memory read models. Source-confirmed MCP terminal results also pass through the
general effective-result projector at the runtime lifecycle boundary: successful
MCP `content` / `structuredContent` envelopes become effective app-facing
results, and `isError: true` envelopes become failed tool lifecycle events. That
projection applies after provider event conversion has MCP source evidence and
must not be applied to the Agent Tools MCP JSON-RPC route response itself.

## Adding Future Tool Adapters

Future server-owned tools should be added by pairing one adapter definition with
an executor delegate that calls the existing server-owned service or dispatcher.
Do not reimplement business behavior inside the transport route. New adapters
must remain configuration-gated, define any additional context availability
gates explicitly, and add durable route/session/executor coverage.

## Current Out Of Scope

- production runtime MCP config materializers for Claude Code CLI or
  Antigravity CLI;
- persisted Agent Tools run sessions or descriptors across restored runs;
- remote/non-loopback Agent Tools MCP clients;
- resumable SSE streams (event IDs, `Last-Event-ID` replay) or server push other
  than `notifications/tools/list_changed`;
- exposing every local registry tool through Agent Tools MCP;
- using Agent Tools MCP as the general external `/mcp/gateway`;
- direct provider-native external MCP config materialization for configured MCP
  servers; and
- moving native AutoByteus in-process tools to this HTTP MCP route.

### Delegated runs

The opt-in `get_agent_status`, `get_agent_runtime_model` and `update_agent_runtime_model` adapters
require a bound collaboration member. They share the [native contract](./agent_tools.md#delegated-run-tools),
including the last-delegator check and the explicit permission required to interrupt work. MCP
returns the same object as structured content and JSON text.
