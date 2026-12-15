# API/E2E revision record — autobyteus-771

| Revision | Trigger | Upstream | Prior | Result |
|---|---|---|---|---|
| API-REV-001 | code_reviewer, code-review-report.md CRR-002, round 1 | SR-017 / ARCH-REV-008 / IR-002 | N/A | Fail 53.6% |
| API-REV-002 | code_reviewer, code-review-report.md CRR-004, round 2 | SR-017 / ARCH-REV-008 / IR-003 | Fail 53.6% | Fail 53.6% |
| API-REV-003 | code_reviewer, code-review-report.md CRR-006, round 3 | SR-017 / ARCH-REV-008 / IR-004 | Fail 53.6% | Fail 72.1% |
| API-REV-004 | code_reviewer CRR-008 and integrated CRR-009, round 4 | SR-018…020 / ARCH-REV-010…011 / IR-005…006 | Fail 72.1% | Fail 72.9% |
| API-REV-005 | code_reviewer CRR-013, round 5 | SR-021…024 / DEC-025…026 / IR-007…009 | Fail 72.9% | Fail 75.0% |

### API-REV-001 — remote partial-choice refusal

Baseline after review. API-00 reused scoped checks; 9fbb7e300a AGY/MR update, API-01 immediate local start pass. 299af28221 paired Team tests; API-02C collection only. API-02P/T narrowed to source with in-memory transport under host load; both reproduce F-771-01 (DEC-021). Commands, evidence and durable paths in api-e2e-execution-coverage-report.md Cases and F-771-01; plan and inventories in api-e2e-coverage-investigation.md. Prior failure resolution: none.

Preliminary implementation defect for implementation_engineer after focused failure-origin review by code_reviewer. Recheck F-771-01 first, then stale rewrites before broader execution; API-01 remainder, actual API-02, API-03…09 carried as detailed in Cases. No approval or release inferred.

### API-REV-002 — startup before the router budget

- Trigger: code_reviewer CRR-004 targeted Pass after CRR-003 → IR-003 (cddaee5128, evidence 685bfede4c); SR-017 / ARCH-REV-008, Large / High. Prior Fail 53.6% → **Fail 53.6%**.
- Prior failure F-771-01 / CR-006 implementation defect: source-level resolution by API-02P (inspection moved before formatting) and API-02T via IMP-15/16. Paired client proof remains due.
- API-00/01 scoped reuse. API-02C updated stale peer expectations and MR-05 reset (ed9cd7b0b0, collection only). API-03D added durable router deadline test (1e944ab0cf), API-03W reproduced on wall clock. New F-771-02: no stored fallback by card close during slow router activation, AR-002. Preliminary implementation defect; code_reviewer to review origin, implementation_engineer recommended.
- Updated coverage investigation round 2, execution report current Cases / Acceptance-Criteria Proof and progress. Next: deadline regression, current built pair and remaining cases per report. No release or environment exemption.

### API-REV-003 — missing demo operation coverage

- Trigger: code_reviewer CRR-006 targeted Pass after CRR-005 → IR-004 cb7ab28b17 (handoff b97312175c); SR-017, Large / High. Prior Fail 53.6% → **Fail 72.1%**, before SR-018 integration.
- F-771-02 resolved (IMP-18/19 exact reruns; UL-14 and UL-21 real timers); F-771-01 confirmed resolved on actual pair. Server and harness changes 4c1511359c, 07fe685fc5, 7c71d5b44f, 4241b4e0ff. All MR cases across runs after fake discovery/billing fix; RC-771A…G and stale selections, UL-01…15/17…21 incl 6 real delegated failures and app proposal-only, ULP-01/02, 12 selected TFC, MCP schema. Web e5b09e0a9b: scripts prepared, syntax + IDs only.
- New F-771-03 API-08/08D: five uncovered demo operations, independently isolated to reviewed change. Preliminary implementation defect; code_reviewer to review origin, implementation_engineer recommended. See Cases, Acceptance-Criteria Proof and API-08-demo.log. Broader validation Required; rest carried there. New SR-018 app integration V26…30, V14 and V19 to be validated at the merge boundary after review; no result for that revision.

### API-REV-004 — journal learning before consent

- Trigger: CRR-008 IR-005 cd1ba29615 (f5f6300786) and CRR-009 IR-006 6ef24ec75f (9be06f04c3). Large / High. Prior Fail 72.1% → **Fail 72.9%**. F-771-03 resolved, IMP-21…23 and IMP-29; F-771-01/02 previously confirmed.
- a93a594f1e: integrated UL-19, standalone, MR-08, UL-22 and live UL-23. 73fe9cd0d6: corrected AGY stream and client probes prepared. UL-16 live pre-merge, burst, integrated application agent/Team, standalone, W18 and focused gates passed.
- New F-771-04 API-04K UL-23 V32 DEC-024: live router twice wrote a journal lesson before consent; next-request read also unproven. Preliminary implementation defect; focused failure-origin review by code_reviewer, recommended implementation_engineer. See execution report API-REV-004, evidence/API-04-knowledge.log and updated investigation. Broader validation Required, partial; recheck first, then integrated peers, clients, notices on separately reviewed source, fresh-start and isolated app per report.

### API-REV-005 — missing knowledge read before proposal

