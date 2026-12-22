# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / design ready | SR-007, SR-008, SR-009 | N/A | Fail | 9.6; 8 (categories 6, 11) | AR-001, AR-002 |
| ARCH-REV-002 | 2 / SR-010, the difference | SR-010 | Fail | Pass | 9.95; 9.5 (category 11) | AR-001, AR-002, AR-003 |

## Revision Entries

### ARCH-REV-001 — First review: one new folder pair, two endings without a note

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, SR-009
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: SR-007, SR-008, SR-009
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (`Design Impact`)
- What baseline was established: behavior basis confirmed; contract, spines, owners, interfaces and removals pass. Module graph built at `e19bc82c07`, without and with the planned imports; later rounds reuse it while the base stands. Evidence in `evidence/architecture-review-001/`.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (dependency graph), AR-002 (design walk)
- Material classification changes: none; Medium, High
- Score change and the findings behind it: first score, 9.6; category 6 at 8 by AR-001, category 11 at 8 by AR-002
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: FU-902-02, FU-902-03; three notes for implementation in the report's Residual Risks

### ARCH-REV-002 — Both findings resolved; the design passes

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, SR-010 answers ARCH-REV-001
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, AR-001, AR-002
- Relevant solution revision IDs: SR-010
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result: dependency graph, placement and design walk reviewed again; everything else carried, because base, requirements and UI are the same. Evidence in `evidence/architecture-review-002/`.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, Medium | Resolved | SR-010, DD-9 | Cycle check with the planned imports run again: 0 new pairs, exit 0; the 10 importers match the mapping; the bar imports only an icon package |
| AR-002 | Open, Medium | Resolved | SR-010, settle rule, step 4 | `note-table.mjs`: all 28 combinations have a row; prototype run again: 16 of 16, control as described |

- New or remaining finding IDs: AR-003 (Low, wording), to be fixed in passing
- Material classification changes: none; Medium, High
- Score change and the findings behind it: 9.6 to 9.95; category 6 from 8 to 10 (AR-001), category 11 from 8 to 9.5 (AR-002 resolved, AR-003 new)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: FU-902-01 to FU-902-03; real accounts only with the user
