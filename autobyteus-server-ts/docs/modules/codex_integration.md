# Codex Integration

## Current State

Codex App Server is now a first-class runtime in `autobyteus-server-ts`. Codex can still be used through MCP tools, but the primary integration path in this repo is the native runtime.

Supported Codex paths:

- Native runtime: `runtimeKind = codex_app_server`
- Optional tool-based mode: Codex exposed through MCP tools

## Authentication And Environment Boundary

On a non-relayed node Codex owns its account and configuration. Agent
Runtimes uses `account/read` and can start `codex login`. AutoByteus does
not choose an OpenAI key from Key Vault or override a user's own Codex
provider. On a relayed node, the peer supplies the API key or ChatGPT
login according to [relay policy](credential_proxy.md#provider-relays).
Only the peer API-key route sets a per-thread provider (`autobyteus_relay`).

Before sending a turn on a restored thread, AutoByteus checks Codex's
reply. A provider mismatch includes a thread still using a beta's
`autobyteus_key_` provider on the direct route, or a reply that does not
name the requested relay provider. A mismatch, `modelProviderNotConfigured`
or an RPC refusal containing “Cannot change this thread's model provider”
(even after “failed to load configuration: ”) requests session renewal.
The same run continues on a fresh thread with one handover marker and
the work journal. It does not retry the old key. Authentication and
network failures remain errors. A thread begun on another
[runtime account](agent_runtimes.md#runtime-accounts) is never resumed; the
run is renewed the same way.

## Native Runtime Architecture

Standalone runs:

1. Frontend selects `codex_app_server`.
2. GraphQL create/continue flows hand runtime selection to the server run services.
3. `AgentRunManager` resolves the Codex backend factory.
4. `codex-agent-run-backend-factory.ts` creates a Codex-backed `AgentRun`.
5. `codex-thread-bootstrapper.ts` prepares the workspace, Carpenter
   `baseInstructions`, configured skills, approvals, effective tools, and thread
   config.
6. `CodexAppServerClient` / `CodexAppServerClientManager` speak to the Codex App Server process.
7. Codex thread notifications are converted into normalized AutoByteus runtime events and streamed to the existing websocket/frontend pipeline.

Team runs:

1. Team services create a team run with a generated `<team_definition_name_slug>_<uuid-without-dashes>` `teamRunId`, allocator-backed opaque `memberRunId` values for concrete agent members, and `TeamBackendKind.MIXED`.
2. `MixedTeamManager` creates/restores one standalone Codex `AgentRun` per Codex team member through `AgentRunManager`.
3. Codex member bootstrap passes the runtime-neutral `MemberTeamContext` to
   `composeSharedCarpenterPrompt` for optional Team Instruction followed by the
   collaboration sections for the member's role. It
   automatically adds `get_handoff_rules`, `send_message_to`, and
   `delegate_task` to effective tool exposure. Native Bash/file guidance is not
   projected into the Codex prompt.
4. Team websocket streaming preserves the member domain identity while forwarding Codex member runtime events under the mixed team backend.

Codex conversation identity is exact and durability-gated. A fresh standalone
or Team candidate is private until its returned thread ID has been committed to
standalone metadata or the authoritative Team execution tree. Restore supplies
that stored ID to `thread/resume`; a resume error or returned-ID mismatch is
terminal for the backend, which never falls back to `thread/start`. The activation
owner renews the session only for `no rollout found for thread id <id>`
naming exactly the saved thread or the provider cases above. It uses
the runtime-switch steps, never a fallback in the backend
(see [Agent Execution](./agent_execution.md)). The local AgentRun ID is not a
Codex thread ID. Existing local replay can reopen visible history, but it is not
a substitute for the canonical provider binding required to continue runtime
context.

Codex App Server client reuse is scoped by canonical workspace `cwd`.
Standalone runs and same-workspace Codex team members can therefore share one
`CodexAppServerClient` process; team identity, member identity, and active-turn
routing stay above that client boundary in the thread/router layer rather than
in a separate client scope key. The `CodexClientThreadRouter` owns app-server
message classification for the shared client. Routeable thread/turn messages
must carry enough thread or turn identity to reach one active thread. Known
client-global notifications, such as account rate-limit and MCP startup-status
updates, are not team-thread events and are skipped by default instead of being
emitted as chat-visible runtime errors. Other no-identity messages that cannot
be routed among multiple active threads remain server-side diagnostics; server
requests receive a transport-level error response, but the router must not
broadcast them or call per-thread runtime-error projection.

Codex exposes in-scope effective backend agent tools through the server-hosted
Agent Tools MCP surface. Effective exposure is the deduplicated configured set
plus automatic `get_handoff_rules`, `send_message_to`, and `delegate_task` for a
valid team context.
For an application run, configured names may resolve to an application-owned
route from that exact package and binding; those routes are absent from
general-process and other-application sessions and invoke the common
application authorization/worker gateway.
When that set includes at least one available supported tool, including selected
MCP-origin registry tools,
`CodexThreadBootstrapper` creates a live `AgentToolMcpDescriptor`, materializes
it as thread-scoped `config.mcp_servers.autobyteus_agent_tools`, and passes that
config to `thread/start` and `thread/resume`. The descriptor must not be written
to trusted project config, process-wide app-server launch flags, or durable
history. The old Codex dynamic registration/spec-builder paths for migrated
browser, media, task-delegation, `send_message_to`, and `publish_artifacts`
tools are removed and must not be retained as fallbacks. Raw external MCP server
configs are not directly materialized into Codex `mcp_servers`; configured
MCP-origin calls delegate back through the registry-created AutoByteus MCP tool
path.

Route-backed Codex Agent Tools MCP calls are normalized from the Codex
`mcpToolCall` lifecycle to application-facing canonical tool names. Sender
streams and memory traces must preserve invocation id and arguments, apply
family-specific result canonicalization where that family owns a public result
contract, and sanitize provider/server-qualified names
(`autobyteus_agent_tools` or
`mcp__autobyteus_agent_tools__publish_artifacts`) plus internal run-session
routing/configuration details from app-facing payloads. Agent Tools MCP config
is headerless; no bearer or `http_headers` compatibility path is materialized.
For known browser tools, Codex must emit the standard browser result object
instead of the raw MCP content envelope so `open_tab` exposes `result.tab_id`
directly to Browser-shell focus handling. Unknown non-AutoByteus MCP traffic
keeps its provider result shape.

Family semantics still come from the shared server-owned services:

- `send_message_to` selector semantics come from the shared
  `src/agent-communication` dispatcher: `recipient_address` requires a team member
  context, while `target_agent_run_id` can be used by an explicitly configured
  standalone or automatically enabled team-member Codex run to reach an exact
  `AgentRun.runId` (any AgentRun in the sender's root, including a shut-down
  delegated child, or a currently active AgentRun elsewhere). Its canonical result returns the exact
  existing receiver as flat `target_agent_run_id`, or null identity on
  rejection.
- Task-delegation tools call `TaskDelegationToolService` with the current
  `MemberTeamContext`, inherit the canonical ready-to-run/no-dependencies
  guidance from the shared manifest/schema, and remain unavailable for
  standalone sessions. Successful delegation names the copy: an Agent copy's
  `target_agent_run_id`, or a Team copy's `target_team_run_id` and
  `target_team_coordinator_agent_run_id`; the delegation call
  already delivers the complete packet and must not be duplicated by ordinary
  messaging.
- Browser, media, and `publish_artifacts` tools execute through their shared
  family services/manifests instead of Codex dynamic handlers.
- Configured MCP-origin tools appear under their registered AutoByteus names
  such as prefixed `db_query`; remote tool-name and transport details stay owned
  by MCP Server Management and the shared MCP proxy path.

The Codex runtime does not mutate task state directly and must not expose the
removed legacy task-plan names (`create_task`, `create_tasks`,
`assign_task_to`, `get_my_tasks`, or `get_task_plan_status`). This remains a
runtime-exposure boundary: Codex runtime code must not add ticket-specific
provider `tool_choice` overrides, forced-tool dampening, or framework
auto-review behavior for task results.

Codex MCP tool calls exposed by the native runtime follow the same split
surface contract. A raw `mcpToolCall` start emits a display
`SEGMENT_START(tool_call)` and a durable `TOOL_EXECUTION_STARTED` event with the
same invocation id, turn id, tool name, and arguments. Completion is enriched
from the thread-local pending MCP call before the pending state is removed, so
terminal lifecycle events retain the same arguments that the live segment
showed. Storage keeps those arguments on the already-persisted call only; its
separate raw result contains identity plus result/error and does not duplicate
name/arguments.

Codex turn input mapping preserves context-file media continuity while making
local file paths visible in text. `toCodexUserInput(...)` resolves finalized
`/rest/.../context-files/...` locators through the server context-file local
path resolver, appends one generated `Reference files:` block to the text item
for local absolute paths, and keeps eligible images as `localImage` items.
HTTP(S), data URL, empty, malformed, and unresolved locator values are not
listed as local reference files.

### App-server generations per folder

`CodexAppServerClientManager`
(`src/runtime-management/codex/client/codex-app-server-client-manager.ts`) keeps
one app-server **generation** per account, sign-in revision and canonical
workspace folder ([Runtime accounts](agent_runtimes.md#runtime-accounts)): one
`CodexAppServerClient` and its process, shared by every Codex run with that key
(one lease each, `beginAcquire` then `acquire()`). The slot holds only
its starting or live generation. A generation leaves the slot (is retired) in
three ways:

- its last holder releases its lease, and the manager closes it;
- its app-server exits on its own (crash, `kill -9`, OOM): the runs bound to it
  get the existing "closed" error, and the manager retires the generation at
  once, whatever its holders do, and stops what is left of its app-server;
- server shutdown (`close()`) closes every generation, live or retiring.

A retired generation stays in the manager until its whole app-server is gone.
The folder's next lease always gets a new generation, and that generation
starts its process only after every earlier generation of the folder is gone.
It closes each one that is not, and waits for it (typically well under a
second; the worst case is the client's stop bound, retried once). A close in
progress never refuses a run, and a holder that never releases, a failed close
or a hung startup cannot lock the folder.

A start is refused only when an earlier app-server is still not gone after its
stop was forced twice:

```text
Codex's previous app-server for '<folder>' (pid <pid>) did not exit after it was stopped. AutoByteus will try again on the next message; if this keeps happening, restart the AutoByteus server.
```

The refusal belongs to that attempt only: the next message gets a new
generation, which checks again.

A run whose app-server died while its last input had no known outcome keeps a
failed cleanup. When that run starts again (resume or next message),
`CodexThreadManager.startThread` retries the leftover cleanup first. Once the
app-server is gone, the cleanup no longer needs the input's outcome
(`CodexThreadReleaseScope`), so the run resumes. If the retry still fails, the
start is refused with `Codex run '<runId>' could not finish cleaning up its
previous session: <cause>. AutoByteus will try again on the next message.` A
cleanup of a run on a live app-server keeps its proof rules: the turn ended, and
the input's outcome is known.

**Stopping an app-server** (`CodexAppServerClient.close()`):

- On POSIX the app-server is spawned `detached`, so it leads its own process
  group. When `codex` is the Node wrapper `codex.js` that spawns the native
  binary (older Node, and always on Windows), the group holds the native
  app-server too. A SIGKILL to the wrapper alone would not reach it.
- The stop ends stdin (Codex exits on EOF, in both launch forms) and sends
  SIGTERM to the group. After 2 s it forces: SIGKILL to the group on POSIX, or
  `taskkill /PID <pid> /T /F` on Windows while the spawned process still runs.
  After 5 s it rejects, naming the pid, and it can be called again.
- **Gone** (`isGone`) means that the spawned process exited and, on POSIX, its
  process group is empty. On Windows it means the process exited and its stdio
  closed. It does not wait for stdio to close on POSIX, because a grandchild can
  hold stdout open. Once proven, it is latched: the remembered pid and group are
  never read or signalled again, because an emptied group's id can be reused.
- Windows: the forced tree kill and its proof are covered by unit tests of
  their command and decisions only. No Windows host ran them.
- Because `detached` also starts a new session on POSIX, a terminal Ctrl+C on a
  dev server no longer reaches the Codex app-servers directly. Server shutdown
  closes them.

**Observed with real Codex** (0.171.0, Linux):

- Codex runs shell commands in process groups of their own. They are not in the
  app-server's group, so the group signals of a stop do not reach them.
- The native app-server exits by itself about 150 ms after its `codex.js`
  wrapper dies, so a wrapper death is one more lost process, not an orphan that
  keeps serving.
- A crash during an active turn clears the turn, and the run recovers. The
  "unresolved cleanup" lock of the earlier code needed a crash while an input
  was pending (`turn/start` sent, no outcome yet). The gated live suite
  `tests/e2e/runtime/codex-runtime/codex-app-server-lost-process-live.e2e.test.ts`
  (`RUN_CODEX_E2E=1`, POSIX) reproduces it with a fault-injecting launch
  command.

**A `codex` that cannot run** (autobyteus-68). `CodexAppServerClient`
remembers the error its process ended with, and every later request gets it, so
a start fails the same way whether its first request comes before or after the
process ended. Two cases read "Codex App Server isn't installed on this node.
Install it in Settings → Agent Runtimes.": the program is not there (`ENOENT`
while the folder exists), and it exits with 127 before it answered anything
(the shell's "command not found", also what the placeholder of a runtime that
is not installed returns). Any other exit keeps "Codex app server process
closed unexpectedly (…)", and the log keeps the command, folder and
descriptors. A write to the stdin of a process that has ended is logged and
does not end the server.

**Server log.** Each lifecycle event is one line from `console.warn` or
`console.error`, in the form
`[CodexAppServerClientManager] <event> runtime=codex_app_server cwd="<folder>" <fields>`.
An undefined field prints `unknown`, a pid with no spawned process prints
`none`, and `cause` is a JSON string. For example:
`generation-exited-unexpectedly runtime=codex_app_server cwd="…/shared-workspace" pid=87076 code=null signal=SIGKILL holders=2 cause="Codex app server process closed unexpectedly (SIGKILL)."`

| Event | Level | Fields | When |
| --- | --- | --- | --- |
| `generation-exited-unexpectedly` | warn | `pid`, `code`, `signal`, `holders`, `cause` | The app-server exited without a close by the manager |
| `generation-close-failed` | warn | `pid`, `holders`, `cause` | A close did not confirm the app-server gone within its bound |
| `generation-forced-exit` | warn | `pid` | A start retried a failed predecessor close, and that second close succeeded |
| `start-waited-for-previous` | warn | `previousPid`, `waitedMs` | A start waited for an earlier generation of its folder to be gone |
| `start-refused` | error | `previousPid`, `cause` | An earlier app-server was still not gone after both closes: the refusal above |

### Serialized input submission and active-turn steering

`CodexThread.submitInput(...)` is the single owner of Codex input method
selection and serializes concurrent submissions. After readiness, an idle
thread sends `turn/start`; a thread with identified active turn A sends only
`turn/steer` with `expectedTurnId: A`. Callers do not select the method or
supply their own expected turn, and a rejected/mismatched steer must never fall
back to `turn/start` and create a phantom B. Codex reads a steered message at
once, also while a command runs; the other runtimes are compared in
[When A Busy Agent Reads A Message](./agent_execution.md#when-a-busy-agent-reads-a-message).

Start and steer responses use separate strict response parsers. A start response
installs its returned turn only when start/terminal notifications have not
already reconciled it. A successful steer must return A, preserves A for input
and memory correlation, and performs no new lifecycle transition. Provider
terminal/interrupt/error notifications remain lifecycle authority; a terminal
event processed while a request is in flight cannot be undone by its later
response. Structured submission failures cross the backend operation result so
command handlers can surface the provider code and message without inventing
status.

## Model Catalog, Reasoning Effort, And Fast Mode Configuration

Codex launch-time model configuration is driven by the Codex App Server
`model/list` response and carried through the existing AutoByteus `llmConfig`
field. No Codex-specific GraphQL or database field is introduced for these
model settings.

- `supportedReasoningEfforts` / `supported_reasoning_efforts` is normalized to
  the existing model-scoped `reasoning_effort` enum parameter. AutoByteus
  preserves each trimmed non-empty App Server value in first-seen order and
  does not filter or lowercase it through a product-wide reasoning-effort
  allowlist. The selected model's App Server row remains the capability
  authority, so values such as `max`, `ultra`, or future values appear only for
  models that advertise them.
- `defaultReasoningEffort` / `default_reasoning_effort` is normalized as the
  schema default. The frontend displays that default as the effective reasoning
  value and **Thinking** state, opens **Advanced** for that ON default, and still
  leaves unset `llmConfig.reasoning_effort` as null so the Codex App Server can
  apply its own model default.
- An explicit `llmConfig.reasoning_effort` is trimmed and carried without
  lowercasing or capability filtering through `CodexThreadConfig` to App Server
  `turn/start.effort`. Empty, whitespace-only, and non-string values remain
  null. App Server decides whether a directly submitted non-empty value is
  supported; thread bootstrap does not own a duplicate capability cache or a
  second `model/list` lookup.
- Canonical structured `serviceTiers` metadata is the capability authority for
  Fast mode. A tier entry whose trimmed, case-normalized `id` is `priority`
  adds a `service_tier` enum parameter labeled **Fast mode**. Deprecated
  `additionalSpeedTiers` / `additional_speed_tiers` metadata is not consulted.
  Only the AutoByteus product/runtime value `fast` is exposed; leaving the
  control at Default/off omits the setting and preserves Codex's default
  service tier.
- Backend normalization accepts only `llmConfig.service_tier === "fast"` for
  this feature. Unsupported values such as `flex` or arbitrary strings, and
  camelCase caller attempts such as `serviceTier`, are ignored before requests
  reach the Codex App Server.
- `reasoning_effort` and `service_tier` are independent. A run can carry, for
  example, `{ reasoning_effort: "high", service_tier: "fast" }`.
- When selected, `service_tier: "fast"` is resolved into
  `CodexThreadConfig.serviceTier` and sent as App Server `serviceTier` on
  `thread/start`, `thread/resume`, and `turn/start` so launch, restore, and
  subsequent turns stay aligned with the Codex service-tier contract.

The frontend renders the normalized schema in existing agent, team, default
launch, and member-override configuration surfaces. If the selected model's
schema no longer includes `service_tier`, the frontend sanitizes stale
`llmConfig.service_tier` before launch rather than carrying Fast mode into an
unsupported model.

## Server-Owned Durable Memory

Codex runtime runs now receive server-owned durable memory in addition to Codex-native thread history.

- Standalone Codex runs write under `memory/agents/<runId>/...`.
- Codex Team members write under their resolved canonical `memoryDir`: direct
  members use `memory/agent_teams/<rootTeamRunId>/<memberRunId>/...`, nested
  members append physical ancestor TeamRun ids before the AgentRun id, and
  task-Agent runs append the task AgentRun id within the same resolved physical
  Team scope. Callers use `AgentMemoryLocationService`; they do not derive a
  directory from the logical member address.
- `AgentRunManager` attaches the raw-trace-only `AgentRunMemoryRecorder`; the recorder captures user input the `AgentRun` forwards (posted, or committed from a held teammate slot) plus normalized assistant, reasoning, and tool `AgentRunEvent`s.
- `ExternalRuntimeMemoryWriter` writes shared `RawTraceItem` rows through the `autobyteus-ts` `RunMemoryFileStore` primitives and restores sequencing/tool lifecycle from active plus complete rotated traces. It never loads or persists a WorkingContext snapshot; Codex thread state owns continuation.

New Codex tool traces use the shared split physical contract. A `tool_call`
owns compound `(turn_id, tool_call_id)` identity, canonical name, and explicit
arguments. Its separate `tool_result` owns the same identity plus physically
present result/error keys, repeats the matched call's verified canonical name,
and omits arguments. The accumulator reconstructs call-written/result-written
state from active plus complete rotated segments, suppresses duplicate
terminals, and never rewrites the call into a combined terminal row. When a
terminal supplies a non-empty name, it must match the canonical lifecycle name;
a conflict is logged and skipped without completion. A name-omitting terminal
uses the matched lifecycle name.

Codex command projection preserves the stable App Server working-directory
fact. A `commandExecution` item is normalized to canonical `run_bash`
arguments with its exact `command` and, when supplied, its exact item `cwd`.
The corresponding command-approval request uses the request's top-level
`command` and `cwd`. The raw model-facing `workdir` field is not a canonical
projection source, and the server does not execute or reroute the normalized
`run_bash` call. Consequently, new local tool-call traces naturally retain
`cwd` inside their existing arguments object, while older command-only traces
remain directly readable and are not backfilled.

Failed `commandExecution` items also preserve the provider's actionable
terminal diagnostic in the existing canonical failed-tool `error` string. A
non-empty explicit provider `error` or `message`, including supported structured
result error content, remains authoritative. When no explicit error exists,
non-empty `aggregatedOutput` is used and a valid non-zero
integer `exitCode` is appended on its own `Exit code: <code>` line. A non-zero
exit code without useful output becomes `Command exited with code <code>.`;
only a command failure with no supported detail keeps the generic
`Tool execution failed.` fallback. Empty strings and `exitCode: 0` do not
manufacture a diagnostic. This is content projection only: the command remains
failed, no raw provider envelope or fabricated native `TerminalResult` is
exposed, and unrelated tool families retain their existing error mapping.

The same normalized error flows through standalone and Team transport and is
written as `tool_error` by the local raw-trace recorder. Newly recorded runs
therefore replay the actionable diagnostic through the normal local projection;
older generic strings remain readable and are not rewritten or backfilled.

Call timing follows provider argument readiness. Ordinary Codex command, file,
dynamic, and MCP starts with explicit argument objects are written early. A
hosted `webSearch` placeholder start omits `arguments` and creates no raw tool
row, but its normalized start still establishes the live ordered card and
flushes reasoning that preceded it. The terminal action supplies authoritative
query/open/find arguments, so storage appends the call first and then the
minimal result without splitting reasoning written after the card. A genuinely
result-first terminal still flushes before the inferred call. An explicit `{}`
is a valid no-argument call. The shared accumulator does not parse raw Codex
items or branch on `search_web`; presence semantics belong to the converter.

This memory is the normal run-history display replay source and is also useful
for inspection and future offline analyzers. It is **not** Codex runtime memory
management: AutoByteus does not retrieve these traces for Codex, inject them
into Codex prompts, replace Codex session state, or run semantic compaction
inside the Codex execution path.

Codex provider/session compaction metadata is treated as provider-owned context management, not AutoByteus semantic compaction. Current Codex `contextCompaction` item lifecycle events normalize at the Codex converter boundary into `COMPACTION_STATUS` provider-boundary payloads: `item/started` emits non-rotating in-progress provenance, and `item/completed` emits a completed rotation-eligible boundary. Raw Responses `type = "context_compaction"`, older raw Responses `type = "compaction"`, and deprecated `thread/compacted` also normalize to completed provider-boundary payloads and dedupe with the item lifecycle boundary when they report the same compaction. `compaction_trigger` is not a completed boundary and must not write a marker or rotate raw traces. Codex sends no `item/completed` for a compaction whose turn ends first: an interrupted turn ends with `turn/completed` status `interrupted` and the started item simply stays open. `CodexProviderCompactionStatusProjector` therefore remembers each started `contextCompaction` item (by item id, with its turn and thread) until a completed boundary with the same id arrives. When the turn ends first (`turn/completed` of any status, or a terminal turn error), the runtime ends (terminal runtime error, including Codex app-server close), or the run is terminated (`CodexAgentRunBackend.terminateRun`, published before the thread is terminated and listeners detach), each still-open compaction is closed by one non-rotating `codex.context_compaction_abandoned` status with status `failed`, the same `provider_event_id` (item id), boundary key `codex:<thread>:<item>:failed` and an `error_message` naming the reason. The close is emitted before the turn or error event that caused it, so live and history views end the same compaction activity as failed. It never rotates raw traces. Normal `AgentRun` termination (UI Terminate, an application's terminate and server shutdown) first interrupts the active turn, then waits for it to end before `CodexAgentRunBackend.terminateRun` (see `agent_execution.md`, "Stop now"), so a compaction running at Terminate ends with its interrupted turn and is closed by the turn-end close above. The `run_terminated` close is a defensive path for a backend terminated with a compaction still open. Historical open markers are not rewritten. The server recorder writes provider-boundary provenance and may rotate settled active raw traces before rotation-eligible markers into complete segmented archive entries. It must not create semantic/episodic memory, rewrite trace content, drop trace history, retrieve memory for Codex, or inject memory back into Codex.

## Sandbox Mode Configuration

Codex filesystem sandbox behavior is controlled by the Codex-specific server setting
`CODEX_APP_SERVER_SANDBOX`.

- Supported canonical values are `read-only`, `workspace-write`, and `danger-full-access`.
- `workspace-write` is the default when the setting is absent or invalid.
- `danger-full-access` disables filesystem sandboxing and should only be used for trusted tasks and environments.
- The Settings page exposes the common user decision through **Server Settings -> Basics -> Codex full access**: toggle on saves `danger-full-access`, and toggle off saves `workspace-write`. The Advanced Settings raw table also treats `CODEX_APP_SERVER_SANDBOX` as a predefined editable, non-deletable setting and rejects values outside the canonical set.
- Saved changes flow through the existing server-settings persistence path and are read by future/new Codex thread bootstrap or restore paths. Already-active Codex sessions are not mutated in place.
- The saved sandbox setting is the default for non-auto-approved Codex runs.
  Codex run launch `autoExecuteTools=true` is a separate high-trust per-run
  policy for both standalone and team-member runs: thread create/restore uses
  effective `danger-full-access` and `approvalPolicy = "never"` even when the
  saved full-access setting is off, and runtime command/file/MCP/permission
  requests are auto-accepted or session-granted. Leave auto-approve off when the
  run should remain on visible manual approval gates.
- Team-member auto-approval does not own team communication routing. A valid
  team context automatically adds `get_handoff_rules`, `send_message_to`, and
  `delegate_task` to effective exposure, while team-owned handlers, current
  rosters, and recipient or target validation still constrain each call. Other
  tools remain configured and availability-gated.

- The thread `config` key `sandbox_workspace_write` is built by one owner,
  `buildCodexSandboxWorkspaceWriteConfig`
  (`src/agent-execution/backends/codex/backend/codex-sandbox-workspace-write-config.ts`), for
  `workspace-write` runs only: `network_access: true` for a run with integration variables
  ([Credential Proxy](./credential_proxy.md)) and `writable_roots: [<agent folder>, <global folder>]`, the agent's
  semantic memory and the node's global one ([Agent Memory](./agent_memory.md#semantic-memory)), so the agent can
  write both outside the working directory. Every agent has them, so every `workspace-write` run has the key. `read-only` stays read-only; `danger-full-access` needs nothing.

Server-side semantics are owned by
`src/runtime-management/codex/codex-sandbox-mode-setting.ts` so the settings
service, create-session bootstrap, and restore-session history path share one
key/default/value-list/normalization source.

## Key Backend Components

Agent runtime:

- `src/agent-execution/backends/codex/backend/codex-agent-run-backend-factory.ts`
- `src/agent-execution/backends/codex/backend/codex-agent-run-backend.ts`
- `src/agent-execution/backends/codex/backend/codex-thread-bootstrapper.ts`

Thread/runtime bridge:

- `src/runtime-management/codex/codex-sandbox-mode-setting.ts`
- `src/agent-execution/backends/codex/thread/codex-thread.ts`
- `src/agent-execution/backends/codex/thread/codex-client-thread-router.ts`
- `src/runtime-management/codex/client/codex-app-server-client.ts`
- `src/runtime-management/codex/client/codex-app-server-client-manager.ts`

Event normalization:

- `src/agent-execution/backends/codex/events/codex-thread-event-converter.ts`
- `src/agent-execution/backends/codex/events/codex-item-event-converter.ts`
- `src/agent-execution/backends/codex/events/codex-raw-response-event-converter.ts`
- `src/agent-execution/backends/codex/events/codex-thread-lifecycle-event-converter.ts`
- `src/agent-memory/services/provider-compaction-boundary-recorder.ts`
- Detailed raw-event audit table: `docs/design/codex_raw_event_mapping.md`

Team runtime:

- `src/agent-team-execution/backends/mixed/mixed-team-manager.ts`
- `src/agent-team-execution/backends/mixed/mixed-team-run-backend-factory.ts`
- `src/agent-team-execution/backends/mixed/members/mixed-agent-member-handle.ts`
- `src/agent-execution/backends/codex/team-communication/team-member-codex-thread-bootstrap-strategy.ts`
- `src/agent-execution/backends/codex/agent-tools-mcp/codex-agent-tools-mcp-materializer.ts`
- `src/agent-execution/backends/codex/agent-tools-mcp/codex-agent-tools-mcp-event-payload.ts`
- `src/agent-tools/mcp`
- `src/agent-tools/mcp/providers`

## Skills

Configured runtime skills are first resolved by
`SkillService.resolveConfiguredSkillBindingsForAgent(...)`. Each safe configured
name remains in order as either a resolved contextual `Skill` or an unresolved
name that still requires stale-path reconciliation. Resolved bindings can point
at package-private agent skills, owning-team shared skills for team-local
members, or configured global skill-directory fallback skills. Package skills
may also appear in the normal Skills catalog for browsing, but Codex
materialization uses the contextual binding rather than a package-wide catalog
lookup.

Bindings with a resolved skill are then preflighted against Codex `skills/list`
for the run working directory; unresolved safe names still reach workspace-path
reconciliation.

- If Codex already discovers an enabled skill with the logical `name`,
  AutoByteus does not create a missing workspace entry, but it still reconciles
  an existing broken canonical path for that configured name.
- If the resolved skill name is not discoverable, AutoByteus materializes a
  runtime-owned whole-directory symlink into the run workspace at
  `.codex/skills/<sanitized-skill-name>`.
- The symlink target is the already-resolved `Skill.rootPath`. For imported
  shared-agent package skills, that is the canonical
  `agents/<agent-id>/skills/<skill-name>` package skill root.
- If the discovery probe fails, AutoByteus falls back to the runtime-owned
  workspace symlink path instead of blocking bootstrap.
- The same planner (`codex-workspace-skill-request-planner.ts`) plans a skill
  added to a running agent's definition, through the run's `RunWorkspaceSkills`
  (see [Agent Execution](./agent_execution.md#skills-added-to-a-running-agents-definition)).
  Whether a live thread lists the new folder is not proven; the skill notice gives
  the agent its path.
- A broken workspace symlink is rechecked and repaired link-only to the current
  resolved source. If the configured name is safe but no source now resolves,
  only the broken link is removed and the optional skill is warned about and
  omitted.
- Live different-target symlinks and non-symlink files/directories remain fatal,
  non-destructive collisions. Same-source links are reusable, and runtime-owned
  links are removed only after the final holder releases them and the link still
  targets the owned source.
- The runtime-owned workspace path is an intuitive
  `.codex/skills/<sanitized-skill-name>` directory symlink to the original source
  root. AutoByteus does not add the old hash suffix, does not generate
  `agents/openai.yaml`, and does not write ownership markers into the source
  tree.
- Team-shared relative links continue to work because Codex resolves through the
  source root, so no mirrored `.codex/shared/...` path is created.
- Duplicate configured skill names remain product-excluded. Codex does not
  disambiguate them during provider discovery; the shared materializer keys the
  canonical path and fails closed if callers attempt to acquire that path from
  different sources.

Durable E2E coverage exercises the runtime boundary with the real
`CodexThreadBootstrapper` and shared `WorkspaceSkillMaterializer`: imported
shared-agent canonical single-skill and multi-skill package layouts resolve into
`.codex/skills/<skill-name>` symlinks that point at the exact package source
roots, while live Codex coverage also proves a discoverable logical name with a
broken canonical link is repaired and started with the selected model unchanged.

Relevant owners:

- `src/agent-execution/backends/codex/backend/codex-thread-bootstrapper.ts`
- `src/agent-execution/backends/codex/codex-workspace-skill-materializer.ts`
- `src/agent-execution/backends/shared/workspace-skill-materializer.ts`
- `src/skills/services/configured-agent-skill-resolver.ts`

This keeps Codex skill loading aligned with the Codex filesystem contract instead of injecting skill content into prompts at the server boundary.

## Projection / History

Normal Codex UI history uses the same local application-owned replay trace as
all other runtimes. The agent stream snapshot and `agentRunHistoryPage` do not
call, fall back to, or merge with Codex native `thread/read` history for display (no code reads it at all since
autobyteus-609). If local
replay traces are absent or incomplete, focused Codex UI history may be empty
or incomplete. That is the accepted display boundary.

Relevant display components:

- `src/run-history/projection/providers/local-memory-run-view-projection-provider.ts`
- `src/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts`
- `src/run-history/services/agent-run-view-projection-service.ts`
- `src/run-history/services/team-member-run-view-projection-service.ts`

Shared Codex component:

- `src/agent-execution/backends/codex/items/codex-tool-item-family.ts`

The normal display projection path uses:

- domain run ids for AutoByteus-owned identity;
- explicit `memoryDir` basenames for standalone and resolved root-hierarchical
  team-member local replay reads;
- Codex thread ids only as runtime-native metadata, not as display-source
  selectors.

For Codex live streams, the provider adapter closes each content-bearing logical
reasoning block through the generic `SEGMENT_END(reasoning)` lifecycle before
the real transcript/lifecycle boundary that ended it. The server-owned memory
recorder and `RuntimeMemoryEventAccumulator` flush that exact block at the end
event, before a new ordered tool card, assistant text, turn transition, or
terminal error is applied. The accumulator's existing generic visible-write
flushes remain idempotent safeguards, not a substitute for provider lifecycle
completion. This ordering lets restart/history reload show thinking rows before
the corresponding local replay tool cards or assistant text without duplicating
the reasoning record. An abnormal provider/process disappearance that supplies
neither a supported boundary nor a terminal error is not speculatively repaired
from Codex native history.

Tool replay uses one complete-corpus logical interaction per compound identity.
New minimal results carry the verified canonical name locally and obtain
arguments from their call even when rotation places the pair in different
files. Historical name-less results and result-side name/argument supersets
remain readable; supersets can override historical call metadata only inside
the read projection. That overlay is never used to decide a new write.

`AgentRunViewProjectionService` owns the source-authority policy and always
reads a run's history from local memory through `LocalMemoryRunViewProjectionProvider`,
regardless of `runtimeKind`. It has no runtime-native branch, no local/native merge path, and no recovery
from native thread history when local replay is missing.

`TeamMemberRunViewProjectionService` resolves team/member metadata, including
the member memory directory, and delegates to `AgentRunViewProjectionService`.
It must not read member raw traces as a second projection beside another source
and must not pass Codex native provider output into focused member history.

Codex tool families (`dynamicToolCall`, `mcpToolCall`, `webSearch`, `commandExecution`,
`fileChange`) reach the replay trace only through the live normalization above: a
reload shows what the recorder wrote. Missing Codex display rows after reload are
fixed in the live normalized event and local raw-trace recording path, so the
application-owned replay trace contains the expected reasoning/tool/text facts. A call
the user stopped is stored by the shared tool trace sequencer and reads back as
"Stopped" like every runtime's (see [Run History](./run_history.md)).

Projection consumers must apply conversation and Activity rows as one replay
bundle. If a subscribed live context is preserved during reopen, the frontend
must preserve both the live conversation and the live Activity feed instead of
hydrating Activity-only rows from projection. Team reopen may hydrate projected
Activity only for newly materialized member contexts whose projected
conversation is being applied.

## Event-Normalization Rules

- Raw Codex event interpretation stays inside `src/agent-execution/backends/codex/events/`.
- Stable `commandExecution` start/completion items and command-approval
  requests normalize to `run_bash` with exact canonical `command` and `cwd`
  arguments when supplied. Missing `cwd` remains absent; raw model-facing
  `workdir` is not promoted, and normalization never executes the command.
- A failed `commandExecution` completion keeps the existing failed lifecycle
  shape and chooses one canonical error string: non-empty explicit provider
  error/message or structured result error, then non-empty aggregated command output with a valid non-zero
  exit-code line when present, then exit-code-only detail, and finally the
  generic fallback. Successful, denied, interrupted, and non-command tool
  families do not use this command-failure synthesis.
- Completed Codex reasoning snapshots are grouped under one allocator-owned
  logical segment id per active turn. A real ordered boundary emits exactly one
  status-neutral `SEGMENT_END(reasoning)` for that id before the boundary's own
  event(s). Real boundaries include user/non-reasoning transcript items,
  assistant text, first creation of an ordered tool card (including a
  result-first creation), turn completion/start, and terminal error. Matching
  updates to an already-positioned tool card and provider-maintenance/no-effect
  events do not close the block. A completed snapshot without a correlatable
  turn emits adjacent content/end events with the same id and `turn_id: null`.
  Turn-start/error global cleanup closes every active content-bearing block in
  deterministic order. Generic transport, frontend retention, and memory code
  must consume this lifecycle without adding Codex-specific completion logic.
- `item/started` / `item/completed` with `item.type = dynamicToolCall` are the authoritative raw owners for non-migrated Codex dynamic-tool execution lifecycle. The converter emits display segments and execution lifecycle separately: start produces `SEGMENT_START(tool_call)` plus `TOOL_EXECUTION_STARTED`, and completion produces exactly one terminal `TOOL_EXECUTION_SUCCEEDED` or `TOOL_EXECUTION_FAILED` before `SEGMENT_END(tool_call)`.
- `item/started` with `item.type = mcpToolCall` follows the split surface and is the canonical start authority for storage-only memory. `item/completed(mcpToolCall)` closes the display segment, while `codex/local/mcpToolExecutionCompleted` emits exactly one terminal lifecycle event enriched with the pending call's canonicalized tool name, turn id, and arguments. Those terminal fields serve live lifecycle consumers and missing-call materialization; the recorder verifies any supplied terminal name against lifecycle state, persists that canonical name on the raw result, and continues to keep arguments call-only.
- `item/started` / `item/completed` with `item.type = webSearch` are the authoritative raw owners for Codex built-in `search_web` execution lifecycle. The converter emits the same separated transcript and lifecycle surfaces: start produces `SEGMENT_START(tool_call, tool_name=search_web)` plus `TOOL_EXECUTION_STARTED(search_web)` but omits `arguments` for a provider placeholder; completion supplies the authoritative action arguments in exactly one terminal lifecycle event before `SEGMENT_END(tool_call)`. Storage therefore defers the call until terminal readiness instead of persisting placeholder `{}`.
- Raw `function_call_output` remains diagnostic `TOOL_LOG` output for dynamic tools. It is not the terminal lifecycle authority and must not be used as a substitute for success/error Activity state.
- Browser/media/task-delegation/communication/published-artifact tools from
  `autobyteus_agent_tools` use the MCP lifecycle path, not Codex
  `dynamicToolCall`.
- `item/started` / `item/completed` with `item.type = fileChange` are the authoritative raw owners for Codex `edit_file` lifecycle. After conversion, `AgentRunEventPipeline` derives the Artifacts-tab `FILE_CHANGE` event; Codex frontend code must not infer artifacts from supplemental diff events.
- A model-facing Codex built-in such as `apply_patch`, the native
  `item/fileChange` / `file_change` protocol family, and AutoByteus's normalized
  `edit_file` lifecycle name are three distinct layers. Neither built-in nor
  normalized name is an Agent Tools MCP route merely because a prompt uses the
  built-in and runtime evidence later contains `edit_file`.
- Codex may expose multiple start-like normalized facts for one file operation. Duplicate identical interim `FILE_CHANGE` `pending` updates for the same path/source invocation are acceptable when idempotent, followed by terminal `available`/`failed`, and the run-file-changes projection remains one row.
- `turn/diff/updated` is treated as supplemental diff information and is intentionally not promoted into lifecycle or artifact ownership.
- `rawResponseItem/completed` for custom tool completions is not the authoritative owner of `apply_patch` file mutation state.
- The durable raw-event mapping table lives in `docs/design/codex_raw_event_mapping.md` and should be updated before adding new Codex raw-event handling.

## Operational Notes

- Approval requests, tool calls, file changes, and final-answer deltas are all normalized into the standard runtime event spine.
- In practice, Codex may emit visible final-answer text only after reasoning finishes, which can make text streaming appear as a late burst even though lifecycle/tool events are still live.
- Large long-running Codex turns can also become bursty and include long silent gaps at the native `codex app-server` layer; when debugging attribution, compare native raw deltas with backend `SEGMENT_CONTENT` cadence before blaming the AutoByteus bridge.
- Team member runtime identity is server-allocated and opaque; route keys/member paths remain the team routing identity, and Codex thread ids are stored separately as runtime-native references.
- Raw-trace-only Codex memory appends active raw traces for normal user/assistant/tool records. Dynamic tools, MCP tool calls, and built-in tool-like items such as `search_web` are recorded from normalized lifecycle events as a strict call plus minimal terminal result; display `SEGMENT_*` events alone are not treated as memory tool-result authority. Existing historical raw rows are read directly and are not rewritten or backfilled, and Memory Sync behavior is unchanged. The required startup migration removes only exact current-metadata-classified pre-cutover Codex/Claude snapshot copies; native, imported, unclassified, invalid-metadata, and task-like copies are preserved, and reported failures remain retryable without blocking current raw recording. Provider compaction boundaries may additionally rotate settled active raw traces into segmented archive entries while leaving the boundary marker active. There is no Codex semantic compaction, archive compression, total-storage retention window, or current external snapshot path.
- Raw Codex debug capture is available through `CODEX_THREAD_RAW_EVENT_LOG_DIR`; see `docs/design/codex_raw_event_mapping.md` for the audit workflow and file format.

### Codex built-in multi-agent override

`parseArgs()` in
`src/runtime-management/codex/client/codex-app-server-launch-config.ts` builds
the arguments for each new AutoByteus-owned Codex app-server. It selects the
default `app-server`, a valid string-array `CODEX_APP_SERVER_ARGS_JSON`, or the
existing whitespace-split `CODEX_APP_SERVER_ARGS` fallback, then appends exactly:

```text
-c agents.enabled=false
```

- **Policy precedence.** The final pair overrides conflicting file settings
  and earlier custom arguments such as `-c agents.enabled=true`. JSON selection,
  custom command/base arguments and request timeout behavior are unchanged.
  AutoByteus does not write the user's Codex config or authentication files;
  standalone Codex usage keeps its own settings.
- **Native versus external collaboration.** This suppresses Codex's native
  `collaboration.*` tools and accompanying native multi-agent role/mode prompt
  in the tested contexts. AutoByteus's thread-scoped MCP collaboration,
  including `get_handoff_rules`, `send_message_to` and `delegate_task`, remains
  separately exposed under existing grants. It does not remove external MCP
  servers inherited from Codex configuration or change provider authentication.
- **Lifecycle boundary.** The policy applies when ordinary acquisition launches
  a new workspace-scoped client generation, including after Stop/restore.
  Reused, already-running clients are not retrofitted or forcibly restarted.
  Stored AgentRun/Codex thread IDs and history are unchanged; no migration or
  configuration reset is required. A raw explicit per-thread
  `agents.enabled=true` can override a process default; the supported product
  materializer currently supplies MCP configuration only.
- **Historical failure, not a compatibility fallback.** The previous appended
  `features.multi_agent=false` / `features.multi_agent_v2=false` controls were
  accepted but still exposed native collaboration in measured contexts,
  contributing to the prior FAPI-013 worker-message failure. They are replaced,
  not combined with the effective control. The prior completed ticket's
  deferred AC-017 receipt remains historical; this correction does not rewrite
  it or claim an upstream issue/version fix.
- **Measured support and limits (2026-10-06).** Changed-source production-manager
  captures on Codex 0.160.1 / GPT-6.1-Sol show zero native collaboration
  declarations/role tags for default, string and JSON launches with enabled
  conflicts, while the positive control exposes six native tools and the same
  ordinary definitions. A current-built Studio/public HTTP/WS Team lifecycle
  completes fresh/restored live inventories with no native collaboration;
  actual same-thread MCP definitions and read-only calls establish preserved
  external tools, not the model's deferred-tool self-report. Historical 0.160.0
  evidence is controlled request capture only. These checks do not certify
  native spawn enforcement, successful AutoByteus delegation/message delivery,
  every binary/model/OS, packaged restart/upgrade or explicit user verification.

The durable no-auth regression is
`tests/integration/runtime-management/codex/client/codex-native-multi-agent-disabled.integration.test.ts`:
enable `RUN_CODEX_NATIVE_SURFACE_TESTS=1` and run it with the documented Vitest
command. It captures actual provider declarations, deliberately returns HTTP
400 without inference, checks workspace leases and closes its owned resources;
an ungated skip is not suppression proof. The separate
`tests/e2e/runtime/codex-runtime/codex-native-multi-agent-disabled.e2e.test.ts` requires current
prebuild/build, explicit `RUN_CODEX_E2E=1` and
`RUN_CODEX_NATIVE_POLICY_LIVE=1`, plus `CODEX_NATIVE_POLICY_AUTH_FILE` pointing
to a logged-in external Codex auth file. It uses a protected temporary auth
copy, disposable Studio data and two bounded live model turns; never substitute
the user's running app/data. Follow `TESTING.md` isolation and exact cleanup.

## Validation Notes

- Durable long-turn attribution probes live under `tests/integration/runtime-execution/codex-app-server/thread/`.
- `codex-raw-vs-backend-cadence.probe.test.ts` compares native raw `item/agentMessage/delta` cadence with backend `SEGMENT_CONTENT` cadence in the same run.
- `codex-long-turn-cadence.probe.test.ts` records backend long-turn event cadence over time.
- `tests/e2e/runtime/collaboration/mixed-task-delegation.e2e.test.ts` and
  `mixed-task-delegation-approval-and-team.e2e.test.ts` are the gated live proof
  of a delegated copy's lifecycle under the Collaboration Model (CM-5, CM-7,
  CM-13; since autobyteus-702). A standalone Claude delegator delegates to a
  catalog agent whose default launch is the runtime under test; the copy is read
  on its own stream and `/ws/run-status`. Per runtime: the copy replies, is
  idle-shut-down one grace period (60 s) after it is quiet, an unrelated run's
  message by its run ID is refused (`TARGET_AGENT_RUN_NOT_ACTIVE`) and wakes
  nothing, and the delegator's message wakes it with its conversation; stopping
  the delegator stops nothing it delegated to, and the restored delegator wakes
  the copy; a copy waiting for tool approval past the grace period is not shut
  down. On Claude also: a delegated Team copy idles out as a whole, wakes through
  its coordinator, and a grandchild wakes its idle-shut-down coordinator. Each
  runtime has its own gate: `RUN_CLAUDE_E2E=1`, `RUN_CODEX_E2E=1` (with
  `CODEX_HOME` a throwaway folder that links the login's `auth.json`; model
  `CODEX_E2E_MODEL`, default `gpt-6.1-terra` at medium) and `RUN_DEEPSEEK_E2E=1`
  (the AutoByteus runtime over DeepSeek from the test vault); every case needs the
  Claude CLI and the test vault (the delegator uses the test-only loopback
  provider and a throwaway `CLAUDE_CONFIG_DIR`). The headers give the commands. The runtimes
  covered are Claude (`haiku`), Codex (`gpt-6.1-terra`) and AutoByteus
  (`deepseek-v4-flash`). LM Studio is not covered: a run would load a local model
  into the user's LM Studio, which needs the owner's OK to load it just-in-time and
  unload it after.
- `tests/e2e/runtime/codex-runtime/codex-app-server-lost-process-live.e2e.test.ts` is the
  gated live proof of [App-server generations per folder](#app-server-generations-per-folder),
  with real Codex on the built server. It kills the app-server under two runs in
  one folder (execve form, wrapper form, and an input in flight), and checks
  that both runs answer again on a new generation, that the exit is logged, and
  that the old process group is empty. Gate `RUN_CODEX_E2E=1`, POSIX only; build
  the server first; the command is in the file header. The client's stop against
  real processes (the ignored SIGTERM, a grandchild holding stdout, a forwarding
  wrapper, a group whose leader exited) is in
  `tests/integration/runtime-management/codex/client/codex-app-server-client.integration.test.ts`.
  It runs ungated on POSIX; the live-transport cases in the same file need
  `RUN_CODEX_E2E=1`. The manager's wait, refusal, forced close and log lines are
  unit-tested in `tests/unit/runtime-management/codex/client/codex-app-server-client-manager.test.ts`.
- These live probes are intentionally opt-in and require the matching local
  runtime prerequisites; they must not become default CI prerequisites.

## MCP Mode

MCP-based Codex remains a valid optional path when you want Codex as a tool rather than a runtime:

- use MCP mode when Codex should be one tool among others inside an AutoByteus-native agent
- use `codex_app_server` when Codex itself should own the run/thread lifecycle

The native runtime is the canonical integration path for run history, restore, projection, approvals, and team-member runtime orchestration.
