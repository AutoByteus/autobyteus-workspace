# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | [code-review-report.md](code-review-report.md) | Implementation Review, Part B steps 1-4 (IR-002…IR-005) from `/implementation_engineer` | N/A | Fail (Local Fix; 9.3/10) | CR-688-01, CR-688-02, CR-688-03, CR-688-04 |
| CRR-002 | [code-review-report.md](code-review-report.md) | Implementation Review round 2, IR-006 from `/implementation_engineer` | Fail | Pass (9.5/10) | CR-688-01…04 resolved |
| CRR-003 | [code-review-report.md](code-review-report.md) (§ Round 3) | Failure-origin review of API-REV-002 from `/api_e2e_engineer` | Pass | Fail (3 Local Fix, 1 Design Impact) | F-API-2, F-API-3, F-API-4, F-API-5 |
| CRR-004 | [code-review-report.md](code-review-report.md) (§ Round 4) | Recheck of IR-007 (`dcd3419f89`) from `/implementation_engineer` | Fail | Pass (9.5/10) | F-API-2…F-API-5 resolved |
| CRR-005 | [code-review-report.md](code-review-report.md) (§ Round 5) | Failure-origin review of API-REV-003 (interim) from `/api_e2e_engineer` | Pass | Fail (2 Local Fix) | F-API-6, F-API-7 |
| CRR-006 | [code-review-report.md](code-review-report.md) (§ Round 6) | Recheck of IR-008 (`c9572600a4`) from `/implementation_engineer` | Fail | Pass (9.5/10) | F-API-6, F-API-7 resolved |
| CRR-007 | [code-review-report.md](code-review-report.md) (§ Round 7) | Failure-origin review of API-REV-004 from `/api_e2e_engineer` | Pass | Fail (2 Local Fix) | F-API-8, F-API-9 |
| CRR-008 | [code-review-report.md](code-review-report.md) (§ Round 8) | Recheck of IR-009 (`605a13ff9d`) from `/implementation_engineer` | Fail | Pass (9.5/10) | F-API-8, F-API-9 resolved |
| CRR-009 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Post-API/E2E test-code review after API-REV-005 Pass from `/api_e2e_engineer` | Pass (source) | Pass (tests) | none |
| CRR-010 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 2) | Test review of the AGY proof (`aa866e1753`) from `/api_e2e_engineer` | Pass (tests) | Pass (tests) | none |
| CRR-011 | [code-review-report.md](code-review-report.md) (§ Round 9) | Complete review after the merge of origin/personal (IR-010) from `/implementation_engineer` | Pass | Fail (9.2; 5 Local Fix) | CR-688-05…CR-688-09 |
| CRR-012 | [code-review-report.md](code-review-report.md) (§ Round 10) | Recheck of IR-011 (`012a434a38`) from `/implementation_engineer` | Fail | Pass (9.4/10) | CR-688-05…CR-688-09 resolved |
| CRR-013 | [code-review-report.md](code-review-report.md) (§ Round 11) | Failure-origin review of API-REV-006 from `/api_e2e_engineer` | Pass | Fail (API/E2E Local Fix) | F-API-10, F-API-11 |
| CRR-014 | [code-review-report.md](code-review-report.md) (§ Round 12) | F-API-10's path and F-API-11's rerun (API-REV-007) from `/api_e2e_engineer` | Fail | Fail (Local Fix) | F-API-10 open; F-API-11 resolved |
| CRR-015 | [code-review-report.md](code-review-report.md) (§ Round 13) | Recheck of IR-012 (`20e6791725`) from `/implementation_engineer` | Fail | Pass (9.4/10) | F-API-10 resolved |
| CRR-016 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 3) | Post-API/E2E test review after API-REV-008 Pass from `/api_e2e_engineer` | Pass (source) | Pass (tests) | none |
| CRR-017 | [code-review-report.md](code-review-report.md) (§ Round 14) | Merge of origin/personal `f50a80e57e` (IR-013) from `/implementation_engineer` | Pass | Pass (9.4/10) | none |
| CRR-018 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 4) | Post-API/E2E test review after API-REV-009 Pass from `/api_e2e_engineer` | Pass | Not Applicable (no durable test change) | none |
| CRR-019 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 5) | Test review after API-REV-010 Pass (the base's browser probes) from `/api_e2e_engineer` | Pass | Pass | none |
| CRR-020 | [code-review-report.md](code-review-report.md) (§ Round 15) | Merge of origin/personal `c91d5ce471` (IR-014) from `/implementation_engineer` | Pass | Pass (9.4/10) | none |
| CRR-021 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 6) | Test review after API-REV-011 Pass (the fourth refresh's live suites) from `/api_e2e_engineer` | Pass | Pass | none |
| CRR-022 | [code-review-report.md](code-review-report.md) (§ Round 16) | Merge of origin/personal `bade199959` (IR-015) from `/implementation_engineer` | Pass | Pass (9.4/10) | none |
| CRR-023 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 7) | Test review after API-REV-012 (Pass by reach) from `/api_e2e_engineer` | Pass | Not Applicable (no durable test change) | none |
| CRR-024 | [code-review-report.md](code-review-report.md) (§ Round 17) | Merge of origin/personal `464bda0e9b` (IR-016) from `/implementation_engineer` | Pass | Pass (9.4/10) | none |
| CRR-025 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 8) | Test review after API-REV-013 Pass from `/api_e2e_engineer` | Pass | Pass | none |

