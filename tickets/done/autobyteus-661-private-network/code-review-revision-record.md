# Code Review Revision Record — autobyteus-661

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1, slice T-3 (IR-001, commit 78d8aca27a) | N/A | Fail — Requirement Gap + Design Impact | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002: f31a8818e6, b59628b4bf), Targeted Delta | Fail — Requirement Gap + Design Impact | Pass | CR-001, CR-002 (resolved) |
| CRR-003 | `api-e2e-test-review-report.md` | Proportional API/E2E test-code review, T-3 (API-REV-001) | Pass (implementation review) | Pass | None |
| CRR-004 | `code-review-report-t4.md` | Implementation Review, slice T-4 round 1 (IR-003, 7f723d717b…a40c8b4766) | N/A (new slice) | Fail — Local Fix | T4 CR-001 |
| CRR-005 | `code-review-report-t4.md` | Implementation Review, slice T-4 round 2 (IR-004: 168b42bb24, 9aa7ee17ff, 1bd18104ff), Targeted Delta | Fail — Local Fix | Pass | T4 CR-001 (resolved) |
| CRR-006 | `api-e2e-test-review-report-t4.md` | Proportional API/E2E test-code review, T-4 (API-REV-002) | Pass (CRR-005) | Fail — Local Fix (API/E2E) | T4-TR-001 |
| CRR-007 | `api-e2e-test-review-report-t4.md` | Test-code re-review, T-4 (API-REV-003, 92bcda93b6) | Fail — Local Fix (API/E2E) | Pass | T4-TR-001 (resolved) |
| CRR-008 | `code-review-report-t2.md` | Implementation Review, slice T-2 round 1 (IR-005, autobyteus-network 290a655) | N/A (new slice) | Pass | None |
| CRR-009 | `api-e2e-test-review-report-t2.md` | Proportional API/E2E test-code review, T-2 (API-REV-004, autobyteus-network 4d0d80b) | Pass (CRR-008) | Pass | None |
| CRR-010 | `code-review-report-t2.md` | Implementation Review, slice T-2 round 2: change after review (IR-006, autobyteus-network e3192a4, 417ddfa), Targeted Delta | Pass (CRR-008) | Pass | None |
| CRR-011 | `api-e2e-test-review-report-t2.md` | Test-code review after API/E2E rerun, T-2 (API-REV-005, 417ddfa) | Pass (CRR-010) | Not Applicable | None |
| CRR-012 | `code-review-revision-record.md` (merge check) | Merge check: origin/personal into the 661 branch (c28efc3e4e) | — | Pass (no semantic change) | None |
| CRR-013 | `code-review-report-t7.md` | Implementation Review, slice T-7 round 1 (IR-007, 63fd1213e1) | N/A (new slice) | Fail — Local Fix | CR-T7-001, CR-T7-002 |
| CRR-014 | `code-review-report-t7.md` | Implementation Review, slice T-7 round 2 (IR-007a, 025024419c), Targeted Delta | Fail — Local Fix | Pass | CR-T7-001, CR-T7-002 (resolved) |
| CRR-015 | `code-review-report-t7.md` | Implementation Review, slice T-7 round 3: DEC-661-03 and the Windows fix (IR-007b; 8cab6e504b, 3f9f7d1940, 17cb3dc5b8), Targeted Delta | Pass (CRR-014) | Pass | None |
| CRR-016 | `code-review-report-t7.md` | Implementation Review, slice T-7 round 4: autobyteus-680 additions (IR-007c; 28bd56dae2, 4e1be003bc), Targeted Delta | Pass (CRR-015) | Pass | None |
| CRR-017 | `api-e2e-test-review-report-t7.md` | Proportional API/E2E test-code review, T-7 (API-REV-007, a20ec0fe2d) | Pass (CRR-016) | Pass | None |
| CRR-018 | `code-review-report-t6.md` | Implementation Review, slice T-6 round 1 (IR-008, up to 14d6af47f5) | N/A (new slice) | Fail — Local Fix | CR-T6-001 |
| CRR-019 | `code-review-report-t6.md` | Implementation Review, slice T-6 round 2 (IR-008a, 46c1160a6d), Targeted Delta | Fail — Local Fix | Pass | CR-T6-001 (resolved) |
| CRR-020 | `code-review-report-t5.md` | Implementation Review, slice T-5 round 1 (IR-009; workspace 68232a7c55, 44df7016c3, 66dee9c35d; extensions 56b006b; network 12b3351) | N/A (new slice) | Fail — Requirement Gap | CR-T5-001 |
| CRR-021 | `code-review-report-t2.md` (failure-origin section) | API/E2E Failure-Origin Review: T-2 signIn during a restart's reconnect (from T-6 API/E2E) | Pass (CRR-010) | Fail — Local Fix (implementation; earlier review gap) | CR-T2-001 |
| CRR-022 | `code-review-report-t6.md` (failure-origin section) | API/E2E Failure-Origin Review: F-T6-01, the desktop can't control a node at a private-network address | Pass (CRR-019) | Fail — Local Fix (implementation; earlier review gap) | CR-T6-002, CR-T6-003, CR-T6-004 |
| CRR-023 | `code-review-report-t5.md` (Round 2) | Implementation Review, slice T-5 round 2: REQ-017 possiblyBlocked (1a392fa159), Targeted Delta | Fail — Requirement Gap | Fail — Local Fix | CR-T5-001 (resolved for paired peers), CR-T5-002, CR-T5-003 |
| CRR-024 | `code-review-report-t2.md` (CR-T2-001 fix section) | Implementation Review, T-2 fix of CR-T2-001 (IR-006a, autobyteus-network 36ff2d7), Targeted Delta | Fail — Local Fix (CRR-021) | Pass | CR-T2-001 (resolved) |
| CRR-025 | `code-review-report-t5.md` (Round 3) | Implementation Review, slice T-5 round 3: CR-T5-002/003 fixes (44764f2ce3), Targeted Delta | Fail — Local Fix (CRR-023) | Fail — Local Fix | CR-T5-002, CR-T5-003 (resolved), CR-T5-004 |
| CRR-026 | `code-review-report-t5.md` (Round 4) | Implementation Review, slice T-5 round 4: CR-T5-004 fix (IR-009a, 5b4d6fda4a), Targeted Delta | Fail — Local Fix (CRR-025) | Pass | CR-T5-004 (resolved) |
| CRR-027 | `code-review-report-t6.md` (CRR-022 fixes section) | Implementation Review, T-6 fixes of CR-T6-002/003/004 (IR-008b, 7815fdf636), Targeted Delta | Fail — Local Fix (CRR-022) | Pass | CR-T6-002, CR-T6-003, CR-T6-004 (resolved) |
| CRR-028 | `code-review-report-t2.md` (failure-origin section CRR-028) | API/E2E Failure-Origin Review: F-T5-01, a refused auth key blocks sign-in by link (from T-5 API/E2E, API-REV-009) | Pass (CRR-024) | Fail — Local Fix (implementation; earlier review gap) | CR-T2-002 |
| CRR-029 | `code-review-report-t6.md` (failure-origin section CRR-029) | API/E2E Failure-Origin Review: F-T6-03, the revoked desktop's node window shows the raw 401 (API-REV-010, 7815fdf636) | Pass (CRR-027) | Fail — Local Fix (implementation; earlier review gap) | CR-T6-005 |
| CRR-030 | `code-review-report-t2.md` (CR-T2-002 fix section) | Implementation Review, T-2 fix of CR-T2-002 (IR-006b, autobyteus-network 4d9d0f7), Targeted Delta | Fail — Local Fix (CRR-028) | Pass | CR-T2-002 (resolved) |
| CRR-031 | `code-review-report-t6.md` (CR-T6-005 fix section) | Implementation Review, T-6 fix of CR-T6-005 (IR-008c, e11b9b3545), Targeted Delta | Fail — Local Fix (CRR-029) | Pass | CR-T6-005 (resolved) |
| CRR-032 | `api-e2e-test-review-report-t5.md` | Post-API/E2E test review, T-5 (API-REV-011, 2e177f23b8): no durable test code; observations triage | Pass (CRR-026) | Fail — Local Fix (implementation) | CR-T5-005, CR-T5-006 (O-T5-4 → T-6 round) |
| CRR-033 | `api-e2e-test-review-report-t5.md` (fix section) | Implementation Review, T-5 fixes of CR-T5-005/006 (IR-009b, autobyteus-extensions 5c6380a), Targeted Delta | Fail — Local Fix (CRR-032) | Pass | CR-T5-005, CR-T5-006 (resolved) |
| CRR-034 | `code-review-report-t6.md` (failure-origin section CRR-034) | API/E2E Failure-Origin Review: F-T6-04, an own paired node labelled Teammate (API-REV-012, e11b9b3545) | Pass (CRR-031) | Fail — Local Fix (implementation) | CR-T6-006 |
| CRR-035 | `api-e2e-test-review-report-t5.md` (final round) | Post-API/E2E test review, T-5 (API-REV-013, 6ecdba4be9) | Pass (CRR-033) | Pass (Not Applicable for test code) | None |
| CRR-036 | `code-review-report-t6.md` (CR-T6-006 fix section) | Implementation Review, T-6 fix of CR-T6-006 (IR-008d, 079f5a4cdc), Targeted Delta | Fail — Local Fix (CRR-034) | Pass | CR-T6-006 (resolved) |
| CRR-037 | `code-review-report-t6.md` (failure-origin section CRR-037) | API/E2E Failure-Origin Review: F-T6-05, the stale NAS-08 resolver test (API-REV-014, 079f5a4cdc) | Pass (CRR-036) | Fail — Local Fix (test code, API/E2E; earlier review gap) | F-T6-05 |
| CRR-038 | `api-e2e-test-review-report-t6.md` | Post-API/E2E test review of T-6 (API-REV-015, 7c51154e41) + cumulative T-6 re-audit | Pass (CRR-036) | Fail — Local Fix (implementation) | CR-661-01 |
| CRR-039 | `api-e2e-test-review-report-t6.md` (CR-661-01 fix section) | Implementation Review, fix of CR-661-01 (IR-009c, 8faf971b83), Targeted Delta | Fail — Local Fix (CRR-038) | Pass | CR-661-01 (resolved) |
| CRR-040 | `api-e2e-test-review-report-t6.md` (final) | Post-API/E2E review of T-6 (API-REV-016, 8faf971b83) | Pass (CRR-039) | Pass (Not Applicable for test code); T-6 complete | None |
| CRR-041 | `code-review-report-merge.md` | Post-personal merge semantic source check (IR-010; 5b4e3d5c56, 2ef65ec167) | Pass (CRR-040) | Pass, bounded merge review | None |
| CRR-042 | `api-e2e-test-review-report-merge.md` | Post-API/E2E test-code review of post-personal merge Round 15 (API-REV-017, a6392c6d45) | Pass (CRR-041) | Not Applicable (Pass — no durable test code changed) | None |
| CRR-043 | `code-review-report-pc.md` | Implementation review: PC-F1 (autobyteus-network cd8421a), PC-F2 (7e06a756f2), merge 2 (426d1b06e8); IR-011, IR-012 | Not Applicable (CRR-042) | Pass | None |
| CRR-044 | `code-review-report-pc.md` § Failure-Origin | API/E2E failure-origin review, round 16 (API-REV-018, F-PC-01; 8c8fa10774) | Pass (CRR-043) | Fail — Local Fix (implementation); O-PC-01 Unclear → Solution Designer | F-PC-01, O-PC-01 |
| CRR-045 | `code-review-report-pc.md` § Full Re-Audit | Full Re-Audit (user request) of cumulative 661 at 5922c13e52 + network cd8421a; IR-013 (F-PC-01, UI-001) | Fail — Local Fix (CRR-044) | Fail — Design Impact (CR-PC-01) + Local Fix (CR-PC-02); F-PC-01 resolved | CR-PC-01, CR-PC-02 |
| CRR-046 | `code-review-report-pc.md` § IR-014 | Targeted review of IR-014 (35f360dedb): CR-PC-01 (UI-001 revised), CR-PC-02 | Fail — Design Impact + Local Fix (CRR-045) | Pass | CR-PC-01, CR-PC-02 (resolved) |
| CRR-047 | `api-e2e-test-review-report-pc.md` | Proportional test-code review after API/E2E round 17 (API-REV-019, 65d81f2890) | Pass (CRR-046) | Pass | None (FU-661-12 added) |
| CRR-048 | `code-review-report-merge.md` § Merge 3 | Bounded semantic check of merge 3 (481e728729, personal aa6427ed70, v1.5.15-beta.6; IR-015) | Pass (CRR-047) | Pass; API/E2E rerun not needed | None |
| CRR-049 | `code-review-report-merge.md` § Merge 4 | Delivery base refresh, merge 4 (532a917b52, personal fb362a7e57; IR-016) | Pass (CRR-048) | Resolution Pass; Fail — Local Fix (CR-PC-03, unused message keys) | CR-PC-03 |
| CRR-050 | `code-review-report-merge.md` § CR-PC-03 | Targeted review of CR-PC-03 (143bb50790; IR-017) | Fail — Local Fix (CRR-049) | Pass | CR-PC-03 (resolved) |
| CRR-051 | `api-e2e-test-review-report-merge.md` § Merge 4 | Test review after API/E2E round 18 (API-REV-020, a9c73e6ec5) | Pass (CRR-050) | Not Applicable (Pass; no durable test change) | None (FU-661-15 added) |

