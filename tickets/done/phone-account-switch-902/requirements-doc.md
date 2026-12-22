# Requirements: switch provider accounts from the phone

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-011
- Package identifier: `phone-account-switch-902`
- Request / ticket: Task `autobyteus-902`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the user, Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: Solution Designer, 2026-12-22 (SR-006), under the user's standing rule that the Solution Designer approves UI designs after checking them; the user was told the same day. The menu (DEC-006, SR-008): the user, 2026-12-22, after trying the design on his phone: "I think now the UI is great"; he asked only for a larger Accounts icon.
- Behavior-defining supplements: the Product Team's `ui-ux-spec.md`, final: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-account-switch-902/ui-ux-spec.md` @ `e4da8253` (`personal`)

## Problem And Desired Outcome

- Problem: the user is away from his desktop with only a phone and a provider's subscription limit is reached. He has another account signed in on the desktop, but the phone shows no accounts and offers no way to change the one in use.
- Desired outcome: from the phone he sees, for the paired node, which account each runtime uses, and switches by hand to another one that is already signed in there. The rules are those of the desktop (autobyteus-498).
- Success: with two signed-in accounts he switches from the phone without touching the desktop, sees the same account in use on both devices after reopening, and goes on working with it.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The phone user opens the accounts of the paired node | He sees the node's name and, per runtime, its accounts by email, which one is in use, and which are signed out or couldn't be checked | The node does not answer: said so, with a way to try again; never an old list shown as current | New | The phone shows no accounts (E-01) | As the steps | Supported Normal Scenario; Task |
| UC-002 | User | He chooses another signed-in account of a runtime | Before he switches it is clear which node and provider change and that agents at work are stopped. The node checks the sign-in, then switches; the phone says what happened, in the desktop's words | UC-005 | New | Desktop only (E-02) | As the steps | Supported Normal Scenario; Task |
| UC-003 | User | After a switch he opens an existing chat, or starts a new run | It uses the selected account from its next message, continued from the work journal | An agent that could not be stopped: said so | Passing through | #498 REQ-006 (E-02) | Same as current | Supported Normal Scenario; Task |
| UC-004 | User | A chat on the phone stopped at a usage limit | The card names the account; he goes to the accounts, switches, comes back and presses Continue: the work goes on with the selected account | The selected account is at its limit too: a new card names it | Changed | The card names the account; the phone has no way to the accounts (E-03) | As the steps. The card itself offers no other account (DEC-002) | Supported Normal Scenario; Task |
| UC-005 | User | A switch does not succeed | The account in use stays the same and the phone says so with the reason: the chosen account's sign-in ended, it couldn't be checked, or it did not work | The answer is lost on the way: the phone reads the node again and shows what is true, neither a false success nor a false failure | New | Desktop: refusals are shown; a lost answer reads as a failure (E-05) | As the steps | Supported Normal Scenario; Task ("no false success") |
| UC-006 | User | A runtime has only one account, or no other one that is signed in | He sees the account in use and understands that another one is signed in on the computer; nothing to press that can't work | — | New | — | As the steps | Supported Normal Scenario; Task ("no alternative") |
| UC-007 | User | The sign-in of the account in use, or of another one, has ended | It is shown as not signed in; signing in is on the computer. Another signed-in account can still be chosen | — | New | The phone's signed-out card says "Sign in again" with no way on (E-03) | As the steps | Supported Normal Scenario; Task ("expired sign-in") |
| UC-008 | User | He reopens the phone app or the desktop page after a switch made on either device | Both show the account the node uses now | — | New | The desktop reads the node every 2 to 10 seconds (E-02) | As the steps | Supported Normal Scenario; Task |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| The limit card, or a notification, proposes another account | Unclear | It ties the feature to passing a limit | #498 D-2; the providers' answer |
| Changing the account of another node that is only a peer of the paired one | Technically possible but unsupported | The phone works with the node it is paired with; "Switch node" changes that | Task: "No … changes to other nodes" |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, 002, 004 to 008, for Claude, Codex, Grok and Antigravity, on the phone page in the browser and in both apps.

### Out Of Scope

- Signing in, adding, removing or signing in again from the phone.
- Automatic switching, a suggested account, usage or plan of an account, labels.
- API keys, model or runtime choice, node switching.
- What a phone credential may do on the node beyond its screens. Today the node would also accept adding, signing in and removing from a phone that calls it directly. This was so before this ticket and goes to autobyteus-782 (follow-up FU-902-01).
- Updating or installing runtimes from the phone.
- Other new entries in the phone's menu.
- What the three text sizes do. Only their picture in the menu changes (DEC-007).

### Non-Goals

- Showing how much another account has left.

### Preserved Behavior Boundary

- UC-003 and all of #498's rules (its REQ-001 to REQ-011) stay as they are. Applications keeps its screens; only the way to it moves into the menu (DEC-006). The desktop's page keeps its look and texts; only the limit card's sentence after a switch changes there.

### Prerequisites

None. #498 is merged (`483ee8f867`) and released in `v1.5.20-beta.8`.

### Review Authority