## Revision Entries

### CRR-001 — Part B's first source review (steps 1-4)

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of Part B (`642e79df6c..3678427655`)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md)
- Relevant solution revision IDs: SR-006…SR-018
- Relevant architecture-review revision IDs: ARCH-REV-001…ARCH-REV-003
- Relevant implementation revision IDs: IR-002…IR-005
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, Local Fix
- What changed in the review result and why: this is the initial result.
  - **Correct and complete:** the ownership map; C-1, C-3, C-6 and C-8; the whole-turn window and pages; the removals. The reviewer re-ran the history window, the order gate and the earlier-history spec (57 tests).
  - **Four Local Fixes:**
    - CR-688-01: an expired cursor ends earlier history silently; C-4's new snapshot is not implemented, and a runtime switch triggers it;
    - CR-688-02: FU-004's dead mocks, in a spec this ticket edits;
    - CR-688-03: FU-003's live e2e belongs on the DEC-014 list;
    - CR-688-04: the trim's comment.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-688-01…CR-688-04
- Material score or classification changes: N/A
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - DEC-014's 93 + 43 e2e files for API/E2E;
  - `agent-run.ts` at 498 lines.

### CRR-002 — Recheck of the Local Fixes (IR-006)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 2)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` of `6819358de4`, with a re-audit of the files it touches
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, IR-006; CR-688-01…04
- Relevant solution revision IDs: SR-017, SR-018
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why:
  - An expired cursor now renews the view's snapshot (C-4). The renewal ends when the snapshot assigns a new conversation, which `applyAgentStreamSnapshot` does.
  - The dead mocks are removed.
  - The AGY gate is on the DEC-014 list.
  - The comment is corrected.
  - The changed specs pass (106).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-688-01 | Open | Resolved | `6819358de4` | `renewViewSnapshot` and `renewing`; specs for renewal, no stream, drop-and-reopen and the dots; doc sentence |
| CR-688-02 | Open | Resolved | `6819358de4` | Dead mocks removed; 64 cases pass |
| CR-688-03 | Open | Resolved | `6819358de4` | On the IMP-18 list with its reason |
| CR-688-04 | Open | Resolved | `6819358de4` | The comment states the rule |

- New or remaining finding IDs: none
- Material score or classification changes: 9.3 → 9.5; every category ≥ 9.2
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - DEC-014's 94 + 43 e2e files to rewrite;
  - `agent-run.ts` at 498 lines.

