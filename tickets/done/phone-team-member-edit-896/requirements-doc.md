# Requirements: phone, change one member from Team settings (autobyteus-896)

- Status: **Approved**, SR-001, 2026-12-22, by the Solution Designer within the Task's direction ("allow individual edits like desktop"); the founder is told in the Solution Designer's conversation.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Finalization: merge into `origin/personal`. No release.

## Problem and outcome

On the phone, Settings > Team settings lists the Team's members, but a tap on a member does nothing. On the desktop the same row opens that member's settings. The founder expects the phone to do the same.

Outcome: a tap on a member opens its runtime, model and model settings in place; Save stores them for that member only.

## Use cases

| ID | Actor, trigger | Steps and outcome | Errors and refusals | Status | Today (evidence) | Validity |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Founder; phone, a stopped Team, Team settings, taps a member | Its settings open under the row; he changes runtime, model, effort; Save; only that member is changed | The node refuses: its message shows, nothing is saved, the edit stays | New | The row is plain text (A-01) | Supported Normal Scenario; his report and screenshots |
| UC-002 | Founder; the same while the Team runs and that member is stopped | As UC-001; the Team keeps running, its own fields stay locked | The member starts again before Save: the edit stays, the fields lock, the existing "started again" note shows, Save is off | New | As UC-001; works in "This agent" and on the desktop row (A-03, A-05) | Supported Normal Scenario; 729 REQ-006, DEC-018 |
| UC-003 | Founder; taps a member that is running or idle | Its settings open locked, with "Stop <member> to change its settings." | None | New | As UC-001; the desktop row does this (A-03) | Supported Normal Scenario; 729 REQ-006 |
| UC-004 | Founder; changes the Team and a member in one edit | Save stores both: the member keeps its own choice, the others get the Team's | The existing confirmation when another member loses its own setting | New on this view | The draft already supports it (A-04) | Supported Normal Scenario; 729 REQ-014 |
| UC-005 | Founder; changes only the Team | As today: every member follows, the blue preview, the confirmation | As today | Passing through | 729 REQ-009 to REQ-011, REQ-014 | Supported Normal Scenario |
| UC-006 | Founder; "This agent", an agent run, an Org member, a run on another node | As today | As today | Passing through | A-02 | Supported Normal Scenario |

Rejected: giving a member row its own Stop. The desktop row has none; a member is stopped from its own Settings.

## Scope guardrail

- In: UC-001 to UC-004 on the phone, for Teams he starts and delegated Team copies.
- Out: Reset of a member's setting on the phone and the wording backlog (autobyteus-892); Orgs' members; desktop; the node; a release.
- Preserved: UC-005, UC-006; the rule that only stopped members can change; Save returning to the conversation.
- Review authority: a blocking finding names an ID of this document. Anything else is a follow-up.

## Requirements

| ID | Requirement | Use cases |
| --- | --- | --- |
| REQ-001 | In the phone's Team settings, each member row is a button that opens and closes that member's runtime, model and model settings under the row. Several can be open. An arrow at the right shows that it opens. The touch target is at least 44 px high. | UC-001, UC-003 |
| REQ-002 | A change there changes only that member in the edit. Its row shows the new setting at once, in the existing blue. | UC-001, UC-002, UC-004 |
| REQ-003 | Save stores it for that member only: other members and the Team's own choice stay as they were, and reopening Settings shows it. | UC-001, UC-002 |
| REQ-004 | A member can be changed exactly when the existing rule allows it (it is stopped, or its Team is). Otherwise its rows are locked, and a running member's rows say "Stop <member> to change its settings." | UC-002, UC-003 |
| REQ-005 | Save is off while any changed member has no model, whichever view is open. (A runtime change clears the model.) | UC-001, UC-004 |
| REQ-006 | Team-wide editing works as today. | UC-004, UC-005 |

## Acceptance criteria

| ID | Req | Check | Expected | Proof |
| --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | Stopped two-member Team; touch tap on the second member | The second member's settings open, not the first's; a second tap closes them | Unit test; phone probe with a real touch event |
| AC-002 | REQ-002, REQ-003 | Change its runtime, model and effort; Save; reopen Settings > Team settings | The node stores all three for that member; the other member and the Team default are identical to before; the row and the opened settings show them | Phone probe, node read before and after |
| AC-003 | REQ-004 | Running Team, one member running, one stopped | The running one opens locked with the sentence; the stopped one can be changed and saved while the Team keeps running | Unit test; phone probe |
| AC-004 | REQ-004 | A member with an unsaved edit starts again | The edit stays, its rows lock, the "started again" note shows, Save is off | Unit test |
| AC-005 | REQ-005 | Change a member's runtime only, then switch to "This agent" | Save is off in both views until a model is chosen | Unit test |
| AC-006 | REQ-006 | Change a member, then the Team, Save | The member keeps its own choice; the others get the Team's | Unit test on the real store; existing MSP-729-1 still passes |
| AC-007 | all | `autobyteus-web/docs/settings.md`, `docs/remote_access.md` | They no longer say the phone's members are read-only | Docs review |

## Prerequisites and assumptions

None. The node and the shared Settings store already accept a change of one member (A-04, A-05).

## Verification intent

The project's phone probe drives the production phone bundle in a touch-enabled browser at phone size against an isolated node with scripted runtimes. It is not the founder's Android device; the result says so. An own Android emulator is used as well if an installed image is available, by TESTING.md's rules. Never his Product Team, nodes or screenshots.

## Decisions

| ID | Question | Options | Decision and reason | Owner |
| --- | --- | --- | --- | --- |
| DEC-001 | How does a member open on the phone? | (a) in place, as on the desktop; (b) a separate member screen | (a). The Task says "like desktop"; one edit and one Save stay visible together, and no new navigation is needed | Solution Designer |
| DEC-002 | One member open at a time, or several? | Either | Several, as on the desktop. Closing another one above would move the row under his finger | Solution Designer |

## Approval

Within the direction, no decision needs the user. The 729 UI specification showed this list without an action; this document replaces that detail for the phone.
