# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Medium, High), 2026-12-02 | SR-001 | N/A | Fail (Design Impact) | 9.7; category 3 = 7 | AR-001 |
| ARCH-REV-002 | Round 2 / SR-002 revision for ARCH-REV-001, 2026-12-02 | SR-002 | Fail | Pass | 10; lowest 10 | AR-001 resolved |
| ARCH-REV-003 | Round 3 / SR-003 after code review CRR-001 CR-001, 2026-12-02 | SR-003 | Pass | Pass | 10; lowest 10 | AR-001 obsolete (premise wrong) |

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

### ARCH-REV-002 — A refused ACP start waits for its named turn: Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/design-review-report.md`
- Review round and trigger: round 2; Solution Designer's SR-002 (docs at `81a6cfbd7a`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-002; AR-001
- Relevant solution revision IDs: SR-002
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: `Pass`
- What changed in the review result: the ordering assumption is gone. The ACP refusal carries `blockingTurnId`; the admission keeps the entry at its FIFO place, not claimable until it has seen that turn's terminal (`waitsForTerminalOf`), with no wait when the claim already saw it (`terminalsSeen`). A waiting head entry stops `claimNext`'s walk, and a start-kind undelivered result without a blocking turn fails loudly. Checked: ACP completed and interrupted terminals carry `turn_id`, and the lifecycle observer passes completed, interrupted and failed terminals with their id, so the wait always clears. R-1 is taken.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-002; design Data Contract rows `blockingTurnId`, `waitsForTerminalOf`, `terminalsSeen`; DS-002; file mapping; AC-005 | Walk of SCN-002 and the terminal-first variant against `agent-run-input-lifecycle.ts` L10-50 and `acp-session-update-converter.ts` L80-200; AC-005 now requires at most one refusal per agent turn, tested with event delivery held back |

- New or remaining finding IDs: None
- Material classification changes: None
- Score change and the resolved or new findings behind it: 9.7 → 10; category 3 7 → 10 (AR-001 resolved)
- Recommended recipient: implementation engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: R-2 (origin on the web stream, no reader), R-3 (AC-006 live with API/E2E)

### ARCH-REV-003 — SR-003 removes the wait; ARCH-REV-001's premise corrected

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/design-review-report.md`
- Review round and trigger: round 3. Code review CRR-001 CR-001 (`code-review-report.md`) found that SR-002's refused-start wait guards a state AgentRun already excludes; SR-003 (docs at `893824f22f`).
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-003; CRR-001 CR-001; AR-001
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed in the review result:
  - **Correction.** ARCH-REV-001's AR-001 rested on the reading that `claimNextInput` decides from `lifecycleState` only. On base it calls `reconcileRecovery()` → `reconcileRuntimeSnapshot(backend.getLifecycleSnapshot())` before every claim (`agent-run.ts` L360, L470-471). Outside recovery that opens the backend's active turn and keeps it until its terminal (`agent-turn-lifecycle-state.ts` L131-141). I had read only the recovery branch.
  - Evidence that changes the ruling: that code, and IMP-05b mutation B (the AgentRun + ACP integration test passes with the wait disabled).
  - MP-001 is reclassified `Not Reachable`, and AR-001 is withdrawn as `Obsolete`. SR-002's wait was machinery for that premise, so its removal is correct (Principle 6). It also removes a second derivation of "a turn is running" (Principle 11) and a contract field with no needed reader (Principle 17).
  - Kept: the undelivered-start requeue and R-1. AC-005's integration test (both variants) is the proof.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved (ARCH-REV-002) | Obsolete: premise wrong | SR-003; CRR-001 CR-001; design DS-002, Removal plan, Risks | `agent-run.ts` L360, L470-471; `agent-turn-lifecycle-state.ts` L131-141; `acp-agent-run-backend.ts` L107-113; IMP-05b mutation B |

- New or remaining finding IDs: None
- Material classification changes: MP-001 Reachable → Not Reachable
- Score change and the resolved or new findings behind it: 10 → 10 (categories 2, 3, 4, 9 re-scored for the removal; no finding)
- Recommended recipient: implementation engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: R-2 (origin on the web stream, no reader), R-3 (AC-006 live with API/E2E)
- Lesson for this reviewer: read every branch of a reconcile or guard function before stating what a caller does not consult.