### CRR-003 — Failure-origin review of API/E2E Part B round 1 (API-REV-002)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 3)
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: the code paths of F-API-2…F-API-5 at `6819358de4`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, [api-e2e-revision-record.md](api-e2e-revision-record.md), `evidence/API-B/F-API-2…5`
- Relevant solution revision IDs: SR-018, SR-019
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail
- What changed in the review result and why:
  - **F-API-2 (`Local Fix`):** the shared synthetic marker turn `runtime_switch` is dropped by the active snapshot's keep rule. It also merges all markers into one window unit and can serve as a page anchor. This breaks C-1 and C-5/C-4.
  - **F-API-3 (`Local Fix`):** `followAgentRun` follows standalone roots only. This breaks UC-3.
  - **F-API-4 (`Local Fix`):** the history failed-tool frame drops the stored result. This breaks C-2/V-1.
  - **F-API-5 (`Design Impact`):** C-6 removes a member's `ERROR` from root views. The readiness-failure card has no `AgentRun`, so no view shows it, for every root kind (the test breaks the writer only under the Org root).
- Supported product scenario / material-premise basis changes: F-API-5's "Agent and Team roots pass" is corrected (not tested).

#### Prior Finding Resolution

None (new findings)

- New or remaining finding IDs: F-API-2, F-API-3, F-API-4, F-API-5
- Material score or classification changes: Runtime Correctness is below 9.2 until the Local Fixes land.
- Recommended recipient:
  - `/solution_designer` (F-API-5);
  - `/implementation_engineer` (F-API-2…4).
- Remaining risks or uncertainty:
  - F-API-5's decision may share F-API-3's root-following path, so the two fixes should be sequenced together.

### CRR-004 — Recheck of the CRR-003 fixes and DEC-018 (IR-007)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 4)
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` of `dcd3419f89`
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-007); F-API-2…F-API-5
- Relevant solution revision IDs: SR-019, SR-020 (DEC-018)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why:
  - A marker is a turnless row from the replay boundary onward: its own unit, kept by an active snapshot, and on the web counted by its own frame's turn.
  - A Team member, including one in an Org Team unit, is followed through its Team root.
  - Stored tool outcomes keep their arguments, result and `provider_state`.
  - A failed start's card is relayed, unnumbered, while no run is bound.
  - The changed specs pass: 35 server, 57 web.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-API-2 | Open | Resolved | `dcd3419f89` | turnless marker group; `keepsStored(null)`; web notice turn; `runtime-switch-marker-units.test.ts`, `earlierHistory.spec.ts` |
| F-API-3 | Open | Resolved | `dcd3419f89` | `followTeamMember`, `memberHost`, `followSessionRun`; follower and member-stream specs |
| F-API-4 | Open | Resolved | `dcd3419f89` | outcome frames carry arguments, result and `provider_state`; converter spec |
| F-API-5 | Open | Resolved | `748b08206c`, `0431037a80`, `dcd3419f89` | DEC-018 and N-3/N-4; `relayFailedStart`; the N-4 specs |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness is back to 9.4; overall 9.5
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - A member run that ends while its Team stays registered keeps the stale binding, which would suppress a later card. This is not reachable today.
  - A member of a released Org run is still followed as a run of its own.

### CRR-005 — Failure-origin review of API/E2E Part B round 2, interim (API-REV-003)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 5)
- Review entry point and round: API/E2E Failure-Origin Review, round 5
- Review scope: the code paths of F-API-6 and F-API-7 at `dc76ec37c6`, compared with the base `fd23fe4326`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md), `evidence/API-B2/F-API-6…`, `F-API-7…`
- Relevant solution revision IDs: SR-019 (DEC-016), SR-020
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Fail
- What changed in the review result and why:
  - **F-API-6:** the member open commits before the stream's first snapshot, and `showMemberStream` reports no outcome. This breaks DEC-016 and the base's await-then-focus flow.
  - **F-API-7:** the snapshot application reads file changes as a `run`, which the node answers with nothing for a member. This breaks design line 287.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (new findings)

- New or remaining finding IDs: F-API-6, F-API-7
- Material score or classification changes: Runtime Correctness is below 9.2 until they are fixed.
- Recommended recipient: `/implementation_engineer`; non-blocking design-text note to `/solution_designer` (DEC-016 in the design spec's "A member's open")
- Remaining risks or uncertainty: other member-open callers (Org, delegated, Team open) must use the same success point.
- Process note: API-REV-003 was an interim report ("my remaining runs continue"). The founder's rule, which arrived after this round via the Solution Designer, has a reviewer send such a report back. The two findings are confirmed in code and stand. From now on, an interim API/E2E report is returned to `/api_e2e_engineer` without a failure-origin review.

### CRR-006 — Recheck of the CRR-005 fixes (IR-008)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 6)
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review` of `c9572600a4` (web only)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-008); F-API-6, F-API-7
- Relevant solution revision IDs: SR-019 (DEC-016), DEC-019
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why:
  - A member's open succeeds at its stream's first applied snapshot, where the caller commits. A refusal, a loss or a failed snapshot before that point fails it and keeps the shown member. Every caller that opens a member follows this.
  - A member's file changes are read by its kind.
  - The new specs pass (10). IMP-23's typecheck, wide specs and harness results are reused.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-API-6 | Open | Resolved | `c9572600a4` | `showMemberStream` commit at first snapshot; `snapshot`/`snapshot_failed` events; callers; `memberAgentStreams.spec.ts`, `teamMemberInspectionCoordinator.spec.ts` |
