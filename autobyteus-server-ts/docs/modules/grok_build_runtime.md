# Grok Build Runtime

## Scope and ownership

`grok_build` ("Grok Build") is the fifth Agent runtime, alongside native
`autobyteus`, `codex_app_server`, `claude_agent_sdk`, and `antigravity_cli`.
It drives the user's locally installed xAI `grok` CLI in ACP (Agent Client
Protocol) stdio agent mode. It is available to standalone Agents, flat Team
members, and direct or Team-nested AgentOrg members. Its provider factory is
wired into both the General and the Application run execution profiles.
`AgentRunManager` creates and restores it through the ordinary
manager/factory boundary; Team and Org orchestration keep their normal
topology, exact member addresses, and scoped Agent Tools sessions.

The integration has two layers:

- a **runtime-neutral ACP layer** that can drive any ACP agent over stdio; and
- a **Grok profile** that holds everything xAI-specific.

A future ACP agent is added as a new runtime kind plus a new profile, not as a
new backend. The product does not offer a generic user-selectable "ACP
runtime".

### Source layout

| Path (`src/`) | Layer | Owns |
| --- | --- | --- |
| `runtime-management/acp/` | ACP (neutral) | `AcpAgentProcess` (child spawn, Node↔Web stream bridge, stderr drain, exit, stop), `AcpClientConnection` (one `@agentclientprotocol/sdk` `ClientSideConnection` per process, `initialize` (90 s, `AGENT_START_TIMEOUT_MS`, the one start-up bound of every ACP agent) and the other short requests (30 s, `REQUEST_TIMEOUT_MS`; session opens keep 120 s, prompts have none), per-`sessionId` callback routing, an optional listener for notifications that carry no session (`onConnectionNotification`, used only by the discovery handshake; a run registers none, so connection-wide notifications stay dropped there), buffering for sessions still being opened; an inbound stage hands every notification to its session synchronously and in wire order, before a later frame, a response included, reaches the SDK: a `session/prompt` response can no longer overtake the notifications that preceded it), `AcpAgentCapabilities` (standard `initialize` fields + `requiredFor({restore, mcp})`), launch-profile contract, initialize-only discovery handshake, `acp-error-message.ts` |
| `agent-execution/backends/acp/` | ACP (neutral) | `AcpAgentRunBackendFactory` (create/restore sequencing, rollback, start-time error conversion), `AcpAgentRunBackend`, `AcpAgentSession` (session state machine), `AcpPermissionBridge`, `AcpSessionUpdateConverter`, `AcpPromptBuilder`, session-profile contract |
| `runtime-management/grok/` | Grok profile | Launch profile (command; run and discovery launches with the args and env below; on a relayed node the xAI provider relay: `GROK_XAI_API_BASE_URL` and the pass in `XAI_API_KEY` or `GROK_AUTH_PROVIDER_ACCESS_TOKEN`, see [Credential Proxy](./credential_proxy.md#provider-relays)), model normalization, and `GrokBuildCapability` (version/agent-mode probe, safe diagnostics) |
| `agent-execution/backends/grok/` | Grok profile | Session profile (`_meta`, MCP entry, extension notifications), prompt signals (`grok-build-prompt-signals.ts`), tool projection, call and turn usage, tool-list timeout, `.grok/skills` materializer, factory binding |
| `llm-management/services/grok-build-model-catalog.ts` | Catalog | Handshake-based `ModelInfo[]` |

Dependency rule: `backends/grok → backends/acp → runtime-management/acp →
@agentclientprotocol/sdk` (pinned `1.5.0`). Nothing under an `acp/` folder may
import from `grok/` or contain `grok`, `xai`, or `x.ai` names;
`acp-layer-neutrality.test.ts` enforces this. Only the agent profiles read
`_x.ai/*` notifications or `_meta` extension fields. The shared layer passes
them through without interpreting them. Other runtimes do not import ACP
modules.

## Availability, models, and authentication

- **Command.** The runtime runs `grok` by default. Set `GROK_BUILD_COMMAND`
  to use a different command.
- **Availability probe.** The probe runs `--version`, which must report
  **1.0.48** or later by SemVer precedence (a prerelease such as
  `1.0.48-rc.1` is below it), then checks `agent --help` for `stdio` and `--no-leader`.
  Earlier builds can lose the instructions when the model changes. Each command is bounded to 10 s (it starts Grok's binary, slow on a loaded machine), is
  asynchronous, and opens no ACP
  session. A probe that runs past its bound is a time-out,
  `GROK_MODEL_DISCOVERY_TIMEOUT`, never `GROK_CLI_UNSUPPORTED`, and the log line
  `RUNTIME_PROBE_TIMED_OUT { runtime, command, boundMs }` names the command and the bound. A child that has already
  exited when the bound fires is not a time-out: its real result is used
  (`runtime-management/probe-time-bound.ts`, shared with the Antigravity probes; a blocked main thread delays the timer
  and the exit together, so the exit is learned from the child's `exit` event, the decision is deferred past the event
  loop's poll phase, and the probe waits up to 1 s for the child's `close`).
- **Safe diagnostics.** Failures become classified diagnostics:
  `GROK_CLI_UNAVAILABLE`, `GROK_CLI_UNSUPPORTED`,
  `GROK_MODEL_DISCOVERY_TIMEOUT`, `GROK_MODEL_DISCOVERY_FAILED`, and
  `GROK_MODEL_CATALOG_INVALID`. Raw stderr, paths, and credentials never
  reach GraphQL or the browser.
- **Model catalog.** Models come from the connected agent, with no
  hard-coded Grok Build list. For each catalog request, the catalog spawns a
  short-lived process and runs `initialize` only (no session and no prompt). The process is bounded to 90 s,
  the bound of every agent's start-up (`initialize`) over ACP, run starts included: Grok's own start-up has taken up to
  34.6 s on a loaded machine. After the answer it waits up to 3 s for Grok's `_x.ai/models/update`: while Grok's
  sign-in is expired (its first start after about 6 h unused) it answers with its built-in list (`grok-4.6`,
  `grok-4.5`) and announces xAI's list about 0.2-0.5 s later, after its own refresh. The announced list wins; without
  one the answer's list is used. Grok gives no sign that no refresh is coming, so with a fresh sign-in every catalog
  read pays the whole 3 s, and so does every Grok run start, which validates its model against a full, uncached catalog
  read (`run-model-selection-service.ts`). The wait never turns an answer into a time-out: it ends 250 ms before the
  process's bound, which an 8 s read step (the runtimes report) cuts. Both lists have the same shape, so one
  normalizer turns either into `ModelInfo`,
  including context capacity and a `reasoning_effort` enum schema with the
  agent's advertised default (for example `grok-4.7`, 500000 tokens,
  `xhigh/high/medium/low`, default `high`). There is no process-global cache.
  Replacement validation follows the other external runtimes: fresh
  **offered** catalog membership plus a valid target schema.
- **Authentication.** Authentication belongs to Grok: the CLI's own login,
  or `XAI_API_KEY` inherited from the server environment. AutoByteus adds no
  vault binding. A run on an added [runtime account](agent_runtimes.md#runtime-accounts)
  uses that account's sign-in file (`GROK_AUTH_PATH`), and inherited xAI
  credential variables are removed. On a relayed node (autobyteus-581) Grok holds no credential: its
  calls go through the xAI provider relay to the relay node, and its sign-in is
  the relay's (C1). Elsewhere Settings -> Agent Runtimes shows the
  sign-in state (from `grok models`) and can start Grok's own
  `grok login --oauth` on the desktop's own node, or on a remote node that
  can open a browser on its own desktop, such as a Docker node
  ([Agent Runtimes](./agent_runtimes.md)); it never sees the credential. The vault's
  `provider.grok.api-key` belongs to the native `autobyteus` runtime and is
  never passed to the child process. Provider errors are surfaced as-is. For
  example, an unauthenticated start fails `createAgentRun` with
  `Grok Build: Authentication required: no auth method id provided`.

## Process, session, and identity

Each run spawns its own process:

```text
grok agent --no-leader stdio
```

The child inherits the server environment and adds `GROK_SUBAGENTS=0`,
`GROK_WORKFLOWS=0`, and `GROK_ASK_USER_QUESTION=0`. These variables remove
Grok's native `task` subagents, model-launched `workflow` child agents, and
the interactive `ask_user_question` tool. AutoByteus
`delegate_task`/`send_message_to` are the collaboration path, and AutoByteus
has no question-card bridge. AutoByteus never writes to the user's Grok
configuration. The `--no-leader` flag stops a user config from attaching
AutoByteus runs to Grok's shared leader process.

A run's process also gets `GROK_FOLDER_TRUST=0`, which turns Grok's folder-trust gate off for that process alone.
Grok loads a folder's own skills (`<workspace>/.grok/skills`, the skills AutoByteus links into a run's workspace
among them) only in a trusted folder; this gives Grok the trust Claude and Codex runs already have in the workspace the
user chose. Trusted, Grok also loads that workspace's Grok hooks, MCP and LSP servers, project instructions and
permission rules, and the user's own Grok and Claude hooks, so a hook or an `ask` rule there can change a run's
behaviour. Nothing is written: `--trust`, which would save the folder in `~/.grok/trusted_folders.toml`, is never
used. Discovery and extension-request processes (models, billing) stay untrusted.

**Create path.**

1. The factory prepares the workspace, the composed Carpenter prompt,
   configured skills, and the run-scoped Agent Tools MCP session (every run has
   one, even with an empty tool list).
2. It spawns the process and runs `initialize`. Client capabilities are
   `fs:false, terminal:false`.
3. It checks the capabilities the product needs: a way to restore
   (`session/load`, preferred, or `session/resume`) and HTTP MCP. Anything
   missing is named in an explicit error.
4. It opens `session/new` with the workspace `cwd`, an HTTP `mcpServers`
   entry, and `_meta` containing exactly `rules` and `yoloMode`.
5. It records the supplied system instructions. The Grok `sessionId`
   becomes `platformAgentRunId` before candidate publication.

**Instruction delivery.** The composed Carpenter prompt goes into
`_meta.rules`, which Grok places inside its own system prompt as a
`<human_rules>` block. This is the Grok equivalent of Codex
`baseInstructions` and Claude `options.systemPrompt`. Grok's own harness
guidance stays intact. The system-instructions Activity records the exact
string AutoByteus supplied.

`AcpSessionLauncher` owns the sequence for a new run, restore and reopen.
After opening the session it sends `session/set_config_option` for the
model, then for the reasoning effort if the selected model offers any.
The choices come from that model in the open answer's `models.availableModels`,
with the same default as the model catalog. When the run names no effort or
an unavailable one, the default replaces any previous effort. Grok refuses
an unknown model and the start fails with its message. Neither choice is
a launch argument.

The run's `AcpPreparationOwner` is the single holder of its launch, process,
connection and session: the launcher records each handle in it as soon as it
exists, the backend reads them from it, and `AcpSessionLauncher.end` ends
exactly what it holds then (session, then connection or process, then the
launch), for the reopen and for the run's release alike.

**Tool list changes.** Grok reads its tool list only when a session is opened.
After a definition change the server enforces removal at once, and the next
turn start reopens the session: the open process is ended first (its event and
failure sinks detached, so the exit is not a run failure; the skills stay),
then a new process loads the same `sessionId` with the current descriptor. If
the reopen fails, the input is not sent: the message fails with "Couldn't give
this run its new tools (<cause>). Send your message again to retry, or stop and
resume the run.", and the run stays active and idle with no runtime session until
the next turn start retries. See
[Tool List Updates](./tool_list_updates.md).

**MCP readiness gate.** Before spawning the process the launcher asks the
scoped tool server for the next successful `tools/list` for this run. A read
during open counts; a read from before this launch does not. After setting
model and effort it allows another 15 seconds. If the read is missing,
`ACP_MCP_SERVER_NOT_READY` says Grok did not load its AutoByteus tools.
If Grok exits the wait ends immediately. This works on both 1.x and 2.x,
without relying on a vendor notification.

**Restore.** A new process opens the stored session with `session/load`
(preferred) or `session/resume`, the workspace directory and a fresh MCP
descriptor. Every open supplies `_meta.rules` and `_meta.yoloMode` again,
including when 2.x continues a 1.x conversation. Model, effort and the
tool list are checked as for a new session.
Grok replays history before the load response. Those `session/update` and
usage frames are **dropped**, because UI history comes only from local raw
traces. A load error or an id mismatch is terminal; there is no silent new
session. A session Grok no longer has (the restore request for the saved session
fails with the JSON-RPC data code `FS_NOT_FOUND`; a present session whose folder
was removed still loads) is a lost session: the activation
owner renews it in a fresh session with the work journal's hand-over notice and a
chat line, never silently (autobyteus-599; see
[Agent Execution](./agent_execution.md)). On create and restore, provider JSON-RPC
errors from `initialize`, `session/new`, or `session/load` become
`AgentCreationError` with the provider message and data. On restore, the
manager's generic `PlatformAgentRunRestoreError` message is shown, and the
provider text is kept as its `cause`.

**Session state machine.**

```text
created → opening(new|load) → ready ⇄ prompting
prompting → cancelling → ready
any → failed | closed
```

- **Idle timeout.** A turn fails after 5 minutes with no frame for the
  session while no tool call is pending or in progress
  (`ACP_TURN_IDLE_TIMEOUT`). A `tool_call` without a status counts as
  pending, so time spent deciding on an approval does not count.
- **Process failure.** A process exit or transport close during a turn
  closes open segments, interrupts unfinished tools, and emits
  `TURN_INTERRUPTED` followed by a runtime `ERROR`. The backend then becomes
  inactive, stops the process, and releases its skills.
- **Between turns.** Updates that arrive outside a prompt are ignored, except the
  prompt signals of an agent whose profile reads them (Grok; see
  [Turns Grok starts itself](#turns-grok-starts-itself)). DeepSeek Harness sends
  none, so nothing changes for it.

### Turns Grok starts itself

Grok can wake when a command ends, when it sees watched output, or to continue a
goal. No client request opens that turn. A goal can produce many such turns.

- **Identity.** The Grok profile reads `runningPromptId` from
  `_x.ai/queue/changed` and `prompt_id` from the `turn_completed` update.
  A client prompt has a bare UUID. Anything else is Grok's own. On 2.x Grok
  announces every prompt it starts as `remote-turn-<uuid>`; a wake gets its
  real name later (`task-completed-<call>#<uuid>`, `notifications-goal-<uuid>`),
  while a message that missed its turn keeps the announced one, and so does a
  wake that did nothing. Match all signals by the trailing UUID, or by the
  entire name if it has none. A different end cannot close the running prompt.
- **Notice.** An idle session opens a provider turn on Grok's own running
  signal (`TURN_STARTED`, `origin: "provider"`). On 1.x the signal includes
  `runningText`. On 2.x a text `user_message_chunk` follows, identified by
  `params._meta.promptId`. Only a matching agent prompt gets a notice, once:
  the reminder without its wrapper, “Continuing the goal: <objective>”,
  “Background task: <title>” for a watched task, or otherwise the text as sent.
  No text means no note. A client echo is never a note, and neither is the text
  of a `remote-turn-` announcement, which can be the user's own message. Memory records this
  `SYSTEM_TASK_NOTIFICATION` from `system.grok_provider_turn` for history.
  Replayed history during `session/load` neither opens a turn nor adds a note.
- **Joining.** Grok 2 or later takes a new message into any running turn
  ([below](#messages-into-a-running-turn)). Grok 1 takes one only while a
  provider turn runs, as another `session/prompt` in that turn, which Grok
  answers before continuing a goal in a new turn; while an input turn runs, its
  new messages wait for the end. See [input admission](agent_execution.md).
  Changed tools and their notice still wait for a new input turn, when the
  session reopens.
- **One end rule.** `AcpTurnPrompts` tracks unanswered messages and those
  still waiting to run. The turn holds any Grok prompt that runs ahead of one
  of these messages. It ends when all messages have answers, no interjected
  message is waiting and no Grok prompt of that turn is running. An error answer counts as answered, not as
  a message still waiting to run. If the running prompt is Grok's own and
  its matching end reports an error, the turn fails with Grok's reason
  (`ACP_PROMPT_FAILED`) after any joined messages have answers. A successful
  answer doesn't clear the failure. For a client prompt the request's own
  rejection remains authoritative.
- **Timing.** On 1.x, and sometimes for goals on 2.x, Grok announces its next
  prompt after the last message ran but before its response. The session keeps
  that prompt and its note for the next turn, publishing the end and new start
  in one batch. If another message joins before the response, the announced
  prompt and its note belong to the current turn instead. On 2.x a command
  wake can also follow the response by 35–55 ms. A message sent in this gap
  starts an input turn that can include both the wake and the message.
- **Not covered.** Provider output for the next turn before the outstanding
  response has not been observed. On SDK upgrade, rerun the wire-order cases
  and ACP suites: the inbound stage replaces the SDK's own notification path.

### Messages into a running turn

Grok 2 or later (`_meta.agentVersion` of `initialize`; a missing or unreadable
version counts as older) takes a message into the turn it is running. These are
extensions of Grok, not a public contract: rerun the Grok suites and a real
turn after a Grok update.

| Frame | Direction | Use |
| --- | --- | --- |
| `_x.ai/interject` `{sessionId, interjectionId, text, content?}` | request | Sends the message. `content` carries all blocks when there is more than the text |
| `_x.ai/terminal/background` `{sessionId, toolCallId, terminalId}` | request | Moves a running `run_terminal_command` call to the background |
| `_x.ai/session/steer_settled` `{interjectionId, state}` | notification | `delivered`: the turn took the message. `queued_for_next_turn`: Grok runs it next, as a prompt of its own |

- **Waiting.** The turn stays open until every interjected message is settled.
  While one is unsettled for three seconds, the running shell commands are moved
  to the background, so Grok can read it; see
  [When A Busy Agent Reads A Message](agent_execution.md#when-a-busy-agent-reads-a-message).
- **A missed message.** A message settled as `queued_for_next_turn` runs in the
  same turn. Its prompt looks like a wake when it starts, so every prompt Grok
  starts while the turn expects a message runs in that turn, and its end
  decides: an end still named `remote-turn-` uses up one message settled to run
  next. A wake's end has its real name and uses up none, and so does an empty
  wake while no message is settled that way. A failed resent message fails the
  turn once.
- **Stop.** A turn being stopped also cancels each prompt Grok starts for it,
  so a message Grok had not read is not run.
- **One known limit.** A goal's empty wake that Grok runs between settling a
  message as queued and running it is taken for the message. The turn then ends
  early and the message is answered in the turn Grok opens next.
- **`/compact`** is not interjected; it waits for a turn of its own.

## Turns, events, approvals, and interrupt

**Prompt input.** User text is sent with the shared `Reference files:`
section, which lists local absolute paths for text and image context files.
HTTP(S) and data URLs are excluded. No image prompt blocks are sent; Grok
advertises `image:false`.

**Stream conversion.** `AcpSessionUpdateConverter` maps standard
`session/update` kinds to the existing event spine:

- `agent_thought_chunk` becomes a reasoning segment;
- `agent_message_chunk` becomes a text segment;
- `tool_call` and `tool_call_update` become a tool card and its lifecycle,
  keyed by `toolCallId`.

An open reasoning or text segment always ends before a tool card, a
different segment kind, a usage record, or the turn end. Unknown update kinds
and unknown `_x.ai/*` notifications, such as announcements, settings,
command lists, are ignored and never shown as chat content. Queue bookkeeping is
ignored too, except `_x.ai/queue/changed` with a running prompt, which the Grok
profile reads (see [Turns Grok starts itself](#turns-grok-starts-itself)).

**Tool projection.** The Grok profile names tools from
`_meta["x.ai/tool"].name`, never from the display title. Permission requests
use the same projection, so an approval card matches its tool card.

| Grok tool | Canonical AutoByteus tool | Notes |
| --- | --- | --- |
| `run_terminal_command` | `run_bash` (`command`, `cwd?`) | Output from `output_for_prompt`; a non-zero exit becomes `TOOL_EXECUTION_FAILED` with `Exit code: n` |
| `write` | `write_file` (`file_path`, `content`) | Drives `FILE_CHANGE` artifacts through the tool lifecycle |
| `search_replace` | `edit_file` (`file_path`, …) | The path falls back to ACP `locations[0].path` |
| `use_tool` → `autobyteus_agent_tools__<tool>` | `<tool>` (for example `send_message_to`, `get_handoff_rules`) | Grok reaches MCP tools through `search_tool`/`use_tool`; results reuse the MCP result-family projection |
| other built-ins (`list_dir`, `read_file`, `search_tool`, …) | unchanged name | `search_tool` cards stay visible |

**Start of a call.** ACP reads a tool call without a status as pending. Grok
(measured on CLI 2.0.31) announces a call in two messages without one, runs it
at once when nobody has to approve it, and sends `in_progress` only with output,
so it reports no start. The Grok profile says so (`omitsToolCallStart`). With
`autoExecuteTools=true` the call therefore starts
(`TOOL_EXECUTION_STARTED`, and with it the `tool_call` record) at Grok's second
message about it; the announcement lacks the locations a call's arguments can
come from. A call Grok gives a status follows that status. A restored run can
still be asked for permission: the approval then follows the start. With
`autoExecuteTools=false` nothing is assumed: a call that asks is recorded at the
approval, and one Grok doesn't ask about at its first output or its end.

**Approvals.**

- With `autoExecuteTools=true`, the session sets `yoloMode`. Yolo mode does
  not persist through `session/load`, so a restored auto-execute run answers
  permission requests with `allow_once` itself.
- With `autoExecuteTools=false`, each `session/request_permission` becomes a
  `TOOL_APPROVAL_REQUESTED` under the tool call id. The user's decision is
  answered with the agent-offered `allow_once` or `reject_once` option.
  AutoByteus never grants "always".
- Grok's own permission policy decides which calls prompt. AutoByteus shows
  every request Grok raises.
- Grok launch drafts use the standard auto-execute default. The AGY-only
  default-on policy does not apply.
- Every permission request is always answered. On interrupt, close, or turn
  end, pending requests are answered `cancelled`.

**Turn end classification.** The last answer (or Grok's own prompt end) decides
the outcome, except that a failure of any message fails the turn:

| Prompt result | Turn outcome |
| --- | --- |
| `end_turn` or another normal stop | `TURN_COMPLETED` |
| Provider JSON-RPC error | One turn-terminal `ERROR` with the provider message, and no extra `TURN_COMPLETED`; the run stays ready |
| `cancelled` after a user interrupt | `TURN_INTERRUPTED` |
| `cancelled` after the user denied a permission in this turn | `TURN_COMPLETED` (`provider_stop_reason:"cancelled"`); the tool is already shown `TOOL_DENIED`, and the next message continues the conversation |
| `cancelled` with no user denial | `TURN_INTERRUPTED` |

A denial produces the fourth row because Grok ends its turn after
`reject_once`.

**Interrupt.** Stop covers the whole turn, including joined messages. The
session answers pending permissions `cancelled` and sends `session/cancel`.
Grok stops only the current prompt, so the session sends it again for each
new prompt in the same turn, not for repeats or the next turn. After an
interruption the session stays usable. Grok does not continue a stopped
goal on its own, but it can resume the goal after the next message.

## Token usage

Grok 1.x reports usage per model call through
`_x.ai/session_notification{response_completed}`. Each such notification
becomes one `TOKEN_USAGE_UPDATED` record with these fields:

- `runtime_kind: "grok_build"`, `ingestion_kind: "grok_acp_call"`,
  `usage_scope: "per_call"`;
- `input_token_semantic: "base_excludes_cache"`;
- idempotency key `grok_build:<sessionId>:<turnId>:<ordinal>`;
- `model_provider: "GROK"` and the session model.

The per-call records of a turn add up to Grok's reported turn usage. Pricing
uses the existing catalog path (`LLMFactory` pricing for `grok-4.7`), and the
≤200k and >200k tiers are chosen per request from that call's input plus
cache. Grok's `costUsdTicks` stays only in `raw_usage_json`.

Empty responses do not establish per-call reporting. When the session
has not reported a call with numbers (as observed on Grok 2.x), a positive
`turn_completed.usage` produces one `grok_acp_turn` per prompt before the
turn ends. Joined prompts share the turn ID but each has its own prompt ID
in the usage key.
Input includes cached tokens. This is not a single call or prompt: no
speed or context reading is inferred. The report names its number of model
calls (`modelCalls`, recorded as `model_calls_in_total`): these calls are
counted, and the average call chooses the price tier. When Grok names no
number, no call is counted and the turn total chooses the tier.

Grok's number can leave calls out (seen on Grok 2.0.25). It is the prompt's
tool rounds, plus one for the final answer. When a
[message into the running turn](#messages-into-a-running-turn) is taken after
an answer was written, that answer is no longer the final one: its tokens are
in the total, but the number has one call less than the model got. The session
adds it, from Grok's own order of frames: answer text, then a message settled
as `delivered`, with no new tool call in between. Messages taken together bring
one call.

A prompt that was stopped or failed has no final answer, and its last call has
no tokens in the total. Grok's number is then the tool rounds only, at least 1.
So the session adds every answer that a message followed, and one less in a
prompt that called no tool, where Grok's 1 stands for the first of them.

A message that missed the turn (`queued_for_next_turn`) runs as a prompt for
which Grok reports no usage, so nothing is recorded for it. Two rare orders are
counted one call too high and are left so: a reply with its tool call before
its text, and a Stop between two tool calls of one unfinished reply right after
a message, in a prompt with no earlier tool call.

- The prompt result is not recorded. Once call usage has been seen,
  turn totals are ignored for the rest of that session.
- Usage frames replayed during `session/load` are dropped.
- A model call that an interrupt aborts in flight is not reported by Grok and
  cannot be recorded.

Analytics labels the runtime "Grok Build".

## Context compaction

Grok compacts a session's context itself, either automatically when the
context passes its threshold or on a `/compact` prompt (sent as a normal
message; Grok runs it natively). It reports compaction through
`_x.ai/session_notification` updates inside the active turn:

- automatic: `auto_compact_started {tokens_used, context_window, percentage}`
  then `auto_compact_completed {tokens_before, tokens_after, elapsed_ms}`;
- manual `/compact`: Grok 2.x can send the same pair; 1.x sends only the completion;
- `auto_compact_failed` and `auto_compact_cancelled` exist in the CLI but were
  not observed (Grok 1.0.46).

The two notifications share no id; each carries only its own
`_meta.eventId`. The Grok profile maps them to runtime-neutral `compaction`
effects. `AcpSessionUpdateConverter` keeps at most one open compaction per
session, pairs a completion with the open start in order, and uses the start's
event id as the operation id (`provider_event_id`) so live and history views
show one activity. The running prompt decides the trigger. A message that is
`/compact` or starts with `/compact` followed by whitespace means manual;
other prompts mean automatic. A queued command doesn't affect the current
prompt. A start keeps its trigger through completion, failure or abandonment.
Without a start, use the running prompt, or manual if no prompt is known.
`buildGrokBuildCompactionStatusPayload` gives the `COMPACTION_STATUS` payloads
their Grok identity (`runtime_kind grok_build`, the `RuntimeKind` value, provider `grok`):

| Phase | Source surface | Status | Rotation | Details |
| --- | --- | --- | --- | --- |
| start | `grok.auto_compact_started` | `compacting` | no | tokens used, context window, percentage |
| completion | `grok.auto_compact_completed` | `compacted` | yes | trigger `auto`/`manual`, `pre_tokens`, `post_tokens`, `duration_ms` |
| failed/cancelled report | `grok.auto_compact_failed` / `grok.auto_compact_cancelled` | `failed` | no | `error_message` |
| turn ended first | `grok.compaction_abandoned` | `failed` | no | `error_message` with the reason |

A cancel during a compaction can end the turn with no completion, so
every turn ending (completed, cancelled, interrupted, failed, session close or
process exit) first closes a still-open compaction as failed, then emits the
turn event. Only the completion rotates raw traces. Notifications outside a
turn, including those `session/load` replays on restore, are ignored, and the
recorder deduplicates a completion by its boundary key. A cancelled manual
`/compact` produces no notification and records nothing. A `/compact` with
nothing to compact still reports a completion (equal token counts) and is
recorded as one boundary, as Grok reports it.

## Skills

Configured skills are symlinked into `.grok/skills/<name>` in the run working
directory. The shared workspace skill materializer applies the same
collision, repair, and release rules as `.codex/skills` and `.claude/skills`.
The symlinks are removed on terminate or failure. A skill added to the agent's
definition while the run is going is linked there too, through the run's
`RunWorkspaceSkills` (see [Agent Execution](./agent_execution.md#skills-added-to-a-running-agents-definition)),
and released with the others. Grok loads a folder's own skills only in a trusted
folder, so a run's process is started with the run-only workspace trust described
under [Process, session, and identity](#process-session-and-identity): without it
the linked skills are invisible at session start.

## Persistence

No migration is needed. Existing data is directly usable:

- `runtimeKind` validation is enum-driven.
- The Grok `sessionId` is stored in the existing `platformAgentRunId`.
- `grok_acp_call` is a new open-string ingestion kind.
- The team-stream and collaboration-stream contract enums include
  `grok_build`.

Grok stores its own session data, including AutoByteus prompt text, under
`~/.grok/sessions/`. That data belongs to Grok and is never read, copied, or
migrated.

## Known limits

- **Web search.** Grok web search runs on the provider side and is not a
  function tool, so its live use depends on the user's plan.
- **Protocol drift.** Grok CLI updates can change `_x.ai/*` shapes (the
  `_x.ai/models/update` announcement, the queue and turn signals) and Grok's own
  names (`GROK_FOLDER_TRUST`). Those shapes are handled only in the Grok
  profile, behind the minimum-version gate, and unknown traffic is ignored. The
  live suites (the AC-104 case, the release smoke) would show such a change: a run
  that no longer sees its workspace skills, or a model list that stays on Grok's
  built-in start-up list.
- **Out of scope.** Grok leader mode, headless `grok -p`, `grok agent serve`,
  Grok sandbox/permission-rule settings, and CLI provisioning in Docker or
  Electron are outside this runtime.
- **Adding another ACP agent.** An ACP agent without `session/load` or
  `session/resume`, or without HTTP MCP, gets an explicit missing-capability
  error from the shared layer. An agent without a system-prompt `_meta` slot
  gets the instructions through its launch profile, as
  [DeepSeek Harness](./deepseek_harness_runtime.md) does.

## Validation

- **Real versions.** `RUN_GROK_VERSIONS_E2E=1` exercises both real CLIs
  against a local model. Use isolated temporary homes and an empty
  environment with only the required tools and test gate. The release
  smoke check requires both rows in addition to the signed-in checks.
- **Default CI.** Unit suites replay sanitized real Grok 1.0.41 wire traffic
  from `tests/fixtures/grok-acp/*.jsonl` through the ACP layer and the Grok
  profile. Two e2e tests use the fake CLIs (`fake-acp-agent.mjs`,
  `fake-grok-cli.mjs`, `tests/e2e/helpers/grok-fake-cli.ts`):
  `tests/e2e/runtime/runtime-availability/runtime-capability-graphql.e2e.test.ts` covers all five
  runtime kinds, and `tests/e2e/runtime/grok-runtime/grok-build-runtime-replay.e2e.test.ts`
  covers the catalog, stream and per-call usage, approve, deny→completed,
  mid-turn exit, and unauthenticated start, and the turns Grok starts itself
  (`grokProviderTurnScript`, the probes' recorded frame orders: a wake after an
  input turn, a job ending during an input turn including the hand-over gap, and
  a cancel of Grok's own prompt; notice, content, tool card, usage, end, memory
  after a reload, joined input). Both run through the real server at zero cost.
  The unit suite `acp-grok-turn-replay.test.ts` also scripts 2.x split notices,
  successive goals, refusals and Stop with up to two joined messages.
- **Opt-in live suite.**
  `tests/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` runs only with
  `RUN_GROK_E2E=1` and a working `grok` command. It uses paid inference on
  the user's plan. Optional settings are `GROK_E2E_MODEL`,
  `GROK_E2E_REASONING_EFFORT` (default `low`), and
  `GROK_E2E_STEP_TIMEOUT_MS`. It covers standalone approve/deny/interrupt/
  restore, a mixed Team with a Grok member talking to Claude, an Org
  relay with restore, and a real background job that wakes Grok (its turn, its
  notice and its history entry).
- **Compaction.** Unit suites replay real Grok 1.0.46 compaction traffic
  (`tests/fixtures/grok-acp/compaction-*.jsonl`) through the ACP session and the
  memory recorder. `tests/e2e/runtime/grok-runtime/grok-build-compaction-replay.e2e.test.ts`
  runs in default CI at zero cost. It drives the real server (GraphQL,
  WebSocket, AgentRunManager, ACP backend, recorder, run history) with the fake
  Grok CLI replaying those recordings: automatic compaction pairs, a user Stop
  during an automatic compaction (failed close, no archive), and manual
  `/compact`, each followed by a reopened-history check. The opt-in live test
  `tests/e2e/runtime/grok-runtime/grok-build-compaction-live.e2e.test.ts` (`RUN_GROK_E2E=1`)
  runs Grok with a temporary `GROK_HOME` (a symlink to the user's `auth.json` and
  `auto_compact_threshold_percent = 10`; `~/.grok` is never written). In one
  four-turn run it interrupts an automatic compaction, completes another, and
  runs `/compact`. It then checks reopened history and terminate → restore →
  turn. Set `GROK_E2E_EVIDENCE_DIR` to keep the run's evidence on failure;
  `auth.json` is never copied.
