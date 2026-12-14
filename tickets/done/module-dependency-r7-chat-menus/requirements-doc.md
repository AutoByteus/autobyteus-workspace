# Round 7 · Chat composer menu helpers move from components to a utils leaf

## Document Status

- Status: **Approved** (SR-001, 2026-12-14). Approved by the Solution Designer within the user's direction (DEC-001); the user is informed.
- Task **autobyteus-100** (part of autobyteus-98). Source: analysis rank 4, first cut (FU-003 of the analysis ticket). Base origin/personal `4d7ac9f562`.
- Evidence: investigation-notes.md E1–E7.

## Problem And Desired Outcome

Two web composables import pure menu helpers from a file under `components/chat/` (E2), while components import those composables. That makes `components/chat` and two composable folders depend on each other at depths 2 and 3 (E4). The helpers have no imports and no Vue (E1), so they belong in a leaf below both, beside the skill menu's helpers (E3).

Desired: the helpers live in `utils/chat/`. Components and composables import them from there, no composable imports them from a component, the two pairs disappear, no pair is added, and behavior is identical.

## Stakeholders, Actors And Outcomes

- Web maintainers: clearer layering (composables no longer reach into components for logic).
- Users: no visible change in the chat composer, target menu, workspace menu or run-settings avatars.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Maintainer follows the web folder dependencies | composables/agentInput and composables/chat import components/chat/chatComposerMenus.ts; pairs with components/chat at D2/D3 (E2, E4) | Helpers in utils/chat; the two pairs removed; none added | Supported Normal Scenario · 98 rank 4; 100 done-when |
| UC-002 | User · Refactored | User types `@` in the composer, filters and picks a target by keyboard | `useComposerMentionMenu` filters with `filterTargets`; initials by `initialsFor` (E2, E6) | Identical menu content, order, keyboard and mentions | Supported Normal Scenario · E6 |
| UC-003 | User · Refactored | User searches the workspace menu | `filterWorkspaceOptions` (E2, E6) | Identical | Supported Normal Scenario · E6 |
| UC-004 | User · Refactored | Run-settings rows, headers and target switcher show initials | `initialsFor` (E2) | Identical | Supported Normal Scenario · E2 |

### Rejected Or Unclear Scenarios

- Removing the depth-1 components ↔ composables pair: other type-only imports keep it (E4). Not this cut.
- The rest of rank 4 (other T/L leaves): later rounds, one at a time.

## Scope Guardrail (Mandatory)

### In Scope

- Move W/components/chat/chatComposerMenus.ts to W/utils/chat/chatComposerMenus.ts verbatim; repoint its 8 importers; one parity test for `initialsFor`.

### Out Of Scope

- Any change to the helpers' code or behavior, other composables → components imports (E-list in the analysis), the depth-1 pair, the spec's location, rule files.

### Non-Goals

- New abstractions, a shared "common" folder, or renaming the helpers.

### Preserved Behavior Boundary

- Menu content and order, keyboard navigation, mentions, workspace filtering, initials: identical.

### Prerequisites

- None.

### Review Authority

- Standing user rule (DEC-004): an independent architecture review before implementation and an independent code review before merge.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | The chat composer menu helpers live in a leaf module under `utils/chat/` that imports nothing from components, composables, stores or services. All their importers (components, the two composables, the spec) use it; no file imports them from `components/`; no copy remains. | E1–E3 · DEC-002 |
| REQ-002 | UC-001 | The autobyteus-98 module-cycle check shows components/chat ↔ composables/agentInput and components/chat ↔ composables/chat removed at depths 2 and 3, and no pair added (including for the run-settings importers). | E4 |
| REQ-003 | UC-002–004 | Behavior is identical: menu content and order, keyboard navigation, mentions, workspace filtering and initials. | E5, E6 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | `git grep "components/chat/chatComposerMenus"` and `git grep "chatComposerMenus" -- autobyteus-web/composables` show no component path. W/utils/chat/chatComposerMenus.ts has no import statements. `git diff -M` reports the move as a rename with identical content. | Source inspection |
| AC-002 | REQ-002 · UC-001 | `pnpm check:module-cycles --ticket` (and strict on the integrated merge): exactly the two pairs removed at D2 and D3, 0 new, no finding. | Graph check, compared with evidence/SD-01 |
| AC-003 | REQ-003 · UC-002–004 | Existing specs pass unchanged: chatComposerMenus.spec.ts (import path only), ChatWorkspaceMenu*.spec.ts, AgentUserInputTextArea.runMentions.spec.ts, ChatComposer.spec.ts, and the run-settings specs. A new parity test pins `initialsFor` (at least: two words → two upper-case initials, more than two words → first two, extra whitespace ignored, one word → one initial, a lower-case name upper-cased, empty or blank name → `AI`). It passes on the moved module, and the same cases pass against the base's module. | Web tests; the parity test also run at the base (recorded) |
| AC-004 | REQ-001–003 | Web typecheck at baseline (0 production errors); server typecheck unchanged; web docs still true (chat.md:196 names the file; update a path if one is shown). | Gates, doc check |

## UI, Interaction, And Experience Requirements

- No visible change (REQ-003).

## Quality And Non-Functional Requirements

- The leaf stays import-free.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None.

## Assumptions

- `~/utils/...` resolves in Nuxt, vitest and the web typecheck like existing utils imports (E3).

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | User, 2026-12-14: "you decide … follow the same approach and do it slowly and steady". The next ranked item is rank 4's first cut. Task autobyteus-100's done-when and constraints are adopted verbatim. No release. | User · Decided |
| DEC-002 | Home `utils/chat/chatComposerMenus.ts`: an existing import-free chat leaf that components, composables and run-settings already import (E3), beside the skill-menu precedent. The whole file moves (the composables need the type and `initialsFor`, not only filtering). The file name is kept so docs and the spec stay recognizable. | Solution Designer · Decided |
| DEC-003 | The spec stays in components/chat/__tests__/composer/ with only its import path changed. It is the composer-menus spec and already tests utils/skills; TEST-CATALOG.md's folder entry stays valid (E7). | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per autobyteus-100: re-fetch before the merge; tell the Project Task Manager the merge commit. | User; Task 100 · Applies |

## Traceability

UC-001 → REQ-001, REQ-002 → AC-001, AC-002; UC-002–004 → REQ-003 → AC-003; all → AC-004.

## Architecture Phase Input

- Leaf home (DEC-002), spec location (DEC-003), measured graph effect (E4).

## Readiness Check

### Content Ready For Approval

- Effect measured (E4), coverage mapped (E6), docs known (E7).

### Approved Basis Ready For Design

- Yes. SR-001.