| F-API-7 | Open | Resolved | `c9572600a4` | `readSubject` on the stream; `applyAgentStreamSnapshot` reads by kind; member-kind read spec |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness is back to 9.4; overall 9.5
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty:
  - The Org agent selection has no busy state (the implementer's stated limitation).
  - After a failed open on a rebuilt view, a stale stream keeps folding into the old context until the next open.

### CRR-007 — Failure-origin review of API/E2E Part B round 3 (API-REV-004)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 7)
- Review entry point and round: API/E2E Failure-Origin Review, round 7
- Review scope: the code paths of F-API-8 and F-API-9 at `c9572600a4`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (round 3, on `codex/conversation-order-688-api-e2e`), `evidence/API-B3/F-API-8…`, `F-API-9…`
- Relevant solution revision IDs: SR-019, SR-020
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-008
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-006)
- Current authoritative result: Fail
- What changed in the review result and why:
  - **F-API-8:** on each Org rebuild, `adoptLocalContexts` replaces the shown agent's state with the Org candidate's empty one, and the same-context branch skips a new snapshot. The adoption was a base rule that C-6 made untrue.
  - **F-API-9:** the session-end close leaves Team member streams open. A same-member show reconnects a stream that a credential refusal had stopped.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (new findings)

- New or remaining finding IDs: F-API-8, F-API-9
- Material score or classification changes: Runtime Correctness is below 9.2 until they are fixed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the exact caller that reopens F-API-9 every second is inferred, not traced; the implementer's spec pins it.

### CRR-008 — Recheck of the CRR-007 fixes (IR-009)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 8)
- Review entry point and round: Implementation Review, round 8
- Review scope: `Targeted Delta Review` of `605a13ff9d` (web only)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-009); F-API-8, F-API-9
- Relevant solution revision IDs: SR-020
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-009
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-007)
- Current authoritative result: Pass
- What changed in the review result and why:
  - An Org rebuild keeps the stream-owned state and adopts only config and status.
  - A credential-refused stream stays closed.
  - The session end releases every member stream until the page pairs again.
  - The changed specs pass (46). IMP-24 is reused.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-API-8 | Open | Resolved | `605a13ff9d` | `adoptLocalContexts` keeps state, adopts config and status; `agentOrgContextHydration.spec.ts` |
| F-API-9 | Open | Resolved | `605a13ff9d` | `credentialRefused` guard; `releaseAllMemberStreams`/`resumeMemberStreams`; `memberAgentStreams.spec.ts`, `closeAllLiveStreams.spec.ts` |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness is back to 9.4; overall 9.5
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: the caller that re-showed the members every second is not pinned. Both reopen paths are closed, and MSP-32 confirms it at system level.

