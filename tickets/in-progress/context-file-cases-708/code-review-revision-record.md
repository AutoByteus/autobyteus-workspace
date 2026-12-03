# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-003, Round 2's code) | N/A | Pass | None |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review, round 2 (API-R2-06) | Pass | Fail: implementation Local Fix | CR-001 (new) |
| CRR-003 | `code-review-report.md` | Implementation Review, Targeted Delta, round 3 (IR-004) | Fail | Pass | CR-001 (resolved) |
| CRR-004 | `code-review-report.md` | API/E2E Failure-Origin Review, round 4 (API-R2-09) | Pass | Fail: implementation Local Fix | CR-002 (new) |
| CRR-005 | `code-review-report.md` | Implementation Review, Targeted Delta, round 5 (IR-005) | Fail | Pass | CR-002 (resolved) |
| CRR-006 | `api-e2e-test-review-report.md` | API/E2E Test Review, round 1 (API-REV-004) | N/A | Not Applicable (no durable test changed in API/E2E) | None |
| CRR-007 | `code-review-report.md` | Implementation Review, Targeted Delta, round 6 (IR-006, K5) | Pass | Fail: Design Impact | CR-003 (new) |

## Revision Entries

### CRR-001: initial implementation review of IR-003 (Pass)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/code-review-report.md`
- Review entry point and round: Implementation Review, round 1 (the first code review on 708; Round 1 went the direct route)
- Review scope: `Full Review` of `76954a6776..04a9ab356e` (the head `307cb1fd0d` adds documents only)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-003, Large / High): R2-a…R2-d, K4
- Relevant solution revision IDs: SR-003…SR-006
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002, IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A (Round 1's delivery is context only)
- Prior authoritative result: N/A
- Current authoritative result: Pass, 9.5 / 10
- What changed in the review result and why:
  - The runner has one owner of "running" (`inFlight`), and an interrupted migration resumes in registered order.
  - The repair proves owners by folder and file (K1–K4), follows the 677 backup rule and AR-005, is frozen, and is appended last with its prerequisites.
  - The audit holds P's transitive dependents with it.
  - Six candidates were rejected with reasons (C-1…C-6).
  - No checks were re-run: the recorded results at `04a9ab356e` hold.
- Supported product scenario / material-premise basis changes: S-1…S-4 established; MP-001 as decided (SR-004).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: N-1 (REQ-R2-1's wording); the handoff's Known Risks; C-1, C-2 and C-4 notes.

### CRR-002: failure-origin review of API-R2-06 (stale registry-position tests)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/code-review-report.md` ("Round 2 Failure-Origin Finding")
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A` (failure-origin). Read: the four tests' registry assertions; a sweep for tests pinning the registry's tail.
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` (evidence commit `6c9257fceb`): API-R2-06
- Relevant solution revision IDs: SR-003…SR-006
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Fail. The origin is implementation: CR-001, `Local Fix`.
- What changed in the review result and why:
  - Appending the repair (REQ-R2-5) left four tests asserting the previous tail. They fail 4 here and pass 37/37 on Round 1's tree.
  - The fix restates them with the repair last, as 677 (`67f9349d08`) and 661 did.
  - The watcher timeout is TESTING.md's busy-Mac case and not this change.
- **Review gap I own:** I did not sweep for tests that pin the registry's tail.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (CRR-001 had no findings).

- New or remaining finding IDs: CR-001
- Material score or classification changes: cleanup completeness falls below 9.2 until CR-001 is fixed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: as CRR-001 (N-1; the Known Risks; the C-1, C-2 and C-4 notes).

### CRR-003: targeted delta review of IR-004 (Pass)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/code-review-report.md` ("Round 3 Targeted Delta Review")
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` of `0bc3bd009f` (four test files, no source)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-004, IMP-R2-16): CR-001
- Relevant solution revision IDs: SR-003…SR-006
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003, IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-002)
- Current authoritative result: Pass, 9.5 / 10
- What changed in the review result and why:
  - The four pins state today's order with the repair last, restated rather than loosened.
  - The sweep finds no other pin.
  - The whole server `test:unit` is green at `0bc3bd009f` (IMP-R2-16); I re-ran nothing.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-001 | Resolved | `0bc3bd009f`; `evidence/implementation-r2/IMP-R2-16-server-unit.txt` (9,640 passed, exit 0) |

- New or remaining finding IDs: None
- Material score or classification changes: cleanup completeness restored; overall 9.5.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: as CRR-001.

### CRR-004: failure-origin review of API-R2-09 (a stale E2E case of the removed window)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/code-review-report.md` ("Round 4 Failure-Origin Finding")
- Review entry point and round: API/E2E Failure-Origin Review, round 4
- Review scope: `N/A` (failure-origin). Read: the failing case `:835-889`, the gate case `:892-…`, and a sweep of `tests/` for the window by name and by value.
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Round 2 revalidation" (API-REV-003, `1d1ee5139a`): API-R2-09
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003, IR-004
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-003)
- Current authoritative result: Fail. The origin is implementation: CR-002, `Local Fix`.
- What changed in the review result and why:
  - The case pins the removed 15-minute window by a backdating value. Its first start now resumes the migration, as SR-005 decided.
  - It is rewritten to the resume rule. The gate stays proven by the `FAILED` case at `:892`, so there is no design question.
- **Review gap I own:** I searched for the removed window by name only, not by value.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-001 | Still resolved | API-R2-08 (71 passed) |

- New or remaining finding IDs: CR-002
- Material score or classification changes: cleanup completeness falls below 9.2 until CR-002 is fixed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: as CRR-001. EC-06, DCF-E2E-007 and RC-13 are not this change (API-REV-003).

### CRR-005: targeted delta review of IR-005 (Pass)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/code-review-report.md` ("Round 5 Targeted Delta Review")
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review` of `182ddfc860` (one E2E file, no source)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-005, IMP-R2-17): CR-002
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-004, IR-005
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-004)
- Current authoritative result: Pass, 9.5 / 10
- What changed in the review result and why:
  - The case asserts the resume rule in one start; the backdating and the held half are removed with a reason.
  - IMP-R2-17 shows the file at 5/5. I re-ran nothing.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-002 | Resolved | `182ddfc860`; `evidence/implementation-r2/IMP-R2-17-custom-provider-e2e.txt` (5 passed, exit 0) |
| CR-001 | Still resolved | API-R2-08 |

- New or remaining finding IDs: None
- Material score or classification changes: cleanup completeness restored; overall 9.5.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: as CRR-001.

### CRR-006: API/E2E test-code review after API-REV-004 (Not Applicable)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/api-e2e-test-review-report.md` (new)
- Review entry point and round: API/E2E Test Review, round 1
- Review scope: the durable test files API/E2E added, updated or removed in Round 2. There were none: `6c9257fceb`, `1d1ee5139a` and `f29df240bd` change only `tickets/`.
- Triggering role, report path, and finding or scenario IDs: API/E2E, `api-e2e-execution-coverage-report.md` "Round 2, IR-005" (API-REV-004, Pass 95%)
- Relevant solution revision IDs: SR-003…SR-006
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003…IR-005
- Relevant API/E2E revision IDs: API-REV-002…API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A (first test review)
- Current authoritative result: `Not Applicable`, so the package passes to delivery
- What changed in the review result and why:
  - No durable test changed in API/E2E. The round's test changes were implementation's and passed source review (CRR-001, CRR-003, CRR-005).
  - API-R2-10b shows the restated case fails on the base's window.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no prior test-review findings).

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: as CRR-001; EC-06, DCF-E2E-007 and RC-13 are not this change.

### CRR-007: targeted delta review of IR-006, K5 (Fail, Design Impact)

- Canonical review report updated: `tickets/in-progress/context-file-cases-708/code-review-report.md` ("Round 6 Targeted Delta Review")
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review` of `182ddfc860..de4503a0af` (the conversion file, two comment and text changes, the tests). The scope stays within the repair's conversion. No runner or registry change.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-006): DEL-O05, K5
- Relevant solution revision IDs: SR-006. No SR covers K5.
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: DEL-O05 (delivery's observation)
- Prior authoritative result: Pass (CRR-005)
- Current authoritative result: Fail, CR-003, `Design Impact`, to `/solution_designer`
- What changed in the review result and why:
  - K5 rightly fixes delegated runs' Org-route links, which answer 404. But it also rewrites Org agent units' links, which are served, current, and still written by today's web (`agentOrgContextsStore.ts:338`, `context-file-owner-types.ts:162`). That breaks REQ-R2-2 and REQ-R2-3 on ordinary installs.
  - K5 has no recorded design basis, and leaving Org units unchanged needs an owner rule the design must set.
- Supported product scenario / material-premise basis changes: a new scenario, S-5: an Org member's delegated run after an ordinary upgrade (DEL-O05). It is to be recorded by the designer.

#### Prior Finding Resolution

| Finding | Resolution | Evidence |
| --- | --- | --- |
| CR-001, CR-002 | Still resolved | unchanged |

- New or remaining finding IDs: CR-003
- Material score or classification changes: Runtime Correctness And Behavioral Fidelity 8.6.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: as CRR-001.
