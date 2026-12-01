# Requirements Document

## Document Status

- Status: `Draft`
- Package identifier: `token-area-per-provider`
- Request / ticket: Project Task `autobyteus-687` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-01
- Approval state: Not yet approved. The audit is reported to the founder first (Task comment, 2026-12-01: "puts the list to the founder before the fixes are sized").

## Status Of This Draft

- 2026-12-01: audit complete (`audit-report.md`, P-01–P-19, R-1–R-4) and put to the founder with decisions DEC-001–DEC-007 (below). Requirements are written once he answers.

## Decisions Put To The Founder (2026-12-01)

| ID | Question | Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | What is one "provider" row? | Runtime + model (each has its own price list and billing) | Solution Designer, shown to founder | Proposed |
| DEC-002 | How the top cards look for a mixed run | Totals on the cards; a "By provider" table below (mock-up `mockups/per-provider-meter.png`) | Needs user | Open |
| DEC-003 | Row order | Order of first use in the run | Needs user | Open |
| DEC-004 | One cost total | Yes: all prices are USD; total of priced rows, with "N tokens have no price" | Needs user | Open |
| DEC-005 | Subscription runs (Claude login, ChatGPT login) | Show tokens and the API-price figure marked "not billed", kept out of the billed total | Needs user | Open |
| DEC-006 | New stored data per run and provider (additive; no existing row changed; old runs show one "before the split" row) | Approve, no backfill | Needs user (stored data) | Open |
| DEC-007 | Statistics period meaning (FU-001) | Usage observed in the period | Needs user | Open |
