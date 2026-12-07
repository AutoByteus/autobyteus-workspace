# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-751` (ticket folder `tickets/in-progress/run-row-arrow-751/`)
- Request / ticket: Project Task autobyteus-751, "Left panel: the arrow on a team the user started himself does not expand or collapse it, while the arrow on the Project Task Manager run does"
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751`
- Repository mode: `Git`
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751`, branch `codex/autobyteus-751-run-row-arrow`
- Resolved base remote / branch / revision: `origin/personal` @ `127bc64358bfd6c86b835e15aaa87824cae1f1a3` (fetched 2026-12-07 09:30)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created; `pnpm install --frozen-lockfile --offline` and `nuxt prepare` passed in the worktree
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate, 2026-12-07): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`, `references/handoff.md`; project `TESTING.md` (whole file); design gate: `references/architecture-design.md`, `references/design-principles.md`, project `DESIGN.md` (whole file), `docs/design-cases.md` (head and index)
- Investigation status: Complete (cause reproduced)

## Initial Request And Clarifications

- Original request (the founder, 2026-12-07, relayed by the Project Task Manager with two screenshots): "clicking the arrow on the standalone started agent team does not expand but clicking on the project task manager will do, this is confusing. create one ticket, to software engineering agent tema to find out why and fix it. i feel the behavior should be semilar but its not"
- Task direction: reproduce on an isolated instance; find and explain the cause, and whether it is recent; make the arrow behave the same on every run row (agent run with delegated work, team run, Org run, delegated team rows nested under a run; selected and not, running and stopped; the phone page if it shows the same list); put a behavior choice to the founder only if "the same" needs one; tests, desktop verification, finalize on `personal`. No release. Do not redesign the list (autobyteus-648 is a separate design). Related: autobyteus-390.
- Clarifications received: none needed.
- Initial ambiguity: which left-panel view the screenshots show (Runs, Workspaces or Projects). Resolved below (Runs view).

## Product And Domain Understanding

- Product area: the desktop left panel's run section, three views chosen from its header menu: **Runs** ("Your runs", a flat list, newest first), **Workspaces** and **Projects** (trees grouped by folder or Project). The phone (`/mobile`) has its own run list.
- Affected actors: the founder (every desktop user) folding and unfolding the work under a run.
- Terminology: "arrow" = the chevron (disclosure) at the left of a row. "Fold/unfold" = hide/show the rows under it (an Agent run's delegated work, a Team's members, an Org's members).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-07 | User | Task screenshots `23.png`, `24.png` | What the founder sees | Rows with avatar, bold name, second-line title, Archive/Delete or Stop, age: the **Runs view** row (`RunListRow.vue`), not the Workspaces tree (whose Team run row has no avatar or second line, `RunDefinitionGroups.vue` L222-241) | — |
| 2026-12-07 | Code | `autobyteus-web/components/runList/RunListRow.vue` L9-24 | The arrow cell of a Runs-view row | Agent run with delegated work: a real `<button data-test="run-list-disclosure">` calling `state.toggleRun` (L9-20). Team and Org: `<span aria-hidden="true">` holding the chevron icon (L22-24), outside the main button (L26-65), no handler. A click on it reaches nothing | Cause (E-1) |
| 2026-12-07 | Code | `RunListRow.vue` L222-229; `composables/useWorkspaceHistorySelectionActions.ts` L123-136 | What the row click does | Agent: opens the run, never folds. Team: not selected → opens and unfolds; selected → folds/unfolds (`onSelectTeam`). Org: unfolds if folded, then opens; never folds | E-2 |
| 2026-12-07 | Code | `composables/useRunListDisclosure.ts` L64-67, L80-82, L135-165 | Disclosure owner of the Runs view | `toggleTeam` and `toggleAgentOrgRun` exist; `toggleTeam` is not in `RunListSectionState` (`components/runList/runListSectionContracts.ts` L15-44). Reveal re-opens a run only when the open run's key changes (L154-165) | Design input |
| 2026-12-07 | Code | `components/workspace/history/RunDefinitionGroups.vue` L222-241 | Workspaces/Projects Team run row | The chevron icon (`data-test="workspace-team-run-disclosure"`) is inside the row's main button, which calls `onSelectTeam`: on a Team that is not selected the arrow opens it and leaves it unfolded; it cannot fold it | E-3 |
| 2026-12-07 | Code | `components/workspace/history/WorkspaceAgentOrgHistoryCollection.vue` L38-58, L146-149 | Workspaces/Projects Org run row | The chevron (`agent-org-run-disclosure-<id>`) is inside the main button, whose `openRun` folds/unfolds **and** opens the Org | E-4 |
| 2026-12-07 | Code | `components/workspace/history/AgentOrgRunMemberTree.vue` L31-55, L175-178 | An Org's own Team rows (all three views) | The whole row is one `<button>` with the chevron inside; click folds/unfolds and selects the Team | E-5 |
| 2026-12-07 | Code | `WorkspaceStableExecutionRow.vue` L32-48; `WorkspaceDelegatedRunRow.vue` L35-54, L338-341 | Rows nested under a run (Team members, delegated Agents and Teams) | The arrow is its own `<button>` with `@click.stop` that only emits `toggle`; the row (a `div role="treeitem"`) opens | The pattern the other arrows already follow |
| 2026-12-07 | Code | `components/mobile/runList/MobileRunRow.vue` L2-3, L52-63; `utils/mobile/mobileRunListRows.ts` L102-125 | The phone | Every row kind (Agent, Team, Org, tree rows) with children has a real chevron button that only folds ("The body opens the agent's conversation; the chevron folds") | Phone already consistent; no change |
| 2026-12-07 | Code | `RunListRow.org.spec.ts` L103-114 | Why it stayed | The test asserts the dead arrow: "The chevron is decoration in its own cell; the row's one control is the main button" (`closest('button')` is null) and "Opening an open Org run keeps its members open (it never collapses them)" | Tests to rewrite |
| 2026-12-07 | Code | `WorkspaceAgentOrgDisclosure.spec.ts` L106-156; `RunSectionPanel.spec.ts` L792-811 | Tests of the Workspaces arrows | Assert the Org chevron is inside the primary button; locate the Team disclosure icon | Tests to rewrite |
| 2026-12-07 | Command | `git blame -L 9,24 components/runList/RunListRow.vue`; `git log --diff-filter=A -- components/runList/RunListRow.vue` | Is it recent? | All lines from `0d3c31c4ae` (2026-11-05), "feat(web): Runs \| Workspaces \| Projects views from one header menu …" (autobyteus-385), which brought the Runs list from autobyteus-378 | Not recent: since the Runs view exists (≈1 month) |
| 2026-12-07 | Doc | Product spec `tickets/in-progress/left-panel-super-agents/ui-ux-spec.md` @ `c42d1b64` in `/Users/normy/autobyteus_org/autobyteus-web-design` (the Runs view's normative row spec per `tickets/done/workspace-tree-vs-chooser/requirements-doc.md` L16) | What was approved | L68-69: three zones, "Disclosure cell … chevron … rotated −90° when folded"; L74: focus ring "on the row's main button, **the disclosure** and the fold buttons"; L121 UXJ-004 step 3 "The chevron of a run with delegated work folds or unfolds that work"; L152 UIT-005 "Chevron on a run → Delegated work folded / unfolded" | The approved design says the chevron folds; the Team/Org implementation deviated |
| 2026-12-07 | Memory | Founder 2026-09-20 (solution designer run `solution_designer_b1a3b7b01d35499d9fa06baf799a2046`, `work_journal_000019.md` L412) | Earlier founder rule on row clicks | "when i click a agent team history row, it can expand or collapse. but for agent org … only when i click the chevron … i want to have the same behavior. that is when i click that specific row, then it will expand, or collapse" (Workspaces tree; ticket ORG-HISTORY-UNIFIED-ROW made the Org chevron part of the row button) | Row clicks that fold stay (preserved) |
| 2026-12-07 | Command | `git log -S'agent-org-run-disclosure-' -- WorkspaceAgentOrgHistoryCollection.vue`; `git blame -L 222,234 RunDefinitionGroups.vue` | Age of the Workspaces arrows | Org disclosure id since `6ed3e38b29` (2026-09-16), chevron moved into the row button by ORG-HISTORY-UNIFIED-ROW (2026-09-21); Team run row lines from `97706524b1` (2026-10-31) | Not recent |
| 2026-12-07 | Code | `stores/runSectionModeStore.ts` L26 | Which view is default | Workspaces unless the user saved Runs or Projects; the founder uses Runs | — |
| 2026-12-07 | Code | grep of `autobyteus-web/tests/e2e` for `workspace-team-run-disclosure`, `agent-org-run-disclosure-`, `agent-org-team-row-` | Probes that click these arrows | `delegated-launch-defaults-probe.mjs` L440/L464, `owner-scoped-file-reads-probe.mjs` L593/L609, `remote-runs-in-tree-probe.mjs` L297-311, `stopped-delegator-views-probe.mjs` L654, `task-closure-tree-probe.mjs` L602 ("disclosure only: no context hydration"), `large-runs-load-less-cases.mjs` L294, `agent-settings-focused-cases.mjs` L257-291, and several `agent-org-team-row-` probes | Implementation checks each against fold-only arrows (TESTING.md "A behavior removed or replaced") |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger | Current Supported Product Behavior Path | Current Outcome / Invariants | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Click the arrow of an Agent run with delegated work (Runs view) | `run-list-disclosure` button → `useRunListDisclosure.toggleRun` | Delegated rows hide/show; nothing opens | E-1; repro cases 1-2 pass | Reproduced |
| BEH-002 | User | Click the arrow of a Team run (Runs view), selected or not | The click lands on a `span aria-hidden` with no handler | **Nothing happens** (the founder's 24.png) | E-1; repro cases 3-4 fail | Reproduced |
| BEH-003 | User | Click the arrow of an Org run (Runs view) | Same dead span | Nothing happens; and since the Org row click only unfolds, a Runs-view Org run **cannot be folded at all** | E-1, E-2; repro cases 5-6 fail | Reproduced (arrow); Read (row click) |
| BEH-004 | User | Click the arrow of a Team run (Workspaces/Projects) | Arrow is inside the row button → `onSelectTeam` | Not selected: opens the Team (unfolds, never folds). Selected: folds/unfolds | E-3 | Read |
| BEH-005 | User | Click the arrow of an Org run (Workspaces/Projects) | Arrow is inside the row button → `openRun` | Folds/unfolds and opens the Org | E-4 | Read |
| BEH-006 | User | Click the arrow of an Org's own Team row (any view) | Arrow is inside the row button → `selectTeam` | Folds/unfolds and selects that Team | E-5 | Read |
| BEH-007 | User | Click the arrow of a row nested under a run (Team member with delegated work, delegated Agent or Team) | Own button, `@click.stop`, emits `toggle` | Folds/unfolds only | `WorkspaceStableExecutionRow.vue` L32-48, `WorkspaceDelegatedRunRow.vue` L35-54 | Read |
| BEH-008 | User | Click a row (not its arrow) | `RunListRow.open`; `RunDefinitionGroups` team button; `openRun`; `selectTeam`; nested rows' `activate` | Opens the run (Team rows: a selected Team also folds/unfolds; Org rows: Runs view unfolds, Workspaces folds/unfolds) | E-2, E-4, E-5 | Read |
| BEH-009 | User | Tap the chevron on the phone | `MobileRunRow` `mobile-run-toggle` → `tree.toggle(fold)` | Folds/unfolds every row kind; the body opens | `MobileRunRow.vue` L52-63 | Read |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Design Implication |
| --- | --- | --- | --- |
| `components/runList/RunListRow.vue` (253 lines) | One Runs-view row: arrow cell, main button, actions, nested tree | REQ-001, REQ-002 | Arrow cell becomes one real button for every row kind that has rows under it |
| `components/runList/runListSectionContracts.ts` | `RunListSectionState` | — | Needs `toggleTeam` (the owner, `useRunListDisclosure`, already has it) |
| `components/runList/RunListPanel.vue` L205-237 | Builds the Runs view's section state | — | Passes `disclosure.toggleTeam` |
| `components/workspace/history/workspaceHistorySectionContracts.ts` | `WorkspaceHistorySectionState` (Workspaces/Projects) | REQ-003 | Needs `toggleTeam` (owner `useWorkspaceHistoryTreeState.toggleTeam` L253, and `useProjectsTreeState`) |
| `RunDefinitionGroups.vue`, `WorkspaceAgentOrgHistoryCollection.vue`, `AgentOrgRunMemberTree.vue` | Workspaces/Projects Team run row, Org run row, Org Team rows | REQ-003..005 | Arrow moves out of the row button into its own button |
| `localization/messages/{en,zh-CN}/workspace.ts` L283-284 | `workspace.history.hierarchy.expand/collapse` "Expand {{name}}"/"Collapse {{name}}" | REQ-006 | Reused as the Team/Org arrow label; no new strings |

## Structural And Payload Surface Inventory

- Payload or content surfaces: none (no stored or exchanged data changes).
- Structural surfaces: five Vue components and two section-state contracts in `autobyteus-web` (renderer only). No server, GraphQL, store or persistence change.
- Potential structural impacts: API/contract change — No; persistence — No; security — No; concurrency/lifecycle — No; deployment — No.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| Component reproduction with the real `RunListRow` and the real `useRunListDisclosure` (child trees stubbed): `cp tickets/in-progress/run-row-arrow-751/evidence/repro/RunListRow.arrow-751.repro.spec.ts autobyteus-web/components/runList/__tests__/ && pnpm -C autobyteus-web exec cross-env NUXT_TEST=true vitest run components/runList/__tests__/RunListRow.arrow-751.repro.spec.ts --maxWorkers=1` (on base `127bc64358`) | Click the arrow of an Agent run with delegated work, a Team run and an Org run, each selected and not selected | Agent: 2/2 pass (arrow flips the delegated rows, opens nothing). Team: 2/2 fail ("the team arrow changed nothing"). Org: 2/2 fail ("the org arrow changed nothing") | `Reproduced` | REQ-001, REQ-002 | `evidence/repro/RunListRow.arrow-751.repro.spec.ts`, `evidence/repro/repro-on-base-127bc64358.txt` |

- Isolated desktop reproduction: not run by the Solution Designer. The machine's load was 146-168 on 10 cores (`uptime`, 09:41-09:42), above TESTING.md's threshold of 20 for a heavy run (an isolated-app build). The component reproduction proves the cause with the real row and disclosure owner; the desktop reproduction on the base build and the verification on the ticket build are part of API/E2E's validation (AC-011).
- Running vs stopped: the arrow's handler does not read the run's status (E-1, E-3..E-5), so status cannot change the outcome; validation still covers both (AC-011).
- Temporary diagnostics: None. The reproduction spec was copied into `__tests__` only for the run and removed afterwards; the canonical copy is in `evidence/repro/`.
- Reproduction for implementation to start from: `evidence/repro/RunListRow.arrow-751.repro.spec.ts` (command above). Implementation moves it into `components/runList/__tests__/` as a durable test; it must pass after the fix.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder, 2026-12-07 | Arrow on a Team he started does nothing; arrow on the PTM run works; "the behavior should be similar" | Direct, with screenshots | REQ-001..REQ-005 | None |
| Founder, 2026-09-20 | A click on a Team or Org row (Workspaces tree) folds or unfolds it | Direct | Row clicks that fold are preserved (REQ-007) | Whether every row kind's click should fold the same way: FU-751-02 |
| Approved Product spec for the Runs view (autobyteus-378, approved 2026-11-05) | "The chevron of a run … folds or unfolds" (UIT-005) | Approved spec | REQ-001, REQ-002 restore it | None |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| HTML interactive content | WHATWG HTML: a `<button>` may not contain another interactive element | The arrow cannot become a button while it sits inside the row's `<button>`; it must be a sibling | — | None |
| WAI-ARIA disclosure / treeitem pattern | WAI-ARIA APG | A disclosure control carries `aria-expanded` and is reachable by keyboard | The existing Agent arrow and nested rows already follow it | None |

## Persisted Data And State Facts

- Not affected. Fold state is session-only renderer state (`useRunListDisclosure`, `useWorkspaceHistoryTreeState`); nothing is stored.

## Product Design Request Context

- Product Design request in the current input: `Not stated`. The Task says not to redesign the list (autobyteus-648). The arrow's look stays as it is.

## Product Design Findings

- N/A — no Product Design round. The governing approved spec for the Runs view row is the autobyteus-378 spec cited in the Source Log.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/repro/RunListRow.arrow-751.repro.spec.ts` | Solution Designer | Reproduction implementation starts from | Runs view top-level rows | REQ-001, REQ-002; AC-001..AC-003 | Current | Evidence, not behavior-defining |
| `evidence/repro/repro-on-base-127bc64358.txt` | Solution Designer | Its output on the base | — | same | Current | Evidence |
| `/Users/normy/autobyteus_org/autobyteus-web-design` `c42d1b64:tickets/in-progress/left-panel-super-agents/ui-ux-spec.md` | Product (external) | Approved Runs view row spec (UIT-005) | Read only | REQ-001, REQ-002 | Approved 2026-11-05 (autobyteus-378/385) | Already approved; this ticket restores it |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Probes that click `workspace-team-run-disclosure` or `agent-org-run-disclosure-*` to **open** a run would no longer open it | A probe could silently test less | Implementation lists each (Source Log) and adjusts any that relied on opening; API/E2E reruns the ones it touches | Open (implementation) |
| RSK-002 | Risk | A selected Team folded by its arrow could be unfolded again by the Runs view's reveal while that reveal is still pending (its focused member's row not yet built, `useRunListDisclosure.ts` L124-128) | Rare: only in the first moments of opening a Team | Accepted; the reveal settles once and does not re-run for the same open run | Accepted |

