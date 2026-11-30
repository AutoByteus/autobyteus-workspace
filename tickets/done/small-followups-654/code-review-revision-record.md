# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | [code-review-report.md](code-review-report.md) | Implementation Review, IR-001 from `/implementation_engineer` | N/A | Fail (Local Fix; 9.3/10) | CR-654-01, CR-654-02, CR-654-03, CR-654-04 |
| CRR-002 | [code-review-report.md](code-review-report.md) | Implementation Review round 2, IR-002 from `/implementation_engineer` | Fail | Pass (9.5/10) | CR-654-01…04 resolved |
| CRR-003 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Post-API/E2E test-code review, API-REV-001 from `/api_e2e_engineer` | Pass | Fail (Local Fix, test code) | CR-654-T01, CR-654-T02 |
| CRR-004 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Post-API/E2E test-code review round 2, API-REV-002 from `/api_e2e_engineer` | Fail | Pass | CR-654-T01, CR-654-T02 resolved |
| CRR-005 | [code-review-report.md](code-review-report.md) | Implementation Review round 3, IR-003 (item P after DEC-002, SR-004) from `/implementation_engineer` | Pass | Pass | None |
| CRR-006 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Post-API/E2E test-code review round 3, API-REV-003 from `/api_e2e_engineer` | Pass | Pass | None |
| CRR-007 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Delivery round 2's test Local Fix (IR-004: MSP-124 → MSP-654-1) and the base refresh merge | Pass | Pass, one small API/E2E item | CR-654-T03 |
| CRR-008 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Post-API/E2E test-code review round 5, API-REV-004 from `/api_e2e_engineer` | Pass (T03 open) | Pass | CR-654-T03 resolved |

## Revision Entries

### CRR-001 — Initial source review of the small follow-ups (IR-001)

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` (the three High items, K1, I1 and H2–H4, read in full; the Low items read or sampled per the report)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md); `f0144263f9..750b0ed876`
- Relevant solution revision IDs: SR-001…SR-003
- Relevant architecture-review revision IDs: ARCH-REV-001…ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, Local Fix
- What changed in the review result and why: this is the initial result.
  - **Correct:** the High items, including the K1 split (the cited regex loses CRLF text) and the H2 mounted-Team routing; the L9 Org fix follows the view contract.
  - **Four Local Fixes:**
    - CR-654-01: L7's English note constant;
    - CR-654-02: FU-001's dead `getSessionMessages`, left by L6, now this ticket's work;
    - CR-654-03: a stale duplicate comment;
    - CR-654-04: NP-03's red case in a probe this ticket edits, cause not stated.
  - FU-002, FU-003 and FU-005 are confirmed as follow-ups.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-654-01…CR-654-04
- Material score or classification changes: N/A
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - P awaits DEC-002 (the switch and the second layout must go before delivery);
  - FU-003 (urgent);
  - D not reproduced;
  - the whole phone probe not re-run on the final head.

### CRR-002 — Recheck of the Local Fixes (IR-002)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 2)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` of `cbd19d0ad2..06e8f976c1`, with a re-audit of each touched file
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, IR-002; CR-654-01…04
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: all four fixes are verified (see the table in the report); none of the removed names is left. FU-006, new, is accepted as a follow-up: the live Claude suites can't run on the vault, which predates this change and is test infrastructure.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-654-01 | Open | Resolved | `e78367852e` | Localized key, `t` passed by both surfaces, zh-CN spec, MSP-102/103 run-5 |
| CR-654-02 | Open | Resolved | `4bbbcc27cd` | Removal complete, search clean, 373 Claude unit tests, typecheck at baseline (IMP-24) |
| CR-654-03 | Open | Resolved | `a79aee3bf4` | One doc comment |
| CR-654-04 | Open | Resolved | `b5083fd639` | Stale case (the Daily Assistant offered since autobyteus-455); Nodes probe 14/14 (IMP-25) |

