# Requirements Document — autobyteus-729

## Document Status

- Status: `Ready for Approval` (SR-003 delta: REQ-002 and DEC-002 reopened by the founder; REQ-001, REQ-003…005 stay Approved at SR-002 and are built)
- Current solution revision ID: `SR-003` (in progress)
- Package identifier: `team-member-stop-729`
- Request / ticket: autobyteus-729, "Stop on a Team member seems to stop the WHOLE Team, not just that member"
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-04
- Approved by and reference: the PM (`/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) in the founder's name, 2026-12-04, carrying his words "you decide, you know best" on the open questions: DEC-004 decided (b); REQ-002 and REQ-004 approved as proposed; "Approve your requirements and write the DESIGN now". REQ-001 and REQ-003 within the Task's direction (Solution Designer, SR-001).
- Exact approved requirements baseline / solution revision: this document at SR-002 (REQ-001…005, AC-001…007, SCN-001…004, DEC-001…004)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem: the founder, on the phone with a Team member open, felt that "the stop button stops the whole team, not the individual". The app has two stops. The composer's Stop ends only the member's current turn. The run's red stop in Settings ends the whole Team, but it sits right next to the member's name and says "Stop run" (phone; "Terminate team"/"Stop <Team>" only as a tooltip on the desktop), with no visible text and no confirmation. On an AGY Team, a member's composer Stop also makes that member grey (offline); when the others have not started, every dot in the Team turns grey, so the Team looks stopped although it still runs.
- Affected actors or systems: the founder (phone and desktop), every Team and Org member view.
- Desired outcome: each stop does what its words say, and the words say which agent or which Team it stops; a member's own stop never stops the other members.
- Observable definition of success: with a member of a three-member Team open, the composer's Stop leaves the other two members working (proved by the stop probe); the Settings stop names the Team it stops in visible text, not beside the member's name.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | The composer's Stop on a member ends only that member's turn; others and the Team keep running | Same, proved on a three-member Team by the stop probe | Member-only interrupt; 461 (no cascade to delegated copies) | Notes BEH-001; repro R1, R2 |
| BEH-002 | User | SCN-002 | Phone Settings with a member open: red icon beside the member's name, "Stop run", one tap → the whole Team stops | The stop says in visible text which Team it stops ("Stop <Team name>"), on its own line, not beside the member's name; still one tap; still the whole Team | One tap, no confirmation (458 DEC-003); shown for every live run (458 DEC-004); stops the run that holds the agent (458 REQ-008, 522 REQ-003) | Notes BEH-002; repro R3 |
| BEH-003 | User | SCN-003 | Desktop Settings with a member open: icon right after the member's name; tooltip "Terminate team" or "Stop <Team copy>" | Same wording rule as BEH-002 on the desktop | Desktop stop for a run's own view (agent run, Team/Org view) unchanged | Notes BEH-003 |
| BEH-004 | User | SCN-004 | Run lists: Team row stop "Terminate team"; member rows have no stop (desktop and phone) | Unchanged | All of it | Notes BEH-004 |
| BEH-005 | System | SCN-004 | A Team's own status is the highest of its members'; on AGY a member's Stop ends its process (offline); with the others not started, the Team row shows offline (grey) while the Team runs (repro R2 AGY) | REQ-005 (DEC-004 option b): while a Team or Org run is live its own status is never offline; with no member working, starting or in error it shows idle (green) | A stopped Team shows offline; member dots unchanged | Notes BEH-005; repro R2 (AGY, Codex) |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder (phone, desktop) | Stop one member's work, or stop the Team, knowingly | The control says what it stops before he presses it | One tap kept |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Stop one member's current turn from its conversation (composer Stop), Team or Team copy, phone and desktop | SCN-001 |
| UC-002 | Stop the Team from Settings while a member is open (phone) | SCN-002 |
| UC-003 | Stop the Team from Settings while a member is open (desktop) | SCN-003 |
| UC-004 | See that a Team still runs after one member's Stop, or before its first message | SCN-004 |

### Out Of Scope

- A new "stop only this member" run operation on the node (no such operation exists; a member's own stop is its turn's Stop) — DEC-002.
- AGY's own Stop semantics (a Stop ends the AGY process; 546 Round C): unchanged.
- The Team status rule (461 SR-086) beyond REQ-005: a stopped run, member dots and the ranking stay as they are.
- Run-list stops (already per run, member rows have none) — preserved.
- Rule files (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md): **not changed**.

### Non-Goals

- No confirmation dialog (keeps 458 DEC-003).
- No change to what any stop stops on the node.

### Preserved Behavior Boundary

- BEH-001's member-only interrupt; 461: stopping an agent does not stop what it delegated.
- 458 REQ-008/DEC-003/DEC-004, 522 REQ-003/DEC-002: the Settings stop stops the run that holds the agent (the Team), one tap, for every live run.
- The composer's Stop button states and wording ("Stop generation", "Stopping…") of 533/654/684.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The composer's Stop in a member's conversation (a standalone Team's member, a member of a Team copy; phone and desktop) stops only that member's current turn: the other members' turns and states, the Team run, and runs the member delegated are unchanged. | BEH-001 | Must | The founder's expectation; 461 | Repro R1, R2 | Task item 2 |
| REQ-002 | When the opened agent is a member of a Team or Org run (standalone or a copy), the Settings stop (phone and desktop) shows, in visible text, which run it stops by name: "Stop <Team name>" (Org: "Stop <Org name>"), on a line of its own that is not the member's name line. It stops that run, as today. | BEH-002, BEH-003 | Must | The control next to the member's name read as "stop this member" | N/A | DEC-001, DEC-003 |
| REQ-003 | When the opened agent is the run's own agent (an agent run, a task agent run), the Settings stop is unchanged ("Stop run" phone / "Terminate run" desktop icon). | BEH-002, BEH-003 | Must | Its run is the agent; no ambiguity | N/A | DEC-003 |
| REQ-004 | The stop probe (`autobyteus-web/tests/e2e/stop-generation-probe.mjs`) gains a three-member Team case: all three members working, the user's composer Stop on one member (not the coordinator): that member leaves Running, the other two stay Running, the Team run stays live; then the other two are stopped by their own Stops. | BEH-001 | Must | Task item 3 | Repro R1 | Task item 3 |
| REQ-005 | While a Team or Org run is live, its own status (the Team/Org row's dot and status word, phone and desktop) is never offline: with no member working, starting or in error it is idle (green). A stopped run is offline as today; member dots are unchanged. | BEH-005 | Should | One member's Stop on an AGY Team, or a live Team before its first message, shows the same grey as a stopped Team | Repro R2 AGY vs Codex | DEC-004 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 | SCN-001 | Isolated node, scripted runtime, three-member Team, all three working; the desktop composer's Stop on member b | One Stop sent naming b; b leaves Running; a and c stay Running; the Team run stays live | — | Extended stop probe (desktop renderer) |
| AC-002 | REQ-001 | SCN-001 | The same from a Team copy's member view (agent run tree) | Only that member's turn ends | — | Web unit test of the delegated member's interaction (target id) |
| AC-003 | REQ-002 | SCN-002 | Phone Settings, member "Member B" of Team "Stop Three" open, Team live | A visible "Stop Stop Three" control on its own line; the member's name line has no stop icon; one tap stops the Team; failure message as today | Team stopped: no stop shown (as today) | Web unit test (red first: today the icon beside the name says "Stop run"); phone probe case |
| AC-004 | REQ-002 | SCN-003 | Desktop Settings with a member of a Team / of a Team copy open, live | The stop shows "Stop <Team name>" in visible text, not right after the member's name; it stops that Team / Team copy | — | Web unit test of `ExistingRunSettings` |
| AC-005 | REQ-003 | SCN-002, SCN-003 | Settings of an agent run / task agent run, live | Unchanged icon, label and behavior | — | Existing tests stay green |
| AC-006 | REQ-001 | SCN-001 | — | The composer's labels ("Stop generation", "Stopping…") and their states unchanged | — | Existing stop probe cases SGD-01…08 pass |
| AC-007 | REQ-005 | SCN-004 | AGY scripted Team, only a working; composer Stop on a | a offline; the Team's own status idle (green) on `/ws/run-status`, phone and desktop rows; after Terminate the Team offline | — | Server unit test of the run-status service (red first: offline today); the reproduction script R2 |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Coherent Goal | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Founder | Stop one member that is going wrong | The member's conversation, composer Stop | Team live, the member working | Press Stop | That member's turn ends; the rest go on | Not connected: "Stop was not sent…" (533) | Supported Normal | His report | REQ-001, REQ-004; AC-001, AC-002, AC-006 |
| SCN-002 | User | Founder | Stop the Team to change a member's model (phone) | ⋮ → Settings with a member open | Team live | Press "Stop <Team>"; then change and Save | The Team stops; the rows open | Stop fails: message as today | Supported Normal (458, 522) | 458/522 | REQ-002, REQ-003; AC-003, AC-005 |
| SCN-003 | User | Founder | The same on the desktop | Run Settings with a member open | Team live | as SCN-002 | as SCN-002 | as SCN-002 | Supported Normal | 458 REQ-014 desktop | REQ-002; AC-004 |
| SCN-004 | User | Founder | See at a glance that the Team still runs after stopping one member | Run list (phone, desktop) | AGY Team, only that member had started | Stop the member in its conversation | Member grey (its process ended), Team row green: live | — | Supported Normal (his report) | Repro R2 | REQ-005; AC-007 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX supplement: `N/A — not applicable` (no Product design requested)
- Required: REQ-002's visible label and placement; the label text in English and zh-CN.
- Product decisions that need the user: DEC-001 (wording), shown to him through the PM.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Accessibility | The control's accessible name equals its visible text | Phone and desktop | Unit test |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Node: runtime/model change only on a stopped run | The Settings stop must stop the Team for a member | 458 DEC-004 | None |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `evidence/repro/team-member-stop-repro.mjs` + results | What each stop does | REQ-001…003 | Current | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | He pressed the Settings stop, or the composer Stop on an AGY Team | Both produce "the whole Team stopped" (the first truly, the second by look) | Optional question through the PM (U-001, U-002) | Open; the fix does not depend on it |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | The words of the Settings stop for a member | What he reads before he presses | (a) "Stop <Team name>" in visible text on its own line; (b) keep the icon and only change the tooltip; (c) "Stop team" without the name | (a): the name removes the doubt about which run (a Team copy inside another run too); visible text works on a phone, where there is no tooltip; the Task asks for unambiguous wording on the phone. Recommend (a) | Solution Designer | Decided |
| DEC-002 | Should the Settings stop stop only the member instead? | His expectation "individual" | No node operation ends one member of a live Team; the Settings stop exists so the model can be changed, and the node changes only a stopped run (the Team) | Keep it stopping the Team, worded as such (the Task: "'Terminate team' = the whole Team, worded as such"); a member's own stop is the composer's Stop | Solution Designer | Decided |
| DEC-003 | Same rule on the desktop? | Same ambiguity (icon after the member's name) | Consistency across the two surfaces | Yes, same rule; the run's own views keep the icon | Solution Designer | Decided |
| DEC-004 | After one member's Stop on an AGY Team, every dot turns grey and the Team looks stopped although it runs. Fix it here, and how? | It may be exactly what he saw; it changes a visible status rule set by 461 (and AGY's Stop by 546 Round C) | (a) leave it, follow-up; (b) a live Team/Org never shows offline: idle (green) when no member works (one rule in the node's run-status service; also fixes a live Team before its first message); (c) an AGY member stopped by the user shows idle, not offline (changes AGY's process model: its backend would have to restart its own process on the next message) | (b): the Team dot then means what an agent's dot means (grey stopped, green live and waiting, blue working), on every runtime, with one rule; (c) is deeper and AGY-only; (a) leaves his likely case unfixed. Recommend (b) | Founder (the PM decided in his name, his words "you decide, you know best", 2026-12-04) | Decided: (b), "a running Team never shows grey; when no member is working it shows green (waiting), the same on every runtime, one rule on the node (also a running Team before its first message)" |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-002, AC-006 | SCN-001 | repro R1, R2 |
| REQ-002 | UC-002, UC-003 | BEH-002, BEH-003 | AC-003, AC-004 | SCN-002, SCN-003 | repro R3 |
| REQ-003 | UC-002, UC-003 | BEH-002, BEH-003 | AC-005 | SCN-002, SCN-003 | — |
| REQ-004 | UC-001 | BEH-001 | AC-001 | SCN-001 | repro R1 |
| REQ-005 | UC-004 | BEH-005 | AC-007 | SCN-004 | repro R2 |

## Architecture Phase Input

- Approved scenarios: SCN-001…004.
- Preserve: 458/522 stop decisions; 533 composer Stop states; 461.
- Verify: the label owner (`useRunStopAction`) can name the Team for both views; the phone Settings layout.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (SR-002; see Document Status).
- Requirements internally consistent after DEC-004 (b): `Yes`.
- Ready for design: `Yes`. Build waits for the PM's word that beta.10 is published (merge freeze on personal).

## SR-003 — Founder's change to the Settings stop (proposed, waits for his yes)

**His words** (2026-12-04, in this conversation, with a screenshot of desktop Agent Configuration for the member "solution designer", "In software engineering team", Running, red stop square): "I am talking about the stop in the setting … when you click setting for a certain member and you show the setting of that member … if you click stop, it should stop the individual member instead of [the whole team], because there's some member in the team, they're still working." This reverses DEC-002 and replaces REQ-002 (the wording-only fix built in 397f4c5787 and reverted in 171159a9eb).

| ID | Proposed requirement | Replaces |
| --- | --- | --- |
| REQ-002 (rev) | In a Team member's Settings (a standalone Team's member or a Team copy's member; phone and desktop; "This agent"), the stop stops **only that member**: its turn ends and its runtime is released; it shows stopped (grey); the other members keep working; the Team run stays live; runs it delegated are unchanged (461). One tap, no confirmation (458 DEC-003 kept). | REQ-002 (SR-002) |
| REQ-006 | While that member is stopped and the Team runs, its runtime, model and thinking can be changed and saved for that member only; its next message starts it on the new settings. The other members' settings are unchanged. | 458 DEC-004 for members ("only a stopped Team changes") |
| REQ-007 | Stopping the whole Team stays available where the Team itself is shown (the "Team settings" view, the Team's own Settings and its run-list row), worded with the Team's name. | — |
| DEC-005 (Needs user) | A stopped member gets a message from a teammate: (a) it starts again and answers (as an AGY member does today after a Stop; as a stopped agent run resumes on its next message) — recommended; (b) it stays stopped until you send it a message yourself (its messages wait). | — |
| DEC-006 (Solution Designer) | Org members (an Org's own agents and the members of a Team inside an Org): not in this ticket; the node has no per-member switch for Orgs (A-19). Follow-up. | — |

Feasibility (investigation A-18, A-19): the node already stops one member of a live Team and changes only that member's launch, for automatic runtime switches (autobyteus-646 R-11, `TeamMemberRuntimeSwitch`: quiet stop of the member, commit of that member's launch into the Team tree, `replaceSelection`, next input activates it); each member handle has `releaseRuntimeForUserStop()` and `replaceSelection()` allowed while that member is stopped. A user-facing member stop and member Save build on these.