- Trigger: CRR-013 IR-009 f301806af8 (handoff 8ace3aeaae), Large / High. Fail 72.9% → **Fail 75.0%**. CR-009 resolved. CR-010 / F-771-04 consent step superseded by DEC-026; search, write and tell passed.
- Instruction-based UL-23 V32 on three fresh live nodes: no read on any completed reader turn. New F-771-05, preliminary instruction defect; request focused origin review by code_reviewer then wording correction by implementation_engineer. Repeat all three after fix.
- 71cde03130 and 36e60b64e1 update UL-23 and add V33–36 coverage. UL-16, UL-20/24, UL-03/14, targeted diagnostics and catalog passed. Evidence API-04K5-live.log, API-05-notices.log. Broader validation Required, partial. Next cases and risks in execution report API-REV-005.

### API-REV-006 — focused checkpoint, cumulative validation open

CRR-015 IR-010 7f129d6645 (handoff 51d2a7b902) after CRR-014, Large / High, SR-024 DEC-026. Prior API-REV-005 Fail 75%. F-771-05 / CR-011 now resolved: three fresh V32 trials, all three first-tool reads before proposal; UL-16 no-file auto/manual passed. Unchanged durable test 36e60b64e1, scoped rebuild and receipts in evidence/API-04K6-read-first.log. Interim 78.6% cumulative; not a new final result or a successful-test review request. Broader Required. Repeat the four live cases on any later prompt/request revision; integrated work per report remains.

### API-REV-007 — discovery and autonomous cold learning

CRR-016/017/018 IR-011…013 through 3792f515e5 (handoff 8aa3400180), Large / High. API-REV-006 interim 78.6% → **Fail 78.6%**. Timing, recovery, app, direct paired budgets, peer memory, browser card and V32 lesson passed. Live F-771-06: no cold research/write and 2 missing selected-runtime reads (l81 and k83). Evidence API-04K7-discovery.log, controls API-04K7-live.log and API-03R7-discovery.log, complete case list and deferrals in execution report. Tests 72ad5186c1, f8d1e617a7. Broader validation Required, partial. Request focused failure-origin review by code_reviewer; preliminary instruction implementation, recommend implementation_engineer, repeat three fresh trials and cold switch after correction. Not a request for passing-test review.

### API-REV-008 — Sonnet-only decision and cold regression

Large / High CRR-020 IR-014 031f78f898 handoff a44a295ad7. Prior API-REV-007 Fail 78.6% → **Fail 80.7%**. DEC-033 supersedes Haiku findings as acceptance evidence. On Claude Sonnet 5.5 alone, CR-013 focused settings verified, but CR-012 behaviour recurs as F-771-07: UL-16 and UL-31 both omit search on empty knowledge. Explicit V32 teaching/reading passed 3/3. API-04S8-sonnet.log is decisive; API-04K8-discovery.log supplemental only. API-02R8-peers.log and API-07R8-clients.log passed. Tests f63a3872b3. Broader Required, partial. Request focused failure-origin review by code_reviewer, recommend implementation_engineer instruction fix. Recheck both and three fresh readers after correction; remaining work in execution report. No successful-test review yet.

### API-REV-009 — Sonnet recovery, delegation cancellation

Large / High CRR-022 IR-015 6f565ebc55, ccf1672dbb. Prior Fail 80.7% → **Fail 77.1%**. F-771-07 cold study restored, immediate search and lesson before proposal on all cold runs; V32 three fresh trials, UL-31, UL-16 with manual accepted. See API-04S9-sonnet.log and report for two diagnostic failures and literal order caveat. Test b11b915cde. New F-771-08: MR-09 first valid request after a crash inherited instead of routing, reproduced alone with trace (API-01R9-recovery.log). Broader Required, partial. Request focused failure-origin review by code_reviewer, recommend implementation_engineer; recheck restoration then outstanding list in report. No successful-test review yet.

### API-REV-010 — restoration fixed; autonomous save missed

Large / High CRR-024 IR-016 69e2f9795e handoff e46cee8bc0. Prior Fail 77.1% → **Fail 83.6%**. F-771-08 resolved MR-09 solo and after MR-02, UL-27/28/29/32 and RC-03/39/40/41 passed. Tests ae376f2ba8. API-04R10-sonnet.log: qualifying ls16 successful search and use but no write before proposal; separate Team qs16 passed. F-771-09, preliminary Design Impact DEC-027 per CRR-021/022. Request focused failure-origin review by code_reviewer, recommend solution_designer after review. Broader Required, partial. Cases, proof and next-round list in execution report. No successful-test review yet.

### API-REV-011 — cold recovery, skills and integrated validation

Large / High, CRR-026…028, IR-017…019 / SR-033…034a, DEC-033…035. Prior API-REV-010 Fail 83.6% → **Pass 95.7%** (repository 92.1%, broader Required and completed). F-771-09 cleared with unchanged checkCold at IR-017. After skill split, IR-019 clean rebuild, native UL-03, both live cold cases and all three V32 trials passed on Sonnet 5.5. API-04R11-final.log ls19 and qs19, API-04R11-study.log k191…3. Skill access observational per DEC-035; real skill at index zero on qs19, knowledge miss at one. Both cold saves preceded discovery. Latest validation commits fb78d01af3 and 2f0f3f736f. Continuation, delegated roots, applications, browser replay, isolated desktop action and gates passed. See API-REV-011 in execution report for the proof, cases, remaining limits and cumulative 15 paths. Request proportional test-code review by code_reviewer, not delivery. No merge or release.