## Architecture Investigation Findings

- Disclosure state owners: Runs view `useRunListDisclosure` (`toggleRun`, `toggleTeam`, `toggleAgentOrgRun`, `toggleAgentOrgTeam`, `toggleAgentOrgTaskTeam`); Workspaces `useWorkspaceHistoryTreeState` (`toggleTeam` L253, `toggleAgentOrgRun` L349, `toggleAgentOrgTeam` L353); Projects `useProjectsTreeState`. All toggles exist; only the views do not call them from the arrow.
- The pattern every working arrow uses: the arrow is a sibling `<button>` (not inside the row's own button) whose click only calls the owner's toggle; nested rows add `@click.stop` because their row is a clickable `div role="treeitem"` (`WorkspaceStableExecutionRow.vue` L19-48).
- Reveal: the Runs view and Workspaces tree unfold the open run's ancestors when the open run changes (`useRunListDisclosure.ts` L154-165; `useWorkspaceHistoryTreeState.ts` L317-332); they do not re-unfold a run the user folded while it stays open.

## Requirement Implications

- The arrow's intended behavior is already approved (autobyteus-378 UIT-005; the phone; every nested row): it folds or unfolds, nothing else. The bug is that three top-level row kinds do not follow it. No new product behavior is needed, so no user decision is needed for the arrow.
- What a row click does differs by row kind today. The Task does not ask to change it, and the founder asked on 2026-09-20 for row clicks that fold; it is preserved and recorded as FU-751-02.

## Notes For Architecture Design

- Map SCN-001..SCN-006 to the five components above; keep the toggles' owners; add `toggleTeam` to both section-state contracts.
- Keep every existing `data-test` id on the new arrow buttons so the probes still find them.
