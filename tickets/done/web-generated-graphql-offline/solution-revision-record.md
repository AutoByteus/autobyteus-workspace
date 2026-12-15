# Solution Revision Record · autobyteus-112 (Task 98 Round 17) · web-generated-graphql-offline

## Revision Index

| ID | Phase | Trigger | Prior → current | Affected | Result |
| --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Standing "urgent first" rule; Round 12 FU-001; Task autobyteus-112 | N/A → Approved | UC-001–004, REQ-001–003, AC-001–004, DEC-001–005 | A test fix, not an environment limit: the scratch HOME hides the corepack cache. No skip. |
| SR-002 | Design | Approved SR-001; E1–E5 | Design N/A → Ready | REQ-001–003 | Small / Low. `corepackEnv()` passes `COREPACK_HOME` and `COREPACK_ENABLE_NETWORK` through. Architecture review first. |

## Revision Entries

### SR-001 — Requirements baseline · 2026-12-15 UTC

- Task 112's direction, constraints and done-when are adopted verbatim.
- Cause shown (SD-01): offline, the base re-downloads pnpm 10.28.1 although it is cached, as root and as uid 65534.

### SR-002 — Initial design · 2026-12-15 UTC

- DEC-002 and DEC-003, with feasibility in SD-01.
- Route: /architecture_reviewer, then implementation, code review, validation, and finalization per DEC-005.
