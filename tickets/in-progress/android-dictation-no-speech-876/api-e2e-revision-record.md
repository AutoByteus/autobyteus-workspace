# API/E2E Revision Record — autobyteus-876

## Revision Index
|ID|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|Code Reviewer, code-review-report.md CRR-001|ARCH-REV-002, IR-001, SR-004…007|N/A|Fail, 72.1%|

## API-REV-001 — actual speech vs segment rule

- Baseline on reviewed Medium / High W b7a9e1bca7, X 2ab2024bcd, R 3750c05654. Model realism was absent from deterministic unit tests. Kept API-01 controls; API-02/02b checked W gates. API-03/04 tested actual packaged servers (MLX, DEC-003 Linux CPU), 03b/04b replayed selected labels to separate decoder and filter behavior. API-05a tested private-address metadata. API-07a/b verified activation and UI. No production edits or release.
- Durable delta W 921dc0da87, a1f75c971e, e22078900a, 8d335fa3eb: autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts and autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs read the package pin. The latter derives newer fixture versions and verifies a named Stop action. No tests removed.
- Prior failure resolution: None. This round’s optional-language and browser harness corrections are in the investigation and Cases. The two AC-001 failures remain. F-876-01/02 preliminary Design Impact: request Code Reviewer failure-origin review, recommend Solution Designer. Recheck those first, then the full signal/noise set, the prepared historical Update and emulator journey (API-05/06 Next Round). DEC-001 physical capture remains outside test scope. AC-008 belongs to Delivery after acceptance.
- Canonical records: api-e2e-coverage-investigation.md (Cases, Current findings), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, Failure-origin review required, Confidence and decision), api-e2e-test-progress.md and evidence/API-*.
