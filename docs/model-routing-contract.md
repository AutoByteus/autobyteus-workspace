# Model Routing Contract

The behaviour of choosing an agent's runtime, model and settings when a delegated agent starts or when a running agent
must switch, and the Model Router's interface. Designs, reviews, code and tests follow this contract; a change to the
behaviour changes this file first. How the code is built is in
[`autobyteus-server-ts/docs/modules/model_routing.md`](../autobyteus-server-ts/docs/modules/model_routing.md).
Words are the [GLOSSARY](../GLOSSARY.md)'s.

Origin: autobyteus-32 (`tickets/done/delegated-runtime-model-routing/launch-selection-order.md`), autobyteus-646, 675,
771.

## 1. Words

- **Launch:** a runtime, a model and the model's settings (`llmConfig`; may be empty `{}` when the model has none).
- **A launch is needed:** an agent needs a launch it does not have. Each need has a **reason** (§ 2).
- **Proposal:** the launch a strategy offers for one need, with who proposed it and why.
- **Usable:** a launch whose runtime is installed and not signed out, whose model the runtime offers, is not blocked by a
  used-up limit in the live report, and whose settings are valid for the model. No model is marked from a previous failure. A scoped limit that matches nothing blocks nothing.

## 2. When a launch is needed

| Reason | When | Who needs it |
| --- | --- | --- |
| **Start** (`no_usable_default`) | a fresh delegated copy starts and an agent or Team member has no usable launch from the layers before the router (§ 4) | delegated agents and Team members, on the node where they will run |
| **Usage limit** (`usage_limit`) | a turn fails because its runtime's usage limit is used up | any run with a collaboration root (the person's runs, Team and Org members, delegated copies and their members, peer-started runs on their node), and application-owned runs |
| **Not configured** (`not_configured`) | a delegation to another node whose agent or Team members have no usable launch there: no usable default, and that node's router may not decide (Model Routing effectively off there, its router failed, or **auto-approve is off there**: its router only proposes) | the delegated agent or the Team members without a launch, on the other node; the card is on the delegating node |

Nothing else asks for a launch: the person's own launches (the launch form), configured placements, existing copies,
application launches, restores and the router's own run keep their own rules.

## 3. Modes

| Setting | Values | Default |
| --- | --- | --- |
| **Model Routing** (`AUTOBYTEUS_MODEL_ROUTING_ENABLED`) | on / off | **off** unless a router is already configured; an explicit choice always wins |
| **Auto-approve** (`AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE`) | on / off, only meaningful while Model Routing is on | **off** |

- **Model Routing is effectively on** only when the setting is on **and** the router's runtime and model are configured
  (Settings → Model Routing → Configuration, the standard launch selector). An unreadable switch counts as unset.
- Turn on the switch first. If no model is configured (`ROUTER_NOT_SET`), Configuration opens and asks for one.
  Routing stays inactive until it is chosen. Switching off (`OFF`) keeps the saved model but disables its controls.
- The page shows the **saved** Auto-approve choice even when the control is disabled. Neither `OFF` nor
  `ROUTER_NOT_SET` permits a router request or automatic approval. Dispatch uses the effective mode, not the
  saved checkbox value. Saving the first model prepares the workspace for validation but does not start a run.
- Effectively off = everything as before autobyteus-646: no usage-limit event, no exhaustion memory, no automatic
  switch, no routing checks at a start. Explicit choices still have their own live checks.

## 4. Who proposes (the strategies)

**At a start**, per agent, the first usable layer wins, in order:

1. the delegator's explicit `runtime_model` (on this node or, with `node`, on another; an agent can see another node's runtimes with `list_available_agent_runtimes({node})`);
2. the agent's own default; for a Team member, then the Team's default;
3. **the Model Router** (effectively on);
4. on this node only, if a default or inherited launch was blocked while routing was on: this agent's usable history pick;
5. the delegating run's launch (inherited) if usable; after a blocked skip, if inheritance is unusable, the node fallback;
6. on another node: **a launch is needed** (`not_configured`, § 5):
   the delegating node shows a card instead of a refusal.

An explicit `runtime_model` turns Model Routing off for the whole delegation, and it is the delegator's choice: the
agents it does not name take defaults and inheritance only. On another node, when an agent it did not name has no usable default
there, the delegation is **refused to the delegator** (no card), naming the agents that need a launch; the delegator
completes its choice (`list_available_agent_runtimes({node})`) and delegates again. The card is only for a delegation
where nobody chose.

**At a usage limit**, one strategy proposes:

