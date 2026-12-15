# Model Routing

Model Routing chooses or proposes a runtime, model and model settings when a run
needs a launch: for each agent of a delegated copy (an agent or a team started
for a Task) when no default of the agent or its team can run now, and for a run
whose runtime reached its usage limit. The node's **Model Router agent**, a
built-in internal agent, proposes. A proposal is not itself a decision: the
node records how an eligible run actually started or switched.

**What it does is the [Model Routing contract](../../../docs/model-routing-contract.md)**
(the words, when a launch is needed, the modes, who proposes, what happens with a
proposal, the router's interface, the records, across nodes). This page says how
it is built.

With [`runtime_model`](agent_tools.md#choosing-the-launch-of-a-delegated-run)
the delegating agent chooses. For this entire delegation, even members without
a choice, the node does not read the switch, ask the router, consult exhaustion
memory, use routing history or node fallback, or record a routing decision.
The live usage check still applies to explicit choices. With `node`, the choice
is sent to that node as the start request's `launches` (autobyteus-771 DEC-017).

Source: `src/model-routing/`. UI: Settings -> Model Routing
([settings.md](../../../autobyteus-web/docs/settings.md#settings-model-routing)).
Delegation side: [collaboration_model.md](../design/collaboration_model.md) (CM-12).

## Settings

| Key | Meaning |
| --- | --- |
| `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | The one switch (`true`/`false`). Absent means on (autobyteus-771); it does nothing until the router's runtime and model are set. |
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
with the check's message, then writes the three keys together.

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
   on, when one of its layers was skipped as **exhausted** and the router did
   not choose (`FallbackChooser.fallbackLaunch`);
6. the delegator's launch (inherited), on this node only;
7. after an exhausted skip, when the inherited launch can't run either: the node
   fallback (origin `node_fallback`);
8. otherwise the delegation is refused, and the refusal says why.

On another node (a start request from a peer, base `defaults_only`, no
inherited layer), autobyteus-771 SR-016: with auto-approve **off** there, step 4
sends the one runtime request and does not apply its answer; it throws
`CollaboratorNeedsLaunchError` with each uncovered agent's suggestion (the
router's choice with `proposedBy: model_router` and its reason, or the history
pick from `FallbackLaunchPort` with the router's failure). The receiver maps it
to `AGENT_NEEDS_LAUNCH` with `needsLaunch[]` (`why: auto_approve_off`), and the
delegating node shows the delegation card. No decision record is written for a
proposal. A start on this node with auto-approve off applies the router's choice
immediately. Auto-approve does not gate same-node starts (W18, DEC-020).

The six reasons a candidate cannot run are defined in `launch-preferences/launch-unusable-reason.ts`.
"Can run now" (`launch-preferences/launch-usability-check.ts`) checks the
runtime is installed, signed in, the model exists, its runtime is not out of
limits and the model is not blocked; exhaustion is checked only while Model
Routing is on (a model a recent `usage_limit_reached` event lists is skipped
until its reset). A skipped default becomes a launch note.

## The router

- **`ModelRouter`** (`services/model-router.ts`) is the one owner of a runtime
  request. `status()` gives the page's status (effective `enabled`,
  `autoApprove`, router launch, active or why not). `openDelegation()` returns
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
  choices: [{agent, runtime, model, settings, taskKind, reason}]})`
  (`agent-tools/model-routing/`, through the `model-routing-tools` MCP
  provider). `ModelRoutingSessions.submit` checks every listed agent is covered,
  each launch is usable now (and on the runtime an agent must stay on),
  `settings` is an object, `taskKind` 1–40 characters, a reason; then the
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
  while runtime, model and settings equal the settings, else a new run. It runs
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
  not blocked, not exhausted). The router first (a one-agent switch request),
  then this agent's history, then the node fallback. The result is a
  `ProposedLaunch` (runtime, model, settings; history and node picks carry
  `{}`), who proposed it, the reason and the router's failure.
- **`UsageLimitListener`** (`run-events/listeners/usage-limit-listener.ts`): a run
  a root holds with auto-approve on switches at once (`RunRuntimeSwitcher`, with
  the settings; a notice; switch record `chosenBy` the proposer). Otherwise it
  stores a proposal: `SwitchProposals.propose(event, subject)`.
- **`SwitchProposals`** (`services/switch-proposals.ts`) owns the card's
  preselection. `propose` reads the open failure (`TurnFailureClaims.openFailureOf`),
  writes the fixed `askUntil` to `ProposalLog` (`stores/proposal-log.ts`,
  `<appData>/model-routing/proposals_*.jsonl`, kept 90 days), then asks the
  chooser. It writes the result only if the same failure remains open.
  `proposalFor(root, agentRunId, turnId)` returns the stored result (`READY`),
  or the history pick while waiting (`ASKING`). Expiry returns the fallback
  with a timeout reason. At startup `repairAfterRestart` closes interrupted
  requests; the next read computes the fallback rather than replaying them. `RunFailureFacts` (`compositions/run-failure-facts.ts`)
  reads a run that is not active (its memory folder, definition, whether an
  application owns it, workspace). Bound per process
  (`switch-proposals-binding.ts`; `requireSwitchProposals` throws when unbound).
- **`PersonSwitchRecorder`** (`services/person-switch-recorder.ts`): the one
  writer of the person's switch record, after a committed switch from a failed
  turn's card while effectively on and the failure is a usage limit:
  `chosenBy: person`, `proposedBy` from the stored proposal and `accepted`
  (runtime, model and settings equal; `null` and `{}` alike), both null without a
  proposal. A switch with no failure behind it is never recorded.
- **Switch records** (`stores/switch-record-log.ts`):
  `<appData>/model-routing/switches_active.jsonl`, sealed at 4 MB, one line per
  handled event: `at`, `agentRunId`, `agentDefinitionId`, `from`, `to` (with
  `llmConfig` when known), `chosenBy` (`model_router | agent_history |
  node_fallback | person`), `reason`, `routerFailure`, `outcome`, and for the
  person's `proposedBy` and `accepted`. The reader accepts older lines without
  the new fields. Files whose last record is older than 90 days are deleted.
- **Agent launch history** (`run-history/services/agent-launch-history.ts`,
  composed by `compositions/agent-launch-history-composition.ts`).

## Tools of the router's run

Its template list: `list_available_agent_runtimes`, `propose_runtime_and_model`,
`search_memory`, `run_bash`, `search_web`, `read_url`, `read_file`, `write_file`, `edit_file`, with no
collaboration tools (it is system-owned), plus the tools its runtime brings.

## Decision records

While Model Routing is effectively on, each started copy writes one record per
agent: its launch, the source (`agent_default`, `team_default`, `model_router`,
`inherited`, `agent_history`, `node_fallback`), the task kind and reason when
the router chose, the router's failure and the skipped defaults with why. The
node that resolved the copy writes them on dispatch success
(`RoutingDecisionRecorder`); for a copy started for a peer, B writes them when
A's work packet arrives (`remote-collaboration/inbound/peer-started-run-decisions.ts`).
`RoutingDecisionLog` (`stores/routing-decision-log.ts`) appends to
`<appData>/model-routing/decisions_active.jsonl`; `RoutingStatistics` counts
them over 7 days, 30 days or all.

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

- Queries: `modelRoutingStatus`, `modelRoutingDecisions(limit, before, source:
  ROUTER | NOT_ROUTER)`, `modelRoutingStatistics(period: DAYS_7 | DAYS_30 | ALL)`.
- Mutations: `setModelRoutingEnabled(enabled)`, `setModelRoutingAutoApprove(enabled)`,
  `setModelRoutingTimeLimit(minutes)` (status: `timeLimitMinutes`),
  `setModelRouterLaunch(runtimeKind, llmModelIdentifier, llmConfig: JSON)`,
  `openModelRouterAgent` (the run ID).

`api/graphql/types/switch-proposal.ts`: `switchProposal(root: RunRootInput!,
agentRunId, turnId): SwitchProposal!` with `status: ASKING | READY`,
`proposal: ProposedLaunch` (null: nothing usable now), `proposedBy`, `reason`,
`routerFailure`. It replaces `fallbackLaunchSuggestion`.

## Composition

`compositions/model-routing-composition.ts` builds the router, the decision log,
statistics, the switch records and the launch history, and binds them for the
process (`configureModelRouting`/`findModelRouting`).
`compositions/run-events-composition.ts` builds the chooser, the proposal log,
`SwitchProposals` and `PersonSwitchRecorder`, bound together. The failed-turn
continuation also receives the recorder directly. `build-studio-server.ts` releases them on shutdown.

Studio application conversations resolve both bindings at use time. The SDK
picker cannot refresh an interim suggestion, so `settledProposalFor` polls
until ready, the end of the card window, or 60 seconds from the read,
whichever comes first. If still waiting it returns the current fallback;
reopen the picker to see a later answer.
The picker keeps the proposal's settings only for a listed model. After a
committed switch for a failed turn, the application binding records the
person's choice against the same agent or Team member. The standalone
application host has neither a router nor a switch log: its picker reads
history immediately and it records nothing.

## Tests

`tests/unit/model-routing/` (mode, sessions and settings validation, router,
request text, agent, queue, chooser, proposals, person recorder, logs, tools),
`tests/unit/run-events/` (detector gate, listener branches),
`tests/unit/agent-collaboration/collaborators/` (resolver: router settings,
exhaustion, SR-016 proposal-only branch), the remote collaboration tests for
`task`, `launches`, `needsLaunch` and `availableAgentRuntimes`. E2E:
`tests/e2e/model-routing/model-routing-delegation.e2e.test.ts`,
`tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (see
[Run Events: Tests](run_events.md#tests)), and the two-server remote
delegation E2E under `tests/e2e/remote-collaboration/` for the delegation card.
The usage-limit suite includes the opt-in Sonnet cases UL-16, UL-23 and UL-31
and separate timing checks (`RUN_ROUTING_WINDOW_E2E=1`). Web: MSP-771-1 in
`tests/e2e/phone/mobile-shell-probe.mjs`, the switch settings cases and
`autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs`.
