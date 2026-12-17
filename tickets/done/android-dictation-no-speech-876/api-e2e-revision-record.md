# API/E2E Revision Record — autobyteus-876

## Revision Index
|ID|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|Code Reviewer, code-review-report.md CRR-001|ARCH-REV-002, IR-001, SR-004…007|N/A|Fail, 72.1%|
|API-REV-002|Code Reviewer, code-review-report.md CRR-003|ARCH-REV-004, IR-002, SR-008/009|Fail, 72.1%|Fail, 86.6%|
|API-REV-003|Code Reviewer CRR-005 then CRR-006|ARCH-REV-005/006, IR-003/004, SR-010/011|Fail, 86.6%|Pass 96.1% after 84.0% and 89.4% checkpoints; DEC-001 option b|

## API-REV-001 — actual speech vs segment rule

- Baseline on reviewed Medium / High W b7a9e1bca7, X 2ab2024bcd, R 3750c05654. Model realism was absent from deterministic unit tests. Kept API-01 controls; API-02/02b checked W gates. API-03/04 tested actual packaged servers (MLX, DEC-003 Linux CPU), 03b/04b replayed selected labels to separate decoder and filter behavior. API-05a tested private-address metadata. API-07a/b verified activation and UI. No production edits or release.
- Durable delta W 921dc0da87, a1f75c971e, e22078900a, 8d335fa3eb: autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts and autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs read the package pin. The latter derives newer fixture versions and verifies a named Stop action. No tests removed.
- Prior failure resolution: None. This round’s optional-language and browser harness corrections are in the investigation and Cases. The two AC-001 failures remain. F-876-01/02 preliminary Design Impact: request Code Reviewer failure-origin review, recommend Solution Designer. Recheck those first, then the full signal/noise set, the prepared historical Update and emulator journey (API-05/06 Next Round). DEC-001 physical capture remains outside test scope. AC-008 belongs to Delivery after acceptance.
- Canonical records: api-e2e-coverage-investigation.md (Cases, Current findings), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, Failure-origin review required, Confidence and decision), api-e2e-test-progress.md and evidence/API-*.

## API-REV-002 — detector, prepared-node Update and Android

- Code Reviewer CRR-003, code-review-report.md, after CRR-002 confirmed Design Impact. SR-008/009, ARCH-REV-004, IR-002. W 97c7e1f7f7, R 8a9fe08437, X f3ae3460da. No base merge. Medium / High.
- Prior: API-REV-001 Fail 72.1%. This round: Fail 86.6%. New F-876-03 (AC-001), preliminary Design Impact. Code Reviewer for failure origin; recommend Solution Designer. No delivery or successful-test review.
- No new durable test edits. Reuse W probes corrected in API-REV-001 and IR-002 repository controls. API-03/04 actual packaged servers on Mac and hosted Linux, previous failures first, 2 additional long cases and ordered comparisons; 03b/04b now inspect the varied take only. Completed historical signed Update with missing ONNX, API-05/05a private server, API-06 Android with synthetic PCM into native test seam, API-07 at caller intersections.
- Updated investigation delta, execution report Cases, Acceptance-Criteria Proof, confidence and failure analysis, progress and case evidence. Real acoustic noise and founder device outside agreed evidence. AC-008 stays with Delivery.

### Prior Failure Resolution
|Failure|Previous|Current|Evidence|
|---|---|---|---|
|F-876-01|Design Impact|Resolved on Darwin, 7/7 former misses correct|API-03 REGRESSION 7 failed 0|
|F-876-02|Design Impact|Resolved on Linux, 6/6 former misses correct|API-04 REGRESSION 6 failed 0|


## API-REV-003 — independent chunks and physical scope, 17 Dec 2026

- CRR-005 code-review-report.md, Medium / High. No merge or release. Reviewed W e0304dedfc, X f3ae3460da, R d58bb5e560. No additional durable edits. Evidence files API-03/04/05/06/07a/07b and new API-08.log preflight, investigation delta, progress and execution report. Initial blocks also included in b118bfb158.
- Prior failure F-876-03: exact 50.815 s stimulus now matches both actual C-3 servers 544/544, 112/112 separated words, no repeated partial sentence. F-876-01/02 remain resolved on the original set. 67/67 per platform, including two short-pause durations. AC-001 long evidence provisional: Solution Designer found a distinct restarted-window repeat; SR-011 adds its own alignment and needs reviewed source. Do not equate exact script matches here with that future proof.
- Reused unchanged Update and zero-limit controls. Fresh signed installs, Android paired client, private address, noise/retry and both caller probes passed. No further independent SR-010 checks. Blocked checkpoint: Solution Designer arranging DEC-001 safe physical setup, no capture or installation yet. Resume per execution report. No result handoff at checkpoint.

### Resumption · CRR-006 / SR-011, 17 Dec 2026

- W 0342e097c2, R 58e69f0848, X f3ae3460da. No base merge or new durable test edits. Medium / High. Reused IMP-19 and IMP-21…23. CR-876-01 Low for documentation sync.
- API-03/04 full original matrix and targeted Mandarin diagnostic; new recipe sections under SR-011. Both exact restart and F-876-03 corrected (112 ordered words each, both platforms); all 19/19 controls on each empty. Initial supplementary Mandarin flag is isolated character variation in standalone readings; see execution report for offsets, independent reference and residual. No tuning. Unchanged Update, WebView and caller controls reused; API-05/07c checks both 16/48 kHz multi-window callers via the new signed runtime.
- Blocked at 89.4% pending API-08 only. Safety decision remains with Solution Designer and founder. No final result handoff at checkpoint. AC-008 stays with Delivery.

### Final disposition — API-REV-003

- **Pass 96.1%**, task_size=Medium, architectural_risk=High. API-08 Not Tested: installed both temporary packages on approved retry; Xiaomi restricted microphone permission to an on-device action. No grant by the end of other checks. Per the Solution Designer’s 19:28 CET decision, AC-003 physical portion is Accepted Unverified Risk (DEC-001 option b), founder to check upon first use after release. Neither test package, device tunnel, active service, temporary build nor scratch data remains. No owner app changes, recording or sound setting change.
- F-876-01/02 resolved and F-876-03 remains resolved on final candidate. SR-011 separate restart regression resolved. Mandarin differing isolated characters recorded under model accuracy. All changed intersections complete per execution report. No new durable test changes since API-REV-001. Request proportional Code Reviewer test review of the two W probes in that entry. No release performed. AC-008, CR-876-01 documentation sentence and READMEs remain Delivery work.
