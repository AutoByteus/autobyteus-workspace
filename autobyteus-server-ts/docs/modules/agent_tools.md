# Agent Tools

## Scope

Registers and exposes tool groups for agent runtime and APIs.

## TS Source

- `src/agent-tools`
- `src/startup/agent-tool-loader.ts`
- `src/api/graphql/types/tool-management.ts`

## Notes

Tool groups are loaded dynamically and logged per group at startup.

Browser-tool support has two explicit source families:

- embedded Electron runtimes resolve the Browser bridge only from environment
  variables injected at desktop startup; there is no remote runtime browser
  bridge registration or host-browser pairing source
- Docker and remote nodes get browser automation from configured MCP-origin
  tools inside that node/container, such as BrowserServer MCP; if no browser
  MCP tool is configured and selected, those nodes expose no browser tools
- browser tool exposure still stays subject to active source availability, the
  configured agent tool names, and the active runtime/tool projection
- Agent Tools MCP snapshots a source-aware route table per session. Inactive
  embedded browser adapters do not reserve names, browser-tool name overlaps
  prefer the selected configured MCP-origin route, and protected first-party
  platform/control adapters such as `send_message_to` still block configured
  MCP name collisions
- Codex App Server and Claude Agent SDK receive selected embedded-browser or
  configured MCP-origin browser tools through the unified
  `autobyteus_agent_tools` Agent Tools MCP descriptor; the old Codex browser
  `dynamicTools` path and old Claude `autobyteus_browser` MCP server path are
  not retained for these migrated tools

## Tool Result Rule

Every platform tool result, success and refusal, on the native and the MCP
route, follows one rule owned by `autobyteus-ts/src/tools/tool-result-json.ts`
(autobyteus-260):

- a field whose value is `null`, `""`, `[]` or `{}` (after the rule is applied
  inside it) is left out, at any depth; an absent field means "none";
- `false`, `0` and every other value stay; array elements keep their positions;
- the result is compact JSON (no indentation); values pass through their
  `toJSON` first, so a `Date` is its ISO string.

`toToolResultJson(value)` turns a result into text; `omitEmptyToolResultFields(value)`
returns the pruned JSON value for core tools whose runtime renders an object
(the start result of `run_bash` with `run_in_background`). Each family's native tool and MCP provider calls it
after its manifest returns the result object; on MCP,
`toAgentToolsMcpStructuredJsonResult(value)` builds the text copy and
`structuredContent` from the one pruned value. No family keeps its own
serializer; `tests/architecture/others/agent-tool-result-boundaries.test.ts` fails on
any other `JSON.stringify` of a tool result in `src/agent-tools/**`. Configured
third-party MCP tools and application-defined tools pass their results through
unchanged.

## Tool Arguments Written As JSON Text

A model sometimes writes a list or an object argument as JSON text
(`reference_files: "[\"/a.md\"]"`). One rule owned by
`autobyteus-ts/src/tools/tool-argument-json-text.ts` (`jsonTextOfType`,
`valueOrJsonText`) says that text which parses as JSON of the declared type (a list for
a list parameter, a plain object for an object parameter) **is** that list or object;
any other text is left as it is and refused as before. Nothing is split or guessed, and
a string parameter keeps its text. Every surface applies it, so a native agent and the
other runtimes' Agent Tools MCP session accept the same arguments:

- `BaseTool` (`autobyteus-ts`) for every native tool and for configured MCP tools
  (`GenericMcpTool`): its coercion, see `autobyteus-ts/docs/tool_schema_and_configuration.md`
  §4.9. When it refuses the arguments, the model reads one plain message (what each
  parameter must be, a JSON example for a list or object, what was sent, call again),
  not the internal `Error preparing tool …` text.
- The parsers that run before `BaseTool` and are shared with the tool's Agent Tools
  MCP adapter apply the same rule first to their own list and object fields:
  `parseProjectTaskToolInput` (`workspaces`, `context_files`, `depends_on`, every list or
  object parameter the tool declares) and
  `normalizeExplicitAgentCommunicationReferenceFiles` (`send_message_to`'s
  `reference_files`). Text that is not JSON of the field's type reaches the parser's
  existing checks unchanged: `workspaces: ""` is still refused (it must not become `[]`,
  which unlinks every workspace of a Project), while `workspaces: "[]"` is accepted as
  the `[]` the model wrote. Item checks (absolute paths, row shapes, no `Date` or
  non-plain object) run on the parsed items as before. A new list or object parameter of
  a project-task tool is covered by declaring it; a new shared parser applies the rule
  to its own fields.
- `ExtensionToolGateway`, for every extension's tool: each top-level argument the
  tool declares as a list or an object (the computer tools' `sharedFolders`,
  `autobyteus` and `argv` among them), before the declared-schema check.
