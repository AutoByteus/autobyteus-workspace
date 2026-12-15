# Requirements Document — switch runtime and model from an app's chat (autobyteus-844)

## Document Status

- Status: `Approved` (SR-007).
- Current solution revision ID: `SR-007`
- Package identifier: `autobyteus-844-app-runtime-switch`
- Request / ticket: Project Task `autobyteus-844` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word of 2026-12-14
- Requirements owner: Solution Designer
- Date: 2026-12-14
- Approved by and reference: Solution Designer within the founder's direction, user informed.
  - The founder's direction, 2026-12-14, in the Solution Designer's conversation: "enable the runtime model switch for individual apps … otherwise the user is locked to one runtime … very nicely architectured … in the future when we built other vertical AI applications it … becomes … a general feature", and "the majority of vertical AI applications will have … this agent chat window, otherwise we will not … design this universal vertical application framework".
  - DEC-008 (switch at any time, option B) follows from it. DEC-001 was asked twice and not answered, so I decided it as recommended. The founder was told in the same conversation and can still change it.
  - SR-007 (2026-12-15): the founder added the release to this ticket's requirements, in the Solution Designer's conversation: "Please add a release in the requirements for this ticket as well", in answer to the four-step release question. REQ-013, AC-016, DEC-009.
- Exact approved requirements baseline: this document at SR-007.
- Behavior-defining supplements: the Product Team's design of the app chat card and picker (to be requested after DEC-001; L14).

## Problem And Desired Outcome

- **Problem:** when an app's agent cannot finish because its runtime's usage limit is reached, the app's chat offers only "Try again".
  - "Try again" sends the same text again, to the same runtime, as a new message.
  - The conversation is stuck until the reset, five days in the founder's case, although other runtimes may have capacity.
  - The main product solves this with Continue and Switch model, but hides both for an app's run, and the server cannot switch an app's run (investigation I-04, I-07..I-09).
- **Affected:** the user of any app that uses the SDK chat panel (today Lead Radar), on desktop and phone; app developers through the SDK and the platform contract.
- **Desired outcome:** the main product's failed-turn card, with the same wording, behaviour and switch, works in the SDK chat panel.
  - The user continues the same conversation, either on another runtime and model or on the same one after the reset.
  - It is built into the application framework, so every app that uses the panel gets it.
