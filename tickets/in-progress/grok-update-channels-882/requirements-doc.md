# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package identifier: `grok-update-channels-882`
- Request / ticket: Task autobyteus-882
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-20
- Approved by and reference: `Solution Designer within the direction (user informed)`; the Task was read again on
  2026-12-20 before approval; reference: message to the user in the Solution Designer's conversation, 2026-12-20
- Exact approved requirements baseline: SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: Settings → Agent Runtimes said "Up to date" for Grok 1.x while Grok 2.x existed. The statement was true only
  for Grok's `stable` channel, and the page did not say so. Nothing told the user that a newer Grok is on the `unified`
  channel, or how to get it ([cause](investigation-notes.md#cause)).
- Desired outcome: the page says which channel "Up to date" is about, and when the vendor has a newer Grok on its
  unified channel, says so with the command that switches to it.
- Observable success: with Grok 1.x on `stable`, the row reads "Up to date on the stable channel", and below it names
  the newer version, its channel and `grok update --channel unified`. Nothing switches unless the user runs the command.

## Use Cases

Shared evidence: [investigation notes](investigation-notes.md). All are supported normal scenarios.

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens the page or presses Check again; Grok 1.x on `stable` or `alpha` is the newest of its channel; unified has a newer one | The row states the channel and shows the note | UC-005 | Changed | "Up to date" | "Up to date on the stable channel", and the note with version, channel, command and link |
| UC-002 | User | The same, but the own channel also has an update | Update as today, plus the note | UC-005 | Changed | "Update available (version X)" | The same, and the note. Update still installs the own channel's version |
| UC-003 | User | Grok 2.x on unified (after the user switched) | Plain status | UC-004 | Passing through | "Up to date" or "Update available" | Same as current; no note |
| UC-004 | User | The vendor's own check fails | "Check failed" with its note | - | Passing through | The same | Same as current; no channel, no note from an earlier check |
| UC-005 | System | The own check works, the unified version can't be read | Status right, channel named, no note | Never "Check failed" for this | New | No current supported behavior | As described |
| UC-006 | User | Presses Update on the Grok row | Runs `grok update`; the channel stays | As today | Passing through | The same | Same as current |
| UC-007 | System | Background check, update notification, automatic update | Only the own channel's versions count | - | Passing through | The same | Same as current: another channel never notifies and never updates |
| UC-008 | User | Opens the page of a node that installs its own agent runtimes | Status, Update, Use previous version | - | Passing through | The same | Same as current |
| UC-009 | User | Codex, Claude, Antigravity, DeepSeek Harness rows | As today | As today | Passing through | The same | Same as current |
| UC-010 | User | Opens the page of another node whose user installs Grok there | As UC-001 and UC-002 | UC-005 | Changed | "Up to date" | The note says to run the command on that node's computer |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Claude on its `stable` channel gets such a note | Not a defect | That channel applies only to a user who set it; Claude's default is the newest | Investigation, "The same defect in the other runtimes?" |
| `enterprise` or another channel gets the note | Not supported | Such a channel is chosen by an organization. The row still names it | Vendor docs: an organization needs its admin first |

## Scope Guardrail

### Out Of Scope

- Any channel switch by AutoByteus: no button, no automatic switch, no change to Grok's settings.
- Grok 2.x on nodes that install their own runtimes (FU-001), and live agent runs on Grok 2.x (FU-002).
- Announcing another channel's version in notifications.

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
| REQ-002 | When Grok is on `stable` or `alpha` and the vendor's unified channel has a newer version than the newest of the own channel, the row shows that version, its channel, the exact command that switches and a link to the vendor's page | UC-001, 002, 010 | Must | Users must know how to reach a supported newer channel | The public version file answers without an account (`Reproduced`) | Task; DEC-002 |
| REQ-003 | A failure to read the other channel's version changes nothing else on the row: no note, status as the own check says | UC-005 | Must | A second source must not break the first | - | Task ("unavailable/error cases") |
| REQ-004 | AutoByteus never switches a channel. Update, automatic updates and notifications keep following the own channel | UC-006, 007 | Must | Deliberate choices stay | - | Task |
| REQ-005 | Other runtimes' rows, and nodes that install their own runtimes, stay as they are | UC-008, 009 | Must | Scope | - | Task |
| REQ-006 | The new texts exist in English and Chinese, and the documents explain the channel, the note and the switch, including that the switch needs a signed-in account | UC-001, 002, 010 | Must | Project convention | - | Task ("explain cause") |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | Grok check answers channel `stable`, newest = installed; unified newer | "Up to date on the stable channel"; the note with the version, `unified`, the command and the link | - | Server unit and GraphQL E2E with the scripted CLI; page test; once with a real Grok 1.x in an isolated home, before and after the fix |
| AC-002 | REQ-002, 004 | UC-002, 006 | The own channel is newer too | "Update available (version X)" with X of the own channel, Update offered, and the note | Update runs exactly `grok update` | Server and page tests |
| AC-003 | REQ-001 | UC-003 | The check names no channel (Grok 2.x) | "Up to date"; no note; the unified version is not asked for | - | Server unit; once with a real Grok 2.x in an isolated home |
| AC-004 | REQ-003 | UC-005 | The unified source answers an error, times out or gives no version | "Up to date on the stable channel", no note | Never "Check failed" | Server unit and E2E |
| AC-005 | REQ-003 | UC-004 | The own check fails after a check that showed the note | "Check failed"; channel and note are gone | Check again brings both back when it works | Server unit or E2E |
| AC-006 | REQ-002 | UC-001 | Unified is not newer than the own channel's newest; or the channel is neither `stable` nor `alpha` | Channel named, no note | - | Server unit |
| AC-007 | REQ-004 | UC-007 | A background check sees a newer unified version | No notification, no automatic update; the row still shows the note afterwards | - | Server unit |
| AC-008 | REQ-005 | UC-008, 009 | Other runtimes; a node that installs its own runtimes | "Up to date", no channel, no note | - | Existing tests plus one assertion |
| AC-009 | REQ-002, 006 | UC-010 | A window on another node | The note tells the user to run the command on that node's computer | - | Page test |
| AC-010 | REQ-006 | UC-001 | Chinese | The status and the note are in Chinese; the command is unchanged | - | Page test, localization check |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`; no separate UI/UX supplement: two texts in an existing row, in its existing style (DEC-003).
- Texts (normative):

| Where | English | Chinese |
| --- | --- | --- |
| Status, channel known | Up to date on the {{channel}} channel | 已是 {{channel}} 渠道的最新版本 |
| Note | Version {{version}} is on the {{channel}} channel. To switch, run this in a terminal: | 版本 {{version}} 在 {{channel}} 渠道上提供。如需切换，请在终端中运行： |
| Note, another node | Version {{version}} is on the {{channel}} channel. To switch, run this in a terminal on that node's computer: | 版本 {{version}} 在 {{channel}} 渠道上提供。如需切换，请在该节点的计算机终端中运行： |
| Command, monospace, selectable | `grok update --channel unified` | the same |
| Link, opens in the browser | About this version | 了解此版本 |

- The note is secondary grey text under the status. It is information, not a warning: no amber, no button.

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
| `https://docs.grok.com/build/whats-new` | The vendor's page on the switch, sign-in, organizations and the way back | Read 2026-12-20 | - |

## Supplemental Artifacts

See the [inventory](investigation-notes.md#supplemental-artifacts).

## Assumptions

None.

## Decisions

| Decision ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Compare Grok with the newest of all channels and say "Update available"? | No. Pressing Update could not install it without switching the channel, and 2.x is a different product line with account conditions. So the status stays about the own channel and names it | Solution Designer | Decided |
| DEC-002 | Which other channel is worth a note? | Only `unified`: the vendor gives it to every new install, so staying on `stable` is not something an older user chose. `alpha` is for testers. This rule also keeps Claude's chosen `stable` out | Solution Designer | Decided |
| DEC-003 | A Switch button, or the command? | The command. The switch depends on the account and the organization, replaces the program with another build, and the vendor's way is its own command. This is the page's existing pattern for things done in a terminal. A button can be added later if wanted | Solution Designer | Decided |
| DEC-004 | Hide the note for a user who went back to 1.x on purpose? | No. It only informs, and only on this page. Reading the vendor's private settings to hide it adds a dependency for little | Solution Designer | Decided |

## Traceability

REQ-001 → AC-001, 003, 004 · REQ-002 → AC-001, 002, 006, 009 · REQ-003 → AC-004, 005 · REQ-004 → AC-002, 007 ·
REQ-005 → AC-008 · REQ-006 → AC-009, 010 and the documents

## Readiness Check

- Use cases, scope, criteria, decisions and rejected scenarios complete and traceable: `Yes`
- Content ready for approval: `Yes`; remaining content blocker: none
- Approval recorded, exact basis recorded, ready for architecture design: `Yes`
