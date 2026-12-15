# API/E2E revision record · autobyteus-118
| ID | Trigger | Upstream | Prior | Current |
|---|---|---|---|---|
| API-REV-001 | Code reviewer, code-review-report.md, Round 21 | SR-001–003, ARCH-REV-001/002, IR-001/002, CRR-001 | N/A | Fail 80.83% |
| API-REV-002 | Code reviewer, code-review-report.md, failure origin | CRR-002 | Fail 80.83% | Pass 96.67% |

## API-REV-001 — scripted gates and base comparison
2026-12-15 · Initial validation of 890ff292bb. No previous failure or merge. API-01–08 cover ownership, exact types and emit, behavior, records, type baselines, build, graph, web guards and scripted E2E. No durable changes. Added API-09 after API-06 failed AC-004; isolated archive of 95ab764bdb with the same scripted CLI reproduces S1 and U3. Both stories stop early. Preliminary stale contract fixture; code reviewer to classify origin and scope. No other failures or blocked checks.

Canonical records: api-e2e-coverage-investigation.md (plan and control), api-e2e-execution-coverage-report.md (Cases, Acceptance-Criteria Proof, scores, outcome), api-e2e-test-progress.md and evidence/API-*.

## API-REV-002 — failure-origin disposition
2026-12-15 · CRR-002 at 7bc566a526. Rechecked API-06 and API-09 against E7, the unchanged gate and the original receipts. Prior failure resolution: suspected stale fixture confirmed pre-existing and unrelated, urgent FU-001. Both observations remain Fail outside scope. AC-004 proven by API-02/07 and its explicit gate allowance. No product, environment, test or command changes, no merge and no rerun. Reused API-01–09 from 3863e51ed7.

Updated investigation disposition, report Cases, Acceptance-Criteria Proof, scores and result. No unresolved in-scope failures. FU-001 still limits downstream story coverage. Delivery next; no release.
