# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction, user informed 2026-12-30 (he then confirmed the direction in his own words)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (same folder)
- Authorities read (2026-12-30): `design-principles.md`; the project's `DESIGN.md`
- Conflicts or discrepancies: none

## Current-State Read

Three components print the word (`MobileTeamMemberRow.vue:17`, `RunMemberRow.vue:49,55-57`, `RunMembersLine.vue:7`). One presentation owner, `useRunSettingsPresentation.settingSummary`, already builds "model · runtime · Thinking · other settings"; `RunMemberRow` uses it for a saved Team's rows and builds its own line without Thinking for all others (`:257-267`). The Codex note is added once, in the server's `toReasoningDisplayLabel`.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. Three web components, one parent of the phone row, two message catalogs, one server function; no new file.
- Architectural risk: `Low`. No contract shape, stored data, security, concurrency or ownership change. The Codex model's `name` text changes; every reader passes it on as text (investigation notes, "Readers of the server's `display_name`").
- Escalation trigger: a reader that parses the note, or a reset or follow rule that must change.

## Intended Change

Remove the word and counts, use the one existing summary for every row, and stop adding the note to Codex names.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005; the files marked `Modify` below.
- Derived consumers: readers of the Codex name show it as it is; no change.
- Deliberately left alone: how own settings are computed (`utils/runSettings/runMemberTree.ts`), `data-customized`, Reset controls, `RunSettingsCard.vue`, `modelSelectionLabel.ts`, "Customize members", `runSettings.members.toggleAria`; `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
- Follow-ups: `None`.

## Terminology

No new domain word.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `MobileRunSettings` → `MobileTeamMemberRow` → word + `settingSummary` | Same without the word | DS-001 |
| UC-002 | Changed | `ExistingRunSettings` → `RunMembersSection` → `RunMemberRow` (`teamScope`) | Same without the word | DS-001 |
| UC-003 | Changed | New chat, Org launch, saved Org, copies, application → `RunMemberRow` (else) → word or count + local `summary` | `summary` uses `settingSummary`; no word, no count | DS-001 |
| UC-004 | Changed | `ChatNewSurface` / `OrgLaunchPage` → `RunMembersLine` | New text | DS-001 |
| UC-005 | Changed | Codex `model/list` → normalizer adds the note → catalog → web label | Normalizer passes the reported name | DS-002 |
| UC-006 | Passing through | `customized` → Reset controls → draft stores | Same | DS-001 |
| UC-007 | Passing through | Claude catalog → canonical ID label | Same | DS-002 |
| UC-008 | Passing through | Normalizer's schema → `modelSettingsView` | Same | DS-002 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (wording)
- Current design issue found: `Yes`, small: two builders of one summary line, which is why one of them lacks Thinking.
- Structural triggers: Derived data (the same line built in two places) → one owner, `settingSummary`. Persisted data, contract shape, new interface: ruled out, none changes.
- Deliberate deviations: `None`
- Root cause classification: `Duplicated Policy Or Coordination`
- Refactor needed now: `Yes`, limited to `RunMemberRow`'s `summary` using `settingSummary`.
- Evidence: `RunMemberRow.vue:257-267` against `useRunSettingsPresentation.ts:52-59`.

## Data Contract

`Not Affected`. No field is added, removed or given a new meaning; `display_name` stays the model's display name.

## Persisted Data / State Transition Decision

`Not Affected`. Selections store the model ID; names are read live.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 to UC-004, UC-006 | - | The user opens settings | The line on screen | `useRunSettingsPresentation` (words), the row components (layout) | The wording |
| DS-002 | Primary | UC-005, UC-007, UC-008 | - | A model list is read | The model's name on screen or in the tool answer | Codex normalizer (name and default) | The note's source |

- DS-001: `Settings surface -> member tree -> row component -> settingSummary -> line`
- DS-002: `Codex app-server -> normalizer -> model catalog -> web catalog label -> line, menu, message box`

**Area:** the files in the mapping below.

## Ownership Map

```text
useRunSettingsPresentation (existing, unchanged)
- Decides: the words and order of a selection's line. Used by: DS-001. Holds, creates, starts, publishes: none.
RunMemberRow (existing, modified)
- Now: decides a second model/runtime/options line and the word. After: adds only workspace, approval and launch source around settingSummary.
- Does not own: what counts as an own setting (runMemberTree).
Codex normalizer (existing, modified)
- Now: name plus note, and the default in the schema. After: the reported name; the default only in the schema.
```

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | A selection's line | `useRunSettingsPresentation.ts:52`, `RunMemberRow.vue:257` | One owner | `settingSummary` | `summary` calls it |
| 1 | The default effort | Normalizer name `:85`, schema `:52` | One owner | The schema | The note goes |
| 2 | — | — | Nothing new | — | — |

## Existing Capability Reuse, Boundaries, Dependencies, Interfaces

Reuse of `settingSummary`; no new helper, interface, dependency edge or lookup. Rows never build model, runtime or thinking text themselves.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `autobyteus-web/components/mobile/views/MobileTeamMemberRow.vue` | Modify | Remove the word's span and the `customized` prop field |
| `autobyteus-web/components/mobile/views/MobileRunSettings.vue` | Modify | Remove `customized` from `memberRows` and the then unused `parent` |
| `autobyteus-web/components/run-settings/RunMemberRow.vue` | Modify | Remove the word, the count and its separator in both branches, `childCustomizedCount` and its import. `summary`: workspace, `settingSummary(values)` when a model is set, approval, source. The summary wraps (`min-w-0 break-words`) like the saved Team's. Load the model list for every shown row's runtime, not only `teamScope`. Keep `customized` for `data-customized` and Reset |
| `autobyteus-web/components/run-settings/RunMembersLine.vue` | Modify | `runSettings.chat.notAllMembers`, no params; `customizedCount` still selects the branch |
| `autobyteus-web/localization/messages/{en,zh-CN}/runSettings.ts` | Modify | Add `runSettings.chat.notAllMembers`; remove `runSettings.chat.customizedMembers`, `runSettings.members.customizedLabel`, `runSettings.members.customizedCount` |
| `autobyteus-web/localization/messages/{en,zh-CN}/workspace.ts` | Modify | Remove the two dead `TeamScopeConfigEditor` keys |
| `autobyteus-server-ts/src/agent-execution/backends/codex/codex-app-server-model-normalizer.ts` | Modify | `display_name: displayName`; remove `toReasoningDisplayLabel` |
| `autobyteus-web/utils/runSettings/runMemberTree.ts` | Modify | Only the comment above `countCustomizedMembers` that quotes "n of N customized" |
| `autobyteus-web/docs/agent_orgs.md`, `autobyteus-web/docs/applications.md` | Modify | The members line and the row's description |
| `autobyteus-web/components/run-settings/{useRunSettingsPresentation.ts,RunMembersSection.vue,RunSettingsCard.vue,TeamChangeDetails.vue}`, `autobyteus-web/utils/modelSelectionLabel.ts` | Keep | On the spines, unchanged |
| Tests listed in the investigation notes | Modify | See Guidance |

## Legacy Removal Policy (Mandatory)

Clean cut. Compatibility paths kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By |
| --- | --- | --- |
| Three message keys, the word and count markup | REQ-001 | `runSettings.chat.notAllMembers` for the members line; nothing on rows |
| `RunMemberRow`'s own model/runtime/options text | Duplicate | `settingSummary` |
| `toReasoningDisplayLabel` | REQ-004 | The schema's default |
| Phone row's `customized` field | Only fed the word | Nothing |
| `TeamScopeConfigEditor.customized`, `.inherited` | Dead: no reference besides the catalogs | Nothing |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean Cut |
| --- | --- | --- | --- |
| Strip the note in the web for older nodes | An older node still adds it | Rejected | `DESIGN.md` rule 9 |

## Concrete Examples

| Place | Before | After |
| --- | --- | --- |
| Phone row | Customized · GPT-6.3-Astra (default reasoning: medium) · Codex App Server · Thinking: High | GPT-6.3-Astra · Codex App Server · Thinking: High |
| New chat member row | Customized · claude-sonnet-5-6 · Claude Agent SDK · Auto-approve | claude-sonnet-5-6 · Claude Agent SDK · Thinking: Xhigh · Auto-approve |
| Members line | ● 2 of 5 customized · Edit · Reset | ● Not all members use these settings · Edit · Reset |
| Members line, Chinese | ● 5 名中已自定义 2 名 · 编辑 · 重置 | ● 并非所有成员都使用这些设置 · 编辑 · 重置 |

## Change Sequence

One commit is enough: server name, web rows and texts, tests, docs.

## Key Tradeoffs

A closed placed team no longer hints that a member inside differs; opening it shows each member's own line (DEC-001).

## Risks

Longer lines can take two lines on the desktop. Accepted: they show the current setting in full.

## Design Walk (Mandatory)

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, UC-002 | Pass | — |
| UC-003, member differs only in Thinking | Fixed | The old line had no Thinking; `summary` now uses `settingSummary` |
| UC-003, closed row on a runtime whose list is not loaded | Fixed | The list is loaded for every shown row |
| UC-003, no model yet; thinking off | Pass | "Choose a model" stays; no Thinking part, as on the phone |
| UC-004, one or all members differ | Pass | One text is true for both |
| UC-005, no level chosen | Pass | The Thinking control shows the schema's default |
| UC-006 to UC-008 | Pass | Their code is unchanged |
| Overlaps, dependencies, inventory | Pass | No new edge; every removal has its row |

## Guidance For Implementation

- Reproduction to start from: `None`; the texts above are the target.
- Tests: update those listed in the investigation notes. `fresh-run-auto-approval-probe.mjs:431-442` counts by the word; use `data-customized="true"` and the new line text. Add: a thinking-only member's closed row, the members line in both states, the phone row without the word, and the normalizer's `display_name` with a default effort.
- Checks: per `TESTING.md` (test catalog groups `run-settings`, `codex-runtime` and those the search finds; localization guards; both typechecks). API/E2E checks the running UI at desktop and phone width, in English and Chinese.
