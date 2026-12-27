# Requirements: background step view, browser probes, phone probe (autobyteus-784, parts B, C, D)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `autobyteus-784-test-fixes`
- Request / ticket: Task autobyteus-784, parts B (was autobyteus-967), C and D (autobyteus-959 FU-008)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: Solution Designer within the direction (user informed); reference: SR-001, SR-003 (the U03 row of "Changed Assertions") and the Solution Designer's messages in its own conversation, 2026-12-26
- Exact approved baseline: this document at SR-003
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: a server test and 18 browser probes fail at the base, so they can't show the next regression. Two of them are right: the product has a fault. The causes are in [investigation-notes.md](investigation-notes.md).
- Affected: everyone who changes the web app or the server; for the two faults, people who watch a run that is being stopped, and people who choose a model on a computer with few runtimes.
- Desired outcome: the tests pass where the product is right and fail where it isn't. The two faults are repaired.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User, agent | Someone has a run's view open while the run is stopped, and its background step still runs | The view is told that the step ended and that the run is offline | The stop fails: the run stays as it is today | Changed | When anything reads the run during the stop, the view gets neither (P-1) | The view gets both, whoever reads the run meanwhile | Supported Normal Scenario; case BSV |
| UC-002 | System | A run's runtime dies by itself | The next read finds it, and the run is let go | — | Passing through | Same | Same | Supported Normal Scenario |
| UC-003 | User | Someone sends to, or starts again, a run that is just being stopped | The old runtime ends first, then the new one starts | The old one can't be ended: "previous runtime release pending" | Passing through | Same | Same | Supported Normal Scenario |
| UC-004 | User | Someone opens the model menu of the composer in a wide window, with several runtimes unavailable | All runtimes can be reached inside the menu; a runtime's models open beside it | — | Changed | The last runtimes hang over the message box (P-2) | The list scrolls inside the menu | Supported Normal Scenario; U03 |
| UC-005 | Operational | A developer or agent runs one of the named probes or tests | It passes when the product is right | It fails when a checked behavior breaks, on an unexpected browser error, and on a request it doesn't know | Changed | It fails although the product is right (parts C and D) | As the steps say | Task |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Turning the wheel in the diagram viewer within its first frame | Technically possible, unsupported | A person can't do it | D-1 |
| The product answering full screen without the browser | Unsupported | The browser refuses, the app says so already | D-3 |

## Scope Guardrail

### In Scope

UC-001, UC-004, and UC-005 for: BSV; the 16 probes the Task names; the three probes with the same gap (`agent-org-draft-retention`, `run-expand-motion`, `team-group-icon`); `search-pdf-preview` (one line); the phone probe's teardown.

### Out Of Scope

- Applications' links after "Agent activity" in a narrow window (FU-001); Voice Input's provider choice (FU-002).
- Part A, and Task autobyteus-969.
- Running the probes in a routine suite; other probes that need arguments from a server suite.

### Non-Goals

- A new look or a new order of the model menu.
- Showing the "running" frame to a view that was opened later.

### Preserved Behavior Boundary

- UC-002 and UC-003.
- The model menu's search, keyboard, hover, side placement, phone sheet, locked and drill-in forms.
- What each probe proves. In the phone probe, only the teardown changes.

### Prerequisites

None.

### Review Authority

As in the team's template: a blocking finding cites an ID of this document; new behavior is a Requirement Gap; adjacent concerns are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Source |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | While a run is being stopped, reading it takes nothing from it: its viewers stay connected until the stop has ended and get its last events. | UC-001 | Must | P-1 | BSV, Task part B |
| REQ-002 | A run being stopped isn't given out as an active run, and no new runtime starts for it before the old one has ended. | UC-002, UC-003 | Must | Today's rule, kept | P-1 |
| REQ-003 | In the model menu every runtime row can be reached inside the menu at every window size; opening a runtime's models works as before. | UC-004 | Must | P-2 | U03 |
| REQ-004 | The named probes and tests pass on a clean checkout of `origin/personal`, without the user's data, account or environment. | UC-005 | Must | Task | Task |
| REQ-005 | A probe still fails on a broken checked behavior, on an unexpected browser error and on a request it doesn't know. No list of tolerated errors gets longer for a cause named here. | UC-005 | Must | "Do not weaken a test" | Task |
| REQ-006 | For the probes repaired here, the answers to what the app shell asks on every page are kept in one place. Questions of single components stay with their probe. | UC-005 | Must | The same gap has come back in at least five tickets | Notes, "The same gap elsewhere" |
| REQ-007 | A probe that checks full screen uses the browser's own where the browser allows it, and otherwise a stand-in. Its result says which. | UC-005 | Must | D-3 | Task part C |
| REQ-008 | A record says, for each changed assertion, what it checked before and what it checks now. | UC-005 | Must | Task | Task |

