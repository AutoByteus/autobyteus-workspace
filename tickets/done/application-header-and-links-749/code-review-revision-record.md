# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Fail — Local Fix | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002) | Fail — Local Fix | Pass | CR-001, CR-002 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review (API-REV-001, HL-09) | Pass | Fail — Local Fix (implementation) | CR-003 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 3 (IR-003) | Fail — Local Fix | Pass | CR-003 (resolved) |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review (round 2, W-03) | Pass | Fail — Design Impact | CR-004 |
| CRR-006 | `code-review-report.md` | Implementation Review, round 4 (IR-004, SR-010) | Fail — Design Impact | Pass | CR-004 (resolved) |
| CRR-007 | `api-e2e-test-review-report.md` | Proportional test-code review after API/E2E round 2 Pass | Pass (source, CRR-006) | Pass | None |

## Revision Entries

### CRR-001 — Initial source review of IR-001: two link-guard deviations

- Canonical review report updated: `tickets/in-progress/application-header-and-links-749/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-001…SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail — Local Fix
- What changed in the review result and why: full review of base `032c69e8e1` → head `9d52ff56d5`. The SDK, contract, server (T, T-API, removal forgetting, owner-only actions), Electron and header work pass. Two deviations from the Link Opening Rules:
  - CR-001: the visit does not end on entering the shown app again.
  - CR-002: a Space key held from before the box presses Open; a probe reproduces it.
- Supported product scenario / material-premise basis changes: S-01 and S-02 promoted. The design's "1/s rate limit" reuse row was rejected as superseded (C-03, a note for the Solution Designer).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (Low), CR-002 (Medium)
- Material score or classification changes: Runtime Correctness 8.6 and API/E2E Readiness 8.8; Local Fix
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: HL-05…12 browser rendering and the packaged desktop probe are not yet run (API/E2E). The 732 durable probe is stale (API/E2E).

### CRR-002 — Targeted delta review of IR-002: CR-001 and CR-002 resolved, Pass

- Canonical review report updated: `tickets/in-progress/application-header-and-links-749/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta `9d52ff56d5..e6c941f45a` touches only the files of the two findings: the box, the host store's visit counter, the links store's watch, and the box spec.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-002); CR-001, CR-002
- Relevant solution revision IDs: SR-001…SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: both deviations are fixed as asked, with specs that fail on the old source and a probe that passes on the fixed handler.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Low) | Resolved | IR-002, `e6c941f45a` | `applicationHostStore.visit` goes up on `enter` and on a change of the shown app; `applicationLinksStore` watches it. The box spec's CR-001 case fails before the fix (`IMP-12-before-fix.log`). |
| CR-002 | Open (Medium) | Resolved | IR-002, `e6c941f45a` | `ApplicationLinkConfirm` prevents the repeat keydowns and keyup of keys whose first keydown it did not see. The box spec's CR-002 case fails before the fix. `evidence/crr-001/held-space-fixed-probe.out`: held from before, 0 clicks; pressed in the box, 1. |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness 8.6 → 9.3; API/E2E Readiness 8.8 → 9.3; no classification
- Recommended recipient: `/api_e2e_engineer`, then a notice to `/implementation_engineer`
- Remaining risks or uncertainty: HL-05…12 browser run, the packaged desktop probe, and the stale 732 durable probe (all API/E2E).

### CRR-003: Failure-origin review of API/E2E round 1, HL-09: the Links switch's `disabled` drops focus