- Not covered: application tools (`ApplicationAgentTool` validates the installed
  application's JSON Schema with AJV itself) and the Agent Tools MCP adapters of the
  other tools, which parse their own raw arguments.

## Runtime Exposure Resolution

`src/agent-execution/shared/runtime-agent-tool-exposure.ts` is the common
runtime-neutral boundary before native schemas or Agent Tools MCP projection.
It trims and deduplicates the selected tool names: the agent's own
`AgentDefinition.toolNames`, then, for a member of an agent Team, the
[Team's tools](./agent_team_definition.md#team-tools) (`selectedToolNames`,
reading `MemberExecutionContext.teamToolNames` each time, so resolving is
asynchronous). For every
run with a `MemberExecutionContext`, `automaticCollaborationToolNames(context)`
then unions:

- `send_message_to` and `delegate_task` for every member context (no task tool
  is automatic: an agent that should close the Task a description-only delegation
  created selects `update_task`; see
  [Projects](./projects.md#tasks-with-no-project-ad-hoc));
- `get_handoff_rules` only when the context is Team-scoped (`teamScoped: true`:
  Team and Org members, and members of a task Team in any root).

Last, for every run with or without a member context, the exposure adds the
platform-given tools, `PLATFORM_GIVEN_TOOL_NAMES` (today only `search_memory`,
which searches the semantic memory and past work of the asking run's
[memory home](./agent_memory.md#memory-homes-autobyteus-978): an application's
agent finds its own application's memory, every other agent the node's without
the applications'; see [Memory Search](./memory_search.md#entry-points)). Every run on every
runtime has them, application-owned runs included, and a definition that also
lists one gets it once, in its configured position.

These tools apply even when the agent definition omitted them. Every
user-facing standalone run that can host delegated copies (not an
application-owned run) gets a host
member context from its Agent root (see
[Standalone Agent Run Root](./standalone_agent_run_root.md)), so it has
`send_message_to` and `delegate_task` from its first
turn. Every runtime reads the same list (AutoByteus through `requestedToolNames`,
Codex and Claude through `enabledProjectTaskToolNames` on the Agent Tools MCP
surface). A task Agent directly
under an Agent root is not Team-scoped and has no `get_handoff_rules`.
Application-owned runs have no member context, so they get no collaboration
tools and otherwise keep their explicitly configured set plus the
platform-given tools. Browser, media, publishing, `list_available_agents`,
`list_peer_nodes` and configured MCP-origin tools remain explicitly selected and availability-gated.
`list_available_agent_runtimes` and `switch_agent_runtime_account` are explicitly
selected too; they are always offered when selected (see
[Agent Runtimes Tool](#agent-runtimes-tool)).

**Extension tools** are not named in `toolNames`. The exposure carries the
definition's `extensionIds`, and each runtime adds the tools those extensions
give now, natively or as `extension_agent_tool` routes of Agent Tools MCP. An
application's run gets them only from the computer engine extension (see
[Extensions](./extensions.md#tools-and-skills-for-agents)).

The native AutoByteus backend owns an additional runtime-derived baseline. For
ordinary native standalone or team runs, it prepends exactly `run_bash`,
`read_file`, `edit_file`, and `write_file` before the selected names (the
agent's own, then its Team's) and delegating to the shared
normalization and collaboration-tool composition. The baseline is deduplicated with
configured names, materialized through the existing native registry, and never
written back to `AgentDefinition.toolNames`. Mixed-team filtering may remove
legacy local task tools but does not remove any foundation tool. The existing
`write_file` trusted-local path, approval, overwrite, and execution contracts
remain authoritative.

That effective set is what the agent *has*; it is not what every request
*carries*. The backend passes `AUTOBYTEUS_DEFAULT_TOOL_NAMES` to the agent as its
`listedToolNames` (the native policy lives in the backend factory, not in the
library). A native request then holds the full definitions of the four base tools
plus the library's own `search_tools` and `call_tool`; every other tool the run
has (configured, collaboration, platform-given, MCP-origin, application tools) is
*searchable*: the agent finds it with `search_tools` and calls it with
`call_tool`, and from the call on it is that tool for approval, events and the
run's history. The request's tool set does not change during the run, so adding
or removing a tool (a definition edit) changes only what search finds. The search
describes each tool by the definition its own instance carries, which is how it
finds a tool that no registry holds: an application tool (`ApplicationAgentTool`)
is built for one run from its application's declaration and carries that
declaration as its definition (category `Application`). When the arguments of an
application tool do not satisfy its declared input schema, the adapter turns the
shared gateway's refusal into a `ToolArgumentsError` that names the validation
problems. When the call was made through `call_tool` (for any tool the agent has,
listed or searchable), the tool phase adds the tool's definition to the answer; a
direct call keeps the plain message. The gateway, its error text and the other
runtimes are unchanged. See
`autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8 and the
[Glossary](../../../GLOSSARY.md) terms *Listed tool*, *Searchable tool* and
*Tool search*. Claude Agent SDK and Codex App Server keep their own tool
searches; nothing of this applies to them.

Direct native compaction bypasses Agent construction entirely and sends no tool
schemas to its isolated LLM. The former exact-ID Memory Compactor empty-tool
exception is removed. It must not be used to infer tool exposure for ordinary
agents: even an ordinary empty persisted `toolNames` set receives the native
four-tool baseline, its Team's tools and the applicable collaboration tools.

Claude Agent SDK and Codex App Server continue to call the runtime-neutral
boundary directly. They do not inherit the native baseline; their configured
and team-derived exposure remains governed by their existing provider
projection and availability rules.

Prompt composition does not inspect configured/effective tool names and does
not render an `Available Tools` catalog. Tool manifests and schemas are
provider-native, out-of-band capability contracts.

## Server-Owned Agent Communication Tools

`send_message_to` and `get_handoff_rules` are the shared first-party Agent
communication tools. Their canonical contracts, logical-address parsing,
runtime-neutral services, result projection and direct exact-run routing
live under `src/agent-communication`;
AutoByteus, Codex, and Claude adapters project the same contracts through their
effective runtime surfaces. Codex App Server and Claude Agent SDK project both
tools through the server-hosted
`autobyteus_agent_tools` MCP descriptor instead of runtime-specific
send-message wrappers/handlers.

`send_message_to` accepts exactly one target selector:

- `recipient_address` for one canonical absolute non-root `/...` logical
  Agent-or-AgentTeam address. Relative addresses, the structural root `/`, and
  bare names are invalid. This selector requires a current `MemberTeamContext`,
  routes through root Team placement/delivery, and is the path that creates Team
  Communication projection and message-owned `reference_files`. An AgentTeam
  address targets its mounted configured coordinator ingress.
- `target_agent_run_id` for an exact `AgentRun.runId`. A target in the
  sender's own collaboration root is delivered through that root, which wakes a
  shut-down delegated child first and records ordinary root communication. Any
  other target routes through `AgentRunManager.getActiveRun(...)`, rejects
  inactive, unknown, preallocated-only, recoverable-only, or lazy-startable-only
  ids, posts direct input to the active target run, and emits a direct
  `INTER_AGENT_MESSAGE` without Team Communication projection fields.
- `node` with `target_agent_run_id`: the agent runs on that registered peer node. Every message to an agent on another
  node names it (autobyteus-587 RF-14, one owner: `PeerRunNodes`), linked or not: without it, a run on another node is
  refused `NODE_REQUIRED` with the node to pass, a `node` it is not on `NODE_MISMATCH` with the right one, and a run on
  a node no longer paired `NODE_NOT_PAIRED`. Its `reference_files` are copied to that node (below) before anything else
  changes (a Task's reopen included, SR-010 R1), and an accepted result adds `files_sent`.

Explicitly configured standalone runs can use `target_agent_run_id` without team context.
They cannot use `recipient_address` unless the run is actually executing as a team
member. Every valid team context receives `send_message_to` automatically; the
active delivery binding and root topology resolver still govern whether a call succeeds. See
[Agent Communication](./agent_communication.md) for the full selector and
projection contract.

Message and task tools share only the canonical caller coordinate and minimal
placement result. The caller coordinate is frozen
`{rootTeamRunId,memberAddress}`. Placement is frozen Agent
`{kind:"agent",address}` or Team
`{kind:"team",address,ingressAddress}`; parent Team, segments, local name, route
selector, and task direct-owner eligibility are derived by the owning operation.
Tool adapters must not recreate member-path, route-key, owner-config, or handle
fields beside these canonical addresses.

`get_handoff_rules` takes no arguments and is available only to a Team-bound
Agent with collaboration context. It returns `{ handoffs }`, where every entry
is one ordered `{ when, recipient_address }` rule. It succeeds with an empty
list when no edge exists, does not authorize delivery, and rejects missing Team
context. `send_message_to` separately returns the canonical
`{accepted,code,message,target_agent_run_id}` operation result. Accepted calls
return the exact existing AgentRun that accepted the message; rejected calls
return `target_agent_run_id:null`. The removed generic `result` field is not a
compatibility surface. AutoByteus JSON and MCP text/structured results preserve
the same strict shape.

## Server-Owned Agent Discovery Tools

`list_available_agents`, `list_peer_nodes` and `list_running_agents` (`src/agent-tools/agent-discovery/`,
registered together by `register-agent-discovery-tools.ts`) are **opt-in** tools
(REQ-001; autobyteus-261 DEC-401; autobyteus-492): they are registered in the tool registry
(category Agent Communication) so they appear in the tool picker, and an agent gets
one only when its definition's `toolNames`, or its
[Team's](./agent_team_definition.md#team-tools), select it. None is ever added
automatically. `RuntimeAgentToolExposure.listAvailableAgentsEnabled`,
`listPeerNodesEnabled` and `listRunningAgentsEnabled` record the selection. All have the same availability:
a sender whose member context can list (a run that can delegate).

- `list_available_agents` without `team` takes an optional `node` and returns
  `{ agents: [{ name, kind: "agent" | "agent_team", address, description? }] }`, the
  same JSON on every runtime. Every entry is made by the one entry builder
  (`agent-collaboration/collaborators/available-collaborator-entry.ts`): `description`
  is present only when the definition has one (the autobyteus-260 rule: no field
  without a value).
- Without `node` it is bound to the sender's `MemberExecutionContext`:
  `MemberCollaborationContext.listAvailableAgents` calls the sender's root
  (`listAvailableAgents(sender)` on the Team, Org and Agent roots), which answers
  from `CollaboratorCandidatePolicy.listEligible` and `CatalogAddressMap`. The
  handler adds no logic and nothing is written (see
  [Agent Communication](./agent_communication.md#delegated-catalog-runs)).
- AutoByteus binds a local tool instance to the member context
  (`createBoundListAvailableAgentsTool`); Codex, Claude, AGY and the other MCP
  runtimes receive it through the Agent Tools MCP adapter
  (`list-available-agents-mcp-adapter-provider.ts`), available only to a sender
  whose context can list. Runs without a catalog (application-owned runs) have no
  lister, so the tool is skipped there.
- With `node` (the name of a registered peer node) it lists what that peer offers
  for delegation: exactly the shared Agents and Agent Teams a `delegate_task` with that
  `node` accepts, at the addresses it accepts. Each address works as
  `recipient_address` with the same `node`. It goes through the
  `PeerDiscoveryChannel` port (bound at composition), not through the roots; see
  [Remote Collaboration](remote_collaboration.md#discovery).
- `list_peer_nodes` takes no arguments and returns
  `{ nodes: [{ name, status: "available" | "unavailable" }] }`: this node's registered
  peers in registration order, each asked now. A *peer* is a remote node registered with
  this node ([Glossary](../../../GLOSSARY.md#nodes)); a remote node that isn't registered
  is not listed. `available` means the peer answers and
  takes this node's requests; anything else is `unavailable`, and
  `list_available_agents` with that node gives the reason.
- `list_running_agents` (autobyteus-492, CM-13) takes optional `node`, `address` (a catalog address) and
  `state` (`running` or `idle`) and returns `{ agents: [entry] }`: the Agent and Team runs a person started
  (no `delegatedFrom`) that run now (their entry agent's live status: an Agent's own agent, a Team's
  coordinator), except the caller's own run. An Agent entry is `{kind: "agent", name, address?, agent_run_id,
  workspace?, state, started_at?, project?}`; a Team entry `{kind: "agent_team", name, address?, team_run_id,
  team_coordinator_agent_run_id, workspace?, state, started_at?, project?}`, its `workspace` and `state` its
  coordinator's (`state`: `running` for working or starting, `idle`, `error`). With `node`, every entry also
  has `node`. A field without a value is left out; there is never a title, content or member. Org runs,
  Team members and delegated runs are not listed. The list is for messages: an Agent is messaged by
  `agent_run_id`, a Team through `team_coordinator_agent_run_id`, with the same `node`. Without `node`, the
  process's `RunningAgentsListing` answers (bound by the collaboration composition); with `node`, the peer's
  listing through `PeerDiscoveryChannel.listRunningAgents` (`/rest/remote/running-agents`), read strictly and
  filtered here by the same rule.
- With `node`, the tools need remote collaboration composed on the host (autobyteus-661 removed
  the switch: a node collaborates exactly with the nodes it is paired with). A host that composes
  none, the standalone application host, answers "Remote collaboration is turned off on this
  node, so nothing was sent to another node." A refusal from or about a peer has the same text as for `delegate_task`
  (REQ-109 of 191). On AutoByteus a refusal is the tool's error; over Agent Tools MCP it
  is an error result with that text. Nothing is stored or cached; nothing is written.

The tools control discovery only. Any agent may delegate to an available address
with `delegate_task` whether or not it has the tool (REQ-006); `send_message_to`
reaches only addresses already in its run.

## Agent Runtimes Tool

`list_available_agent_runtimes` (`src/agent-tools/agent-runtimes/`, registered by
`register-agent-runtimes-tools.ts`, category System) is an **opt-in** tool: it is in the
tool picker, and an agent gets it only when its definition's `toolNames`, or its
[Team's](./agent_team_definition.md#team-tools), list it. It takes
an optional `runtime` ID and an optional `node` (a peer node's name from `list_peer_nodes`; autobyteus-771 DEC-017)
and needs no member context, so standalone agents can use it too. It returns
this node's `AvailableAgentRuntimesReport` (with `node`, that node's own report, asked through `PeerDiscoveryChannel`;
the peer's refusal is the answer) (when filtered, only that runtime, including each model’s available settings with allowed values and defaults) as JSON by the one tool result rule (a null
`remainingPercent`, `resetsAt` or `until` is left out): every available agent runtime with its
models (`blocked: {until, by}` when a model cannot run now) and its usage limits, read live
with 0 tokens (see [Agent Runtimes](agent_runtimes.md#available-agent-runtimes)). AutoByteus
runs a local tool instance; Codex, Claude, AGY and Grok receive it through the Agent Tools
MCP adapter (`list-available-agent-runtimes-mcp-adapter-provider.ts`,
`toAgentToolsMcpStructuredJsonResult`).
On a server that does not compose the service it answers "list_available_agent_runtimes is
not available on this server." (on AutoByteus as the tool's error, over MCP as an error
result).

### Accounts (autobyteus-979)

An agent whose tools include `switch_agent_runtime_account` gets this node's answer **by
account** (without `node`; with or without `runtime`). Each host passes the agent's tool
names to the contract (`canSwitchAccounts`): `session.enabledTools` over MCP, the requested
tool names when the AutoByteus resolver binds the tool. Everybody else, peers included,
gets the report above, and no other account is read for them.

A runtime that runs on an account has no `signIn`, `limits` or `limitsNote` on its entry and
no `accountIdentityId`; its accounts hold them:

| Field | Meaning |
| --- | --- |
| `accountInUse` | The account the runtime uses now; the entry's `models`, with their blocks, are what it can run |
| `otherAccounts` | Every other account, in the page's order; left out when there is none |
| `accountId` (in each) | The account's stable ID, the input of the switch |
| `email`, `organization` | As the vendor reports them; left out when unknown |
| `limits`, `limitsNote` | As on an entry, for this account |
| `signIn` | `"signed out"` (then no `limits`) or `"not checked"` |

```json
{"runtime": "claude_agent_sdk", "name": "Claude Agent SDK", "models": ["…"],
 "accountInUse": {"accountId": "65ef…", "email": "a@example.com",
   "limits": [{"name": "Weekly", "remainingPercent": 60, "resetsAt": "2027-01-02T16:00:00.000Z"}]},
 "otherAccounts": [{"accountId": "default", "email": "b@example.com", "signIn": "signed out"}]}
```

An entry without an account (AutoByteus, an API key, a relay, a runtime without accounts)
keeps the shape above. An account's email appears only in these two tools' answers, and so
in the asking agent's history and work journal; never in logs or a peer's answer.

`switch_agent_runtime_account` (same folder, both hosts) takes `runtime` and `account_id`,
both required, and calls the page's own switch,
`AgentRuntimeStatusService.useAccount`. It answers `{"runtime", "accountInUse":
{"accountId", "email", "organization"}, "agentsFailedToStop"}`; the asking agent is not
counted. Its text says it is used only when the user asked for the switch or agreed to it:
that agreement is the agent's to keep, not checked in code. A refusal is an error text that
ends "Nothing was changed." (unknown runtime or account, signed out, sign-in or accounts
unreadable, runtime not installed, another account change in progress); any other error says to
call the list tool and see which account is in use. When the asking agent runs on the
switched runtime, it gets the result and is stopped after its turn
([After an account change](restart_resume.md#after-an-account-change)); the MCP adapter
passes its run (`session.sender.senderRunId`). An AutoByteus agent runs on no account.
Its work journal line is `Switch agent runtime account: <runtime> to <email, or account ID>`.

## Evaluation Instance Tools

`start_evaluation_instance` and `stop_evaluation_instance` (`src/agent-tools/evaluation-instances/`, registered by the unit
`evaluation_instances`) start and remove a temporary second server for testing agents (autobyteus-927). They are opt-in and need no
member context; both entry forms call one contract. Without the Studio they answer that evaluation instances are not available. See
[Evaluation Instances](./evaluation_instances.md).

## Server-Hosted Agent Tools MCP Server

`src/agent-tools/mcp` provides the AutoByteus Agent Tools MCP Server, a
session-scoped Streamable HTTP MCP surface for external runtimes that need to
call configured AutoByteus tools. Runtime materializers receive descriptors for
the reserved MCP server name `autobyteus_agent_tools` and endpoint
`/mcp/agent-tools/:sessionId`.

This server-hosted MCP surface is not the MCP Server Management subsystem.
MCP Server Management imports external MCP servers into AutoByteus; the Agent
Tools MCP Server exposes configured AutoByteus tools outward to an MCP client.
That outward set includes selected built-in server-owned tool families and
selected `ToolOrigin.MCP` registry tools discovered from configured external MCP
servers. Codex App Server and Claude Agent SDK do not receive direct
provider-native copies of raw external MCP config for those tools.

The service derives a deterministic `agtrun_...` routing ID from the normalized
run ID, snapshots configured tool exposure and current execution context, and
derives `enabledTools` from server-supported definitions plus selected
MCP-origin registry definitions. Active run-session validity is owner-lifetime
and process-memory scoped: the tokenless descriptor works only while the exact
current registry entry is active. The endpoint is served by one host-owned
ephemeral loopback listener, not the main Studio/standalone HTTP server; raw
peer, `Host`, and optional `Origin` admission replaces bearer authentication.
Within one process, stop/restore reuses the deterministic route and activates
fresh current context. A process restart rematerializes the descriptor against
the new listener. `tools/list` returns only tools enabled for that run-session,
and `tools/call` rejects unknown or unconfigured tools before executor dispatch.
The default adapter catalog supports
`send_message_to`, `get_handoff_rules`, browser, media, task-delegation, `publish_artifacts`,
`list_available_agents`, `list_peer_nodes`, `list_available_agent_runtimes`, `switch_agent_runtime_account`, the evaluation instance tools and model-routing (`propose_runtime_and_model`, the Model Router agent's; see [Model Routing](model_routing.md)) tool families by delegating to their existing family manifests/services instead
of runtime-specific handlers. Configured MCP-origin tools delegate through the
registry-created tool and existing MCP proxy path, preserving registered names
such as prefixed `db_query` at the provider boundary while the proxy owns the
remote MCP tool call. Codex App Server and Claude Agent SDK materialize this
surface when at least one configured tool is available for the session. Their
provider/server-qualified wire names stay below the runtime converter;
application events, run history, and memory expose canonical registered tool
names and must not contain internal run-session routing details.
See
[Agent Tools MCP Server](./agent_tools_mcp_server.md) for the route, lifecycle,
security, and adapter contract.

## Server-Owned Task Delegation Tool

The server owns one first-party delegation tool for collaboration roots (Team,
Org, and the Agent root of a standalone run):

- `delegate_task`

Canonical contracts, schemas, parsing, result serialization, root binding, and
service lookup live under `src/agent-tools/task-delegation`. Delegation is a
pure spawn; there is no task record, status, submission, or review. The retired
`submit_task_result` and `review_task_result` tools are not exposed on any
runtime, and legacy configured names for them (and for the old native task-plan
tools `create_task`, `create_tasks`, `assign_task_to`, `get_my_tasks`,
`get_task_plan_status`, `update_task_status`) are ignored.

Runtime projection is explicit and uses the same manifest/service boundary:

- Mixed AutoByteus standalone member/task-agent runs may receive a thin
  server-owned local wrapper for `delegate_task` when included in effective
  exposure, and they strip the legacy task-management tool names from mixed
  team contexts.
- Codex App Server and Claude Agent SDK receive `delegate_task` through the
  unified `autobyteus_agent_tools` Agent Tools MCP descriptor. The old Codex
  task-delegation `dynamicTools` path and the old Claude `autobyteus_team` MCP
  server path are not retained.
- A valid team context automatically exposes `delegate_task` even when omitted
  from the agent definition. This layer must not add provider `tool_choice`
  policy or forced-tool dampening to compensate for model/prompt behavior.

Every `delegate_task` call must be bound to an active collaboration root and
the current member identity. Each root resolves the required canonical absolute
non-root `recipient_address` with `resolveDelegationPlacement`: configured
placements, then an eligible **catalog** Agent or Agent Team at its listed address
(`CatalogAddressMap`; see `list_available_agents`), after the CM-1 refusal described below.
See [Agent Communication](./agent_communication.md#delegated-catalog-runs).
Every call starts a fresh copy: an ordinary delegated child with the system task
notice and its own run IDs. Parallel copies are allowed, and there is no limit.
- Delegating to a catalog address adds **only the copy**. The copy records its
  `source` (`TaskExecutionSource`), which activation and restore read first.
- New copies are always placed at the root of the run (REQ-012; copies already stored
  under a Team instance keep their recorded host).
- **CM-1 (DEC-008).** `delegate_task` to the sender's own team is refused with
  `COLLABORATION_SELF_TARGET_REJECTED` and guidance to use `send_message_to`: the
  sender's own address, any address inside a Team instance that contains the sender at
  any depth, and in a Team root every configured root placement for a configured member.
  The sender's own address gets its own words (autobyteus-435): "<address> is your own
  address; you can't delegate to yourself. Do the work yourself, or delegate it to another
  agent or agent team." The refusal is raised before any placement, preparation or Task link.

The normal way to keep working with one ongoing instance is `send_message_to`
(`MessageRecipientResolution`): the sender's own Team instance first, then a
configured member or the run's own agent; any other address is
`COLLABORATION_TARGET_NOT_FOUND` with guidance to use `delegate_task`. There
is no caller-supplied target kind, flat-name lookup, or compatibility input.

`delegate_task` takes ready-to-run `description` content (objective, context,
constraints, done conditions, expected output, and reference guidance) and
optional `reference_files`. Member targets start one task-agent instance; team
targets start one task-scoped child team run whose coordinator receives the
work packet. The work packet (delegator address and AgentRun ID, description,
reference files) is the child's first message. For a saved Project Task, the
description is followed by the Task's comments as a "Comments:" block (see
[Saved-ID Delegation](projects.md#saved-id-delegation-and-agent-run-resources)). Multiple independent pieces of
work are delegated through additional `delegate_task` calls.

`delegate_task` has three strict input modes: `{recipient_address, task_id}` and
`{recipient_address, description, reference_files?}` start a delegated run (optional `runtime_model`, and `node` for a peer);
`{target_team_run_id | target_agent_run_id, task_id, node?}` gives a saved Task to an
existing copy (see [Follow-up Task to an existing copy](projects.md#follow-up-task-to-an-existing-copy)); `node` is
required for a copy on another node and refused for one on this node (autobyteus-587 SR-011, RF-14).
A Project Task's `task_id` is its key (any letter case) or its long ID; a Task
with no Project uses its ID (see [Task keys](projects.md#task-keys-depends-on-and-part-of)).
`recipient_address` is therefore not required by the parameter schema; the
parser requires exactly one mode.

With `node` (the name of a registered peer node), the described mode and the saved-Task mode start the
task agent (or task agent team) on that node from the Agent or Agent Team at the catalog
address `recipient_address` there (any shared Agent or shared Agent Team of that node; each
agent runs with its own default runtime and model, a team member without one with its
team's default); the files are copied to that node first (below): `reference_files` only from the sender's
workspace, a saved Task's own context files with it (DEC-009). A saved Task given to an existing copy on another node
takes its context files too: after the node rule and the Task-side checks, before the assignment. The success result is the local copy's
shape plus `node` (and `files_sent` when files went): for a Team,
`{delegated: true, target_kind: "team", target_team_run_id,
target_team_coordinator_agent_run_id, node, launches}`. Follow-ups use `send_message_to` by the
returned run ID (for a Team, the coordinator's or any member's run ID) with that `node`. An agent
that has the discovery tools finds the node with `list_peer_nodes` and the address
with `list_available_agents` and that `node`. See [Remote Collaboration](remote_collaboration.md).

The result is a strict union, also published as the MCP output schema
(`anyOf`). It names every ID for what it is:

```text
{ delegated: true, target_kind: "agent", target_agent_run_id: "<Agent copy run ID>", task_id?: "…", launches?: […], launch_notes?: ["…"] }
{ delegated: true, target_kind: "team", target_team_run_id: "<Team copy run ID>",
  target_team_coordinator_agent_run_id: "<its coordinator AgentRun ID>", task_id?: "…", launches?: […], launch_notes?: ["…"] }
{ delegated: false, message: "<why nothing started>" }
{ delegated: false, pending_start_id: "<held start>", node: "<peer>", message: "waiting for the person to choose a runtime …" }
```

The pending form (autobyteus-771 UC-007) answers a start on a peer that has no launch there and whose router may not
decide: the delegation waits at the [delegation card](remote_collaboration.md#the-delegation-card-autobyteus-771) in
the delegating agent's conversation, and the agent is told by a `system.delegation` notice when it starts or is
cancelled. It must not delegate it again. The work journal shows it as
`ok (waiting for a runtime choice on node <node>)`.

### Choosing the launch of a delegated run

For a new delegated run, add `runtime_model` to either
address form. With `node`, the runtimes and models are that node's: read them with
`list_available_agent_runtimes({"node": …})`; the node checks the choice like a person's (autobyteus-771 DEC-017). Use the same input on AutoByteus and Agent Tools MCP.
For example, the Project Task Manager's skill says to give reviews high
reasoning. The user asks for a review, not for a model. The manager reads
`list_available_agent_runtimes`, then calls it with
`{"runtime":"codex_app_server"}` to check the exact model IDs, limits and settings.
It can send (IDs and settings here are illustrative; use this node's report):

```json
{"recipient_address":"/reviewer","description":"Review the design.","runtime_model":{"runtime":"codex_app_server","model":"gpt-5.5","settings":{"reasoning_effort":"high"}}}
```

For a team, get names from `list_available_agents({"team":"/design"})`. This read
accepts only a team address on the caller's local list, never `node`. It returns
the team's name, address and members, with `coordinator:true` on its coordinator
and the configured runtime and model of each (omitted means not set). It reads
the placement in this run first, otherwise the catalog; it does not start or route.

Whole team:

```json
{"recipient_address":"/design","task_id":"ABC-7","runtime_model":{"runtime":"claude_agent_sdk","model":"opus"}}
```

Named members (also valid together with a whole-team choice):

```json
{"recipient_address":"/design","task_id":"ABC-7","runtime_model":{"members":[{"name":"reviewer","runtime":"codex_app_server","model":"gpt-5.5","settings":{"reasoning_effort":"high"}}]}}
```

A member choice wins over the whole choice, including settings; omitted
settings use that model's defaults. A whole choice also sets this delegated
run's team default. Other members keep their placement or use configured
defaults then inheritance, as with Model Routing off. **Any** choice turns
Model Routing off for the entire delegation. Omit the field for normal
selection, including Model Routing when enabled. No definitions are changed.

Give the runtime and model together. Use a member name only once, and only
for teams. Unknown fields, invalid settings, unavailable runtimes or models,
and reported blocks refuse the whole call before anything is assigned, sent
or started. Read the refusal, correct the choice (sign in or wait for the
reported reset if needed), then try again. Never silently substitute a model.
A missing runtime report service cannot check choices. Unknown usage alone
does not block a launch; it adds a note. Usage is not a guarantee of API credit.
Do not pass a choice with a run ID.

Every new start returns `launches`, one entry per task agent: `name`, `runtime`,
`model`, optional `settings`, `chosen_by`, and `chooser` for the delegator
or `reason` for the Model Router. Sources also include agent and team defaults,
history, node fallback, inheritance, configured placements and unrecorded
sources. `launch_notes` can explain skipped defaults, routing and unchecked usage.
The conversation shows launches at the call itself (expand large teams) and
the delegated run's Settings shows the source. An existing run assignment has
no launch list. Old calls show only what was recorded.

An address that is neither a configured placement nor an
available catalog agent of the run returns `{ delegated: false,
message }` ("'…' is not the address of an available agent or agent
team. If you have list_available_agents, it shows the addresses you can use."); it is not a tool error. A catalog copy in which
some agent has no usable layer, including the run root's settings, also starts
nothing and returns
`{ delegated: false, message: "<name> cannot be delegated to: <reason>" }`.
A user's `@` send whose mention is ineligible fails with `COLLABORATOR_ADD_FAILED`;
nothing is added by either tool. Input errors (`VALIDATION_ERROR`, `INVALID_REFERENCE_FILE`) and a
root that is not admitting (`ROOT_RUN_NOT_ACTIVE`) are tool errors raised before
anything is prepared. The original logical `recipient_address` remains the mounted
definition, not an alias for the child.

The two collaboration modes are intentionally not interchangeable.
`send_message_to` reaches the one instance at an address in the run; a listed
catalog Agent or Team that is not in the run is not found, and messaging never
creates a run (by address or by run ID).
`delegate_task` starts a fresh child and delivers the complete work packet as
the creation call; the same packet must not be resent through
`send_message_to`. The child's agent reads the packet as its first input; its
conversation shows it as a "New task" notice (`system.task_delegation`), live and
read back, on every run kind (autobyteus-677). The accepted result names the copy (see above), plus
`task_id` when a description-only delegation from an agent that is not working
on a Task created a Task with no Project for the copy; the caller marks it DONE
with `update_task({task_id, status: "DONE"})` (only if the agent selected `update_task`) when the work is
finished, which stops the copy and hides it. After delegation, parent and child communicate only through
`send_message_to` with run IDs, in both directions. A child that stays quiet is
shut down after the grace period, but not while it has a running background
task, and a same-root message to its run ID restores it with its conversation (see
[Delegated Child Lifecycle](./agent_team_execution.md#delegated-run-lifecycle)).

`reference_files` on `delegate_task` must be normalized absolute local paths of
existing files. Callers should pass full paths returned by file-writing tools or
resolve local files with `realpath` before invoking the tool. Relative paths,
URLs/protocol-shaped values, `..` segments, directories, and missing files are
rejected with `INVALID_REFERENCE_FILE` before anything is prepared; no
workspace-relative compatibility resolver runs.

To an agent on another node (`delegate_task` or `send_message_to` with `node`, autobyteus-587 CM-14), every
reference file is copied there before the work packet or message: only files inside the sending agent's workspace
(links resolved; `REFERENCE_FILE_OUTSIDE_WORKSPACE`), regular files (`REFERENCE_FILE_NOT_A_FILE`), within the receiving
node's per-file limit and 4 GiB per call (`REFERENCE_FILE_TOO_LARGE`), one name once per call
(`REFERENCE_FILE_NAME_REPEATED`); a run without a workspace sends none (`NO_WORKSPACE`). A failed upload
(`REFERENCE_FILE_TRANSFER_FAILED`) or a damaged arrival (`REFERENCE_FILE_CHECK_FAILED`) delivers nothing. The call waits
until the files arrived; the recipient reads them at its own paths, under
`<its own folder>/received_files/<sender's run ID>/`. See
[Remote Collaboration](remote_collaboration.md#reference-files-between-nodes).

## Server-Owned Media Tools

The server owns the first-party media agent-tool boundary for:

- `generate_image`
- `edit_image`
- `generate_speech`
- `generate_video`

Canonical contracts, schemas, parsing, model-default resolution, media-local
path resolution, and execution orchestration live under `src/agent-tools/media`.
Provider-specific image/audio/video clients still come from `autobyteus-ts`
multimedia infrastructure, but the old direct `autobyteus-ts` media `BaseTool`
classes are no longer the active first-party registration path.

Runtime projection is explicit:

- AutoByteus uses thin local tool wrappers registered from the server media
  manifest.
- Codex App Server and Claude Agent SDK receive configured media tools through
  the unified `autobyteus_agent_tools` Agent Tools MCP descriptor. The old Codex
  media `dynamicTools` path and the old Claude `autobyteus_image_audio` MCP
  server path are not retained for these migrated tools.

`generate_image`, `edit_image`, and `generate_video` use an array-shaped
`input_images` public contract across all projections. Callers must pass image
references as `string[]` values, including one-element arrays for a single
reference. String or comma-separated `input_images` values are rejected rather
than compatibility-parsed, which avoids corrupting data URIs that legitimately
contain commas.

`generate_video` is a creation-only boundary. It supports prompt-only video
creation plus image/reference-image creation through `generation_config.task`
values `text_to_video`, `image_to_video`, and `reference_to_video`; editing,
uploaded/source-video editing, audio-reference upload, and stateful
`previous_interaction_id` continuation are not part of this tool contract.

Image references may be URLs, data URIs, local filesystem paths, or `file:`
URLs. Local references and media output paths are resolved through the media
path resolver:

- relative local paths resolve inside the active workspace and may not traverse
  outside it
- absolute output paths may target any local path writable by the server process
- absolute local input paths and `file:` URL input paths may target any existing
  local file readable by the server process
- URL and data URI input references continue to pass through unchanged

The media resolver owns this media-specific policy. The generic
workspace/Downloads/system-temp safe-path helper remains available for unrelated
tools, but it is not the authority for server-owned media local paths.

`generate_image` additionally uses a media-owned synchronous deadline rather
than a generic tool watchdog. `MediaGenerationService` resolves a valid integer
timeout from an internal execution override, then
`MEDIA_OPERATION_TIMEOUT_MS`, then 300,000 ms (allowed range
10,000-3,600,000 ms). The active turn signal is propagated to supported
provider/download transports. Generated bytes stage under an invocation lease
and publish through a per-final-path lock only while that lease remains current,
so timeout, cancellation, same-path retry, or unsupported-provider late
completion cannot publish a false success or overwrite newer/final bytes.
`edit_image`, `generate_speech`, and `generate_video` retain their existing
duration semantics while still receiving supported cancellation signals.

All media tools return the canonical result shape `{ file_path }`. Runtime event
normalizers preserve that result shape from Agent Tools MCP provider wire names
such as `mcp__autobyteus_agent_tools__generate_image` and
`mcp__autobyteus_agent_tools__generate_video`, so generated media files
continue to project as generated-output file changes while application surfaces
see canonical names like `generate_image`.

## Server-Owned Published Artifacts Tool

`publish_artifacts` is the first-party publication boundary for artifacts that
an agent has already written. Its canonical contract and parameter schema live
under `src/services/published-artifacts` and
`src/agent-tools/published-artifacts`.

Runtime projection is explicit:

- AutoByteus uses the local server-owned wrapper.
- Codex App Server and Claude Agent SDK receive `publish_artifacts` through the
  unified `autobyteus_agent_tools` Agent Tools MCP descriptor. The old Codex
  dynamic registration path and the old Claude `autobyteus_published_artifacts`
  MCP server path are not retained for this migrated tool.

Agent Tools MCP execution publishes against the active owning run id and uses
the session execution context as fallback workspace, memory, and application
runtime context. Application-facing events and published-artifact projections
must use the canonical `publish_artifacts` identity and must not expose the MCP
run-session ID or provider-qualified server/tool name.

## Delegated run tools

These are independent opt-ins on the agent definition, not implicit companions of `delegate_task`.
Use exactly one of `target_agent_run_id` (individual) and `target_team_run_id`. Only the local agent
that last delegated that run can use it. A team member is named under its team, not by its run ID.

- `get_agent_status` returns running, idle, error or stopped, with each member for a team.
  An agent or member waiting for the user also has `waiting_for_user`: its request arguments.
  This is independent of its status. It is not a request for the delegator to answer.
  Background work counts as running. An agent or member that is stopped or in error carries `reason`, the
  runtime's own message, when its last turn failed and it has not started a new turn since, also after a
  server restart. A team's reasons are on its members.

  Each agent or member also has where its memory is, as absolute paths on this node, for the delegator to read
  or to pass on (for example to an agent that evaluates the run), whatever its status:
  - `episodic_catalog`: the agent's `catalog.md`, the [list of all its runs](agent_episodic_catalog.md);
  - `semantic_memory_folder`: the agent's [semantic memory](agent_memory.md#semantic-memory) folder;
  - `work_journal_folder`: this run's [Work Journal](agent_work_journal.md) folder.

  The first two are those of the run's own [memory home](agent_memory.md#memory-homes-autobyteus-978), so an
  application's run gets the application's. A team itself has none. A path is left out when nothing is there, such
  as the journal of a run still in its first turn, or the semantic folder of an agent that has not run since every
  agent got one. A place that can't be checked is left out too and logged (`AGENT_MEMORY_PATH_NOT_TOLD`, for the catalog
  `EPISODIC_CATALOG_NOT_TOLD`); the status is still given. Reading the status creates nothing.

  `get_agent_runtime_model` reads the saved choices. Neither starts a run.
- `update_agent_runtime_model` validates `runtime_model` as for delegation. Give runtime and model
  (optional settings), named members, or both. A team choice reaches all members; a named choice wins.
  An unchanged choice stops nothing. Stopped or idle subjects can change directly. A busy one blocks the
  whole change and is named in `running`. Only `stop_if_running: true` permits cutting off work.
  A whole-team choice stops the team, named choices alone stop only the affected members.
  Check `updated` and `interrupted` even on failure. A failed Save does not restart anyone. A message
  resumes the same run with its saved choice and history.

The node does not ask the user before delivering a message to a stopped Team.
If a delegator should ask first, have it read status and the saved choices,
show them to the user and wait for confirmation before sending. This is an
instruction for the delegator, not an enforced restriction on message delivery.

## Asking the user

To let an agent ask for help in a user chat, list `request_user_action` on the agent definition or its Team.
This also applies to delegated agents. It is not a system or application tool. An application can supply its own tool of this name.
Agent Tools MCP advertises the instruction only to sessions with the platform tool; native agents receive the tool directly.

- `answer_questions`: one to ten questions with `text`, optionally `choices` (at least two), `multiple` with choices and `optional`.
  An optional `recommended` answer is shown initially. With choices it must match one of them.
- `review`: `links` (HTTP or HTTPS), `reference_files` (absolute paths to existing files on this node), or both.
- `other`: `action_name` (at most 60 characters) and optionally a usable `computer_id`.

Both `review` and `other` take a `description` of up to 300 characters.
The tool returns a `request_id` immediately. Finish the turn. The user's reply is ordinary input to the agent.
A new successful request replaces that agent's previous one and says so in the result. A refused call does not.
