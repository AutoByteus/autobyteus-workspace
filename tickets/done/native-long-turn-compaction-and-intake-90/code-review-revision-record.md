# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 handoff | N/A | Fail (Local Fix, implementation), 9.2/10 | CR-001, CR-002, CR-003, CR-004, CR-005, CR-006 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta Review) / IR-002 handoff | Fail, 9.2/10 | Fail (Local Fix, implementation), 9.8/10 | CR-001..CR-006 resolved; CR-007 new |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 (Targeted Delta Review) / IR-003 handoff | Fail, 9.8/10 | Pass, 10/10 | CR-007 resolved |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code review, round 1 / API-REV-001 pass | Pass (CRR-003, source review) | Fail (Local Fix, API/E2E) | TR-001 |
| CRR-005 | `api-e2e-test-review-report.md` | Test-code review, round 2 / API-REV-002 (TR-001 fix) | Fail (CRR-004) | Pass | TR-001 resolved |
| CRR-006 | `code-review-report.md` | Implementation Review, round 4 (Targeted Delta Review) / delivery ESC-001 → IR-004 | Pass (CRR-003) | Pass, 10/10 | None (ESC-001 verified; FU-007, FU-008 added) |
| CRR-007 | `api-e2e-test-review-report.md` | Test-code review, round 3 / API-REV-003 pass | Pass (CRR-005) | Pass | None |

## Revision Entries

### CRR-001 — Initial full review of IR-001 (Steps 1-5, SR-005, Step 4a)

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-001; deviations 1-7)
- Relevant solution revision IDs: `SR-002`, `SR-004`..`SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: N/A
- Current authoritative result: `Fail`. Classified as `Local Fix`, owned by implementation. Overall 9.2/10.
- What changed in the review result and why:
  - The initial baseline.
  - UC-001..UC-016 are traced and confirmed.
  - Dependency graph: TS-AST parser on the base and the branch. One new type-only module edge, `agent/runtime → agent/message`, and one two-way pair removed.
  - Size audit: all files pass.
  - Findings:
    - CR-001: a stale contract test makes the collaboration-stream suite fail, 36/38.
    - CR-002: the projection formula is duplicated outside its owner.
    - CR-003: dead members are left in touched memory files.
    - CR-004: a size refusal is resent with no compaction possible, against REQ-003.
    - CR-005: stale advice text in a failure message.
    - CR-006: identical try and catch under a stale comment.
- Supported product scenario / material-premise basis changes: new premise CR-MP-01 (a size refusal on a model with no token budget), `Supported Explicit Edge Scenario`. MP-004 is confirmed.

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (Medium, cat 11), CR-002 (Medium, cat 4), CR-003 (Medium, cat 10), CR-004 (High, cat 1), CR-005 (Low, cat 10), CR-006 (Low, cat 10)
- Material score or classification changes: category 1 = 7; categories 4, 10 and 11 = 8; all others 10.
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty:
  - AC-002, AC-009 and the server E2E suite have not run (API/E2E).
  - The branch is behind `personal` (delivery).

### CRR-002 — Targeted delta review of IR-002 (CRR-001 fixes)

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta `045d64c8ae..81f9ab7c9f` stays in the files of CR-001..CR-006, plus the test callers of the removed members and two doc rows. No new spine step and no new import edge.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-002; CR-001..CR-006)
- Relevant solution revision IDs: `SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-001), 9.2/10
- Current authoritative result: `Fail`, classified `Local Fix` (implementation), 9.8/10
- What changed in the review result and why:
  - All six CRR-001 findings are fixed and verified in code and by my focused runs:
    - vitest: 80/80
    - collaboration-stream contracts: 38/38
  - A sweep of every touched file for unused symbols (`tsc --noUnusedLocals --noUnusedParameters`) found three unused imports, recorded as CR-007:
    - One is orphaned by the CR-003 fix.
    - Two were already unused at base. CRR-001 missed them because its dead-code sweep covered only class members (my gap).
- Supported product scenario / material-premise basis changes:
  - None. CR-MP-01 is now handled by the code.
  - C-14 (size wording when no compaction ran) is rejected as a finding: it is REQ-003's approved content.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Medium, cat 11) | Resolved | IR-002 `00c6c1b56b`, `7a6f74f053` | `compaction-input-state.test.mjs` builds `heldTurnId`, the `next_turn` case is removed, and `position` is asserted rejected. My `node --test tests/*.test.mjs` run passes 38/38. TESTING.md's contract row and the §dist paragraph now name the dependent suites |
