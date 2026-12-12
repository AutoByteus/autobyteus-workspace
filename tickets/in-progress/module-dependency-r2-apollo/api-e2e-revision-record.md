# API/E2E revision record · autobyteus-98 · Round 2

| Revision | Trigger | Upstream | Prior | Result |
| --- | --- | --- | --- | --- |
| API-REV-001 | IR-001, implementation-handoff.md, initial validation | SR-001–004, ARCH-REV-001, IR-001, CRR-001 | N/A | Fail · 96.9% on Round 2 scope |
| API-REV-002 | Failure-origin disposition | SR-001–004, ARCH-REV-001, IR-001, CRR-001/002 | Fail · 96.9% | Pass · 96.9% |

## API-REV-001 · Apollo field binding, 2026-12-12

- Small / Low. Product/test f625bc712c, no prior result, findings or prior failures to resolve. CRR-001 during validation had no source delta. No base merge.
- First plan and evidence in api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof and Failure analysis). API-01–03 reuse and ticket graph; API-04 builds; API-05 interrupted after editor failures (FU-003), API-05b full isolated probe with local editor assets (148/149), API-05c current-socket control. API-06 evidence hygiene. No durable API/E2E edits.
- All in-scope criteria demonstrated; separate whole-run MSP-781-7 stale-socket attribution (FU-004) and original editor failures remain for independent failure-origin review. Local Fix outside Round 2 proposed, not a waiver. No native-shell or release validation. Next: Code Reviewer.

## API-REV-002 · In-scope validation after CRR-002, 2026-12-12

Trigger: Code Reviewer, code-review-report.md CRR-002 at 56e95861e6. Prior API-REV-001 Fail → Pass, scoped confidence unchanged at 96.9%. No new case, code, durable coverage, fixture, environment or command. The only delta since 6a518c6813 was the review report and revision record; no base merge. Reused API-01–06. Updated api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md Cases, Acceptance-Criteria Proof, Failure analysis and result.

| Prior failure | Previous classification | Current resolution | Evidence |
| --- | --- | --- | --- |
| API-05 MSP-08,16 | Local Fix proposed outside scope | CRR-002 F-1: existing external editor dependency. Out of scope FU-003. | API-05/05b |
| API-05b MSP-781-7 | Local Fix proposed outside scope | CRR-002 F-2: pre-existing stale socket attribution. Out of scope FU-004, reason for missing fresh echo unresolved separately. | API-05b/05c |

No remaining in-scope failures or reruns. Small / Low. Test review Not Required — direct low-risk route. Delivery next; strict integrated check required. No push, merge, dispatch or release approval implied.
