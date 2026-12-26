# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / handoff of SR-002, replaced by SR-003 during the review | SR-003 | N/A | Fail | 9.0; 7 (categories 1, 3, 11) | AR-001 to AR-005 |
| ARCH-REV-002 | Round 2 / SR-004 | SR-004 | Fail | Fail | 9.5; 7 (categories 3, 11) | AR-001 to AR-006 |

## Revision Entries

### ARCH-REV-001 — First review of Configure switching existing conversations

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 1; the Solution Designer's handoff
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: `SR-003` (SR-002 was replaced before a result was handed off)
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail` (`Design Impact`, with one `Requirement Gap`)
- What baseline was established: owners, stored row, team path, interfaces, files, removal and dependencies hold against the code at `a7fef927d4` (86 modules, 61 pairs, one cyclic group of 80; the change adds none). What the design takes from autobyteus-97 was judged on that ticket's design at `0530e63095`, in review. Four situations of one agent conversation do not, and one consequence for an open chat needs the user's word.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| None | | | | |

- New or remaining finding IDs: AR-001 (High), AR-002 (High), AR-003 (Medium), AR-004 (High, `Requirement Gap`), AR-005 (Medium)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: first score, 9.0
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: autobyteus-97 can still change; read, not run; the lost-session line in AR-003 and the exact moment in AR-005 follow from the code

### ARCH-REV-002 — SR-004 answers round 1; two gaps left

- Canonical design review report: `tickets/in-progress/configure-switches-running-98/design-review-report.md`
- Review round and trigger: 2; SR-004 (`4f2b2c1bf3`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md` SR-004; AR-001 to AR-005
- Relevant solution revision IDs: `SR-004`
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result: four findings resolved, one narrowed, one new. The requirement changes stay inside the user's direction.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-004 | DS-002 keeps the binding open; DS-005.2 is one queue operation; `attachBinding` on a live run stores ATTACHED and appends no event |
| AR-002 | Open, High | Open, narrowed | SR-004 | Resolved for another runtime (`applyRuntimeSelection` undo). Another model of the same runtime leaves no pending switch: `continuationFor` |
| AR-003 | Open, Medium | Resolved | SR-004 | Row compared with `factsOf` before any stop, `from` from the same reading; `savePick` writes no row for the picked conversation |
| AR-004 | Open, High | Resolved for connected chats | SR-004, DEC-009 | `AgentChatModel.apply` answers `turn_ended` for `TURN_COMPLETED`; the connection stays. A page that never connected: AR-006 |
| AR-005 | Open, Medium | Resolved | SR-004 | Nothing is closed |

- New or remaining finding IDs: AR-002 (High, narrowed), AR-006 (High, new)
- Material classification changes: none; `Medium` / `High` confirmed
- Score change and the resolved or new findings behind it: 9.0 to 9.5. Category 1: 7 to 10 (AR-004); category 2: 8 to 10 (AR-003); category 3 stays 7 (AR-002); category 11 stays 7 (AR-001 and AR-005 resolved, AR-006 new)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: autobyteus-97 can still change; read, not run
