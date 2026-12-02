# Architecture Review Revision Record — application-sdk-npm-publishing (autobyteus-45)

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (SR-003) | SR-001, SR-002, SR-003 | N/A | Fail | AR-001, AR-002, AR-003, AR-004, AR-005 |

## Revision Entries

### ARCH-REV-001 — Baseline: engine-process devkit and npm publishing design

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/tickets/in-progress/application-sdk-npm-publishing/design-review-report.md`
- Review round and trigger: round 1; Solution Designer handoff, 2026-12-02
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`; N/A
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result or what baseline was established: the behavior basis was confirmed, and the structure passes (data contract first, one engine owner, clean dependency direction, publishing path). Targeted fixes are needed to the runner's stop contract (AR-001), the minimum-version rule vs DEC-008 (AR-002), the pre-merge dry run (AR-005), R1 tightness and stale DEC-005 text (AR-003), and "engine process" naming (AR-004).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium), AR-005 (Medium), AR-003 (Low), AR-004 (Low)
- Material classification changes: none; Large / High confirmed
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: DEC-006 (macOS/Windows verified by unit tests only); RSK-002; runner exit after `ready` not described