## Revision Entries

### CRR-001 — Full review of slice T-3 (node keys, one pairing model, migration)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of commit 78d8aca27a. The uncommitted T-4 work in the worktree is excluded.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-001 (+ T-3 decision (b))
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Two findings go to the Solution Designer.
  - CR-001 (Requirement Gap): re-pairing replaces a paired peer's node key; the old "remove first" guard is gone and no rule replaces it.
  - CR-002 (Design Impact): in one-click pairing, A reaches B only at the window's address; nothing replaces the removed address resolver for A→B.
- What changed in the review result and why: first result.
- Supported product scenario / material-premise basis changes: S-3 is taken as a Supported Explicit Edge Scenario under NA-9 ("A node ID alone proves nothing"). The lost-reply rollback is rejected as an infrastructure failure. The probing exposure of the exempt `pair` is a residual risk.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002
- Material score or classification changes: Runtime Correctness 8.6; others 9.2–9.5 (average 9.26). Large / High confirmed.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - The exempt `pair` probes before consent (C-03).
  - The grant is not bound to a `nodeId`.
  - The machine check has no producer until T-4.

### CRR-002 — Targeted delta review of the CR-001 / CR-002 decisions (IR-002)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` of `f31a8818e6~1..b59628b4bf`. 7f723d717b (T-4 part 1) is excluded; it is reviewed with T-4.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-002), CR-001, CR-002
- Relevant solution revision IDs: SR-001 update 2026-11-27 (CRR-001 decisions; contract §1/§2/§3)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: both decisions are implemented as the contract states, on every path, with tests and NA docs. No new finding.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Requirement Gap) | Resolved | SR update 2026-11-27, IR-002, f31a8818e6 | Grant bound to `forNodeId`; `PEER_KEY_CONFLICT` in `receivePair` (before probing and pending) and in `savePairedPeer`; the same key renews; NAS-53 tests (pairing, directory); NA-9 and NAS-53 docs |
| CR-002 | Open (Design Impact) | Resolved | SR update 2026-11-27, IR-002, f31a8818e6 | Grant answers `addresses`; `pair` searches the window's address then B's addresses, pinned to `nodeId`; connector and e2e helpers pass them; "CR-002 one click" test; NA-6 bound |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness 8.6 → 9.3; average 9.38. Large / High unchanged.
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - The branch head carries unreviewed T-4 part 1.
  - The address search waits for all probes (≤ 5 s).
  - The machine check has no producer until T-4.

