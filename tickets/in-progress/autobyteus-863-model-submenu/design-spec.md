# Design Spec — autobyteus-863

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` SR-001, approved by the Solution Designer within the direction, user informed (the Solution Designer's autobyteus-863 result message, 2026-12-16). SR-002 adds REQ-005 (release), approved by the user on 2026-12-16; the design is unchanged by it (see Change Scope).
- Behavior-defining supplements and their approval references: autobyteus-729 Product UI/UX spec DC-08, VIS-017, VIS-018 (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`, e068727a; approved 2026-12-15 in the founder's name)
- User approval of the design, when the direction requires it: `Not required`
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-863-model-submenu/tickets/in-progress/autobyteus-863-model-submenu/investigation-notes.md`
- Authorities read (2026-12-16): `references/design-principles.md`; `DESIGN.md` (repository root); `references/project-documents.md`; `TESTING.md` (test layers, browser probes); `autobyteus-web/AGENTS.md`. Design examples: not needed for a one-binding change.
- Project design-principle conflicts or discrepancies: None

## Current-State Read

The Agent/Team Configuration panel (`components/workspace/config/RunConfigPanel.vue:17`) renders `ExistingRunConfigEditor`, then `run-settings/ExistingRunSettings.vue`. That shows the selected member in `RunSubjectCard.vue:23-33` or the root in `RunSettingsCard` (`ExistingRunSettings.vue` "existing-run-root-card"). Both render `RunSettingsCard.vue`, whose model row passes `:drill-in="nested || !!catalog"` to `ChatModelMenu` (`RunSettingsCard.vue:59`). A subject or root card is neither nested nor given a catalog, so the menu uses its side flyout. `ChatModelMenu.openSubmenu` (`ChatModelMenu.vue:388-…`) puts the flyout on the left when the right side lacks 290px before the nearest scrolling ancestor, without checking the left. The flyout is an absolutely positioned child of the menu (`ChatModelMenu.vue:224-233`, `right-full mr-1.5`), so the center panel clips it, and it disappears under the Runs panel (founder screenshot). The in-place variant already exists: `drillIn` (`ChatModelMenu.vue:290, 328-329`), with the back row (`:96-105`) and the list (`:122-135`). The menu itself stays inside its scrolling ancestor (`composables/popover/useMenuInBoundary.ts`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: one prop binding in one component (`RunSettingsCard.vue`), its prop comment in `ChatModelMenu.vue`, one doc sentence, one unit spec and one browser probe.
- Architectural risk: `Low`
- Risk rationale: it reuses the existing drill-in mode. No contract, persistence, security, concurrency, deployment or ownership-boundary change.
- Escalation trigger: if the in-place menu itself is clipped in the reported layout or at a narrower width (AC-002 fails), so that a placement change in `ChatModelMenu`/`useMenuInBoundary` is needed, return a `Design Impact`.

## Architecture Investigation Evidence

See investigation notes, Source Log rows C-1…C-4 and "Architecture Investigation Findings".

## Intended Change

`RunSettingsCard` always opens a runtime's models in place: its `ChatModelMenu` gets `drill-in` unconditionally (Product DC-08). Nothing else changes in the menu.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003. Areas: the run settings card's model menu binding; the menu's `drillIn` prop comment; web docs `docs/settings.md` (Settings card paragraph); a unit spec; a browser probe.
- Derived consumers: N/A (no shared structure changes).
- Deliberately left alone: `ChatModelMenu`'s side flyout and its placement (still used by the New chat composer and Model Routing setup, UC-006, FU-001); `useAnchoredPopover`; `useMenuInBoundary`; every other part of autobyteus-729 (REQ-016 Reset and the rest).
- Follow-ups: FU-001.
- Release (SR-002, REQ-005/AC-006): no code or design change. The delivery engineer cuts it after finalization with RELEASE.md's own procedure, as the kind the user chooses (DEC-004). This adds nothing to implementation or the design's file mapping.

## Terminology

Drill-in (a runtime's models open in place in the same menu with a "‹ runtime" back row), side flyout (the runtime's models in a submenu beside the menu). Existing words from `ChatModelMenu.vue` and `docs/chat.md`; no project glossary entry needed (UI words, not domain words).

## Use Cases And Production Paths (Mandatory)

| UC | Production path (target) |
| --- | --- |
| UC-001 | Runs tree select member → `RunConfigPanel` → `ExistingRunSettings` → `RunSubjectCard` → `RunSettingsCard` model row → `ChatModelMenu` (drill-in) → runtime row click/→ → `openSubmenu(immediate)` → back row + `ChatModelList` in the menu → model click → `choose` → `select` → card `change` → store draft → Save bar |
| UC-002 | Back row click / ← → `closeSubmenu(true)` → runtime list; Escape / outside mousedown → `useAnchoredPopover.close` |
| UC-003 | Same card on: root card (`ExistingRunSettings`), `OrgLaunchPage`, `Application{Agent,Team}LaunchProfileEditor`, `DelegationLaunchRow`; already drill-in: `RunMemberRow` (nested), `TurnFailureSwitchPicker` (catalog) |
| UC-004/005/006 | Passing through, unchanged |

## Relevant Supplemental Task Artifacts

Product DC-08, VIS-017, VIS-018 (above); founder screenshot (Task context file).

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `No` for the card (the caller chooses the menu mode; Settings chose the wrong one, per DC-08). The flyout's unchecked left flip is a separate defect on other surfaces (FU-001).
- Structural triggers: none fire. Ruled out: several kinds (the card's surfaces all take the same branch, traced in UC-003); data contract (none); empty indirection (no new layer); ownership overlap (the card stays the one owner of "Settings menus open in place").
- Deliberate deviations: None
- Root cause classification: `Local Implementation Defect`
- Refactor needed now: `No`
- Evidence: `RunSettingsCard.vue:59`; `ChatModelMenu.vue:388-…`
- Design response: bind `drill-in` always in the card.
- Refactor rationale: the menu already has the mode; the card picks it.
- Intentional deferrals and residual risk: FU-001 (flyout placement on other surfaces).

## Data Contract

N/A — the change stores and exchanges no data.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| spine_id | Scope | Use case(s) | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-003 | — | Model chip click in a settings card | Card `change` with the chosen model | `RunSettingsCard` (mode), `ChatModelMenu` (menu) | The path that clipped |
| DS-002 | Bounded local | UC-001, UC-002 | DS-001 at `ChatModelMenu` | Runtime chosen | Model chosen / back / dismissed | `ChatModelMenu` | Drill-in state (`submenuRuntime`, `drilledRuntime`) |

## Primary Execution Spine(s)

DS-001: `Runs tree selection → RunConfigPanel → ExistingRunSettings → RunSubjectCard/RunSettingsCard (drill-in) → ChatModelMenu → ChatModelList → card change → existingRunConfigStore draft → Save`

## Return Or Event Spine(s)

`ChatModelMenu` emits `select` → `RunSettingsCard` emits `change` (unchanged).

## Bounded Local / Internal Spines

DS-002, attached at DS-001 `ChatModelMenu`: `runtime row click/→ → openSubmenu → drilledRuntime set → back row + list shown → (model click → choose → close) | (back/← → closeSubmenu → runtime list) | (Escape/outside → close)`. Unchanged code; now reached from the card.

## Spine Narratives (Mandatory)

The user opens the model chip in Agent Configuration. The menu opens below or above the chip and is kept inside the center panel. Choosing Codex App Server replaces the runtime list with "‹ Codex App Server" and its models, scrolling within the menu. Choosing a model closes the menu and changes the card's model and runtime as before; "‹" returns; Escape or a click outside closes with no change.

## Spine Actors / Main-Line Nodes

`RunSettingsCard`, `ChatModelMenu`, `ChatModelList`, `existingRunConfigStore` (unchanged).

## Ownership Map

- `RunSettingsCard` (`components/run-settings/RunSettingsCard.vue`)
  - Decides: Now: side flyout unless nested or given a catalog (`:59`). After: its model menu always opens runtimes in place.
  - Holds or writes: none. Creates: none. Starts: none.
  - Publishes to: `change` to its parent (unchanged).
  - Used by: DS-001.
  - Does not own: menu placement and drill-in state (`ChatModelMenu`), the draft (`existingRunConfigStore`).
- `ChatModelMenu`: unchanged; owns the drill-in vs flyout rendering, given `drillIn` or the narrow breakpoint (`:328`).

## Thin Entry Facades / Public Wrappers

N/A

## Off-Spine Concerns Around The Spine

`useMenuInBoundary` (keeps the menu in its panel), `useAnchoredPopover` (placement, dismissal): reused, unchanged.

## Existing Capability / Subsystem Reuse Check

Searched `drillIn`, `drill-in`, `chat-model-drill-back`, `flyout`, `submenu` in `autobyteus-web/components` and `composables`: the drill-in mode in `ChatModelMenu` is the existing owner and is reused. Nothing new is created.

## Main Domain Subject Naming Check

No new names.

## Ownership Overlap Check (Mandatory)

Pass 1 over `RunSettingsCard` and `ChatModelMenu`. Item "flyout or in place": decided by the caller through `drillIn`, plus the menu's narrow breakpoint (`ChatModelMenu.vue:328`). These are two inputs to one decision owned by `ChatModelMenu`, not two owners. Verdict: one owner; no change. Nothing new found.

## Ownership Boundaries / Boundary Encapsulation Map

Unchanged: the card uses `ChatModelMenu`'s public props only.

## Dependency Rules

No dependency added or removed (`RunSettingsCard.vue → ChatModelMenu.vue` exists).

## Interface Boundary Mapping / Check

`ChatModelMenu` prop `drillIn` (boolean), unchanged; only its doc comment is updated to say who uses it.

## Subsystem / Capability-Area Allocation; File Responsibility Mapping

| Path | Kind | Change | Owner | Responsibility after | Replaces | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/components/run-settings/RunSettingsCard.vue` | File | Modify | settings card | `ChatModelMenu … drill-in` (always) | `:drill-in="nested \|\| !!catalog"` | `nested` stays (used by `align`, lines 53, 92, 156) |
| `autobyteus-web/components/chat/ChatModelMenu.vue` | File | Modify (comments only) | model menu | prop comment `:289` "Open a runtime's models in place instead of a side flyout (the run settings card)"; comment `:327` to say drill-in is used below 640px and where the caller asks | — | No code change |
| `autobyteus-web/docs/settings.md` | Doc | Modify | — | Settings card paragraph (≈ :1138-1142): a runtime's models open in place in the same menu with a back step, never beside it | — | — |
| `autobyteus-web/components/run-settings/__tests__/RunSettingsCard.modelMenu.spec.ts` | Test | Add | — | AC-001, AC-003, AC-004 (unit) | — | Mount the card with an editable runtime (subject and root shapes) and a stubbed catalog |
| `autobyteus-web/tests/e2e/run-settings/<probe>` | Test | Add (or a case in `existing-run-model-config-probe.mjs`) | — | AC-002…AC-004 in a browser, with screenshots | — | Implementation decides add vs extend; registered per TESTING.md (catalog group) |