### CRR-009 — Proportional test-code review after API/E2E Part B round 4 (API-REV-005)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the 11 API/E2E test commits of Part B (`c335d858bb` … `3a0b399447`), all test files
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-005 (report `4ae70313f6` on `codex/conversation-order-688-api-e2e`)
- Relevant solution revision IDs: SR-019, SR-020 (DEC-016…DEC-019)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-006…IR-009
- Relevant API/E2E revision IDs: API-REV-002…API-REV-005
- Relevant delivery revision IDs: N/A
- Prior authoritative result: source review Pass (CRR-008)
- Current authoritative result: test review Pass
- What changed in the review result and why:
  - The DEC-014 rewrite keeps every case and maps the projection assertions to frames and rows.
  - The helpers read the product's own frames.
  - DEC-016, DEC-018 and F-API-6…9 are asserted through their real triggers.
  - No skip, `.fails` or todo was added.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (first test review)

- New or remaining finding IDs: none
- Material score or classification changes: N/A (no scorecard for test review)
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - FU-003 (SDV-06) and FU-004 (the delegated background-task gate) are open outside the ticket and fail on the base too.
  - DEC-019 holds the merge.

### CRR-010 — Test review of the AGY proof (`aa866e1753`)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 2)
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: `agy-background-task-live.e2e.test.ts` (+28/−1)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, the execution report's "AGY Proof" section; SCN-001, SCN-002, Stop
- Relevant solution revision IDs: DEC-017
- Relevant API/E2E revision IDs: API-REV-005
- Prior authoritative result: Pass (CRR-009)
- Current authoritative result: Pass
- What changed in the review result and why: the live AGY suite now asserts the runtime and model from the run's own stored record. The `agy` process count is recorded as evidence only.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: none new

### CRR-011 — Complete review of Part B after the merge of origin/personal (IR-010)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 9)
- Review entry point and round: Implementation Review, round 9 (`Full Review`, at the user's direction)
- Review scope: all of Part B against `fd23fe4326`, at HEAD `253a433861`, plus the merge's union check
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) "Merge of origin/personal 9a77fba5bc (IR-010)", `evidence/IMP-25-merge-personal-9a77fba5bc.log`
- Relevant solution revision IDs: SR-006…SR-020
- Relevant architecture-review revision IDs: ARCH-REV-001…ARCH-REV-004
- Relevant implementation revision IDs: IR-002…IR-010
- Relevant API/E2E revision IDs: API-REV-002…API-REV-005
- Relevant delivery revision IDs: the delivery engineer's merge Local Fix
- Prior authoritative result: Pass (CRR-008 source; CRR-010 tests)
- Current authoritative result: Fail
- What changed in the review result and why:
  - The merge is an exact union, except 13 hand-resolved files, which carry D1 and D2 into Part B correctly.
  - The complete trace of the design to the code finds the ownership map's pending tray never built. A queued message splits the running turn's output live, unlike the reload (CR-688-05, reproduced).
  - It also finds test-only exports (CR-688-06), dead mocks (CR-688-07), stale docs (CR-688-08) and DEC-009 unmet for background runs (CR-688-09).
- Supported product scenario / material-premise basis changes: none
- Process note: the reviewer's CRR-010 commit `f0011483bd` committed the implementer's staged merge (see the report). It is not rewritten.

#### Prior Finding Resolution

All earlier findings (CR-688-01…04, F-API-2…9) remain resolved.

- New or remaining finding IDs: CR-688-05, CR-688-06, CR-688-07, CR-688-08, CR-688-09
- Material score or classification changes: 9.5 → 9.2; Runtime Correctness 8.8, Cleanup Completeness 9.0
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty:
  - CR-688-05 is likely also on the base (not checked).
  - Four files sit at 497-498 lines.

### CRR-012 — Recheck of the CRR-011 fixes (IR-011)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 10)
- Review entry point and round: Implementation Review, round 10
- Review scope: `Targeted Delta Review` of `012a434a38` (web only) and the paths the tray reaches
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-011); CR-688-05…09
- Relevant implementation revision IDs: IR-011
- Prior authoritative result: Fail (CRR-011)
- Current authoritative result: Pass
- What changed in the review result and why:
  - Pending input now has one owner, the tray, shown after the rows. The input's row lands where the fold reaches it.
  - The test-only exports, the dead mocks and the stale docs are gone.
  - Browser focus follows the shown agent.
  - The A-1 harness's H-queued history passes 52/52.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-688-05 | Open | Resolved | `012a434a38` | `pendingTray.ts`; `handleUserMessageRow` takes the entry; H-queued 52/52; MSP-685-3 |
