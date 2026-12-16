# Architecture Review Revision Record — autobyteus-314

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: the Solution Designer's handoff of 2026-12-16 (Large / High) | SR-004…SR-012 | N/A | Fail (Design Impact) | 9.2; 8 (categories 2, 3, 6, 11) | AR-001…AR-007 |
| ARCH-REV-002 | Round 2: SR-013 answers ARCH-REV-001 | SR-013 | Fail (Design Impact) | Pass | 9.9; 9.5 (categories 3, 11) | AR-001…AR-007 resolved; AR-008, AR-009 (Low) |
| ARCH-REV-003 | Round 3: SR-015 (CRR-003 / API-REV-002 F-314-02) | SR-015 | Pass | Pass | 10; 10 | AR-008, AR-009 resolved; none new |
| ARCH-REV-004 | Round 4: SR-016 (D-27, AC-030; settling re-read) | SR-016 | Pass | Pass | 10; 10 | none |
| ARCH-REV-005 | Round 5: SR-017 (revisions comparable across restarts) | SR-017 | Pass | Pass | 10; 10 | none |

## Revision Entries

### ARCH-REV-001 — First review of the Model Router leftovers design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback/tickets/in-progress/model-router-outcome-feedback/design-review-report.md`
- Review round and trigger: round 1, `handoff-architecture-review.md` (2026-12-16).
- Triggering role, report path, and finding IDs: Solution Designer; the handoff above; no prior findings.
- Relevant solution revision IDs: SR-004…SR-012.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail` (Design Impact).
- Baseline established:
  - The behaviour basis is confirmed.
  - These hold against the code at `d3474a7b99`:
    - contracts A, B, D and E;
    - the removal migration;
    - D-13's re-keyed layers;
    - the request log and cursor paging;
    - the GraphQL boundaries.
  - Module graph: TypeScript-parser import graph of `autobyteus-server-ts/src` (2,402 files). Kept reciprocal pairs in the area are recorded as FU-003.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, category 11): an early application read loses the router's suggestion. UC-017 / AC-029.
  - AR-002 (Medium, category 2): the new message has no schema in `@autobyteus/agent-presentation-contracts`. Team and Org cards; UC-016.
  - AR-003 (Medium, category 3): DS-006 switches the router's run only at the next request. REQ-016 / AC-018.
  - AR-004 (Medium, category 2): the memory state is not dropped when the person continues or switches. REQ-023.
  - AR-005 (Medium, category 6): contract F's planned edges and payload imports are not stated.
  - AR-006 (Low, category 9): three callers of removed inputs are missing from the mapping.
  - AR-007 (Low, category 2): `askUntil`'s reader; which launch the status counts.
- Material classification changes: none (first round).
- Score: 9.2.
  - Categories 2, 3, 6 and 11 are at 8.
  - Category 9 is at 9.5.
  - All other categories are at 10.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty:
  - ASM-001 (AC-018), and the in-place switch's R-12 guard for the router's own switch;
  - the `usedUp` redundancy (a suggestion);
  - FU-003;
  - base drift of 64 commits, not touching the design's files.

### ARCH-REV-002 — Round 2: SR-013

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback/tickets/in-progress/model-router-outcome-feedback/design-review-report.md`
- Review round and trigger: round 2, `handoff-architecture-review.md` § Round 2 (2026-12-16).
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-001 findings AR-001…AR-007.
- Relevant solution revision IDs: SR-013.
- Prior authoritative decision: `Fail` (Design Impact).
- Current authoritative decision: `Pass`.
- Basis: the same base `d3474a7b99`, so the round-1 module graph is reused. Each claimed update was verified in the current `design-spec.md`, with P-4 (`evidence/prototype/run-20261216-sr013.log`, 5 passed) and I-22 checked against the code.

#### Prior Finding Resolution

