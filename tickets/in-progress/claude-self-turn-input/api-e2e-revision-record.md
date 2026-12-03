# API/E2E Revision Record — autobyteus-695

### API-REV-001 — first validation (CRR-002)

- Trigger: code reviewer, Medium / High.
- Reused: IMP-09..12.
- Rerun: IMP-07's files and the typecheck.
- Added:
  - the live suite `claude-self-turn-input.e2e.test.ts` (STI-01..03);
  - two Grok live cases.
- Base comparisons: STI-03 and the Grok late case fail on base and pass on this build.
- Result: Pass, 94%.
- Follow-ups:
  - FU-001 (urgent, pre-existing lifecycle suite failure; sent to the Solution Designer);
  - FU-002 (one unexplained Grok order reversal; Grok usage exhausted).
- Recommended owner: code reviewer (proportional test-code review).
