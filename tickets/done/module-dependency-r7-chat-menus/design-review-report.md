# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/module-dependency-r7-chat-menus/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/module-dependency-r7-chat-menus/investigation-notes.md` (E1–E7)
- Upstream Solution Revision Record: `tickets/in-progress/module-dependency-r7-chat-menus/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/module-dependency-r7-chat-menus/design-spec.md` (SR-002, commit `8894d313ab`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `evidence/SD-01-move-experiment-cycle-check.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/module-dependency-r7-chat-menus/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-100 (Task 98 Round 7), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `4d7ac9f562`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus`, HEAD `8894d313ab` (ticket documents only);
  - W = `autobyteus-web`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one verbatim rename, eight specifier changes and one parity test. There is no data, contract, build or gate change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the helpers live in an import-free leaf under `utils/chat/`, every importer uses it, and no copy or shim remains.
  - REQ-002: `components/chat ↔ composables/agentInput` and `↔ composables/chat` are removed at D2 and D3, with 0 new pairs.
  - REQ-003: behavior is identical.
- Relevant existing behavior confirmed:
  - `W/components/chat/chatComposerMenus.ts` (23 lines) has no imports and exports `ChatTargetOption`, `initialsFor`, `filterTargets` and `filterWorkspaceOptions`: pure functions, no Vue (E1).
  - `git grep chatComposerMenus` in W finds exactly the eight specifiers E2 lists:
    - the two composables, `useComposerMentionMenu.ts:5` and `useChatComposerOptions.ts:5`;
    - `ChatTargetMenu.vue:56`, `ChatWorkspaceMenu.vue:215`;
    - the three `run-settings` files;
    - the spec `:2` and `:37` (dynamic).
  - The only other references are the two `docs/chat.md` mentions (E7). There is no `vi.mock` of the path and no component-style use of the name.
  - `W/utils/chat/` holds `chatDefaults.ts` and `chatLastModelPreference.ts`, and its sources import nothing outside the folder (E3).
- Scope guardrail confirmed: in scope are the rename, the specifiers and the parity test. The helpers' code, other composable → component type imports, the D1 pair and rule files are out of scope.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (E2, E4) | Pass (DS-001) | Confirmed | None |
| UC-002 | Refactored | Pass | Pass (E6: runMentions spec) | Pass (DS-002) | Confirmed | None |
| UC-003 | Refactored | Pass | Pass (E6: ChatWorkspaceMenu specs) | Pass | Confirmed | None |
| UC-004 | Refactored | Pass | Pass (E6 gap closed by the new `initialsFor` parity test, also run at base) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-move-experiment-cycle-check.log` | Pass | Pass (E4) | Pass (base, candidate, tool hash and parser versions recorded) | Pass. My own `--ticket` run at `8894d313ab` reproduces its base side exactly: web 21/72/11, 169/978/72, 212/1228/81; totals 94/231/265. | Pass (evidence) | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec "Task Design Health Assessment" | None |
| Root cause explicit | Pass | Cause L: a pure helper placed in the component folder, so composables reach up into components | None |
| Decision explicit | Pass | Move it below both sides | None |
| Decision supported | Pass | E1, E3, E4 | None |

## Data Contract Verdict

`N/A`. No stored or exchanged data.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 (importer → helper module; the dependency direction) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 (user input or render → filter or initials → UI) | Pass | Pass | N/A | Pass | Pass (the UI owner calls the pure helpers) | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `utils/chat/chatComposerMenus.ts` | Pass | Pass (no internals; four exports) | Pass. No shim at the old path, so no second entry. | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A home for pure chat helpers below components and composables | Pass | Pass (reuse `utils/chat/`) | N/A | Pass | `components/chat`, `components/run-settings`, `composables/chat`, stores and services already import it. Pure UI logic already lives at the same layer in `utils/skills/skillTagMenu.ts`. |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Composer menu helpers | one file, moved whole | One owner, `utils/chat` | Pass. The composables need `initialsFor` and the type as well as the filters (`useChatComposerOptions.ts:5` uses only `initialsFor` and the type), so a partial move would keep the pair. | None |
| UI state and rendering | components and composables | Separate (unchanged) | Pass | None |

## Dependency Graph Verdict

Module graph of the current code: `node scripts/module-cycles/check.mjs --ticket` at `8894d313ab`, which I ran myself after `corepack pnpm install --frozen-lockfile --ignore-scripts`. Web: D1 21/72/11, D2 169/978/72, D3 212/1228/81; totals 94/231/265; 0 new; exit 0. This equals the base side of SD-01.

For the change, SD-01 measured the actual move in a throwaway worktree, with the same tool hash and parsers. D2 changes 72 → 70 and D3 81 → 79. The removed pairs are exactly `components/chat ↔ composables/agentInput` and `components/chat ↔ composables/chat`, at both depths, with 0 new. The `run-settings` importers gain no pair: `utils/chat` already had them as importers, and it imports nothing back.

I accept the measured candidate as the design's graph evidence. It is also forced by structure: the moved file imports nothing, so it can close no cycle, and the edges it receives all point into a folder that imports none of its importers. Implementation re-measures it (AC-002).

The planned graph is explicit: `Pass`. "utils/chat imports nothing from components, composables, stores or services; components and composables → utils/chat only."

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (removes two at D2/D3) | SD-01; my baseline run | Cause L: the helper was on the component side; it moves to the shared leaf | Pass |
| Back-edge against a spine | No (removes the composable → component edges) | E2 | Same | Pass |
| Shared/lower depending on higher | No | `utils/chat` stays import-free outside itself | — | Pass |
| Boundary bypass | No | No shim | — | Pass |
| Hidden dependency | No | Static imports | — | Pass |
| Unused or missing edge | No | All eight importers repointed | — | Pass |

The import claim "import-free leaf" was checked with the source and grep: `Pass`. The D1 `components ↔ composables` pair stays because of other type-only imports, as the design says; that is out of scope (rank 4's later cuts).

Rule 12: not triggered. There is no tsconfig, script, codegen or cross-package import change, and the `~/utils/...` alias already serves those importers. `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| The four exports, unchanged | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `W/utils/chat` | Pass | Reuse | Pass | Pass | DEC-002 holds. It is an existing import-free chat leaf that the importers already depend on. No new generic `common/` folder. |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A` (the type moves unchanged). Principle 9: `Pass`. The name `chatComposerMenus.ts` is kept, so the docs and spec stay recognizable.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `W/utils/chat/chatComposerMenus.ts` | Pass | Pass | N/A | Pass | See Residual Risks for a naming suggestion, which is not a finding. |
| `components/chat/__tests__/composer/chatComposerMenus.spec.ts` (kept in place, DEC-003) | Pass | Pass, deviation recorded and the reason holds | N/A | Pass | It already tests a utils module (`utils/skills/skillTagMenu.ts`) as the composer-menus spec, and TEST-CATALOG lists its folder. `W/utils/chat/__tests__/` exists, so moving it would also be possible. That is a preference only. |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Mixed/Over-split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `components/chat/chatComposerMenus.ts` → `utils/chat/chatComposerMenus.ts` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The old path | Pass | Pass | Pass | Pass | Removed by the rename. A re-export was rejected with its reason. |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The old import path | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| `git mv`, then repoint, then the parity test (run at HEAD and against the base module), then gates | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Repointed import | Yes | Pass | Pass (re-export; partial move; `common/`; moving the spec) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **UC-002:** `@` reaches `useComposerMentionMenu`, which calls `filterTargets` and `initialsFor` from the leaf. The code is identical, so the list, its order and keyboard handling are unchanged (runMentions spec).
- **UC-003:** `ChatWorkspaceMenu` calls `filterWorkspaceOptions` (workspace-menu specs).
- **UC-004:** the run-settings rows call `initialsFor`. The new parity cases (two words, more than two, extra whitespace, one word, lower-case, empty or blank → `AI`) match the source line exactly: `split(/\s+/).filter(Boolean).slice(0,2)…upper… || 'AI'`.
- **Graph:** two pairs gone, none new.
- **Missed importer:** one would fail the web typecheck and tests, both of which run.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (no data) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`. An independent code review is required before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **Naming suggestion (not a finding).** `initialsFor` also serves avatars in `run-settings` (three files), which are not composer menus. Moving the file verbatim with its name is right for this cut, as DEC-002 says. A later round could consider whether avatar initials deserve their own name. This is not a follow-up unless the team wants it.
- **Side effect (harmless).** Nuxt scans `components/` for components, and the config comment notes that it picked up `.ts` files under `__tests__`. If it had registered `components/chat/chatComposerMenus.ts` as a component, the move removes that phantom registration. No template or code uses such a component (grep), so nothing observable changes.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - DEC-002 (the `utils/chat` leaf, whole file, same name) is sound.
  - DEC-003 (the spec stays) is a recorded choice whose reason holds.
  - The SD-01 measurement is consistent with my baseline run.
