# Investigation notes: autobyteus-874, when Model Routing really turns on

- **Task:** autobyteus-874 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the founder.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-874-routing-activation`. Branch `investigate/autobyteus-874-routing-activation`, from `origin/personal` `3e6de7ad84`. Its only difference from `v1.5.19-beta.3` (`8c71a15ec8`) is the ticket records.
- **Compared:** `v1.5.17` (`875e43a795`, the current stable release) and `v1.5.19-beta.3` (`8c71a15ec8`).
- **Authorities read:** requirements-engineering.md; the 771 requirements (DEC-001, DEC-004, DEC-007, DEC-012, DEC-019, DEC-020); `docs/model-routing-contract.md` § 3; `autobyteus-server-ts/docs/modules/model_routing.md`.
- **Safety:** I used the released macOS arm64 apps, each started with `pnpm isolated-app start --app … --data-root /tmp/ab874/…` on a new private data root. No API keys, no provider calls, no founder or product node, and every instance was stopped afterwards. Machine load was 23–39, so I ran one instance at a time and reused recorded e2e results instead of rerunning heavy suites.

## How the switch is stored and read (code)

| | v1.5.17 | v1.5.19-beta.3 |
| --- | --- | --- |
| Stored setting | `AUTOBYTEUS_MODEL_ROUTING_ENABLED` in the node's `.env`, written only by the page's switch (`setEnabled`) | Same key, same writer. Choosing the router's model writes only `…_ROUTER_RUNTIME`, `…_ROUTER_MODEL` and `…_ROUTER_LLM_CONFIG` (`model-routing-settings.ts:211-242`) |
| Setting absent | **off** (`readModelRoutingEnabled`: on only when `=== true`, `v1.5.17:…/model-routing-settings.ts:55-57`) | **on** (`readRoutingState`: off only when stored `false`, `…/model-routing-settings.ts:108-115`; 771 DEC-007, `docs/model-routing-contract.md:35`) |
| Router model not set | Status `OFF` when the switch is off. The switch can be turned on without a model | Effectively off, `ROUTER_NOT_SET`. The page shows the switch off and disabled with "Choose the router's model first." (771 DEC-012) |
| Auto-approve | Does not exist. With routing on, a usage limit switches the run automatically (646/675) | `AUTOBYTEUS_MODEL_ROUTING_AUTO_APPROVE`, absent = off. With routing on and auto-approve off, the card is preselected with the router's proposal and the person taps (771 DEC-001/004) |
| What the page shows | The `enabled` field of the server status (`ModelRoutingManager.vue:94`) | The same field (`ModelRoutingManager.vue:136`); the switch is disabled while `ROUTER_NOT_SET` (`:141`, `:13`) |

The change came with 771 (`3f01a72a69`, merged `cf9c0e4b0f`), first released in `v1.5.18-beta.4`. 314 did not change it. The 771 e2e states it on purpose: "DEC-007/020: configuring alone enables routing" (`model-routing-delegation.e2e.test.ts`, MR-02).

## Live checks on isolated instances (2026-12-17)

| # | Instance and steps | Stored keys afterwards | Status / page | Evidence |
| --- | --- | --- | --- | --- |
| L1 | v1.5.17, fresh | none | `enabled:false`, `OFF` | rq output (this file) |
| L2 | v1.5.17: chose the router model (autobyteus · deepseek-v4-flash); switch not touched | `ROUTER_RUNTIME`, `ROUTER_MODEL`, empty `LLM_CONFIG`; **no `ROUTING_ENABLED`** | `enabled:false`, `OFF` | `evidence/env-after-1.5.17-model-only.txt` |
| L3 | **Upgrade:** the same data root started with beta.3 | unchanged | **`enabled:true`**, `autoApprove:false`. The page's "Use the Model Router" switch is **on**. Not active only because this model is not usable without a key (`MODEL_NOT_OFFERED`); with a working model it is active | `evidence/beta3-after-upgrade-model-set-switch-unset.png` |
| L4 | beta.3: auto-approve on | `AUTO_APPROVE=true` | `enabled:true, autoApprove:true` | rq output |
| L5 | beta.3: switch off | `ROUTING_ENABLED=false`; `AUTO_APPROVE=true` stays | `enabled:false, autoApprove:false, OFF` | rq output |
| L6 | beta.3: **restart** | unchanged | still `OFF` | rq output |
| L7 | beta.3: switch on again | `ROUTING_ENABLED=true` | `enabled:true` and **`autoApprove:true` again** (the stored value came back) | rq output |
| L8 | beta.3: auto-approve off | `AUTO_APPROVE=false` | `enabled:true, autoApprove:false` | `evidence/env-upgrade-root-final.txt` |
| L9 | beta.3, **fresh** | none | `enabled:false, ROUTER_NOT_SET` (the screenshot on docker-8001 is this state) | rq output |
| L10 | beta.3 fresh: auto-approve set on while not configured | `AUTO_APPROVE=true` written, then reset | status still `ROUTER_NOT_SET`, auto-approve reported off | rq output |
| L11 | beta.3 fresh: **chose the router model only** | `ROUTER_*` keys; **no `ROUTING_ENABLED`** | **`enabled:true`**. The page switch is **on** and enabled | `evidence/beta3-fresh-after-choosing-model.png`, `evidence/env-fresh-beta3-after-model.txt` |
| L12 | **Upgrade, explicit off:** v1.5.17 set the model, switched on, then off; then beta.3 | `ROUTING_ENABLED=false` | beta.3 `enabled:false, OFF` | `evidence/env-upgrade-explicit-off.txt` |

The UI, the stored values and the server status agree in every case. The page shows exactly what the server reads. The gap is not a display bug: the server treats a missing switch as on.

## When the router is really called (code and recorded e2e)

Everything below holds only while `readRoutingState().enabled` is true: the switch is not stored `false` **and** the router's runtime and model are set.

- **Delegation** (`collaborator-launch-resolver.ts:116-185`). With no explicit `runtime_model` from the delegator, `openDelegation` reads the node's runtime facts. One router request covers every agent or member that neither its own default nor its Team's default covers. While routing is on, a default whose model is blocked by a used-up limit is skipped ("blocked until …") and also goes to the router (U3/U4b). While it is off, that default is used as before.
  - Recorded passes on the 314 code: MR-01 (not configured: no request, no record), MR-02 ("configuring alone enables routing": the router is asked once for the uncovered members), MR-05 (a blocked default is skipped only while on), MR-06 (router signed out: status `SIGNED_OUT`, the delegation notes the inactive router). Source: `tickets/done/model-router-outcome-feedback/evidence/API-06-fresh.log`, `API-04-SR017.log`.
- **Usage limit** (`run-events-composition.ts:111-135`, `usageLimitAction`):
  - off → the failed-turn card preselects the history pick, and the router is not called;
  - on with auto-approve off → the router is asked once per failed turn, and the card shows its proposal; the person taps;
  - on with auto-approve on → the router decides and a root-held run switches by itself (an application's run always gets the card).
- **Calls that cost nothing:** the router agent runs only when asked. Opening the page reads the runtimes' reported limits; it does not spend tokens.

## Findings

| ID | Finding | Kind |
| --- | --- | --- |
| F-1 | **Unexpected activation on upgrade.** A v1.5.17 node that chose a router model but never turned the switch on is **on** after the upgrade (L2→L3). No setting changed; only the meaning of "absent" did. From then on, every delegation to an agent without a usable default, and every usage-limit failure, starts a router turn on the router's model (tokens) and changes the card's preselection. | Behaviour change from 771 DEC-007. Not a coding defect, but it conflicts with the founder's "off until explicitly enabled" |
| F-2 | **On a fresh install, choosing the model turns routing on** without the person touching the switch (L11). This is 771 DEC-007/DEC-012 as designed and tested (MR-02). | Founder decision to confirm or reverse |
| F-3 | An explicit off survives a restart and an upgrade (L6, L12). With no model chosen, everything stays inactive (L9) | Works |
| F-4 | Auto-approve keeps its stored value while routing is off and returns when routing is turned on again (L5→L7). It is also stored while the router is not configured (L10). The page shows it off and disabled meanwhile, so nothing acts on it while off | Minor; matches DEC-004 ("exists only while Model Routing is on"). Worth knowing |
| F-5 | A v1.5.17 node with routing **explicitly on** changes behaviour at a usage limit after the upgrade: it showed an automatic switch, and now gets a card with the router's proposal, because auto-approve is absent = off | Intended change (771 DEC-001); the release notes must say so |
| F-6 | AC-021 (a live switch on a really blocked model) is still not tested. Native AutoByteus usage limits are not classified (D-25, autobyteus-873) | Known limitation |
