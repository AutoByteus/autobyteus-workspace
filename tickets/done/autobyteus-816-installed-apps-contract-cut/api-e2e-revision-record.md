# API/E2E Revision Record — autobyteus-816

## Revision Index

| Revision ID | Trigger | Related revisions | Prior result / confidence | Current result / confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, CRR-001 → CRR-003 | SR-009a, ARCH-REV-007, IR-005 | N/A | Fail / 96.71% in-scope app confidence |
| API-REV-002 | Code Reviewer, CRR-004 failure-origin decision | SR-009a, IR-005, CRR-003/004 | Fail / 96.71% | Pass / 96.71% |

## Revision Entries

### API-REV-001 — First validation of installed apps across the contract cut

- Trigger: code-review-report.md, initial CRR-001 and final full review CRR-003 (649016a6f1). The pause, UI revisions and resumed work preceded any completed validation result. task_size=Medium, architectural_risk=High.
- Decision: prove the signed replacement rather than just the list projection. Validate current UI against SR-009a and the checklist. Added application-listing-contract-cut.e2e.test.ts and mobile-applications-816-cases.mjs; updated application-listing-lifecycle.e2e.test.ts and mobile-shell-probe.mjs. Full paths and ownership: execution report, Durable Coverage Changed. No removals.
- Cases: API-01..09 plus API-10..12 for Reinstall, minimum and direction, and the unchanged listing regression probe. Earlier UI assertions superseded. Used DEC-007 synthetic provider proof and source comparison; DEC-009 serial full runs followed by focused diagnostics only. Isolated beta.6 seed, unchanged beta.9, ticket build 1946b92890 and Proofline bc136f4. Evidence e3522fb659.
- Canonical records: api-e2e-coverage-investigation.md (resume, contract and diagnostic plan), api-e2e-test-progress.md (timeline), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, scores, failure evidence and cleanup).

#### Prior Failure Resolution

None. Prior result and confidence: N/A.

- Current result **Fail**, 86.29% post-repository → 96.71% final for the supported API-stage scope. In-scope app journeys passed. F-01/02 (API-02 full server) and F-03/04 (API-03 default phone) failed in the first runs and passed when isolated. No cause inferred from subsequent passes.
- Recommended owner: Code Reviewer for focused failure-origin review; classification Unclear. Preserve passes and revisit only affected paths. Proportional review of the test code is due after the gate closes.
- Unverified: DEC-007 real provider portion of AC-008. No physical phone or native Electron UI claim. Delivery owns AC-010/011/013. No release or tag from this round.

### API-REV-002 — Disposition of API-REV-001 after independent origin review

- Trigger: code-review-report.md, CRR-004 (8599ea64ea), on the API-REV-001 results for API-02 and API-03. No implementation or design change. CRR-003 stands; task_size=Medium, architectural_risk=High.
- Decision only: rechecked the four failure groups against their evidence, CRR-004 and the diff. No changes outside tickets since 1946b92890; Proofline bc136f4 unchanged. All case IDs, fixture versions, commands and scores are carried from the first execution. No new test edit, removal, mock, or rerun. Rule 9: retain the original exits and name these urgent follow-ups on later relevant runs.

#### Prior Failure Resolution

| Prior case | Previous classification | Resolution for ticket 816 (CRR-004) | Evidence |
| --- | --- | --- | --- |
| API-02 F-01 | Unclear | Out of scope, FU-006. No shutdown change; 15 s close stall undiagnosed. | API-02 server and diagnostic, 13 clean closes on recheck |
| API-02 F-02 | Unclear | Out of scope, FU-007. Clock advance triggers the vendor timeout; API-22 depends on API-21. | API-02 server and diagnostic, 30 s bound in 28.4 s |
| API-03 F-03 | Unclear | Out of scope, FU-008. Existing product defect: one failed CDN load leaves Monaco unavailable in that tab. | API-03 default network errors, viewer shots and fresh-tab recheck |
| API-03 F-04 | Unclear | Out of scope, FU-009. The probe reads before asynchronous reset data is ready. | API-03 default and rerun, MSP-83-1 |

- Canonical updates: investigation (selection/reuse), execution coverage report (Cases notes, AC-012, confidence and decision), progress and this history. Evidence e3522fb659; no raw failure converted to a pass.
- Prior result Fail / 96.71%; **current result Pass / 96.71%** for API-stage scope. No remaining ticket failure. Next: Code Reviewer for proportional test-code review of the four durable paths. DEC-007 live provider risk, phone/renderer limitations and delivery-only AC-010/011/013 unchanged.