- New or remaining finding IDs: none
- Material score or classification changes: 9.3 → 9.5; every category ≥ 9.2
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - P awaits DEC-002;
  - FU-003 (urgent);
  - FU-006 (the live Claude suites aren't run);
  - D not reproduced;
  - the whole phone probe not re-run end to end on the final head.

### CRR-003 — Post-API/E2E test-code review (API-REV-001)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md)
- Review entry point and round: post-API/E2E durable test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md); RF-01, RSW-02, MSP-39, MSP-124, node-files; `d7bd55d7af`, `41baa7e362`, evidence `12efaf8c51`
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002, source)
- Current authoritative result: Fail, Local Fix (test code)
- What changed in the review result and why: the five test files prove their requirements well, apart from two small items:
  - CR-654-T01: RF-01's per-part bound has 64 KiB of slack its message denies (the evidence shows the parts at the cap), and the file carries unused model-list fields under 638's "RUN-03/04" comment;
  - CR-654-T02: MSP-124's temp folder is named `msp121-`.

  FU-007 and FU-008 are confirmed as follow-ups (FU-007's error path is unchanged by H2 and known at the base).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (no prior test-review finding)

- New or remaining finding IDs: CR-654-T01, CR-654-T02
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: FU-003 (urgent), FU-006, FU-007, FU-008; P awaits DEC-002

### CRR-004 — Test-code recheck (API-REV-002)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 2)
- Review entry point and round: post-API/E2E durable test-code review, round 2
- Review scope: `N/A` (test review; the recheck of the two findings)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-002; test fix `a8c3a42abb`, documents `04764b0724`
- Relevant solution revision IDs: SR-003
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why:
  - RF-01 asserts the exact 2 MiB cap; the copied unused fields and comment are removed; it re-ran and passed.
  - MSP-124's temp prefix is fixed.
  - No other change.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-654-T01 | Open | Resolved | `a8c3a42abb`; API-REV-002 | Exact `≤ 2 * 1024 * 1024`; fields and comment gone; `Tests 1 passed (1)`; parts without the note 2,097,069 and 2,097,101 bytes |
| CR-654-T02 | Open | Resolved | `a8c3a42abb` | `msp124-`; `node --check` |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - P awaits DEC-002;
  - FU-003 (urgent), FU-006, FU-007;
  - H2's real commit window not driven end to end.

### CRR-005 — Item P after DEC-002 (IR-003)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 3)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` of `48e92a5677` (`NodeRow.vue`, the removed switch and spec, NP-P), with the size and leftover checks
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, IR-003; SR-004 (DEC-002: compact)
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002 source; CRR-004 tests)
- Current authoritative result: Pass
- What changed in the review result and why: one layout is kept, as chosen. The switch, the other layout and its spec are removed, and none of their names is left. `NodeRow.vue` is at 297 lines. NP-P checks the one grid across sizes and locales; the Nodes probe passes 14/14 and the node specs 69/69 (IMP-26). The CRR-002 delivery condition is met.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (no open finding)

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer` (per the handoff rule for a passed implementation review); the change is the row layout only, and its probe already re-ran (IMP-26)
- Remaining risks or uncertainty:
  - the base is 40+ commits ahead (autobyteus-546 removed `restoreAgentRun` and `agentRunCollaborationMemberProjection`), for delivery's refresh;
  - FU-003 (urgent), FU-006, FU-007.

### CRR-006 — Item P's probe after API-REV-003

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 3)
- Review entry point and round: post-API/E2E durable test-code review, round 3
- Review scope: `N/A` (test review; `1f643962da`)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-003; NP-02's probe race, NP-P
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The probe's `text()` helper no longer waits 30 s for a line removed between its count and its read. That is a probe race (a "Checking…" line ends when its check settles); the product behaved correctly.
  - The read is bounded at 2 s, with null meaning "not there", as a count of 0 already says.
  - The whole Nodes probe passes 14/14; the specs, guards, audit and typecheck pass.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (no open finding)

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - the base is 40+ commits ahead (autobyteus-546's removed GraphQL fields);
  - FU-003 (urgent), FU-006, FU-007.

### CRR-007 — The base refresh and the H4 case rename (IR-004)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 4)
- Review entry point and round: test-code review of delivery round 2's Local Fix, round 4, with the merge check
- Review scope: `b947069a37` (the rename), and merge `e751b8b6bc` checked as an exact union
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, IR-004; `release-deployment-report.md` § Delivery Round 2; DEL-01 (duplicate `MSP-124`)
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: delivery round 2
- Prior authoritative result: Pass (CRR-006)
- Current authoritative result: Pass, with CR-654-T03 open (API/E2E-owned, small)
- What changed in the review result and why:
  - The rename is complete.
  - The merge is an exact union: 217 and 215 files, both sides' lines identical, three shared files keeping both sides.
  - No use of the removed GraphQL fields, and no base use of the names this ticket removed.
  - The case-ID spec, the typechecks and both cases alone pass (IMP-27).
  - New: CR-654-T03. The probe's case list comment lacks H4's case.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (no open finding before this round)

- New or remaining finding IDs: CR-654-T03
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: FU-003 (urgent), FU-006, FU-007

### CRR-008 — CR-654-T03 and H4 on the merged branch (API-REV-004)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 5)
- Review entry point and round: post-API/E2E durable test-code review, round 5
- Review scope: `N/A` (test review; `3621336e81`)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-004; CR-654-T03, MSP-654-1
- Relevant solution revision IDs: SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: delivery round 2
- Prior authoritative result: Pass with CR-654-T03 open (CRR-007)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The case list line is added (comment only).
  - H4 re-ran on the merged branch with builds made after the merge: MSP-119, MSP-120 and MSP-654-1 pass, and the H4 specs pass (60).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-654-T03 | Open | Resolved | `3621336e81` | The `MSP-654-1 autobyteus-654 H4` entry in `mobile-shell-probe.mjs`; `node --check` |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-003 (urgent), FU-006, FU-007
