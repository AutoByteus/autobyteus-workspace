# API/E2E revision record

| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | code_reviewer, code-review-report.md round 3 | SR-003, SR-005..009, ARCH-REV-004, IR-001..004, CRR-003 | N/A | Fail, 85.0% |
| API-REV-002 | code_reviewer, CRR-005 (rerun after API-REV-001 Fail) | SR-010, ARCH-REV-004, IR-005, CRR-005, DEC-017 | Fail, 85.0% | Pass, 95.1% |
| API-REV-003 | code_reviewer, CRR-006 (test-code review Fail, CR-010) | SR-010, IR-005, CRR-006 | Pass, 95.1% | Pass, 95.1% |

## API-REV-001 — First execution on the App Builder page

Baseline after source review, product 7584353503. No prior execution failures.
Added two-record restart and frame-by-frame coverage (b860e85422), corrected
four probe expectations (975cb3ad53). R and API-01..06: rebuilt SDK and
Brief Studio prerequisites, tested built server and actual browser including
two real Codex turns and scripted CLI delegation. DEC-017 accepted those
turns; package, demo and paired phone still required on corrected source.

- Prior failure resolution: None.
- Canonical files: api-e2e-coverage-investigation.md (plan and deltas),
  api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof,
  confidence and classification), api-e2e-test-progress.md, evidence/API-*.
- Prior: N/A. Current: Fail, 85.0%. API-05F (015), API-05M (014/016).
  Recommend Local Fix by implementation_engineer after failure-origin review.
  Also close 001/007/009 and API-04d/04m under DEC-017 before merge.

## API-REV-002 — Corrective rerun

Source 91add45702 (IR-005) at 59e7838c8f, no merge. Taken over from a Codex run on the same Task.

- Prior failure resolution: API-05F (AC-015) Pass; API-05M (AC-014, AC-016) Pass, both on the real node.
- Rerun delta: API-05, the five app probes (listing now with a second owner window and P15), API-04d (packaged macOS
  arm64), API-04m (demo build), API-04p (paired phone), API-04s (33 existing phone application cases), API-04t
  (`MSP-1083-1`), API-04i (iOS UI tests). Unreached results of API-REV-001 reused (case R).
- Durable changes: 5b54ecb373 (listing probe; new `MSP-1083-1`). Both new checks fail against the pre-IR-005 code.
- What changed in my own method: the first draft guarded the refused-app page only by mounted tests and had not run
  the phone probe's application cases or the iOS group, although TESTING.md and the catalog call for them.
- Current: Pass, 95.1%. Follow-ups FU-007, FU-008. Test-code review requested (Large, High).

## API-REV-003 — CR-010, stale workspace probe

- Finding resolved: CR-010 (`Local Fix`). The probe still entered an app the way before AC-015 and would have ended
  without results. Reproduced live, corrected (4a5fbebae4), whole probe Pass on an isolated node.
- Rerun delta: API-07 only; API-REV-002 results stand.
- My miss: in API-REV-001 I corrected the probes that failed when run and did not search every test for the action
  whose destination changed.
- Current: Pass, 95.1%. Follow-up FU-009. Test-code review requested again.
