# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record is the history.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: first complete package | SR-002, SR-003, SR-004 | N/A | Fail | 9.0; 7 (categories 1, 2, 11) | AR-001 to AR-007 |
| ARCH-REV-002 | Round 2: SR-005 after ARCH-REV-001 | SR-005 | Fail | Pass | 9.9; 9.5 (categories 6, 11) | AR-001 to AR-007 resolved; AR-008, AR-009 new (Low) |
| ARCH-REV-003 | Round 3: SR-008 after the code review failed (CRR-001) | SR-006, SR-007, SR-008 | Pass | Pass | 9.9; 9.5 (categories 1, 2, 11) | AR-008 resolved; AR-009 open; AR-010, AR-011 new (Low) |
| ARCH-REV-004 | Round 4: SR-009 after CRR-003 (API-07) | SR-009 | Pass | Pass | 9.95; 9.5 (category 9) | AR-009, AR-010, AR-011 resolved; AR-012 new (Low) |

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

### ARCH-REV-003 — the move also corrects the paths a run stores about itself

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3; revised package at `3477e9e52e`
- Triggering role, report path, and finding IDs: code reviewer, `code-review-report.md` (CRR-001), CR-001 and CR-002, through the Solution Designer
- Relevant solution revision IDs: SR-006, SR-007, SR-008
- Prior authoritative decision: Pass. It was wrong for runs with media: rounds 1 and 2 accepted "attachments are relative to the run folder" without tracing it
- Current authoritative decision: Pass
- What changed in the review result: D-9 and step 7 reviewed. Every file of a run folder was followed to its writer: no stored path is missing from the design's table. The rule that finds moved folders from disk holds, also after an interrupted attempt

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-008 | Open, Low | Resolved in the code | The built change | `compositions/application-memory-composition.ts:3,18-19`: the import is there, and an ID that cannot be parsed is an error |
| AR-009 | Open, Low | Open: corrected, then stale again | SR-008 | Checklist, point 3: "F-1 to F-12", now F-18; leftovers of D-8 |
| CR-001 (code review) | Open, High | Answered by the design; to be built | SR-008, D-9, step 7 | Report, Stored Paths and Design Walk |
| CR-002 (code review) | Open | In the Removal Plan; to be built | SR-008 | Four callers found, all in the file mapping |

- New or remaining finding IDs: AR-009, AR-010, AR-011 (all Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: 1: 10 to 9.5 (AR-010); 2: 10 to 9.5 (AR-011); 6: 9.5 to 10 (AR-008 resolved); 11: 9.5 (AR-009); the others 10
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: no test was run in this review; a real installation's move is not verified. Delivery takes `personal` at `097c173c09` or newer first.

### ARCH-REV-004 — what a conversation begun before the update is told

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 4; documents-only delta at `433d5ed64e`
- Triggering role, report path, and finding IDs: code reviewer, `code-review-report.md` (CRR-003), CR-003 and CR-004, from API-07, through the Solution Designer
- Relevant solution revision IDs: SR-009
- Prior authoritative decision: Pass. One walk of round 3 was wrong: a resumed Claude conversation is not told the new folders. I had checked what AutoByteus passes, not what the model receives
- Current authoritative decision: Pass
- What changed in the review result: the limit is stated per runtime and accepted by DEC-005. Each row of its table was compared with the evidence of the real program, the reasons with Anthropic's page

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open, Low | Resolved | IR-003 | Checklist says F-1 to F-18; the ended D-8 work is out of the file mapping, the sequence and Guidance |
| AR-010 | Open, Low | Resolved | IR-003, SR-009 | Requirements, "Accepted"; design, Risks and release notes: all runtimes and the consequence |
| AR-011 | Open, Low | Resolved | IR-003 | Step 7, "Memory Sync"; UC-009 |
| CR-003 (code review) | Open, High | Answered: accepted limit; documents and one test to do | SR-009, DEC-005 | Report, Review Decision and `MP-004` |
| CR-004 (code review) | Open, Low | In the file mapping; to do | SR-009 | `agent_tools.md`, `design/collaboration_model.md` |

- New or remaining finding IDs: AR-012 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: 1: 9.5 to 10 (AR-010); 2: 9.5 to 10 (AR-011); 11: 9.5 to 10 (AR-009); 9: 10 to 9.5 (AR-012); the others 10
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: no test was run in this review. Delivery takes `personal` at `097c173c09` or newer first.
