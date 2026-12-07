# Implementation Revision Record — autobyteus-751

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-751-sr001.md`, SR-001 | N/A | `Initial Baseline` | SR-001 | Every run-row arrow is a fold-only button; `d6aa025849` |

## Revision Entries

### IR-001 — Every run row's arrow folds and unfolds, and only that

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/run-row-arrow-751/handoff-751-sr001.md`, SR-001 (direct implementation, Small / Low)
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implementation complete at `d6aa025849`; implementation-scoped checks IMP-01..IMP-09 pass; ready for direct API/E2E
- Related solution revision IDs: SR-001
- Related architecture-review / code-review / API/E2E / delivery revision IDs: N/A
- Why this baseline is recorded: the first implementation of the SR-001 design (D-1..D-4)
- Approved behavior or requirement IDs affected: BEH-002..BEH-006 changed; BEH-001, BEH-007..BEH-009 preserved; REQ-001..REQ-008
- Implementation delta: the Runs-view arrow is one button for Agent/Team/Org calling the kind's toggle. `toggleTeam` is added to both section-state contracts and builders. The Workspaces/Projects Team and Org run arrows move out of the row buttons. The Org Team row becomes a `div` treeitem with its own arrow button. Dead scoped styles are removed from `WorkspaceAgentOrgHistoryCollection.vue`. Stale tests are rewritten, and new arrow cases are added. Probes are adjusted where the arrow moved or a generic loop would double-toggle.
- Changed files or areas: `autobyteus-web/components/runList/{RunListRow.vue,RunListPanel.vue,runListSectionContracts.ts}`, `autobyteus-web/components/workspace/history/{RunDefinitionGroups.vue,WorkspaceAgentOrgHistoryCollection.vue,AgentOrgRunMemberTree.vue,RunSectionPanel.vue,workspaceHistorySectionContracts.ts}`, their specs, three e2e fixture pages, six probes
- Local validation and result: IMP-01 (reproduced on base: 4 fail / 2 pass) → IMP-02 (391 tests pass), IMP-03/05 typechecks pass, IMP-04, IMP-06 guards, IMP-07/08 probe checks, IMP-09 rendered check: all pass
- Next recipient or routing: `/api_e2e_engineer` (direct route)
- Remaining limitations or risks: real-keyboard activation and focus ring not exercised (AC-008 by keyboard is API/E2E's); no isolated desktop run (AC-009, AC-011); the probes in the handoff's probe table were not run; RSK-002 accepted
