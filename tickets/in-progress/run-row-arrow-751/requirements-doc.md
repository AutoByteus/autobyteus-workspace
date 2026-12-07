# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `autobyteus-751`
- Request / ticket: Project Task autobyteus-751 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's words of 2026-12-07
- Requirements owner: Solution Designer
- Date: 2026-12-07
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the SR-001 result message to the Project Task Manager (`handoff-751-sr001.md`), which carries the decisions below for the founder
- Exact approved requirements baseline / solution revision: this document at SR-001
- Behavior-defining supplements and their approved versions: the approved autobyteus-378 Runs view spec (`/Users/normy/autobyteus_org/autobyteus-web-design`, `c42d1b64`, `tickets/in-progress/left-panel-super-agents/ui-ux-spec.md`, UIT-005 and the disclosure cell), approved by the founder on 2026-11-05; read only, unchanged

## Problem And Desired Outcome

- Problem: in the desktop left panel, the arrow at the left of a run row works on some rows and does nothing, or something else, on others. In the Runs view the founder uses, the arrow of an Agent run (the Project Task Manager) folds and unfolds its delegated work, but the arrow of a Team or an Org run is only a picture: a click on it reaches nothing. In the Workspaces and Projects views, the arrow of a Team run, an Org run and an Org's own Team is part of the row's button, so it also opens or selects the run, and on a Team that is not selected it cannot fold it.
- Cause, plainly: when the Runs view was built (autobyteus-385, merged 2026-11-05, from the autobyteus-378 design), only the Agent run's arrow was made a button. The Team and Org arrows were drawn as decoration beside the row's button, and a test even asserts that ("the chevron is decoration"). The approved design said the arrow folds and unfolds on every run. It is not a recent change: it has been so since the Runs view exists, about a month. The Workspaces-view arrows are older still (Org: 2026-09; Team: 2026-10).
- Affected actors: every desktop user of the left panel.
- Desired outcome: on every run row that shows an arrow, in all three desktop views, a click on the arrow folds or unfolds the rows under it, and does nothing else. A click elsewhere on the row keeps doing what it does today.
- Observable definition of success: the founder's two cases behave alike (PTM run and Marketing Team), verified in the desktop app.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Runs view, Agent run with delegated work: arrow folds/unfolds | Same | Yes, unchanged | Reproduced (repro cases 1-2) |
| BEH-002 | User | SCN-002 | Runs view, Team run: arrow does nothing | Arrow folds/unfolds the Team's members; opens nothing | Row click | Reproduced (cases 3-4 fail) |
| BEH-003 | User | SCN-003 | Runs view, Org run: arrow does nothing; the run cannot be folded at all | Arrow folds/unfolds the Org's members; opens nothing | Row click | Reproduced (cases 5-6 fail) |
| BEH-004 | User | SCN-004 | Workspaces/Projects, Team run: arrow = row click (opens; folds only a selected Team) | Arrow only folds/unfolds | Row click | Read (`RunDefinitionGroups.vue` L222-241) |
| BEH-005 | User | SCN-004 | Workspaces/Projects, Org run: arrow = row click (folds/unfolds and opens) | Arrow only folds/unfolds | Row click | Read (`WorkspaceAgentOrgHistoryCollection.vue` L38-58) |
| BEH-006 | User | SCN-005 | Any view, an Org's own Team row: arrow = row click (folds/unfolds and selects the Team) | Arrow only folds/unfolds | Row click | Read (`AgentOrgRunMemberTree.vue` L31-55) |
| BEH-007 | User | SCN-005 | Rows nested under a run (Team members, delegated Agents and Teams): arrow folds/unfolds only | Same | Yes, unchanged | Read |
| BEH-008 | User | SCN-006 | Row click opens the run (per kind: a selected Team also folds/unfolds; a Runs-view Org also unfolds; a Workspaces Org also folds/unfolds; an Org Team row also folds/unfolds and selects) | Same | Yes, unchanged | Read |
| BEH-009 | User | SCN-007 | Phone: every row's chevron folds/unfolds only | Same | Yes, unchanged | Read (`MobileRunRow.vue` L52-63) |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder / desktop user | Hide or show the work under a run without opening it | One arrow behavior on every row | The list's look stays (autobyteus-648 redesigns delegated rows separately) |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Fold or unfold a top-level run (Agent, Team, Org) with its arrow in the Runs view | SCN-001, SCN-002, SCN-003 |
| UC-002 | Fold or unfold a Team run or an Org run with its arrow in the Workspaces and Projects views | SCN-004 |
| UC-003 | Fold or unfold a row nested under a run (an Org's own Team, a Team member with delegated work, a delegated Agent or Team) with its arrow | SCN-005 |

### Out Of Scope

- What a click on a row (not on its arrow) does, in every view (BEH-008). The per-kind differences are FU-751-02.
- Adding an arrow where there is none today: Agent runs in the Workspaces and Projects views (their delegated rows always show), definition-group rows (they already fold on click). FU-751-01.
- The look of rows and arrows, the order of rows, how delegated runs are shown (autobyteus-648), the expand animation (autobyteus-390).
- The phone's run list (already consistent; verified only).

### Non-Goals

- Remembering fold state across restarts (it is session-only today).

### Preserved Behavior Boundary

- BEH-001, BEH-007, BEH-008, BEH-009; the reveal of the open run (opening a run still unfolds its ancestors); every existing `data-test` id; the arrows' size, place and rotation.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior is a `Requirement Gap`; it requires the user's approval before becoming authoritative.
- An adjacent concern outside the boundary is a non-blocking follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | In the Runs view, the arrow of a Team run folds or unfolds its members, whether the Team is selected or not and running or stopped, and opens, selects or stops nothing | BEH-002 | Must | The founder's report | N/A | Task; DEC-001 |
| REQ-002 | In the Runs view, the arrow of an Org run folds or unfolds its members in the same way | BEH-003 | Must | Same defect; today the Org cannot be folded at all | N/A | DEC-001 |
| REQ-003 | In the Workspaces and Projects views, the arrow of a Team run and of an Org run only folds or unfolds it | BEH-004, BEH-005 | Must | "Behaves the same on every run row" | N/A | DEC-001, DEC-003 |
| REQ-004 | The arrow of an Org's own Team row (every view) only folds or unfolds it | BEH-006 | Must | Same | N/A | DEC-001, DEC-003 |
| REQ-005 | Arrows that already only fold (Agent run in the Runs view, rows nested under a run, the phone) keep doing so | BEH-001, BEH-007, BEH-009 | Must | Preserved | N/A | — |
| REQ-006 | Every arrow is a keyboard control: reachable with Tab, Enter or Space folds/unfolds, it reports expanded or collapsed, and it is labelled with the row's name (Team/Org: "Expand {name}" / "Collapse {name}"; Agent run: "Show/Hide delegated work of {name}", as today) | BEH-002..BEH-006 | Must | An arrow that acts must be operable without a mouse | N/A | DEC-004 |
| REQ-007 | A click anywhere else on a row does exactly what it does today | BEH-008 | Must | Preserved; founder's 2026-09-20 rule | N/A | DEC-002 |
| REQ-008 | The arrows look and sit as today (same size, place, rotation; the Agent arrow's hover style on all) | BEH-001..BEH-006 | Should | Do not redesign the list | N/A | Task constraint |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-002 / SCN-002 | Runs view; a Team run, selected and not, running and stopped; click its arrow twice | First click flips members shown/hidden, second restores; the open run, the center view, the selection and the Team's status are unchanged | — | Component test (repro cases) + desktop |
| AC-002 | REQ-002 | BEH-003 / SCN-003 | Same for an Org run | Same | A folded selected Org stays folded until the user unfolds it or opens another run | Component test + desktop |
| AC-003 | REQ-005 | BEH-001 / SCN-001 | Same for an Agent run with delegated work | Same as today | — | Component test (existing + repro) |
| AC-004 | REQ-003 | BEH-004, BEH-005 / SCN-004 | Workspaces and Projects views; a Team run and an Org run, selected and not; click the arrow | Only fold state flips; no open or selection change | — | Component tests |
| AC-005 | REQ-004 | BEH-006 / SCN-005 | An Org run unfolded, its own Team row; click the arrow | Only the Team's fold state flips; the selected member stays selected | — | Component test |
| AC-006 | REQ-005 | BEH-007 / SCN-005 | A run with delegated Team rows and a Team member with delegated work; click their arrows | Fold/unfold only, as today | — | Existing tests + desktop |
| AC-007 | REQ-007 | BEH-008 / SCN-006 | Click each row kind's body (Agent, Team selected/not, Org, Org Team row, nested rows) | Exactly today's outcome (open, and the per-kind fold) | — | Existing tests (unchanged expectations) |
| AC-008 | REQ-006 | SCN-002..SCN-005 | Tab to each arrow; press Enter, then Space | Fold state flips each time; `aria-expanded` follows; label names the row | The row's own Enter/Space still opens the row, not the arrow | Component test |
| AC-009 | REQ-008 | — | Look at the rows before and after | Arrows in the same place and size; no layout shift | — | Desktop screenshots before/after |
| AC-010 | REQ-005 | BEH-009 / SCN-007 | Phone run list: tap the chevron of an Agent, Team and Org row | Fold/unfold only, as today | — | Phone probe case (only if the phone bundle includes a changed file) or existing coverage |
| AC-011 | REQ-001..REQ-005 | SCN-001..SCN-005 | Isolated desktop instance of the ticket build; Runs view, then Workspaces: an Agent run with delegated work, a Team run (selected and running, then stopped), an Org run, delegated Team rows | Each arrow folds/unfolds and opens nothing; on the base build the Team and Org arrows in the Runs view do nothing (reproduction) | — | API/E2E on an isolated instance |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Desktop user | Hide/show an Agent run's delegated work | Runs view, arrow | Agent run with delegated runs listed | Click the arrow | Rows hide/show | — | Supported Normal Scenario | 23.png | REQ-005 / AC-003 |
| SCN-002 | User | Desktop user | Hide/show a Team run's members | Runs view, arrow | Team run listed (selected or not, running or stopped) | Click the arrow | Members hide/show | — | Supported Normal Scenario | 24.png; 378 UIT-005 | REQ-001 / AC-001, AC-011 |
| SCN-003 | User | Desktop user | Hide/show an Org run's members | Runs view, arrow | Org run listed | Click the arrow | Members hide/show | — | Supported Normal Scenario | 378 UIT-005 | REQ-002 / AC-002 |
| SCN-004 | User | Desktop user | Same in the folder and Project trees | Workspaces/Projects view, arrow | Team or Org run listed | Click the arrow | Fold/unfold only | — | Supported Normal Scenario | E-3, E-4 | REQ-003 / AC-004 |
| SCN-005 | User | Desktop user | Fold a row under a run | Any view, nested arrow | An Org's own Team, a member with delegated work, a delegated Team | Click the arrow | Fold/unfold only | — | Supported Normal Scenario | E-5; nested rows | REQ-004, REQ-005 / AC-005, AC-006 |
| SCN-006 | User | Desktop user | Open a run | Any view, row body | Any row | Click the row | As today | — | Supported Normal Scenario | E-2 | REQ-007 / AC-007 |
| SCN-007 | User | Phone user | Fold a run's work on the phone | Phone list, chevron | Any row with rows under it | Tap the chevron | Fold/unfold only | — | Supported Normal Scenario | `MobileRunRow.vue` | REQ-005 / AC-010 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (interaction only; no visual change)
- Linked UI/UX supplement: the approved autobyteus-378 Runs view spec (disclosure cell, UIT-005), unchanged
- Product ticket / design repository revision: `/Users/normy/autobyteus_org/autobyteus-web-design` `c42d1b64` (read only)
- UI/UX user-confirmation reference: approved 2026-11-05 (autobyteus-378/385 records)
- Normative details: the arrow's size, place and rotation as today; hover and focus ring like the Agent run's arrow today
- Required states: folded / unfolded, for selected and unselected, running and stopped rows
- Product decisions that need the user: none (DEC-001..DEC-004 are within the direction and the approved spec)

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 / AC-008 | Accessibility | Each arrow is a `button` with `aria-expanded` and a name; no button inside a button | All changed rows | Component tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (fold state is session-only renderer state)

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| HTML content model | No interactive element inside a `<button>` | WHATWG HTML | None |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `evidence/repro/RunListRow.arrow-751.repro.spec.ts` | Reproduction | REQ-001, REQ-002 | Current | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The founder's screenshots are the Runs view | Locates the defect | Row layout matches `RunListRow.vue` only (investigation Source Log) | Confirmed |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What does a click on the arrow do? | "The same" needs one rule | (a) fold/unfold only; (b) fold and open, like some row clicks. Evidence: the approved 378 spec (UIT-005: "Chevron on a run → folded/unfolded; nothing stops"), the phone ("the body opens; the chevron folds"), the Agent arrow and every nested arrow already do (a) | (a): it is what most arrows already do, what the approved design and the phone say, and the usual meaning of a disclosure arrow; a second control that also opens would duplicate the row click. Decided | Solution Designer | Decided |
| DEC-002 | Does a row click change? | The founder's example contrasts arrow and row | Today's row clicks differ by kind (BEH-008); the founder asked on 2026-09-20 that a Team/Org row click folds | Keep row clicks as they are: the report is about the arrow, and the row rules were the founder's own request. The remaining per-kind difference is FU-751-02 for him to decide later, with a recommendation | Solution Designer | Decided |
| DEC-003 | Which arrows are in scope? | "Every run row" | Runs view only, or all three desktop views | All three views: the Workspaces/Projects Team run, Org run and Org-Team arrows have the same fault in another form (they open or select). The fix uses the same pattern and owners, so the scope stays small | Solution Designer | Decided |
| DEC-004 | Labels of the new arrow buttons | Accessibility without new strings | Agent: "Show/Hide delegated work of {name}" (existing); Team/Org: existing "Expand/Collapse {name}" (`workspace.history.hierarchy.*`, en and zh-CN) | Reuse existing strings; a Team's members are not "delegated work" | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-002 | AC-001, AC-008, AC-011 | SCN-002 | 378 UIT-005; repro |
| REQ-002 | UC-001 | BEH-003 | AC-002, AC-008, AC-011 | SCN-003 | 378 UIT-005; repro |
| REQ-003 | UC-002 | BEH-004, BEH-005 | AC-004, AC-008, AC-011 | SCN-004 | — |
| REQ-004 | UC-003 | BEH-006 | AC-005, AC-008 | SCN-005 | — |
| REQ-005 | UC-001, UC-003 | BEH-001, BEH-007, BEH-009 | AC-003, AC-006, AC-010 | SCN-001, SCN-005, SCN-007 | — |
| REQ-006 | UC-001..UC-003 | BEH-002..BEH-006 | AC-008 | SCN-002..SCN-005 | — |
| REQ-007 | UC-001..UC-003 | BEH-008 | AC-007 | SCN-006 | — |
| REQ-008 | UC-001..UC-003 | BEH-001..BEH-006 | AC-009 | — | 378 disclosure cell |

## Architecture Phase Input

- Approved scenarios: SCN-001..SCN-007.
- Constraints: no visual change; keep `data-test` ids; keep row-click handlers; renderer-only.
- Technical facts to verify: every toggle owner exists (confirmed in investigation); the probes that click the arrows.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `Yes`
- Applicable UI/UX approval and final visual-reference basis are recorded: `Yes`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; the founder is informed through the SR-001 result)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
