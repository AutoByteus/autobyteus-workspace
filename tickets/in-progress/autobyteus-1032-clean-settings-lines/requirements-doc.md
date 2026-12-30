# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (evidence decision DEC-007; requirements unchanged since SR-001)
- Package identifier: `autobyteus-1032-clean-settings-lines`
- Request / ticket: autobyteus-1032, "Clean model settings lines"
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-30
- Approved by and reference: `Solution Designer within the direction (user informed)`; my message in this conversation of 2026-12-30 listing the decisions DEC-001 to DEC-006
- Exact approved baseline: this document at SR-001
- Behavior-defining supplements: none
- Release: not part of this Task

## Problem And Desired Outcome

- Problem: a member's settings line starts with "Customized", an internal fact, and a Codex model's name carries "(default reasoning: medium)", which contradicts "Thinking: High" beside it.
- The user's words (2026-12-30): "I just want to see what models are currently configured. I don't need to see the words customized, even though it's customized internally, right? But from the UI perspective, it's not clean."
- He confirmed while this was written (2026-12-30): "it's even distracting because for me I just want to see okay what is my current setting"; he expects a simple UI simplification.
- Desired outcome: every settings line shows only what is configured: model, runtime, thinking (and what it already shows besides: workspace, other model settings, tool approval, launch source).
- Success: AC-001 to AC-008.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens Team settings on the phone | Reads each member's line | None new | Changed | "Customized · GPT-6.3-Astra (default reasoning: medium) · Codex App Server · Thinking: High" (`MobileTeamMemberRow.vue:17-18`, the user's screenshots) | "GPT-6.3-Astra · Codex App Server · Thinking: High" | Supported Normal Scenario; user's screenshots |
| UC-002 | User | Opens a saved or running Team's settings on the desktop | Reads each member's line | "Stopping…" stays | Changed | Same words (`RunMemberRow.vue:46-53`) | Without "Customized" | Supported Normal Scenario |
| UC-003 | User | Opens Member settings from a Team New chat or the Org launch page, a saved Org's or a delegated copy's rows, or an application's Configure | Reads each member's and placed team's line | "Choose a model" and the notes stay | Changed | "Customized" or "{n} customized" in blue, then a line without Thinking (`RunMemberRow.vue:54-59,257-267`) | No such word or count; the line also shows "Thinking: {level}" when thinking is on | Supported Normal Scenario |
| UC-004 | User | Looks at the members line under a Team New chat or the Org card | Sees whether all members use the settings shown above | None | Changed | "● 2 of 5 customized · Edit · Reset" (`RunMembersLine.vue:5-16`) | "● Not all members use these settings · Edit · Reset" | Supported Normal Scenario |
| UC-005 | User | Sees or chooses a Codex model anywhere (menu, message box, settings card, notices, an application's header) | Reads the model's name | None | Changed | Name with "(default reasoning: X)" (`codex-app-server-model-normalizer.ts:85-86,139`) | The name Codex reports, e.g. "GPT-6.3-Astra"; the Thinking control shows the level | Supported Normal Scenario |
| UC-006 | User | Changes a member, resets one setting, a row or all rows | The member changes, or follows its parent again | As today | Passing through | Reset controls appear only for members with own settings (`RunMemberRow.vue:98-108`, `RunMembersSection.vue:8-16`) | Same as current | Supported Normal Scenario |
| UC-007 | User | Reads a Claude model's name on these lines | Sees the exact model ID | None | Passing through | "claude-opus-5-6" (`modelSelectionLabel.ts`, Claude branch) | Same as current (DEC-005) | Approved by the user 2026-09-24, `tickets/done/claude-sdk-canonical-model-ids/requirements-doc.md` REQ-002, REQ-005 |
| UC-008 | Contract | An agent lists runtimes and models with their settings | Reads a model's name and its settings | None | Passing through | The default effort is the setting's own `default` (`model-config-schema-validation.ts:63-71`) | Same; only `name` loses the note | Tool answer |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A newer app reads the name from an older node, which still adds the note | Technically possible | `DESIGN.md` rule 9: no compatibility between versions | `DESIGN.md` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005, in English and Chinese.

### Out Of Scope

- How a member's own settings are computed, stored, followed or reset.
- The names of Claude models and of every runtime other than Codex.
- The buttons "Customize members" and the row's accessible name "Customize {name}": they name an action, not a state (DEC-006).
- Text already saved in conversations or by applications.
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`), and any release.

### Non-Goals

None.

### Preserved Behavior Boundary

UC-006 to UC-008; REQ-005, REQ-006. The blue colour of an unsaved change on a saved Team's line stays.

### Prerequisites

None.

### Review Authority

- A blocking finding cites a requirement, acceptance criterion or use case above. New behavior is a `Requirement Gap`. Adjacent concerns are follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | No settings line on phone or desktop shows "Customized" / "已自定义" or a count of customized members. | UC-001 to UC-004 | Must | The user's request | N/A | User |
| REQ-002 | Every member and placed-team line that shows a model shows model, runtime and, when thinking is on, "Thinking: {level}", for every place that uses the row. The line wraps rather than cutting this off. | UC-001 to UC-003 | Must | Without the word, a member that differs only in thinking must still read differently | N/A; the phone and saved-Team lines already do it | User's "what is configured"; DEC-002 |
| REQ-003 | When at least one member has own settings, the members line reads "Not all members use these settings" / "并非所有成员都使用这些设置", followed by Edit and Reset. With none it stays "All {n} members use these settings · Customize members". | UC-004 | Must | The user still learns before sending that the settings above do not hold for everyone | N/A | DEC-003 |
| REQ-004 | A Codex model's name is the name Codex reports, without "(default reasoning: X)", wherever the name is shown. | UC-005 | Must | It contradicts the chosen level | N/A | Project Task Manager's suggestion; DEC-004 |
| REQ-005 | Changing and resetting members works as before, with the same controls shown in the same cases. | UC-006 | Must | Only the wording goes | N/A | Task |
| REQ-006 | Claude model names stay exact IDs; the default effort stays available in the Thinking control and in the tool answer's settings. | UC-007, UC-008 | Must | Earlier approval | N/A | DEC-005 |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002, 004 | UC-001 | Phone (about 390 px), Team settings, Codex member that differs from the Team | "{Codex name} · Codex App Server · Thinking: High" | A member equal to the Team reads the same way | Component test; phone bundle in the running UI |
| AC-002 | REQ-001, 002, 004 | UC-002 | Desktop, the same saved Team | Same line, then the approval | Unsaved change stays blue | Component test; running UI |
| AC-003 | REQ-001, 002 | UC-003 | Team New chat, Member settings, one member changed only in Thinking | Its closed row shows its own level, other rows theirs; no "Customized"; Reset is offered on that row only | Thinking off or not available: no Thinking part | Component test; running UI |
| AC-004 | REQ-001 | UC-003 | Org launch page: a placed team whose member has own settings, closed | No count; opened, the member's line shows its own model | Placed team with own workspace: its workspace shows | Running UI or component test |
| AC-005 | REQ-003 | UC-004 | One of several members has own settings | "Not all members use these settings · Edit · Reset"; Reset returns to "All {n} members use these settings · Customize members" | All members have own settings: same text | Component test; running UI |
| AC-006 | REQ-004, 006 | UC-005 | Codex model menu, message box, settings card | Name without the note; Thinking shows the default level when nothing is chosen | Codex reports no display name: its model ID | Server unit test; running UI |
| AC-007 | REQ-001, 003 | UC-001 to UC-004 | App in Chinese | Same outcomes, no "已自定义" on a line | — | Running UI or localization test |
| AC-008 | REQ-005, 006 | UC-006, UC-007 | Reset one setting, a row, all; a Claude member | Works as before; "claude-opus-5-6"-style ID stays | — | Existing tests |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`. No Product Design package: wording removal within existing rows.
- Normative: the texts in REQ-001 to REQ-003, order model · runtime · thinking · other model settings · approval · launch source (a placed team starts with its workspace).
- Illustrative: model names and levels.

## Quality And Non-Functional Requirements

N/A.

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. Names are read from the runtime's model list; selections are stored by model ID.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Codex app-server model list | `displayName`, `defaultReasoningEffort` | `codex-app-server-model-normalizer.ts:119-139` | None new |

## Supplemental Artifacts

None. The user's two screenshots are the Task's context files 2.jpg and 4.jpg.

## Assumptions

None.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Also remove "{n} customized" on a closed placed team? | It is the same word | Keep, reword, remove | Remove: opening the team shows each member's own line | Solution Designer | Decided |
| DEC-002 | Desktop rows outside a saved Team show no Thinking | A thinking-only difference would become invisible | Leave; show it | Show it, as the phone and saved Team already do; he asked to see what is configured | Solution Designer | Decided |
| DEC-003 | What replaces "2 of 5 customized"? | The line shows no models, so dropping the text would hide that members differ | Nothing; other words | "Not all members use these settings": true for one or all members, no count, the counterpart of "All {n} members use these settings". No information is lost, so no question to the user | Solution Designer | Decided |
| DEC-004 | Remove the Codex note only on lines, or at its source? | The menu would keep it otherwise | Strip in the web; stop adding it in the server | At the source: one owner builds the name; the Thinking control and the settings' `default` carry the level | Solution Designer | Decided |
| DEC-005 | Show "Opus 5.6" instead of `claude-opus-5-6`? | Raised by the Project Task Manager | The user approved exact IDs on 2026-09-24 so that he can tell which model runs | Keep; no change, so no question; he is told | Solution Designer | Decided |
| DEC-006 | Rename the "Customize members" button? | It holds a form of the word | Keep; rename | Keep: it names what the button does, and he objected to the state label | Solution Designer | Decided |
| DEC-007 | Evidence decision for AC-001 to AC-008: heavy builds and probes while the load is 26 to 57 | The running-UI proof is still missing | Wait for the load; another host; accept without; run now | Run now on this Mac. The user's standing word (2026-12-12, 2026-12-13, 2026-12-15) is that no agent pauses because the Mac is busy; the load is recorded, not waited for. One heavy run at a time, capped workers, one browser at a time. Nothing is accepted as untested | Solution Designer, applying the user's standing word | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 to UC-004 | AC-001 to AC-005, AC-007 |
| REQ-002 | UC-001 to UC-003 | AC-001 to AC-003 |
| REQ-003 | UC-004 | AC-005, AC-007 |
| REQ-004 | UC-005 | AC-001, AC-002, AC-006 |
| REQ-005 | UC-006 | AC-003, AC-005, AC-008 |
| REQ-006 | UC-007, UC-008 | AC-006, AC-008 |

## Readiness Check

- Content ready for approval: `Yes`. Approval recorded: `Yes`. Ready for architecture design: `Yes`. Remaining blocker: none.
