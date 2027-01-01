# Requirements: the Chat page says when the AutoByteus agent package is not imported

## Document Status

- Status: `Draft` (the user rejected the look and place of SR-003; REQ-001, REQ-002, REQ-005, AC-001 and AC-006 are being revised, the rest stands)
- Current solution revision ID: `SR-004`
- Package identifier: `autobyteus-1068-chat-package-hint`
- Request / ticket: autobyteus-1068
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: `Solution Designer within the direction (user informed)`. The Task leaves wording, place, look and closing to the Solution Designer; the user asked for the Product Team's design (SR-002), which the Solution Designer checked and approved under the user's standing rule for returned designs ("if you think there's no problem, it's automatic approved"). Reference: the Solution Designer's messages to the user of 2027-01-01
- Exact approved requirements baseline / solution revision: this document at SR-003
- Behavior-defining supplements: the Product Team's design of ticket `chat-package-hint-1068`, design commit `637d5273` (UI section below)
- Release: not requested. The ticket ends with the merge, verification and cleanup

## Problem And Desired Outcome

- Problem: a new user sees only the Daily Assistant on New chat, the first page. Nothing there says that ready-made agents and agent teams exist. A user asked "do you have default agents or agent teams?" and had to be sent to a video.
- Affected actors: a user whose node does not have the AutoByteus agent package.
- Desired outcome: New chat says so in one row and leads to the import in Settings.
- Observable success: from a fresh installation, one click on New chat opens the import with the address filled in; after the import the line is gone.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A user without the package opens New chat | The hint stands under the message field. Its button opens Settings → Agent Packages with the address filled in, its quiet link shows the package on GitHub | The node's packages cannot be read: no line, because nothing is known | New | No current supported behavior | As the steps say | Supported Normal Scenario: every fresh installation |
| UC-002 | User | He imports the package in Settings and returns to New chat | The line is gone, without a reload | The import fails: Settings says so, as today; the line stays | New | No current supported behavior | As the steps say | Supported Normal Scenario |
| UC-003 | User | A user who has the package opens New chat. He imported it from GitHub, recently or long ago, or added a local folder that is a clone of it | No line | - | New | No current supported behavior | As the steps say | Supported Normal Scenario: both ways of adding exist in Settings; the user himself has a local clone (INV-04) |
| UC-004 | User | The package is imported or removed elsewhere (another window or client) while New chat is open | The line goes or comes without a reload | - | New | The loaded lists already follow such changes (INV-05) | As the steps say | Supported Normal Scenario: several windows and nodes are ordinary use |
| UC-005 | User | A user without a builder opens Agent Builder, or an old conversation of it | Its own line and its two links | - | Refactored | `BuilderPackage.vue` | Same as current | Supported Normal Scenario (autobyteus-927 UC-016) |
| UC-006 | User | Any user writes and sends on New chat | The field, its menus, the members line of a team and the "Starting …" line work and stand where they do today | - | Passing through | `ChatNewSurface.vue`, `RunDraftComposer.vue` | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The line on the phone | Unsupported | The phone has its own chat screens and never shows this page; it has no Settings → Agent Packages either | INV-06 |
| A local clone kept in a folder with another name | Technically possible, rare | Someone who renames his clone knows the package. He sees one line too many, nothing else | INV-04 |

In this document "the line" means the hint of REQ-002, also where it takes two rows.

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005, in English and Chinese (all app languages).

### Out Of Scope

- The words of the Agent Builder's own line: they stay unless the user asks.
- The import itself and the look of Settings → Agent Packages.
- Hints on other pages (Agents, Agent Teams), and importing without the user.

### Non-Goals

- Telling the user that an imported package is out of date: Settings → Updates does that.

### Preserved Behavior Boundary

UC-005, UC-006. The line never moves the heading or the message field.

### Prerequisites

None.

### Review Authority