As in the template: a blocking finding cites a REQ, AC or UC ID; new behavior or policy is a Requirement Gap that needs the user's approval.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The phone shows, for the paired node, each runtime's accounts by email (the organization only where two have the same email), the one in use, and the sign-in state, with the desktop's meaning of each state. | UC-001, 006, 007 | Must | See before choosing | N/A | Task; #498 REQ-002 |
| REQ-002 | The user switches to another signed-in account with his own explicit action. Nothing switches or is proposed by itself. | UC-002 | Must | The goal; the terms | N/A | Task; #498 REQ-004, 005 |
| REQ-003 | Before the switch, the node, the provider, and the effect are clear: every agent of that provider on that node changes, agents at work are stopped, chats go on with the next message. | UC-002 | Must | On a phone he does not see the agents he stops | N/A | Task |
| REQ-004 | After a switch the phone says what happened, from the node's answer only. A refused, failed or unanswered switch is never shown as done, and a switch that took place is never shown as failed once the node can be read again. | UC-002, 005 | Must | "No false success"; a phone's connection drops easily | N/A | Task |
| REQ-005 | From a chat stopped at a limit or by an ended sign-in, the user reaches the accounts, switches, and can go on in the same chat with Continue. From a limit the way leads over the run list (DEC-005). The limit card offers no other account. | UC-004, 007 | Must | The user's main case | N/A | Task; #498 D-2 |
| REQ-006 | Both devices show the node's own current choice when they are opened again. | UC-008 | Must | Task | N/A | Task |
| REQ-007 | No credential, token or folder path reaches the phone, and the phone offers no way to add, sign in or remove an account. | UC-001, 007 | Must | Desktop only | N/A | Task |
| REQ-008 | One menu at the top right of the run list, behind three lines, leads to Applications and Accounts and holds Text size. | UC-001, 004 | Must | One calm place that can grow | N/A | User, 2026-12-22 (DEC-006, DEC-007) |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected outcome | Failure outcome | Verification intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001, 007 | Open the accounts with several accounts: one in use, one signed out, one unreadable, two with the same email | The same accounts and states as the desktop shows for that node, with the node's name | Node not reachable: said so, with Retry | Automated, phone and desktop |
| AC-002 | 002, 003, 004 | 002, 003 | Switch while one agent works and one is idle | Node, provider and effect are clear before; then the desktop's words after. New runs and the next message of old chats use the account | One agent could not be stopped: said so | Automated |
| AC-003 | 004 | 005 | The chosen account's sign-in ended; can't be checked; the runtime is busy | The reason is shown, the account in use is unchanged, no agent was stopped | — | Automated |
| AC-004 | 004 | 005 | The connection drops after the switch was sent, both before and after the node acted | While unknown, neither success nor failure is claimed; once the node answers, the account it uses now is shown | It stays away: said so | Automated |
| AC-005 | 005 | 004 | A chat at its limit with two accounts | He reaches the accounts, switches, returns to the same chat, and Continue goes on with the selected account; the card itself names no other account before the switch | The selected one is at its limit too: a new card names it | Automated |
| AC-006 | 001 | 006 | One account; or no other signed-in one | No Switch; it is clear that accounts are signed in on the computer | — | Automated |
| AC-007 | 006 | 008 | Switch on the phone, then on the desktop; reopen both | Both show the account in use now | — | Automated |
| AC-008 | 007 | 001, 007 | Read every answer the phone gets on these screens; look for sign-in, add and remove in every state | None of them; no secret or path | — | Automated |
| AC-009 | 001 to 005 | 001 to 007 | 360 px phone, tablet with two panes, largest text size | Nothing cut that is needed to tell accounts apart; targets at least 44 px; Back returns to where he came from | — | Automated and by eye |
| AC-010 | 008 | 001 | Open the menu on a phone, on a tablet with two panes, in the demo, and while the node can't be reached | Applications and Accounts open their screens and the menu closes; on the tablet the open screen's row is marked; Text size works as before, its three "A" clearly differ; the demo shows only Text size | — | Automated and by eye |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. The Product Team's specification (`autobyteus-web-design` @ `e4da8253`, `tickets/done/phone-account-switch-902/ui-ux-spec.md`, VIS-01 to VIS-51) defines the screens, texts and states. It also changes the limit card's sentence on the desktop (DC-7). Request: `product-design-request.md`.

## Data Continuity And Acceptable Loss

- No stored data changes. The choice stays in the node's accounts file from #498.

## Assumptions

None.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | May every paired phone switch? | A paired phone already starts, stops and configures runs on the node. Yes, with no extra setting | Solution Designer | Decided |
| DEC-002 | Does the limit card on the phone offer another account? | The user's #498 decision D-2 and "match #498 restrictions" apply: no. The accounts have a place of their own that is always there, whether or not a limit was reached | User (D-2) | Decided |
| DEC-003 | Does this ticket make the node refuse sign-in, add and remove from a phone credential? | It was so before this ticket, and closing what phones may do is one security piece of work (autobyteus-782). A ticket does its own work only | No; follow-up FU-902-01. The user's rule of 2026-12-22: "let's do our own tickets" | Decided |
| DEC-005 | Where do the accounts live on the phone? | They belong to the whole node, not to an agent. On the run list, beside Applications; not in a chat's menu | User, 2026-12-22: "the accounts are global, just like applications" | Decided |
| DEC-006 | Buttons in the bar, or one menu? | One menu behind a three-lines button at the top right of the run list: Applications, Accounts, then Text size. The bar stays calm, entries have words, and more can join. Cost: one tap more to Applications. Replaces the place in DEC-005; that accounts belong to the node stays | User's proposal, 2026-12-22; Solution Designer | Decided |
| DEC-007 | The three "A" of Text size look alike | Clearly different sizes, 14, 20 and 28 px instead of 16, 19 and 22 | User, 2026-12-22, on his phone | Decided |
| DEC-004 | Release? | No release with this ticket, neither beta nor stable: delivery ends with the merge into `personal`. The feature reaches a phone with the next release made for another reason. Replaces the earlier decision for a beta (Solution Designer, SR-005) | User, 2026-12-22: "this ticket doesn't need a new release version" | Decided |
