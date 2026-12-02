# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-696 (autobyteus-688's urgent FU-003; the founder's rule: a failure no ticket caused is its own ticket the same day).
- Approved by: the Solution Designer within the Task's direction. The intended behavior is already decided: SR-080 of autobyteus-461 ("a worker opens from its Task's card", every delegator kind) and CM-3 ("the view, rows and history compose the units into today's Org"). The user is informed through the PM.

## Scope Guardrail

- **In scope:** the Task card's openable worker (the Projects panel on the Workspace page, and the Projects page) for Tasks an Org, or one of its units, delegated.
- **Out of scope:** the Org model itself, the delegation tree's `topOf`, other probe cases, any release.
- **Preserved:** Agent and Team delegators' behavior; the `topRun` field's shape (`{ kind, runId }`) in GraphQL and the Projects change feed; CM-3.

## Requirements

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-001 | A user can open, from its Task's card, the worker of a Task that an Org delegated (through any of its units, an agent unit or a Team unit, at any depth below it). This works on the Workspace page's Projects panel and on the Projects page, for an agent worker and a Team worker, exactly as for an Agent or Team delegator | SR-080; CM-3 |
| REQ-002 | The cause is named with its commit, proven by SDV-06 (Org) red after and green before it | The Task |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | SDV-06 passes for all three delegator kinds × agent and Team worker × both surfaces (12 openings). Red on the current base for Org, green with the fix | Probe runs (red, then green) |
| AC-002 | 001 | A server spec: a Task delegated by an Org's agent unit, and one by its Team unit, has `topRun = { kind: "agent_org", runId: <the Org run> }`; an Agent or Team delegator's `topRun` is unchanged; the Projects change feed carries the same value | Specs |
| AC-003 | 002 | SDV-06 (Org) on `cb5e1c80f3` (before autobyteus-29's merge) passes and on `dc9df13941` fails, or the true commit if it differs, recorded with logs | Probe runs |
| AC-004 | all | The Projects panel's unit specs pass; the whole suites run once by API/E2E per TESTING.md | Suites |