- **Scope widened at SR-002 (the founder's direction, DEC-008):** the user can also switch the conversation's runtime and model at any time from the chat panel, not only after a failure. An app no longer locks the user to one runtime, and every app with the chat panel gets this from the framework.
- **Observable success:** on a built server with a scripted usage-limit failure in Lead Radar's chat, on the phone and on the desktop:
  - the card shows "Codex App Server usage limit reached" (the runtime's name, as in the main product), the reset time, Continue and Switch model;
  - "Switch and continue" with another model makes the agent answer in the same conversation, without the question being resent;
  - the app keeps working as it does after a chat message (for Lead Radar: leads and drafts added).

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| The user (desktop, phone) | Get a stuck app conversation going again | Continue / Switch model in the app chat | Same words and rules as the main product |
| App developer | Gets it without work | The SDK panel does it. An app that sends through its own backend (like Lead Radar) adds one handler, the same way it already sends | Installed apps keep working |
| The agent | Continues its task | Continues from its record, with the hand-over after a switch | Never re-executes on the platform's behalf (autobyteus-83 REQ-006) |
| Model Routing | Proposes the next model (autobyteus-771) | Its proposal is the card's preselected pick, as in the main product | Never switches by itself (771 DEC-001) |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | In an app's chat panel, the conversation's latest turn failed on a usage limit. The user opens the panel then or later, on desktop or phone | One card at the failed turn with: "`<Runtime>` usage limit reached"; "Resets at `<time>`" when the node knows it; "Switch the model, or continue after the reset." (reset unknown: "…or continue later."); "Continue" and "Switch model"; the runtime's own message behind "Show the runtime's message" | — | Changed | "The agent couldn't finish" + the runtime's text + "Try again" (I-01, screenshots) | The main product's card (I-06) | Supported Normal Scenario: the founder's report |
| UC-002 | User | On that card, "Switch model" | The picker lists only the runtimes and models that can run now, never the failed model. It preselects the same pick the main product's card would (Model Routing's proposal when on, else the history pick; DEC-002, 771), shows its model setting (Thinking), and has Cancel and "Switch and continue". "Switch and continue" switches this conversation's run to the pick (the new runtime gets the hand-over) and continues the failed turn in one action: the agent works and answers in the same conversation; no message is resent; a "Continued after an error" row shows; the card loses its buttons | No other model can run now: "No other model can run now; continue after the reset." with Continue kept (UC-005); refusals (UC-006) | New | None for apps (I-04, I-08) | As the main product (autobyteus-83 UC-013) | Supported Normal Scenario: the Task |
| UC-003 | User | On that card, after the reset, "Continue" | The failed turn continues on the same runtime and model, with the continue notice and no resent message | The limit is still in force: the continue turn fails and a new card shows | New | "Try again" resends the text as a new message | As the main product (83 UC-004/005) | Supported Normal Scenario |
| UC-004 | User | The latest turn failed for any other reason (provider error, runtime crash, key error) | Card "An Error Occurred", the runtime's message, "Continue to try again, or switch the model.", with Continue and Switch model | — | Changed | "The agent couldn't finish" + "Try again" | As the main product (83 UC-003) | Supported Normal Scenario |
| UC-005 | User | Switch model when no other model can run now | "No other model can run now; continue after the reset."; Continue stays | — | New | — | As 83 UC-014 | Supported Normal Scenario |
| UC-006 | User | Continue / Switch and continue are refused: already continued from another device, the run was switched meanwhile, the switch was refused (the reason in the node's words), the notice was not taken | Nothing changes. The card shows the main product's line for that outcome. A refused switch keeps the picker open | — | New | — | As 83 UC-011/UC-013 refusals | Supported Explicit Edge Scenario: desktop and phone at once is a supported setup |
| UC-007 | User | A failed turn that is no longer the latest (a newer turn exists), or one already continued | The card keeps its title and text, without buttons | — | New | Every error box keeps "Try again" | As 83 REQ-007 | Supported Normal Scenario |
| UC-008 | User | Lead Radar: the failed turn is a chat turn (the founder's case) or the search's first run | Continue / Switch and continue go through Lead Radar as a chat message does: the search shows as working; its leads and drafts are added as they come; the work ends at the turn end | As a chat message the node refuses (the card shows the refusal) | New | — | As a chat message today, with continue instead of resend | Supported Normal Scenario: Lead Radar first (Task) |
| UC-009 | User | A team member's conversation in an app's chat panel (the panel's address names a member) | As UC-001..UC-007 for that member; only that member switches | — | New | — | Same card per member | Supported Normal Scenario by contract (autobyteus-789 contract B: member conversations); no shipped app uses it yet |
| UC-010 | Contract | An app installed before this change (built with SDK 0.4.2 or older) runs on the new AutoByteus | Nothing changes for it: its chat reads, sends, stops and shows failures as today, with "Try again" | — | Passing through | I-03, I-16 | Same as current | Task constraint (816) |
| UC-011 | Contract | An app built with the new SDK runs on an AutoByteus that does not offer the switch | Its chat still reads, sends and shows a failure with its reason; nothing breaks | — | New | — | Degrades to showing the failure (design decides the exact card) | Supported: apps are released separately (DESIGN.md rule 9, listing exception) |
| UC-013 | User | Any time the agent is not working, the user opens the conversation's model from the chat panel's header (it shows the runtime and model the conversation runs on) | The same picker as UC-002, with the main product's model setting, the conversation's current model preselected, and only models that can run now. Choosing another model and confirming switches the conversation (or only that team member). Nothing is sent: the next message goes to the new model with the hand-over, and the main product's "Agent runtime changed" row shows in the conversation. The header then shows the new model | While the agent works, the model can be seen but not changed (as Settings refuses a live run in the main product); a refused switch changes nothing and says why | New | Apps: none (I-08). Main product: the run's Settings (a stopped run) and the card | As the main product's run Settings switch, in the app chat | Supported Normal Scenario: the founder's direction (DEC-008) |
| UC-014 | User | An empty conversation (no run yet) in the chat panel | The header shows no model and offers no switch: the conversation has no run yet, and the app decides what new runs start with (its Configure; Lead Radar's "New searches use" already shows it; DEC-001) | — | New | — | Nothing before the first message | Supported Normal Scenario (DEC-001) |
| UC-012 | User | A send refused before any turn started (`during: "send"`, e.g. a runtime not signed in) | "The agent couldn't start" and "Try again" as today: there is no turn to continue | — | Passing through | I-01 | Same as current | 83 DEC-011 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Switching an app's runtime automatically at a usage limit | Technically Possible but Unsupported | The founder decided against automatic switches (771 DEC-001) | I-17 |
| Continue / Switch on an app's run inside the main product's run view (outside the app) | Unclear | The app owns its conversation's work rules (Lead Radar's chat work, I-12); a continue there would bypass them. The app chat is where the user talks to the app's agent | I-04, I-12 |
| Switching an app conversation's model when no turn failed | Technically Possible but Unsupported | Not asked; the app's Configure settings choose the model of new runs | Task |

## Scope Guardrail (Mandatory)

### In Scope

- UC-001..UC-009, UC-011, UC-013, UC-014: the SDK chat panel, the platform contract the panel and an app's backend use, and the server's continue and switch for an app's run.
- Lead Radar's handler (UC-008).
- What an existing install sees (UC-010).
- The release (REQ-013, DEC-009): an AutoByteus beta, the SDK packages 0.5.0 on npm, Lead Radar 1.3.0 and its listing, in that order.

### Out Of Scope

- autobyteus-771's own scope: the proposal, the router's ask and the switch records. This ticket reads its pick (DEC-002).
- Proofline (it has no agent chat, I-15).
- The main product's card itself (preserved).
- A stable AutoByteus release (not asked; the beta suffices for the SDK minimum).

### Non-Goals

- A second switching mechanism or a second picker logic. The panel's picker is drawn by the SDK, because an app's page cannot use the main product's components, but its rules, wording and data are the main product's.

### Preserved Behavior Boundary

- UC-010, UC-012.
- The main product's card (autobyteus-83 REQ-001..REQ-011).
- Lead Radar's search, chat and stop rules.
- 816's install rules: no installed app disappears or is refused because of this change.

### Prerequisites

None found. autobyteus-771 is related work, not a prerequisite: until it merges, the card's pick is today's suggestion (DEC-002).

- **PRQ-001 (found 2026-12-15 by the delivery engineer; blocks REQ-013 steps 3 and 4 only).** Lead Radar's release rule (its `RELEASE.md`, Release Decision; DEC-021 there) requires one real search with a real Tavily key before any release. Its live script (`tests/e2e/live/live-full-run.ts`, lines 37-38) takes the key only from the environment variable `LEAD_RADAR_TAVILY_KEY`. This workspace's rules allow real keys only through the test vault, never from the environment. The test vault has no Tavily secret ID: `pnpm test-vault status` lists none, and `secret-management` has no Tavily entry. The existing pattern for a test-only secret is `test.github.token`, with the source alias `AUTOBYTEUS_TEST_GITHUB_TOKEN` and `readLiveTestSecret` (`autobyteus-server-ts/docs/modules/secret_management.md`, Test-only secret IDs). Needed: a Tavily test-only secret ID in the test vault, and Lead Radar's live script reading it through the vault. That script runs in another repository and stores the key in the node's application vault, which is read-only when the test vault is selected, so this needs design. The founder must also put a Tavily key assigned for testing into the test vault, and agree to spend 20-30 Tavily credits. Requested as its own Task from the PM on 2026-12-15. Steps 1 and 2 of REQ-013 (the AutoByteus beta, SDK 0.5.0) do not depend on it and go ahead.

### Review Authority

- Every blocking finding cites a REQ, AC or UC ID.
- New product behavior, policy or compatibility promise is a `Requirement Gap` needing the founder's approval.
- Adjacent concerns become follow-ups.
- A reviewer comment does not amend this basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The SDK chat panel shows a failed turn as the main product's card: the same title, reset line, guidance, "Show the runtime's message", buttons and outcome lines, in English as the main product's English strings. It does so for a stored failure (after a reload, later, on another device) and for a live one. | UC-001, UC-004 | Must | One concept across the product (Task) | The stored failure already holds the kind, runtime and model (I-11) | Task |
| REQ-002 | Continue and Switch model are offered only on the conversation's latest failed turn, while that failure has not been continued. An older or continued card keeps its text without buttons. | UC-007 | Must | One continue per failure | 83 REQ-007 | — |
| REQ-003 | "Switch model" opens a picker with only the runtimes and models that can run now (never the failed model; signed-out and blocked runtimes are left out), each model's setting (Thinking) as in the main product, Cancel, and "Switch and continue". It preselects the main product card's pick for the same failure (DEC-002). | UC-002, UC-005 | Must | Same switch as the main product | Node runtime reading exists (I-06) | DEC-002 |
| REQ-004 | "Switch and continue" switches the conversation's run (or only that team member's) to the picked runtime, model and setting, and continues the failed turn, in one action of the user. It reuses the platform's two existing mechanisms: the in-place switch (acting only while the run is still on the failed launch and the failure is still open) and the continue (one claim per failure, the continue notice "Continue the task where it was left off.", no resent message); the new runtime gets the hand-over. A refusal changes nothing and is shown on the card; a switch that was made but whose continue was then refused says so and keeps Continue (the main product's line). | UC-002, UC-006, UC-009 | Must | "continue the SAME conversation" (Task) | The switch primitive exists for every run; app runs lack only its sequencing (I-07, I-08, I-20) | Task; DEC-003 |
| REQ-005 | "Continue" continues the failed turn on the same runtime with the continue notice. No message is resent. | UC-003 | Must | Replaces "Try again" for a failed turn | 83 REQ-005/006 | DEC-004 |
| REQ-006 | A continue goes through the app the same way its messages do. The panel uses the app's continue handler when the app provides one (an app that sends through its own backend), otherwise the framework's default. The app's backend can continue a failed turn of its own conversation, with or without a switch, and receives the outcome. | UC-008 | Must | The app's work rules must hold (I-12) | I-12 | DEC-005 |
| REQ-007 | Lead Radar continues like a chat message: in the search's queue it opens chat work, reopens the terminated conversation and follows the run, then continues. Leads and drafts are added as for a chat turn, and the work ends at the turn end. | UC-008 | Must | Lead Radar first | I-12 (`canWork`) | Task |
| REQ-008 | An app installed before this change keeps reading, sending, stopping and showing failures exactly as today on the new AutoByteus. It is not refused or hidden, and needs no update. | UC-010 | Must | Task constraint (816) | I-03, I-16 | Task |
| REQ-009 | An app built with the new SDK on an AutoByteus without the switch still shows the failure and its reason, and its chat keeps working. | UC-011 | Must | Apps are released separately | — | DEC-006 |
| REQ-010 | A pick (on the card or in the header) switches this conversation only; it never changes the app's setting for new runs (Lead Radar's Configure and "New searches use"). | UC-002, UC-013 | Must | Settings change only where the user sets them | — | DEC-001 |
| REQ-012 | The chat panel's header shows the runtime and model the conversation runs on (for a team member: that member's). Whenever the agent is not working, the user can switch it from there with the same picker and model setting as REQ-003, the current model preselected. The switch changes this conversation only and sends nothing; the header shows the new model at once; the next message reaches the new model with the hand-over, and the main product's "Agent runtime changed" row shows in the conversation from then on (the row is written at the hand-over, I-23). While the agent works, changing is not offered. | UC-013, UC-014 | Must | "otherwise the user is locked to one runtime" (founder) | The stored-run switch exists for every run; app runs lack only its sequencing (I-08) | DEC-008 |
| DEC-009 | Is the release part of this ticket? | Releases need the founder's word (the Task) | Release all four in order, some, or none | All four, in order (beta → SDK 0.5.0 → Lead Radar 1.3.0 → listing). SDK version 0.5.0 and Lead Radar 1.3.0 because both add features without breaking (RELEASE.md versioning) | The founder, 2026-12-15 | Decided: all four |
| REQ-013 | This ticket ships: an AutoByteus beta carrying the server side, then the four SDK packages at 0.5.0 on npm (minimum AutoByteus version: that beta), then Lead Radar 1.3.0 built on SDK 0.5.0, then Lead Radar's listing at 1.3.0. Each step passes its own release guide's gates (AutoByteus `RELEASE.md`; Lead Radar's `RELEASE.md`, including its live gate: a real Tavily search and live model runs, keys from the test vault only). A step starts only after the one before it is published and verified. | UC-010, all | Must | The founder: the switch reaches users through an update they click | `RELEASE.md` (Application SDK packages: minimum must be a released `v*`); I-18 | DEC-009 |
| REQ-011 | Everything above works the same on the desktop (Studio's app view) and on the phone, and in the standalone application host. | UC-001..UC-009 | Must | "on phone and desktop" (Task) | The page routes serve all three (I-11) | Task |

## Acceptance Criteria

| AC ID | Related REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | Lead Radar on a built server with test data. A chat turn fails on a scripted Codex usage limit with a known reset. The panel is opened live, then after a reload, then on the phone | One card: "Codex App Server usage limit reached", "Resets at …", the guidance, Continue, Switch model, "Show the runtime's message"; no "Try again" | — | Built server, isolated node, scripted limit; desktop and phone-size screenshots |
| AC-002 | REQ-003, REQ-004, REQ-007 | UC-002, UC-008 | After AC-001, Switch model, keep the preselected pick (a scripted second runtime), "Switch and continue" | The picker lists only runnable models, not Codex. After the click, the agent works on the picked model and answers in the same conversation; the question is not resent; a "Continued after an error" row shows; the card has no buttons; Lead Radar shows the search working, then adds what the agent submits; the new runtime's request carries the hand-over and the continue sentence | — | Built server; request capture of the scripted model; screenshots |
| AC-003 | REQ-005 | UC-003 | After AC-001, the scripted limit resets; Continue | The same runtime continues with the continue sentence; no resent message | Still limited: a new card | Built server |
| AC-004 | REQ-003 | UC-005 | Every other runtime blocked or signed out; Switch model | "No other model can run now; continue after the reset."; Continue still offered | — | Built server, scripted runtimes |
| AC-005 | REQ-004 | UC-006 | Continue on the phone while "Switch and continue" on the desktop | Exactly one continue turn; the other device's card says "Already continued." and nothing changed | A refused switch shows "Couldn't switch: … Nothing changed." and keeps the picker | Built server, two clients |
| AC-006 | REQ-001 | UC-004 | A scripted provider error that is not a usage limit | "An Error Occurred", the message, "Continue to try again, or switch the model.", both buttons | — | Built server |
| AC-007 | REQ-002 | UC-007 | After AC-002, the earlier card; and a failure followed by a typed message | Older cards keep text, no buttons | — | Built server |
| AC-008 | REQ-008 | UC-010 | Lead Radar 1.2.2 (the released package, SDK 0.4.2) installed on the new AutoByteus | Its chat reads, sends, stops and shows a failure with "Try again" exactly as on 1.5.16; listed as runnable, not refused | — | Built server with the released 1.2.2 package |
| AC-009 | REQ-009 | UC-011 | A test app built with the new SDK on a server without the new routes (the current release) | The chat reads and sends; a failed turn shows its reason; nothing throws or breaks the panel | — | SDK test against a server double without the routes, plus a built-server check |
| AC-010 | REQ-004, REQ-006 | UC-009 | A test app with a team conversation (member address); the member's turn fails; Switch and continue | Only that member switches and continues | — | Built server, test team app or SDK/platform integration test |
| AC-011 | REQ-003 | UC-002 | Model Routing on, after 771 is merged (or 771's pick source stubbed if not) | The picker preselects the same pick the main product's card shows for that failure | — | Built server, compare both cards |
| AC-012 | REQ-011 | UC-001, UC-002 | AC-001/AC-002 in the standalone application host | Same outcomes | — | Standalone host test |
| AC-013 | REQ-010 | UC-002, UC-013 | After AC-002 and AC-014, start a new Lead Radar search | It runs on the app's configured model; Configure and "New searches use" are unchanged | — | Built server |
| AC-014 | REQ-012 | UC-013 | A Lead Radar conversation whose last turn completed; open the model from the header, pick another, confirm; then type a question | Header shows the new runtime and model at once; after the question, an "Agent runtime changed" row before it; the question's request on the new model carries the hand-over; the answer arrives in the same conversation | A refused switch: nothing changes, the reason shows | Built server, request capture; desktop and phone screenshots |
| AC-015 | REQ-012 | UC-013, UC-014 | While the agent works; and in an empty conversation | While working: the model shows but cannot be changed. Empty: no model and no switch | — | Built server; SDK component test |
| AC-016 | REQ-013 | UC-010 | After merge, in order | (1) The AutoByteus beta is published by its release workflow. (2) `@autobyteus/application-*` 0.5.0 are on npm and `pnpm application-sdk:verify-packed --registry` passes from the tag. (3) Lead Radar 1.3.0 is released with its gates green, the live gate included. (4) The listing offers 1.3.0, and an isolated test node with 1.2.2 installed is offered the update and runs 1.3.0 after updating | A failed step stops the chain; nothing later is published | Release workflow runs and verifications; isolated node, never the founder's node or installed apps |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`: the SDK chat panel's failed-turn card and its picker, on the desktop's docked panel and the phone's bottom sheet.
- The main product's approved card and picker (autobyteus-83 ui-ux-spec, design repository `personal` `0ac618ab`, and 83's SR-005..SR-008 changes) are the source of the wording and the behaviour.
- The Product Team draws how they fit in the SDK panel, on phone and desktop, so the founder sees it before building (the Task, L14). Its brief is sent after DEC-001.
- The header's model control (UC-013, UC-014) is drawn by the Product Team too.
- Product decisions that need the founder: none open.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-008 | Compatibility | Installed apps on SDK ≤ 0.4.2 keep working unchanged (no field added to the shapes they check, no contract version raised) | AC-008 |
| QR-002 | REQ-003 | Privacy | The app's page learns only what the picker needs: runnable runtime and model names, their settings, the reset time and the preselected pick. No keys or account details. The list is read only when the user opens Switch model on a failed turn | Design review; test of the route's answer |
| QR-003 | REQ-011 | Accessibility | The card and picker keep the main product's accessible names (e.g. "Switch model and continue") and keyboard use | Component tests |

## Data Continuity And Acceptable Loss

- Persisted data affected:
  - The run's stored launch changes on a switch, as in the main product.
  - The failure's "continued" mark and the switch records are as in 83 and 771.
  - No app data changes. Lead Radar's tables are unchanged.
- Must be preserved: the conversation history, and existing failures (they show the new card after the update, since the stored failure already holds its kind, runtime and model).

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Application frontend SDK contract 7 (page routes, entry shapes) | Additive only | I-03, I-16 | An added field in an existing shape breaks installed apps |
| autobyteus-771 (`switchProposal`) | The card's pick comes from the same source as the main card | I-17 | 771 is unmerged and its contract may change. Coordinated with its designer |
| SDK release order (RELEASE.md, Application SDK packages) | An AutoByteus beta first, then the SDK, then Lead Radar, then the listing | RELEASE.md | Four releases before the phone has it |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The hand-over and the in-place switch work for an app-owned run once something sequences them | REQ-004 | Probe in design | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Does the model picked (on the card or in the header) also become the app's setting for new searches (Lead Radar's "New searches use")? | Visible behaviour; the Task asks to settle it with the founder | A: this conversation only. B: also the app's setting. C: a checkbox on the picker | **A.** In the main product, Switch model changes the run, never the agent's defaults. An app's setting is the user's deliberate choice in Configure, and a reset five days away should not silently rewrite it. Every new search that fails the same way gets the same card, one tap away. B would hide a settings change inside a recovery action. C adds a control he did not ask for (L20) | Solution Designer: asked of the founder twice (2026-12-14), not answered; decided as recommended, founder informed | Decided: A, this conversation only |
| DEC-002 | What does Model Routing do here? | The Task asks; 771 changes the card | Today: nothing for app runs (I-09). 771 DEC-001 (founder): no automatic switch; the router's proposal is preselected on the card | The app card preselects exactly what the main product's card shows for the same failure: Model Routing's proposal when it is on, the history pick when off. It never switches by itself. One source for both cards; agreed with 771's designer | Solution Designer, following the founder's 771 DEC-001 | Decided |
| DEC-003 | One switching mechanism | The Task: "do not build a second switching mechanism" | The server's `FailedTurnContinuation` and in-place switch serve standalone, Team and Org runs (I-07) | The app's continue reuses `FailedTurnContinuation` and the in-place switch. Only the missing sequencing for an app-owned run is added (design) | Solution Designer | Decided |
| DEC-004 | "Try again" on a failed turn becomes Continue | "Try again" resends the question as a new message | 83 replaced resending with the continue notice, so an action already done is not repeated | Continue, as the main product. "Try again" stays for a send that never started a turn (UC-012) | Solution Designer | Decided |
| DEC-005 | Who performs the continue: the page directly, or the app? | Lead Radar's work rules (chat work, reopen, follow) live in its backend | I-12 | Like `send`: the app's handler when it has one, else the framework's default | Solution Designer | Decided |
| DEC-006 | A new app on an older AutoByteus | Apps release separately; rule 9 says no version fallbacks inside one release | The listing's `minimumAutoByteus` is informational | The panel never breaks: when the switch is not offered by the node, the failure shows with its reason. The design settles the exact card. No version negotiation | Solution Designer | Decided |
| DEC-008 | Switch only after a failure (A) or also at any time from the chat header (B)? | The founder: "otherwise the user is locked to one runtime … a general feature" | The main product switches a run from its Settings and from the card | **B.** It is what removes the lock-in he described; the card and the header share one picker and one mechanism, so the cost is small | Solution Designer within the founder's direction (his two messages of 2026-12-14), founder informed | Decided |
| DEC-007 | The page sees the runnable runtime and model names | Privacy (QR-002) | The app already knows its own launch's runtime and model (I-14). Model names and reset times are not secrets | Allowed, read only when the user opens Switch model | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, UC-004 | AC-001, AC-006 |
| REQ-002 | UC-007 | AC-001, AC-007 |
| REQ-003 | UC-002, UC-005 | AC-002, AC-004, AC-011 |
| REQ-004 | UC-002, UC-006, UC-009 | AC-002, AC-005, AC-010 |
| REQ-005 | UC-003 | AC-003 |
| REQ-006 | UC-008 | AC-002, AC-010 |
| REQ-007 | UC-008 | AC-002 |
| REQ-008 | UC-010 | AC-008 |
| REQ-009 | UC-011 | AC-009 |
| REQ-010 | UC-002 | AC-013 |
| REQ-012 | UC-013, UC-014 | AC-013, AC-014, AC-015 |
| REQ-011 | all | AC-012 |
| REQ-013 | UC-010, all | AC-016 |

## Architecture Phase Input

- **Map:** UC-001..UC-012 onto the SDK panel, the page routes, the backend SDK port and the server.
- **Preserve:** contract 7 shapes; 83's mechanism; Lead Radar's queue rules.
- **Deferred to design:**
  - the sequencer for an app-owned run's switch;
  - the new route(s) and their answers;
  - the exact card on an AutoByteus without the switch.
- **Verify:**
  - the hand-over for an app-owned run (ASM-001);
  - app team runs and `RootTeamRun.switchAgentRuntime`;
  - 771's pick source for an app-owned run.
- **Risks:**
  - the release chain (four releases);
  - 771's contract still in draft.

## Readiness Check

- Every use case, with side paths and error outcomes, is listed with its status and evidence: Yes
- Scope and non-goals are clear: Yes
- Requirements and acceptance criteria are testable and traceable: Yes
- Each use case has a supported scenario basis, and rejected scenarios are recorded: Yes
- Product design: requested at SR-002; its result is integrated when approved
- Material decisions are visible, each with reasoning: Yes
- Content ready for approval: Yes.

### Approved Basis Ready For Design

- Approval recorded: Yes (SR-002, Solution Designer within the founder's direction, founder informed).
- Approved package ready for architecture design: Yes.
