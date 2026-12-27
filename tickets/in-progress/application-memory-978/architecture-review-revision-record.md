# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record is the history.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: first complete package | SR-002, SR-003, SR-004 | N/A | Fail | 9.0; 7 (categories 1, 2, 11) | AR-001 to AR-007 |

## Revision Entries

### ARCH-REV-001 — first review of application memory in its own folder

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1; package from the Solution Designer, `data-contract.md` added during the round
- Triggering role, report path, and finding IDs: Solution Designer; none
- Relevant solution revision IDs: SR-002, SR-003, SR-004
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, `Design Impact`
- What baseline was established: the structure holds (homes, one rule, one migration with one capability, scope inside the queries, `memoryDir` no longer read). Open are two consumers that check paths against the one memory folder, two holes in the migration, and the dependency graph.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001, AR-002, AR-003, AR-004 (High); AR-005, AR-006 (Medium); AR-007 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: first score; 1: 7 (AR-002), 2: 7 (AR-003, AR-004, AR-007), 6: 8 (AR-005, AR-006), 11: 7 (AR-001), the others 10
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: no test was run; findings rest on reading the code. Module graph built at `0101ce414a` and reusable while the base is unchanged.