## Reusable Owned Structures / Shared Structure Tightness

N/A

## Applied Patterns

None.

## Folder Boundary Check / Derived Layering

Existing layout kept.

## Legacy Removal Policy / Removal Plan / Backward-Compatibility Rejection Log

- Obsolete paths: the card's conditional (`nested || !!catalog`) is replaced. The side flyout code stays: the composer and Model Routing still use it (`ChatNewSurface.vue:59`, `ModelRoutingSetup.vue:16`), so it is not dead.
- Compatibility wrappers kept: None.
- Dead code in touched files: none found (`nested` still read; `catalog` prop still read at `:56`).

## Concrete Examples / Shape Guidance

```vue
<!-- After -->
<ChatModelMenu v-else … :catalog="catalog" :suggested="suggested" drill-in @select="…" />
```

Bad shape avoided: a second fix inside `ChatModelMenu` (a portal or a fit check) for the same Settings surface. DC-08 already chose drill-in, and the task asks for one fix.

## Change / Refactor Sequence

1. Add the unit spec. It fails on the base: hovering a runtime row shows `chat-model-submenu`.
2. Change the binding; the spec passes.
3. Update the two comments and `docs/settings.md`.
4. Add the browser probe for AC-002…AC-004 (reported layout 1440×900 and 1024×768 with Runs and Activity open). Store screenshots in the ticket's `evidence/`.
5. Run the affected web specs (`components/run-settings/__tests__`, `components/chat/__tests__/run-settings`, application setup and delegation/turn-failure specs that mount the card) and `pnpm -C autobyteus-web typecheck` plus `pnpm -C autobyteus-server-ts typecheck` (TESTING.md: both typechecks).

