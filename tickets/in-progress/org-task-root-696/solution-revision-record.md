# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-001 | Task autobyteus-696 from `/project_task_manager` (2026-12-02) | N/A | The cause was read in code (autobyteus-29's units: a unit-delegated Task's `topRun` is the unit run, not listed on its own); requirements approved within the direction; design complete, Small / Low, direct | all |

## Revision Entries

### SR-001

- **Cause (to be confirmed by AC-003):** since `dc9df13941` (autobyteus-29), an Org unit is the delegating run (CM-3). `topOf` stops at the unit, and the web looks for it among standalone runs, so the root is never openable.
- **Decision:** the product is wrong, not the probe (SR-080 and CM-3 agree on where the row lives). Fix the `topRun` resolver to answer the container for a unit-run top.
- **Classification:** Small / Low, direct.
- The bisect runs are the implementation's first step, because the machine load (about 140) made heavy runs unsuitable during design.

### SR-001 addendum: the PM's audit (2026-12-02)

- The audit of places that look up an Org member's run as if it were a standalone run is recorded in `follow-ups.md` FU-001:
  - three web lookups to verify;
  - the ones already Org-aware;
  - the one 696 fixes (the Task card).
- Scope unchanged: fix only the Task card.
- **Agent and Team delegators:** the same resolver serves them, and only a unit-run top changes. SDV-06 reruns all 12 openings: Agent, Team and Org delegators × agent and Team worker × the Workspace panel and the Projects page.
