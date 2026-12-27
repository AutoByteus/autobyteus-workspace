# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record is the history.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: first complete package | SR-002, SR-003, SR-004 | N/A | Fail | 9.0; 7 (categories 1, 2, 11) | AR-001 to AR-007 |
| ARCH-REV-002 | Round 2: SR-005 after ARCH-REV-001 | SR-005 | Fail | Pass | 9.9; 9.5 (categories 6, 11) | AR-001 to AR-007 resolved; AR-008, AR-009 new (Low) |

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

### ARCH-REV-002 — all findings of round 1 resolved

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2; revised package at `759628aa90`
- Triggering role, report path, and finding IDs: Solution Designer; AR-001 to AR-007
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Fail
- Current authoritative decision: Pass
- What changed in the review result: the two missed consumers, the two holes in the migration and the dependency graph are settled

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-005 | `ContextFileLayout.memoryHomeDirOf` replaces the memory root at both callers (`context-file-read-service.ts:41`, `context-file-local-path-resolver.ts:146`); second search in Risks; test named |
| AR-002 | Open, High | Resolved | SR-005 | Rejected scenario limited to runs an application started; UC-013 added and walked; `planFor` accepts any home |
| AR-003 | Open, High | Resolved | SR-005, D-8 | The table of repeatable migrations compared with every registered class, inherited policies included: complete. Third writer is broken at the base: FU-002, Task autobyteus-982, rightly outside |
| AR-004 | Open, High | Resolved | SR-005 | Step 5: equal name only, run records of every home; F-11, F-12 |
| AR-005 | Open, Medium | Resolved | SR-005 | The scanner is given its folders; no edge from `memory-sync` to `agent-memory` |
| AR-006 | Open, Medium | Resolved | SR-005 | Full edge table; "Module Edge" column compared with the import graph: right, no new mutual pair. Binding order checked in both hosts |
| AR-007 | Open, Low | Resolved | SR-005 | `data-contract.md` 6 and 8; `record` agrees with `memory-search-models.ts:8` |

- New or remaining finding IDs: AR-008, AR-009 (Low)
- Material classification changes: none
- Score change and the findings behind it: 1: 7 to 10 (AR-002); 2: 7 to 10 (AR-003, AR-004, AR-007); 6: 8 to 9.5 (AR-005, AR-006 resolved, AR-008 new); 11: 7 to 9.5 (AR-001 resolved, AR-009 new); the others unchanged at 10
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: order of this ticket and Task autobyteus-982; a real installation's move is not verified. No test was run.
