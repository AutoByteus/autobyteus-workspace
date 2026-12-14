# Architecture Review Revision Record — autobyteus-844

The latest `design-review-report.md` is authoritative. This record keeps one entry per review round.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, the Solution Designer's handoff at `110b4635ce` | SR-002, SR-003 | N/A | Fail (Design Impact) | 9.5; 8 (categories 6, 8, 11) | AR-001, AR-002, AR-003 |

## Revision Entries

### ARCH-REV-001 — baseline: contract and sequence hold; one cycle, one default-continue gap, one unstated shared shape

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch/tickets/in-progress/autobyteus-844-app-runtime-switch/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's handoff (`architecture-review-handoff.md`)
- Triggering role, report path, and finding IDs: Solution Designer; N/A
- Relevant solution revision IDs: SR-002 (requirements), SR-003 (design)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, Design Impact
- Baseline established:
  - Verified against the code and the prototype:
    - contracts A–E;
    - v1 frozen for installed apps, and an old server ignoring `version`;
    - the two-call sequence (R-12, the open-failure check, one claim; AC-005 across devices);
    - the `AgentNoticeTarget` split and `notice: null` (only two implementers);
    - page-token access.
  - An import graph of the server at `110b4635ce`, checked at depths 1–3.

#### Prior Finding Resolution

None.

- New finding IDs:
  - AR-001: the options service in `available-agent-runtimes` importing model-routing closes a cycle;
  - AR-002: an app with its own `send` and no `continueTurn` gets the default continue, against REQ-006;
  - AR-003: the moved `switchableModels` has no stated input/output shape in the shared package.
- Material classification changes: N/A
- Score: categories 6, 8 and 11 = 8; all others 10.
- Recommended recipient: `/solution_designer`
- Remaining risks:
  - the Team end state after a header switch, to state in the walk;
  - the `resetsAt` cost, to measure;
  - the Team path, proved by code read only;
  - 771 unmerged.
