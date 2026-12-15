# API/E2E Test Review Report — autobyteus-27 / Mac -800 · CRR-010

**Pass.** Two durable test-code commits from API-REV-003 were reviewed. They add an observation-only sample to RLY-06, plus four web tests that click the card buttons for AC-005, AC-010 and AC-012. No findings. The round's Fail is QR-001's measured timing against the 30 s limit (DEC-040, with the Solution Designer and the founder). It is not a test-code matter and this review does not judge it.

## Review Meta

- Review round: 2. Current revision **CRR-010** in [code-review-revision-record.md](code-review-revision-record.md). The prior test review, CRR-009, passed the RLY-02/06/07 commits (`320809e0aa`, `d63fe6cdb8`, `d38c2fc624`, `21589b6642`). Source review CRR-008 Pass 10.0 ([code-review-report.md](code-review-report.md)).
- Trigger: /api_e2e_engineer, [API-REV-003](api-e2e-revision-record.md) after [DEC-039/SR-040](handoff-evidence-sr040.md), in answer to delivery's [DR-001](delivery-revision-record.md). W `design/autobyteus-27-computer-engine-linux` HEAD `c3d4a134ee` (evidence only on top of `dc9a0fcbaf`). The branch includes the delivery base refresh `f5f9e4695e` (origin/personal `5b7bc71aea`).
- Context: [coverage investigation](api-e2e-coverage-investigation.md) "SR-040/DEC-039: rerun at the merged base" (:570 onward), [execution coverage report](api-e2e-execution-coverage-report.md) "API-REV-003" (Items 2–3, :733–760, :810), evidence `evidence/API-linux/RLY/rly-sr040-*`.
- API/E2E result: **Fail, solely QR-001 as measured** (DEC-040 pending). Every other in-scope AC is Proven (x64); overall confidence about 92%. The test changes here are not behind that Fail.
- Prior unresolved test-review findings: none.
- Testing guideline: W `TESTING.md` / `TEST-CATALOG.md`. The new file sits in `autobyteus-web/components/settings/sharedFolders/` (catalog :799, computers group). The changed web files sit in `autobyteus-web/components/settings/extensions/` (:879). The live file stays in `autobyteus-server-ts/tests/e2e/computers/` (:788). **Ran** `node scripts/test-catalog/check.mjs` at `c3d4a134ee`: `3610 test files in 65 groups, 718 folder lines; OK`. No conflict.
- Supported product scenario basis confirmed: **Yes**. The scenarios are UC-005 Remove cancelled (AC-005), UC-007 restart card Confirm/Cancel (AC-010) and UC-009 user-confirmed engine Update, including its Cancel (AC-012). The RLY-06 sample observes a kept computer's own runtime install (SR-040/DEC-039), which the product starts by itself.

## Changed Durable Test Scope

| Durable test path | Change | UC / AC | Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts` RLY-06 (`3666fa94c4`) | Updated | UC-008; SR-040 observation | Records `agentRuntimeInstallMode` and each runtime's `operation` at the three existing stages | Observation only. No new gate on readiness or the relayed turn; the existing stage assertions are unchanged. |
| `autobyteus-web/components/settings/extensions/__tests__/ExtensionDialogs.spec.ts` (`dc9a0fcbaf`) | Updated (+3 tests) | AC-005 Remove Cancel; AC-012 Update card Confirm and Cancel | Card click wiring | Cancel closes and calls neither `remove` nor `confirmRemoveEngine`; Update Confirm calls `confirmUpdate` once; Update Cancel closes without it. |
| `autobyteus-web/components/settings/extensions/__tests__/ExtensionCard.spec.ts` (`dc9a0fcbaf`) | Updated (+1 test, +1 assertion) | AC-012 | An ordinary extension's Update goes straight to the store; the engine's opens its confirm card; a failed update offers the same retry | Tests both branches in one card render path. |
| `autobyteus-web/components/settings/sharedFolders/__tests__/EngineRestartDialog.spec.ts` (`dc9a0fcbaf`) | Added | AC-010 (UC-007) | Restart card Confirm (names the temporary computer's agent that closes) and Cancel | Uses the real `managedComputersStore` with the client mocked at its boundary. |

- No durable test file changed: No.

## Proportional Test-Code Checks

| Check | Result | Evidence / notes |
| --- | --- | --- |
| Scenario grouping and names | Pass | Each test names its AC and the button; the new file holds one component's two outcomes. |
| Assertions prove requirements | Pass | Each click test asserts both the visible effect (flag closed) and the effect on the store (called once or not at all). The RLY-06 sample asserts nothing by design: per SR-040 it is evidence alongside the relay proof, not a criterion. |
| Helper / fixture reuse | Pass | Reuses each spec's existing mocks (`store`, `extensions`, `computers`). The new spec has small local `kept` / `temporary` builders, in proportion to its size. |
| Isolation and determinism | Pass | Fresh Pinia per test; `mockClear` / `mockReset` in `beforeEach`; plain-mock flags set before mount (commented). The AC-005 Cancel uses the dialog's first button. `ExtensionDialogs.vue`:37 gives the Cancel button no test ID. If the order ever changed, the click would reach Confirm and the `remove` not-called assertion would fail loudly, not pass silently. Not a finding. |
| Large file coherence | Pass | Additions stay in their component's spec. |
| No stale/duplicate/disabled tests | Pass | None added; the AC-005 Confirm cases already in the file stay and are not duplicated. |
| Agrees with coverage and evidence | Pass | Coverage investigation's 15-row table and report Item 2. The four new citations pass (`pnpm vitest run`); web typecheck at its baseline (0 production, 85 test-file errors). RLY-01…07 all passed with the sample in place (`rly-sr040-evidence/`). |
| Scenario established independently | Pass | AC-005/010/012 and UC-005/007/009 come from [requirements-doc.md](requirements-doc.md) (:41, :43, :45); the tests only exercise them. |
| Real trigger and steps | Pass | The tests click the rendered buttons on mounted components, with services mocked at the client boundary. RLY-06 reads the kept computer's own GraphQL on its real node. |

## Findings

None.

## Follow-ups

- Added by this review: None. QR-001 / DEC-040 stays with the Solution Designer and the founder.

## Latest Authoritative Result

- Result: **Pass**
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts`, `autobyteus-web/components/settings/extensions/__tests__/ExtensionDialogs.spec.ts`, `autobyteus-web/components/settings/extensions/__tests__/ExtensionCard.spec.ts`, `autobyteus-web/components/settings/sharedFolders/__tests__/EngineRestartDialog.spec.ts`
- Unresolved finding IDs: none
- Recommended recipient: /delivery_engineer
- Notes: The reviewer ran only the test-catalog check. The test-code review does not resolve QR-001's Fail or DEC-040. The Mac parity check is still required before merge. F27-IMAGE and F27-SUPERVISION remain as recorded.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
