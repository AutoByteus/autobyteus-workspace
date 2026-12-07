# Implementation Handoff — autobyteus-751

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct implementation (Small / Low, no architecture review); handoff rule "implementation complete … Small or Medium and Low … direct API/E2E validation" → `/api_e2e_engineer`
- Requirements doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751/tickets/in-progress/run-row-arrow-751/requirements-doc.md` (SR-001, Approved)
- Investigation notes: `…/run-row-arrow-751/investigation-notes.md`
- Solution revision record: `…/run-row-arrow-751/solution-revision-record.md` (SR-001)
- Design spec: `…/run-row-arrow-751/design-spec.md` (SR-001, Ready)
- Supplemental task artifacts: `…/evidence/repro/RunListRow.arrow-751.repro.spec.ts` (now the durable `autobyteus-web/components/runList/__tests__/RunListRow.arrow-751.spec.ts`); `follow-ups.md` (FU-751-01, FU-751-02, unchanged)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: `N/A` (initial)

## Current Implementation Summary

Every run row that shows an arrow now has a real arrow button, and its click only calls that view's own toggle for the row's kind. Row clicks are unchanged.

- Runs view (`RunListRow.vue`): one `run-list-disclosure` button for an Agent run with delegated work, a Team run and an Org run. It calls `toggleRun`, `toggleTeam` or `toggleAgentOrgRun`. The decorative Team/Org `span` (`run-list-row-chevron`) is gone.
- Workspaces/Projects Team run (`RunDefinitionGroups.vue`) and Org run (`WorkspaceAgentOrgHistoryCollection.vue`): the arrow moved out of the row button into its own button before it. The ids `workspace-team-run-disclosure` and `agent-org-run-disclosure-<id>` are now on the buttons.
- An Org's own Team row, in every view (`AgentOrgRunMemberTree.vue`): the row is now a `div role="treeitem" tabindex="0"`, with click/Enter/Space calling `selectTeam` (unchanged behavior: it selects and folds). The arrow is a new `agent-org-team-disclosure-<teamRunId>` button (`@click.stop`, Enter/Space stopped) calling `toggleAgentOrgTeam`.
- `toggleTeam` was added to `RunListSectionState` and `WorkspaceHistorySectionState`, bound in `RunListPanel.vue` / `RunSectionPanel.vue`. Projects inherits it through `Object.create(base)`.
- Labels come from existing keys: Agent "Show/Hide delegated work of {name}" (`runList.*`); Team, Org and Org Team "Expand/Collapse {name}" (`workspace.history.hierarchy.*`).

- Implementation cycle: `Initial`
- Implementation revision record: `…/run-row-arrow-751/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review / code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Implementation commit: `d6aa025849` on `codex/autobyteus-751-run-row-arrow` (base `origin/personal` 127bc64358, ticket docs 414de4c888); documents and evidence in the next commit (see the handoff message)

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change is renderer-only. Five row components change, plus two contract interfaces with one existing-owner method each and two state builders. There is no store, composable logic, server, GraphQL or data change. The design's escalation trigger did not fire: no reveal or watcher overwrote a fold after an arrow click in the component tests or the rendered check, and no probe needs the arrow to open a run (see the probe table).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed: `Yes` (below)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-002 | Runs view Team arrow folds/unfolds only | `RunListRow.vue` arrow → `toggleRowsUnder` → `state.toggleTeam` → `useRunListDisclosure.toggleTeam` (via `RunListPanel.vue`) | IMP-02 (arrow-751 spec, team ×2), IMP-09 |
| BEH-003 | Runs view Org arrow folds/unfolds only | same arrow → `state.toggleAgentOrgRun`; `aria-controls` points to the Org tree while unfolded | IMP-02 (arrow-751 org ×2; `RunListRow.org.spec` arrow fold/unfold, row opens once), IMP-09 |
| BEH-004 | Workspaces/Projects Team run arrow only folds | `RunDefinitionGroups.vue` arrow button → `state.toggleTeam` → `useWorkspaceHistoryTreeState.toggleTeam` (Projects inherits it) | IMP-02 (`RunSectionPanel.spec` "folds a team run with its own arrow…": no `selectRun`, no `run-selected`), IMP-09 |
| BEH-005 | Workspaces/Projects Org run arrow only folds | `WorkspaceAgentOrgHistoryCollection.vue` arrow button → `toggleRun` → `state.toggleAgentOrgRun` | IMP-02 (`WorkspaceAgentOrgDisclosure.spec` cases 1-2: no action called), IMP-09 |
| BEH-006 | Org Team row arrow only folds | `AgentOrgRunMemberTree.vue` arrow button `@click.stop` → `state.toggleAgentOrgTeam` | IMP-02 (`WorkspaceAgentOrgDisclosure.spec` "an Org's own Team row…" ×2), IMP-09 |
| BEH-001, BEH-007, BEH-009 | Preserved fold-only arrows | Agent path unchanged except the label/expanded now come from `rowExpanded`/`arrowLabel`; nested rows and phone untouched | IMP-02 (arrow-751 agent ×2, `RunListRow.agent.spec`, nested-row specs pass). The phone bundle imports no changed file (AC-010: existing coverage) |
| BEH-008 | Row clicks unchanged | `RunListRow.open`, `onSelectTeam`, `openRun`, `selectTeam` untouched; the Org Team row's Enter/Space now come from `@keydown` handlers instead of the native `<button>` | IMP-02 (row-click expectations kept in all rewritten specs; Org Team row click/Enter/Space select), IMP-09 step 5 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-web/components/runList/RunListRow.vue` (D-1)
- `autobyteus-web/components/runList/runListSectionContracts.ts`, `RunListPanel.vue`; `components/workspace/history/workspaceHistorySectionContracts.ts`, `RunSectionPanel.vue` (D-2)
- `autobyteus-web/components/workspace/history/RunDefinitionGroups.vue`, `WorkspaceAgentOrgHistoryCollection.vue` (D-3)
- `autobyteus-web/components/workspace/history/AgentOrgRunMemberTree.vue` (D-4)
- Tests: `RunListRow.arrow-751.spec.ts` (new, from the reproduction, plus button/label/`aria-expanded`/`aria-controls` checks), `RunListRow.org.spec.ts`, `WorkspaceAgentOrgDisclosure.spec.ts`, `RunSectionPanel.spec.ts` (rewritten); `ProjectsRunsTree.spec.ts`, `WorkspaceHistoryGroupArchiveHeaders.spec.ts`, `WorkspaceHistoryWorkspaceSection.spec.ts` and three fixture pages (`toggleTeam` added)
- Probes: see the table below

