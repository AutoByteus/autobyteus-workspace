# Model Routing

Model Routing lets a node choose runtimes and models in two situations: for each
agent of a delegated copy (an agent or a team started for a Task) when no default
of the agent or its team can run now, and for a run whose runtime reached its
usage limit ([Runtime switch on a usage limit](#runtime-switch-on-a-usage-limit)).
The choice is made by the node's **Model Router agent**, a built-in internal
agent, and every choice is recorded so the user can see who chose each launch
and why.

With [`runtime_model`](agent_tools.md#choosing-the-launch-of-a-delegated-run)
the delegating agent chooses. For this entire delegation, even members without
a choice, the node does not read the switch, ask the router, consult exhaustion
memory, use routing history or node fallback, or record a routing decision.
The live usage check still applies to explicit choices. This does not change
the node setting or later runtime-switch behavior.

`AUTOBYTEUS_MODEL_ROUTING_ENABLED` is the one switch (autobyteus-675), off by
default. Off, the node works as before autobyteus-646: no usage-limit event, no
exhaustion memory, no switch and no skipped exhausted default; a run that reaches
its usage limit stops in Error with the runtime's message (since autobyteus-83
that is one failure card at the turn, with a Continue; the Error shows on a
stopped run too), and the person changes its model in the run's Settings or
continues on another model from the card ("Switch model").

Source: `src/model-routing/`. UI: Settings -> Model Routing
([settings.md](../../../autobyteus-web/docs/settings.md#settings-model-routing)).
Delegation side: [collaboration_model.md](../design/collaboration_model.md) (CM-12).

## Settings

| Key | Meaning |
| --- | --- |
| `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | The one switch (`true`/`false`; off by default): both situations above. |
| `AUTOBYTEUS_MODEL_ROUTER_RUNTIME` | The runtime the Model Router agent runs on. |
| `AUTOBYTEUS_MODEL_ROUTER_MODEL` | The model it runs on. |
| `AUTOBYTEUS_MODEL_ROUTER_LLM_CONFIG` | Its model settings (`llmConfig`, e.g. the thinking level) as one JSON object; empty means none (autobyteus-313). |

The last three are the router's launch configuration, the same fields as any
agent's: runtime, model and model settings. `model-routing-settings.ts` reads
and normalizes them; model settings that cannot be read count as none, with one
warning. The GraphQL mutations write them through `ModelRoutingSettings`
(registered in the server settings service), which checks a launch like any
agent launch first (`RunModelSelectionService.validate` in the router's
workspace: the model is offered, the settings are valid for it) and refuses it
with the check's message, then writes the three keys together with the settings
as the check normalized them. Settings written before the model-settings key
existed read as "no settings", with no migration.

`readModelRoutingEnabled` is the only reader of the switch, at each use: by
`ModelRouter.openDelegation` once per delegation (its result, null while off, is
the delegation's one reading), and by the usage-limit detector and switch
listener at each event. autobyteus-646's separate
`AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` was removed in autobyteus-675 with no
migration: a stored value stays in `.env`, read by nothing, and Server Settings
lists it as a custom setting the user may delete.

## Which launch an agent of a copy gets

`CollaboratorLaunchResolver` decides the layer order for each agent of a new
copy; the router never does:

1. the agent's own default, when it can run now;
2. the team's default, when it can run now;
3. the Model Router, when Model Routing is on and the router is active;
4. this agent's history (origin `agent_history`, autobyteus-646 R-2/R-8), only
   while Model Routing is on, when one of its layers was skipped as **exhausted** and the router did not
   choose: its most-used usable runtime of the last 30 days, with the model it
   last used there (`FallbackChooser.fallbackLaunch`);
5. the delegator's launch (inherited), on this node only;
6. after an exhausted skip, when the inherited launch can't run either (or
   there is none): the node fallback (origin `node_fallback`, R-17);
7. otherwise the delegation is refused, and the refusal says why.

The six reasons a candidate cannot run are defined in `launch-preferences/launch-unusable-reason.ts`.
"Can run now" (`launch-preferences/launch-usability-check.ts`) checks the
runtime is installed (U1), signed in (U3), the model exists (U2), its runtime is
not out of limits (U4) and the model is not blocked (U4b). The signed-out and
blocked checks apply only while Model Routing is on, because only then does the
node read its runtimes (`AvailableAgentRuntimesService.readWithSignIn()`). A
skipped default becomes a launch note ("opus is blocked until …").

Exhaustion (autobyteus-646 C-3) is checked for every layer's launch, the
inherited one included, only while Model Routing is on (autobyteus-675: the
resolver passes the exhaustion port to the check only with the delegation's
routing; off, an exhausted default starts as before 646): a model a recent
`usage_limit_reached` event lists, until its reset (or one hour), is skipped with
the persisted reason `blocked` and the detail "<model> is exhausted until
<time>". A skip for any other reason keeps the order above without the history
layer. When the history has nothing usable and the inherited launch is exhausted
too, the delegation is refused with the exhaustion named. The launch note of a
history launch reads "(chosen from its history)".

## The router

- **`ModelRouter`** (`services/model-router.ts`) is the one owner of a routing.
  `status()` gives the page's status (switch, router launch, active or why not:
  `OFF`, no launch set, runtime missing or signed out, model unknown or blocked,
  facts unreadable). `openDelegation()` returns `null` while off; otherwise the
  runtime facts and a `route(request)` that asks the agent. It implements
  `ModelRouterPort` (`domain/model-routing-types.ts`); `NO_MODEL_ROUTING` is the
  off port.
- **Budget.** A routing has 40 s (`ROUTING_BUDGET_MS`) from the moment the
  delegation's routing opens, including the wait in the queue. Outcomes:
  `forwarded` with launches, `not_active`, or `failed` with a reason ("no valid
  answer within 40 seconds", "the Model Router was busy", "the Model Router's
  turn ended without a decision", "… was interrupted", "… failed (…)", "the
  Model Router agent stopped"). A failed routing falls through to the next layer
  and is noted as "Model Router could not choose (…)".
- **One request at a time** (`services/routing-request-queue.ts`, SR-016). The
  queue is FIFO and sends the next request only when the agent's **run** is
  idle (its turn ended and no other input is waiting), never by the routing
  session's state. A user message to the router counts as input and holds the
  queue. A request whose budget ends while waiting is never posted and fails as
  "the Model Router was busy". A request whose budget ends while its turn still
  runs keeps the run busy until that turn ends.
- **The request** (`services/routing-request-text.ts`) is posted to the agent as
  a system notice from `system.model_router` (`MODEL_ROUTER_REQUEST_SENDER_ID`):
  the Task, the copy's agents with their roles and why each needs a choice, what
  is already set, the node's runtimes and models now, the task kinds used so far
  and the agent's `knowledge.md` (first 16 KB).
- **The answer.** The agent calls `submit_launch_choices(requestId, choices)`
  (`agent-tools/model-routing/`, exposed to the runtimes through the
  `model-routing-tools` MCP provider). `ModelRoutingSessions` validates it
  (every agent covered, runtime and model usable now, task kind 1–40 characters,
  a reason) and answers the agent with what to correct; nothing is changed until
  it is accepted. An unknown or closed request answers "Routing request <id> is
  no longer open (answered or timed out); nothing was changed."
- **The agent** (`services/model-router-agent.ts`). One run per node, created on
  first need from the built-in definition `autobyteus-model-router`
  (`built-in-agents/templates/model-router/`), stored in
  `<appData>/model-routing/model-router-agent.json` with the launch it was made
  with: runtime, model and model settings. The run starts with that launch,
  model settings included, and is reused only while all three equal the
  settings (structurally; no settings is not the same as an empty object). Any
  change makes a new run (the old one stays in history; `knowledge.md` stays). A
  state recorded before model settings were stored has none. It runs in
  `<appData>/internal-workspaces/<id>`, auto-approved, with
  `systemRunOwner: "model_router"`, kept in run metadata and on restore. That
  marker keeps it out of the standalone-run eligibility (no collaboration tools),
  and its internal workspace is not listed while internal agents are hidden.
  The run is reused through the platform's command-ready path
  (`resolveCommandReadyAgentRun`), which also restores a run whose runtime
  stopped, for example after a failed turn; the queue counts such a run as free,
  and each request takes the run, restored if needed, when it is sent. When the
  run cannot be restored, a new one starts. `openModelRouterAgent` opens its run
  for the user.

## Runtime switch on a usage limit

One failed turn has one continue, whoever takes it (autobyteus-83 DEC-016): the
usage-limit listener claims the run's open failure before it chooses, keeps the
claim only when its switch took, and leaves a failure the person already
continued alone; the person's Continue claims the same failure
([run_events.md](run_events.md#a-failed-turn-the-failure-the-card-continue-autobyteus-83)).

autobyteus-646: when a run's turn fails on a usage limit, the run continues on
another runtime, only while Model Routing is on (autobyteus-675). The detection
and the event are the run event hub's ([run_events.md](run_events.md)); this
module owns the choice and the records. Off, the detector publishes nothing, so
nothing is remembered or switched.

- **`FallbackChooser`** (`services/fallback-chooser.ts`). The candidates are the
  runtimes and models usable now: in the node's report (installed, signed in),
  not blocked, not exhausted. The router is asked first, when Model Routing is
  on and the router's own launch is not exhausted; then this agent's history;
  then the node fallback (R-17): the runtime and model most used on this node in
  the last 30 days across all agents that are usable now, else the first usable
  runtime in the node's runtime list with its first usable model (never random).
  There is no fallback only when nothing is usable. The reasons: "most used by
  this agent in the last 30 days", "most used on this node in the last 30 days",
  "the first usable runtime on this node".
- **The switch request** (`ModelRouter.requestSwitch`, C-7). It goes through the
  same queue and 40 s budget as a routing request, as a system notice from
  `system.model_router` that starts with "Switch request <id>"
  (`services/switch-request-text.ts`). It carries the agent, why, the usable
  runtimes and models, the agent's launches of the last 30 days, its earlier
  switches and `knowledge.md`. The router answers with
  `submit_runtime_switch(requestId, runtime, model, reason)`, which
  `ModelRoutingSessions.submitSwitch` checks against the usable list. The
  router's template lists the tool and has a "Switch requests" section
  (autobyteus-675): choose from the request's usable list without calling
  `list_available_agent_runtimes`, prefer `knowledge.md`, then this agent's
  earlier runtimes and successful switches, answer in one turn. Without a valid
  answer within the budget, history decides and the record keeps the router's
  failure (for example "no valid answer within 40 seconds").
- **Switch records** (`stores/switch-record-log.ts`, C-2):
  `<appData>/model-routing/switches_active.jsonl`, sealed at 4 MB, one line per
  handled event: `at`, `agentRunId`, `agentDefinitionId`, `from`, `to` (null
  without a fallback), `chosenBy` (`model_router | agent_history | node_fallback`,
  null without a fallback; the same values as the launch origin, R-19), `reason`, `routerFailure`, `outcome` (`switched | no_fallback |
  switch_failed`). The switch request reads this agent's records of the last
  30 days. Sealed files whose last record is older than 90 days are deleted
  (R-14; DEC-008, the default until the founder decides); the routing decision
  log keeps everything (its "All" period).
- **Agent launch history** (`run-history/services/agent-launch-history.ts`,
  C-8): derived when needed from the agent history index with each run's
  metadata, and from the Team history index with each Team's tree.

## Tools of the router's run

The router's tools are its template list (runtimes, `submit_launch_choices`,
`submit_runtime_switch`, `search_web`, `read_url`, `read_file`, `write_file`, `edit_file`), with no
collaboration tools (it is system-owned), plus the tools its runtime brings.
It runs like any auto-approved agent on that runtime, with no router-specific
sandbox (SR-018, the user's decision); its instructions keep its files in its
workspace. On AutoByteus it has only the listed tools (no `run_bash`).

## Decision records

While Model Routing is on, each started copy writes one record per agent: its
launch, the source (`agent_default`, `team_default`, `model_router`,
`inherited`), the task kind and reason when the router chose, the router's
failure and the skipped defaults with why. These structured fields are the only
stored form; no rendered sentence is stored (SR-017; a `notes` field in an older
line is ignored). The node that resolved the copy writes them, on dispatch
success (`RoutingDecisionRecorder`, bound per process), with the delegating
run and agent name. For a copy started on a peer node B, B writes them when A's
work packet arrives (`remote-collaboration/inbound/peer-started-run-decisions.ts`)
with `fromNode` naming A and no delegating run or agent name (B knows none of
A's agents); an ad-hoc Task has no Task ID yet at that point, so its records
group by delegation.

`RoutingDecisionLog` (`stores/routing-decision-log.ts`) appends JSON lines to
`<appData>/model-routing/decisions_active.jsonl` and seals it as
`decisions_NNNNNN.jsonl` at 4 MB. `RoutingStatistics` counts sources, task kinds
and the runtimes/models per task kind over 7 days, 30 days or all.

## Across nodes

A peer start request carries the Task (`task`), so B can route with it; B's
answer carries `launches` (each agent's runtime, model and source), shown in A's
run Settings as read-only rows. A refusal carries `modelRouting {state}` and the
`agentName`; `MODEL_ROUTER_FAILED` is B's code for a failed routing with no
fallback. A start request waits up to 50 s (`PEER_START_REQUEST_TIMEOUT_MS`), to
fit B's 40 s routing; other peer calls keep 20 s.

## GraphQL

`api/graphql/types/model-routing.ts` (JSON results):

- Queries: `modelRoutingStatus`, `modelRoutingDecisions(limit, before, source:
  ROUTER | NOT_ROUTER)`, `modelRoutingStatistics(period: DAYS_7 | DAYS_30 | ALL)`.
- Mutations: `setModelRoutingEnabled(enabled)` (the one switch), `setModelRouterLaunch(runtimeKind,
  llmModelIdentifier, llmConfig: JSON)` (refused with the launch check's message;
  answers the status, whose `routerLaunch` carries `llmConfig`),
  `openModelRouterAgent` (the run ID).

## Composition

`compositions/model-routing-composition.ts` builds the router, log and
statistics and binds them for the process (`PROCESS_MODEL_ROUTING`,
`configureModelRouting`/`findModelRouting`); `build-studio-server.ts` releases
them on shutdown.

## Tests

`tests/unit/model-routing/` (queue, sessions, router, agent, log, tools,
submit tool and records; autobyteus-646: `fallback-chooser`, `runtime-switch-request`,
`switch-records-and-launch-history`), `tests/unit/agent-collaboration/collaborators/collaborator-launch-resolver-exhaustion.test.ts`, `tests/unit/agent-collaboration/collaborator-launch-resolver-model-routing.test.ts`,
and the remote collaboration tests for `task`, `launches` and `modelRouting`.
E2E: `tests/e2e/model-routing/model-routing-delegation.e2e.test.ts` (MR-01…09, scripted AGY CLI with
`RUN_AGY_FAILURE_E2E=1`), RC-39…41 in `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts`, and
the usage-limit built-server E2E `tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (UL-03: the
router answers a switch request; UL-14: it does not answer in 40 s; UL-07 and UL-13: Model Routing off; UL-15: a stored
`AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` is read by nothing; UL-16, gated with `RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1` and
the test vault: a live router answers from its "Switch requests" text), LR-3 in the gated live test `tests/e2e/runtime/runtime-management/available-agent-runtimes-live-agents.e2e.test.ts`
(`RUN_ROUTED_DELEGATION_E2E=1` with the runtimes' `RUN_*_E2E` flags). Web: the browser probe
`autobyteus-web/tests/e2e/llm-providers/model-routing-decisions-probe.mjs` (`pnpm test:e2e:model-routing-decisions`).
