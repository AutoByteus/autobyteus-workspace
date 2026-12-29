# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / initial package | SR-001 | N/A | Fail | 9.6; 8 | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2 / SR-002 | SR-002 | Fail | Pass | 10.0; 10 | AR-001, AR-002, AR-003 (resolved) |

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

### ARCH-REV-002 — All three findings resolved

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-002, commit `f5ecf29a01`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, AR-001 to AR-003
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the SDK's own failures are marked where they are made and worded by the chat; the first visible entry is held on a switch; `Outcome` has its own list in `conversation-actions.ts`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, Medium | Resolved | SR-002 | Failure table compared with every error the three client files make; server code read: a code does not say who wrote the sentence |
| AR-002 | Open, Medium | Resolved | SR-002 | Planned holding run in Chrome: 0 px in place of 280 px |
| AR-003 | Open, Low | Resolved | SR-002 | Planned import graph parsed: no cycle |

- New or remaining finding IDs: none
- Material classification changes: none (`Medium` / `High`)
- Score change: 9.6 to 10.0; categories 1 and 11 from 8, category 6 from 9.5
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: see "Residual Risks And Suggestions" in the report