- effectively **on**: **the Model Router**, within its **time limit** (Settings → Model Routing, default 10 minutes, 1–30); when it does not answer in time or fails (its run
  errors or stops, it is not usable, or its own model is blocked), the agent's history (its most used usable launch in the last 30 days), then the node's most used, with the
  router's failure noted;
- effectively **off**: the agent's history, then the node's most used.

Never suggest the failed runtime and model for this switch, even when the provider reports no limit.
A skipped layer is shown as a note (what was configured, why it could not be used, what is used instead).

## 5. What happens with a proposal

**The rules** (every row below follows them):

1. **A person's own choice is never overridden by a strategy.** The launch form, the delegator's explicit `runtime_model` and Settings are choices; no strategy proposes there.
2. **A strategy proposes when a launch is needed and nobody chose.** History when Model Routing is effectively off; the Model Router when it is on.
3. **A card appears only when** (a) running work must change runtime (a usage limit) and auto-approve is off or the run belongs to an application, or (b) a start on **another node** has no usable default there and that node's router may not decide (Model Routing effectively off there, its router failed, or auto-approve off there; the founder, 2026-12-15). Otherwise the proposal is applied at once. On this node a start without a usable default is applied at once (the router when on, else the delegating run's launch): it has a safe last layer, and the person can change it afterwards.
4. **On this node a start always has a launch** (the delegating run's, as the last layer), so a card for a start only occurs for another node.
5. **Whatever was applied or chosen is visible** (the `delegate_task` result, run Settings rows, the chat notice). Decisions shows only the router request and answer (§ 7). After an automatic switch the chat notice "Agent runtime changed" says from what to what (with settings), why (the usage limit and its reset time), who chose (the Model Router, this agent's history, or this node's fallback: its most used usable launch, else its first usable one) and the router's reason, live and in history.


| Reason | Run | Model Routing effectively off | On, auto-approve off | On, auto-approve on |
| --- | --- | --- | --- | --- |
| Start | — | applied (inherit / refuse as § 4) | **applied** at once on this node (no card exists at a start on this node; on another node see "Not configured") | applied at once |
| Usage limit | has a collaboration root | the **card**, history pick preselected | the **card**, the router's proposal preselected | **switched by itself**, a notice in the chat |
| Usage limit | application-owned | the **card** (app panel) | the **card** | the **card** (an app's run is never switched behind the app) |
| Usage limit | system-owned (the Model Router's own run) | nothing | nothing | nothing |
| Not configured | a delegation to another node (the **other node's** settings) | the **delegation card**, that node's history pick | the **delegation card**, that node's router's proposal | that node's router decides; it starts at once (when its router fails: the delegation card) |

**The card** (Continue, Switch model) uses the same proposal on desktop, phone and application panels.
On desktop and phone:

- the open card takes an initial snapshot and follows live updates. If it is still waiting three seconds after the remaining window, it reads once more, never in a loop. It shows the router choosing, then its suggestion and reason or why it failed. Switch model offers the history pick meanwhile and follows the newest proposal until the person edits it. After a server restart, only history is available;
- only the person's tap switches (Switch and continue), or Continue, or another launch the person chooses;
- every screen shows the same proposal; the first tap acts, a second is told it was already continued.

An application's picker cannot refresh or show the reason through the current SDK. It waits up to 60 seconds
from opening, never beyond the card's deadline, then shows the current pick. If the router is still working,
reopen the picker later for its answer. The person always decides in an application.

**The delegation card** (reason `not_configured`):

- the delegating agent's `delegate_task` is answered at once: "waiting for the person to choose a runtime for <target> on node N"; it can carry on;
- the card appears in the delegating agent's conversation on the delegating node: per agent that needs a launch, the standard runtime/model selector filled with the other node's usable runtimes, models and settings (the same report that node's `list_available_agent_runtimes` gives), preselected with **that node's router's proposal** when its router is configured (auto-approve off there), otherwise that node's history pick; Start, or Cancel;
- Start starts the delegation on the other node with the chosen launches; the delegating agent then receives "started on node N: run <id>" (for a Team, the Team run and its members); Cancel tells it "cancelled by the person";
- the card stays until Start or Cancel; desktop and phone show the same card; the first action wins.

## 6. The Model Router's interface

- One long-lived run of the built-in, internal Model Router agent per node. A launch change cancels open requests, stops that run and switches it in place at save time. Further changes before the next message edit the pending switch. The last choice applies to the same conversation, even when the person switches back.
  The owner replaces a recorded run only if it is missing, archived, never started, or cannot be restored. It logs the old run ID and the reason.
  A failed change or a previous session still shutting down keeps the run for a retry on the next request.
  The router handles **one runtime request at a time**;
  a request is sent only when the router is idle; **a request has the time limit set in Settings → Model Routing** (default 10 minutes, 1–30; the founder, 2026-12-15:
  "make it longer … and make the time able to be configured"), including its wait; at a usage limit the clock starts at
  the failure's time (the answer is due 5 s before the limit, the card asks until it; a change of the setting applies to
  later requests); at a start it starts when the delegation opens it and never outlasts the delegating agent's tool
  call (for an externally timed runtime, allow 60 s for the tool call and at most 50 s for peer HTTP); a request also ends early when the router's run errors or stops, Model Routing is
  turned off, or the router is replaced; its tools: `propose_runtime_and_model`, `list_available_agent_runtimes`, `search_memory` (the node's work journals, on a knowledge miss or when the user asks it to learn), reading, writing and editing files, the terminal (`run_bash`), web search and reading web pages (runtimes with their own file and shell tools use those); no collaboration tools.
- **Runtime request** (a system notice "Runtime request <id>"): only what the router cannot find itself: per agent its
  name, role, description and **why** it needs a launch (no usable default; usage limit on runtime/model, reset time),
  any runtime it must stay on, covered Team members as context, the Task when there is one, and its time limit. The
  platform gathers no facts for the router (the founder, 2026-12-15): it reads what this node can run with
  `list_available_agent_runtimes` (models, settings, usage limits, blocked models and their reset) and learns the
  agent's history itself (below). `propose_runtime_and_model` still checks the answer.
- **Answer:** the tool `propose_runtime_and_model({requestId, choices: [{agent, runtime, model, settings, reason}]})`,
  one launch per listed agent. `settings` is mandatory and may be `{}`; `reason` is one
  sentence. A launch that is not usable, misses an agent, names an unlisted agent, or has settings the model does not
  accept is refused with the reasons; the router corrects and answers again within its time.
- **Knowledge** is the router's own: one file, `model-routing-knowledge.md`, in its semantic memory folder. Its instruction names the file; the router reads and updates it with its own tools; no code reads it.
- **Its instruction** is a small `agent.md` plus two skills by responsibility: `answer-runtime-request` (the procedure for a runtime request) and `learn-routing-knowledge` (learning from the work journals and keeping what the user teaches). The request text names the first skill.
- **The router learns by itself** (the founder, 2026-12-15), as its instruction says: it reads its knowledge before
  every choice; when the knowledge is missing or does not cover this agent or kind of work, it first searches the
  node's work journals (`search_memory`, then reads the journal lines found: what the agent used, how it went, the
  switches and what the person chose), checks the runtimes (`list_available_agent_runtimes`) and the web when it needs
  to, records what holds and then answers within its time (each request states it); it tells the user what it recorded. It does not study after answering (the next request may be waiting). The user can teach or correct it in its
  conversation at any time.

## 7. What is recorded (while Model Routing is effectively on)

| Record | One per | Holds |
| --- | --- | --- |
| Router request | request ending on this node | The agents and need, the router launch, run if reached, times, answer with settings and reasons or failure/cancellation code and detail. Kept for 90 days. No subsequent action is inferred. |
| Pending remote start | delegation waiting at a delegation card (on the delegating node) | the delegating run, the target node and address, the Task, the agents that need a launch with why and the other node's suggestion, status (waiting, starting, started, cancelled); the other node's runtimes are not stored: the card reads them live from that node |

Usage-limit events and card suggestions are transient. A failed turn remains in its run's traces. Run Settings keeps the source and reason, not a task kind or a link to a decision.

## 8. Across nodes

The node where the agent runs decides with its own settings, router, runtimes and records. The delegating node shows
the launches the other node reports (the `delegate_task` result, run Settings rows). A launch named for another node
(the delegator's `runtime_model` with `node`, read with `list_available_agent_runtimes({node})`, or the person's choice
at the delegation card) is a choice there, checked by that node like a person's.

## 9. Examples

| Situation | Result |
| --- | --- |
| A Team delegated here, Model Routing on with a router, two members without defaults | the router chooses both, with settings; they start at once; one request record with two choices |
| The same, Model Routing off | the two members inherit the delegating run's launch |
| A Team delegated to node docker, no defaults there, docker has no configured router | the PM's `delegate_task` answers "waiting for the person …"; a card in the PM's conversation lists docker's runtimes for each member; you choose and Start; the Team starts on docker; the PM gets the run IDs |
| Your run hits Codex's weekly limit, Model Routing on, auto-approve off | the card shows "Asking the Model Router…", then Claude · Sonnet 5 · thinking high with the router's reason; you tap Switch |
| The same, auto-approve on | the run switches to the router's choice by itself, with a notice |
| An app's chat run hits its limit, auto-approve on | the card in the app panel with the router's proposal; nothing switches until the person taps |