| CR-688-06 | Open | Resolved | `012a434a38` | exports removed; no reference remains |
| CR-688-07 | Open | Resolved | `012a434a38` | mocks removed |
| CR-688-08 | Open | Resolved | `012a434a38` | four passages corrected |
| CR-688-09 | Open | Resolved | `012a434a38` | `isShownAgent` in `applyLiveAgentFrame`; spec |

- New or remaining finding IDs: none
- Material score or classification changes: 9.2 → 9.4; every category ≥ 9.2
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: none new. A cancelled queued entry now leaves the view (matches the reload).

### CRR-013 — Failure-origin review of API/E2E Part B round 5 (API-REV-006)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 11)
- Review entry point and round: API/E2E Failure-Origin Review, round 11
- Review scope: the code paths of F-API-10 and F-API-11 at `012a434a38`, and the raw run output in `/tmp/s688/r5/runs`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (round 5); DCR-002, SDD-15
- Relevant implementation revision IDs: IR-010, IR-011
- Relevant API/E2E revision IDs: API-REV-006
- Prior authoritative result: Pass (CRR-012)
- Current authoritative result: Fail, owned by API/E2E
- What changed in the review result and why:
  - **F-API-10:** the Org's "lost while sending" comes only from `AgentOrgPendingCommands.rejectAll`. IR-011's own-send drop does not reach Org sends. The probe has no page console to show which path fired, so API/E2E captures it and reruns. The server's Org mode-switch failure in the same run is the lead.
  - **F-API-11:** the probe reads once before the member stream reopens after the Team rebuild; it must wait.
- Supported product scenario / material-premise basis changes: the IR-011 premise for F-API-10 is refuted

#### Prior Finding Resolution

None (new findings)

- New or remaining finding IDs: F-API-10 (evidence pending), F-API-11
- Material score or classification changes: none to the source score
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty:
  - F-API-10's cause is open.
  - A rebuilt member view is briefly empty until the member stream's first snapshot (a note).

### CRR-014 — F-API-10 classified from its recorded path (API-REV-007)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 12)
- Review entry point and round: API/E2E Failure-Origin Review, round 12
- Review scope: the Org and Team root view numbering and their sessions at `012a434a38`, compared with the base `fd23fe4326`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `evidence/API-B6/F-API-10-*`; DCR-002, SDD-15
- Relevant implementation revision IDs: IR-007…IR-011 (C-6 view rules from step 3c, `809acffadb`)
- Relevant API/E2E revision IDs: API-REV-007
- Prior authoritative result: Fail (CRR-013, API/E2E-owned)
- Current authoritative result: Fail, implementation-owned
- What changed in the review result and why:
  - F-API-10's path is a frame gap. The C-6 view rules number `lifecycle`, `composition_changed` (Org) and `MEMBERSHIP` (Team), which the sessions never send. A frame forwarded before the in-band snapshot (for example during `whileRestoring`) shows a gap, and the web fails closed, rejecting the restoring send.
  - F-API-11 was test timing and passes with the bounded wait.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-API-11 | Open (API/E2E) | Resolved | `ce2d0b4bce` | send-delivery 17/17 at load 51 |
| F-API-10 | Open (evidence) | Open, `Local Fix` | — | console timeline; `agent-org-run-event.ts:16-17`; projector `:54-56`; `org-view-session.ts:84-98, 200` |

- New or remaining finding IDs: F-API-10
- Material score or classification changes: Runtime Correctness is below 9.2 until it is fixed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the same race is older than this ticket; this ticket fixes it in its own view rules.

