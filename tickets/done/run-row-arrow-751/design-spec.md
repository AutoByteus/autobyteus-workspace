# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction (founder informed through the SR-001 result, `handoff-751-sr001.md`)
- Behavior-defining supplements: the approved autobyteus-378 Runs view spec (`autobyteus-web-design` `c42d1b64`, UIT-005, disclosure cell), unchanged
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751/tickets/in-progress/run-row-arrow-751/investigation-notes.md`
- Authorities read (2026-12-07): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `docs/design-cases.md`; `TESTING.md`
- Project design-principle conflicts or discrepancies: None

## Current-State Read

Fold state has one owner per view, and every owner already offers a toggle for each row kind: the Runs view's `useRunListDisclosure` (`toggleRun`, `toggleTeam`, `toggleAgentOrgRun`, `toggleAgentOrgTeam`, `toggleAgentOrgTaskTeam`), the Workspaces view's `useWorkspaceHistoryTreeState` (`toggleTeam` L253, `toggleAgentOrgRun` L349, `toggleAgentOrgTeam` L353), and the Projects view's `useProjectsTreeState`. Rows reach them through a section-state contract (`RunListSectionState`, `WorkspaceHistorySectionState`).

The working arrows (Runs-view Agent run, every row nested under a run, the phone) are a `<button>` beside the row's own control whose click calls only the owner's toggle. Three row components deviate:

- `RunListRow.vue` L21-24: for Team and Org the arrow is a `span aria-hidden` beside the main button, with no handler (dead) — the founder's report (Reproduced).
- `RunDefinitionGroups.vue` L222-241 (Team run) and `WorkspaceAgentOrgHistoryCollection.vue` L38-56 (Org run): the arrow icon sits inside the row's button, so it does what the row does (open; fold only in some states).
- `AgentOrgRunMemberTree.vue` L31-55 (an Org's own Team row): the row is one `<button>`; the arrow inside it folds and selects.

`toggleTeam` is the one toggle missing from both section-state contracts (`runListSectionContracts.ts` L15-44, `workspaceHistorySectionContracts.ts` L26-50): Team folding has gone only through `onSelectTeam` so far.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: renderer-only; five Vue components and two contract interfaces gain or move one arrow button each, plus the two panels that build the section state (`RunListPanel.vue`, `RunSectionPanel.vue`) pass one existing function (the Projects view's state, `useProjectsTreeState.ts` L29, inherits the Workspaces state as its prototype, so it gets `toggleTeam` without a change); tests rewritten. No store, composable logic, server, GraphQL or data change.
- Architectural risk: `Low`
- Risk rationale: every behavior is an existing owner's existing toggle; no contract, persistence, security, concurrency, deployment or ownership-boundary change. The interface addition (`toggleTeam`) exposes an existing owner method.
- Escalation trigger: if implementation finds that a fold state is overwritten by a reveal or watcher after an arrow click in a supported flow (beyond RSK-002), or that a probe needs the arrow to open a run, return a `Design Impact`.

## Architecture Investigation Evidence

| Source | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `RunListRow.vue` L9-24 | Agent arrow is a toggle button; Team/Org arrow is a dead span | D-1 | None |
| Repro | `evidence/repro/RunListRow.arrow-751.repro.spec.ts` | Team/Org arrow clicks change nothing (4 fail), Agent passes | D-1 | None |
| Code | `useRunListDisclosure.ts` L64-67, L80-82 | `toggleTeam`, `toggleAgentOrgRun` exist | D-1, D-2 | None |
| Code | `RunDefinitionGroups.vue` L222-241; `WorkspaceAgentOrgHistoryCollection.vue` L38-56, L146-149 | Workspaces arrows inside the row buttons | D-3 | None |
| Code | `AgentOrgRunMemberTree.vue` L31-55, L175-178 | Org Team row is one button | D-4 | None |
| Code | `WorkspaceStableExecutionRow.vue` L2-48 | The shared nested-row pattern: `div role="treeitem" tabindex="0"` with Enter/Space, arrow `<button @click.stop>` with `@keydown.enter.stop @keydown.space.stop` | D-4 follows it | None |
| Code | `useWorkspaceHistoryTreeState.ts` L253; `RunSectionPanel.vue` L237, L271-300; `composables/useProjectsTreeState.ts` L14, L29 | Owner of `toggleTeam` for Workspaces; the Projects state is `Object.create(base)` over it | D-2 | None |

## Intended Change

Make the arrow of every Team run, Org run and Org-Team row a real button that calls only its owner's toggle, as the Agent run's arrow and the nested rows' arrows already do. Row clicks stay as they are.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003. Areas: the Runs view row (`components/runList/`), the Workspaces/Projects Team and Org run rows and the Org member tree (`components/workspace/history/`), the two section-state contracts and the three places that build them; their tests; `docs/design-cases.md` (Cases 42 and 43, the Solution Designer's design record).
- Derived consumers: `RunListSectionState` gains `toggleTeam`, read by `RunListRow.vue`; built by `RunListPanel.vue` and the test harnesses that build it (`RunListRow.agent.spec.ts`, `RunListRow.org.spec.ts`). `WorkspaceHistorySectionState` gains `toggleTeam`, read by `RunDefinitionGroups.vue`; built by `RunSectionPanel.vue` (inherited by `useProjectsTreeState.ts` L29) and the fixture pages/specs that build it (`tests/e2e/fixtures/*.page.vue`, `stores/__tests__/agentOrgHistoryApollo.spec.ts` and the history specs listed by the grep in investigation notes) — each passes its view's existing `toggleTeam`.
- Deliberately left alone: every row click handler (`RunListRow.open`, `onSelectTeam`, `openRun`, `selectTeam`, nested `activate`), the phone (`components/mobile/**`, already consistent), the nested rows `WorkspaceStableExecutionRow.vue` and `WorkspaceDelegatedRunRow.vue` (already correct), definition-group rows, Agent runs in the Workspaces/Projects views (no arrow; FU-751-01), the reveal logic, styles beyond the arrow buttons. Project rule files: `DESIGN.md`, `TESTING.md` and `RELEASE.md` are **not changed**.
- Follow-ups: FU-751-01, FU-751-02 (`follow-ups.md`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Requirement / AC | Trigger | Existing Behavior | Change Or Preserved | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-002 | User | REQ-001 / AC-001, AC-008, AC-011 | Runs view Team arrow | Dead span | Change | DS-001 (Team) |
| BEH-003 | User | REQ-002 / AC-002, AC-008, AC-011 | Runs view Org arrow | Dead span | Change | DS-001 (Org) |
| BEH-004 | User | REQ-003 / AC-004 | Workspaces/Projects Team arrow | = row click | Change | DS-002 (Team) |
| BEH-005 | User | REQ-003 / AC-004 | Workspaces/Projects Org arrow | = row click | Change | DS-002 (Org) |
| BEH-006 | User | REQ-004 / AC-005 | Org Team row arrow | = row click | Change | DS-003 |
| BEH-001, BEH-007, BEH-009 | User | REQ-005 / AC-003, AC-006, AC-010 | Agent arrow, nested arrows, phone | Fold only | Preserved | DS-001 (Agent), unchanged components |
| BEH-008 | User | REQ-007 / AC-007 | Row click | Per kind | Preserved | unchanged handlers |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `evidence/repro/RunListRow.arrow-751.repro.spec.ts` | Reproduction | AC-001..AC-003 | Implementation starts from it and keeps it as a durable test | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes` (small)
- Structural triggers that fire:
  - **Several kinds or forms (Principle 1):** one capability (fold a row with its arrow) serves three row kinds and three views; it was built for the Agent kind and left decorative or merged into the row click for the others. Response: one rule for every kind — the arrow is a button that calls the view's own toggle for that kind; tests per kind (AC-001..AC-005).
  - Interface change (`toggleTeam` added to two contracts): not an empty indirection; it exposes the existing owner's method through the contract the rows already read (Principle 10: one subject, explicit `teamRunId`).
  - Ruled out: data contract (no stored or exchanged shape), persisted-data transition (session-only state), hidden dependency (state passed as props as today), split sequence, behavior by absence.
- Deliberate deviations: None.
- Root cause classification: `Local Implementation Defect` (per component: a handler missing, or the arrow placed inside the wrong control); the owners and boundaries are right.
- Refactor needed now: `No`
- Evidence: all toggles exist in their owners; the working arrows show the pattern; `RunListRow.vue` is 253 lines and stays well under 500.
- Design response: D-1..D-4 below.
- Intentional deferrals: FU-751-01, FU-751-02.

## Terminology

- **Arrow**: the disclosure button at a row's left. **Fold/unfold**: hide/show the rows under a row. Words as in `GLOSSARY.md` (Agent run, Team run, Org run, delegated run); no new domain word.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the decorative Team/Org chevron span in `RunListRow.vue`; the chevron icons inside the row buttons of the three Workspaces/Org rows; the test assertions that the chevron is decoration or part of the row button.
- Compatibility wrappers kept: `None`

## Data Contract

`Not Affected`: no stored record or boundary-crossing shape changes; the change is renderer interaction only.

## Persisted Data / State Transition Decision

`Not Affected`: fold state is session-only renderer state.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001..BEH-003 | Click on a Runs-view row's arrow (Agent, Team, Org) | The row's nested tree shown/hidden | `useRunListDisclosure` | The founder's case |
| DS-002 | Primary End-to-End | BEH-004, BEH-005 | Click on a Workspaces/Projects Team or Org run arrow | The run's tree shown/hidden | `useWorkspaceHistoryTreeState` / `useProjectsTreeState` | Same rule in the other views |
| DS-003 | Primary End-to-End | BEH-006 | Click on an Org's own Team row arrow (any view) | The Team's rows shown/hidden | the view's state owner via `state.toggleAgentOrgTeam` | Same rule inside an Org |

## Primary Execution Spine(s)

- DS-001: `User click → RunListRow arrow button → RunListSectionState.toggle{Run|Team|AgentOrgRun}(runId) → useRunListDisclosure flag → RunListRow re-renders (AgentRunTaskRows v-show / WorkspaceTeamExecutionTree v-if / AgentOrgRunMemberTree v-if)`
- DS-002: `User click → RunDefinitionGroups / WorkspaceAgentOrgHistoryCollection arrow button → WorkspaceHistorySectionState.toggleTeam(teamRunId) | toggleAgentOrgRun(rootRunId) → tree-state owner flag → the run's tree re-renders`
- DS-003: `User click → AgentOrgRunMemberTree Team-row arrow button (click.stop) → state.toggleAgentOrgTeam(rootRunId, address) → owner flag → the Team's rows re-render`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The arrow asks the Runs view's disclosure owner to flip that run's fold flag; the row shows or hides its tree. Nothing reaches selection, routing or the run | Row, disclosure owner, nested tree | `useRunListDisclosure` | Label text (localization) |
| DS-002 | Same in the folder/Project trees with their own owner | Row, tree state, run tree | `useWorkspaceHistoryTreeState` / `useProjectsTreeState` | Label text |
| DS-003 | The Org Team row's arrow flips the Team's flag without selecting the Team | Org member tree, state owner | the view's state owner | — |

## Spine Actors / Main-Line Nodes

Row component (arrow button) → section-state contract → disclosure/tree-state owner → nested tree component.

## Ownership Map

- Row components own rendering and which toggle their arrow calls for their kind; they own no fold state.
- `useRunListDisclosure`, `useWorkspaceHistoryTreeState`, `useProjectsTreeState` own the fold flags (unchanged).
- The section-state contracts are the rows' window onto those owners (thin, no policy).

## Thin Entry Facades / Public Wrappers

| Facade | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `RunListSectionState` / `WorkspaceHistorySectionState` | the view's disclosure/tree-state owner | Rows read one state object per view (existing) | Fold policy |

## Removal / Decommission Plan (Mandatory)

| Item To Remove | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `RunListRow.vue` L21-24: the empty Agent spacer and the decorative Team/Org `span` with `data-test="run-list-row-chevron"` | One arrow button serves every kind with rows under it | The single arrow button (D-1); the empty spacer stays only for an Agent run without delegated work | `run-list-row-chevron` was read only by `RunListRow.org.spec.ts` L104 |
| Chevron `Icon` inside the Team run row button (`RunDefinitionGroups.vue` L229-234) | Moves to its own button | D-3 | `data-test="workspace-team-run-disclosure"` moves with it |
| Chevron `Icon` inside the Org run row button (`WorkspaceAgentOrgHistoryCollection.vue` L50-56) | Same | D-3 | `agent-org-run-disclosure-<id>` moves with it |
| Chevron `Icon` inside the Org Team row button (`AgentOrgRunMemberTree.vue` L46) | Same | D-4 | — |
| `disclosureLabel` in `RunListRow.vue` L187 as a single Agent-only label | Becomes per kind (D-1) | `arrowLabel` | — |
| Test assertions: `RunListRow.org.spec.ts` L103-105 ("chevron is decoration"), L111-114 (Org row never folds — keep the row-click expectation, drop the claim that nothing can fold it); `WorkspaceAgentOrgDisclosure.spec.ts` L106-112, L147-156 (chevron inside the primary button); `RunSectionPanel.spec.ts` L792-811 (Team disclosure as an icon in the row button) | The behavior they pin is replaced (TESTING.md "A behavior removed or replaced") | Rewritten to the fold-only arrow; row-click expectations kept | — |

## Return Or Event Spine(s)

N/A — a synchronous local state flip and re-render.

## Bounded Local / Internal Spines

N/A.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Arrow labels | DS-001..DS-003 | Row components | "Show/Hide delegated work of {name}" (Agent), "Expand/Collapse {name}" (Team, Org, Org Team) from existing localization keys | Accessible name | None |

## Ownership Boundaries

Rows call only the toggle of their own kind through the section state; they never call selection or opening actions from the arrow. Row clicks keep calling the selection actions as today.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism | Upstream Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| Section-state contract | The view's fold-flag maps | Row components | A row importing `useRunListDisclosure` or the tree state directly | Add the method to the contract (as done for `toggleTeam`) |

## Dependency Rules

- Row → section state (props) → owner. Unchanged direction. No new lookup, singleton or after-construction wiring: `None` (Principle 16).
- The arrow must not call any `actions.*` (open, select, stop) — AC-001..AC-005.

## Interface Boundary Mapping

| Interface / Method | Subject Owned | Responsibility | Accepted Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `RunListSectionState.toggleTeam(teamRunId)` (new) | Team run fold flag (Runs view) | Flip | `teamRunId: string` | Bound to `useRunListDisclosure.toggleTeam`; not optional |
| `WorkspaceHistorySectionState.toggleTeam(teamRunId)` (new) | Team run fold flag (Workspaces/Projects) | Flip | `teamRunId: string` | Bound to each tree state's `toggleTeam`; not optional |
| Existing `toggleRun`, `toggleAgentOrgRun`, `toggleAgentOrgTeam` | as today | — | — | Unchanged; `RunListRow` and `WorkspaceAgentOrgHistoryCollection` now also call `toggleAgentOrgRun` from the arrow |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `toggleTeam(teamRunId)` | Yes | Yes | Low | None |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Team run fold toggle | `toggleTeam` | Yes | Yes (same name in both owners and `useWorkspaceHistorySelectionActions`) | Low | None |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Capability | Decision | Why |
| --- | --- | --- | --- |
| Fold flags | The three view owners | Reuse | Already own them |
| Arrow markup/behavior | The Agent arrow in `RunListRow.vue` L9-20 and `WorkspaceStableExecutionRow.vue` L32-48 | Reuse the pattern | Same classes, same attributes |
| Labels | `runList.expand/collapse`, `workspace.history.hierarchy.expand/collapse` | Reuse | No new strings |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spine | Decision |
| --- | --- | --- | --- |
| `components/runList/` | Runs view rows | DS-001 | Extend |
| `components/workspace/history/` | Workspaces/Projects rows, Org member tree | DS-002, DS-003 | Extend |

## Draft File Responsibility Mapping / Final File Responsibility Mapping

| File | Owner / Boundary | Concrete Concern (change) |
| --- | --- | --- |
| `autobyteus-web/components/runList/RunListRow.vue` | Runs view row | D-1: one arrow button for every kind with rows under it |
| `autobyteus-web/components/runList/runListSectionContracts.ts` | Runs view state contract | D-2: `toggleTeam` |
| `autobyteus-web/components/runList/RunListPanel.vue` | Builds the Runs view state | D-2: `toggleTeam: disclosure.toggleTeam` |
| `autobyteus-web/components/workspace/history/workspaceHistorySectionContracts.ts` | Workspaces/Projects state contract | D-2: `toggleTeam` |
| `autobyteus-web/components/workspace/history/RunSectionPanel.vue` | Builds the Workspaces state | D-2: `toggleTeam: treeState.toggleTeam` |
| `autobyteus-web/components/workspace/history/RunDefinitionGroups.vue` | Team run row | D-3 |
| `autobyteus-web/components/workspace/history/WorkspaceAgentOrgHistoryCollection.vue` | Org run row | D-3 |
| `autobyteus-web/components/workspace/history/AgentOrgRunMemberTree.vue` | Org's member rows | D-4 |
| Tests (see Guidance) | — | Rewritten and new cases |
| `docs/design-cases.md` | Design record | Cases 42, 43 (Solution Designer, committed with this package) |

## Reusable Owned Structures Check / Shared Structure Tightness Check

N/A — no repeated data structure appears; the arrow markup repeats across five rows as it does today in the working rows. Extracting a shared arrow component was considered: the five arrows differ in wrapper (sibling of a button vs. inside a `treeitem` div with `click.stop`), margins and labels, and the existing working arrows are inline too; a component would only forward props (Principle 13's empty indirection check). Rejected for this change.

## Applied Patterns

WAI-ARIA disclosure button (as in the existing arrows).

## Target Subsystem / Folder / File Mapping

No new files or folders; the files above change in place.

## Folder Boundary Check

N/A — no placement change.

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| D-1 Runs view arrow | `<button v-if="hasRowsUnder" type="button" data-test="run-list-disclosure" :aria-expanded="rowExpanded" :aria-controls="entry.kind === 'org' && rowExpanded ? orgTreeId : undefined" :aria-label="arrowLabel" :title="arrowLabel" class="(the Agent arrow's classes, L12)" @click="toggleRowsUnder"><Icon … :class="rowExpanded ? 'rotate-0' : '-rotate-90'" aria-hidden="true" /></button>` with `hasRowsUnder = kind === 'agent' ? hasDelegated : true`, `rowExpanded = kind === 'agent' ? state.isRunExpanded(id) : expanded`, `toggleRowsUnder` = `toggleRun` / `toggleTeam` / `toggleAgentOrgRun` by kind | A second `span` for Team/Org; an arrow that calls `open()` | One rule for every kind |
| D-3 Workspaces Team/Org run | Arrow `<button data-test="workspace-team-run-disclosure" …  @click="state.toggleTeam(team.teamRunId)">` placed before the row's main `<button>` inside the same `group/team-row` div; the main button keeps `@click="actions.onSelectTeam(…)"`. Org: `<button :data-test="`agent-org-run-disclosure-${id}`" … @click="state.toggleAgentOrgRun?.(id)">` before `agent-org-run-open-<id>`, which keeps `openRun` | Icon inside the main button | A button cannot hold a button; the arrow must not open |
| D-4 Org Team row | The row becomes `div role="treeitem" tabindex="0"` with `@click`, `@keydown.enter`, `@keydown.space.prevent` calling `selectTeam(address)` (as `WorkspaceStableExecutionRow.vue` L2-23), keeping `data-test="agent-org-team-row-<teamRunId>"`, `aria-expanded`, `aria-selected`, classes; the arrow is `<button data-test="agent-org-team-disclosure-<teamRunId>" @click.stop="state.toggleAgentOrgTeam?.(run.rootRunId, address)" @keydown.enter.stop @keydown.space.stop>` | Arrow stays inside the row button | Same shape as every other nested row |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Keep the decorative span and add a click handler to it | Smallest diff | Rejected | A real button (keyboard, `aria-expanded`), REQ-006 |
| Keep the old `run-list-row-chevron` id beside the new one | Old test | Rejected | Tests use `run-list-disclosure` |

## Change / Refactor Sequence

1. Move the reproduction into `components/runList/__tests__/RunListRow.arrow-751.spec.ts` (drop "repro" from the name; keep it failing on base).
2. D-2: add `toggleTeam` to both contracts and pass it where the state is built (`RunListPanel.vue`, `RunSectionPanel.vue`, fixture pages and spec harnesses; the Projects state inherits it).
3. D-1: `RunListRow.vue` arrow cell; remove the decorative span; per-kind label.
4. D-3: Team run and Org run rows in Workspaces/Projects.
5. D-4: `AgentOrgRunMemberTree.vue` Team rows.
6. Rewrite the stale assertions (Removal plan) and add per-kind arrow cases for D-3 and D-4 (fold flips; no action called; Enter/Space on the arrow flips; row click unchanged).
7. Check each probe in the investigation Source Log that clicks `workspace-team-run-disclosure`, `agent-org-run-disclosure-*` or `agent-org-team-row-*`; adjust any that clicked the arrow to open a run (they now need the row button: `workspace-team-row-<id>` / `agent-org-run-open-<id>`). Record the list and decision per probe in the implementation handoff.

## Key Tradeoffs

- Two controls on Team/Org rows can fold them (arrow and, in some states, the row). Accepted: it keeps the founder's 2026-09-20 row rule; the remaining per-kind difference is FU-751-02.
- Org Team row element changes from `button` to `div role="treeitem"`: needed because a button cannot contain the arrow button; it matches the other nested rows.

## Risks

- RSK-001 (probes clicking the arrow to open): step 7.
- RSK-002 (pending reveal re-unfolds a just-folded Team): accepted, rare (investigation notes).

## Guidance For Implementation

- Reproduction to start from: `tickets/in-progress/run-row-arrow-751/evidence/repro/RunListRow.arrow-751.repro.spec.ts`; run with `cp … autobyteus-web/components/runList/__tests__/ && pnpm -C autobyteus-web exec cross-env NUXT_TEST=true vitest run components/runList/__tests__/RunListRow.arrow-751.repro.spec.ts --maxWorkers=1`. On base: Agent 2 pass, Team 2 fail, Org 2 fail. The fix must turn all six green.
- Keep every existing `data-test` id; the arrows keep today's size and place (REQ-008). Use the Agent arrow's classes (`RunListRow.vue` L12) for the new Runs-view arrow; in the Workspaces rows keep the icon's current margins (`mr-1 h-3.5 w-3.5`) on the button.
- Machine load: one heavy run at a time, `--maxWorkers=2`; run the changed spec files first.
- No release; no change to `DESIGN.md`, `TESTING.md`, `RELEASE.md`.
