# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 / IR-001 handoff | N/A | Fail (Design Impact) | CR-001, CR-002, CR-003, CR-004 (question) |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta Review) / IR-002 handoff | Fail | Pass | CR-001, CR-002, CR-003, CR-004 (all resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001 Fail | Pass | Fail (Design Impact) | AF-001 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 3 (Targeted Delta Review) / IR-003 handoff | Fail (CRR-003) | Pass | AF-001 (resolved) |
| CRR-005 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-002 Fail | Pass | Fail (Design Impact) | AF-002 |
| CRR-006 | `code-review-report.md` | Implementation Review, round 4 (Targeted Delta Review) / IR-004 handoff | Fail (CRR-005) | Pass | AF-002 (resolved) |
| CRR-007 | `api-e2e-test-review-report.md` | Post-API/E2E test-code review, round 1 / API-REV-003 Pass | N/A (first test review) | Fail (Local Fix, API/E2E) | AT-01, AT-02 |
| CRR-008 | `api-e2e-test-review-report.md` | Post-API/E2E test-code review, round 2 / API-REV-004 | Fail (CRR-007) | Pass | AT-01, AT-02 (resolved) |

## Revision Entries

### CRR-001 — Initial full review of IR-001: kept pages lost on Settings; dead setup helpers; default folder path

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IMP-01…IMP-20), head `8b842703bd`
- Relevant solution revision IDs: SR-002 (requirements), SR-003…SR-008 (design)
- Relevant architecture-review revision IDs: ARCH-REV-003…ARCH-REV-006
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Classification Design Impact (CR-001, CR-003) with an implementation Local Fix (CR-002) for the same round; one question (CR-004, not scored).
- What changed in the review result and why: baseline. The server side is sound. The web's page owner lives in `layouts/default.vue`, so going to Settings (`layout: 'settings'`) destroys every kept page (REQ-004/AC-004).
- Supported product scenario / material-premise basis changes: RS-1 (go to Settings while an app is kept) recorded as a Supported Normal Scenario; the design's premise that kept pages "never unmount" does not hold across layouts. RS-3 (Failed rows after Stop) held as Unclear.

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (High, Design Impact), CR-002 (Medium, Local Fix), CR-003 (Low, Design Impact), CR-004 (question)
- Material score or classification changes: baseline 9.1/10; below 9.2 in Ownership 8.8, API/E2E Readiness 8.5, Runtime Correctness 8.2, Cleanup 8.5
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: AC-008/ASM-001 in Electron, server E2E suite and stale web e2e probes (API/E2E); runtime-only released folders left as orphans by the migration; `origin/personal` has moved to `b441ecbb5c`.

### CRR-002 — Targeted re-review of IR-002: all round-1 findings resolved

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta `890ce40213..69b27699f2` stays within the files and behavior of CR-001…CR-004. Its one new interface field (record L) is additive and was designed in SR-009. The base merge `890ce40213` meets this ticket only in `docs/design-cases.md`.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IMP-21…IMP-30), code `69b27699f2`, head `df2572c0b9`
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: each finding is fixed as SR-009 designed it, with tests. CR-001 has a red-then-green render probe (IMP-30).
- Supported product scenario / material-premise basis changes: RS-3 moved from Unclear to Supported Normal (SR-009 SCN-005). New candidates C-10…C-13 were all rejected (see the report).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (High, Design Impact) | Resolved | SR-009, ARCH-REV-007, IR-002 | Settings is in the default layout with `hostNavigation: false`; `layouts/settings.vue` removed; guard `pageLayouts.spec.ts`; drawer spec; IMP-30 run-2 shows the same frame, launch and load with typed state kept, red on the old layout (`before-sr009/`). Remaining exits from the default layout (C-10) are not reachable while an app is kept |
| CR-002 | Open (Medium, Local Fix) | Resolved | IR-002 | Every listed helper, import and util removed; `describeResourceSummary` is now private; 2 + 4 keys removed in both catalogs; the name sweep is clean; IMP-24 and IMP-26 pass |
| CR-003 | Open (Low, Design Impact) | Resolved | SR-009 record L, IR-002 | `defaultWorkspaceRootPath` comes from `requireStorageLayout(...).workspaceDir` and flows to the slot editor's `defaultFolder` and the agent and team editors; the spec covers a saved custom folder; IMP-30 `B_page.defaultFolder`. C-11 rejected |
| CR-004 | Question | Resolved | SR-009 record D, IR-002 | `ended_as` with a CHECK, written once in `transition` (FAILED > STOPPED > DONE); activity reads it for an ended binding; unit and integration tests (IMP-21) |