### Probe check (design step 7, RSK-001)

| Probe | What it does with the arrows | Decision |
| --- | --- | --- |
| `owner-scoped-file-reads-probe.mjs` L593 (B-002) | `teamRow.locator(workspace-team-run-disclosure)` to unfold: the arrow is no longer inside `workspace-team-row-<id>` | **Changed:** `teamRow.locator('xpath=..').locator(…)`. Unfolding is enough, because it then clicks a member row, which opens |
| `owner-scoped-file-reads-probe.mjs` L609 (B-003) | Org arrow when the Org is folded; then member rows | Unchanged: now it only unfolds; the member-row clicks open the runs |
| `delegated-launch-defaults-probe.mjs` L440 | Team arrow inside `teamRow` after the row click, to unfold | **Changed:** parent-scoped locator as above |
| `delegated-launch-defaults-probe.mjs` L464 | Org arrows with `aria-expanded="false"` | Unchanged. The old icon had no `aria-expanded`, so this never clicked; now it unfolds closed Orgs, as its comment intends |
| `remote-runs-in-tree-probe.mjs` L297 | Generic "group-level disclosures only" loop over `[aria-expanded="false"]`, excluding the run rows | **Changed:** also excludes `agent-org-run-disclosure-*` and `agent-org-team-disclosure-*`, so the loop stays group-level and the Org-Team row is not toggled twice. L310 (dispatches a click on the Team arrow near the row) is unchanged and now only unfolds; the probe waits for the Team's tree rows, which unfolding shows |
| `mobile-definition-avatar-cases.mjs` L86, `mobile-person-avatar-cases.mjs` L189, `mobile-shell-probe.mjs` L999 | Runs view "unfold every row" loops click every `[aria-expanded="false"]`; a Team/Org row and its new arrow would both toggle | **Changed:** the new Team/Org/Org-Team arrows are excluded, and the Agent rows' arrows are kept. The loops click exactly the base set (IMP-08: `a1,t2,o2,ot1`) |
| `mobile-shell-probe.mjs` L2177 | Same loop scoped to the hub row, an Agent run | Unchanged (no Team/Org row inside) |
| `stopped-delegator-views-probe.mjs` L654, `agent-settings-focused-cases.mjs` L265, `large-runs-load-less-cases.mjs` L294 | Click the Org arrow when `aria-expanded="false"` | Unchanged. These never matched before (the icon had no `aria-expanded`); now they unfold the Org without opening it, as written. LRL counts loads after a member click, and an unfold loads nothing |
| `task-closure-tree-probe.mjs` L602 | Clicks the Org arrow ("disclosure only: no context hydration") | Unchanged. Before, the click opened the Org (the icon was inside the open button); now it is really disclosure only, as its comment says. The rows it waits for come from the run tree read while the Org is unfolded |
| `agent-org-team-row-*` probes (`agent-settings-focused`, `owner-scoped-file-reads` L617, `team-status-live`, `workspace-folder-picker`, `agy-*`, `runtime-switch-members`, `composer-context-file-removal`, `agent-org-task-team-disclosure`) | Click the row or read its `aria-expanded` | Unchanged: the row (now a `div` treeitem) keeps its id, `aria-expanded`, `aria-selected`, its click (select + fold) and its Enter/Space |
| `team-group-icon-probe.mjs` L194 | `agent-org-team-row-team-configured > svg.h-4.w-4` | Unchanged: the user-group icon is still a direct child of the row |
| `run-expand-motion*`, `mobile-closed-task-rows`, `mobile-code-wrap`, `mobile-heading-links` | `run-list-disclosure` scoped to an Agent row | Unchanged |

