# Code Review Revision Record

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record indexes each completed review result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 (F-01) | N/A | Fail — `Local Fix` (implementation) | CR-001 (F-01) |

## Revision Entries

### CRR-001 — Failure origin of F-01: RC-13's counts let 638's boot restore stand in for the reply wake

- Canonical review report updated: `tickets/in-progress/small-reds-725/code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 1
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` "Failure F-01"; AC-A1 / REQ-A1 (RC-13)
- Relevant solution revision IDs: Round A's
- Relevant architecture-review revision IDs: N/A (direct route)
- Relevant implementation revision IDs: IR-001 (`056f117a23`)
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail` — `Local Fix`, implementation-owned
- What changed in the review result and why: this is the initial result.
  - Moving the launch counts before `alpha.start()` lets the 638 boot restore of the running solo delegator and Team (and Org) roots satisfy the reply-wake and the cold Team-link-wake assertions. That loosens them, against the Preserved line.
  - The fix: counts after the start again, and the roots out of the running state before each stop, so only the reply or the link can relaunch them. Escalate as `Design Impact` if that setup is impossible.
- Supported product scenario / material-premise basis changes: SC-1 (reply wake of a root that is not running) and SC-2 (638 boot restore) are both current behavior.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001
- Material score or classification changes: N/A
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty: RC-12 is in Round C; autobyteus-727 is filed.