## Changed Assertions

These are decided here; every other assertion stays as it is.

| Probe, case | Checked before | Checks now | Why |
| --- | --- | --- | --- |
| Primary navigation B-001, B-005 | The list of areas without Integrations | The list with Integrations after Nodes; on the phone without it | The product has it |
| Composer mention B03 | An accepted send is in the conversation | It is in the queue of sent messages once, with its mention, and not yet in the conversation | autobyteus-688 |
| System instruction SI-001A | The text takes the focus | The text is shown whole, isn't a tab stop, and can be selected exactly | autobyteus-435 REQ-014 |
| System instruction SI-001B | The text scrolls inside | It has no scrolling of its own and nothing of it is cut off | Same |
| Full mode FM-01 | The team's name with "comes with the app" | The team's name without it | autobyteus-774 REQ-011 |
| Header and links HL-13 | The newest released SDK sends no link request | The newest released SDK that sends none (found from its source, no fixed version) | D-4 |
| Header and links, closing check | The browser reports the one blocked link exactly once | At least once, for that link only; nothing was opened | D-4 |
| Composer menus U01 | Heading at 355 and 223 px | The group is centered in its area at all four sizes, not two; the other U01 checks stay | D-2 |
| Composer menus U03, runtime list | Every runtime row lies inside the open menu | If the list doesn't scroll: the same. If it scrolls: the last row can be brought inside the menu with the wheel, and the last available one with the keyboard | A list that scrolls has rows out of sight (AR-002) |
| Composer menus U03, side menu | Its `bottom` style is exactly −5 px, and its measured bottom edge is 5 px below its row's | The measured edge, as before; `top` still unset. The style's number depended on the side menu being inside the row | AR-002 |
| Diagram BR-002, BR-008 | — | Same checks, after the viewer has settled and the focus is back | D-1 |
| Extensions R3 | — | Same checks; the click waits until the settings frame stands still. The choice and the click are repeated until the node has the choice, for up to 60 s | D-5. Implementation, IR-001: the wait alone lost the click in one run, because the page puts an unsaved choice back every 4 s (FU-002) |
| Primary navigation B-005, a second change | The phone's list leaves out Applications | It includes Applications | Implementation, IR-001: autobyteus-781 put Applications on the phone; hidden behind B-001 (R-1) |
| Every probe repaired with the shell helper | Requests nobody stubbed failed only as browser errors, or not at all | A request that neither the helper nor the probe knows is named, and the probe fails | Implementation, IR-001: REQ-005, REQ-006 |
| Interrupt result, sidebar dock, fresh-run auto approval | An operation the probe didn't know was listed or refused by the probe | The same, through the helper's list, which also covers REST addresses and sockets | Implementation, IR-001 |
| Agent team detail, closing check | Its server was asked for nothing but `/rest/health` | Nothing went unanswered; the window's four questions are the helper's | Implementation, IR-001 |
| Run expand motion, Org draft retention | An unknown GraphQL operation got an empty answer (and in run expand motion any other socket was accepted) | It is named, and the probe fails | Implementation, IR-001: AR-008 |
| Team group icon | A read the probe didn't know was left waiting and reported by nobody | It is named; the run tree and the resume configuration of an opened row are still left waiting on purpose | Implementation, IR-001 |
| Composer mention, primary navigation, every case | Only an uncaught page error failed them; a console error did not | A console error fails them too | Implementation, IR-001: AC-005 |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | BSV, unchanged | Passes 5 times in a row | At the base it fails | Scripted Antigravity, `RUN_AGY_FAILURE_E2E=1` |
| AC-002 | REQ-001, REQ-002 | UC-001 to UC-003 | A run is read, claimed, listed or released while its stop is under way, and after the stop failed or ended | Read: not active, nothing released. Claim: refused as pending. Listed for a shutdown. After a failed stop: as before the stop. A runtime that died by itself: let go at the read | — | Unit tests of the registry and the run |
| AC-003 | REQ-003 | UC-004 | U03 at its four window sizes with at least half of the runtimes unavailable | Passes: rows inside the menu, side menu open and usable, last row reachable by wheel, last available one by keyboard; a pointer that crosses other rows on its way into the side menu keeps the runtime it opened | At the base it fails, except the pointer's way, which works today | Probe, component test |
| AC-004 | REQ-004, REQ-006 | UC-005 | Every probe in scope, alone, on a clean checkout with a temporary home | Passes in 2 runs in a row, one of them warm | `chat-composer-menus-open-upward` U06 needs a Claude sign-in for tests; it is reported apart if none can be had | Runs |
| AC-005 | REQ-005 | UC-005 | One planted fault for each changed assertion, and for each of: an unknown request, a console error | The probe fails and names it | — | Local, faults removed afterwards. An application whose text is cut off, a menu row outside, a missing area, and so on |
| AC-006 | REQ-007 | UC-005 | Header-and-links and full-mode in Google Chrome and in a browser that allows full screen | Pass in both; the result says "stand-in" or "browser" | — | Runs |
| AC-007 | REQ-004 | UC-005 | `extensions-page` with two different starting versions of the package | Passes with both; the versions it offers follow from the starting one | — | Runs |
| AC-008 | REQ-004, REQ-005 | UC-005 | The phone probe's MSP-902 cases | "Pass" with no browser error; with a failed case, or with an unexpected browser error before the teardown: "Fail" | — | Runs |

