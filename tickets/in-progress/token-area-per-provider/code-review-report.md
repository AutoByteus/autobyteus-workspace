# Code Review Report: token-area-per-provider (autobyteus-687)

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc: `requirements-doc.md` (REQ-003, REQ-004, REQ-008, AC-002); data contract `data-contract.md` (C-1, C-3, C-5, C-6)
- Design Spec / Solution Revision Record: `design-spec.md`, `solution-revision-record.md`; SR-022
- UI design: `/Users/normy/autobyteus_org/autobyteus-web-design`, commit `6d1adf32`, `tickets/done/token-area-687/` (A-2, A-5, A-6a, A-8)
- Design Review Report: `design-review-report.md`; ARCH-REV-003
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md`; IR-002
- Code Review Revision Record: `code-review-revision-record.md`; current ID `CRR-003`
- Current Review Round: 3; Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E round 1 failed, API-REV-001
- Prior Review Round Reviewed: 2 (CRR-002, `Pass`). Its full report: `git show cbac7983b4:tickets/in-progress/token-area-per-provider/code-review-report.md`
- Latest Authoritative Round: 3
- Coverage Investigation / Execution Report / API/E2E Revision Record: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`
- Delivery fields: `N/A`
- Failing Case: API-20, criterion AC-002. Findings API-F-001 and API-F-002
- Execution Mode: packaged app as an isolated instance, on data the released app 1.5.21-beta.3 wrote. Tested `cbac7983b4`, code `5932b76a2f`
- Failure Evidence: `evidence/api-e2e-round-1/API-20-6`, `7`, `8`, `9` and `API-20-part-without-price.txt`

### Reality Check (my own answer)

- Who and why: a person works with Antigravity's `gemini-3.8-flash-low`. He updates the app and goes on in the same conversation, because the work is not finished. He looks at the Token tab or at the month in Token Statistics
- It is not only this update: the same happens each time a later release adds the price of a model somebody already uses
- Coincidences: none. Scripted: only the agents' answers. Nothing was held or delayed
- Result: passes

## Routing Classification Review

- Task size `Large`, architectural risk `High`; both unchanged
- Selected route: `API/E2E Failure-Origin Review`

## Review Scope

- Reviewed: the path of a missing price from the call to the page: `token-usage-run-record-state`, `token-usage-analytics-contribution`, `usage-figures`, the aggregation of days, and on the page `RunUsageFigures`, `RunRuntimeModels`, `RuntimeModelUsageList`, `RuntimeModelUsageParts`, `UsageMoneyFigures`, `usageFormatting`
- Not reviewed again: everything else. API/E2E passed it

## Findings

### API-F-001: an amount for a part of the tokens stands as if it were the whole

- Origin confirmed. Severity `High`, category 1 (runtime correctness). `Local Fix`, implementation. How established: read, with the tester's screenshots API-20-6 and API-20-9
- Protects REQ-004 and UI design A-5: "a price for only a part: 'part has no price' under the amount"
- Cause: with one runtime model, `RuntimeModelUsageList.vue:71` leaves out `cost` when `namesOnly` is set, and the remark is a part of `cost`. The amount moves up into `UsageMoneyFigures`, the remark does not. In Run details, `RunRuntimeModels.vue:3` shows `RuntimeModelUsageParts` alone, which has a text only for `no_price` (line 40)
- The UI reference's components have the same gap. Its text states the rule, so this is not a missing design
- Required: where one runtime model is partly priced, say so under the amount. **How depends on API-F-002:** once the count is right, the amber line ("259K tokens have no price") already stands under the amount in the Token tab, the Team table and the row of Run details. The remark is then needed where the count is not known. So both belong in one change, after the decision

### API-F-002: tokens without a price are missing from the count

- Origin confirmed. Severity `High`, category 2 (data contract). `Design Impact`, Solution Designer. How established: reproduced with the real functions in a temporary test, removed again
- Protects REQ-003: "the tokens without a price stated as a count"
- Cause: C-5 defines `unpriced_tokens` as the tokens of rows with `price_status: no_price`. A row that is added up from priced and unpriced usage is `partly_priced` and counts as 0. The code (`usage-figures.ts:123`, and the page's own copy of the rule in `usageFormatting.ts:38`) follows the contract
- Reproduced, one runtime model, calls of 259,000 tokens:

| What | Without a price, really | Count shown |
| --- | --- | --- |
| Lead: one call without a price, then one with | 259,000 | 0 |
| Mate: one call without a price | 259,000 | 259,000 |
| Team total of the two | 518,000 | **0** |
| Token Statistics, day 1 | 518,000 | 518,000 |
| Token Statistics, day 2 | 0 | 0 |
| Token Statistics, both days | 518,000 | **0** |

- Two facts beyond the tester's report:
  1. **Token Statistics contradicts itself.** The count of a period can be smaller than that of one of its days. When the total is 0, `TokenUsageTrendChart.vue` also leaves out the column "Tokens without a price", which has the right numbers
  2. **A run's stored row does not hold the count.** The report says that the tokens could be counted from the stored records. That is true for the daily records, whose identity contains the price status (`costSignature`). It is not true for C-1: `addToRuntimeModelRow` adds all calls of a runtime model to one row and keeps only the status `mixed`. The daily records do not name the run. So the count of a run, a Team or an Org cannot be made from what is stored
- Decisions for the Solution Designer:
  1. The meaning of the count. REQ-003 and AC-002 ask for all tokens without a price, so C-5 has to change
  2. Where a run's count comes from. For example its own figure in the C-1 row, written by the fold. The table is new in this ticket and not released, so now it costs no second migration
  3. A call with a price for only some of its parts (`partial_price_missing`): which of its tokens count
  4. Earlier usage that M-1 copies as `partly_priced`: its count is not known. A-6a already says that "part has no price" stands without a number there; the amount above it and the totals need the same answer
- If each row carried its own count, the page could add it up and would not need its copy of the rule

## Review Gaps

Both could be found in source review, and I did not find them:

- **API-F-001:** I passed "Behavior-defining supplements" after comparing the texts and rules. A-5 has two rules in one paragraph, "one row has no numbers" and "part has no price under the amount". I did not check them together
- **API-F-002:** I checked the code against C-5, not C-5 against REQ-003. The existing test "a row whose calls had a price only in part" does not check the count either

The scores of CRR-002 for categories 1 and 2 no longer hold. They are scored again in the next source review.

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Design Impact` for the package, because of API-F-002. API-F-001 is a `Local Fix` that waits for the same decision

## Recommended Recipient

- `/solution_designer`. After the decision: implementation of both findings, source review, then API/E2E (API-15, API-16 and API-20 again)

## Residual Risks

- Live suites with paid models or real programs were not run; they need the founder's approval
- AC-013, the founder's own check, should wait for both corrections

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass`
- Score: not scored in this round
- Failure Origin: API-F-001 implementation defect and earlier review gap; API-F-002 data contract, with a gap in both reviews
- Recommended Recipient: `/solution_designer`
