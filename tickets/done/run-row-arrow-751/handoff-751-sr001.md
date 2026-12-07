# Handoff — autobyteus-751, SR-001: Architecture Design Complete (Small / Low)

- Package: `autobyteus-751`; ticket folder `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751/tickets/in-progress/run-row-arrow-751/`
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/run-row-arrow-751`, `codex/autobyteus-751-run-row-arrow`; base `origin/personal` @ `127bc64358`; finalization target `origin/personal`. Dependencies installed and `nuxt prepare` done in the worktree.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), Task autobyteus-751 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, on the founder's words of 2026-12-07.
- Status: requirements `Approved` (Solution Designer within the direction; founder informed through this result), design `Ready`, `task_size=Small`, `architectural_risk=Low`. Route: direct implementation (handoff rule for Small/Medium + Low).

## The request (the founder, 2026-12-07)

"clicking the arrow on the standalone started agent team does not expand but clicking on the project task manager will do, this is confusing … i feel the behavior should be semilar but its not". Task: find the cause and say it plainly (recent or not); make the arrow behave the same on every run row (agent run with delegated work, team run, Org run, delegated team rows; selected and not, running and stopped; the phone if it shows the list); tests; verify in the desktop app; finalize on `personal`. No release. Do not redesign the list (autobyteus-648). Related: autobyteus-390.

## The cause, plainly

In the Runs view (the founder's view), only an Agent run's arrow is a button. A Team's or an Org's arrow is a picture next to the row's button, so a click on it reaches nothing (`autobyteus-web/components/runList/RunListRow.vue` L21-24); a test even asserts that it is decoration. An Org run there cannot be folded at all. The approved design of that list said the arrow folds and unfolds on every run. Not a recent change: it has been so since the Runs view was added on 2026-11-05 (autobyteus-385, from the autobyteus-378 design). In the Workspaces and Projects views the Team and Org arrows sit inside the row's button, so they open or select the run instead of only folding (older: 2026-09/10). Reproduced with a component test (Agent 2 pass; Team 2 fail; Org 2 fail).

## Decisions made (no founder decision needed)

- DEC-001: the arrow only folds/unfolds, on every row, in all three views — what the approved Runs-view spec, the phone and every nested row already do.
- DEC-002: a click on the row keeps doing what it does today (the founder's 2026-09-20 rule that a Team/Org row click folds stays). The remaining per-kind difference in row clicks is FU-751-02, with a recommendation, for the founder later.
- DEC-003: scope covers the Runs, Workspaces and Projects views and an Org's own Team rows.
- DEC-004: labels reuse existing strings.

## What to build

`design-spec.md` D-1..D-4 and its Change / Refactor Sequence: one real arrow button per row kind calling only its view's toggle (`toggleRun` / `toggleTeam` / `toggleAgentOrgRun` / `toggleAgentOrgTeam`); `toggleTeam` added to `RunListSectionState` and `WorkspaceHistorySectionState`; the Org Team row becomes a `div role="treeitem"` like the other nested rows; stale tests rewritten; probes that click the arrows checked (list in investigation notes). Start from the reproduction: `evidence/repro/RunListRow.arrow-751.repro.spec.ts` (command in the design's Guidance).

## Validation expectations (for implementation, then API/E2E)

- Web unit tests per row kind (AC-001..AC-008), the whole `test:nuxt` once, guards, `typecheck` (both, per TESTING.md).
- AC-010: phone unchanged; the phone probe only if a changed file is in the phone bundle.
- AC-011: an isolated desktop instance of the ticket build — reproduce first on the base build (the Solution Designer could not: machine load 146-168), then verify Agent with delegated work, Team (selected and running, then stopped), Org, delegated Team rows, in the Runs and Workspaces views, with before/after screenshots (AC-009).
- Validation runs in its own detached worktree of the exact commit it names, with its own builds and temp data; the ticket worktree belongs to implementation.

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-751-01, FU-751-02; not yet sent — the Solution Designer sends them when the ticket leaves the team), `evidence/repro/`.
- `docs/design-cases.md`: Cases 42 (autobyteus-695 lesson) and 43 (this ticket), the Solution Designer's design record, committed with this package.
- Project rule files `DESIGN.md`, `TESTING.md`, `RELEASE.md`: not changed.

## Route record

- `get_handoff_rules` (2026-12-07): Small + Low → `/implementation_engineer`. Sent with this file and the four package documents.
