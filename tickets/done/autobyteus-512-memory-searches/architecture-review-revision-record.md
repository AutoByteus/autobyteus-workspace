# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: handoff of 2026-12-22 and the rename in `fa2f5b4ccc` | SR-003 | N/A | Fail (`Design Impact`) | 9.4; 8 (categories 2, 6, 11) | AR-001 to AR-005 |
| ARCH-REV-002 | Round 2: SR-004 at `c1a0d743b4` | SR-003, SR-004 | Fail | Pass | 10; 10 | None open |
| ARCH-REV-003 | Round 3: SR-005 at `9ea2d28123`, changed intended behavior | SR-005 | Pass | Pass | 9.95; 9.5 (category 9) | AR-006 |

## Revision Entries

### ARCH-REV-001 — Sound structure; rules of the semantic search missing

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, the Solution Designer's handoff, with its message that the parameter is now `memory_type`
- Triggering role, report path, and finding IDs: Solution Designer; `handoff-architecture-review.md`; none
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What baseline was established: ownership, boundaries, privacy, interfaces, placement and removal pass. The planned imports add no reciprocal folder pair and no file cycle.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001, AR-002, AR-003, AR-004 (`Medium`), AR-005 (`Low`)
- Material classification changes: none (`Medium` / `High`)
- Score change and the findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-002 — The semantic search's rules are stated and hold

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, SR-004 (`6db0bd3940`, `c1a0d743b4`)
- Triggering role, report path, and finding IDs: Solution Designer; `handoff-architecture-review.md` § Round 2; AR-001 to AR-005
- Relevant solution revision IDs: SR-003, SR-004
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result: all five findings are resolved. No new finding.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-004 | One text per state from covered and total sections. Checked against `readinessOf`, `progress` and `activeModelOnDisk`: `done` counts the items with a vector for their current text. The walk covers a partly built index and a failed model |
| AR-002 | Open | Resolved | SR-004 | Item ID is path and hash of the searchable text. Checked against `CollectionIndexingJob.sync`; my round 1 probe measured 1 of 41 for this kind of ID; the walk edits a document and handles equal sections |
| AR-003 | Open | Resolved | SR-004 | DS-002 states file name, heading-only sections, relevance per folder and the merge by similarity |
| AR-004 | Open | Resolved | SR-004 | `SemanticMemorySearch` masks headings; the edges are listed; AC-009 plants a key in a heading. The corrected imports add no reciprocal folder pair (exit 0) |
| AR-005 | Open | Resolved | SR-004 | Listed in the requirements doc and the investigation notes, and named in the design spec |

- New or remaining finding IDs: None
- Material classification changes: none (`Medium` / `High`)
- Score change and the findings behind it: categories 1, 2, 6 and 11 raised to 10 by the five resolutions; the others carried
- Recommended recipient: `/implementation_engineer`; `/solution_designer` for information
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-003 — Every agent's documents, each with its owner

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3, SR-005 (`9ea2d28123`), after Ryan changed the intended behavior
- Triggering role, report path, and finding IDs: Solution Designer; `handoff-architecture-review.md`; none
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Pass (ARCH-REV-002), which holds for the unchanged half
- Current authoritative decision: Pass
- What changed in the review result: the semantic half was reviewed again: approval, the `owner` rule, `MemoryOwners`, the listing of folders, the one collection, the new edge to the definition service and the removal of `asking-agent.ts`. The privacy verdict now rests on Ryan's approval of the wider reach, not on two folders.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 to AR-005 | Resolved | Resolved | SR-004, SR-005 | Coverage states, item identity by text, the matching rules and heading masking are still stated for the one collection |

- New or remaining finding IDs: AR-006 (`Low`)
- Material classification changes: none (`Medium` / `High`)
- Score change and the findings behind it: category 9 from 10 to 9.5 (AR-006)
- Recommended recipient: `/implementation_engineer`; `/solution_designer` for information
- Remaining risks or uncertainty: see Residual Risks in the report
