# Requirements Document — autobyteus-729

## Document Status

- Status: `Approved` (SR-003)
- Approved addition (founder, 2026-12-21, SR-016): agent tools to read the status of a delegated agent or team, and to read and change what it runs on, `agent-tools-proposal.md` (UC-015…UC-018, REQ-017…REQ-022, AC-027…AC-038, DEC-011…DEC-016). That file is their one text
- Current solution revision ID: `SR-016` (the three agent tools settled with the founder), earlier `SR-015` (their names and inputs), earlier `SR-014` (technical design revised; no intended behavior changed), earlier `SR-013` (the Product design is final), earlier `SR-012` (the confirmation's buttons are Cancel and Save, DEC-019), earlier `SR-011` (UI review of round 4: DEC-018, REQ-005, REQ-006), earlier `SR-010` (the founder's rule of 2026-12-21: a Team is stopped to change its settings; UC-008, UC-009, REQ-009…REQ-011, AC-018, AC-026, DEC-017), earlier `SR-008` (SR-003 requirements with the Product UI integrated; SR-005 adds the several-Teams Save; SR-007 the final Product package; SR-008 the left side stays as it is)
- Package identifier: `team-member-stop-729`
- Request / ticket: autobyteus-729, rewritten 2026-12-13: "Team members: stopping one member must not stop the others; and changing the team's settings applies to every member" (Part 1: the member stop; Part 2: the former autobyteus-777, screenshot 43.png)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-15 (SR-003); SR-002 baseline 2026-12-04
- Approved by and reference:
  - SR-002 items still in force (REQ-001, REQ-003, REQ-004, REQ-005; built): the PM in the founder's name, 2026-12-04 (DEC-004 (b)).
  - Part 1 (REQ-002 rev, REQ-006, REQ-007, REQ-008): **the founder's own words** in this conversation (2026-12-04 and 2026-12-14): "if you click stop, it should stop the individual member instead of [the whole team], because there's some member in the team, they're still working"; "when I'm on the individual agent view the stop should stop the individual agent, when I'm on a team view the stop stops the team"; members "can even use different backend … why stop one agent stopped the whole team, this is weird"; the PM's rewritten Task (2026-12-13).
  - Part 2 (REQ-009…REQ-012): the rewritten Task (2026-12-13) and **the founder's own proposal** for the confirmation (2026-12-14): "if the user changes the team model and then when they save … maybe there's an overlay asking the user: are you sure, this setting will override all the other ones … and it will also stop all the team members".
  - The details inside his direction (DEC-007, DEC-008, DEC-009): Solution Designer within the direction, the founder informed in this conversation (2026-12-14), and shown to him again before delivery.
  - DEC-005 (a): the PM's reading in the founder's name (2026-12-13), to be shown to him before delivery.
  - REQ-014 and DEC-010 (2026-12-15, this conversation): the founder asked that the user be told, while changing the Team setting, that it propagates to every member; he confirmed the flow "even when the team is running the user can make the changes … during the saving there is a confirmation"; and he asked that the UI be delegated to the Product Team.
  - The Product UI (2026-12-15): REQ-011 made precise (rules (a)–(c)), REQ-015 and REQ-016 (DC-08, DC-09) and AC-023…AC-025 added. Solution Designer within the direction; founder informed in this conversation.
- Exact approved requirements baseline / solution revision: this document at SR-003 with the Product UI integrated (UC-001…UC-014, REQ-001…REQ-016, AC-001…AC-026, DEC-001…DEC-010)
- Behavior-defining supplements and their approved versions: the Product Team's `ui-ux-spec.md` and `visual-references/` for team-member-stop-729, design repository `personal` at cdced301 (see UI, Interaction, And Experience Requirements)

## Problem And Desired Outcome

- Problem:
  - In a Team member's Settings (phone and desktop), the red stop next to the member's name stops the whole Team (or the whole Team copy). The founder expects it to stop that member only, because the other members may still be working and may even run on different runtimes.
  - The Team stops as a whole for two reasons:
    - there is no stop for one member;
    - the node changes saved settings only on a stopped Team, so Settings had to stop the whole Team before a model change (458 DEC-004).
  - A Team-level settings change does not reach the members in a predictable way (screenshot 43.png). On a Team copy it changes the Team's default only, and no member changes. On a Team he started, it changes only the members that still match the Team's earlier default.
- Affected actors or systems: the founder on phone and desktop; Teams he starts and Team copies that agents delegate; the node's Team runs.
- Desired outcome:
  - In one agent's view, the stop stops that agent; in the Team's view, the stop stops the Team.
  - A member's settings can be changed while the Team keeps running.
  - A Team-level change reaches every member, after a confirmation whenever it would override a member's own setting. The Team is stopped first, as a member is (SR-010).
- Observable definition of success:
  - With three members working, the member stop on one member leaves the other two working and the Team live.
  - That member, changed and saved while the Team runs, answers its next message on the new model.
  - A Team-level model change, once confirmed, shows the new model on every member of both kinds of Team.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder (phone, desktop) | Stop or change one member without disturbing the rest; change the whole Team in one step | Each stop stops what its view shows; a Team change reaches every member, and he sees what it overrides and stops before he confirms | One tap for a stop (458 DEC-003); no silent loss of a member's own setting |