## Important Assumptions

- The Workspaces/Projects run-row buttons (`workspace-team-row-<id>`, `agent-org-run-open-<id>`) and the Runs-view main button keep their own `aria-expanded`/`aria-controls`, as before. The design keeps row clicks as they are, and probes read these attributes.

## Known Risks

- RSK-002 (accepted in design): a pending Runs-view reveal can unfold a just-folded selected Team in the first moments of opening it.
- Probes whose arrow click used to open a run as a side effect now only unfold (`task-closure-tree` L602, `owner-scoped-file-reads` B-002/B-003, `remote-runs-in-tree` L310). From reading them, each waits only for rows that unfolding shows. None was run here.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Bug Fix
- Reviewed root-cause classification: Local Implementation Defect
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: every toggle already existed in its owner. The only interface change is `toggleTeam` on the two contracts. No shared arrow component was added (the design rejected it as empty indirection).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no `run-list-row-chevron` alias)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. Removed: the decorative Team/Org span, `disclosureLabel`, the chevron icons inside the three row buttons, the Org Team row's unused `disabled:` classes, and both `<style>` blocks of `WorkspaceAgentOrgHistoryCollection.vue`. That component has no element with `org-execution-row` or `tree-row-*` classes and no `TransitionGroup`; scoped styles do not reach `AgentOrgRunMemberTree`'s rows, which carry their own copies. Those rules have been unused since 829c46cb22 moved the tree out.
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files within size guardrails: `Yes`. `RunDefinitionGroups.vue` has 436 lines, `RunListRow.vue` 265, `AgentOrgRunMemberTree.vue` 210, `WorkspaceAgentOrgHistoryCollection.vue` 166; every changed-line delta is under 40.
- Notes: the design's D-1 sketch is followed exactly (`hasRowsUnder`, `rowExpanded`, `arrowLabel`, `toggleRowsUnder`).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (session-only fold state). No migration or fallback.

