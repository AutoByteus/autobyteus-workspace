# Requirements: autobyteus-874 round 2, Model Routing without a switch

- **Status:** Draft, on hold. The founder first asked to remove the switch (D-4), then wrote "that switch is used to disable", which reads as keeping it. Keep or remove is open again; nothing is built until he answers.
- **Task:** autobyteus-874 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the founder (2026-12-18).
- **Earlier rounds:** `tickets/done/autobyteus-874-routing-activation/` (investigation and the stable v1.5.19 release). Closed and not reopened.
- **Evidence:** [investigation-notes.md](investigation-notes.md). **Design:** [design-spec.md](design-spec.md).

## Request

"Founder requests removal of the global Model Routing switch … Routing should depend on configuring a router runtime and model: unconfigured is inactive. Retain the separate Auto-approve control, off by default. … Show how users stop routing again, what happens for invalid/unavailable configuration, and how to preserve previously explicit OFF with a saved model without surprise requests or token costs. Account for explicit ON, unset, auto-approval, upgrade, restart, delegation and usage-limit behavior. Check impacted settings and clients. Return recommendation and unresolved migration decisions to founder before implementation. No release, live settings changes or reopening completed release work."

## Use cases

| ID | Use case | Status |
| --- | --- | --- |
| UC-1 | The person chooses the router's runtime and model. Routing is on | Changed (no switch to turn) |
| UC-2 | **The person stops routing:** "Remove router" on Settings → Model Routing. Routing is off; open router requests end; the router's live run stops (it stays in history); auto-approve goes off | New |
| UC-3 | No router set (fresh install, or after UC-2). Inactive: delegations and usage-limit cards behave as with routing off; no router turn, no tokens | Changed (same behaviour, no switch) |
| UC-4 | A router is set but unusable (signed out, runtime gone, model not offered, model blocked, report unreadable). On but not active: no router turn; delegation falls back with a note; the card keeps the history pick; the page names the problem | Passing through |
| UC-5 | Auto-approve: off by default, can be turned on only while a router is set; with it on, a usage limit switches by itself | Changed (enabled by "router set", not by the switch) |
| UC-6 | **Upgrade** of a node with the switch stored: explicit off, explicit on, or never set, with or without a saved model (table in M-1) | New (one-time step) |
| UC-7 | Restart: the state after UC-1…6 survives a restart unchanged | Passing through |
| UC-8 | Delegation and usage limits call the router only while a router is set and usable | Passing through |
| UC-9 | A delegation to another node with no router set there: the refusal says no Model Router is set on that node | Changed (wording) |
| UC-10 | The generic Server Settings page no longer lists the switch | Changed |

## Requirements

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-1 | Model Routing is on exactly when the router's runtime and model are set. No other setting turns it on or off. | UC-1, UC-3 |
| REQ-2 | The page offers "Remove router". It clears the router's runtime, model and settings, ends open router requests, stops the router's live run, and turns auto-approve off. | UC-2 |
| REQ-3 | Auto-approve stays a separate setting, off by default. It can be changed only while a router is set. | UC-5 |
| REQ-4 | A set but unusable router behaves as today: no router turn, the fallbacks and the visible reason. | UC-4, UC-8 |
| REQ-5 | **Upgrade:** a node whose switch was stored off never starts routing, not even in the first session after the upgrade (per M-1). The switch setting is removed from every node. | UC-6, UC-7 |
| REQ-6 | The switch disappears everywhere: page, GraphQL, status, Server Settings, texts, docs, tests. The cross-node wording says "no Model Router is set". | UC-9, UC-10 |

## Acceptance criteria

| ID | Criterion | REQ |
| --- | --- | --- |
| AC-1 | The page has no Model Routing switch. Choosing a model makes the status "on"; Remove router makes it "not set", and that survives a restart. | REQ-1, REQ-2 |
| AC-2 | After Remove router, a delegation that needs a launch makes no router request and inherits; a usage-limit card shows the history pick; the router run is stopped; auto-approve reads off. | REQ-2, REQ-3 |
| AC-3 | The auto-approve control is disabled while no router is set. | REQ-3 |
| AC-4 | For each upgrade case in M-1, the status in the first session after the upgrade and after a restart matches the table. No router request is recorded on an explicit-off node. | REQ-5 |
| AC-5 | With an unusable router: no router turn and no tokens, the request is recorded `NOT_ACTIVE`, and the note or reason is shown. | REQ-4 |
| AC-6 | `setModelRoutingEnabled`, `reasonCode "OFF"`, status `enabled` and the Server Settings entry no longer exist. The cross-node refusal says "no Model Router is set on node N". | REQ-6 |

## Scope Guardrail

- **Out of scope:** routing behaviour itself (who is asked, the time limit, the card's states); 687 work; any release.
- **Preserved:** auto-approve semantics; the router request history and the router's run in history; `TURNED_OFF` as a recorded end code ("routing was turned off", now by Remove router).

## Decisions

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| D-1 | "Stop routing" is **Remove router** on the same page (no hidden pause). Choosing a model again turns it on. | Solution Designer, within the founder's direction | Decided; the founder is informed |
| D-2 | Remove router also turns auto-approve **off**. Otherwise choosing a router months later would silently bring back automatic switches. | Solution Designer | Decided; the founder is informed |
| D-3 | Remove router stops the router's live run (kept in history), like a launch change does today. | Solution Designer | Decided |
| D-4 | **Remove the switch; a configured router is used automatically** (REQ-1, REQ-6). | The founder | **Decided (2026-12-18):** "if there's no model user didn't configure it, then it's also off, right? So why don't we remove this setting itself … if users already configure it … then the model routing will automatically be used … because we also have a priority." He did not mention nodes that stored OFF with a saved model, so M-1 stays open **Reopened 2026-12-18:** he later wrote "then it is all okay to stop use the model router we need to yeah that switch is used to disable". Read as *keep the switch*, not confirmed. |
| M-1 | **Upgrade, explicit OFF with a saved model.** The founder wants no surprise requests. Options: (a) **recommended:** the one-time startup step clears the saved router model, and auto-approve too, so routing stays off; the person chooses the model again to turn it on, and the step's log names the model it cleared. (b) Keep the model; routing turns on after the upgrade (the surprise he wants to avoid). (c) Keep the model as a "paused" router: that is the switch again under another name. Other cases, decided as "no behaviour change": explicit ON or never set, with a model → stays on, and only the switch line is deleted; no model (any switch) → stays off, and only the switch line is deleted. | The founder | **Needs user** |
| M-2 | **Restart required?** Settings are read into memory before startup steps run (P-1), so a file-only change would leave routing on until the next restart. Options: (a) **recommended:** the server re-reads its settings file right after the startup steps and before any service starts, so the first session is already correct (this also fixes the same latent gap of the earlier sandbox-image rename); (b) accept routing until the first restart (rejected: surprise requests). | Solution Designer | **Decided (2026-12-18): follows M-1.** With M-1 (a), the server re-reads its settings (a). With M-1 (b), no saved router value changes, so neither the re-read nor the clearing step is needed. It is a technical consequence, not a separate question for the founder |
