# Solution Revision Record · autobyteus-109 (Task 98 Round 14) · package-root-and-computer-folder-tests

## Revision Index

| ID | Phase | Trigger | Prior → current | Affected | Result |
| --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Standing "urgent first" rule; Round 12 FU-001; Task autobyteus-109 | N/A → Approved | UC-001–003, REQ-001–003, AC-001–004, DEC-001–005 | Both tests stand in their machine fact only where the machine lacks it; no src change |
| SR-002 | Design | Approved SR-001; E1–E5 | Design N/A → Ready | REQ-001–003 | Small / Low; probe-gated EACCES spies; `/System` module mock; architecture review first |
| SR-003 | Requirements + design | Implementer Design Impact: base moved to 21ca4244b7; autobyteus-27 `71f7cdc9c0` already fixed the `/System` case | Approved → Approved (amended); Ready → Ready (revised) | REQ-002 (met by base), AC-003 (dropped), AC-004 (one file), DEC-003 (withdrawn), Intended Change 2 (withdrawn) | Ticket diff = unreadable-package-root.test.ts only; re-review by the Architecture Reviewer |

## Revision Entries

### SR-001 — Requirements baseline · 2026-12-15 UTC

- Task 109's done-when adopted verbatim; both causes confirmed; both stand-ins shown feasible (E5).

### SR-002 — Initial design · 2026-12-15 UTC

- DEC-002, DEC-003. Note: `/System` fails on any Linux machine, not only containers (E3).
- Route: /architecture_reviewer, then implementation, code review, validation, finalization per DEC-005.

### SR-003 — Base moved; `/System` already fixed upstream · 2026-12-15 UTC

- Verified by the Solution Designer: `71f7cdc9c0` is an ancestor of origin/personal `21ca4244b7`; the file guards the real `/System` assertion on darwin (:88) and tests the macOS never-list on simulated folders (:103–133); `src/computers/computer-folder-refusals.ts` unchanged between `6e92767800` and `21ca4244b7`; the ticket head's diff against the tip outside tickets/ is `unreadable-package-root.test.ts` only (+46 −2).
- Requirements amended within the "urgent first" rule (less change, same done-when). Design revised: Intended Change 2 withdrawn.
- Route: the revised design to /architecture_reviewer (DEC-004); on its pass the implementer's existing handoff goes to /code_reviewer and /api_e2e_engineer.