## Environment Or Dependency Notes

- In this worktree the contract packages' `dist/` were unbuilt at first. The first folder run therefore could not load `HistoricalTeamLazyHydration.integration.spec.ts` (`Failed to resolve entry for package "@autobyteus/application-sdk-contracts"`), and other spec runs printed the same error from Nuxt's app initialization. The web typecheck builds the contracts (TESTING.md); the file then passed (IMP-04). The built `autobyteus-application-sdk-contracts/dist/` and `autobyteus-application-backend-sdk/dist/` remain untracked and uncommitted.
- Machine load was 73-156 on 10 cores throughout. Every run was narrow (`--maxWorkers` 1-2), one at a time.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The reproduction copied to `__tests__`, `vitest run …arrow-751.spec.ts --maxWorkers=1`, before any change | 414de4c888 | macOS, Node, vitest (NUXT_TEST) | base `RunListRow.vue` | BEH-001..003 | Fail as expected (reproduced) | `evidence/implementation/IMP-01-repro-on-base.txt` | `Tests  4 failed \| 2 passed (6)` |
| IMP-02 | `pnpm -C autobyteus-web exec cross-env NUXT_TEST=true vitest run components/runList components/workspace/history stores/__tests__/agentOrgHistoryApollo.spec.ts composables/__tests__/useRunListDisclosure.spec.ts composables/__tests__/useWorkspaceHistoryTreeState.spec.ts --maxWorkers=2` | d6aa025849 | same | every changed component, both disclosure owners, all specs of both changed folders | BEH-001..008, AC-001..008 | Pass (31 files, 391 tests), except one file that could not load (environment, IMP-04) | `IMP-02-web-specs-runList-history.log`, `IMP-02-excerpt.txt` | `Tests  391 passed (391)`; `Test Files  1 failed \| 31 passed (32)` (the failed file is the load error) |
| IMP-03 | `pnpm -C autobyteus-web typecheck` | d6aa025849 | same | web app, Electron main, cross-package tests | contracts (D-2) | Pass | `IMP-03-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` `[typecheck] PASS` |
| IMP-04 | `vitest run components/workspace/history/__tests__/HistoricalTeamLazyHydration.integration.spec.ts --maxWorkers=1` after IMP-03 built the contracts | d6aa025849 | same | Workspaces Team tree hydration | BEH-008 | Pass | `IMP-04-web-spec-HistoricalTeamLazyHydration.log` | `Tests  1 passed (1)` |
| IMP-05 | `pnpm -C autobyteus-server-ts typecheck` | d6aa025849 | same | server src/tests (TESTING.md: both typechecks) | — | Pass | `IMP-05-server-typecheck.log` | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-06 | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | d6aa025849 | same | new label keys and imports | REQ-006 | Pass | `IMP-06-web-guards.log` | `[audit:localization-literals] Passed with zero unresolved findings.` |
| IMP-07 | `node --check` on the six changed probe files | d6aa025849 | Node | probe syntax only (not run) | RSK-001 | Pass | `IMP-07-probe-syntax.txt` | six `ok <probe>` lines |
| IMP-08 | New Runs-view unfold selector over a sample DOM (jsdom) | d6aa025849 | Node + jsdom | the three changed "unfold every row" loops | RSK-001 | Pass | `IMP-08-probe-selector-check.cjs`, `IMP-08-probe-selector-check.txt` | `runs-view loop clicks: a1,t2,o2,ot1` (Agent arrow, Team row, Org row, Org-Team row = the base set) |
| IMP-09 | Rendered self-check: a temporary page of real components (Runs view rows; Workspaces section with a Team run and an Org run) under `nuxi dev`, clicked in Chromium | d6aa025849 | macOS, Nuxt dev, agent-browser Chromium | D-1, D-3, D-4 rendered | BEH-002..008, REQ-006, REQ-008 | Pass | `IMP-09-rendered-check.txt`, `IMP-09-rendered-folded.png`, `IMP-09-rendered-after-arrow-clicks.png`, `IMP-09-preview-page.vue` | each arrow `false -> true` with `opened=- selected=-`; Runs arrows `[28,…,14,14]` in one column |