| Finding | Status | Verified in |
| --- | --- | --- |
| AR-001 | Resolved | Contract F "Read" (design-spec 298-300): with no state, the read answers `asking` rev 0 for a usage-limit `propose` failure of this process (`failure.ts` ≥ `startedAt`) within `askUntil`; otherwise `ready` + the history pick. Walk row for the UC-017 early read; AC-029 reworded; P-4 tests 1-3 |
| AR-002 | Resolved | `SWITCH_PROPOSAL_UPDATED` schema in `@autobyteus/agent-presentation-contracts` with its tracked `dist` (design-spec 638, 736; step 10); walk row corrected |
| AR-003 | Resolved | DS-006 (434), the settings (496) and the agent (524-526): the save → cancel → `switchStoredRun` (owner's Stop → `switchRuntimeInPlaceAsOwner{from: stored launch}` → `writeState(same runId)`); a refusal or `already_switched` → a new run; the mutation awaits it; the next `ensureRun` retries; AC-018 reworded. Residual notes: AR-008 and AR-009 (Low) |
| AR-004 | Resolved | One state per run; dropped by `TurnFailureClaims.onContinued` → `dropFor`, a closed read or the chooser's end, and replaced by the next failure (307-312); REQ-023 reworded; P-4 test 4 |
| AR-005 | Resolved | Contract F rows in the Dependency Rules (618-643); the payload is self-contained; `agent-execution/**` → `model-routing/**` is forbidden; the composition maps the state into the payload. The new edges keep the existing pairs in today's direction (FU-003 extended) |
| AR-006 | Resolved | The three callers are in the file mapping |
| AR-007 | Resolved | (a) `askUntil` is server-only, and `ask_until` is off the wire and the GraphQL type (729; P-4 test 5); (b) the status's launch is runtime and model, with the reason (269, walk row 890) |

- New or remaining finding IDs:
  - AR-008 (Low, category 3): DS-006 does not name the unwatch before the owner's Stop. `ensureOnce` already does it (`model-router-agent.ts:89`). Fix in passing.
  - AR-009 (Low, category 11): walk row 892's "settings-only → `unchanged`" does not match `applyRuntimeSelection`, which commits the new settings on the same `runId`. The AC-018 test asserts that. Fix in passing.
- Material classification changes: none.
- Score: 9.9. Categories 3 and 11 are at 9.5; all others are at 10.
- Recommended recipient: `/implementation_engineer`, then an informational note to `/solution_designer`.
- Remaining risks or uncertainty:
  - a card that stays on "choosing" when the listener fails before it makes a state (rare);
  - two quick changes start a new run (a suggestion: `re_edit`);
  - ASM-001 (AC-018);
  - FU-003, now with eight pairs;
  - base drift;
  - no live test.

### ARCH-REV-003 — Round 3: SR-015

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback/tickets/in-progress/model-router-outcome-feedback/design-review-report.md` (§ Round 3)
- Review round and trigger: round 3, `handoff-architecture-review-sr015.md` (2026-12-16). CRR-003 classified API-REV-002 F-314-02 as Design Impact: a native-runtime router answered HTTP 400 was recorded `NO_ANSWER`.
- Relevant solution revision IDs: SR-015 (SR-014: requirements precondition and evidence decision; design unchanged).
- Prior authoritative decision: `Pass` (ARCH-REV-002).
- Current authoritative decision: `Pass`.
- Verified in code:
  - I-23;
  - the delivery order (`dispatch-processed-agent-run-events.ts:45-46`, synchronous `deliverToListeners` at `agent-run.ts:526-529`);
  - the native dispatch returns at enqueue (`autobyteus-agent-run-backend.ts:233-237`), so the turn is associated at `TURN_STARTED` before the failure's batch;
  - `turn-failure-payload.ts` imports only `agent-execution/domain`.

#### Prior Finding Resolution

| Finding | Status | Verified in |
| --- | --- | --- |
| AR-008 (Low) | Resolved (implementation) | `model-router-agent.ts:87-92`: `changeLaunch` unwatches before the owner's Stop |
| AR-009 (Low) | Resolved (design) | design-spec walk row 897 |

- New or remaining finding IDs: none.
- Implementation notes:
  - settle the session synchronously in the `TURN_FAILED` listener;
  - keep the queue's `turnEnded` on the lifecycle's terminal.
- Material classification changes: none (Large / High).
- Score: 10. All categories are at 10.
- Recommended recipient: `/implementation_engineer`, then an informational note to `/solution_designer`.
- Remaining risks:
  - the carrying turn must be associated before its `TURN_FAILED` (holds for the native runtime; otherwise the lifecycle fallback applies);
  - FU-005;
  - FU-003;
  - ASM-001;
  - no live usage-limit test.

### ARCH-REV-004 — Round 4: SR-016

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback/tickets/in-progress/model-router-outcome-feedback/design-review-report.md` (§ Round 4)
- Review round and trigger: round 4, `handoff-architecture-review-sr016.md` (2026-12-16). The founder's D-27 closes the CRR-001 residual (AC-030).
- Relevant solution revision IDs: SR-016.
- Prior authoritative decision: `Pass` (ARCH-REV-003).
- Current authoritative decision: `Pass`.
- Verified in code:
  - the chooser's deadline is `askUntil − 5000` (`switch-proposals.ts:10-12`), so the state is `ready` before the card's read at `ask_ms_left` + 3 s;
  - no web or application reader of `askUntil` remains (repository search);
  - the no-state read past the window answers `ready` (`switch-proposals.ts:121-123`).
- Prior Finding Resolution: no open findings carried (none after ARCH-REV-003).
- New or remaining finding IDs: none.
- Implementation notes:
  - compute `ask_ms_left` in one function beside the `SwitchProposals` state, used by both the event mapping and the GraphQL read;
  - tie the card's timer to its segment (cleared on a newer state, a snapshot or teardown), and start no second timer.
- Material classification changes: none (Large / High).
- Score: 10. All categories are at 10.
- Recommended recipient: `/implementation_engineer`, to go with the current round (SR-015, CRR-005 Local Fixes). Then an informational note to `/solution_designer`.
- Remaining risks: the CRR-001 residual is closed; FU-003, FU-005, ASM-001 and no live usage-limit test remain.

### ARCH-REV-005 — Round 5: SR-017

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-outcome-feedback/tickets/in-progress/model-router-outcome-feedback/design-review-report.md` (§ Round 5)
- Review round and trigger: round 5, `handoff-architecture-review-sr017.md` (2026-12-16). The implementation engineer found that revisions restarting at 0 would stop AC-030 from settling after a restart.
- Relevant solution revision IDs: SR-017.
- Prior authoritative decision: `Pass` (ARCH-REV-004).
- Current authoritative decision: `Pass`.
- Verified in code:
  - today's per-process revisions (`switch-proposals.ts:93-127`);
  - GraphQL `Int` at `switch-proposal.ts:44` (to become `Float`);
  - the contracts schema `int().positive()` (`agent-presentation-message-dtos.ts:119`) accepts the new values;
  - no application SDK reader of `revision`.
- Prior Finding Resolution: no open findings carried.
- New or remaining finding IDs: none.
- Implementation notes:
  - one `startedAt` in the `SwitchProposals` constructor for both the base and the counter;
  - GraphQL `Float` and the web `number`.
- Material classification changes: none (Large / High).
- Score: 10. All categories are at 10.
- Recommended recipient: `/implementation_engineer` (current round), then an informational note to `/solution_designer`.
- Remaining risks: a wall clock moving backwards across a restart (unsupported); FU-003; FU-005; ASM-001; no live usage-limit test.