### CRR-003 — Proportional test-code review after API/E2E round 1 of T-3 (API-REV-001)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report.md`
- Review entry point and round: successful API/E2E test-code review, round 1
- Review scope: N/A (test review); one added file (39d52539b7)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Pass (test review)
- What changed in the review result and why: PRQ-01…05 prove Pair → Accept, Reject and Cancel, and the key rule (NAS-53), across real servers through the real triggers. One label slip is noted (NAS-51 should be NAS-50); it does not affect what the test proves.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The checks ran unreviewed T-4 part 1 (7f723d717b).
  - The Manage Nodes probes come with T-6 (FU-661-02).

### CRR-004 — Full review of slice T-4 (private-network identity, discovery, relay route)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t4.md` (new; T-3's report stays in `code-review-report.md`)
- Review entry point and round: Implementation Review, slice T-4 round 1
- Review scope: `Full Review` of 7f723d717b, 9d91e02118, 6da933a048, 7131a0fdb7, 805bda4598, d7b715ba48, c32948f4b8, 420ed0898d, 754bdc46f3, a40c8b4766
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t4.md` (IR-003)
- Relevant solution revision IDs: SR-001 (T-4 direction 2026-11-27)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for T-4
- Current authoritative result: Fail — Local Fix. T-4 CR-001: an extension's `start` can run after its `stop`, because `ServerPartHost.start` awaits `mkdir` before `module.start` while `stop` acts at once. This is the cause of FU-661-03's flaky test, and the fix lies in files T-4 edits.
- What changed in the review result and why: first T-4 result.
- Supported product scenario / material-premise basis changes:
  - Process lookups: the three conditions hold (C-02, suggestion only).
  - Status route answers with Visible off: residual (C-03).
  - Forged preamble by a same-user process: out of model.

#### Prior Finding Resolution

None (T-3's findings are resolved in CRR-002).

- New or remaining finding IDs: T4 CR-001
- Material score or classification changes: average 9.33; API/E2E Readiness 9.0, Runtime Correctness 9.1. Large / High confirmed.
- Recommended recipient: `/implementation_engineer`; round 2 is a targeted review of CR-001.
- Remaining risks or uncertainty:
  - Program port and relay user are to be matched by T-2.
  - undici 7 dispatcher with the built-in `fetch`.
  - No two-server private-network e2e yet.

### CRR-005 — Targeted delta review of T-4 CR-001 (IR-004)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t4.md`
- Review entry point and round: Implementation Review, slice T-4 round 2
- Review scope: `Targeted Delta Review` of 168b42bb24 (fix), 9aa7ee17ff (a type in the T-3 e2e) and 1bd18104ff (an indent)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t4.md` § CRR-004 round (IR-004), T4 CR-001
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-004)
- Current authoritative result: Pass
- What changed in the review result and why: the host and the manager now keep start/stop order, and shutdown waits for log writes, with a deterministic test. The remaining race inside Voice Input's own start is recorded as FU-661-05.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| T4 CR-001 | Open (Local Fix) | Resolved | IR-004, 168b42bb24 | `load` prepares `ctx.dir`, and `start`/`stop` call the module at once; the background start re-checks its token after the load; `stopAll` waits for `idleAll()`; the "T-4 CR-001" test failed 3/3 on the old code; 10 clean suite runs; FU-661-03 removed |

- New or remaining finding IDs: none
- Material score or classification changes: API/E2E Readiness 9.0 → 9.3; Runtime Correctness 9.1 → 9.4; average 9.39.
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - FU-661-05 (Voice Input start/stop inside the extension).
  - FU-661-04 (sandbox expiry test with fixed ticks; pre-existing).
  - No two-server private-network e2e yet.

### CRR-006 — Proportional test-code review after API/E2E round 2, slice T-4 (API-REV-002)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t4.md` (new; T-3's stays in `api-e2e-test-review-report.md`)
- Review entry point and round: successful API/E2E test-code review, T-4 round 1
- Review scope: N/A (test review); 3440fec6a6 (the new two-server e2e; `closeTunnels()` in the fake relay)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (API-T4-01…09)
- Relevant solution revision IDs: N/A
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-005)
- Current authoritative result: Fail — Local Fix (API/E2E). T4-TR-001: PN-03 turns on "Visible on my local network" on a real server, which announces `_autobyteus._tcp` (production type) on the real LAN in an ungated test. Remove or gate the block; keep the refusal check.
- What changed in the review result and why: first T-4 test review.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: T4-TR-001
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the real program, PoC and Electron PAC come later (T-1, T-2, T-5, T-6).

### CRR-007 — Test-code re-review of T4-TR-001 (API-REV-003)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t4.md`
- Review entry point and round: successful API/E2E test-code review, T-4 round 2
- Review scope: N/A (test review); 92bcda93b6
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-revision-record.md` (API-REV-003), T4-TR-001
- Relevant solution, architecture-review, implementation and delivery revision IDs: N/A
- Relevant API/E2E revision IDs: API-REV-003
- Prior authoritative result: Fail — Local Fix (CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why: PN-03 no longer turns the local switch on, so nothing is announced on the real LAN. The refusal check and "gone at the next look" (private switch) are kept, and the rerun passes.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| T4-TR-001 | Open (Local Fix, API/E2E) | Resolved | API-REV-003, 92bcda93b6 | Diff removes the allow and switch-on block; `localNetwork` asserted false; no other switch-on in `tests/e2e`; rerun gated 8/8, ungated 7 plus 1 skipped |

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the real program, PoC and Electron PAC come later (T-1, T-2, T-5, T-6).

### CRR-008 — Full review of slice T-2 (the AutoByteus Network program)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t2.md` (new)
- Review entry point and round: Implementation Review, slice T-2 round 1
- Review scope: `Full Review` of `AutoByteus/autobyteus-network` commit 290a655 (branch `codex/autobyteus-661-network-program`)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t2.md` (IR-005)
- Relevant solution revision IDs: SR-001 (T-2 direction 2026-11-27)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for T-2
- Current authoritative result: Pass, no findings.
  - The hand-over names only the caller WhoIs proves; the machine ID is consistent across hand-over, status and machine list.
  - The relay takes only its per-start credential and only private-network IP literals.
  - Secrets are never logged.
  - Release only with `publish`.
- What changed in the review result and why: first T-2 result.
- Supported product scenario / material-premise basis changes:
  - The absolute-form relay is a recorded deviation whose reason holds (C-01).
  - Untagged builds would upload logs: a recommendation (C-02).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: average 9.42. Large / High confirmed.
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - Real Tailscale behaviour is PoC 2a.
  - The tsnet pin needs re-checking on update.
  - The log-upload guarantee depends on the build tag.
  - Account agreement for shared machines.

### CRR-009 — Proportional test-code review after API/E2E of slice T-2 (API-REV-004)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t2.md` (new)
- Review entry point and round: successful API/E2E test-code review, T-2 round 1
- Review scope: N/A (test review); `AutoByteus/autobyteus-network` 4d0d80b (`cmd/autobyteus-network/main_test.go` new; `internal/program/program_test.go` `AllOnline`)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (B-01…B-14, K-01…K-06, R-01…R-07)
- Relevant solution, architecture-review and delivery revision IDs: N/A
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-004
- Prior authoritative result: Pass (CRR-008)
- Current authoritative result: Pass (test review), no findings
- What changed in the review result and why: the process-level tests prove the server part's view (flags, environment keys, JSON-only stdout, stops, restart, no log uploader in the release build). `Online` is now asserted.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - 4d0d80b not pushed.
  - README IPv4 wording (O-1).
  - Real Tailscale is PoC 2a.
  - The tsnet pin.

