# Code Review Revision Record

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record indexes each completed review result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 (F-01) | N/A | Fail — `Local Fix` (implementation) | CR-001 (F-01) |

## Revision Entries

### CRR-001 — Failure origin of F-01: four AGY_LIVE tests left on the retired model

- Canonical review report updated: `tickets/in-progress/agy-live-model-706/code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 1
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` "Failure F-01" (API-04); REQ-001/AC-001, REQ-002/AC-002
- Relevant solution revision IDs: SR-001
- Relevant architecture-review revision IDs: N/A (direct route)
- Relevant implementation revision IDs: IR-001 (`8323e56037`)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail` — `Local Fix`, implementation-owned
- What changed in the review result and why: this is the initial result.
  - `agy-production-live`, `agy-restore-live`, `agy-mcp-team-live` and `agy-image-input-live` run the real `agy` under `AGY_LIVE=1`, but still hard-code `gemini-3.8-flash-low`. `agy-image-input-live` also reads a second override, the environment variable `AGY_LIVE_MODEL`.
  - REQ-002 and the design's step 2 cover them; the handoff filed them as historical data.
  - API-04 fails with `AGY_MODEL_UNAVAILABLE`.
- Supported product scenario / material-premise basis changes: None.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001
- Material score or classification changes: N/A
- Recommended recipient: implementation engineer. Then API/E2E, then the test review.
- Remaining risks or uncertainty: none beyond the planned live repeats.
