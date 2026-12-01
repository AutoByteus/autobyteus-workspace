# Design Spec — ONE Model Routing switch (autobyteus-675)

## Solution And Approval Basis

- Current solution revision ID: `SR-002` (contract validated, DEC-004 decided; design Ready)
- Requirements: `requirements-doc.md` SR-001; the founder decided DEC-001 (off = before autobyteus-646), DEC-002 (off by default), DEC-005 (text delegated to the Solution Designer), DEC-006 (learn-from-history out), DEC-007 (only the two situations) on 2026-11-30. DEC-003 follows from DEC-001 (the founder's "switching is the router's job"; the safety net only inside routing). DEC-004 is put to him with the contract.
- Authorities read: `solution-designer` SKILL.md and references as updated (Principle 17, project documents), `DESIGN.md`, `GLOSSARY.md`, autobyteus-646 and autobyteus-32 archives.

## Data Contract

Contract location: this section. Shown to the founder: the Solution Designer's conversation message of 2026-11-30 (this contract and its validation).

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Change | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- | --- |
| Server setting | node `.env` (server settings) | `AUTOBYTEUS_MODEL_ROUTING_ENABLED` | **meaning widens** | The one switch: on = the Model Router chooses (a) for delegated agents/members with no usable default and (b) for a run whose runtime reached its usage limit; off = neither, and no other automatic choice (as before autobyteus-646). Off unless `"true"` (unchanged) | Model Routing page (`setModelRoutingEnabled`) | `readModelRoutingEnabled`: `ModelRouter`, `FallbackChooser`, **the usage-limit switch listener (new reader)**, **the delegation's exhausted-skip (new reader)** |
| Server setting | node `.env` | `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` | **removed from code** | — | nothing | nothing; a stored value is left as it is (DEC-004) |
| GraphQL status | `modelRoutingStatus` (server → web) | `usageLimitSwitchEnabled` | **removed** | — | — | — |
| GraphQL mutation | `setUsageLimitSwitchEnabled(enabled)` | — | **removed** (clean cut, DESIGN.md rule 9) | — | — | — |
| Built-in agent definition | `built-in-agents/templates/model-router/agent-config.json` (synced at startup) | `toolNames` | **+ `submit_runtime_switch`** | The router may answer switch requests | template | agent definition sync → the router's run |
| Built-in agent instructions | `…/model-router/agent.md` | body | **+ section "Switch requests"**; intro and `description` name both jobs | How to answer a switch request (text below) | template | the router's run |
| Switch request (system notice into the router's run) | server → Model Router agent | text from `buildSwitchRequestText` | unchanged | "Switch request <id> …", agent, why, usable now, 30-day launches, earlier switches, `knowledge.md` | `ModelRouter.requestSwitch` | the router (now instructed) |
| `submit_runtime_switch` arguments | Model Router → server (tool) | `requestId`, `runtime`, `model`, `reason` | unchanged | the router's answer, checked against the request's usable list | the router | `ModelRoutingSessions.submitSwitch` |
| Exhaustion records, switch records (646 C-1, C-2) | `<appData>` run-event files | — | **written only while the switch is on**: off = no usage-limit event, no exhaustion memory, no switch (the founder: "completely … the behavior before" 646) | — | detector (on only), switch listener (on only) | exhaustion view, router request, page |

- Identities and lifecycle: unchanged from autobyteus-646 while on (a usage-limit event per run and turn; a switch record per handled event). While off the detector publishes nothing, so nothing is remembered; when the switch is turned on, memory starts from the next limit.
- The router's new instruction section (DEC-005, written by the Solution Designer):

  > ## Switch requests
  >
  > A switch request arrives as a system notice that starts with "Switch request <id>". An agent was already working when its runtime stopped it (for example its usage limit was reached), and its work must continue now on another runtime. The request gives the agent, why it stopped, the runtimes and models usable now (exhausted ones are already left out), the agent's launches in the last 30 days, its earlier switches with their outcome, and your current `knowledge.md`.
  >
  > For each request:
  >
  > 1. Choose one runtime and one model from the request's "Usable now" list. Do not call `list_available_agent_runtimes`; the list is current, and time is short.
  > 2. Prefer, in this order: what `knowledge.md` says for this agent or this kind of work; a runtime and model this agent used before, especially one an earlier switch moved it to successfully; otherwise a capable model on another runtime. Avoid a runtime an earlier switch of this agent failed on.
  > 3. Answer with `submit_runtime_switch` with the request's `requestId`, `runtime`, `model` and `reason` (one sentence: why this runtime and model for this agent now).
  > 4. If the tool answers that the choice was not accepted, choose again from the list and submit at once. Each request has about 40 seconds in total; without an answer in time, the agent continues on the runtime it used most.
  >
  > Answer in one turn and do not ask questions; nobody is there to answer. When a switch teaches you something lasting (an agent works well or badly on a runtime, a runtime often runs out), add it to `knowledge.md` after you have answered.

### Examples

- Status after the change (on, router set): `{"enabled": true, "routerLaunch": {"runtimeKind": "claude_agent_sdk", "llmModelIdentifier": "claude-sonnet-5-5", "llmConfig": null}, "active": true, "reasonCode": null, "reasonParams": {}, "reasonText": null, "agentRunId": "model_router_…"}` — no `usageLimitSwitchEnabled`.
- Router answer: `submit_runtime_switch({"requestId": "sw_7f3", "runtime": "claude_agent_sdk", "model": "claude-sonnet-5-5", "reason": "It ran this agent well before and has limit left."})`.
- A node's `.env` after the update that had the old switch set: `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false` stays as text, read by nothing; shown under Server Settings as a custom setting (E-09).

### Data Contract Validation

| Case | Flow step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| W1 off, a run hits its usage limit | detector reads the one switch = off → publishes nothing; the run stays in Error with the runtime's own message (as before 646) | `MODEL_ROUTING_ENABLED` | nothing | Yes |
| W2 on, router set, a run hits its limit | listener → `FallbackChooser.choose` → `askRouter` → switch request (queue, 40 s) → router answers `submit_runtime_switch` → checked → `RunRuntimeSwitcher` → notice "… chosen by the Model Router" | switch, router launch, usable now, history, switch records, `knowledge.md` | switch record `chosenBy: model_router` | Yes (needs the template change) |
| W3 on, router does not answer in 40 s / fails / its own launch is exhausted | `askRouter` → failed → history pick → node fallback → none usable = Error notice | as W2 | switch record `chosenBy: agent_history` with `routerFailure` | Yes |
| W4 on, router not set | `askRouter`: no router launch → failed "router not set" → history (as W3) | as W3 | as W3 | Yes |
| W5 off, delegation whose default is exhausted | resolver: exhaustion verdict **not applied** while off → starts on the default (as before 646) and its first turn hits the limit (W1) | `MODEL_ROUTING_ENABLED` | — | Yes (exhausted-skip gated by the switch) |
| W6 on, delegation whose default is exhausted | skipped as exhausted → router chooses (routing request) → else history | as today | decision record | Yes |
| W7 on, agent with no default (32's case) | unchanged | — | — | Yes |
| W8 a node that stored `USAGE_LIMIT_SWITCH_ENABLED=false` with Model Routing on | after the update the router switches at a limit (the old opt-out is gone) | — | — | Yes, a behavior change (DEC-004, release note) |
| W9 the page | one switch, its explanation (on/off in plain words, en + zh-CN); Configuration keeps the router's runtime/model and "Talk to the router" | status without `usageLimitSwitchEnabled` | `setModelRoutingEnabled` | Yes |

- Checks run against real dependencies: read-only reading of the source for every reader of both settings (E-01, E-02, E-05, E-10), the switch request text and the answer tool's parameters (E-11), and how the settings service lists keys it does not know (E-09). No stored data read (the founder's node is not used; TESTING.md).
- Contract changes the validation caused: W5 adds the switch as a reader of the delegation's exhausted-skip; the founder's restatement (2026-11-30) makes the detector a reader too (off publishes nothing). Otherwise "off" would not be "as before 646".

## Persisted Data / State Transition Decision

`AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED`: no migration (DEC-004 recommendation); left in `.env`, read by nothing, listed as a custom setting where it was ever set. Model Routing key: unchanged name and default. Run-event files: unchanged.

## Current-State Read And Intended Change

Two settings gate autobyteus-646 and autobyteus-32 independently (E-01, E-02, E-12); 646's detector, exhaustion skip and switch listener run whatever Model Routing says (E-10, E-12); the router is never told about switch requests (E-04). The change makes `readModelRoutingEnabled` the one gate of every automatic choice and wires the router to answer switch requests.

## Change Scope

- Server:
  - `model-routing/model-routing-settings.ts`: remove `USAGE_LIMIT_SWITCH_ENABLED_SETTING_KEY`, `readUsageLimitSwitchEnabled`, its normalizer and `setUsageLimitSwitchEnabled`.
  - `services/server-settings-service.ts`: remove its registration.
  - `compositions/run-events-composition.ts`: the switch listener's `enabled` reads `readModelRoutingEnabled`; the detector publishes only while it is on (give `UsageLimitDetector` an `enabled()` dependency, read per event, like the listener); the delegation's fallback binding (`configureFallbackLaunch`) answers `null` while off.
  - `launch-preferences/launch-usability-check.ts` / `collaborator-launch-resolver.ts`: the exhausted-model verdict (646 R-2) is applied only while Model Routing is on (pass the exhaustion port's reading only when on, through the same `routing` presence the resolver already has: `openDelegation()` returns null while off). Do not add a second switch read in the usability check: the resolver's `routing` is the one decision per delegation.
  - `model-routing/services/model-router.ts`: drop `usageLimitSwitchEnabled` from the status.
  - `api/graphql/types/model-routing.ts`: remove `setUsageLimitSwitchEnabled`.
  - `built-in-agents/templates/model-router/agent-config.json` (+ `submit_runtime_switch`) and `agent.md` (description and intro name both jobs; "Switch requests" section as written in the Data Contract).
- Web: `ModelRoutingSetup.vue` (remove the usage-limit row), `ModelRoutingManager.vue` (handler), `graphql/mutations/modelRoutingMutations.ts`, `types/modelRouting.ts`, `generated/graphql.ts`, i18n en + zh-CN (remove the two `usageLimitSwitch` keys; the page description says plainly what on and off mean, en + zh-CN). Decisions, Overview, Runtimes unchanged.
- Docs: `docs/model_routing.md`, `docs/settings.md`, `GLOSSARY.md` (Model Routing: one switch, its two situations), the autobyteus-670 phone demo list if it names the removed mutation.
- Deliberately left alone: the router's routing requests, the 40 s budget, the one-at-a-time queue, the history chain itself, 646's switch mechanics and notices while on; other failure kinds (DEC-007); learn from history (autobyteus-683); 314's leftovers (below).

## Spines

- DS-A usage limit: `run ERROR (usage_limit) → UsageLimitDetector [switch on?] → hub usage_limit_reached → exhaustion view + UsageLimitSwitchListener [switch on?] → FallbackChooser.choose → askRouter (switch request, 40 s, router answers submit_runtime_switch) | history → node → none → RunRuntimeSwitcher → notice`.
- DS-B delegation: `delegate_task → resolver → ModelRouter.openDelegation() [null while off] → usability check (exhausted verdict only with routing) → router / history after exhausted skip / inherited / refusal`.

## Ownership

`readModelRoutingEnabled` is the only switch; read per event by the detector and the listener, per delegation by `ModelRouter.openDelegation` (whose result the resolver passes on). No other module reads a routing switch.

## Task Size And Architectural Risk

- Size `Medium` (~15 files, mostly removals and three gates, one template, page row, docs, tests). Risk `Low`: no new subsystem, contract or migration; it narrows when existing 646 code runs and wires an existing tool.
- Escalation trigger: a gate that cannot be placed without a second switch read or a callback across owners.

## Tests

- Built-server test: Model Routing on, a stub-free router run answering a switch request with `submit_runtime_switch` within the budget (real router on one runtime with test-vault keys, or the existing fake router agent where a live model is not available — the switch must arrive at `RunRuntimeSwitcher` with `chosenBy: model_router`); one where the router does not answer and history decides after 40 s.
- Off: a usage-limit error publishes nothing, writes no switch record, the run stays in Error (W1); a delegation with an exhausted default starts on it (W5).
- Settings/GraphQL/web: the removed key, field and mutation are gone; the page shows one switch (en, zh-CN).
- Base note: `restoreAgentRun` / `agentRunCollaborationMemberProjection` test-only GraphQL fields were removed (autobyteus-546); use `tests/e2e/helpers/restore-agent-run.ts`.
- Synthesized data only; never the founder's node or settings (TESTING.md).

## autobyteus-314's leftovers

- Honest router status (FU-011): not part of the one-switch change; it stays with 314.
- Stopping the replaced router run's process (FU-004): independent; stays with 314.
- Outcome learning: delivered by 646 for usage limits and now reaches the router (this ticket wires the answer).
