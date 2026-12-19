# Implementation Revision Record — autobyteus-880

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
|---|---|---|---|---|---|
| IR-001 | Architecture Reviewer, [design-review-report.md](design-review-report.md), round 3 | N/A | Initial Baseline | SR-001…005; ARCH-REV-001…003; CRR, API-REV, DR: N/A | Ready for Code Review |
| IR-002 | Code Reviewer, [code-review-report.md](code-review-report.md), round 1 Full Review | CR-001, CR-002 | Local Fix | SR-001…006; ARCH-REV-003; CRR-001; API-REV, DR: N/A | Ready for delta review |

## Revision Entries

### IR-001 — Accept shrinking compactions and refresh every active meter projection

- Trigger: ARCH-REV-003 Pass on SR-005, approved requirements SR-004. Initial Baseline; prior result and triggering findings N/A. No downstream revision. Current result: implementation complete, **Large / High** confirmed; independent source review next.
- Reason: both supplied probes reproduced lost progress and one missing projection. Establish the initial implementation of REQ-001…008, UC-001…008 (preserve UC-003/005), D-1…6.
- Delta from `16a4ea661c`: `d042e86f25` native validator, failure decision, log and tests; `9610024d69` and `6303f7e435` strict DTOs and builds; `1dc73d4b83` server observation, fold, Prisma, GraphQL and tests; `5921a2f815` web projections, reconnect, panel, generated output and specs; `391f5440c9` extended history regression and web docs.
- Checks: [implementation-handoff.md](implementation-handoff.md) IMP-01 pre-fix failures → IMP-06 corrected; focused native, contract, server and web checks, rendered preview, both typechecks, codegen and project gates passed. IMP-16 shows the reviewed enum edge only. Receipts through IMP-14 at `0b194aa6fe`, remaining gates with this record.
- Limitations: R-001, U-001, real refresh timing, operational restart, live stream and platform coverage as in handoff. Not API/E2E or delivery sign-off. No live or paid testing.

### IR-002 — Bring upgrade fixtures up to the current schema and correct the planning text

- Trigger: Code Reviewer [CRR-001](code-review-revision-record.md), round 1, [report](code-review-report.md), CR-001/002. Prior authoritative result: Fail / Local Fix on IR-001. Current result: both local corrections implemented; **Large / High** retained, Code Review next. Related SR-001…006, ARCH-REV-003, CRR-001; API-REV and DR N/A.
- Why: the current client needs the new column when it imports historical data. Three fixture lists stopped at the previous migration, unlike production startup. The native guide still implied some summaries had a target limit.
- Delta `631b7989f7`: AC-010 / REQ-008, add the latest token DDL to both token-usage-run-records-v1 specs and tests/helpers/org-family-migration-fixtures.ts. Correct the Test Impact Plan. AC-001 / REQ-001, clarify no_recent planning in autobyteus-ts/docs/agent_memory_design.md. No production, migration SQL, UI or assertion changes. SR-006 is delivery only.
- Validation: [IMP-17](evidence/IMP-17-migrations.txt) all 15 CR-002 cases passed. Combined per-migration results after building the SDK and rerunning four unloaded files: 709 passed, 7 failures exactly matching F-003. [IMP-18](evidence/IMP-18-catalog-docs.txt) catalog, diff check and docs against validator passed. Reuse unchanged IR-001 results.
- Remaining limits: F-003 already referred by Solution Designer; running-app and operational coverage still for API/E2E. No paid, live or release actions.