### CRR-015 — Recheck of F-API-10's fix (IR-012)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 13)
- Review entry point and round: Implementation Review, round 13
- Review scope: `Targeted Delta Review` of `20e6791725` (server) and the view streams' readers
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-012); F-API-10
- Relevant implementation revision IDs: IR-012
- Prior authoritative result: Fail (CRR-014)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The root views number only events with a frame. The sessions observe `lifecycle`, `composition_changed` and `MEMBERSHIP` and answer them with their in-band snapshots, as before.
  - The specs fail without the fix, and the changed specs pass (60).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| F-API-10 | Open | Resolved | `20e6791725` | view rules; `observe` in both sessions; Org restore, Org composition and Team membership specs |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness back to 9.4; overall 9.4
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: none new

### CRR-016 — Test review of API/E2E rounds 5-7 (API-REV-008 Pass)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 3)
- Review entry point and round: Successful API/E2E Test-Code Review, round 3
- Review scope: `e68aae8e43` (identical to `aa866e1753`), `41a5bc5cb4`, `c5507c73c7`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-008; DCR-002, LRL-002, SDD-10, SDD-15, large-hub
- Relevant implementation revision IDs: IR-010…IR-012
- Relevant API/E2E revision IDs: API-REV-006…API-REV-008
- Prior authoritative result: source Pass (CRR-015); tests Pass (CRR-010)
- Current authoritative result: tests Pass
- What changed in the review result and why:
  - The probes read pending input from the tray.
  - SDD-10's socket check is scoped to C-6's member streams.
  - SDD-15 waits, bounded, for the member stream's snapshot.
  - The launch-defaults probe captures its console and Org frames as evidence.
  - No assertion is weakened.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-003, FU-004 and FU-005 are outside the ticket; DEC-019 holds the merge.

### CRR-017 — Review of the second base refresh (IR-013)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 14)
- Review entry point and round: Implementation Review, round 14 (merge review)
- Review scope: merge `649ed9c482`: the union check, the three resolved test files and IMP-28's four groups
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-013), `evidence/IMP-28-merge-personal-f50a80e57e.log`
- Relevant implementation revision IDs: IR-013
- Prior authoritative result: Pass (CRR-015 source; CRR-016 tests)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The merge is an exact union apart from three hand-resolved test files, each resolved correctly.
  - The base changed no Part B source.
  - The four groups are covered, including a fresh-clone release build.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: runner-only release steps are not tested (as recorded)

### CRR-018 — Test review after API/E2E round 8 (API-REV-009)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 4)
- Review entry point and round: Successful API/E2E Test-Code Review, round 4
- Review scope: API/E2E's round 8 commits (`b7119a0f35`, `47ea375c53`): reports and evidence only
- Prior authoritative result: Pass (CRR-016 tests; CRR-017 source)
- Current authoritative result: Not Applicable (no durable test changed). The cumulative test review stays Pass.
- What changed in the review result and why:
  - The merge's resolved test files were reviewed in CRR-017.
  - They now pass on their real triggers, including the AGY delegated gate in 701's version.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-003, FU-005 outside the ticket; DEC-019 holds the merge

### CRR-019 — Test review after API/E2E round 9 (API-REV-010)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 5)
- Review entry point and round: Successful API/E2E Test-Code Review, round 5
- Review scope: `runtime-switch-members-probe.mjs` (`3bc865078f`)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-010; RSM-01, RSM-05
- Prior authoritative result: Pass (cumulative)
- Current authoritative result: Pass
- What changed in the review result and why: the probe waits for the member's status (running, then idle) on the Team stream, which is what that stream carries under C-6.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-005, FU-006 outside the ticket

### CRR-020 — Review of the fourth base refresh (IR-014)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 15)
- Review entry point and round: Implementation Review, round 15 (merge review)
- Review scope: merge `2ee980e082` and dist `93c0f97868`: the union check, the semantic merge with autobyteus-695 in C-3's row step, conflicts 2-3 and IMP-29's four groups
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-014), `evidence/IMP-29-merge-personal-c91d5ce471.log`
- Relevant implementation revision IDs: IR-014
- Prior authoritative result: Pass (CRR-017 source; CRR-019 tests)
- Current authoritative result: Pass
- What changed in the review result and why:
  - A provider-started turn starts no input row.
  - A message joined to the runtime's own turn shows its row at its forward in that turn, as an appended input does.
  - Both are within C-3 and covered by two order-gate cases.
  - The resolved AGY suites and the rebuilt contract dist are correct. The changed specs pass (129).
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty:
  - The live suites (`claude-self-turn-input`, the AGY pair) are for API/E2E.
  - `origin/personal` has moved to `4a8c53c0f4`.