- New or remaining finding IDs: none
- Material score or classification changes: 9.1 → 9.5. Ownership 8.8 → 9.4, API/E2E Readiness 8.5 → 9.3, Runtime Correctness 8.2 → 9.4, Cleanup 8.5 → 9.5.
- Recommended recipient: `/api_e2e_engineer`, then an informational pass notice to `/implementation_engineer`
- Remaining risks or uncertainty: AC-008/ASM-001 in Electron, the server E2E suite and the stale web e2e probes (API/E2E); migration C-08 orphan folders; design-spec text inaccuracies (C-13) for the Solution Designer.

### CRR-003: Failure origin of AF-001 (Agent activity request always empty) is the design

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/code-review-report.md` (failure-origin section; latest result)
- Review entry point and round: API/E2E Failure-Origin Review
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (AF-001), ARC-03 in `application-run-control.e2e.test.ts`, commit `455fb30172`
- Relevant solution revision IDs: SR-003 (record E), SR-009
- Relevant architecture-review revision IDs: ARCH-REV-003…ARCH-REV-007
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail; origin Design Impact
- What changed in the review result and why: record E reads `request` from the run-history `summary`, but only the Studio's input paths write it (`recordRunActivity` / `recordRunTitle`). The app scope's `postAgentInput` / `postTeamInput` and `initialInput` never do, so REQ-011's "what it was asked" is always empty. The test is correct and so is the implementation against the design; the design premise is wrong.
- Supported product scenario / material-premise basis changes: record E's material premise is invalid. SCN-009 is unchanged.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001…CR-004 | Resolved | Resolved | CRR-002 | Unaffected by AF-001 |

- New or remaining finding IDs: AF-001 (Design Impact)
- Material score or classification changes: none to the CRR-002 scorecard; the result moves to Fail via failure origin
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the agent-run case is verified only by reading the code (no fixture starts a single-agent app run). Many API/E2E cases are still unrun (API-02, F-01/02, API-03, API-12, API-20, API-21, API-30…34, API-40).

### CRR-004: Targeted re-review of IR-003; AF-001 resolved

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/code-review-report.md` (round 3 section; latest result)
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review`. The delta `18dd1415eb..5e296b8dbf` stays within record E `request` and AR-015, with one server source file and one web template line.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IMP-31…IMP-35), code `5e296b8dbf`, head `d4e9a525c8`
- Relevant solution revision IDs: SR-010
- Relevant architecture-review revision IDs: ARCH-REV-008 (AR-015)
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003, Design Impact AF-001)
- Current authoritative result: Pass
- What changed in the review result and why: the app scope now records the first accepted input as the run's title through the existing `recordRunTitle`, on the one path of all app input. A built-server E2E proves it for an agent run and a team run, in Agent activity and in the run history.
- Supported product scenario / material-premise basis changes: record E's premise now holds. C-14 and C-15 were rejected.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AF-001 | Open (Design Impact) | Resolved | SR-010, ARCH-REV-008, IR-003 | `application-execution-scope.ts` records the title on ACCEPTED; the only callers are `postRunInputInternal` and `postAuthorizedRunInputInternal`; scope unit test; IMP-34 `application-run-request.e2e.test.ts` passed |
| CR-001…CR-004 | Resolved | Resolved | CRR-002 | Untouched by the delta |

- New or remaining finding IDs: none
- Material score or classification changes: none (9.5/10)
- Recommended recipient: `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: C-14 is a design-text alignment for the Solution Designer. Many API/E2E cases are still unrun (API-02, F-01/02, API-03, API-12, API-20, API-21, API-30…34, API-40 Electron AC-008).