| CR-002 | Open (Medium, cat 4) | Resolved | IR-002 `00c6c1b56b` | `projectRequestTokens(estimate, budget \| null)` (`message-budget-strategy.ts:74-79`) is the only place the formula is written. It is called at `llm-phase-compaction.ts:231,259`, and `projectWithLatestCalibration` is gone. `request-size-projection.test.ts` covers it, and mutation M20 is caught (IMP-30) |
| CR-003 | Open (Medium, cat 10) | Resolved | IR-002 `00c6c1b56b`, `1a8b6f3cb7` | `requirePending`, `getPending`, `getPendingCompactionRequest`, `ingestToolIntent` and `ingestToolResult` are removed. A grep of src and tests (excluding old tickets) finds no callers, and the server typecheck passes (IMP-26) |
| CR-004 | Open (High, cat 1) | Resolved | IR-002 `00c6c1b56b`, `4cbd4ea9b1` | `requestAfterSizeRefusal` returns a boolean (`llm-phase-compaction.ts:250-267`), which becomes `size_refused.compactionRequested` (`llm-phase.ts:391-394`, `?? false` when compaction is off). The runner ends at once when it is false (`agent-turn-runner.ts:82`). Tests: runner unit; loop with compaction off and with no token budget, each 1 request; DS-005 flow, 1 capture. Mutations M18 and M19 are caught |
| CR-005 | Open (Low, cat 10) | Resolved | IR-002 `00c6c1b56b` | `contextWindowExceededMessage` is removed. The internal stop error is built at `llm-phase.ts:49` and gives no user advice |
| CR-006 | Open (Low, cat 10) | Resolved | IR-002 `00c6c1b56b` | `agent-run-compaction-recovery.ts:45-50`: a single `serialize(...)` after try/catch, with a comment that matches the code |

- New or remaining finding IDs: CR-007 (Medium, cat 10)
- Material score or classification changes: categories 1, 4 and 11 go from 7, 8 and 8 to 10. Category 10 stays at 8 (CR-007). Overall goes from 9.2 to 9.8.
- Recommended recipient: implementation engineer
- Remaining risks or uncertainty:
  - AC-002, AC-009 and the server E2E suite have not run (API/E2E).
  - The branch is behind `personal` (delivery).
  - The seeded tests need 20 s waits.

### CRR-003 — Targeted delta review of IR-003 (CR-007)

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review`. The delta `32514ac7de..6b299cecb9` (code `cad6c0be93`) removes three import names in `memory-manager.ts` and `agent-worker.ts`.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IR-003; CR-007)
- Relevant solution revision IDs: `SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Fail` (CRR-002), 9.8/10
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why: CR-007 is resolved, and my own sweep confirms it. One pre-existing issue was recorded as a follow-up: the trace type `operation_boundary` is written as a bare string by the runner, while its constant is owned in `operation-boundary-trace.ts` (FU-003). It does not affect the score.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-007 | Open (Medium, cat 10) | Resolved | IR-003 `cad6c0be93` | The diff removes exactly the three names. `npx tsc --noEmit -p . --noUnusedLocals --noUnusedParameters` in `autobyteus-ts`, filtered to `git diff --name-only 3c3c1dc497 HEAD -- src`, returns 0 hits, and `tsc` reports 0 errors in `src` (my runs at `6b299cecb9`). The removed names stay used where they are owned |

- New or remaining finding IDs: None
- Material score or classification changes: category 10 goes from 8 to 10. Overall goes from 9.8 to 10. The result is now `Pass`.
- Recommended recipient: API/E2E engineer (primary), then the implementation engineer (informational)
- Remaining risks or uncertainty:
  - AC-002, AC-009 and the server E2E suite (API/E2E).
  - The branch is behind `personal` (delivery).
  - The 20 s waits in the seeded tests.

### CRR-004 — Proportional review of the API/E2E durable test changes (API-REV-001)

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-02..API-08; LT90-E2E-001..003, CCR-E2E-002, OLR-E2E-007)
- Relevant solution revision IDs: `SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: `Pass` (CRR-003, implementation source review)
- Current authoritative result: test review `Fail`, classified `Local Fix` (API/E2E)
- What changed in the review result and why:
  - Four durable test files were reviewed: 2 added, 2 updated.
  - The assertions prove AC-002, AC-009, REQ-003/CR-004 and the mid-turn compaction behavior through the real triggers.
  - One finding, TR-001: the cache-reuse file this round edited still describes the removed `target_unattainable` block in two comments.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None (first test review)

- New or remaining finding IDs: TR-001
- Material score or classification changes: N/A (test review has no scorecard)
- Recommended recipient: API/E2E engineer
- Remaining risks or uncertainty: as the execution report says (no live mid-turn check on other providers; the context-window stop is a rewrite; FU-004, FU-005).

