# Requirements: the Chat page says when the AutoByteus agent package is not imported

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-005`
- Package identifier: `autobyteus-1068-chat-package-hint`
- Request / ticket: autobyteus-1068
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2027-01-01
- Approved by and reference: `User`. He tried the running design (`f94beac0`) and wrote on 2027-01-01: "Approved. For this ticket we need to release a new beta version."
- Exact approved requirements baseline / solution revision: this document at SR-005
- Behavior-defining supplements: the Product Team's design of ticket `chat-package-hint-1068`, design commit `f94beac0` (UI section below)
- Release: a new beta version, requested by the user on 2027-01-01, after the merge

## Problem And Desired Outcome

- Problem: a new user sees only the Daily Assistant on New chat, the first page. Nothing there says that ready-made agents and agent teams exist. A user asked "do you have default agents or agent teams?" and had to be sent to a video.
- Affected actors: a user whose node does not have the AutoByteus agent package.
- Desired outcome: New chat says so at the top of the page and leads to the import in Settings.
- Observable success: from a fresh installation, one click on New chat opens the import with the address filled in; after the import the line is gone.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A user without the package opens New chat | The hint stands at the top of the page, above the title. One link shows the package on GitHub, the other opens Settings → Agent Packages with the address filled in | The node's packages cannot be read: no line, because nothing is known | New | No current supported behavior | As the steps say | Supported Normal Scenario: every fresh installation |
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

In this document "the line" means the hint of REQ-002, which has two lines.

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
| REQ-001 | While the node does not have the AutoByteus agent package, New chat shows one hint at the top of the page, above the title, whichever agent or team is chosen, also while a message is being started | UC-001, UC-006 | Must | The first page a new user sees; the eye goes to the top first | Running design | Task; user, 2027-01-01 |
| REQ-002 | Two centred lines. English: "You haven't imported the **AutoByteus agent package ↗** yet." / "**Import it in Settings** to get ready‑made agents and agent teams." Chinese: "你还没有导入 **AutoByteus 智能体包 ↗**。" / "**在设置中导入**，即可获得现成的智能体和智能体团队。" The first link opens the package's GitHub page in the browser; the second opens Settings → Agent Packages with the address filled in. Nothing is imported by either | UC-001 | Must | DEC-001 | Running design | User; 927 DEC-025 (the user imports himself) |
| REQ-003 | The package counts as present when the node's list of agent packages contains the repository `autobyteus-agents` from GitHub (a fork included) or a local folder of that name, whatever its version | UC-002, UC-003 | Must | DEC-002 | INV-03, INV-04, INV-07 | Solution Designer |
| REQ-004 | The line follows the node's package list without a reload. While the list is not known, there is no line | UC-002, UC-004, UC-001 | Must | A false "you haven't" is worse than none | INV-05, INV-07 | Solution Designer |
| REQ-005 | The hint looks like the Agent Builder's line, larger: dark grey text, both links blue, 20 px (18 px in a low window or a narrow page), no box, no button, no close button. Its coming and going does not move title or field where there is room for it; in a lower window the title moves down just enough and the page scrolls. It never overlaps the title or the tools button and can be read at 390 px width | UC-001, UC-006 | Must | DEC-003, DEC-004 | Running design | User |
| REQ-006 | The Agent Builder's line keeps its words, look and both links | UC-005 | Must | The user's word in the Task | `BuilderPackage.vue` | Task comment |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | Fresh node, open New chat, English and Chinese | The words of REQ-002; "Import it in Settings" opens Settings → Agent Packages with the address in the field; the other link's address is the GitHub page; the node's package list is unchanged | The text already in the field is still there on coming back | Browser on an isolated node; component test |
| AC-002 | REQ-003, REQ-004 | UC-002 | Import there, go back to Chat | No line, without a reload | After a failed import the line is still there | Browser with the real package from GitHub |
| AC-003 | REQ-003 | UC-003 | List with: GitHub import; fork; local folder `autobyteus-agents` (`/` and `\` paths); only the built-in entry; only another package | No line in the first three, the line in the last two | - | Unit test |
| AC-004 | REQ-004 | UC-004 | New chat open; the package is removed, then imported again, by another client | The line comes, then goes, without a reload | - | Browser |
| AC-005 | REQ-004 | UC-001 | The package list cannot be read | No line; New chat works | - | Store or component test |
| AC-006 | REQ-001, REQ-005 | UC-001, UC-006 | New chat at 1440x900, 1024x640, 390x780 with and without the hint; at 1100x560 with a team and a long text; while a message starts | At the first two sizes title and field are at the same place with and without the hint; nowhere does it overlap the title or the tools button; lines break between words; still there while "Starting …" stands below the field | - | Browser measurement and pictures; component test for starting |
| AC-007 | REQ-006 | UC-005 | Agent Builder without a builder | Same words, look and links as before | - | Existing component tests and browser case ABP-001 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`. Designed by the Product Team, revised after the user's correction (SR-004), approved by the user on 2027-01-01.
- UI/UX specification and final references: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md` and `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/visual-references/` (VIS-101 to VIS-114), integrated as `9ec2f303`; the page is the approved `f94beac0`, unchanged.
- The pictures `evidence/hint-*.png` show the first version of SR-001. They are superseded and not normative.

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Nothing new is stored.

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | The words | SR-001: one line with two links; SR-003: sentence, button and grey link; the Agent Builder's words | The Agent Builder's words with his "not imported yet", and a second line that says what the package gives | User | Decided |
| DEC-002 | How the page knows that the package is missing | (a) No agent or team with the category `agent-builder`, as Agent Builder does; (b) the list of imported packages | (b). The package has its builder team only since 2026-12-23 (INV-03): with (a) everyone who imported it earlier and has not updated would read "You haven't imported", which is false | Solution Designer | Decided |
| DEC-003 | The place | Under the field (SR-001, SR-003); between title and field; at the top of the page | At the top: there is room, and it "attracts the user's eyes". Under the field "it was not even noticeable" | User | Decided |
| DEC-004 | Can it be closed? | A close button that is remembered, or none | None. Importing makes it go. A close button adds a control and a stored choice nobody asked for, and hides the answer to the question that caused this ticket. It can be added when someone asks | Solution Designer | Decided |
| DEC-005 | Evidence decision, asked by API/E2E on 2027-01-01: the Mac's 1-minute load is 25 to 49, above the 20 in `TESTING.md`, and the remaining checks are browser probes (AC-001, 002, 004, 006, 007) | Wait for a quieter time; another computer; run here now | Run here now, one heavy run at a time with capped workers, the load recorded with each result. No check is dropped. The user's standing word of 2026-12-12, confirmed 2026-12-13, covers exactly this: no agent pauses or waits because the Mac is busy | User (standing rule), applied by the Solution Designer | Decided |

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
- Approval recorded, basis recorded, ready for architecture design: `Yes` (SR-005)
