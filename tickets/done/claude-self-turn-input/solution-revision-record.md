# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Task autobyteus-695; the founder's screenshot of 2026-12-02 | N/A | N/A | Requirements Approved; Design Ready | BEH-001..006, REQ-001..005, AC-001..007, DEC-001..003 | `Architecture Design Complete`, Medium / High |
| SR-002 | Design | ARCH-REV-001 (Fail, Design Impact) | AR-001 (High); R-1 | Design Ready (SR-001) | Design Ready | BEH-004, REQ-003, AC-005 | `Architecture Design Complete`, Medium / High; back to architecture review |
| SR-003 | Design | CRR-001 (code review of IR-001, Design Impact) | CR-001 | Design Ready (SR-002), implemented as IR-001 | Design Ready | BEH-004, REQ-003, AC-005 | `Architecture Design Complete`, Medium / High; architecture review |

## Revision Entries

### SR-001 — Turn starts say who started them; a self-started turn is never a message's turn

- Classification: `Initial Baseline`.
- Trigger: Task autobyteus-695, plus the PM's notes:
  - do not loosen the check;
  - the founder's trace only through the PM;
  - same-day tickets for base failures;
  - 688's background-task wake shape.
- Evidence: the cause traced in code and reproduced with the real Claude turn tracker and input admission (2 of 3 cases red on base `45d6be03be`). Grok (ACP) has the same shape. Codex, Antigravity and native AutoByteus are not affected.
- Intended behavior changed: `Yes` (baseline).
- Approval: Solution Designer within the direction; founder informed on 2026-12-02.
- Classification: `Medium` / `High`. It changes the shared `TURN_STARTED` contract on five producers and input-admission concurrency.
- Handoff: Large or High → `/architecture_reviewer` (`handoff-sd-to-architecture-review.md`).
- No founder data read (DEC-003). No follow-up so far. No test failing on the base was found apart from the ticket's own reproduction.
- Next action: architecture review.

### SR-002 — A refused ACP start waits for its named turn (ARCH-REV-001)

- Classification: `Design Impact`.
- Trigger: architecture review ARCH-REV-001, `design-review-report.md` AR-001 (High). SR-001 assumed that ACP's own `TURN_STARTED` reaches AgentRun before the refusal. ACP delivers events through an async chain, so a refused start could be re-dispatched repeatedly before AgentRun learns of the turn.
- Change:
  - the undelivered start result names the blocking turn (`blockingTurnId`);
  - the admission keeps the entry at its FIFO place but not claimable until it has seen that turn's terminal (`waitsForTerminalOf`), or not at all when the terminal was already seen during the claim (`terminalsSeen`);
  - a start-kind undelivered result without a blocking turn fails loudly;
  - R-1 taken: the undelivered start path applies only when no input-origin start was observed for the claim.
  - AC-005 now requires at most one refusal per agent turn.
- R-2 (origin reaches the single-run web stream; no reader) was already stated in SR-001's Change Scope. R-3 (AC-006 live) stays with API/E2E.
- Intended behavior: unchanged (AC-005 verification sharpened). Approval: unchanged.
- Classification: Medium / High, unchanged.
- Next action: architecture review of SR-002.
- Review outcome (2026-12-02): ARCH-REV-002 **Pass** for SR-002 (10/10, AR-001 resolved), `design-review-report.md`; the reviewer handed off to `/implementation_engineer`.

### SR-003 — Remove the refused-start wait: the lifecycle reconcile already holds it (CRR-001)

- Classification: `Design Impact` (removal).
- Trigger: code review CRR-001 CR-001, `code-review-report.md`, IR-001 at `9974d1381a`.
- Evidence (verified by the Solution Designer on base `45d6be03be`):
  - `AgentRun.claimNextInput` (L357-360) calls `reconcileRecovery()` → `lifecycleState.reconcileRuntimeSnapshot(backend.getLifecycleSnapshot())` (L470-471) before `claimNext`;
  - the ACP snapshot reports the session's active turn synchronously (`acp-agent-run-backend.ts` L107-113);
  - `reconcileRuntimeSnapshot` opens it (`agent-turn-lifecycle-state.ts` L131-135) and keeps it until its terminal;
  - a runtime without append gets no claim while a turn is active.
  - SR-002 rested on ARCH-REV-001's premise that `claimNextInput` reads only `lifecycleState`. That premise does not hold, and the SR-002 data-contract walk missed the reconcile.
  - Implementation mutation B (`evidence/impl/IMP-05b-ac005-mutations.txt`): the AgentRun + ACP integration test passes with the wait disabled.
- Decision: option (a). Keep the undelivered-start requeue and R-1. Remove:
  - `blockingTurnId`;
  - `waitsForTerminalOf`;
  - `claimTerminalsSeen`;
  - `observeTurnEnd`;
  - the head-of-line stop;
  - the missing-field failure.

  AC-005's integration test (at most one refusal per agent turn, both variants) is the behavioral proof. Everything else in IR-001 carries forward.
- Intended behavior: unchanged. Approval: unchanged.
- Lesson for the design case list: before adding a guard against a race, trace every path into the guarded decision. Here a reconcile already called on the claim path removed the race. Candidate design case once finalized.
- Classification: Medium / High, unchanged. Route: architecture review (rule for High).
- Review outcome (2026-12-02): ARCH-REV-003 **Pass** for SR-003 (10/10; the reviewer recorded AR-001 as Obsolete and MP-001 as Not Reachable), `design-review-report.md`; the reviewer handed off to `/implementation_engineer`.