### CRR-005 — Test-code review round 2: TR-001 fix (API-REV-002)

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 2
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-revision-record.md` (API-REV-002; TR-001)
- Relevant solution revision IDs: `SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: test review `Fail` (CRR-004)
- Current authoritative result: test review `Pass`
- What changed in the review result and why:
  - TR-001 is fixed in `530a64c5c9` with comments and an assertion message only, so no rerun is needed.
  - The reworded "no input budget" clause was checked against `token-budget.ts:89`: the budget is floored at 0, and the planner answers `cannot_fit`.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open (Local Fix, API/E2E) | Resolved | API-REV-002 `530a64c5c9` | `grep -c target_unattainable` in the cache-reuse file returns 0. Header `:10-14` and comment `:73-82` name `no_recent`/`partial`/cannot-fit. The optional `:264` clean-up is also done, with the condition unchanged |

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: delivery engineer
- Remaining risks or uncertainty:
  - As the execution report says: no live mid-turn check on other providers; the context-window stop is a rewrite; FU-004 and FU-005; desktop packaging not run.
  - The branch is behind `personal`.

### CRR-006 — Delivery re-entry: ESC-001 fix (IR-004), unique raw-trace IDs

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/code-review-report.md`
- Review entry point and round: Implementation Review, round 4 (delivery re-entry)
- Review scope: `Targeted Delta Review`. The delta `b22790cb1a..154ba024f6` (code `a3afdbeb06`) changes 4 memory files and 2 tests, on top of delivery's merge `479c19d9c0`.
- Triggering role, report path, and finding or case IDs: delivery engineer, `release-deployment-report.md` (DR-001, ESC-001, DEL-17), via the implementation engineer's IR-004
- Relevant solution revision IDs: `SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-002` (prior pass; a rerun follows)
- Relevant delivery revision IDs: `DR-001`
- Prior authoritative result: `Pass` (CRR-003, source); test review `Pass` (CRR-005)
- Current authoritative result: `Pass`, 10/10
- What changed in the review result and why:
  - The ESC-001 defect is verified fixed. It was a pre-existing ID builder that this ticket's intake made reachable, so it belongs to this ticket.
  - `createRawTraceId` is the one builder for time-based raw-trace IDs in autobyteus-ts.
  - The tool call and result IDs stay per call and are unique.
  - No code parses the ID shape.
  - My runs:
    - `raw-trace-id.test.ts` plus the loop file: 44/44
    - unused-symbol sweep of the touched files: no hits in the ticket's own files
  - Two follow-ups were added:
    - FU-007: the server's external writer keeps a copy of the ID format.
    - FU-008: an unused parameter in `tool-phase.ts`, which came in with `personal`.
- Supported product scenario / material-premise basis changes: None. ESC-001 lies on the existing UC-007 / AC-008 / AC-012 path.

#### Prior Finding Resolution

None open before this round. ESC-001 is delivery's finding; it is recorded as candidate C-16 and verified fixed.

- New or remaining finding IDs: None
- Material score or classification changes: None. The score stays at 10/10.
- Recommended recipient: API/E2E engineer (primary), then the implementation engineer (informational)
- Remaining risks or uncertainty:
  - API/E2E reruns the cases that meet the change (LT90-E2E-002, in-turn intake) at the new HEAD.
  - The IR-002 wait risk is withdrawn.

### CRR-007 — Test-code review round 3: LT90-E2E-004 and the stored-trace-ID check (API-REV-003)

- Canonical review report updated: `tickets/in-progress/native-long-turn-compaction-and-intake-90/api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E test-code review, round 3
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-09..API-11; LT90-E2E-002, LT90-E2E-004)
- Relevant solution revision IDs: `SR-007`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: `DR-001`
- Prior authoritative result: test review `Pass` (CRR-005)
- Current authoritative result: test review `Pass`
- What changed in the review result and why:
  - One durable test file was updated in `7fd36e1016`.
  - The shared `startTeam` setup leaves AC-009's assertions unchanged.
  - The ESC-001 check reads stored traces (unique IDs, `rt_<ms>_<uuid>` for user traces).
  - LT90-E2E-004 proves QR-001 one-at-a-time intake on the server, `[[0,0],[1,0],[1,1]]` in one turn, which matches QR-001, DEC-011 and design `:539`. The first, stricter expectation was corrected to the approved rule.
  - The receipts agree with the assertions.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: delivery engineer
- Remaining risks or uncertainty: as the execution report says (Anthropic-only live coverage; the rewritten stop; FU-004..FU-006).
