# Architecture Review Revision Record — autobyteus-770

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete for T-1 (macOS) | SR-005 (SR-004 baseline) | N/A | Fail (Design Impact) | 9.3; 8 (categories 5, 6, 11) | AR-001…AR-008 |

## Revision Entries

### ARCH-REV-001 — Initial review of T-1: sound core, four Medium gaps

- Canonical design review report: `tickets/in-progress/autobyteus-770-computers-without-docker/design-review-report.md`
- Review round and trigger: round 1; Solution Designer handoff `handoff-architecture-review-SR-005.md` (2026-12-11), branch @ `57546c22ee`
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md`; N/A
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result or what baseline was established:
  - **Verified as sound:** the two queues and their order (`ensureRunning` and `stop` enqueued only inside `serialized` steps; no engine-queue item waits on the manager's tail); `onStopped` as a generic notification; the composition move (`stopAll` still precedes `computers.release`); contract v3 with the role-derived container rule; removal of the Docker Desktop path; the isolation (P-3).
  - **Module graph** (madge @ `57546c22ee`): `extensions` imports only `distribution`, so the new edge `computers → extensions` closes no cycle.
  - **Base drift:** 81 commits, none in the touched source folders.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, category 11): the not-offered refusal depends on a catalog entry in memory.
  - AR-002 (Medium, category 11): the package's install/update lifecycle is undesigned for the node's stop and for a failed Update.
  - AR-003 (Medium, category 6): the planned dependency graph is not explicit.
  - AR-004 (Medium, category 5): `updateOf` keeps a third copy of the availability rule.
  - AR-005 (Low, category 11): the walk row on removing a starting record is inaccurate.
  - AR-006 (Low, category 7): the "updating" refusal message is unreachable from `unavailable()`.
  - AR-007 (Low, category 9): the migration's folder name and prerequisite.
  - AR-008 (Low, category 1): stale "rootless" wording.
- Material classification changes: N/A
- Score change and the resolved or new findings behind it: baseline 9.3. Categories 5, 6 and 11 are at 8; categories 1, 7 and 9 are at 9.5.
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: U-5 (folders on other volumes under `/Volumes`) needs one API/E2E check; the 752 starting-removal race is unchanged.
