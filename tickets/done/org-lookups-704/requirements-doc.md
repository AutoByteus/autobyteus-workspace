# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-704.
- Approved by: the Solution Designer within the Task's direction. Under CM-3 ("the view, rows and history compose the units into today's Org") and SR-080, an Org's members are shown inside their Org and never as standalone runs.

## Scope Guardrail

- **In scope:** L-1, L-2, L-3 and FU-004's two doc spots.
- **Out of scope:**
  - showing Orgs in a Project's run list, if that was never the product's behavior (a product question for the founder, recorded instead);
  - autobyteus-703 and 710;
  - any release.
- **Preserved:** Agent and Team runs' behavior in each lookup.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | On the Workspace page and the phone, an open view of an Org member never adds a stray top-level row: the member stays inside its Org (L-2) |
| REQ-002 | "Show Task in Projects" from a worker an Org member delegated chooses that Task's board and highlights its card, as for Agent and Team delegators (L-3) |
| REQ-003 | After an Org or Org-member run is stopped or removed, the Projects page shows the right state. If Orgs are listed under a Project, they are listed right. If they never were, that is recorded with its evidence as a product question (L-1) |
| REQ-004 | FU-004: the `topRun` doc comment states the Org case (the container when the delegation's top is a unit run) and drops the clause no producer uses; `projects.md` lists `displayName` and `openTarget` |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | An Org whose manager delegates; open a member's view (desktop and phone): the run tree shows no extra top-level row. Red on the base if L-2 holds; green after. A probe case keeps it proven | Probe (reuse SDV-06's setup); a store spec |
| AC-002 | 002 | "Show Task in Projects" from an Org-member-delegated worker's row: the board and the highlighted card. A probe case | Probe |
| AC-003 | 003 | The Projects page after stopping or removing an Org run: the right state; the before-29 behavior for Orgs under a Project stated with evidence | Probe; trace notes |
| AC-004 | 004 | The two doc spots, checked against the code | Diff |
