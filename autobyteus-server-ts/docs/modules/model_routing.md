# Model Routing

Model Routing chooses or proposes a runtime, model and model settings when a run
needs a launch: for each agent of a delegated copy (an agent or a team started
for a Task) when no default of the agent or its team can run now, and for a run
whose runtime reached its usage limit. The node's **Model Router agent**, a
built-in internal agent, proposes. The handling node records the request and its answer,
not whether a person later accepted it. Read the run's launch source and
conversation to see what happened.

**What it does is the [Model Routing contract](../../../docs/model-routing-contract.md)**
(the words, when a launch is needed, the modes, who proposes, what happens with a
proposal, the router's interface, the records, across nodes). This page says how
it is built.

With [`runtime_model`](agent_tools.md#choosing-the-launch-of-a-delegated-run)
the delegating agent chooses. For this entire delegation, even members without
a choice, the node does not read the switch, ask the router, or use routing history or node fallback.
The live usage check still applies to explicit choices. With `node`, the choice
is sent to that node as the start request's `launches` (autobyteus-771 DEC-017).

Source: `src/model-routing/`. UI: Settings -> Model Routing
([settings.md](../../../autobyteus-web/docs/settings.md#settings-model-routing)).
Delegation side: [collaboration_model.md](../design/collaboration_model.md) (CM-12).

## Settings

| Key | Meaning |
| --- | --- |
| `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | The one switch (`true`/`false`). Absent or unreadable means on only if a runtime and model are configured. `OFF` means switched off; `ROUTER_NOT_SET` means switched on without a launch. |
| `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE` | Auto-approve (`true`/`false`, absent means off): at a usage limit a run a root holds switches to the router's proposal by itself. An application's run always gets the card. |
| `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES` | Whole minutes per new request (1–30; absent or invalid: 10). |
| `AUTOBYTEUS_MODEL_ROUTER_RUNTIME` | The runtime the Model Router agent runs on. |
| `AUTOBYTEUS_MODEL_ROUTER_MODEL` | The model it runs on. |
| `AUTOBYTEUS_MODEL_ROUTER_LLM_CONFIG` | Its model settings (`llmConfig`, e.g. the thinking level) as one JSON object; empty means none (autobyteus-313). |

The last three are the router's launch configuration, the same fields as any
agent's. `model-routing-settings.ts` reads and normalizes them; model settings
that cannot be read count as none, with one warning. The GraphQL mutations write
them through `ModelRoutingSettings` (registered in the server settings
service), which checks a launch like any agent launch first
(`RunModelSelectionService.validate` in the router's workspace) and refuses it
with the check's message, then writes the three keys together. Before validation,
`ModelRouterAgent.ensureWorkspace()` creates the directory for model discovery
without starting a run. A workspace error prevents the save.

`readRoutingState()` returns `{enabled, autoApprove, reason}`. Routing is
**effectively on** only when the switch is not false and a runtime and model
are set. Otherwise the reason is `OFF` or `ROUTER_NOT_SET`, respectively.
Auto-approve requires effective routing. No stored setting is rewritten.
`readModelRoutingMode()` adds `timeLimitMs` for status and new requests.
The detector and listener check the mode without reopening a running clock.

The listener and the failed-turn card use the same `usageLimitAction` rule and
the same active run's application ownership. For an inactive run the card
reads its stored application binding. A delegated run is read under its own
execution root, not the Agent, Team or Org whose view opened it.

## Which launch an agent of a copy gets

`CollaboratorLaunchResolver` decides the layer order for each agent of a new
copy; the router never does:

1. an explicit choice (`runtime_model`, or `launches` from the delegating node);
2. the agent's own default, when it can run now;
3. the team's default, when it can run now;
4. the Model Router, when Model Routing is effectively on and the router is
   active; its settings are applied with its runtime and model;
5. this agent's history (origin `agent_history`), only while Model Routing is
   on, when one of its layers was skipped as **blocked** and the router did
   not choose (`FallbackChooser.fallbackLaunch`);
6. the delegator's launch (inherited), on this node only;
7. after a blocked skip, when the inherited launch can't run either: the node
   fallback (origin `node_fallback`);
8. otherwise the delegation is refused, and the refusal says why.

On another node (a start request from a peer, base `defaults_only`, no
inherited layer), autobyteus-771 SR-016: with auto-approve **off** there, step 4
sends the one runtime request and does not apply its answer; it throws
`CollaboratorNeedsLaunchError` with each uncovered agent's suggestion (the
router's choice with `proposedBy: model_router` and its reason, or the history
pick from `FallbackLaunchPort` with the router's failure). The receiver maps it
to `AGENT_NEEDS_LAUNCH` with `needsLaunch[]` (`why: auto_approve_off`), and the
delegating node shows the delegation card. The answering node logs the
request even though the proposed launch needs confirmation. A start on this node with auto-approve off applies the router's choice
immediately. Auto-approve does not gate same-node starts (W18, DEC-020).

The six reasons a candidate cannot run are defined in `launch-preferences/launch-unusable-reason.ts`.
"Can run now" (`launch-preferences/launch-usability-check.ts`) checks the
runtime is installed, signed in, the model exists, its runtime is not out of
limits and the model is not blocked in the live report. A skipped default becomes a launch note.

## The router

- **`ModelRouter`** (`services/model-router.ts`) is the one owner of a runtime
  request. `status()` gives the page's status (effective `enabled`,
  saved `autoApprove`, router launch, active or why not). `openDelegation()` returns
  null while effectively off; otherwise the runtime facts, `autoApprove` and a
  `route(request)` that asks the agent. `requestRuntimeChoices(request)` serves
  the usage-limit chooser.
- **One runtime request** (`domain/runtime-request.ts`) for starts and switches:
  the agents with why each needs a launch (and any runtime it must stay on),
  covered Team members and the Task when present. The notice from
  `system.model_router` starts with "Runtime request <id>" and gives the time
  remaining at dispatch. It supplies neither launch history nor a catalog.
  The router calls `list_available_agent_runtimes` without arguments, then
  with each chosen runtime for model settings. The server independently checks
  the answer against the request's snapshot of usable launches.
- **Budget.** The configured time includes startup, preparation and queueing.
  A delegation opens the clock before reading runtime facts. It reserves ten
  seconds inside the caller's remaining allowance for starting the run and
  skips routing if fewer than ten seconds remain for it (`domain/start-window.ts`).
  At a usage limit the clock begins at failure; the router is due five seconds
  before the window closes. Expiry prevents a late post without cancelling a
  shared startup. A posted turn holds the queue until it ends, even if its answer
  timed out. Stopping or replacing the router or turning routing off can end
  requests early.
- **One request at a time** (`services/routing-request-queue.ts`): FIFO; the
  next request is posted only when the agent's run is idle.
- **The answer.** The agent calls `propose_runtime_and_model({requestId,
  choices: [{agent, runtime, model, settings, reason}]})`
  (`agent-tools/model-routing/`, through the `model-routing-tools` MCP
  provider). `ModelRoutingSessions.submit` checks every listed agent is covered,
  each launch is usable now (and on the runtime an agent must stay on),
  `settings` is an object, a reason; then the
  settings through `RunModelSelectionValidator` (a start: no session to hand
  over; a switch: the failed model as the current one when the runtime is the
  same). Nothing is applied until it is accepted; the router corrects within
  its budget. The checked result is a `RouterChoice` (`domain/router-choice.ts`;
  not `RuntimeChoice`, which is `runtime_model`).
- **Knowledge** is the router's own, in its semantic memory; no code reads a
  knowledge file. The built-in template's short `agent.md` directs requests to
  `answer-runtime-request` and teaching to `learn-routing-knowledge`. The
  instructions tell the router to read `model-routing-knowledge.md`, search
  work journals with `search_memory` on a miss, and save what it learned
  before listing runtimes. It can merge useful older workspace notes and
  explain or correct its notes in chat. These are instructions, not a server
  guarantee about which tools a model will call.
- **The agent** (`services/model-router-agent.ts`). One run per node, created on
  first need from the built-in definition `autobyteus-model-router`, stored in
  `<appData>/model-routing/model-router-agent.json` with its launch; reused
  across launch changes. Saving a new launch cancels open requests and drives
  owner Stop and an in-place switch immediately, even while routing is off.
  Each change uses the run's current metadata and can re-edit a pending switch
  before the next message. Talk or the next request resumes the same conversation
  on the last choice. Only a missing, archived, never-started or unrestorable run
  is replaced, with the old run ID and reason logged. Other refusals and a
  previous session still shutting down leave the run in place for a retry.
  The router runs
  in `<appData>/internal-workspaces/<id>`, auto-approved, with
  `systemRunOwner: "model_router"` (no collaboration tools; hidden with internal
  agents), and is restored through `resolveCommandReadyAgentRun`.
  `openModelRouterAgent` opens its run for the user.

## A usage limit

The detection and the event are the run event hub's
([run_events.md](run_events.md)); this module owns the proposal, the choice and
the records. One failed turn has one continue, whoever takes it (autobyteus-83):
the listener claims the run's open failure before it switches.

- **`FallbackChooser.choose(request, deadlineAt)`** (`services/fallback-chooser.ts`).
  The candidates are the runtimes and models usable now (in the node's report,
  not blocked, excluding the failed launch). The router first (a one-agent switch request),
  then this agent's history, then the node fallback. The result is a
  `ProposedLaunch` (runtime, model, settings; history and node picks carry
  `{}`), who proposed it, the reason and the router's failure.
- **`UsageLimitListener`** (`run-events/listeners/usage-limit-listener.ts`): a run
  a root holds with auto-approve on switches at once (`RunRuntimeSwitcher`, with
  the settings and a notice). Otherwise it
  publishes a proposal: `SwitchProposals.propose(event, subject)`.
- **`SwitchProposals`** owns one in-memory state per failed run. It publishes
  `SWITCH_PROPOSAL_UPDATED` before asking and after the result, with increasing
  revisions. A process starts at `startedAt * 1000` (start time in ms);
  each update increments the counter. A read without state uses the process
  base and a fallback. Only a current-process usage failure eligible for a
  proposal and still in its window may then be `ASKING`. After a restart a
  previous failure is `READY` with a fallback, not a restored router reply.
  A continued turn drops its suggestion; a newer failure replaces it.
  The event carries `ask_ms_left` and the GraphQL snapshot carries `askMsLeft`:
  remaining milliseconds while asking, floored at zero, otherwise null. This is a duration, not a client deadline.
- **Agent launch history** (`run-history/services/agent-launch-history.ts`,
  composed by `compositions/agent-launch-history-composition.ts`).

## Tools of the router's run

Its template list: `list_available_agent_runtimes`, `propose_runtime_and_model`,
`search_memory`, `run_bash`, `search_web`, `read_url`, `read_file`, `write_file`, `edit_file`, with no
collaboration tools (it is system-owned), plus the tools its runtime brings.

## Router requests

`RouterRequestLog` writes one row per completed request, for delegation and usage
limits alike, to `<appData>/model-routing/router-requests_active.jsonl`. Rows are
kept 90 days, newest first. An answer contains one choice per agent, including
settings and a reason. Failures and cancellations have a code and optional detail.
The log does not track acceptance, switches or later outcomes. Status first uses
the live reading. For an active router, only the
newest request other than a cancellation or `NOT_ACTIVE` counts. Its failure
shows only if the runtime and model match the current router. A later answer
clears the warning.

A startup migration (`20261216_remove_old_model_routing_logs`) removes
`run-events/events_*.jsonl` and the old `decisions_*`, `switches_*` and
`proposals_*` JSONL segments under `model-routing/`. It leaves request files,
the router run and unrelated files alone, removes the empty events directory
and retries failed cleanup at a later start. The live report alone determines
which models are blocked. A switch request also excludes the failed launch
even if its provider reports no limit. There is no stored exhaustion list.

## Across nodes

A peer start request carries the Task and, with an explicit choice, `launches`
(the `RuntimeChoice` shape: the chooser, a whole-copy launch, members by name),
layer 1 on B. B's answer carries `launches` (each agent's runtime, model and
source). A refusal carries `modelRouting {state}`, the `agentName` and, for a
start that wants a launch (`NO_DEFAULT_RUNTIME`, `AGENT_CANNOT_RUN`,
`MODEL_ROUTER_FAILED`, `AGENT_NEEDS_LAUNCH`), `needsLaunch[]`: each agent's
address, name, why and B's suggestion. The delegating node then holds the
delegation at the delegation card
([remote_collaboration.md](remote_collaboration.md#the-delegation-card-autobyteus-771)).
`availableAgentRuntimes` asks a peer what it can run now (its own
`list_available_agent_runtimes` answer). The peer start carries `answerWithinMs` inside the caller's tool
deadline; see [Remote collaboration](remote_collaboration.md) for the margins.

## GraphQL

`api/graphql/types/model-routing.ts` (JSON results):

- Queries: `modelRoutingStatus`, `modelRoutingRequests(limit, before, kind, outcome)` (opaque cursor, filters before paging).
- Mutations: `setModelRoutingEnabled(enabled)`, `setModelRoutingAutoApprove(enabled)`,
  `setModelRoutingTimeLimit(minutes)` (status: `timeLimitMinutes`),
  `setModelRouterLaunch(runtimeKind, llmModelIdentifier, llmConfig: JSON)`,
  `openModelRouterAgent` (the run ID).

`api/graphql/types/switch-proposal.ts`: `switchProposal(root: RunRootInput!,
agentRunId, turnId): SwitchProposal!` with `status: ASKING | READY`,
`proposal: ProposedLaunch` (null: nothing usable now), `proposedBy`, `reason`,
`revision`, `askMsLeft` and `routerFailure { code detail }`.

## Composition

`compositions/model-routing-composition.ts` binds the router and request log.
`compositions/run-events-composition.ts` binds the chooser and proposals, publishes
the client event and listens for continued turns. Studio resolves the binding
when an application opens switch options. The SDK
picker cannot refresh an interim suggestion, so `settledProposalFor` polls
until ready, the end of the card window, or 60 seconds from the read,
whichever comes first. If still waiting it returns the current fallback;
reopen the picker to see a later answer.
The picker keeps the proposal's settings only for a listed model. The standalone application host uses history immediately.

## Tests

`tests/unit/model-routing/` (mode, sessions and settings validation, router,
request text, agent, queue, chooser, proposals, request log, tools),
`tests/unit/run-events/` (detector gate, listener branches),
`tests/unit/agent-collaboration/collaborators/` (resolver: router settings,
live blocks, SR-016 proposal-only branch), the remote collaboration tests for
`task`, `launches`, `needsLaunch` and `availableAgentRuntimes`. E2E:
`tests/e2e/model-routing/model-routing-delegation.e2e.test.ts`,
`tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (see
[Run Events: Tests](run_events.md#tests)), and the two-server remote
delegation E2E under `tests/e2e/remote-collaboration/` for the delegation card.
The usage-limit suite includes the opt-in Sonnet cases UL-16, UL-23 and UL-31
and separate timing checks (`RUN_ROUTING_WINDOW_E2E=1`). Web: MSP-771-1 in
`tests/e2e/phone/mobile-shell-probe.mjs`, the switch settings cases and
`autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs`.