### CRR-010 — Targeted review of T-2's change after review (IR-006)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t2.md`
- Review entry point and round: Implementation Review, slice T-2 round 2
- Review scope: `Targeted Delta Review` of `AutoByteus/autobyteus-network` `4d0d80b..417ddfa` (e3192a4, 417ddfa)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t2.md` § Change after review (IR-006); the Solution Designer's option (a) from PoC 2a; FU-661-06 (CRR-008 C-02)
- Relevant solution revision IDs: the Solution Designer's PoC 2a decision (option a)
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-008; CRR-009 test review)
- Current authoritative result: Pass, no findings.
  - `sharedBy` for a shared-in machine: the sharer, else the owner when its DNS name is outside this tailnet's suffix. The default is safe.
  - Untagged builds refuse to start.
- What changed in the review result and why: the change is within the contract (`sharedBy` already exists). C-02 is now implemented.
- Supported product scenario / material-premise basis changes: the shared-in machine shape is from the founder's real tailnet (PoC 2a, read-only).

#### Prior Finding Resolution

None (no findings were open). C-02, a recommendation, is now implemented as FU-661-06.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`, to rerun the touched checks; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - Hand-over account agreement for shared-in machines (PoC check 3).
  - README IPv4 wording (O-1).
  - The tsnet pin.

### CRR-011 — Test-code review after API/E2E rerun of T-2's change (API-REV-005)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t2.md`
- Review entry point and round: successful API/E2E test-code review, T-2 round 2
- Review scope: N/A (no durable test changed: the program repository is at 417ddfa, already reviewed; d45868679b touches only `tickets/`)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, API-REV-005 (API-T2-11…13, S-01…S-07, R-01…R-08)
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-005
- Other revision IDs: N/A
- Prior authoritative result: Pass (CRR-010)
- Current authoritative result: Not Applicable
- What changed in the review result and why: no durable test code changed this round.
- Supported product scenario / material-premise basis changes: none. O-5 (a non-shared peer outside the suffix) is for PoC 2a.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - O-1 (README IPv4 wording).
  - O-5.
  - Real sharing is PoC 2a.

### CRR-012 — Merge check: origin/personal (123 commits) into `codex/autobyteus-661-private-network` (c28efc3e4e)