### CRR-005: Failure origin of AF-002 (node does not start after a never-opened app is removed) is the design

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/code-review-report.md` (AF-002 section; latest result)
- Review entry point and round: API/E2E Failure-Origin Review
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (AF-002), branch `codex/autobyteus-732-api-e2e-r2` @ `cd6eb53918`
- Relevant solution revision IDs: SR-003/SR-004 (record A, Removal Plan), SR-010
- Relevant architecture-review revision IDs: ARCH-REV-003…ARCH-REV-008
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Fail; origin Design Impact
- What changed in the review result and why: `listKnownApplicationIds()` now returns A rows (install allocates them before any platform DB exists, and removal keeps them). Its four consumers (lifecycle recovery, orchestration recovery, catalog reconciliation, event dispatch) treat it as "persisted platform state". So a removed, never-opened app is `PERSISTED_ONLY` with `NO_PERSISTED_STATE`, and startup throws. Base listed only folders with `platform.sqlite`. The design set "the known apps are the A rows" without reconciling those consumers.
- Supported product scenario / material-premise basis changes: the material premise of the Removal Plan row about `listKnownApplicationIds` is invalid.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AF-001 | Resolved | Resolved | CRR-004, API-REV-002 | ARC-03 has a hard request assertion; 7/7 passed |
| CR-001…CR-004 | Resolved | Resolved | CRR-002 | Unaffected |

- New or remaining finding IDs: AF-002 (Design Impact)
- Material score or classification changes: none to the scorecard; the result moves to Fail via failure origin
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: live reconciliation after removal (quarantined "persisted only") follows from the code but was not observed. API-03, API-21, the API-34 rerun, F-01 and API-40 (Electron AC-008) are still unrun. API/E2E's test-setup changes await the test-code review.

### CRR-006: Targeted re-review of IR-004; AF-002 resolved

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/code-review-report.md` (round 4 section; latest result)
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`. The delta `6ab4874af1..aef781e599` stays within AF-002: the state store, its four consumers and the availability rename, as SR-011 designed them.
- Triggering role, report path, and finding or scenario IDs: implementation engineer, `implementation-handoff.md` (IMP-36, IMP-37), code `aef781e599`, head `27b41af294`
- Relevant solution revision IDs: SR-011
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-005, Design Impact AF-002)
- Current authoritative result: Pass
- What changed in the review result and why: recovery, reconciliation and dispatch now read `listApplicationIdsWithPlatformState()` (A rows with `platform.sqlite`), with the existence test shared with `getExistingStatePresence`. `listKnownApplicationIds` is gone with no reader left. The red E2E and the two startup files pass on the built server, and a new integration test covers live reconciliation (red first).
- Supported product scenario / material-premise basis changes: the AF-002 premise is corrected. C-16 rejected.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AF-002 | Open (Design Impact) | Resolved | SR-011, ARCH-REV-009, IR-004 | Four consumers switched; no `listApplicationIds()` reader left; IMP-36 (319 tests, integration red first), IMP-37 (1/1, 4/4, 6/6) |
| AF-001, CR-001…CR-004 | Resolved | Resolved | CRR-002, CRR-004 | Untouched |

- New or remaining finding IDs: none
- Material score or classification changes: none (9.5/10)
- Recommended recipient: `/api_e2e_engineer`, then an informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: API-03, API-21, the API-34 rerun, F-01 and API-40 (Electron AC-008/ASM-001) are unrun. API/E2E's test-setup changes await the post-API/E2E test-code review. C-14 is design text.

### CRR-007: Test-code review of API/E2E's durable changes; two Local Fixes

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/api-e2e-test-review-report.md` (new)
- Review entry point and round: Post-API/E2E test-code review, round 1
- Review scope: `N/A` (test review). The scope is the 12 durable test paths of API/E2E's commits `455fb30172`, `cd6eb53918` and `8c3ff0bfca`.
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (round 3 Pass, 95%)
- Relevant solution revision IDs: SR-002…SR-011
- Relevant architecture-review revision IDs: ARCH-REV-003…ARCH-REV-009
- Relevant implementation revision IDs: IR-001…IR-004
- Relevant API/E2E revision IDs: API-REV-001…API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review (source review CRR-006 Pass)
- Current authoritative result: Fail
- What changed in the review result and why:
  - AT-01: the full-mode probe passes despite unexpected browser errors, which its own init script causes by reading `localStorage` in the sandboxed app frame. This breaks TESTING.md's "Probes fail on browser errors".
  - AT-02: the upgrade E2E sleeps 3 s instead of waiting for the base turns (Rule 12), and UP-02 relies on macOS-only `chflags` without a platform gate.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: AT-01 (Medium), AT-02 (Low)
- Material score or classification changes: N/A (test review is not scored)
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: none beyond API/E2E's reported residuals (FU-732-03…05)

### CRR-008: Test-code review recheck; AT-01 and AT-02 resolved

- Canonical review report updated: `tickets/in-progress/application-full-mode-exit-732/api-e2e-test-review-report.md`
- Review entry point and round: Post-API/E2E test-code review, round 2
- Review scope: `N/A` (test review; recheck of AT-01, AT-02 at `f4863b4852`)
- Triggering role, report path, and finding or scenario IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` (round 4 rows), `api-e2e-revision-record.md` API-REV-004
- Relevant solution revision IDs: SR-011
- Relevant architecture-review revision IDs: ARCH-REV-009
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-007)
- Current authoritative result: Pass
- What changed in the review result and why:
  - AT-01: the probe's init scripts run in the top window only, and the probe now fails on browser errors without a stated cause. Run 2 is clean.
  - AT-02: every fixed sleep in the upgrade E2E became a bounded `until` on the product's own record, and UP-02 is gated to macOS. Rerun 2/2.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AT-01 | Open (Medium) | Resolved | API-REV-004 | `f4863b4852` probe diff; `round-4/at01-run2/result.json` (Pass, all error lists empty); run 1's warm-up failure shows the check works |
| AT-02 | Open (Low) | Resolved | API-REV-004 | `f4863b4852` upgrade E2E diff; `round-4/at02/API-12.log` 2/2; typecheck at baseline |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-732-03…05 (recorded). The r3/r4 API/E2E branches still have to be brought into the ticket branch at delivery.
