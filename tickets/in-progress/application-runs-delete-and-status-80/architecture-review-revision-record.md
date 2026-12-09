# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `handoff-sr-003.md` | SR-003 (SR-002 paused, no result) | N/A | Fail | 9.2; categories 2 and 4 at 7 | AR-001, AR-002, AR-003, AR-004, AR-005 |

## Revision Entries

### ARCH-REV-001 — First review of SR-003 (one run machinery, deletion, status)

- Canonical design review report: `tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`
- Review round and trigger: round 1; Solution Designer's Architecture Design Complete for SR-003 (Large / High).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-sr-003.md`; N/A.
- Relevant solution revision IDs: SR-003. SR-002's review was paused at the Solution Designer's request on 2026-12-09 before a result, so no SR-002 review result exists.
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What was established: the merge's core holds. One manager decides a run's profile from its own record, the Application profile keeps integrations out structurally, the scope owns the profile's lifecycle, and the two policy instances are a deviation whose reason holds. Open:
  - SR-002's deletion design exists only in git history (AR-001);
  - a cross-run delivery path reaches app team members after the merge, before the planned router rule (AR-002);
  - the claim that nothing restores app runs at startup is false (AR-003);
  - two Low statement and inventory gaps (AR-004, AR-005).

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (Low), AR-005 (Low).
- Material classification changes: None.
- Score change: baseline 9.2. Category 1 = 8, category 2 = 7, category 4 = 7, all others 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: team-run removal not prototyped; FU-002 (dead `getAgentRunResumeConfigService`) recorded.
