# Design Spec · Round 7 · Chat composer menu helpers to `utils/chat`

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–003, AC-001–004, DEC-001–005). Task autobyteus-100.
- Evidence: investigation-notes.md E1–E7, including the measured move (E4).
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

`components/chat/chatComposerMenus.ts` holds four import-free pure exports. Two composables reach into `components/chat` for them, while components use those composables. So the folders depend on each other at depths 2 and 3, and only this file causes it (E2, E4).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One file renamed (`git mv`, identical content), eight import specifiers changed, one parity test added.
- **architectural_risk: Low.** Behavior is unchanged by construction (E5). The graph effect was measured: −2 pairs, 0 new (E4). No data, contract, build or gate change.
- Route: Small/Low matches the direct rule. Per the standing user rule (DEC-004), the Architecture Reviewer comes first, and the implementation gets an independent code review before merge.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | components/chat/chatComposerMenus.ts | No imports; pure | Valid leaf | — |
| E2 | 2 composables, 5 components, 1 spec | All importers known | Repoint all eight | — |
| E3 | utils/chat, utils/skills/skillTagMenu.ts | Import-free chat leaf; precedent | Home `utils/chat/` | — |
| E4 | evidence/SD-01 | −2 pairs at D2/D3, 0 new, D1 unchanged | Expected graph | None (measured) |
| E6 | specs | All behavior covered except `initialsFor` | Add one parity test | — |
| E7 | chat.md, TEST-CATALOG.md | Name-only references | No doc path change needed | Doc sync may add a path |

## Intended Change

1. `git mv autobyteus-web/components/chat/chatComposerMenus.ts autobyteus-web/utils/chat/chatComposerMenus.ts`, content unchanged.
2. Repoint the importers to `~/utils/chat/chatComposerMenus`: composables/agentInput/useComposerMentionMenu.ts:5, composables/chat/useChatComposerOptions.ts:5, components/chat/ChatTargetMenu.vue:56, ChatWorkspaceMenu.vue:215, components/run-settings/RunMemberRow.vue:190, RunSubjectHeader.vue:36, RunTargetSwitcher.vue:98, and the spec's two references (static import :2 and the dynamic `import()` :37, a literal specifier).
3. Add a parity test for `initialsFor`, for example a `describe('initialsFor', …)` block in chatComposerMenus.spec.ts, with the cases in AC-003. Run the same cases once against the base's module (record the run) to show they describe today's behavior.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `autobyteus-web/utils/chat/chatComposerMenus.ts` | Renamed from components/chat, identical content | REQ-001 |
| 7 importers listed above | Import specifier only | REQ-001 |
| `components/chat/__tests__/composer/chatComposerMenus.spec.ts` | Two specifiers; new `initialsFor` block | REQ-001, REQ-003 |

Not changed: the helpers' code, other composables → components type imports, the depth-1 pair, TEST-CATALOG, rule files. `autobyteus-web/docs/chat.md` names the file only and stays true; delivery's doc sync may add the folder.

## Terminology

No new terms.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | composables → components/chat/chatComposerMenus | composables → utils/chat/chatComposerMenus | DS-001 |
| UC-002 | Refactored | AgentUserInputTextArea / ChatMessageInput → useComposerMentionMenu → filterTargets, initialsFor | Same, helpers from utils | DS-002 |
| UC-003 | Refactored | ChatWorkspaceMenu → filterWorkspaceOptions | Same, from utils | DS-002 |
| UC-004 | Refactored | Run-settings components → initialsFor | Same, from utils | DS-002 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Cause L (a shared helper on the wrong side) in the analysis's terms. The fix puts the helper below both sides, exactly the analysis's first cut, with no new abstraction.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Structural | UC-001 | — | importer | helper module | utils/chat | The dependency direction |
| DS-002 | Primary (UI) | UC-002–004 | — | user input or render | filtered list or initials | the calling component or composable | Unchanged behavior |

## Primary Execution Spine(s)

DS-002: unchanged calls; only the module's location differs.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-002 | The user types `@` or searches a menu; the composable or component asks the pure helpers to filter or to make initials, and renders the result | composer, mention menu, workspace menu, run-settings | the UI owner | helpers (utils leaf) |

## Spine Actors / Main-Line Nodes

useComposerMentionMenu, useChatComposerOptions, ChatTargetMenu, ChatWorkspaceMenu, RunMemberRow, RunSubjectHeader, RunTargetSwitcher.

## Ownership Map

- utils/chat owns pure chat helpers (defaults, last-model preference, and now composer menu helpers). Components and composables own UI state and rendering.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| A leaf for pure chat helpers | `utils/chat`, `utils/skills/skillTagMenu` | W/utils | utils/chat (import-free) | Reuse |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Composer menu helpers | `chatComposerMenus.ts` | Yes | Docs and spec use it | Low | Keep the name |

## Dependency Rules

- utils/chat imports nothing from components, composables, stores or services (REQ-001). Components and composables → utils/chat only.

## Interface Boundary Mapping

- Same four exports; same signatures.

## Interface Boundary Check

- No export added or removed.

## Subsystem / Capability-Area Allocation

autobyteus-web utils/chat.

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None new.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

| File | Responsibility |
| --- | --- |
| `utils/chat/chatComposerMenus.ts` | Composer menu helpers: target option type, initials, target and workspace filtering |

## Applied Patterns

- Pure helpers in a utils leaf (as utils/skills/skillTagMenu.ts).

## Target Subsystem / Folder / File Mapping

components/chat/chatComposerMenus.ts → utils/chat/chatComposerMenus.ts.

## Folder Boundary Check

- utils/chat remains a leaf (E3, E4).

## Derived Layering

components, composables → utils (unchanged rule; one more file follows it).

## Legacy Removal Policy (Mandatory)

- No re-export or shim at the old path. The old file is gone.

## Removal / Decommission Plan (Mandatory)

- The old path is removed by the rename.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export from the old path | Keeps the components path alive; the done-when says no composable imports it from a component |
| Move only the two filters | Composables also need `initialsFor` and the type; the pair would stay |
| A new `shared/` or `common/` folder | Analysis: no generic common folder; utils/chat already fits |
| Move the spec to utils/chat/__tests__ | Changes the catalog folder; the spec covers composer menus including the skill menu (DEC-003) |

## Concrete Examples / Shape Guidance

```ts
// useComposerMentionMenu.ts:5
import { filterTargets, initialsFor, type ChatTargetOption } from '~/utils/chat/chatComposerMenus'
```

## Change / Refactor Sequence

1. `git mv`. 2. Repoint importers. 3. Parity test (also run at base). 4. Gates.

## DESIGN.md Rule 12 Obligations

- Not triggered: no tsconfig, script, codegen or cross-package import change. A web file moves within the web package.

## Key Tradeoffs

- None material.

## Risks

- A missed importer would fail the web typecheck and tests (both run).

## Design Walk (Mandatory)

- `@` in the composer: the mention composable filters with the same function, so the same list in the same order, and keyboard picking is unchanged (runMentions spec).
- Workspace search: same filter (ChatWorkspaceMenu specs).
- Run-settings initials: same function (new parity test; run-settings specs).
- Graph: two pairs gone, none new (E4).

## Guidance For Implementation

- Use `git mv` so the diff shows a pure rename.
- Proofs: AC-001 (`git grep`, `git diff -M --stat`), AC-002 (`pnpm check:module-cycles --ticket`, compared with evidence/SD-01), AC-003 (the named specs; parity test run at HEAD and against the base module, recorded), AC-004 (web and server typechecks).
- No user nodes, no real data, no release.