## Key Tradeoffs

Drill-in shows one level at a time instead of runtimes and models side by side. Product accepted this for Settings (DC-08). It is already the phone and member-row behavior.

## Risks

- R-1: autobyteus-729 re-applies the same edit (DEC-002; PTM asked to note it on 729).
- ASM-001: DC-08 fits the card's non-Settings surfaces (Org launch, application profiles, delegation launch). Same card and same space constraints; the probe takes one screenshot of a second surface.

## Design Walk (Mandatory)

| Walk | Result |
| --- | --- |
| UC-001 through DS-001/DS-002 | Card passes `drill-in` → hover does nothing (`ChatModelMenu.vue:193` guard) → click/→ opens in place (`:96-135`) → list scrolls in `max-h-[22rem]` inside the menu, which `useMenuInBoundary` keeps in the panel → choose → `select` → `change`. Pass |
| UC-002 | Back row `closeSubmenu(true)`; ← at `:458`; Escape/outside in `useAnchoredPopover.ts:59, 97`. Pass |
| UC-003 | All card surfaces take the same binding. Pass |
| UC-004 | Narrow: `drillIn` already true, unchanged. Pass |
| UC-005 | `runtimeLocked` template branch has no runtime list; `drillIn` unused there. Pass |
| UC-006 | Composer and Model Routing do not pass `drillIn`; unchanged. Pass |
| Dependencies | None added. Pass |
| Change inventory | All files listed. Pass |

## Guidance For Implementation

- Reproduction to start from: `None` committed. The new unit spec (step 1) fails on the base and is the reproduction; the browser probe shows the clipping on the base if run there.
- One fix only: do not change `ChatModelMenu` placement code. If AC-002 fails, return a `Design Impact`.
- Keep the change's commit separate and titled to name autobyteus-863 and "729 REQ-015/DC-08", so 729's rebase recognizes it.
