# Code Review Revision Record: Computers for applications (autobyteus-752)

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, IR-001 | N/A | Fail (Local Fix) | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review (Targeted Delta), IR-002 | Fail | Pass | CR-001 ✓ |
| CRR-003 | `api-e2e-test-review-report.md` | API/E2E Test Review, API-REV-001 | Pass (CRR-002) | Pass | TR-001 (non-blocking) |
| CRR-004 | `code-review-report.md` | Implementation Review (Full Re-Audit), IR-003 | Pass (CRR-002) | Fail (Local Fix) | CR-002, CR-003 |
| CRR-005 | `code-review-report.md` | Implementation Review (Targeted Delta), IR-004 | Fail | Pass | CR-002 ✓, CR-003 ✓ |
| CRR-006 | `code-review-report.md` | Implementation Review (Targeted Delta), IR-005 | Pass | Pass | — |
| CRR-007 | `code-review-report.md` | Implementation Review (Full Re-Audit), IR-006 | Pass | Pass | — (review gap recorded) |
| CRR-008 | `api-e2e-test-review-report.md` | API/E2E Test Review, API-REV-002 | Pass (CRR-003) | Pass | TR-001 ✓ |

## Revision Entries

### CRR-001 — Full review of IR-001

- Canonical review report updated: `tickets/in-progress/computers-for-applications-752/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of `git diff 7d7e6b621d 3457dcf130`; clean worktree
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, Local Fix CR-001 (three unused type imports in touched files)
- What changed in the review result and why: initial result. Every spine and the AR-001 lifecycle rule are traced to code; the implementation's four decisions hold; the unused-code typecheck found three dead imports in touched files.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001
- Material score or classification changes: N/A (initial), 9.4 average
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: C-03 (interrupted removal loses `COMPUTER_REMOVED`; `list()` reconciles); AC-001..010 with API/E2E.

### CRR-002 — Targeted delta review of IR-002 (CR-001)

- Canonical review report updated: `code-review-report.md` (section "Round 2" and Latest Authoritative Result)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` of `git diff e6c968badf 623b7706bb` (three import lines)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-002; CR-001; IMP-12)
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: the dead imports were removed; typecheck at baseline (IMP-12).
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open | Resolved | IR-002, `623b7706bb` | diff removes exactly the three imports; IMP-12 typecheck baseline |

- New or remaining finding IDs: none
- Material score or classification changes: Cleanup 9.0 → 9.4
- Recommended recipient: `/api_e2e_engineer` (then the informational notice to `/implementation_engineer`)
- Remaining risks or uncertainty: C-03; AC-001..010 with a real computer in Studio.

### CRR-003 — Proportional test-code review of API-REV-001

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: API/E2E Test Review, round 1
- Review scope: the five durable test files in `git diff 82e3f147aa 7a20ad2ff0 -- . ':!tickets'`: the live suite CFA-01..10, `build-package.mjs`/`.d.mts`, `short-idle-hook.mjs` and `short-idle-loader.mjs`. The probes are not in scope.
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-L01..L13, API-R01..R06)
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002, implementation review)
- Current authoritative result: Pass
- What changed in the review result and why: all nine proportional checks pass. Every computer and removal comes from a real trigger, and cleanup is by exact container name. Counting distinct `eventId`s matches the documented at-least-once contract (FU-752-05). The short-idle hook fails loudly and is approved by AC-006. TR-001, which does not block: the suite header cites `TESTING.md` § Computers for the shortened limit, but that section has no such rule (AC-006 is the authority), and the loader default 2 disagrees with the suite's 3.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| — | — | — | — | first test review |

- New or remaining finding IDs: TR-001 (non-blocking)
- Material score or classification changes: N/A (proportional review, no scorecard)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - C-03, an interrupted removal: reconciled by `list()`.
  - FU-752-05, the duplicate delivery after a restart.
  - The suite's cases depend on running in order and on the 3-minute idle margin (~100 s of headroom in run3).

### CRR-004 — Full re-audit of IR-003 (merge of autobyteus-80; SR-004, SR-005)

- Canonical review report updated: `code-review-report.md` (rewritten to the latest result, on the 11-category scorecard)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit`. The scope covers the merge `45a8905c9a` (remerge diff of the three hand-resolved files, the rerun plan against the four meeting points) and `ef8bee5dbf`, which changes the shared interfaces (`removeBindingComputers`, `isRunActive`) and adds DS-011. Evidence for the code unchanged since CRR-001 is carried forward.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-003; IMP-13..IMP-27; DEL-09)
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: DEL-09
- Prior authoritative result: Pass (CRR-002; CRR-003 test review Pass)
- Current authoritative result: Fail (Local Fix)
- What changed in the review result and why:
  - Everything in this round is correct and as designed:
    - SR-004: deletion removes the binding's computers before its lookup rows; a failure rejects; a repeat finishes.
    - SR-005: the record-write check; the list queues behind writes. Team members are covered by the one `AgentRunManager`.
    - The merge resolution.
    - The dependency graph: no new cycle; both new edges are planned (TypeScript-parser graph of four revisions).
    - The tests: every one step 7 lists.
  - Two cleanup items in touched files fail the bar:
    - CR-002 (Medium): the unread `ingressService` dependency, recorded as FU-752-08 instead of removed, which Principle 17 does not allow.
    - CR-003 (Low): the relay's comment lists two internal reasons instead of three.
- Supported product scenario / material-premise basis changes: AC-012 (run deletion through `agentExecution.delete`) added as Supported Normal; ARCH-REV-004's premises confirmed in code.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved (CRR-002) | Resolved | IR-002 | unchanged |
| TR-001 | Open, non-blocking (CRR-003) | Open (delivery doc sync) | — | test files unchanged this round |

- New or remaining finding IDs: CR-002 (Medium, category 10), CR-003 (Low, category 10)
- Material score or classification changes: scorecard moved to 11 categories; overall 9.8; Cleanup Completeness 8
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - C-03; FU-752-07; FU-752-03;
  - `computer-manager.ts` at 499 lines;
  - after the fix, API/E2E needs live AC-012 coverage and a CFA rerun on the merged tree.

### CRR-005 — Targeted delta review of IR-004 (CR-002, CR-003)

- Canonical review report updated: `code-review-report.md` (section "Round 4" and Latest Authoritative Result)
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` of `git show 0fe9f0888c`: the relay comment, the host service's deps and import, one production argument, three test construction sites, and `follow-ups.md`
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-004; IMP-28, IMP-29)
- Relevant solution revision IDs: SR-005
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: DEL-09
- Prior authoritative result: Fail (CRR-004)
- Current authoritative result: Pass
- What changed in the review result and why: the unread dependency and the stale comment are both gone. The typecheck is at baseline (IMP-28), and the 41 files that build the host service pass (IMP-29).
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (Medium) | Resolved | IR-004, `0fe9f0888c` | `grep ingressService` in host service: 0; type import removed; FU-752-08 resolved in this ticket; IMP-28, IMP-29 |
| CR-003 | Open (Low) | Resolved | IR-004, `0fe9f0888c` | relay comment line 11 lists `run_deleted` |