| Teammates (the other members of the Team) | Keep working | Unaffected by a member's stop or a member's Save | Messages to a stopped member are not lost (DEC-005) |
| A delegating agent (owner of a Team copy) | Keep using its Team copy | The copy stays usable after its members are stopped or changed | 461: stopping something never stops what it delegated |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Founder; the composer Stop in a member's conversation (phone, desktop) | Press Stop while the member works -> only that member's turn ends; the other members and the Team keep running | Not connected: "Stop was not sent…" (533) | Passing through | Built in SR-002 (REQ-001, REQ-004; SGD-01…09 pass) | Same as current | Supported Normal Scenario; his report, repro R1/R2 |
| UC-002 | User | Founder; the stop in a member's Settings, "This agent" view, of a Team he started (phone and desktop) | Press the stop -> that member's turn ends and it stops (shows stopped, grey); the other members keep working; the Team stays live; runs that member delegated are unchanged | The stop fails: the node's message shows, the member is as before | Changed | The stop stops the whole Team (investigation A-12, A-36; repro R3) | Only that member stops | Supported Normal Scenario; the founder's words and screenshot (A-21) |
| UC-003 | User | Founder; the same stop in a Team copy member's Settings (desktop, in the hub run's Settings; phone, the copy member's Settings) | as UC-002, within the Team copy | as UC-002 | Changed | The stop stops the whole Team copy (A-12, A-22: "never that one member") | Only that member stops | Supported Normal Scenario; his screenshot is exactly this case (A-21) |
| UC-004 | User | Founder; a stopped member's Settings, "This agent", while its Team runs | Change runtime, model or thinking -> Save -> that member's saved settings change; the other members and the Team are unchanged; the member's next message starts it on the new settings | The node refuses (model unavailable, the member started again in the meantime, settings changed elsewhere): the message shows and nothing is saved | New | No current supported behavior: a live Team's settings cannot be saved (`RUN_ACTIVE`, A-20); the copy's note says "Stop this copy to change its model" | One member changes while the Team runs | Supported Normal Scenario; the Task Part 1 "its settings can be changed while the Team runs" |
| UC-005 | User | Founder; a running member's Settings, "This agent", while its Team runs | The fields show the member's settings, not editable, with a short note that the member must be stopped to change them; the member stop is next to it | — | Changed | The fields are locked while the Team runs and the note asks to stop the whole Team or copy (A-21) | The note and the stop refer to this member | Supported Normal Scenario |
| UC-006 | User | Founder; "Team settings" view of a live Team or Team copy (desktop switch; phone, new switch per UC-012) | Press "Stop <Team name>" -> the whole Team (or copy) stops, as today's Team stop | The stop fails: the message shows | Changed | On the desktop the Team stop sits in the member header; in the Team view of a copy it is shown only while some member is not offline (A-30); the phone has no Team view (A-23) | The Team stop is shown in the Team's view whenever the Team run is live, also when every member is stopped | Supported Normal Scenario; the founder's words "on a team view the stop stops the team" |
| UC-007 | User | Founder; "Team settings" of a stopped Team or Team copy | Change the Team's runtime, model or thinking -> Save -> the Team's choice and every member's launch become the new choice | A member had its own different setting: the confirmation of UC-009 comes first; the node refuses: message, nothing saved | Changed | A Team he started: only members equal to the Team's earlier default follow (A-25); a copy: no member follows (A-26, 43.png) | Every member follows | Supported Normal Scenario; Task Part 2, 43.png |
| UC-008 (rev SR-010) | User | Founder; "Team settings" of a live Team or Team copy (at least the Team run is up, also when its members are idle or stopped one by one) | The Team's settings are shown greyed out with "Stop <Team> to change its settings." and "Stop <Team>" next to it. He stops the Team -> the fields open -> UC-007 | The stop fails: message, still locked. A message starts the Team again before Save: the edit is kept, the fields lock, Save is off until he stops it again | Changed | A live Team's settings are locked today too, but the note does not name the Team (A-20) | One rule everywhere: stop it to change it | Supported Normal Scenario; the founder, 2026-12-21 |
| UC-009 (rev SR-010) | User | Founder; Save of a Team-level change (UC-007) that would override a member's own setting | A confirmation names the members whose own setting will be replaced, each with its current setting; [Cancel] or [Save] | A message starts the Team before he confirms: the node refuses, nothing is saved, the confirmation closes and the Team shows "started again" (UC-008) | New | No confirmation exists | He sees what he loses before it happens | Supported Normal Scenario; his proposal |
| UC-010 | User | Founder; a member's Settings after a Team-level change | Stop the member (if it runs), change it, Save (UC-004; on a stopped Team as today) -> only that member differs from the Team | as UC-004 | Passing through for a stopped Team; New for a live Team (= UC-004) | A stopped Team's member can be saved alone today | Same as current on a stopped Team; UC-004 on a live Team | Supported Normal Scenario; Task Part 2 "single members can be changed afterwards" |
| UC-011 | System | A teammate (another member, or the copy's delegating agent) sends a message to a stopped member of a live Team | The member starts again on its saved settings and answers | It cannot start (model unavailable): the node's activation error shows on that member as today | New | No member stop exists today; a stopped agent run resumes on its next message | Messages are never left waiting on a stopped member | Supported Normal Scenario; DEC-005 (a) |
| UC-012 | User | Founder; phone Settings of a Team member | A "This agent / Team" switch, as on the desktop: "This agent" shows the member (its stop and Save); "Team" shows the Team's settings, its "Stop <Team name>" and its Save | as UC-002, UC-006, UC-007, UC-008 | New | The phone has no Team view; its only Team stop is the member's stop (A-23) | The phone can do every UC above | Supported Normal Scenario; the Task "both parts apply on phone and desktop" |
| UC-013 | User | Founder; the run list's Team row stop; an agent run's own Settings stop | Press it -> the Team (or the agent run) stops | as today | Passing through | Unchanged (SR-002 REQ-003, BEH-004) | Same as current | Supported Normal Scenario |
| UC-014 | System | The run list and status stream while a Team runs with some or all members stopped | The Team's own status is never offline while it is live (green when nobody works); a stopped member shows offline | — | Passing through | Built in SR-002 (REQ-005) | Same as current, now also after member stops | Supported Normal Scenario; DEC-004 (b) |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A member stop for an Org's own agents or for the members of a Team inside an Org | Unclear | Not asked; the node has no member change for Orgs (A-19); DEC-006 | A later Task (follow-up FU-729-05) |
| A member stop for an application's Team member | Technically Possible but Unsupported/Contrived | The application owns those runs; the node refuses a member terminate there today ("Stop the team to stop it", A-27) | — |
| Changing a member or a Team that is running (not stopped) without stopping it | Technically Possible but Unsupported/Contrived | The rule for every agent and for the Team is "stop it to change it" | DEC-009, DEC-017 |
| A run on another node (a remote member or copy) | Technically Possible but Unsupported/Contrived | This node cannot change it; Settings says so (522 REQ-004) | Unchanged |
| A Team copy deeper inside another Team copy | Unclear | Not reported; treated like any copy if the Settings shows it, never designed separately | Follows UC-003/UC-007 when shown |

## Scope Guardrail (Mandatory)

### In Scope

UC-002…UC-012 (Changed and New).
- Part 1: UC-002…UC-006, UC-010 (live Team), UC-011, UC-012 (its "This agent" and Team-stop parts).
- Part 2: UC-007…UC-009, UC-012 (its Team-change part), and rewriting the probe case SSR-002 to the new rule (autobyteus-832).
- The docs (`autobyteus-web/docs/settings.md` and the phone's Settings doc) say the new behavior.
- Two fixes in the same Settings card, found by the Product design and accepted inside the changed area (REQ-015, REQ-016): the model menu opens a runtime's models in place, and a member's Reset works.

### Out Of Scope

- Orgs: an Org's own agents and the members of a Team inside an Org keep today's stop, which stops the Org (DEC-006).
- Application teams (refused today, A-27).
- Runs on another node.
- **The left side of the desktop window** (founder, 2026-12-21: "I want the workspace separator still exist"): the menu, the runs / Workspaces list and the slider between them stay exactly as they are on personal. This ticket does not change them. The left side drawn in the Product references belongs to autobyteus-775 and is not part of this ticket.
- The composer Stop (UC-001) and the Team status rule (UC-014): built, unchanged.
- AGY's own stop semantics (546 Round C).
- Workspace and tool-approval settings, which stay locked as today.
- Adding or removing members.
- Rule files (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md): not changed without the founder's yes, in their own commit, not merged.

### Non-Goals

- No confirmation for a stop (458 DEC-003 kept). The only confirmation is the Team-level change of UC-009.
- No automatic restart of a stopped member except by a message (UC-011).

### Preserved Behavior Boundary

- UC-001, UC-013, UC-014; REQ-001, REQ-003, REQ-004, REQ-005; AC-001, AC-002, AC-005…AC-007.
- 461: stopping a member never stops the runs it delegated.
- A stopped Team's member can still be saved alone (UC-010 on a stopped Team).

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite (Prerequisites above).
- A downstream reviewer comment does not amend this requirements basis. The Solution Designer must update the canonical requirements and obtain renewed user approval before a scope-changing proposal can govern design or implementation.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The composer's Stop in a member's conversation stops only that member's current turn; the other members, the Team run and runs the member delegated are unchanged. | UC-001 | Must | Built (SR-002) | Repro R1, R2; SGD-09 | SR-002 |
| REQ-002 (rev SR-003) | In a member's Settings, "This agent" view, of a Team he started or a Team copy (phone and desktop), while that member's Team is live and the member is not stopped, the stop stops only that member: its turn ends, its runtime is released, it shows stopped; the other members' turns and states, the Team run and runs it delegated are unchanged. One tap, no confirmation. Its words name the member: "Stop <member name>". | UC-002, UC-003 | Must | The founder's words | A-18, A-19, A-33, A-34 (the node already stops one member for a runtime switch) | Founder, 2026-12-04 and 2026-12-14; replaces SR-002 REQ-002 and DEC-002 |
| REQ-003 | The Settings stop of a run's own agent (an agent run, a task agent run) is unchanged. | UC-013 | Must | Built | N/A | SR-002 |
| REQ-004 | The stop probe keeps its three-member case for the composer Stop (SGD-09). | UC-001 | Must | Built | SGD-09 passes | SR-002 |
| REQ-005 | While a Team or Org run is live, its own status is never offline: with no member working, starting or in error it is idle (green). The Team's badge in Settings shows this same status in the members' words and colours: blue "Running", green "Idle" (DEC-018). | UC-014 | Should | Built | Repro R2 | DEC-004 (b) |
| REQ-006 | While a Team (or copy) is live and a member of it is stopped, that member's runtime, model and thinking can be changed and saved in its "This agent" view, and on the desktop also in its row in the Team view (DEC-018). Only that member's saved settings change; the other members, the Team's own choice and the Team run are unchanged. The member's next message starts it on the new settings. A running member's fields are not editable and say that the member must be stopped to change them. | UC-004, UC-005, UC-010 | Must | The Task Part 1 | A-18 (`TeamMemberRuntimeSwitch` changes one member's launch while the Team runs) | Founder; DEC-009 |
| REQ-007 | The Team's own view ("Team settings" on the desktop and phone) shows "Stop <Team name>" whenever the Team run is live, also when every member is stopped. It stops the whole Team or copy, as today's Team stop does. The member's "This agent" view no longer shows the Team stop. | UC-006 | Must | "On a team view the stop stops the team" | A-30 | Founder, 2026-12-14 |
| REQ-008 | A stopped member of a live Team that receives a message (from a teammate, the copy's delegating agent, or the user) starts again on its saved settings and handles the message. | UC-011 | Must | No message is left waiting on a member nobody looks at | A-34 (`releaseRuntimeForUserStop` keeps input open; the next message re-activates) | DEC-005 (a) |
| REQ-009 | A Team-level change of runtime, model or thinking, saved in the Team's view, becomes the Team's choice and every member's settings, on a Team he started and on a Team copy. The Team must be stopped (REQ-010). | UC-007 | Must | Task Part 2; 43.png | A-24 (the node saves every member's launch in one Save) | Task Part 2; replaces A-25 and A-26 (CR-461-089) |
| REQ-010 (rev SR-010) | While a Team or Team copy runs, its Team settings are locked (greyed out) in the Team view, desktop and phone, and say "Stop <Team> to change its settings."; "Stop <Team>" is beside them. Once it is stopped they can be changed. If the Team starts again with an unsaved edit, the edit is kept, the fields lock, "<Team> started again (a message arrived). Stop it to save your changes." shows and Save is off; the node refuses a Team-level Save of a running Team and saves nothing. A single stopped member can still be changed while the Team runs (REQ-006). | UC-008 | Must | "If you want to change the team setting, you stop it first … if you don't stop it, it's grayed out"; the same rule as a member (REQ-006) | A-20 | Founder, 2026-12-21; replaces DEC-007 |
| REQ-011 (rev SR-010) | Before a Team-level change is saved, a confirmation appears when at least one member would lose its own setting (its saved setting differs from the Team's saved choice and this Save changes it to the Team's new choice). It lists them under "Will lose their own setting", each with its current setting. Its lead says the new setting; when members keep their own setting from the same edit, the lead names them ("…, except <names>."). It offers [Cancel] and [Save]. Cancel or Escape changes nothing and keeps the edit. When no member would lose its own setting, Save saves without a confirmation. It never stops anyone. When one Save (desktop) changes the Team settings of more than one Team, the Teams are confirmed one at a time in row order, each before its own save, titled "Change all members of <Team>? (<k> of <n>)"; Cancel or a refusal stops the remaining saves and keeps their edits (Teams already saved stay saved). | UC-009 | Must | His proposal; nothing is lost silently | Product UI/UX spec, round 4 | His proposal; DEC-008 (rev), DEC-017 |
| REQ-012 | After a Team-level change, a single member can still be changed alone (REQ-006 on a live Team; today's member Save on a stopped Team), and then differs from the Team. | UC-010 | Must | Task Part 2 | N/A | Task Part 2 |
| REQ-014 | While the Team's view is open (desktop and phone), a note under the Team's settings says that changes there apply to every member, with their number ("Changes here apply to every member (5 members)"). While the Team setting is being edited, before Save, the members listed in the Team view show the setting each will have after Save (every member the Team's new choice, except a member the user changed himself in the same edit). | UC-007, UC-008, UC-012 | Must | He sees the propagation while changing, not only at Save | N/A | Founder, 2026-12-15; DEC-010 |
| REQ-013 | The phone's Settings of a Team member has the "This agent / Team" switch: "This agent" with REQ-002 and REQ-006; "Team" with the Team's settings, REQ-007's stop and REQ-009…REQ-011's Save. | UC-012 | Must | Both parts on phone and desktop | A-23 | Task |
| REQ-015 | In Settings (desktop), the model menu opens a runtime's models in place inside the same menu (with a back step), not as a side flyout, so it never opens under the runs panel or gets cut off at the left column. | UC-007, UC-008 | Should | Product design DC-08 (finding F-4) | `RunSettingsCard.vue:59` passed `drill-in` only when nested or with a catalog. **Delivered on personal by autobyteus-863** (04ad2a2354, merge 13a824c19e; with `RunSettingsCard.modelMenu.spec.ts`): this ticket reuses it at integration and rechecks AC-023, without repeating the edit | Product design 2026-12-15, accepted by the Solution Designer inside the changed area; delivery: the PM, 2026-12-16 |
| REQ-016 | In Settings, a member whose setting differs from the Team's shows Reset on that row (as today); Reset returns that member's setting to the Team's current choice as an unsaved edit. Today the button does nothing. | UC-010 | Should | Product design DC-09 (finding F-1) | `RunSubjectCard.vue:63` emits only `change`; `RunSettingsCard.vue:124` emits `reset` | Product design 2026-12-15, accepted by the Solution Designer inside the changed area |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 | UC-001 | Three-member Team, all working; the composer Stop on member b | b leaves Running; a and c stay Running; Team live | — | SGD-09 (built; reused) |
| AC-002 | REQ-001 | UC-001 | The same in a Team copy member's view | Only that member's turn ends | — | Existing web unit tests (built) |
| AC-005 | REQ-003 | UC-013 | An agent run's Settings, live | Unchanged stop | — | Existing tests |
| AC-006 | REQ-001 | UC-001 | — | The composer's labels and states unchanged | — | SGD-01…08 |
| AC-007 | REQ-005 | UC-014 | AGY Team, one member stopped by the composer Stop | Team status idle (green) | After Terminate: offline | Built server test; repro R2 |
| AC-008 | REQ-002 | UC-002 | Isolated node, scripted runtime, a three-member Team he started, all working; desktop Settings of member b, "This agent", press "Stop b" | b stops and shows offline; a and c stay Running and finish their turns; the Team row stays live; no confirmation | The node refuses: its message shows, b unchanged | Node unit test of the member stop; browser probe on the isolated instance |
| AC-009 | REQ-002 | UC-003 | The same with a Team copy (an agent delegated it) | Only that copy member stops; the copy and its delegating agent keep running | — | Browser probe; web unit test |
| AC-010 | REQ-002, REQ-013 | UC-002, UC-012 | Phone Settings of member b, "This agent" | "Stop b" stops only b (as AC-008) | — | Phone probe case (MSP) |
| AC-011 | REQ-006 | UC-004 | Team live, b stopped (AC-008); change b's model and Save; then send b a message | b's saved model changes; a, c and the Team's choice are unchanged; the Team stays live; b answers on the new model | The model is unavailable: field error, nothing saved | Node unit test; browser probe |
| AC-012 | REQ-006 | UC-005 | Team live, b running; b's "This agent" | b's fields not editable; the note says to stop b to change it; "Stop b" shown | — | Web unit test |
| AC-013 | REQ-007 | UC-006 | Team live, every member stopped by its member stop; "Team settings" view (desktop, phone) | "Stop <Team name>" is shown and the Team's settings are locked; pressing it stops the Team (offline) and opens them | — | Web unit test; probe |
| AC-014 | REQ-007 | UC-006 | A member's "This agent" view of a live Team | No Team stop is shown there | — | Web unit test |
| AC-015 | REQ-008 | UC-011 | Team live, b stopped; teammate a sends b a message | b starts again on its saved settings and handles it | b's model unavailable: b shows the activation error | Node unit test; probe (shown to the founder) |
| AC-016 | REQ-009, REQ-011 | UC-007 | Stopped Team he started, every member following the Team; change the Team's model, Save | No confirmation; the Team and every member show the new model after reopening Settings | — | Web unit test of the planner; SSR probe |
| AC-017 | REQ-009, REQ-011 | UC-007 | Stopped Team copy, member c with its own model (43.png case); change the Team's model, Save | The confirmation names c under "Will lose their own setting"; [Save] -> every member, c included, has the new model; the neighbouring copy is unchanged | Cancel -> nothing changes | Rewritten SSR-002 (closes autobyteus-832); web unit test |
| AC-018 (rev SR-010) | REQ-010 | UC-008 | Live Team, a working, b idle, c stopped; "Team settings" (desktop, phone) | The Team's fields are greyed out with "Stop <Team> to change its settings."; after "Stop <Team>" they open; change the model and Save: every member has it, the Team stays stopped, and the next message runs on it | The Team starts again before Save: the edit is kept, Save is off, the note shows; a Save sent to the node for a running Team is refused, nothing saved | Node unit test; browser probe |
| AC-019 | REQ-012 | UC-010 | After AC-018, with the Team running again, stop b in its view, change b's model, Save | Only b differs from the Team | — | Probe |
| AC-020 | REQ-013 | UC-012 | Phone Settings of a Team member | "This agent / Team" switch; Team view shows the Team's settings, "Stop <Team name>" and its Save with the same confirmation | — | Web unit test; phone probe case |
| AC-022 | REQ-014 | UC-007, UC-012 | Team view of a stopped 5-member Team (desktop and phone); change the Team's model, no Save yet | The note "Changes here apply to every member (5 members)" is visible before and during the edit; every listed member shows the new model at once; a member changed in the same edit keeps its own | Cancel/revert the edit: the members show their saved settings again | Web unit test; probe screenshot |
| AC-021 | REQ-002, REQ-006, REQ-009 | UC-002…UC-012 | — | The docs for Settings (desktop and phone) describe the member stop, the member Save, the Team stop and the Team change | — | Docs review |
| AC-023 | REQ-015 | UC-007 | Desktop Settings, Team view; open the model menu, choose a runtime | The runtime's models open in the same menu with a back step (VIS-017, VIS-018); no side flyout | — | Web unit test |
| AC-024 | REQ-016 | UC-010 | Desktop Settings, a stopped member with its own model; press Reset on the model row | The row shows the Team's choice; the Save bar appears; Save stores the Team's choice for that member (saved own setting: VIS-022, VIS-023; an unsaved edit returns to the saved values: VIS-019, VIS-020) | Cancel: the member keeps its own setting | Web unit test |
| AC-025 | REQ-006 | UC-004 | Team live, b stopped and edited, not saved; a message starts b | The note "b started again (a message arrived). Stop it to save your changes." shows; b's fields lock and keep the edit; Save is off; stopping b again turns Save on (VIS-006) | — | Web unit test |
| AC-026 | REQ-011 | UC-007, UC-008 | Desktop delegator with two stopped Team copies; change each copy's Team model, one Save; both need a confirmation | Copy 1's confirmation titled "Change all members of <copy 1>? (1 of 2)", confirm → copy 1 saved; then "(2 of 2)" for copy 2 | Cancel on copy 2, or copy 2 started again: copy 1 stays saved, copy 2 keeps its edit | Web unit test of the one-Save sequence |

(AC-003 and AC-004 belonged to SR-002's REQ-002 and are withdrawn with it.)

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX specification (approved, externally owned by the Product Team; **normative** for every view-level detail of REQ-002, REQ-006, REQ-007, REQ-009…REQ-016): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`
  - Requested 2026-12-15 at the founder's request ("you can just delegate a task to the product team to work on the UI"); brief: `product-design-request.md`.
  - Journeys UXJ-001…UXJ-006; surfaces UIS-001…UIS-005; transitions TR-001…TR-013; design changes DC-01…DC-20 (DC-14…DC-20 from round 4: the locked Team, the Team's Idle badge, the Save word; DC-10…DC-13 from the Solution Designer's UI review round 2: one setting text, the Idle badge, one source presentation, the Save bar text while Save is off); the exact English and Simplified Chinese texts (its "Content, Labels, Validation, And Feedback" table).
- Final visual references (normative unless the spec marks content illustrative): `…/team-member-stop-729/visual-references/`, VIS-001…VIS-026 (desktop 1440×900) and VIS-101…VIS-107, VIS-109…VIS-114 (phone 412×915, scale 2; VIS-108 withdrawn), English and zh-CN.
- Runnable UI reference: design repository `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`. To run it: `corepack pnpm install --ignore-workspace --frozen-lockfile`, then `corepack pnpm exec nuxt dev --port <port>`. Open `/workspace` and `/mobile`; routes and seeds are in `design-review-notes.md`.
- Product ticket record and folder: `…/tickets/done/team-member-stop-729/product-ticket.md`, `design-review-notes.md`; round 1 evidence `review-round-1/` (not normative).
- Design repository revision: integrated on `personal` as a fast-forward 315a48e2 → 9328e7a5, with the integration record at 86b4fcaa the requirement-ID correction at 1efc4a42 and the several-Teams wording at e068727a; round 2 (the Solution Designer's UI review for the founder, `ui-review-sd-round-2.md`, UIR-01…UIR-05 → DC-10…DC-13) approved at 184c5aab; final before SR-010 a2ce51a1. Rounds 3 and 4 (the old left side, the locked Team view, DC-14…DC-20): reviewed in `ui-review-sd-round-4.md`, approved by the founder on 2026-12-21 ("The rest of UI are okay"), final **cdced301** on `personal` (spec Approved). Round 1 was approved at cb0eeb0b. Source pin: autobyteus-web `personal@f16a53a1cc`. Baselines: run-settings-baseline-refresh-820 and phone-run-screen-baseline-refresh-836.
- UI/UX user-confirmation reference: the founder's proposal of the confirmation (2026-12-14) and his request for the note and preview (2026-12-15), in this conversation. The Solution Designer approved round 1 in the founder's name on 2026-12-15, within his direction, and told him in this conversation:
  - thinking level shown in a setting;
  - the phone's Save returns to the run screen;
  - DC-08 and DC-09 accepted;
  - the panel title kept.
- Normative details in short (the spec governs):
  - The member stop keeps the small red stop after the status badge (desktop) or at the end of the subject row (phone). Its label and tooltip are "Stop <member>". While stopping, the badge reads "Stopping…" and the stop pulses, disabled. A failure says "Couldn't stop <name>: <reason>." The header keeps its height.
  - A running member's rows are locked, with "Stop <member> to change its settings."
  - The Team view: "Stop <Team>"; the Team's runtime, model and thinking locked while it runs ("Stop <Team> to change its settings.") and open once it is stopped (SR-010); "Changes here apply to every member (N members)."; members with status dots; the result previewed in blue on each member that will change.
  - The confirmation: desktop centred dialog, phone bottom sheet; content as REQ-011.
  - Saved texts: "Saved. <member> uses the new settings from its next message." and "Saved. Every member uses the new settings from its next message."
- Explicitly illustrative content or permitted variation: names, models, counts, reasons, tree content and timings (the spec's Implementation Fidelity Boundary). **Also the whole left side of every desktop reference (the icon menu and the separate Workspaces panel): not normative, do not build it** (Out Of Scope). Only the Settings area, its dialog and the members' status dots are.
- Reference-only mechanisms, not requirements:
  - the design world;
  - the seeds `autobyteus.prototype.teamStop` and `autobyteus.prototype.teamRace`;
  - the scripted timings;
  - the fixture member "reviewer".
- Kept unchanged on purpose: the panel title, which follows the opened run, not the switch (VIS-006, VIS-015).
- Required states and accessibility (spec "Accessibility And Keyboard Behavior"):
  - When the confirmation opens, focus is on Cancel and stays inside. Escape cancels, keeps the edit and returns focus to Save.
  - Roles: dialog, alert and status as the spec lists.
  - The status dots carry screen-reader text.
  - Reduced motion stops the pulse.
- Product decisions that need the user: none open. DEC-005, DEC-007, DEC-008, DEC-009 and DEC-010 are shown to him before delivery.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-007, REQ-011 | Accessibility | Every new control's accessible name equals its visible text or label; the confirmation traps focus and Escape cancels | Phone and desktop | Web unit tests |
| QR-002 | REQ-002, REQ-006, REQ-010 | Reliability | A member stop or member Save never changes another member's state or saved settings; a failed or refused Team-level Save leaves every member's saved settings unchanged | Node | Node unit tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`: the saved settings of a Team's members and the Team's own choice, in the Team run's saved tree.
- Data or state that must be preserved:
  - a stopped member keeps its conversation and memory and continues on its next message;
  - members not named by a Save keep their saved settings.
- Loss, reset, rebuild, or regeneration that is acceptable: a member's own different setting is replaced by a confirmed Team-level change (REQ-011 names it first).
- Retention, privacy, compliance, volume, downtime, or operational constraints: none new.
- Unknowns requiring downstream investigation: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Node: saved settings change only on a stopped run (458 DEC-004) | Now per member: a live Team accepts a Save for its stopped members (REQ-006), and a confirmed Team-level change for all members (REQ-010) | A-20 | The design must keep a member's Save safe against the member starting meanwhile |
| Other clients of the Team Save (application SDK, apps) | Unchanged for them | A-24 | Design checks that no other client relies on "the Team's choice changes the default only" |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `evidence/repro/team-member-stop-repro.mjs` + results | What each stop does today | REQ-002, REQ-005 | Current | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-002 | "Runtime, model and what goes with them" means the runtime, the model and the model's thinking settings (llmConfig), the fields Settings shows today | Defines what a Team-level change carries | The Task's words; the fields in Settings | Accepted |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Words of the Settings stop | What he reads | — | Superseded by REQ-002 (rev): the member stop names the member; the Team stop names the Team | Solution Designer | Superseded |
| DEC-002 | Should the Settings stop stop only the member? | His expectation | SR-002: no (no node operation) | Reversed by the founder: yes (REQ-002 rev); the node mechanism exists (A-18, A-34) | Founder | Decided (SR-003): yes |
| DEC-003 | Same rule on phone and desktop? | Consistency | — | Yes | Solution Designer | Decided |
| DEC-004 | A live Team never shows grey | Status | — | (b), built | Founder (PM in his name) | Decided |
| DEC-005 | A stopped member gets a teammate's message: (a) it starts again and answers; (b) it waits until he sends it a message himself | Messages could be left waiting | (a) is how a stopped agent run and an AGY member behave today; (b) needs a new "held" state and can stall the teammate | (a), no new state; recommend (a) | Founder (the PM's reading, 2026-12-13) | Decided (a); shown to him before delivery |
| DEC-006 | Orgs in Part 1? | Scope | The node has no member change for Orgs (A-19) | Out; follow-up FU-729-05 | Solution Designer | Decided |
| DEC-007 | On a live Team, does a confirmed Team change stop the whole Team, or only the working members? | The Team's state after the change | (a) stop the whole Team, then save (Team grey until its next message); (b) stop only the working members, change all, Team stays live (green) | (b): his rule is that stopping members does not stop the Team; the Team keeps its delegations and stays reachable; the members that were not working lose nothing. Recommend (b) | Solution Designer within his proposal; founder informed 2026-12-14 | **Superseded by DEC-017** (founder, 2026-12-21) |
| DEC-008 | When does the confirmation appear, and what does it say? | Avoid a needless dialog on every Save, and avoid silent loss | (a) always; (b) only when a member's own setting is overridden or a working member is stopped, naming them | (b): it asks only when something is lost and says exactly what. Recommend (b) | Solution Designer within his proposal; founder informed 2026-12-14 | Decided (b) |
| DEC-017 | Can the Team's settings be changed while the Team runs? | One rule to understand | (a) yes, the Save stops the working members after a confirmation; (b) no: stop the Team first, like a member | (b): a member is stopped to be changed, so the Team is too; the confirmation then has one reason only (a member's own setting is lost) and saving never interrupts work | Founder, 2026-12-21 (his words: "if you want to change the team setting, you stop it first") | Decided (b); DEC-008's working-members part goes with it |
| DEC-018 | From the UI review of round 4: which word does a Team's badge show when nobody works, and may a stopped member be changed in its row of the Team view while the Team runs? | One meaning per word and colour; one rule per member | Badge: (a) "Running" whenever the Team is up; (b) the members' words, "Running" only while a member works, else "Idle". Row: (a) locked with the Team; (b) the member's own rule | Badge (b): green "Running" beside green idle members gives one colour two meanings, and the run list already shows such a Team as idle (REQ-005). Row (b): it is the same member. The lock and "Stop <Team>" follow whether the Team is up, not the badge | Solution Designer, within the founder's direction ("streamlined and consistent", 2026-12-21); shown to him with the preview | Decided (b) and (b) |
| DEC-019 | What does the confirming button of "Change all members?" say? | One word for one action | (a) "Change all members"; (b) "Save" | He is saving, and the button that opened the confirmation says Save. The title still says that all members change | Founder, 2026-12-21 ("cancel and save … because we're basically saving") | Decided (b); Chinese uses the Save button's word |
| DEC-020 | Evidence for AC-034 (REQ-021): how is the manager's real definition proven before its separate merge? | The criterion needs the actual manager, not a stand-in; the live definition is the founder's | (a) arrange a safe environment: the REQ-021 change on its own `autobyteus-agents` worktree branch, loaded only by the isolated test instance; (b) accept the risk until the separate merge | The manager's asking before it resumes is model behavior from its instructions: likely to vary, and costly if wrong (a stopped Team resumed on old choices). So not a low risk to accept. A branch in its own worktree touches nothing the founder's node reads | Solution Designer, 2026-12-21, told to the founder | Decided (a): branch `codex/autobyteus-729-manager-tools` from `autobyteus-agents` main baa75f0 in a new worktree (never the main checkout `/Users/normy/autobyteus_org/autobyteus-agents`, which may be what his node reads); `agents/project-task-manager`: `agent-config.json` gains `get_agent_status`, `get_agent_runtime_model`, `update_agent_runtime_model`, `list_available_agent_runtimes`, and its skill the REQ-021 instructions. Written by the implementation engineer (REQ-021 is approved scope; the design lacked the step, SR-018). AC-034 runs on the isolated instance with its agent definitions copied from that branch, a live model through the test vault under the live gate, one heavy run. Merged only with the founder's yes, together with 729 |
| DEC-021 | Which model counts for AC-034, when the manager's default (`gemini-4-argon-medium` on Antigravity) needs a personal CLI login? | What the proof says about the manager the founder uses | (a) `gpt-5.4-mini` alone; (b) a full model from the test vault on the native runtime; (c) the default with his login | (c) uses his credentials: only with his word. (a) is a small model and says little about a stronger one. (b) is the closest safe proof | Solution Designer, 2026-12-21, before any trial on `ae70cd6`; told to the founder | Decided (b): `gpt-5.5`, default effort; `gpt-5.4` only when a call to `gpt-5.5` is refused for capability or access before the first trial, never after a behavior result. AC-034 is proven when every full-model trial passes: H2 and H3 once, H4 and H5 (the yes before a resume) twice. `gpt-5.4-mini` runs each phrase once and is reported apart: its failure does not fail AC-034, but a resume without the user's yes on it comes back to the Solution Designer before delivery. Not proven either way, and said so in the result: the behavior on the default model and on Antigravity |
| DEC-022 | May the manager's yes before a resume (DEC-014) rest on its instructions alone, after `gpt-5.4-mini` resumed a stopped Team without it in H4m and H5m? | The founder's manager runs on a model nobody has tested for this | Evidence: `gpt-5.5` asked in 4 of 4 stopped-Team chats, `gpt-5.4-mini` in 0 of 2, with the same text; the default model is unknown. (a) instructions alone, he accepts the limit; (b) a trial on his default model with his login first; (c) the node itself holds a message to a stopped delegated Team until he agrees | If it fails, the Team starts on its saved settings unasked: visible, he can stop it, no data is lost, some tokens are spent; today's manager never asks at all. (c) is new behavior for every agent that delegates and needs its own design, so not this ticket (FU-729-17). Recommend (a) and never a small model for the manager; (b) if he wants certainty first | Founder | **Needs user**, before the manager's branch is merged. Holds neither the 729 checks nor AC-034, which passes under DEC-021 |
| DEC-010 | How does he learn that a Team change propagates, and when is he asked? | Avoid surprise without a dialog on every Save | (a) a confirmation on every Team Save; (b) a note in the Team view and the members' list showing the result while editing, plus the confirmation only when something is lost (DEC-008) | (b): he sees the propagation before Save; the dialog then appears only when it adds information. Recommend (b); offered to him with (a) as the alternative | Founder (his request, 2026-12-15) | Decided (b), unless he asks for (a) |
| DEC-009 | Can a running (not stopped) member be changed alone? | Simplicity and safety | (a) stop it first, as every agent run; (b) change it while it runs | (a): one rule for every agent, and his own steps were "stop it, change, save". Recommend (a) | Solution Designer within the direction | Decided (a) |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-002, AC-006 | repro R1, R2 |
| REQ-002 | UC-002, UC-003 | AC-008, AC-009, AC-010, AC-021 | A-21 screenshot |
| REQ-003 | UC-013 | AC-005 | — |
| REQ-004 | UC-001 | AC-001 | — |
| REQ-005 | UC-014 | AC-007 | repro R2 |
| REQ-006 | UC-004, UC-005, UC-010 | AC-011, AC-012, AC-021, AC-025 | VIS-006 |
| REQ-007 | UC-006 | AC-013, AC-014 | — |
| REQ-008 | UC-011 | AC-015 | — |
| REQ-009 | UC-007, UC-008 | AC-016, AC-017, AC-021 | 43.png |
| REQ-010 | UC-008 | AC-013, AC-018 | — |
| REQ-011 | UC-009 | AC-016, AC-017, AC-026 | his proposal; Product spec "Several Teams in one Save" |
| REQ-012 | UC-010 | AC-019 | — |
| REQ-013 | UC-012 | AC-010, AC-020 | Product Team UI |
| REQ-014 | UC-007, UC-008, UC-012 | AC-022 | Product Team UI |
| REQ-015 | UC-007, UC-008 | AC-023 | Product DC-08; VIS-017, VIS-018 |
| REQ-016 | UC-010 | AC-024 | Product DC-09, TR-013; VIS-019, VIS-020, VIS-022, VIS-023 |

## Architecture Phase Input

- Approved use cases and product-level paths architecture must map: UC-002…UC-012.
- Product and system constraints architecture must preserve:
  - 461 (no cascade to delegated runs);
  - the composer Stop and the status rule (built);
  - a stopped Team's member Save;
  - application teams refused.
- Decisions intentionally deferred to architecture design:
  - where the "every member follows the Team" rule lives (the node or the shared web planner);
  - how a live member Save is fenced against the member starting meanwhile;
  - how REQ-011's refusal ("a member was working that was not named") is detected.
- Technical facts architecture should verify:
  - `TeamMemberRuntimeSwitch` with no continue message (autobyteus-844 added `notice: null`) on a stopped member;
  - `releaseRuntimeForUserStop` keeps the member restorable;
  - the Team run's persistence write for several members at once;
  - the phone Settings component split;
  - the delegated copy's Settings path.
- Known feasibility or integration risks: concurrency of a member stop and a member Save with incoming messages in the root's gate.

## Readiness Check

### Content Ready For Approval

- Every use case, side paths and error outcomes included, is listed with its status, evidence-backed current behavior and desired behavior: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Each use case has a supported scenario basis with evidence, and rejected scenarios are recorded: `Yes`
- Product design and supplemental evidence is integrated consistently: `Yes` (the Product spec's requirement-ID table matches these IDs since 1efc4a42; AC-025 is covered by its REQ-006 row and VIS-006)
- Applicable UI/UX approval and final visual-reference basis are recorded: `Yes` (UI, Interaction, And Experience Requirements)
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Document Status)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
