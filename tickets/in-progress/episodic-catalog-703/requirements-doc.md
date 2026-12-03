# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-003.
- Requested by: `/project_task_manager`, Task autobyteus-703.
- Approved by: the Solution Designer within the Task's direction. SR-002 (PM, 2026-12-03): the PM had approved the five TESTING.md wordings in the founder's name and withdrew that. A project rule file changes only with the founder's yes, so they are HELD until the PM passes his answer.

## Scope Guardrail

- **In scope:** EC-05, EC-06; the `TaskRoot.topRun` field comment (item 5; not a rule).
- **Held, not in this merge:** the five TESTING.md wordings (items 1, 2, 3, 4, 6), until the founder's yes reaches us through the PM.
- **Out of scope:** other suites; autobyteus-710 and 713; any release.
- **Preserved:** every claim EC-01…EC-07 prove about the catalog; every other TESTING.md rule.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | EC-06 and EC-05 pass in the whole server E2E run and alone, with **the commit that turned each red** and a plain decision: product right under the current model (the test updated, its claim kept: damaged records are left out with a warning), or a product defect (fixed, red test first, reported urgently) |
| REQ-004 | (SR-003) Discovery reports a run folder the same way, with the same root, name, member, Org and subject, whether the catalog finds it by a full pass or by a refresh of the root its journal change maps to. An Org's unit run (direct agent or Team unit) is named as its Org's member wherever the full pass names it so; a damaged or unadmitted Org keeps today's full-pass result (EC-06). Removing an Org run removes its units' entries, whichever pass last wrote them |
| REQ-002 | State whether the memory-maintenance feature (autobyteus-527) is affected, and tell 527's owner through the PM |
| REQ-003 | The `TaskRoot.topRun` field comment in `project-tasks.ts` uses 696's REQ-004 wording (as in `models.ts` and `projects.md`), as one small comment-only commit. **No TESTING.md change** in this ticket's merge |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | A bisect showing the red commit for EC-06, and for EC-05 if it differs; the decision with the contract line it rests on; EC-06 still proves that a damaged record is left out with a warning, using a damage that hides a run on the current model | Bisect logs; the test diff |
| AC-002 | 001 | The whole server E2E run's `episodic-catalog` file green; the file alone green | Run logs |
| AC-003 | 002 | One sentence with its evidence | Report |
| AC-004 | 003 | That commit's diff is exactly the one comment; the branch's diff against the base does not touch TESTING.md | Diff |
| AC-006 | 004 | **Red first:** a server unit/integration test fails on the base and passes after the fix. For each fixture folder, `findRunsOfRoot(rootOf(folder))` gives the same record for that folder as `findRuns()`. Fixtures: a plain agent run; a delegated run; a Team member; an Org direct-agent unit and an Org Team unit's member, each with the Org active and archived; an Org whose container is damaged; an Org not admitted. A catalog test: a journal change in an Org unit's folder leaves the catalog's title and entry as the start pass writes them. An Org delete removes its units' entries after such a refresh. EC-05 passes in repeated runs | Test logs, red on base; EC-05 run 3+ times (the load rule) |
| AC-005 | all | `env -i`, test data, no Docker, the load rule | Logs |
