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
  used-up limit and is not remembered exhausted, and whose settings are valid for the model. The blocked and exhausted
  checks apply only while Model Routing is on (§ 3).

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
| **Model Routing** (`AUTOBYTEUS_MODEL_ROUTING_ENABLED`) | on / off | **on** (absent = on; a stored `false` = off) |
| **Auto-approve** (`AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE`) | on / off, only meaningful while Model Routing is on | **off** |

- **Model Routing is effectively on** only when the setting is on **and** the router's runtime and model are configured
  (Settings → Model Routing → Configuration, the standard launch selector). Not configured = effectively off: the page
  shows the switch off and disabled with "Choose the Model Router's runtime and model first".
- Effectively off = everything as before autobyteus-646: no usage-limit event, no exhaustion memory, no automatic
  switch, no blocked or exhausted checks at a start.

## 4. Who proposes (the strategies)

**At a start**, per agent, the first usable layer wins, in order:

1. the delegator's explicit `runtime_model` (on this node or, with `node`, on another; an agent can see another node's runtimes with `list_available_agent_runtimes({node})`);
2. the agent's own default; for a Team member, then the Team's default;
3. **the Model Router** (effectively on);
4. this node only: the delegating run's launch (inherited); another node: **a launch is needed** (`not_configured`, § 5):
   the delegating node shows a card instead of a refusal.

**At a usage limit**, one strategy proposes:

- effectively **on**: **the Model Router**; when it does not answer within 40 s, is not usable or its own model is
  exhausted, the agent's history (its most used usable launch in the last 30 days), then the node's most used, with the
  router's failure noted;
- effectively **off**: the agent's history, then the node's most used.

A skipped layer is shown as a note (what was configured, why it could not be used, what is used instead).

## 5. What happens with a proposal

**The rules** (every row below follows them):

