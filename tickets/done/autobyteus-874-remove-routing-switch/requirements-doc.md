# Requirements: autobyteus-874 round 2, one Model Router run; switch first, then model

- **Status:** Approved (2026-12-18)
- **Task:** autobyteus-874, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. **Requested by:** `/project_task_manager` for the founder.
- **Approval:** the founder, 2026-12-18, in the Solution Designer's conversation: "So we don't remove the switch because I still think maybe this is still needed … we definitely should fix the bug. Yeah, put the bug in this ticket." Part 2, the founder, 2026-12-18: "the global enable is enable the whole feature. And then only after you enable, then you can configure it. So this is the correct order." D-2…D-4 and D-7…D-9 below are the Solution Designer's, within that direction.
- **Evidence:** [investigation-notes.md](investigation-notes.md), "One router run". **Design:** [design-spec.md](design-spec.md).
- **Not built:** removing the switch. Its requirements and design are kept in [not-built-switch-removal/](not-built-switch-removal/) as history only.

## Problem

**Part 1, one run.**
The founder: "there should only be one model router in agent instance … that doesn't matter what kind of model user use". Today, changing the router's model twice before its next message starts a second router run, and his conversation with the first one is left behind in history.

**Part 2, the order.** On a fresh node the main switch is greyed out until a router model is chosen, and choosing the model turns routing on by itself. The founder expects the opposite: first turn the feature on, then configure it.

## Use cases

| ID | Use case | Status | Basis |
| --- | --- | --- | --- |
| UC-1 | The person changes the router's runtime, model or settings once. Same run | Passing through | Works today |
| UC-2 | The person changes them **several times** before the router gets a message, including back to the first choice. Same run, on the last choice | **Broken today** | The founder's report; reproduced |
| UC-3 | The run's own model no longer matches what the router last recorded (edited in the run itself, or a stop between the two writes). The next change on Settings → Model Routing keeps the run | **Broken today** | Reproduced at the service level |
| UC-4 | The person turns Model Routing off and on. Same run | Passing through | The founder's report; the switch does not touch the run |
| UC-5 | The router's run was archived, or its record is gone. The next change or use starts a new run | Passing through | Today's behaviour |
| UC-6 | The change can't be made now (the model can't run, or the save fails). The run is kept. The request fails with its reason, and the next one tries again | **Changed** (today: a new run is attempted) | Follows from "one run" |
| UC-7 | The run can't be restored because it is broken. A new run starts, with a warning in the log | Passing through | CR-005: the router must not be stuck |
| UC-8 | The run's previous runtime is still closing when the router is needed. The run is kept, and the next request tries again | **Changed** (today: a new run) | `PreviousRuntimeReleasePendingError` is temporary by definition |
| UC-9 | Fresh node. The switch is **off and can be used**; the model controls are disabled, with a line saying to turn Model Routing on first | **Changed** (today: switch disabled, model controls usable) | The founder, part 2 |
| UC-10 | The person turns the switch on with no model chosen. The switch shows on, the Configuration tab opens, and the page asks for a model. Nothing is routed yet | **Changed** | The founder, part 2 |
| UC-11 | The person then chooses a model. Routing works | Passing through | — |
| UC-12 | The person turns the switch off, with or without a model. The model is remembered but can't be changed until it is on again | Passing through | Today's behaviour |
| UC-13 | Upgrade and restart. **Nobody's routing starts or stops**; only what the switch shows without a model can change (table below) | Must hold | Data continuity |

**UC-13, every stored combination:**

| Stored switch | Router model | Routing before → after | Switch before → after |
| --- | --- | --- | --- |
| never set | none | not working → same | off, disabled → **off, usable** |
| never set | chosen | on → same | on → same |
| `true` | none | not working → same | off, disabled → **on, asks for a model** |
| `true` | chosen | on → same | on → same |
| `false` | none or chosen | off → same | off → same |

Rejected: cleaning up extra runs that already exist. They hold the person's conversations; the person can archive them.

## Requirements

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-1 | A node keeps **one** Model Router run through any number of runtime, model and settings changes, in any order, also before its next message. | UC-1, 2, 4 |
| REQ-2 | The kept run uses the last launch saved on Settings → Model Routing, and keeps its conversation. | UC-1, 2, 3 |
| REQ-3 | A new run starts only when there is none yet, the recorded one is missing, archived or never started, or it can't be restored. | UC-5, 7 |
| REQ-4 | A change that can't be made now keeps the run and its record; the reason is logged, or shown as the failed request's reason. | UC-6, 8 |
| REQ-5 | Whenever a new run replaces a recorded one, the log names the old run and the reason. | UC-5, 7 |
| REQ-6 | **Release.** After the merge into `personal`, the fix is released as the next beta (D-5), following RELEASE.md. | All |
| REQ-7 | The main switch comes first: it can always be used, and everything that configures the router (model, settings, auto-approve, time limit) is greyed out while it is off. | UC-9, 10, 12 |
| REQ-8 | While the switch is on and no model is chosen, the page shows it on and asks for a model. No router request, no tokens; delegations and usage limits behave as with routing off. | UC-10 |
| REQ-9 | An update or a restart never starts or stops anyone's routing. A switch that was never set reads as on only where a router model was already chosen. | UC-13 |

