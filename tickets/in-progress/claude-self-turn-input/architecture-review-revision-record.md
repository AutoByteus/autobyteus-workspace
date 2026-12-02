# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Medium, High), 2026-12-02 | SR-001 | N/A | Fail (Design Impact) | 9.7; category 3 = 7 | AR-001 |

## Revision Entries

### ARCH-REV-001 — Origin on TURN_STARTED is right; ACP's "stay queued" needs an explicit wait

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/design-review-report.md`
- Review round and trigger: round 1; `handoff-sd-to-architecture-review.md`
- Triggering role, report path, and finding IDs: Solution Designer, `design-spec.md` (SR-001); N/A
- Relevant solution revision IDs: SR-001
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: baseline.
  - Pass: the data contract (required `origin` on all five `TURN_STARTED` producers, confirmed by grep; one domain type) and the attribution rule (provider starts never attributed; an input start must still match). The Claude terminal-loss premise is `Not Reachable`: a joined canonical turn settles only after the input is answered.
  - AR-001: ACP sets its active turn synchronously but publishes events through an async chain. `claimNextInput` reads only AgentRun's lifecycle state, so an undelivered start is re-claimed and refused repeatedly until the event arrives. The design's ordering guard does not hold.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001
- Material classification changes: None
- Score change and the resolved or new findings behind it: baseline 9.7; category 3 = 7 (AR-001, High)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: R-1 (order of the undelivered check), R-2, R-3 in the report
