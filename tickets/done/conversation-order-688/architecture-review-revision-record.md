# Architecture Review Revision Record — autobyteus-688 (Part B)

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Part B review request after contract validation (Large, High) | SR-003, SR-005 … SR-008 | N/A | Fail (score 8) | AR-001 … AR-005; S-1 |
| ARCH-REV-002 | Round 2 / SR-009 (`85162d623b`) | SR-009 | Fail | Fail (score 8.5) | AR-001 … AR-005, S-1 resolved; AR-006, AR-007 new |
| ARCH-REV-003 | Round 3 / SR-010 (`1c04813c0f`) | SR-010 | Fail | Pass (score 9) | AR-006, AR-007 resolved; N-1, N-2 non-blocking |
| ARCH-REV-004 | Round 4 (narrow) / SR-020 (`748b08206c`), DEC-018 from CRR-003 F-API-5 | SR-020 | Pass | Pass (score 9) | N-3, N-4 non-blocking |

## Revision Entries

### ARCH-REV-001 — Initial review of Part B at the 9 bar

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688/tickets/in-progress/conversation-order-688/design-review-report.md`
- Review round and trigger: round 1; Solution Designer request 2026-12-01 (`86c9923fd9`, base `373d9e42cd`). An earlier request was stopped by the founder before any report was issued.
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-003, SR-005 … SR-008.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`, about 8.
- What baseline was established:
  - `forwarded` follows its turn's `TURN_STARTED`. Native and Claude return `turnId: null`. The preface notice is published before the queued `forwarded`.
  - Snapshot frames and the prototype's fold go through `dispatchAgentStreamMessage`, which runs browser focus and run-list navigation that sets the time. The prototype mocks the run-list store.
  - The Team row's live activity time comes from member conversation frames on the root stream.
  - `MEMBER_INPUT_MESSAGE`'s only web reader makes member rows with the parser V-3 removes.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Design Impact, High): the writer point of the input events;
  - AR-002 (Design Impact, High): a pure fold separate from live effects;
  - AR-003 (Design Impact, Medium): the readers of the removed root-stream frames and `MEMBER_INPUT_MESSAGE`;
  - AR-004 (Design Impact, Low): the trim and in-band snapshots vs DEC-006;
  - AR-005 (Design Impact, Low): the removal plan's conditional;
  - S-1 (suggestion).
- Material classification changes: None.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: what Step 1's gate still carries; V-4's `provider_state` check; DEC-004; the load hold.

### ARCH-REV-002 — Round 2: SR-009 resolves AR-001 … AR-005; two gaps remain

- Canonical design review report: same path (now round 2).
- Review round and trigger: round 2; SR-009, commit `85162d623b`, 2026-12-01. Read only.
- Triggering role, report path, and finding IDs: Solution Designer; N/A; AR-001 … AR-005, S-1.
- Relevant solution revision IDs: SR-009.
- Prior authoritative decision: `Fail` (8).
- Current authoritative decision: `Fail`, about 8.5.
- What baseline was established:
  - `observeTurnStarted` covers the active `start_turn` claim and a forwarded entry with no turn.
  - `RunStatusService` observes every frame of local and peer agents.
  - `INTER_AGENT_MESSAGE` has three producers today (router `:177`, standalone root delivery `:213`, native converter `:90`), and `TeamCommunicationMessageProcessor` derives the Team tab's messages from it.

#### Prior Finding Resolution

| Finding | Status |
| --- | --- |
| AR-001 | Resolved (C-3) |
| AR-002 | Resolved; the effect list → AR-007 |
| AR-003 | Resolved (C-6 table, C-8, DEC-009) |
| AR-004 | Resolved |
| AR-005 | Resolved |
| S-1 | Taken |

- New or remaining finding IDs:
  - AR-006 (Design Impact, Medium): the step's input kinds; today's `INTER_AGENT_MESSAGE` producers and the Team tab's derived message;
  - AR-007 (Design Impact, Low): assign every non-row handler to the fold or to the live effects.
- Material classification changes: None.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: Step 1's gate; V-4's check; DEC-004.

### ARCH-REV-003 — Round 3: SR-010 resolves AR-006 and AR-007; Pass at 9

- Canonical design review report: same path (now round 3).
- Review round and trigger: round 3; SR-010, commit `1c04813c0f`, 2026-12-01. Read only.
- Triggering role, report path, and finding IDs: Solution Designer; N/A; AR-006, AR-007.
- Relevant solution revision IDs: SR-010.
- Prior authoritative decision: `Fail` (8.5).
- Current authoritative decision: `Pass`, about 9.
- What baseline was established:
  - `Agent.postInterAgentMessage` (`autobyteus-ts/src/agent/agent.ts:93`) has no caller in server or library source. Its native `INTER_AGENT_MESSAGE` carries no `team_run_id` (`agent-input-pipeline.ts:140-146`).
  - The present-as-notice observer's only caller is `usage-limit-switch-listener.ts:133`.

#### Prior Finding Resolution

| Finding | Status |
| --- | --- |
| AR-006 | Resolved (the input-kind table; the delivery/row split; the gate) |
| AR-007 | Resolved (the fold assignment table) |

- New or remaining finding IDs: none blocking.
  - N-1 (non-blocking): the native inter-agent path has no caller, so the Team case is empty; dead-code removal is a follow-up candidate.
  - N-2 (non-blocking): the collaboration adapter's `:268` moves to the delivery fact and `:395` stays on the row; gate an Org or collaboration case.
- Material classification changes: None.
- Recommended recipient: Implementation Engineer; then the Solution Designer, for information.
- Remaining risks or uncertainty: Step 1's gates; V-4's check; DEC-004; Part A first (paused at the founder's word); the load rule.

### ARCH-REV-004 — Narrow round 4: DEC-018, a member's failed-start card through its own stream

- Canonical design review report: same path, § "Round 4 (narrow)".
- Review round and trigger: round 4; SR-020, `748b08206c`, 2026-12-02, from code review CRR-003 F-API-5 (`Design Impact`).
- Triggering role, report path, and finding IDs: Solution Designer; `code-review-report.md` (CRR-003); F-API-5.
- Relevant solution revision IDs: SR-020.
- Prior authoritative decision: `Pass` (ARCH-REV-003).
- Current authoritative decision: `Pass`, about 9.
- What baseline was established:
  - The card is published in the activation catch after release, through the root's callbacks (`configured-agent-execution-handle.ts:371-379`).
  - The web receives unnumbered frames outside sequencing (`AgentStreamingService.ts:320`).
  - ARCH-REV-002 had missed this `ERROR` too.
- New or remaining finding IDs: none blocking.
  - N-3: pin the relayed set to the `readiness_failure` `ERROR`, sent unnumbered.
  - N-4: the card goes at a bind's in-band snapshot (state it); specs for a restored member that fails and for a fail-then-success retry, for each root kind.
- Material classification changes: None.
- Recommended recipient: Implementation Engineer; then the Solution Designer, for information.