1. **A person's own choice is never overridden by a strategy.** The launch form, the delegator's explicit `runtime_model` and Settings are choices; no strategy proposes there.
2. **A strategy proposes when a launch is needed and nobody chose.** History when Model Routing is effectively off; the Model Router when it is on.
3. **A card appears only when** (a) running work must change runtime (a usage limit) and auto-approve is off or the run belongs to an application, or (b) a start on **another node** has no usable default there and that node's router may not decide (Model Routing effectively off there, its router failed, or auto-approve off there; the founder, 2026-12-15). Otherwise the proposal is applied at once. On this node a start without a usable default is applied at once (the router when on, else the delegating run's launch): it has a safe last layer, and the person can change it afterwards.
4. **On this node a start always has a launch** (the delegating run's, as the last layer), so a card for a start only occurs for another node.
5. **Whatever was applied or chosen is visible** (the `delegate_task` result, run Settings rows, the chat notice, Decisions) and recorded (§ 7).


| Reason | Run | Model Routing effectively off | On, auto-approve off | On, auto-approve on |
| --- | --- | --- | --- | --- |
| Start | — | applied (inherit / refuse as § 4) | **applied** at once on this node (no card exists at a start on this node; on another node see "Not configured") | applied at once |
| Usage limit | has a collaboration root | the **card**, history pick preselected | the **card**, the router's proposal preselected | **switched by itself**, a notice in the chat |
| Usage limit | application-owned | the **card** (app panel) | the **card** | the **card** (an app's run is never switched behind the app) |
| Usage limit | system-owned (the Model Router's own run) | nothing | nothing | nothing |
| Not configured | a delegation to another node (the **other node's** settings) | the **delegation card**, that node's history pick | the **delegation card**, that node's router's proposal | that node's router decides; it starts at once (when its router fails: the delegation card) |

**The card** (the failed turn's card: Continue, Switch model) is the same on desktop, phone and application panels:

- it preselects the stored proposal; while the router is being asked (at most **40 s after the failure**) it shows
  "Asking the Model Router…" with the history pick preselected, then the router's proposal with its reason, or
  "The Model Router didn't answer";
- only the person's tap switches (Switch and continue), or Continue, or another launch the person chooses;
- every screen shows the same proposal; the first tap acts, a second is told it was already continued.

**The delegation card** (reason `not_configured`):

- the delegating agent's `delegate_task` is answered at once: "waiting for the person to choose a runtime for <target> on node N"; it can carry on;
- the card appears in the delegating agent's conversation on the delegating node: per agent that needs a launch, the standard runtime/model selector filled with the other node's usable runtimes, models and settings (the same report that node's `list_available_agent_runtimes` gives), preselected with **that node's router's proposal** when its router is configured (auto-approve off there), otherwise that node's history pick; Start, or Cancel;
- Start starts the delegation on the other node with the chosen launches; the delegating agent then receives "started on node N: run <id>" (for a Team, the Team run and its members); Cancel tells it "cancelled by the person";
- the card stays until Start or Cancel; desktop and phone show the same card; the first action wins.

## 6. The Model Router's interface

- One long-lived run of the built-in, internal Model Router agent per node; it handles **one runtime request at a time**;
  a request is sent only when the router is idle; each request has **40 seconds** including its wait (at a usage limit the
  answer is due 35 s after the failure, so the card's 40 s include storing it); no collaboration tools.
- **Runtime request** (a system notice "Runtime request <id>"): per agent its name, role, description and **why** it
  needs a launch (no usable default; usage limit on runtime/model, reset time), any runtime it must stay on, the
  runtimes and models usable now **with each model's settings and allowed values**, its recent launches and earlier
  switches with their outcome (who proposed, whether the person took it), covered Team members as context, and the
  Task when there is one.
- **Answer:** the tool `propose_runtime_and_model({requestId, choices: [{agent, runtime, model, settings, taskKind, reason}]})`,
  one launch per listed agent. `settings` is mandatory and may be `{}`; `taskKind` is 1–40 characters; `reason` is one
  sentence. A launch that is not usable, misses an agent, names an unlisted agent, or has settings the model does not
  accept is refused with the reasons; the router corrects within its 40 s.
- **Knowledge** is the router's own (its semantic memory); no code reads or names a knowledge file.

## 7. What is recorded (while Model Routing is effectively on)

| Record | One per | Holds |
| --- | --- | --- |
| Decision record | agent of a fresh delegated copy | the Task, the launch, the source (agent default, Team default, Model Router, inherited), task kind and reason, skipped layers |
| Usage-limit event | failed turn on a used-up limit | the runtime and model, blocked models with their reset |
| Switch proposal | usage-limit failure with a card | the failed launch, the need, the proposal, who proposed, reason, router failure |
| Pending remote start | delegation waiting at a delegation card (on the delegating node) | the delegating run, the target node and address, the Task, the agents that need a launch with why, the other node's options when read, status (waiting, started, cancelled) |
| Switch record | switch at a usage limit | from, to (with settings), who chose (the router, history, the node fallback, or the person), who proposed, whether the person took the proposal, outcome |

## 8. Across nodes

The node where the agent runs decides with its own settings, router, runtimes and records. The delegating node shows
the launches the other node reports (the `delegate_task` result, run Settings rows). A launch named for another node
(the delegator's `runtime_model` with `node`, read with `list_available_agent_runtimes({node})`, or the person's choice
at the delegation card) is a choice there, checked by that node like a person's.

## 9. Examples

| Situation | Result |
| --- | --- |
| A Team delegated here, Model Routing on with a router, two members without defaults | the router chooses both, with settings; they start at once; decision records |
| The same, Model Routing off | the two members inherit the delegating run's launch |
| A Team delegated to node docker, no defaults there, docker has no configured router | the PM's `delegate_task` answers "waiting for the person …"; a card in the PM's conversation lists docker's runtimes for each member; you choose and Start; the Team starts on docker; the PM gets the run IDs |
| Your run hits Codex's weekly limit, Model Routing on, auto-approve off | the card shows "Asking the Model Router…", then Claude · Sonnet 5 · thinking high with the router's reason; you tap Switch |
| The same, auto-approve on | the run switches to the router's choice by itself, with a notice |
| An app's chat run hits its limit, auto-approve on | the card in the app panel with the router's proposal; nothing switches until the person taps |
