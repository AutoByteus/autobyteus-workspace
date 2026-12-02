# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer pass message (ARCH-REV-002 at SR-002), round 1 | N/A | `Initial Baseline` | `SR-001`, `SR-002`; `ARCH-REV-001`, `ARCH-REV-002`; CRR `N/A`; API-REV `N/A`; DR `N/A` | Implemented and locally checked; to code review (Medium/High) |
| IR-002 | Architecture Reviewer pass message (ARCH-REV-003 at SR-003), after CRR-001 (round 1, Fail: Design Impact) | CR-001 | `Design Impact` (resolved upstream by SR-003) | `SR-003`; `ARCH-REV-003`; `CRR-001`; API-REV `N/A`; DR `N/A` | The refused-start wait is removed; the requeue and R-1 are kept; to code review |

## Revision Entries

### IR-001 — Turn-start origin; refused ACP starts wait for their named turn

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md` (ARCH-REV-002 Pass), round 1
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result:
  - The reproduction is red on base `45d6be03be` (2 of 3) and green at `4ee91427f6` (3 of 3); one test-event fix `9974d1381a` after the full unit run.
  - The admission, AC-005 and converter tests pass.
  - The server typecheck matches the baseline.
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001` (AR-001), `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: initial implementation of the reviewed design
- Approved behavior or requirement IDs affected: BEH-001..BEH-006; REQ-001..REQ-005; AC-001..AC-005, AC-007 (AC-006 is API/E2E's)
- Implementation delta:
  - `TURN_STARTED.origin` is required, set by five converters, with one domain type and a reader.
  - Admission: the origin rule, and the undelivered start path (`blockingTurnId`, `waitsForTerminalOf`, `claimTerminalsSeen`, R-1, loud failure without a blocking turn).
  - ACP backend: refusal into the agent's own turn.
  - Contract: `blockingTurnId`.
  - Docs.
  - Tests.
- Changed files or areas: see the handoff's Key Files
- Local validation and result: IMP-01..IMP-08 in the handoff
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: see the handoff's Known Risks (the AC-005 integration test alone does not prove the wait; the admission unit tests do)

### IR-002 — Remove SR-002's refused-start wait (SR-003, CRR-001 CR-001)

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md` (ARCH-REV-003 Pass at SR-003); code review `code-review-report.md` CRR-001, round 1 (Fail, `Design Impact` CR-001)
- Triggering finding IDs: CR-001
- Classification: `Design Impact`, resolved upstream by SR-003; the implementation follows it
- Prior authoritative result: IR-001 (`4ee91427f6`, `9974d1381a`), with the wait
- Current authoritative result:
  - The wait is gone from code, tests and docs.
  - The targeted tests pass (163). The mutation without the requeue fails AC-005.
  - The typecheck is at the baseline.
  - The affected unit suites: see the handoff, IMP-12.
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this revision is recorded: CR-001 showed that AgentRun's lifecycle reconcile already holds a refused start; SR-003 removed the wait from the design
- Approved behavior or requirement IDs affected: REQ-003 / AC-005 (unchanged intent; now proven by the integration test alone)
- Implementation delta:
  - Admission: removed `waitsForTerminalOf`, `claimTerminalsSeen`, `observeTurnEnd` and its two calls, the head-of-line stop in `claimNext`, and the missing-`blockingTurnId` failure. An undelivered start with no observed input-origin start is requeued (R-1 kept).
  - Contract: removed `blockingTurnId`; `undeliveredRetryAsStart` documented for starts as SR-003 says.
  - ACP backend: the refusal no longer names a turn.
  - The original comments are restored (480 non-empty lines; IR-001 had 499).
  - Tests:
    - the wait-only admission cases are removed (DESIGN.md rule 11);
    - the old "missing blockingTurnId fails loudly" case became "requeues an undelivered start at its FIFO place, before a later input";
    - R-1 is kept;
    - in AC-005, `blockingTurnId` is no longer expected.
  - Docs: `agent_execution.md`, `grok_build_runtime.md`.
- Changed files or areas: `agent-run-input-admission-state.ts`, `agent-run-input-contract.ts`, `acp-agent-run-backend.ts`, `agent-run-input-admission-state.test.ts`, `acp-self-started-turn-input.test.ts`, the two docs
- Local validation and result: IMP-09..IMP-12 in the handoff
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: AC-006 is API/E2E's

