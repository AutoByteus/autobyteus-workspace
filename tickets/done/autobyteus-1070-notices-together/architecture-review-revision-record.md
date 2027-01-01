# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / Architecture Design Complete | SR-001 | N/A | Fail (Design Impact) | 9.7; 7 (Data Contract And Persisted Data) | AR-001, AR-002 |
| ARCH-REV-002 | 2 / Architecture Design Complete | SR-002 | Fail | Pass | 9.95; 9.5 (Use Cases And Behavior Basis) | AR-001, AR-002 resolved; AR-003 new |

## Revision Entries

### ARCH-REV-001 — The replay rule reorders records already stored in shown order

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, `Architecture Design Complete`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md`; none
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: baseline. The tag with `notices[]`, the removal of the notice-only form and native's stored order hold. The unchanged replay rule does not: it moves a notice behind the next message when both are stored in the same millisecond, which native's batch at a request boundary makes ordinary.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (Low)
- Material classification changes: none; `Medium`, `High`
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no real runtime has run with several notices; the external rate of AR-001 was measured with a fake backend only. Evidence: `evidence/arch-rev-001/`

### ARCH-REV-002 — Replay reorders only the records stored notice first

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, `Architecture Design Complete`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md`; AR-001, AR-002
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Fail`, `Design Impact`
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the Data Contract says how the reader tells the two stored orders apart, and the replay file is in the mapping.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-002 | Design: "Which Stored Order", mapping row of `raw-trace-to-historical-replay-events.ts`, walk, guidance. The condition is the one run in round 1: every case right, 11 of 11 tests of old shapes pass (`evidence/arch-rev-001/results.txt`, 4). Old external value confirmed in all 38 versions of the recorder in git |
| AR-002 | Open, Low | Resolved | SR-002 | The three files are listed as `Modify, comment only` |

- New or remaining finding IDs: AR-003 (Low)
- Material classification changes: none; `Medium`, `High`
- Score change and the resolved or new findings behind it: category 2 from 7 to 10 (AR-001), category 9 from 9.5 to 10 (AR-002), category 1 from 10 to 9.5 (AR-003); overall 9.7 to 9.95
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: no real runtime has run with several notices in one input (R-1, for API/E2E); the fixed-clock native probe has not been run against an implementation