### CRR-021 — Test review after API/E2E round 10 (API-REV-011)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 6)
- Review entry point and round: Successful API/E2E Test-Code Review, round 6
- Review scope: `claude-self-turn-input.e2e.test.ts` (`7ae1e5b8aa`, `ba177da1cc`); `6a6e64239c` is identical to `3bc865078f`
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, API-REV-011; STI-01…03
- Prior authoritative result: Pass (CRR-019 tests; CRR-020 source)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The Team cases read the member's own stream (C-6), and the origin check now applies in every case.
  - The new assertions check 695's row placement in C-3's row step on live frames.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: a joined message after a turn's earlier output was not observed live (covered by the unit order gate)

### CRR-022 — Review of the last base refresh (IR-015)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 16)
- Review entry point and round: Implementation Review, round 16 (merge review)
- Review scope: merge `41dc2ade92`: the union check, the conflict hunks, merge-only doc edits, the base's source overlap and IMP-30
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-015), `evidence/IMP-30-merge-personal-bade199959.log`
- Relevant implementation revision IDs: IR-015
- Prior authoritative result: Pass (CRR-020 source; CRR-021 tests)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The test conflicts keep Part B's rows with 725's turn origin.
  - The runtime-switch-members probe takes 725's status-based turn wait, which fits C-6 and C-8 and supersedes CRR-019's change.
  - The docs no longer name `recordForwardedUserMessage`.
  - The base's source overlap merges exactly.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: delivery's rebuild must take `runtime-switch-members-probe.mjs` as merged, not API/E2E's earlier version

### CRR-023 — Test review after API/E2E round 11 (API-REV-012)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 7)
- Review entry point and round: Successful API/E2E Test-Code Review, round 7
- Review scope: API/E2E's re-applied commits on `d7df8e720e`. The test commits are identical to the reviewed ones; the rest are documents.
- Prior authoritative result: Pass (CRR-021 tests; CRR-022 source)
- Current authoritative result: Not Applicable (no durable test changed). The cumulative test review stays Pass.
- What changed in the review result and why: nothing new to review; the reach argument agrees with the merge review.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The round 10 test commits and the reports are not yet on the ticket branch.
  - Delivery must not take the superseded runtime-switch-members change.

### CRR-024 — Review of the seventh base refresh (IR-016)

- Canonical review report updated: [code-review-report.md](code-review-report.md) (§ Round 17)
- Review entry point and round: Implementation Review, round 17 (merge review)
- Review scope: merge `b730f7fbdf`: the union check, the conflict hunks, and the base's saved-conversation rule against C-3's recorder path
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, [implementation-handoff.md](implementation-handoff.md) (IR-016), `evidence/IMP-31-merge-personal-464bda0e9b.log`
- Relevant implementation revision IDs: IR-016
- Prior authoritative result: Pass (CRR-022 source; CRR-023 tests)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The merge is an exact union.
  - The base's rule that a delegation packet counts as saved conversation reads a `system_task_notification` from `system.task_delegation`. Under C-3's row step, the recorder writes exactly that, with its sender. RS-10 proves it.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the live suites are for API/E2E by reach

### CRR-025 — Test review after API/E2E round 12 (API-REV-013)

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md) (§ Round 8)
- Review entry point and round: Successful API/E2E Test-Code Review, round 8
- Review scope: `claude-self-started-turn-lifecycle.e2e.test.ts` (`0b95f30d00`). Re-applied `8e89710af2` and `a1a9aa68db` are identical to the reviewed ones.
- Prior authoritative result: Pass (CRR-023 tests; CRR-024 source)
- Current authoritative result: Pass
- What changed in the review result and why: the in-process live suite initializes and closes the test vault, as TESTING.md requires; no assertion changed.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None open

- New or remaining finding IDs: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - API/E2E's commits are still not on the ticket branch.
  - FU-005 and FU-007 are outside the ticket.
