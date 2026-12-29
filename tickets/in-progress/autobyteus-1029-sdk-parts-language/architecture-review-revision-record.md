# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / initial package | SR-001 | N/A | Fail | 9.6; 8 | AR-001, AR-002, AR-003 |

## Revision Entries

### ARCH-REV-001 — The SDK's own error sentences and the reading position

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, initial package, commit `ec41497703`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, none
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What baseline was established: the direction holds (facts in the model, one table per part, `language`, `setTexts`, redraw in place). Missing: words the SDK writes outside the chat's files, and the reading position when texts above change length.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Medium), AR-003 (Low)
- Material classification changes: none (`Medium` / `High`)
- Score change: first score
- Recommended recipient: `/solution_designer`, `Design Impact`
- Remaining risks or uncertainty: see "Residual Risks And Suggestions" in the report
