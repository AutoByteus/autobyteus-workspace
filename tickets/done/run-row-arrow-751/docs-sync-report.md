# Docs Sync Report — autobyteus-751

## Scope

- Ticket: autobyteus-751 (the run-row arrow only folds), `task_size=Small`, `architectural_risk=Low`, direct route (no architecture or code review)
- Trigger: API/E2E Pass `API-REV-001` (96%)
- Bootstrap base reference: `origin/personal` `127bc64358`
- Integrated base reference used for docs sync: `origin/personal` `d93be6519b`, merged as `6a2b37bba6`
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- Summary: two long-lived docs still described the old behavior (the arrow as part of the row's button), and no doc stated the rule the change establishes.
- Why this should live in long-lived project docs: every new row kind with rows under it has to follow the same rule; the defect came from building it for one kind only.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_orgs.md` | Describes the Workspaces Org run row's chevron | Updated | Said the chevron is presentational, "not a second focus target or independently labeled button": the opposite of the new behavior |
| `autobyteus-web/docs/agent_execution_architecture.md` | Describes the team-run row's chevron | Updated | Said the row button is "the single interaction boundary". The nested-row paragraphs (task Teams, "only its chevron folds it") stay true: those arrows did not change |
| `autobyteus-web/docs/workspace_layout.md` | Describes the three left-panel views | Updated | New short section "Run-row arrows" |
| `autobyteus-web/docs/projects.md` | Projects view and delegated-row disclosure | No change | Its disclosure statements are about Project rows and delegated rows, both unchanged; it already says there is no Org group |
| `autobyteus-web/docs/agent_teams.md`, `remote_access.md`, `agent_management.md` | Name run rows or the phone list | No change | Nested and phone arrows are unchanged |
| `docs/design-cases.md` | The ticket adds Cases 42 and 43 (Solution Designer) | No change by delivery | Numbers follow Case 41 on the merged tree; no duplicate |
| `DESIGN.md` | Checked against the final change | No change | No rule or convention of it changed |
| `TESTING.md` | Checked against the final change and the reports | No change | No command or layer changed; the reports record none that no longer works |
| `RELEASE.md` | Followed for finalization | No change | Two stale facts noticed: see "Proposed guide fixes" in the release/deployment report |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/workspace_layout.md` | New section | The arrow rule for all three views, its owners, its labels, and what a row click does per kind | One place for the rule |
| `autobyteus-web/docs/agent_orgs.md` | Rewrite of one paragraph | The Org run row has two sibling controls; the mounted Team row follows the same rule | Old text was false |
| `autobyteus-web/docs/agent_execution_architecture.md` | Rewrite of one bullet | The team-run row has an arrow button and a row button | Old text was false |

The row-click statements were checked against `RunListRow.vue` (`open`), `useWorkspaceHistorySelectionActions.ts` (`onSelectTeam`), `WorkspaceAgentOrgHistoryCollection.vue` (`openRun`) and `AgentOrgRunMemberTree.vue` (`selectTeam`).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Disclosure arrows | The arrow is its own button, calls only the fold owner, and never opens or selects | `requirements-doc.md` DEC-001..004, `design-spec.md` D-1..D-4 | `workspace_layout.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Decorative Team/Org chevron span in `RunListRow.vue` (`run-list-row-chevron`) | One `run-list-disclosure` button for every kind with rows under it | `workspace_layout.md` |
| Chevron icons inside the Team run, Org run and Org Team row buttons | Their own arrow buttons | `workspace_layout.md`, `agent_orgs.md`, `agent_execution_architecture.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization into `personal`
- Notes: documentation-only edits after the merge; no code changed by delivery.
