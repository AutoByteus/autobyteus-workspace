# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-005`
- Package identifier: `grok-update-channels-882`
- Request / ticket: Task autobyteus-882
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-20
- Approved by and reference: `User`, for the button (SR-003), in the Solution Designer's conversation, 2026-12-20:
  asked "Do you want this button?", the user answered "Yeah, of course […] I want to just click the command directly.
  That's the easiest", and then "make the UI as simple as possible […] Another channel has the latest version, just
  click update. That's it." The rest was approved as SR-001 by the Solution Designer within the direction, user informed
  The beta release (SR-005): `User`, 2026-12-20: "please write in the requirements that we need to release a new beta for
  this and check it."
- Exact approved requirements baseline: SR-005
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: Settings → Agent Runtimes said "Up to date" for Grok 1.x while Grok 2.x existed. The statement was true only
  for Grok's `stable` channel, and the page did not say so. Nothing told the user that a newer Grok is on the `unified`
  channel, or how to get it ([cause](investigation-notes.md#cause)).
- Desired outcome: the page says which channel "Up to date" is about, and when the vendor has a newer Grok on its
  unified channel, offers it with one button. The user never needs a terminal for it.
- Observable success: with Grok 1.x on `stable`, the row reads "Up to date on the stable channel", below it "Version
  2.0.25 is on the unified channel.", and has the button **Switch to 2.0.25**. One click switches. Nothing switches
  without that click.

## Use Cases

Shared evidence: [investigation notes](investigation-notes.md). All are supported normal scenarios.

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens the page or presses Check again; Grok 1.x on `stable` or `alpha` is the newest of its channel; unified has a newer one | The row states the channel and shows the note | UC-005 | Changed | "Up to date" | "Up to date on the stable channel", the note with version and channel, and the Switch button |
| UC-002 | User | The same, but the own channel also has an update | Update as today, plus the note | UC-005 | Changed | "Update available (version X)" | The same, plus the note and the Switch button. Update still installs the own channel's version |
| UC-003 | User | Grok 2.x on unified (after the user switched) | Plain status | UC-004 | Passing through | "Up to date" or "Update available" | Same as current; no note |
| UC-004 | User | The vendor's own check fails | "Check failed" with its note | - | Passing through | The same | Same as current; no channel, no note from an earlier check |
| UC-005 | System | The own check works, the unified version can't be read | Status right, channel named, no note | Never "Check failed" for this | New | No current supported behavior | As described |
| UC-006 | User | Presses Update on the Grok row | Runs `grok update`; the channel stays | As today | Passing through | The same | Same as current |
| UC-012 | Operational | The ticket is validated and merged | A new beta with this change is released and checked | A failed release check: no release until it is resolved | New | No current supported behavior for this ticket | Beta users can update to it |
| UC-007 | System | Background check, update notification, automatic update | Only the own channel's versions count | - | Passing through | The same | Same as current: another channel never notifies and never updates |
| UC-008 | User | Opens the page of a node that installs its own agent runtimes | Status, Update, Use previous version | - | Passing through | The same | Same as current |
| UC-009 | User | Codex, Claude, Antigravity, DeepSeek Harness rows | As today | As today | Passing through | The same | Same as current |
| UC-010 | User | Opens the page of another node whose user installs Grok there | As UC-001 and UC-002, without the button: that window can't update there either | UC-005 | Changed | "Up to date" | The note gives the command to run on that node's computer |
| UC-011 | User | Presses Switch to <version> on the Grok row, on the desktop's own node | The row shows the running command and its latest line, then "Switched from X to Y."; the row is checked again and follows the new channel | Grok refuses or fails (not signed in, not allowed by the organization, no network): "Couldn't switch. Version X is unchanged." with Grok's own message; the button is there to try again. Agents of that runtime are running: the button can't be pressed and the reason shows. Another operation runs on the row: refused | New | No current supported behavior; the user runs the command in a terminal | As described |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Claude on its `stable` channel gets such a note | Not a defect | That channel applies only to a user who set it; Claude's default is the newest | Investigation, "The same defect in the other runtimes?" |
| `enterprise` or another channel gets the note | Not supported | Such a channel is chosen by an organization. The row still names it | Vendor docs: an organization needs its admin first |

## Scope Guardrail

### Out Of Scope

- An automatic switch, a switch from a notification, a button that goes back to 1.x, and editing Grok's settings files.
- Grok 2.x on nodes that install their own runtimes (FU-001), and live agent runs on Grok 2.x (FU-002).
- Announcing another channel's version in notifications.
- A stable release, a deployment, and installing the beta on the founder's computer: he updates when he wants.

### Non-Goals

- Predicting whether the vendor lets an account switch. Its command and page answer that.

### Preserved Behavior Boundary

UC-003, UC-004, UC-006, UC-007, UC-008, UC-009. No stored data and no migration.

### Prerequisites

None.

### Review Authority

As in the team's standard: a blocking finding cites a requirement, criterion or use case here; new product behavior is
a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | When a runtime's own check names its channel, the "Up to date" status names that channel. Without a named channel the text stays "Up to date" | UC-001, 003, 005, 010 | Must | The status is true only for that channel | Grok 1.x names it; 2.x does not (`Reproduced`) | Task; DEC-001 |
| REQ-002 | When Grok is on `stable` or `alpha` and the vendor's unified channel has a newer version than the newest of the own channel, the row shows that version and its channel. Where the window can update this runtime, it offers the Switch button (REQ-007); where it can't, it shows the exact command instead | UC-001, 002, 010 | Must | Users must know how to reach a supported newer channel | The public version file answers without an account (`Reproduced`) | Task; DEC-002 |
| REQ-003 | A failure to read the other channel's version changes nothing else on the row: no note, status as the own check says | UC-005 | Must | A second source must not break the first | - | Task ("unavailable/error cases") |
| REQ-004 | AutoByteus switches a channel only when the user presses the Switch button. Update, automatic updates and notifications keep following the own channel | UC-006, 007 | Must | Deliberate choices stay | - | Task |
| REQ-005 | Other runtimes' rows, and nodes that install their own runtimes, stay as they are | UC-008, 009 | Must | Scope | - | Task |
| REQ-007 | Pressing Switch runs the vendor's own switch command once, for that runtime, under the same rules as Update: not while its agents run, not while another operation runs, progress on the row, success only when a newer version then runs, otherwise the vendor's message and the version unchanged | UC-011 | Must | The user wants one click, no terminal | The command needs no input (founder's terminal); its signed-out refusal changes nothing (`Reproduced`) | User, 2026-12-20; DEC-003 |
| REQ-008 | After the ticket passed its validation and is merged into `personal`, a new **beta** that contains it is released as `RELEASE.md` describes, and the published beta is checked. Not a stable release | UC-012 | Must | The user wants the change in a beta | N/A | User, 2026-12-20; DEC-008 |
| REQ-006 | The new texts exist in English and Chinese, and the documents explain the channel, the note and the switch, including that the switch needs a signed-in account | UC-001, 002, 010 | Must | Project convention | - | Task ("explain cause") |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | Grok check answers channel `stable`, newest = installed; unified newer | "Up to date on the stable channel"; the note with the version and `unified`; the button "Switch to 2.0.25"; no command text | - | Server unit and GraphQL E2E with the scripted CLI; page test; once with a real Grok 1.x in an isolated home, before and after the fix |
| AC-002 | REQ-002, 004 | UC-002, 006 | The own channel is newer too | "Update available (version X)" with X of the own channel, Update offered, plus the note and the Switch button | Update runs exactly `grok update` | Server and page tests |
| AC-003 | REQ-001 | UC-003 | The check names no channel (Grok 2.x) | "Up to date"; no note; the unified version is not asked for | - | Server unit; once with a real Grok 2.x in an isolated home |
| AC-004 | REQ-003 | UC-005 | The unified source answers an error, times out or gives no version | "Up to date on the stable channel", no note | Never "Check failed" | Server unit and E2E |
| AC-005 | REQ-003 | UC-004 | The own check fails after a check that showed the note | "Check failed"; channel and note are gone | Check again brings both back when it works | Server unit or E2E |
| AC-006 | REQ-002 | UC-001 | Unified is not newer than the own channel's newest; or the channel is neither `stable` nor `alpha` | Channel named, no note | - | Server unit |
| AC-007 | REQ-004 | UC-007 | A background check sees a newer unified version | No notification, no automatic update; the row still shows the note afterwards | - | Server unit |
| AC-008 | REQ-005 | UC-008, 009 | Other runtimes; a node that installs its own runtimes | "Up to date", no channel, no note | - | Existing tests plus one assertion |
| AC-009 | REQ-002, 006 | UC-010 | A window on another node | The note with the command to run on that node's computer; no Switch button | - | Page test |
| AC-010 | REQ-006 | UC-001, 011 | Chinese | The status, note, button and outcomes are in Chinese; the command is unchanged | - | Page test, localization check |
| AC-011 | REQ-007 | UC-011 | Press Switch; the command succeeds and a newer version runs | Exactly `grok update --channel unified` runs once; "Switching…"; then "Switched from 1.0.116 to 2.0.25."; the next check names no note and no button | - | Server unit, E2E and browser probe with the scripted CLI |
| AC-012 | REQ-007 | UC-011 | The command fails, or ends without a newer version | "Couldn't switch. Version 1.0.116 is unchanged." and Grok's message; the channel, the note and the button are back after the re-check | Try again works | The same, and once with a real signed-out Grok 1.x in an isolated home: its real refusal shows and 1.x stays |
| AC-013 | REQ-007 | UC-011 | Agents of that runtime run; or an update, switch or sign-in runs on the row; or no newer channel is known | Nothing starts. With agents: the button is disabled with "Switch unavailable while N agents are running." | The server refuses too, whatever the page shows | Server unit, page test |
| AC-015 | REQ-008 | UC-012 | The change is merged and the release guide's checks pass | A new beta is published from a state that contains this ticket, with the checks and artifacts `RELEASE.md` names | A failed check or job is handled as the guide says; the result names what is missing | Release report |
| AC-016 | REQ-008 | UC-012 | The beta is published | The published macOS app, started with its own throwaway data and home and a Grok 1.x there, shows "Up to date on the stable channel", the note and the Switch button | If that start is not possible safely, the result says so and shows that the released code contains the change | Check of the downloaded beta, never over the founder's installed app, data or `~/.grok` |
| AC-014 | REQ-004 | UC-007, 011 | Automatic updates are on and unified is newer | The switch command never runs by itself | - | Server unit |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`; no separate UI/UX supplement: one button and its texts in an existing row, in its existing style.
  The user asked for the simplest possible UI: no dialog, no link, no command text where the button is.
- Texts (normative):

| Where | English | Chinese |
| --- | --- | --- |
| Status, channel known | Up to date on the {{channel}} channel | 已是 {{channel}} 渠道的最新版本 |
| Note | Version {{version}} is on the {{channel}} channel. | {{channel}} 渠道上有版本 {{version}}。 |
| Button | Switch to {{version}} | 切换到 {{version}} |
| Running | Switching… | 正在切换… |
| Succeeded | Switched from {{from}} to {{to}}. | 已从 {{from}} 切换到 {{to}}。 |
| Failed | Couldn't switch. Version {{version}} is unchanged. | 切换失败。版本 {{version}} 未改变。 |
| Blocked, one agent | Switch unavailable while 1 agent is running. | 有 1 个智能体正在运行，暂时无法切换。 |
| Blocked, several | Switch unavailable while {{count}} agents are running. | 有 {{count}} 个智能体正在运行，暂时无法切换。 |
| Announced | {{name}} switched to {{version}}. / {{name}} could not switch. | {{name}} 已切换到 {{version}}。 / {{name}} 切换失败。 |
| Note, another node | Version {{version}} is on the {{channel}} channel. To switch, run this in a terminal on that node's computer: | 版本 {{version}} 在 {{channel}} 渠道上提供。如需切换，请在该节点的计算机终端中运行： |
| Command, only under the note for another node; monospace, selectable | `grok update --channel unified` | the same |

- The note is secondary grey text under the status, not a warning. The button is the row's secondary (outlined) style, in
  the actions column, like Use previous version. With an own update too, Update comes first.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Privacy | The extra read is an anonymous GET of the vendor's public version file, only when the own channel is `stable` or `alpha` | Server unit: the one URL; no read otherwise |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| `grok update --check --json` | `channel` on 1.x, absent on 2.x | Probe | If it disappears: plain "Up to date", as today |
| `https://x.ai/cli/unified/latest` | Plain version text | Probe; the vendor's own unified config uses this source | If it moves: no note (REQ-003) |
| `grok update --channel unified` | Switches a signed-in account without asking anything; otherwise refuses and changes nothing | Founder's terminal; probe | A successful switch can't be tested here without an account |

## Supplemental Artifacts

See the [inventory](investigation-notes.md#supplemental-artifacts).

## Assumptions

None.

## Decisions

| Decision ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Compare Grok with the newest of all channels and say "Update available"? | No. Pressing Update could not install it without switching the channel, and 2.x is a different product line with account conditions. So the status stays about the own channel and names it | Solution Designer | Decided |
| DEC-002 | Which other channel is worth a note? | Only `unified`: the vendor gives it to every new install, so staying on `stable` is not something an older user chose. `alpha` is for testers. This rule also keeps Claude's chosen `stable` out | Solution Designer | Decided |
| DEC-003 | A Switch button, or the command? | The button. First decided as the command only (SR-001); the user chose the button on 2026-12-20, because a terminal is hard for users. Grok's own message covers a refused account | User | Decided |
| DEC-005 | Let the Update button itself switch? | No, a button of its own with the version in its name. It is as simple for the user, says what happens, and Update and automatic updates can then never switch by accident | Solution Designer | Decided |
| DEC-006 | Ask "Are you sure?" first? | No. The label says it, the user asked for one click, and `grok update --legacy-stable` goes back | Solution Designer | Decided |
| DEC-008 | Release? | The Task allowed none. The user now asks for a beta and for checking it. This approves one beta release for this ticket; no stable release, no change to live data, no paid call | User | Decided |
| DEC-007 | Command text where there is no button? | Only for another node whose user installs Grok there: that window can't update it either, so it gives the command | Solution Designer | Decided |
| DEC-004 | Hide the note for a user who went back to 1.x on purpose? | No. It only informs, and only on this page. Reading the vendor's private settings to hide it adds a dependency for little | Solution Designer | Decided |

## Traceability

REQ-001 → AC-001, 003, 004 · REQ-002 → AC-001, 002, 006, 009 · REQ-003 → AC-004, 005 · REQ-004 → AC-002, 007 ·
REQ-005 → AC-008 · REQ-006 → AC-009, 010 and the documents · REQ-008 → AC-015, 016 · REQ-007 → AC-011, 012, 013 (REQ-004 also → AC-014)

## Readiness Check

- Use cases, scope, criteria, decisions and rejected scenarios complete and traceable: `Yes`
- Content ready for approval: `Yes`; remaining content blocker: none
- Approval recorded, exact basis recorded, ready for architecture design: `Yes`