- Canonical review report updated: `code-review-report.md` (finding CR-003, Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, after API/E2E round 1
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` at `6d53e6e6a0`; HL-09
- Relevant solution revision IDs: SR-001…SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail, Local Fix (implementation)
- What changed in the review result and why: HL-09 shows that `ApplicationLinksSection`'s `:disabled="saving"` moves focus to BODY while the switch saves, so Esc no longer reaches the Configure panel. This breaks AC-006's last step and REQ-001's 732 panel behavior. The probe is valid, and the Product spec does not ask for the disabled state.
- Supported product scenario / material-premise basis changes: HL-09 (keyboard use of the Configure panel) added as a supported normal scenario.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved | CRR-002 | Unchanged |
| CR-002 | Resolved | Resolved | CRR-002 | Unchanged |

- New or remaining finding IDs: CR-003 (Medium)
- Material score or classification changes: Runtime Correctness below 9.2 until CR-003 is fixed; Local Fix
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: none beyond the API/E2E coverage report (W-03…W-06 next round; AC-001 desktop Full screen accepted as unverified, DEC-005).

### CRR-004: Targeted delta review of IR-003: CR-003 resolved, Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` (`cc8e571e53..857cece85c`: `ApplicationLinksSection.vue` and one spec case; no other file)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-003); CR-003 / HL-09
- Relevant solution revision IDs: SR-001…SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Local Fix (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: the switch now uses `aria-disabled` and ignores presses while saving, and keeps focus. The new test fails on the old component, and the Chromium check confirms focus and Esc.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open (Medium) | Resolved | IR-003, `857cece85c` | `IMP-15-before-fix.log` (fails before the fix); `evidence/crr-003/switch-focus-probe.out` (`aria-disabled`: focus BUTTON, 1 Esc reaches the panel, 1 save from 2 presses) |

- New or remaining finding IDs: none
- Material score or classification changes: Runtime Correctness back to 9.3
- Recommended recipient: `/api_e2e_engineer` (merge `857cece85c` into the API/E2E branch, then rerun HL-09), then a notice to `/implementation_engineer`
- Remaining risks or uncertainty: HL-09's rerun in the real Configure panel, and W-03…W-06 (API/E2E).

### CRR-005: Failure-origin review of API/E2E round 2, W-03: AFB-003 owner-direction violation from the design's placement

- Canonical review report updated: `code-review-report.md` (finding CR-004, Latest Authoritative Result)
- Review entry point and round: API/E2E Failure-Origin Review, after API/E2E round 2
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `52d713ada3`, `evidence/api-e2e/round-2/W-03/`; W-03
- Relevant solution revision IDs: SR-007
- Relevant architecture-review revision IDs: ARCH-REV-004, ARCH-REV-005
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001, round 2
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Fail, Design Impact
- What changed in the review result and why: the whole server unit suite fails AFB-003, because `application-package-command-service.ts` imports `application-link-trust-service`. The approved design (SR-007) places `forgetApplications` there. The existing precedent `removeSecretsOfGoneApplications` sits in the catalog transition owner.
- Supported product scenario / material-premise basis changes: none. Contract basis: AFB-003.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Resolved | Resolved (confirmed by API/E2E) | CRR-004 | `evidence/api-e2e/round-2/API-10/run/result.json`: HL-09 focus in the panel; HL-01…15 pass |

- New or remaining finding IDs: CR-004 (High)
- Material score or classification changes: Ownership below 9.2 until resolved; Design Impact
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: W-04…W-06 are still running.

### CRR-006: Targeted delta review of IR-004 (SR-010): link trust forgotten by the catalog transition, Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` (`0f7cb6daf4..56effce537`: CR-004's files and the reverted wiring only)
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IR-004); CR-004
- Relevant solution revision IDs: SR-010
- Relevant architecture-review revision IDs: ARCH-REV-006 (AR-008)
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001, round 2 (W-03)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, Design Impact (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why: forgetting moved to `ApplicationCatalogTransitionService`, next to the secrets removal, and is never thrown after the commit. The command service, packages composition, `build-studio-server.ts` and `hostManagement` are back to base. AFB-003 passes (IMP-18 includes `tests/architecture`). The AFB Vue count is corrected to 26.
- Supported product scenario / material-premise basis changes: REQ-007 now forgets on any committed catalog change that drops an app (SR-010). This closes the earlier rejected candidate C-04.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open (High) | Resolved | SR-010, ARCH-REV-006, IR-004, `56effce537` | `git diff 032c69e8e1..56effce537 -- src/application-packages src/compositions` is empty; `IMP-18-sr010-server-narrow.log`: 203/203 pass including `tests/architecture`; IMP-19 typecheck at baseline |

- New or remaining finding IDs: none
- Material score or classification changes: Ownership back to 9.4
- Recommended recipient: `/api_e2e_engineer` (merge `56effce537` and `46622d6546`; rerun W-03, API-30 LT-01, and the integration and E2E suites at the transition), then a notice to `/implementation_engineer`
- Remaining risks or uncertainty: the whole unit suite has not yet run on the fix (API/E2E).

### CRR-007: Proportional test-code review after API/E2E round 2: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` at `4a21b7f3ae`
- Relevant solution revision IDs: through SR-010
- Relevant architecture-review revision IDs: through ARCH-REV-006
- Relevant implementation revision IDs: IR-001…IR-004
- Relevant API/E2E revision IDs: API-REV-001 (rounds 1–2)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (source, CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why: the durable tests (server owner-actions and link-trust E2E with LT-03, the header-and-links and desktop links probes, four updated 732 probes, two scripts, and the devkit baseline-fix tests) are coherent, requirement-aligned and real-trigger. The removals follow the design's Removal Plan.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-001's desktop Full screen part (DEC-005, FU-749-04); FU-749-07 and FU-749-08 (not urgent).
