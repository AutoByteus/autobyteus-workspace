# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-708.
- Approved by: the Solution Designer within the Task's direction.

## Scope Guardrail

- **In scope:** case 1, case 2, FU-707-03.
- **Out of scope:** autobyteus-703 and 710, any release, project rule files.
- **Preserved:** the resume rule the case states; old runs' files stay readable after their migration.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | Case 2 proves its rule on the current product. An interrupted context-file locator migration (a real crash after a trace commit) resumes without a journal, converts what is still old, never overwrites a later current write, and leaves no backup. The case's injected crash really happens. If the migration no longer converts an old Team member trace, that is a **product defect**: report it at once and fix it, red test first |
| REQ-002 | Case 1 proves on the current model that a copied, retained duplicate-address package converts and serves its files. It reads no field the product removed (`taskExecutions`) |
| REQ-003 | The token-usage E2E writes no `DB_TYPE` / `DATABASE_URL` into its `.env`, and uses `serverDatabasePath` where it needs the database path |
| REQ-004 | For each case: the commit range where it turned red, and who was right, said plainly |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | With the gate on: case 2 passes, the injected SIGKILL is seen in its log, and the resume assertions hold. If (A) holds, it was red first with the product cause named | Gate run logs; trace notes |
| AC-002 | 002 | Case 1 passes on the current model | Gate run log |
| AC-003 | 003 | The token-usage E2E passes without those lines | Run log |
| AC-004 | 004 | Bisect logs or a reasoned range with each case's decision | Trace notes |
| AC-005 | all | `env -i` with an allowlist; test data only; no Docker; the load rule | Logs |
