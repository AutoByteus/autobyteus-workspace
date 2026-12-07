# Code Review Revision Record — followups-685 (autobyteus-685)

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | API/E2E Failure-Origin Review; API-REV-H Fail (AC-H1, B-008) | N/A | Fail — Local Fix (implementation) | CR-H-001 |

## Revision Entries

### CRR-001 — Round H failure origin: a pick between the open's route guard and its scope

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 1 (the first code-review result for this ticket; Round H is direct)
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Round H"; API-I03 (B-008, 3 of 9), API-I02 X3
- Relevant solution revision IDs: SR-019
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-H1
- Relevant API/E2E revision IDs: API-REV-H
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, Local Fix owned by implementation
- What changed in the review result and why: confirmed from the code and the d2 trace that `useWorkspaceRouteSelection`'s `onBeforeRouteUpdate` clears the intent token before the route, and so the Org's scope, updates; `useRightSideTabs` reads the token at the pick, so a pick in that gap counts as "no open" and the default takes the tab back. The comment at `useRightSideTabs.ts:27–30` and the spec's first new case assume the token lives until the scope arrives.
- Supported product scenario / material-premise basis changes: S-H1 (REQ-H1's case) supported; S-H2 (a Team member opened while an Org is shown) affected by the same order. OBS-H-1 held for evidence (no reachable path).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-H-001; follow-up FU-H-1 (OBS-H-3, non-urgent)
- Material score or classification changes: N/A (failure-origin round); Small/Low unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: B-008 shows the gap only under load; X3 as a durable spec is the deterministic guard. B-009 awaits test-code review after a passing round.