- New or remaining finding IDs: none
- Material score or classification changes: Cleanup Completeness 8 → 10; overall 10.0
- Recommended recipient: `/api_e2e_engineer`, then the informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - C-03; FU-752-07; FU-752-03;
  - `computer-manager.ts` at 499 lines;
  - live AC-012 and a CFA rerun on the merged tree are API/E2E's.

### CRR-006 — Targeted delta review of IR-005 (DEC-009, the demo's licence)

- Canonical review report updated: `code-review-report.md` (section "Round 5" and Latest Authoritative Result)
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review` of `git show 947ce5d1b7` (the demo's `package.json` licence field, its deleted `LICENSE`; no source code)
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-005; IMP-30, IMP-31)
- Relevant solution revision IDs: DEC-009 (Release 2, addition)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why: the demo is now AGPL-3.0-only, which matches `LICENSING.md:15` and `check_licensing.py` (the demo is not an Apache component). No other Apache claim is left in the demo. The licensing check passes (IMP-31), and the package is valid (IMP-30).
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| — | — | — | — | no open finding before this round |

- New or remaining finding IDs: none
- Material score or classification changes: none (10.0)
- Recommended recipient: `/api_e2e_engineer`, then the informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - as in CRR-005;
  - docs line: the Apache SDK READMEs point to the AGPL demo.

### CRR-007 — Full re-audit of IR-006 (SR-006: the removal port, the guard test, the `isRunActive` premise)

- Canonical review report updated: `code-review-report.md` (section "Round 6" and Latest Authoritative Result)
- Review entry point and round: Implementation Review, round 6
- Review scope: `Full Re-Audit` of `git show 269868385a`. Shared interface locations changed; the change is type-only and moves no runtime code.
- Triggering role, report path, and finding or case IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-006; IMP-32..34)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005 (AR-007, AR-008)
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: N/A (API-REV-002 ran before IR-006)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The direct module cycle `application-orchestration ↔ application-computers` is gone. The port is placed with the owners that ask it and has two implementations, so it is not empty indirection.
  - The module cycle that remains (77-module set; 76 on the base) closes only through pre-existing orchestration → platform/engine edges. The design records the deviation (AR-007, FU-752-08 architecture row), and its reason holds.
  - The guard test pins the forbidden edges. The `isRunActive` premise has its test.
  - Review gap: IR-001 created the direct cycle. CRR-001 and CRR-004 missed it because CRR-004 compared module edges from the previous round's commit, not from the ticket's base.
- Supported product scenario / material-premise basis changes: the AR-008 premise is now shown by test.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| — | — | — | — | no open finding before this round |

- New or remaining finding IDs: none
- Material score or classification changes: none (10.0)
- Recommended recipient: `/api_e2e_engineer`, then the informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - C-03, FU-752-03, FU-752-04, FU-752-05, FU-752-07;
  - the FU-752-08 architecture row;
  - the duplicate FU-752-08 numbering, which is the designer's.

### CRR-008 — Proportional test-code review of API-REV-002

- Canonical review report updated: `api-e2e-test-review-report.md` (section "Round 2" and Latest Authoritative Result)
- Review entry point and round: API/E2E Test Review, round 2
- Review scope: `N/A` (test review). The scope is `git show d8d513f0ce -- . ':!tickets'`: CFA-11, `nodeComputerIds` and `deleteBinding`.
- Triggering role, report path, and finding or case IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-L14, reruns API-L01..13, API-R01..07)
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005 (the code tested, e166880cf2)
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: delivery's TR-001 fix 992277351e
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: CFA-11 proves AC-012 through the real backend delete. It reads the outcomes as soon as the delete resolves, checks that no event arrives within 5 s, and confirms a repeated delete finishes. The fixture query is minimal. TR-001 is resolved.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open, non-blocking | Resolved | delivery 992277351e | reported by API/E2E; the test header and loader were corrected outside this round's diff |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer` once API/E2E confirms IR-006 (code after this round). It is sent through `/api_e2e_engineer` with CRR-007.
- Remaining risks or uncertainty: as in CRR-007.