- Asked by: the implementation engineer, for the Solution Designer, before T-6 builds on the merged base.
- Review scope: what the merge commit itself changed beyond an automatic merge (`git show --remerge-diff c28efc3e4e`, 6 files), and personal's auto-merged changes in 661's areas.
- Parents: d45868679b (661) and 0fdf69b620 (personal).
- Result: **Pass. The merge changed nothing semantically.**
  - CM-12 (`collaboration_model.md`): 661's text plus personal's single new sentence (an exhausted default is skipped; `agent_history` / `node_fallback`, autobyteus-646), word for word. Personal's switch, peer-secret and invite wording is dropped.
  - Three remote-collaboration unit tests: both new imports kept (`testConnector`/`testSigner` and `UNUSED_AUTOMATIC_SWITCH`), nothing else.
  - `NodeRow.vue`: 661's `v-if="row.peer?.sandbox"` with personal's `text-[0.6875rem]`, which resolves FU-661-01.
  - `usage-limit-switch-peer-run.e2e.test.ts` (personal's new e2e): `setRemoteCollaborationEnabled` and the invite are replaced by grant pairing (`pairNodes({ granter, asker })`), the same helper the T-3 suites use; the header matches.
  - Personal changed nothing in `api/security`, `remote-collaboration`, `api/rest/remote.ts`, `private-network`, `node-access` or the migration registry (empty diff from d45868679b to the merge in those paths). No removed name (switch, `peerSecret`, invite, HMAC signer, `role === "sandbox"`) appears in the merged source.
  - Implementation's checks on the merge: typechecks at baseline; server unit 9357 and integration 532; web Nodes, stores and font-size audit 1224; the ported e2e ULP-01/02 pass; Secret Gate over 130 commits.
- One stale doc line, **not from the merge** (present since the base 80420a8bf6; missed by T-3's doc pass): `autobyteus-web/docs/settings.md` "A peer this node created as a sandbox (`peer.role === 'sandbox'`, autobyteus-581 …)" should read `peer.sandbox`. For delivery's doc sync.
- New or remaining finding IDs: none
- Recommended recipient: the implementation engineer (requester), for the Solution Designer.

### CRR-013 — Full review of slice T-7 (the access code)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t7.md` (new)
- Review entry point and round: Implementation Review, slice T-7 round 1
- Review scope: `Full Review` of 63fd1213e1 only (the T-6 parts before it are reviewed with T-6)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t7.md` (IR-007)
- Relevant solution revision IDs: REQ-021 / UC-013 (2026-11-30); the Solution Designer's T-7 decisions 1 and 2
- Relevant architecture-review revision IDs: N/A
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for T-7
- Current authoritative result: Fail — Local Fix.
  - CR-T7-001: `build-studio-server.ts` 502 → 504 (over 500 since the personal merge, and grown); split the wiring.
  - CR-T7-002: stale `setup-code` instructions in edited docs (`docker/README.md:310`; `node_access_model.md` lines 26, 130, 165).
  - The access code itself is sound; all five build decisions are accepted.
- What changed in the review result and why: first T-7 result.
- Supported product scenario / material-premise basis changes:
  - The bare setup code accepted in the app: the reason holds (a newer desktop connects, then updates, an older node).
  - A pinned older sandbox image: unsupported.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-T7-001, CR-T7-002
- Material score or classification changes: average 9.28; SoC 9.0, Cleanup 8.9. Large / High confirmed.
- Recommended recipient: `/implementation_engineer`; round 2 is targeted.
- Remaining risks or uncertainty:
  - Cross-version launcher and node behaviour (release notes).
  - The Docker e2e with a real image and PowerShell on Windows go to API/E2E.

### CRR-014 — Targeted delta review of the T-7 Local Fixes (IR-007a)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t7.md`
- Review entry point and round: Implementation Review, slice T-7 round 2
- Review scope: `Targeted Delta Review` of 025024419c
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t7.md` § CRR-013 round (IR-007a), CR-T7-001, CR-T7-002
- Relevant implementation revision IDs: IR-007a
- Other revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-013)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The extension inputs moved into `composeNodeExtensions`; the root is at 498.
  - The stale `setup-code` instructions now name `access-code`.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-T7-001 | Open (Local Fix) | Resolved | IR-007a, 025024419c | `build-studio-server.ts` 498 effective lines; inputs owned by `extensions-composition.ts`; no compression; no import cycle |
| CR-T7-002 | Open (Local Fix) | Resolved | IR-007a, 025024419c | `docker/README.md:310`; `node_access_model.md` lines 26, NAS-04, NAS-33, NAS-34, NA-4 status; `android_mobile_access.md`; grep finds only the intentional "replaces / formerly" lines |

- New or remaining finding IDs: none
- Material score or classification changes: SoC 9.0 → 9.4; Cleanup 8.9 → 9.4; average 9.37.
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - The Docker e2e with a real image and PowerShell on Windows go to API/E2E.
  - Cross-version release notes.

### CRR-015 — T-7 round 3: DEC-661-03 and the Windows `new-container` fix (IR-007b)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t7.md`
- Review entry point and round: Implementation Review, slice T-7 round 3
- Review scope: `Targeted Delta Review` of 8cab6e504b, 3f9f7d1940 and 17cb3dc5b8 (pushed); 3d623e3f54 (T-6 part c) excluded
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t7.md` § DEC-661-03 round (IR-007b)
- Relevant solution revision IDs: DEC-661-03 (the Solution Designer's evidence decision); FU-661-09
- Relevant implementation revision IDs: IR-007b
- Other revision IDs: N/A
- Prior authoritative result: Pass (CRR-014)
- Current authoritative result: Pass, no findings.
  - `return ,$ports` fixes the unrolled `HashSet` (its only caller needs the set).
  - The Windows workflow is read-only and narrow, with the smoke against a fake Docker (resolution checked).
  - The catalog wording is in.
  - All launcher `.ps1` files are ASCII.
  - Runs 46385095852 (before the fix, fail) and 46385497999 (after, pass).
- What changed in the review result and why: the round adds Windows evidence and a fix of a base defect kept in T-7.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no findings were open).

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty: the Docker e2e with a real image (API/E2E).

### CRR-016 — T-7 round 4: the autobyteus-680 additions (IR-007c)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t7.md`
- Review entry point and round: Implementation Review, slice T-7 round 4
- Review scope: `Targeted Delta Review` of 28bd56dae2 (Windows workflow on `personal`; smoke with 0, 1, 2 existing nodes) and 4e1be003bc (TESTING.md rows and Rule 11); T-6 commits excluded
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t7.md` § autobyteus-680 additions (IR-007c); autobyteus-680 FU-001, FU-002
- Relevant implementation revision IDs: IR-007c
- Other revision IDs: N/A
- Prior authoritative result: Pass (CRR-015)
- Current authoritative result: Pass, no findings. Run 46390392083 green: three distinct ports for 0, 1 and 2 existing nodes, and the real LAN address.
- What changed in the review result and why: more Windows coverage (all three unrolled shapes); the testing rule is written down.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty: the Docker e2e with a real image (API/E2E).

### CRR-017 — Proportional test-code review after API/E2E of slice T-7 (API-REV-007)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t7.md` (new)
- Review entry point and round: successful API/E2E test-code review, T-7 round 1
- Review scope: N/A (test review); a20ec0fe2d (`sandbox-live.e2e.test.ts` SBX-05)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (N-01…N-19, L-01…L-08, D-00…D-07, Windows runs 46385497999 and 46390392083)
- Relevant implementation revision IDs: IR-007, IR-007a, IR-007b, IR-007c
- Relevant API/E2E revision IDs: API-REV-007
- Other revision IDs: N/A
- Prior authoritative result: Pass (CRR-016)
- Current authoritative result: Pass (test review), no findings. SBX-05 expects the sandbox's own refusal after the T-3 Unpair. "Refused before any provider call" is still proven.
- What changed in the review result and why: a stale gated expectation corrected to approved behavior.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - github-private and SBX-01 are blocked by expired vault keys (the founder's).
  - O-T7-1 / O-T7-2 for the Solution Designer.

### CRR-018 — Full review of slice T-6 (Manage Nodes)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` (new)
- Review entry point and round: Implementation Review, slice T-6 round 1
- Review scope: `Full Review` of the T-6 commits: c7b7087fde, dbdbab8bcd, 30c3a30b01, 3d623e3f54, 32125ac85c, e16624f693, e62f2edcf9, 290fef4cd8, a24aec2d31, d6c28430ee, 71019b1673, ead2afa03d, 3af459c004, 14d6af47f5, 057dbf306c, 27dcd70bb1
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t6.md` (IR-008)
- Relevant solution revision IDs: REQ-020/021/022 (2026-11-30); the Solution Designer's T-6 decisions
- Relevant architecture-review revision IDs: ARCH-REV-004 (DS-7/AR-004)
- Relevant implementation revision IDs: IR-008
- Other revision IDs: N/A
- Prior authoritative result: N/A for T-6
- Current authoritative result: Fail — Local Fix.
  - CR-T6-001: the local-network address ("Visible as … at", and Pair by address's self check) uses the renderer's `location.port`, not the bound node's port, so it is wrong for any node not on 29695.
  - Everything else is sound: the proxy is scoped to the default session and its own challenge; Controlled by; Create access code; add with code; the pair and unpair plans; the allowlist; the launcher wording. All 7 build decisions are accepted.
- What changed in the review result and why: first T-6 result.
- Supported product scenario / material-premise basis changes: S-1/S-2 (a server node's local visibility) are supported normal scenarios under REQ-018/019.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-T6-001
- Material score or classification changes: average 9.32; Runtime Correctness 9.0. Large / High confirmed.
- Recommended recipient: `/implementation_engineer`; round 2 is targeted.
- Remaining risks or uncertainty:
  - Found and pairing over the private network were not rendered (T-5, PoC).
  - A failed Unpair shows no reason.

### CRR-019 — Targeted delta review of T-6 CR-T6-001 (IR-008a)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md`
- Review entry point and round: Implementation Review, slice T-6 round 2
- Review scope: `Targeted Delta Review` of 46c1160a6d
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t6.md` § CRR-018 round (IR-008a), CR-T6-001
- Relevant implementation revision IDs: IR-008a
- Other revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-018)
- Current authoritative result: Pass
- What changed in the review result and why: the local-network address carries the bound node's port (reactive); spec and docs added.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-T6-001 | Open (Local Fix) | Resolved | IR-008a, 46c1160a6d | `boundNodePort(nodeBaseUrl)` replaces `location.port`; both uses fixed; spec "CR-T6-001" (:8000, :29695, scheme defaults, fallback); `settings.md` |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness 9.0 → 9.4; average 9.36.
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`.
- Remaining risks or uncertainty:
  - Found and pairing over the private network not rendered (T-5, PoC).
  - A failed Unpair shows no reason (kept by design).

### CRR-020 — Full review of slice T-5 (the Private Network extension)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t5.md` (new)
- Review entry point and round: Implementation Review, slice T-5 round 1
- Review scope: `Full Review`:
  - workspace 68232a7c55 (`openUrl`), 44df7016c3 (docs), 66dee9c35d (starting state);
  - `autobyteus-extensions` 56b006b (`private-network/`, tests, README);
  - `autobyteus-network` 12b3351 (README).
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff-t5.md` (IR-009)
- Relevant solution revision IDs: the Solution Designer's T-5 decisions (a)/(b) and `openUrl` (2026-11-30)
- Relevant implementation revision IDs: IR-009
- Other revision IDs: N/A
- Prior authoritative result: N/A for T-5
- Current authoritative result: Fail — Requirement Gap. CR-T5-001: REQ-017 (access rules blocking nodes) is not implemented; implementation decided not to build VIS-P1-09, and no owner decision records a deferral. The code itself is sound; no Local Fix.
- What changed in the review result and why: first T-5 result.
- Supported product scenario / material-premise basis changes: a slow first start (more than 20 s) is rejected as contrived; HTML in machine names is handled (escaped).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-T5-001
- Material score or classification changes: average 9.38. Large / High confirmed.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - Real sign-in and joining are PoC phase C.
  - The release order is gated by the founder.

### CRR-021 — Failure-origin review: T-2 `signIn` drops a valid membership during a restart's reconnect

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t2.md` § Failure-Origin Review (CRR-021)
- Review entry point and round: API/E2E Failure-Origin Review (raised during T-6 API/E2E)
- Review scope: N/A (failure-origin round); autobyteus-network 417ddfa `internal/membership/{network,state}.go`
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer; `evidence/api-e2e-t6/t2-signin-after-restart/`, `probes/api-e2e-t6/signin-after-restart.mjs`
- Relevant implementation revision IDs: IR-005, IR-006
- Relevant API/E2E revision IDs: the T-6 round in progress
- Other revision IDs: N/A
- Prior authoritative result: Pass (CRR-010)
- Current authoritative result: Fail — Local Fix (implementation).
  - CR-T2-001: `SignIn` and `UseAuthKey` gate on backend `Running` only, while `status` also reads `Starting` with a remembered membership as `joined`. So a `signIn` in that window starts a new login and drops the membership.
  - Earlier review gap: CRR-008 did not cross-check the join actions against the state rule and the README guarantee.
- Supported product scenario / material-premise basis changes: S (governing contract): README "`signIn` … `ALREADY_JOINED` while joined"; reached by Off → On or a restart with a sign-in from a stale view or a retry.

#### Prior Finding Resolution

None open before.

- New or remaining finding IDs: CR-T2-001
- Recommended recipient: `/implementation_engineer`; then API/E2E reruns the probe (and T-6 continues).
- Remaining risks or uncertainty: the right refusal while `unreachable` past the grace; I recommend refusing (still a member).

### CRR-022 — Failure-origin review: F-T6-01, main-process requests to private addresses bypass the relay

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § Failure-Origin Review (CRR-022)
- Review entry point and round: API/E2E Failure-Origin Review (T-6 API/E2E)
- Review scope: N/A (failure-origin round); 46c1160a6d `electron/nodeAccess/nodeConnectService.ts`, `electron/nodeAutoUpdate/nodeUpdateClient.ts`, `electron/privateNetwork/privateNetworkProxy.ts`, `composables/useAddWithAccessCode.ts`
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, F-T6-01; `evidence/api-e2e-t6/shots/d1-add-private-fetch-failed.png`, `d1-found-control*.png`, `d1-proxy-log-lines.log`
- Relevant implementation revision IDs: IR-008, IR-008a
- Relevant API/E2E revision IDs: the T-6 round in progress
- Other revision IDs: N/A
- Prior authoritative result: Pass (CRR-019)
- Current authoritative result: Fail — Local Fix (implementation).
  - CR-T6-002: the setup exchange, the revoke and node updates use Node's global `fetch` in main, so AR-004's routing never applies to them. UC-003's spine requires the exchange to go through the relay. Fix: one routing owner (`PrivateNetworkProxy`), credential only on the relay's 407.
  - CR-T6-003: `useAddWithAccessCode.ts:69` shows the raw transport text; REQ-707 says "fetch failed" is never shown.
  - CR-T6-004 (F-T6-02 addendum): a desktop revoked by another keeps its dead credential (state only from "holds a credential"; HTTP 401 `NODE_CREDENTIAL_INVALID` is never mapped). So it reads "Not reachable." with Pair and no code box, and its windows show raw 401 text. Fix: `NodeConnectService` forgets a credential that main itself confirms is refused, which gives the approved Needs-connecting state.
  - Earlier review gap: CRR-018 did not check the non-window requests on UC-003, nor the revoked side of the new Revoke.
- Supported product scenario / material-premise basis changes: none. UC-003/013/014 at a private address are Supported Normal.

#### Prior Finding Resolution

None open before (CR-T6-001 resolved in CRR-019).

- New or remaining finding IDs: CR-T6-002, CR-T6-003, CR-T6-004
- Recommended recipient: `/implementation_engineer`; targeted review, then API/E2E reruns D1 and the D1/D2 revoke.
- Remaining risks or uncertainty: whether Electron's `net.fetch` delivers a proxy 407 to `app.on('login')` is undocumented; implementation proves the chosen mechanism. DS-7's entry wording is to be widened by the Solution Designer (no behavior change).

### CRR-023 — Targeted delta review of T-5 round 2 (REQ-017 `possiblyBlocked`, 1a392fa159)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t5.md` § Round 2 (CRR-023)
- Review entry point and round: Implementation Review, T-5 round 2, Targeted Delta
- Review scope: 1a392fa159 only
- Triggering role: implementation engineer (CR-T5-001 built per the Solution Designer's decision (b))
- Prior authoritative result: Fail — Requirement Gap (CRR-020)
- Current authoritative result: Fail — Local Fix (implementation).
  - The rule (online + listed + no answer; offline → offline; unlisted → unchanged), the wording, the tests and the records pass.
  - CR-T5-002: controlled, unpaired nodes (window probes) are not classified, though REQ-017's detail names them.
  - CR-T5-003: the blocked list is never reconciled with the current peers (remove, unpair, rename).
- Reran: server 3/3, web 22/22.

#### Prior Finding Resolution

- CR-T5-001: resolved for paired peers. The rest is carried as CR-T5-002.

- New or remaining finding IDs: CR-T5-002, CR-T5-003
- Recommended recipient: `/implementation_engineer`; then targeted round 3.
- Remaining risks or uncertainty: the notice reflects "when last asked". The VIS-P1-09 card status line and the My machines state are not built (the Solution Designer's deviation record should name them).

### CRR-024 — Targeted review of the CR-T2-001 fix (autobyteus-network 36ff2d7)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t2.md` § Targeted Review of the CR-T2-001 Fix (CRR-024)
- Review entry point and round: Implementation Review, Targeted Delta (IR-006a)
- Prior authoritative result: Fail — Local Fix (CRR-021)
- Current authoritative result: Pass.
  - `isMember` gates `SignIn` and `UseAuthKey` (Running, or NoState/Starting with a remembered membership).
  - The delayed-control program test passes for both actions and keeps the same machine.
  - Reran membership and the program test: ok.
- Observation: `stateOf` does not call `isMember`; they are pinned by `TestIsMember`. Running with an expired key diverges only transiently (tsnet → NeedsLogin) and predates the fix.

#### Prior Finding Resolution

- CR-T2-001: resolved.

- New or remaining finding IDs: none for T-2
- Recommended recipient: `/api_e2e_engineer` (rerun the sign-in-after-restart probe); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: CI's Windows job was still running at review time.

### CRR-025 — Targeted review of T-5 round 3 (44764f2ce3)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t5.md` § Round 3 (CRR-025)
- Review entry point and round: Implementation Review, T-5 round 3, Targeted Delta
- Prior authoritative result: Fail — Local Fix (CRR-023)
- Current authoritative result: Fail — Local Fix.
  - CR-T5-003 is resolved (the list is read against the current peers).
  - CR-T5-002 is resolved for the embedded node's window.
  - CR-T5-004: in a window bound to another node, window probes (sent through the embedded node's PAC, or DIRECT) are classified against the bound node's machine list, so "may block" can show when this computer simply isn't on that network.
- Reran: server 4/4, web 18/18.

#### Prior Finding Resolution

- CR-T5-002: resolved, except the non-embedded window (CR-T5-004).
- CR-T5-003: resolved.

- New or remaining finding IDs: CR-T5-004
- Recommended recipient: `/implementation_engineer`; then targeted round 4.

### CRR-026 — Targeted review of T-5 round 4 (5b4d6fda4a)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t5.md` § Round 4 (CRR-026)
- Review entry point and round: Implementation Review, T-5 round 4, Targeted Delta (IR-009a)
- Prior authoritative result: Fail — Local Fix (CRR-025)
- Current authoritative result: Pass. Window probes are classified only against the embedded node's machines while it is joined (`thisComputerMachines`), and the notice follows the same condition.
- Reran: 27/27 specs.

#### Prior Finding Resolution

- CR-T5-004: resolved. CR-T5-001…003 had been resolved earlier.

- New or remaining finding IDs: none for T-5
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` (informational)
- Remaining risks or uncertainty: real tailnet access-rule behavior is PoC check 10 (optional, the founder's call).

### CRR-027 — Targeted review of the T-6 CRR-022 fixes (7815fdf636)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § Targeted Review of the CRR-022 Fixes (CRR-027)
- Review entry point and round: Implementation Review, Targeted Delta (IR-008b)
- Prior authoritative result: Fail — Local Fix (CRR-022)
- Current authoritative result: Pass.
  - CR-T6-002: main-process node requests take the same PAC through `net.request` on their own session; one owner; credential only on the relay's 407; real Electron 10/10.
  - CR-T6-003: plain-words causes.
  - CR-T6-004: main confirms and forgets on 401 `NODE_CREDENTIAL_INVALID`; windows only report.
- Reran: 64/64 specs.

#### Prior Finding Resolution

- CR-T6-002, CR-T6-003, CR-T6-004: resolved.

- New or remaining finding IDs: none for T-6
- Recommended recipient: `/api_e2e_engineer` (a fresh T-6 round on 7815fdf636); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: `electronApplication.ts` is at 499 lines; the DS-7 wording is for the Solution Designer.

### CRR-028 — Failure-origin review: F-T5-01, a refused auth key stays in the program's control client

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t2.md` § Failure-Origin Review (CRR-028)
- Review entry point and round: API/E2E Failure-Origin Review (T-5 API/E2E, API-REV-009, 6ad535dccf)
- Review scope: N/A (failure-origin round); autobyteus-network 36ff2d7 `internal/membership/network.go`; tsnet v1.106.1 `ipnlocal/local.go:3455`, `controlclient/direct.go:650,782`
- Prior authoritative result: Pass (CRR-024)
- Current authoritative result: Fail — Local Fix (implementation).
  - CR-T2-002: `UseAuthKey`'s `Start` builds a control client carrying the key, and nothing replaces it on refusal. `SignIn` only calls `StartLoginInteractive`, so it registers with the refused key → `NO_SIGN_IN_LINK` until restart.
  - Earlier review gap: CRR-008/010 did not trace the key's lifetime.
- Supported product scenario: Supported Normal (a mistyped or used key, then the person signs in by link).

#### Prior Finding Resolution

None open for T-2 (CR-T2-001 resolved in CRR-024).

- New or remaining finding IDs: CR-T2-002
- Recommended recipient: `/implementation_engineer`; then targeted review; API/E2E reruns `key-then-signin.mjs` and continues T-5.

### CRR-029 — Failure-origin review: F-T6-03, the window maps only INVALID, but after the forget every request is REQUIRED

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § Failure-Origin Review (CRR-029)
- Review entry point and round: API/E2E Failure-Origin Review (T-6 fresh round, API-REV-010)
- Review scope: N/A; 7815fdf636 `utils/nodeCredentialRefusal.ts`, `plugins/30.apollo.client.ts`, `services/api.ts`, `stores/nodeAccessStore.ts`; server `node-access-refusal.ts`
- Prior authoritative result: Pass (CRR-027)
- Current authoritative result: Fail — Local Fix (implementation).
  - CR-T6-005: once main forgets the credential, the window's requests carry none → 401 `NODE_CREDENTIAL_REQUIRED`, which the window does not map → raw Apollo text (also after a reload).
  - API/E2E's hypothesis (`windowUsesOwnerCredential`) is not the cause.
  - Earlier review gap: CRR-027 did not follow the state after the forget.

#### Prior Finding Resolution

- CR-T6-002/003 stay resolved (F-T6-01 passes at a private address).
- CR-T6-004: the row passes; the window part is reopened as CR-T6-005.

- New or remaining finding IDs: CR-T6-005
- Recommended recipient: `/implementation_engineer`; then targeted review; API/E2E reruns D2's window (after the revoke, after a reload), then the rest of T-6.

### CRR-030 — Targeted review of the CR-T2-002 fix (autobyteus-network 4d9d0f7)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t2.md` § Targeted Review of the CR-T2-002 Fix (CRR-030)
- Review entry point and round: Implementation Review, Targeted Delta (IR-006b)
- Prior authoritative result: Fail — Local Fix (CRR-028)
- Current authoritative result: Pass.
  - `SignIn` starts a key-free control client unless a link is still open.
  - Both join `Start`s give `joinPrefs()` (equal to tsnet's start prefs), so after `leave` the program's own coordination server is kept.
  - Tests guard the link host. Reran 4 program tests: ok. CI: success.
- Disclosure: before the fix, `leave` followed by a join reached login.tailscale.com, both in tests and in API/E2E's probe (made-up keys only; no account, no real key).

#### Prior Finding Resolution

- CR-T2-002: resolved.

- New or remaining finding IDs: none for T-2
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` (informational)

### CRR-031 — Targeted review of the CR-T6-005 fix (e11b9b3545)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § Targeted Review of the CR-T6-005 Fix (CRR-031)
- Review entry point and round: Implementation Review, Targeted Delta (IR-008c)
- Prior authoritative result: Fail — Local Fix (CRR-029)
- Current authoritative result: Pass.
  - In a remote-bound desktop window, the display predicates cover 401 and 4401 INVALID or REQUIRED and 4403 REVOKED, so the approved text is shown and nothing raw.
  - Only INVALID is reported to main; other windows are unchanged.
- Reran: 44/44 specs.

#### Prior Finding Resolution

- CR-T6-005: resolved.

- New or remaining finding IDs: none for T-6
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` (informational)

### CRR-032 — Post-API/E2E test review of T-5 (API-REV-011)

- Canonical review report: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t5.md`
- Review entry point and round: post-API/E2E test review
- Prior authoritative result: Pass (CRR-026)
- Current authoritative result: Fail — Local Fix (implementation).
  - Test code: Not Applicable (none durable).
  - The observations are this ticket's code, so they are not deferred:
    - CR-T5-005: `status()` reports "Starting the network program…" whenever no program runs, including after Off;
    - CR-T5-006: the open page doesn't refresh machines while joined;
    - O-T5-4: recorded as a T-6 finding in the current T-6 round;
    - O-T5-1: accepted (C-03).
- Recommended recipient: `/implementation_engineer`; then targeted review; API/E2E reruns the two cases.

### CRR-033 — Targeted review of the CR-T5-005/006 fix (autobyteus-extensions 5c6380a)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t5.md` § CRR-033
- Prior authoritative result: Fail — Local Fix (CRR-032)
- Current authoritative result: Pass.
  - `status()` gives the approved Off wording when no start is wanted;
  - the page polls by state (2 s waiting, 15 s joined), not while busy or hidden, and refreshes when shown.
  - Reran `npm test`: 19 of 20 once (corrected; which test did not pass was not captured), then 20/20; API/E2E 20/20.
- Recommended recipient: `/api_e2e_engineer` (rerun the two cases); `/implementation_engineer` (informational)

### CRR-034 — Failure-origin review: F-T6-04, the row's role overrides the pairing record

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § Failure-Origin Review (CRR-034)
- Prior authoritative result: Pass (CRR-031)
- Current authoritative result: Fail — Local Fix (implementation).
  - CR-T6-006: `NodeRow.privateMark.role` treats any peer without a desktop entry as a teammate, overriding `peer.relation`.
  - `accountLabel` "you" goes into "{{account}}'s node", giving "you's node".
  - O-T6-1 and O-T6-2 are accepted, with reasons.
- Recommended recipient: `/implementation_engineer`; then targeted review; API/E2E reruns the labels and the rest of T-6.

### CRR-035 — Post-API/E2E test review of T-5, final round (API-REV-013)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t5.md` § CRR-035
- Current authoritative result: Pass. No durable test code (Not Applicable). T-5 is complete with no open findings.
- Recommended recipient: `/delivery_engineer`

### CRR-036 — Targeted review of the CR-T6-006 fix (079f5a4cdc)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § CRR-036
- Prior authoritative result: Fail — Local Fix (CRR-034)
- Current authoritative result: Pass.
  - the role comes from `peer.relation`; owner actions are separated from it;
  - `othersAccount` guards every possessive template, so there is no "you's";
  - reran 28/28.
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` (informational)

### CRR-037 — Failure-origin review: F-T6-05, the NAS-08 `toEqual` doesn't know `possiblyBlocked`

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/code-review-report-t6.md` § CRR-037
- Prior authoritative result: Pass (CRR-036)
- Current authoritative result: Fail — Local Fix in test code, owned by API/E2E.
  - REQ-017 (1a392fa159) added `possiblyBlocked` to the resolver's overview, and the NAS-08 exact-shape assertion was not updated.
  - Reproduced: 1 failed, 2 passed.
  - Earlier review gap: CRR-023 didn't grep for exact-shape assertions (a standing lesson).
- Recommended recipient: `/api_e2e_engineer`

### CRR-038 — Post-API/E2E test review of T-6 and the cumulative re-audit

- Canonical review report: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t6.md`
- Current authoritative result: Fail — Local Fix (implementation).
  - Test code 7c51154e41: pass (4/4).
  - Re-audit: ownership, boundaries, dead code and texts pass. The REQ-017 rule's two copies (node and window) are accepted and recorded.
  - CR-661-01: `peer-client.ts` 495 → 504 effective lines (REQ-017, 1a392fa159); move the classification and its wording into `PrivateNetworkReachability`.
- Earlier review gap: CRR-023 had no size check.
- Recommended recipient: `/implementation_engineer`; then targeted review; API/E2E reruns the peer-request suites; then delivery.

### CRR-039 — Targeted review of the CR-661-01 fix (8faf971b83)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t6.md` § CRR-039
- Prior authoritative result: Fail — Local Fix (CRR-038)
- Current authoritative result: Pass.
  - `explain` moves the REQ-017 wording and branching into `PrivateNetworkReachability`; no behavior change.
  - `peer-client.ts` is 498 effective lines.
  - Reran 282/282.
  - Note: the one-line `fetchNodeId` guard fold is unnecessary, so restore the block form on the next change there.
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` (informational)

### CRR-040 — Final post-API/E2E review of T-6 (API-REV-016)

- Canonical review report updated: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-t6.md` § CRR-040
- Current authoritative result: Pass.
  - No durable test code changed.
  - The notice not being rerun is accepted (its input was checked; it was proven in T-5).
  - T-6 is complete at 8faf971b83 with no open findings.
- Recommended recipient: `/delivery_engineer`

### CRR-041 — Post-personal merge semantic source review

- Report: `code-review-report-merge.md`; IR-010; Large / High.
- Pass for bounded semantic source review; API/E2E validation remains required. No new findings. Prior slice scorecards carried forward.
- Reviewed generated GraphQL, demo conflict/inventory and typography, incoming restore and peer-run integration; implementation checks and limitations are in `merge-semantic-check.md`.
- Recipient: API/E2E; implementation informational.

### CRR-042 — Post-API/E2E test-code review of post-personal merge Round 15 (API-REV-017)

- Canonical review report: `tickets/in-progress/autobyteus-661-private-network/api-e2e-test-review-report-merge.md`
- Review entry point and round: Successful API/E2E test-code review, post-merge Round 15 (`API-REV-017`, commit `a6392c6d45`, product `2ef65ec167`)
- Relevant revision IDs: IR-010, CRR-041, API-REV-017; Large / High unchanged.
- Prior authoritative result: Pass, bounded merge source review (CRR-041)
- Current authoritative result: `Not Applicable` (Pass — no durable test files changed; `a6392c6d45` contains only ticket reports and archived logs under `evidence/api-e2e-merge-2ef65ec167/`).
- Limitations carried forward: full server unit run had 2 `os-file-event-probe` timeouts under parallel load (passes 4/4 independently), 3 pre-existing Electron failures (`FU-661-08`), skipped live-provider/timing gates, and outstanding founder-device Phase C. Local commits not pushed; no release authorized.
- Recommended recipient: `/delivery_engineer`

### CRR-043 — PoC phase C findings PC-F1, PC-F2 and merge 2 (IR-011, IR-012)

- Canonical review report: `tickets/in-progress/autobyteus-661-private-network/code-review-report-pc.md`
- Scope: Targeted Delta Review per slice (T-2: `git diff 4d9d0f7 cd8421a`; T-6 + server pairing: 7e06a756f2), plus a bounded semantic review of merge 426d1b06e8 by `git show --remerge-diff`. Large / High unchanged.
- Result: **Pass**, no findings, no follow-ups.
  - PC-F1: `ts_omit_peerapiserver` is v1.106.1's own feature tag and turns off every peer-API listener. The guard refuses a build that has it. The listener proof fails loudly when it cannot list.
  - PC-F2: traced row Pair → connector → `PeerPairing.pair` → `receivePair`. Both records keep the other's machine, and the probes go through the relays. Candidates C-1…C-4 rejected (visibility gates only `/rest/remote/info`).
  - Merge: migration appended and re-dated per guideline §4 (unreleased, no stale ID). 677's order test is updated to its real contract. NodeRow grid matches MN-P. Ported suites are coherent.
- Ran: the two architecture tests with the default timeout, 21/21.
- Still to run (for API/E2E): MN-P, the web message-sender probe, and the gated message-sender upgrade suite.
- Recommended recipient: `/api_e2e_engineer`; `/implementation_engineer` informational.

### CRR-044 — Failure-origin review of F-PC-01 (API-REV-018)

- Canonical report: `code-review-report-pc.md` § "API/E2E Failure-Origin Review — F-PC-01".
- Origin: implementation defect in T-6 (e16624f693). `PrivateNetworkCard.vue:6` uses `sm:`, a viewport breakpoint, inside a card that is about 26 rem wide in an 800 px window. Not caused by the merge. The spec's "breakpoints may follow production container widths" and 654's card-width rule allow the fix with no design change.
- Review gap: CRR-018…040 checked rendering only at 1440 / 390, and CRR-043 did not apply 654's card-width rule to the sibling 661 parts.
- Same pattern in other 661 Nodes parts: LocalNetworkFoundCard, PairByAddressPanel, NodeCodePanel, NodeList outgoing rows, AddNodePanel, and the other PrivateNetworkCard parts. They are in scope of the fix, with rendered proof for the states MN-P does not visit.
- O-PC-01: the pre-661 `agentsOff` line's button, relabelled "Pair" by T-6 part i (d6c28430ee), duplicates the row's Pair. The approved spec does not cover it. Unclear, a product decision for the Solution Designer; not blocking.
- Recipients: `/implementation_engineer` (Local Fix); `/solution_designer` (O-PC-01).

### CRR-045 — Full Re-Audit of the cumulative 661 change (IR-013)

- Canonical report: `code-review-report-pc.md` § "Full Re-Audit …".
- Scope: everything against b835c56f5c: 175 source files, +7.5k / −1.7k lines, plus autobyteus-network cd8421a against main. Requested by the user.
- Passed:
  - the removal plan (0 hits);
  - the dependency rules (signer, connector, verifier, role, no extension imports);
  - the security spine;
  - the process-lookup ruling;
  - Electron routing;
  - sizes (none over 500; three files at 478–498);
  - compiler unused-code checks (none in changed files);
  - the Go program (vet, gofmt, staticcheck U1000 clean);
  - F-PC-01, which is resolved.
- CR-PC-01, **Design Impact**: under UI-001 the line keeps "Pair" only on a needs-connecting unpaired row, where the connect cannot succeed. `needsConnecting` is derived in two owners.
- CR-PC-02, **Local Fix**: `isAnnounced()`, `PEERS_TO_NODE_KEYS_MIGRATION_ID` and `controllersLoaded` are read only by tests or by nothing.
- Suggestion C-4: one `machine(id)` port method.
- Docs-impact listed for delivery.
- Recipient: `/solution_designer`. CR-PC-02 goes to implementation in the same round.

### CRR-046 — Targeted review of IR-014

- Result: **Pass**.
  - Every unpaired line has `fix: null`, and `turnOn` is gone.
  - `needsConnectingOf` is removed; `NodeRow` is the one owner of "needs connecting" on the Nodes page.
  - The three test-only members are removed, and their tests now observe real effects.
  - Touched files: no unused code, and all are smaller.
- Ran: web specs 47/47; server tests 14/14 (env -i).
- Recipient: `/api_e2e_engineer`; `/implementation_engineer` informational.

### CRR-047 — Test-code review after API/E2E round 17

- Report: `api-e2e-test-review-report-pc.md`.
- Result: **Pass**.
  - MN-P's squeeze rule now counts only text that wraps: the same defect, still red on the pre-fix card, 9/9 after.
  - The one-Pair check, the layout probe and its fixture, and the specs are sound.
- Follow-up FU-661-12: a fresh-HOME desktop reaches the macOS Keychain; for autobyteus-623.
- Recipient: `/delivery_engineer`.

### CRR-048 — Merge 3 semantic check

- Result: **Pass**.
  - The remerge-diff is empty, so the result is git's automatic merge.
  - Only tests and TESTING.md were changed on both sides, and both sides are kept.
  - No incoming production change touches 661 code.
- API/E2E rerun not needed.
- Recipient: `/implementation_engineer`, the sender, for the Solution Designer.

### CRR-049 — Merge 4 (delivery's base refresh)

- Resolution **Pass**: AddNodePanel (661's form, 685's test ID, the address spanning at 36 rem), MN-C2 (270/270, red before the fix) and settings.md.
- **CR-PC-03, Local Fix**: 22 message keys (en and zh-CN) left unused by 661's rewrite: 18 in `nodesPage.ts`, 4 in `privateNetworkNodes.ts`. My review gap: CRR-045 did not scan the catalogs.
- Recipient: `/implementation_engineer`. Then a targeted review, then API/E2E on the merged head.

### CRR-050 — CR-PC-03 targeted review

- Result: **Pass**. The 22 unused keys are removed from en and zh-CN; the commit is deletion only. The localization guards and specs pass (implementation, 153/153).
- Recipient: `/api_e2e_engineer`, for the merged-head rerun; `/implementation_engineer` informational.

### CRR-051 — Test review after API/E2E round 18 (merge 4)

- Result: **Not Applicable** (Pass). No durable test code changed; the scoping is accepted.
- FU-661-15: the mobile-shell probe's cases depend on run order (MSP-688-1). That is 685/688 code.
- Recipient: `/delivery_engineer`.