- Base merged this round: `No`
- Not run, and why: whole web suite (`test:nuxt`); browser probes and the isolated desktop instance (AC-009 before/after screenshots, AC-011 on base and ticket builds): API/E2E's, and the machine load was 73-156. The changed probes' runs are listed below for API/E2E.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: desktop left panel: the Runs view rows (Agent, Team, Org), the Workspaces/Projects Team run and Org run rows, and an Org's own Team rows in every view.
- Approved references: autobyteus-378 UIT-005 / disclosure cell; REQ-006, REQ-008.
- Design system / adjacent surfaces reviewed: the Agent arrow (`RunListRow.vue`) and the nested-row arrow (`WorkspaceStableExecutionRow.vue`). The new arrows reuse their classes (14 px, grey, `hover:bg-gray-100`, `focus-visible:ring`).
- Rendered surface used: TESTING.md names browser probes on fixture pages under `nuxt dev`. I served one temporary page (`IMP-09-preview-page.vue`, removed afterwards) of the real components with real CSS and inspected it in Chromium.
- States and interactions inspected: folded and unfolded for every arrow; arrow vs row click; labels and `aria-expanded`; focusability; geometry. All Runs-view arrows sit in one column at the same size. The Workspaces Team and Org run arrows sit where the old icons did, the first item of the row 12 px inside the definition chevron.
- Issues found and corrected: none in the product. Two harness slips in my own preview page were fixed in the page. A viewport capture that still showed rows just after they left was a stale paint (not in the DOM); a full-page capture repainted correctly (see IMP-09 notes).
- Remaining limitations: trusted keyboard activation (Enter/Space on a focused arrow) and the visible focus ring cannot be produced by a script. The component tests prove the arrow's keydown does not reach the row and that the row's own Enter/Space still select. A real-keyboard check belongs to API/E2E (AC-008). There is no before/after comparison against the base build (AC-009).

## Downstream Coverage Hints / Suggested Scenarios

- AC-011 on an isolated desktop instance: Runs view. Check a Team run's arrow selected and not, running and stopped; check an Org run's arrow (it can now fold a selected Org); check the Agent run's arrow. Then Workspaces and Projects: Team run and Org run arrows (no open, no selection change), and an Org's own Team arrow (selection unchanged). Confirm the base build's Team/Org arrows do nothing (the reproduction).
- AC-008 by real keyboard: Tab to each arrow; Enter and Space fold/unfold; on an Org Team row, Enter/Space on the arrow must not select the Team, while on the row they do.
- AC-009: before/after screenshots of the three views.
- The probes changed or now taking another path (probe table): `owner-scoped-file-reads` (B-002, B-003), `delegated-launch-defaults`, `remote-runs-in-tree`, `task-closure-tree` (BR-007), `mobile-definition-avatar-cases`, `mobile-person-avatar-cases`, `mobile-shell-probe` (the L999 case), and `stopped-delegator-views`, `agent-settings-focused-cases`, `large-runs-load-less-cases` (whose Org-arrow branch now fires).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The whole web suite once on the ticket (TESTING.md "Whole suites run once per ticket"), with the replaced-behavior rule: the folders were run here (IMP-02).
- AC-008 (real keyboard), AC-009, AC-011 and the probe reruns above; AC-010 rests on existing coverage (no phone-bundle file changed).