- Every blocking finding cites an approved requirement, acceptance criterion or use case above. New behavior is a `Requirement Gap`; adjacent concerns are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | While the node does not have the AutoByteus agent package, New chat shows one hint under the message field, whichever agent or team is chosen; with a team, below its members line. While a message is being started it is away and only "Starting …" stands there | UC-001, UC-006 | Must | The first page a new user sees | INV-07; running design | Task; Product Team |
| REQ-002 | English: "You haven't imported the ready-made agents and agent teams yet." **Import in Settings** · View on GitHub. Chinese: "你还没有导入现成的智能体和智能体团队。" **在设置中导入** · 在 GitHub 上查看. "Import in Settings" looks like a button and opens Settings → Agent Packages with the package's address filled in. "View on GitHub", with the external-link mark, opens the package's page in the browser. Nothing is imported by either | UC-001 | Must | DEC-001 | INV-07; running design | Product Team; 927 DEC-025 (the user imports himself) |
| REQ-003 | The package counts as present when the node's list of agent packages contains the repository `autobyteus-agents` from GitHub (a fork included) or a local folder of that name, whatever its version | UC-002, UC-003 | Must | DEC-002 | INV-03, INV-04, INV-07 | Solution Designer |
| REQ-004 | The line follows the node's package list without a reload. While the list is not known, there is no line | UC-002, UC-004, UC-001 | Must | A false "you haven't" is worse than none | INV-05, INV-07 | Solution Designer |
| REQ-005 | The hint is quiet: sentence, button with a thin border, grey link; no box, no icon of its own, no close button. Its coming and going does not move the heading or the field. Where the row is too narrow, both actions go below the sentence together; everything can be read at 390 px width | UC-001, UC-006 | Must | DEC-003, DEC-004 | INV-07; running design | Product Team |
| REQ-006 | The Agent Builder's line keeps its words, look and both links | UC-005 | Must | The user's word in the Task | `BuilderPackage.vue` | Task comment |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | Fresh node, open New chat, English and Chinese | The words of REQ-002; "Import in Settings" opens Settings → Agent Packages with the address in the field; the link's address is the GitHub page; the node's package list is unchanged | The text already in the field is still there on coming back | Browser on an isolated node; component test |
| AC-002 | REQ-003, REQ-004 | UC-002 | Import there, go back to Chat | No line, without a reload | After a failed import the line is still there | Browser with the real package from GitHub |
| AC-003 | REQ-003 | UC-003 | List with: GitHub import; fork; local folder `autobyteus-agents` (`/` and `\` paths); only the built-in entry; only another package | No line in the first three, the line in the last two | - | Unit test |
| AC-004 | REQ-004 | UC-004 | New chat open; the package is removed, then imported again, by another client | The line comes, then goes, without a reload | - | Browser |
| AC-005 | REQ-004 | UC-001 | The package list cannot be read | No line; New chat works | - | Store or component test |
| AC-006 | REQ-001, REQ-005 | UC-001, UC-006 | New chat at 1440x900, 1024x640, 390x780, with and without the hint; with a team; while a message starts | Field and heading at the same place with and without the hint; all of it readable, both actions together; below a team's members line; away while "Starting …" stands there | - | Browser measurement and pictures; component test for starting |
| AC-007 | REQ-006 | UC-005 | Agent Builder without a builder | Same words, look and links as before | - | Existing component tests and browser case ABP-001 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`. Designed by the Product Team at the user's request (SR-002), approved by the Solution Designer on 2027-01-01 after trying it.
- UI/UX specification and final references: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md` and `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/visual-references/` (VIS-001 to VIS-012). Approved as `637d5273`, integrated unchanged in `679fbd6e` on the design repository's `personal`. In VIS-011 only the filled-in address counts; the page Settings → Agent Packages stays as the app has it
- The pictures `evidence/hint-*.png` show the first version of SR-001. They are superseded and not normative.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Nothing new is stored.

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | The words, and the order of the two ways | The Project Task Manager's sentence; my first line with two links; the Product Team's sentence with a button and a link | The Product Team's. The user asked "is there a link?" about mine: its first and longer link went to GitHub and the import came second. Now the import is the one thing that looks pressable. The sentence names what a new user asks for, agents and agent teams | Product Team, approved by the Solution Designer | Decided |
| DEC-002 | How the page knows that the package is missing | (a) No agent or team with the category `agent-builder`, as Agent Builder does; (b) the list of imported packages | (b). The package has its builder team only since 2026-12-23 (INV-03): with (a) everyone who imported it earlier and has not updated would read "You haven't imported", which is false | Solution Designer | Decided |
| DEC-003 | Place | Above the heading, a banner, under the field | Under the field: the same quiet place as the app's other lines there; the field stays the first thing. It takes no part in the page's centring, so nothing jumps when the list arrives | Solution Designer | Decided |
| DEC-004 | Can it be closed? | A close button that is remembered, or none | None. It is one quiet line, and importing makes it go. A close button adds a control and a stored choice nobody asked for, and hides the answer to the question that caused this ticket. It can be added when someone asks | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001, REQ-002 | UC-001 | AC-001 |
| REQ-003 | UC-002, UC-003 | AC-002, AC-003 |
| REQ-004 | UC-001, UC-002, UC-004 | AC-002, AC-004, AC-005 |
| REQ-005 | UC-001, UC-006 | AC-006 |
| REQ-006 | UC-005 | AC-007 |

## Readiness Check

- Use cases, scope, requirements and criteria complete, testable and traceable: `Yes`. Rejected scenarios recorded: `Yes`. Decisions carry reasoning: `Yes`. No `Needs user` decision.
- Approval recorded, basis recorded, ready for architecture design: `Yes` (SR-003)