## Acceptance criteria

| ID | Criterion | REQ |
| --- | --- | --- |
| AC-1 | Claude (native) → Codex medium → Codex xhigh with no message in between, then a request: one run, same run ID, on Codex xhigh, earlier conversation still there. This is the founder's sequence. | REQ-1, 2 |
| AC-2 | Three runtimes in a row, there and back, and settings only: one run each, on the last choice. | REQ-1, 2 |
| AC-3 | The run's own model differs from the recorded launch, or is already the new launch: the next change keeps the run. | REQ-2 |
| AC-4 | Off and on, then a request: same run. | REQ-1 |
| AC-5 | Missing or archived run: a change starts one new run, and the log has the old run ID and the reason. | REQ-3, 5 |
| AC-6 | The model can't run, or the save fails: no new run; the recorded run ID is unchanged; the next request retries. | REQ-4 |
| AC-7 | The previous runtime is still closing: no new run, and the next request uses the same run. Any other restore failure starts one new run, with a warning. | REQ-3, 4 |
| AC-8 | The beta is published from a commit that contains this fix: every gate in RELEASE.md passed, the release workflows are green, and all expected files are on the GitHub release. | REQ-6 |
| AC-9 | Fresh node: the switch is off and usable; the model, thinking and option controls, auto-approve and "Talk to the router" are disabled; the page says to turn Model Routing on first. | REQ-7 |
| AC-9a | Switch off with a saved model: the model, thinking and option controls, auto-approve, the time limit and "Talk to the router" are all greyed out, and the saved values still show, auto-approve's included. The same holds for auto-approve while the switch is on without a model. Nothing is approved or routed in either state. | REQ-7 |
| AC-10 | Turn on → the switch shows on, Configuration is open, the page asks for a model, and the model controls are usable. Still no router run or request. Choose a model → routing is on. | REQ-7, 8 |
| AC-10a | On a node where the router has never run, the first router model can be saved for every runtime the page offers. Saving it starts no router run. | REQ-7, 8 |
| AC-11 | Turn on without a model, reload the page and restart the server: still on, still asking for a model. Turn off: off again. | REQ-7, 9 |
| AC-12 | Every row of the UC-13 table, before and after the update. | REQ-9 |
| AC-13 | The new texts are in English and Chinese. | REQ-7, 8 |

AC-1…3 must run the real switch, commit and selection rules, not a fake switch result: today's unit tests faked it and locked the bug in.

## Scope guardrail

- **In scope:** the server's Model Router run lifecycle, the order of switch and model on Settings → Model Routing, their tests, texts and documents, and a beta release (REQ-6).
- **Out of scope:** what auto-approve and the time limit do, migrations, any other UI (a router status or a "Show in left panel" switch), other agents' switches, existing extra runs, a stable release, deploying to the founder's nodes.
- **Preserved:** open requests are cancelled when the launch changes; the run is stopped before a switch; the usage-limit card and automatic switches still refuse a pending switch (R-12).

## Decisions

| ID | Decision | Owner |
| --- | --- | --- |
| D-1 | Keep the on/off switch. Removing the router's model as the way to stop routing would be confusing | The founder, 2026-12-18 |
| D-2 | A change that can't be made keeps the run instead of starting another (UC-6) | Solution Designer |
| D-3 | A run that can't be restored is still replaced (UC-7), so one broken run never stops routing. Temporary closing is the exception (UC-8) | Solution Designer |
| D-4 | No clean-up of existing extra runs | Solution Designer |
| D-5 | The ticket ends with a release: "this ticket needs release". He did not name the kind, and RELEASE.md leaves that to him. Planned as the next beta after `v1.5.20-beta.1`: his app is on that beta line, and a beta reaches only people who chose beta updates. He can still choose stable before tagging | Release: the founder, 2026-12-18. Beta: the Solution Designer's recommendation, the founder informed |
| D-6 | Turn the feature on first, then configure it | The founder, 2026-12-18 |
| D-7 | "Never set" reads as off without a router model and as on with one, instead of plain "off". Plain "off" would silently stop routing for everyone who chose a model and never touched the switch | Solution Designer |
| D-8 | No stored setting is rewritten by the update. A startup step would not be seen until the next restart (P-1), so routing would stop for one session | Solution Designer |
| D-9 | Part 2 ships in the same beta as the bug fix | Solution Designer, the founder informed |
| D-10 | The page shows the **saved** auto-approve while routing is off, so the person sees what comes back when they turn it on. Whether anything is approved is decided separately and stays off | Solution Designer |

M-1 and M-2 (upgrade questions of the switch removal) no longer apply.