## UI, Interaction, And Experience Requirements

- REQ-003: the menu keeps its look and place. When rows don't fit, the list scrolls as its search results do today. An open side menu closes when the list is scrolled.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-004 | Privacy | No probe reads the user's home, accounts, nodes or environment | Cleared environment, `TESTING.md` |

## Data Continuity And Acceptable Loss

No persisted data affected.

## Supplemental Artifacts

None behavior-defining. Evidence: the inventory in `investigation-notes.md`.

## Decisions

| ID | Question | Why It Matters | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Part B: change the test or the product? | "If it is the product, fix the product" | The product loses the last events of a run because someone read it. The product | Solution Designer | Decided |
| DEC-002 | U03: product or probe? | Same | Rows outside a menu cover the message box. The product | Solution Designer | Decided |
| DEC-003 | Repair the three other probes with the same gap, and `search-pdf-preview`? | The Task names 16 probes and asks to check the others for the gap | They fail for the same reason, or for one line. A second Task would cost more than the change. Yes | Solution Designer | Decided |
| DEC-004 | One shared answer set, or more copies? | More copies are the smaller change | Every new question of the app shell has broken a different set of probes. One place, used only by the probes repaired here | Solution Designer | Decided |
| DEC-005 | Skip the full-screen cases where the browser refuses? | The Task allows it | A stand-in still proves what the app does before and after; a skip proves nothing, and the later cases depend on it. Stand-in | Solution Designer | Decided |
| DEC-006 | P-3 and P-4 here or as follow-ups? | They are product faults found on the way | No named test needs them, and P-4 is in another repository. FU-001, FU-002 | Solution Designer | Decided |
| DEC-007 | A fixed SDK version for HL-13? | Simplest | The project doesn't write versions into code. It is found by what its source does | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002 |
| REQ-002 | UC-002, UC-003 | AC-002 |
| REQ-003 | UC-004 | AC-003 |
| REQ-004 | UC-005 | AC-004, AC-007, AC-008 |
| REQ-005 | UC-005 | AC-005, AC-008 |
| REQ-006 | UC-005 | AC-004 |
| REQ-007 | UC-005 | AC-006 |
| REQ-008 | UC-005 | The table "Changed Assertions", kept true by the implementation |

## Readiness Check

- Use cases, scope, requirements and criteria are complete, testable and traceable: `Yes`
- Rejected scenarios and decisions recorded: `Yes`
- Product design: `N/A`
- Approval recorded, package ready for architecture design: `Yes`
- Remaining blocker: none
