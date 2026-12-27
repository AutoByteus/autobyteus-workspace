# Architecture Review Revision Record: autobyteus-784, parts B, C, D

The latest [design-review-report.md](design-review-report.md) is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / design complete | SR-001, SR-002 | N/A | Fail (`Design Impact`) | 9.1; category 11: 7 | AR-001 to AR-006 |
| ARCH-REV-002 | 2 / SR-003 | SR-003 | Fail | Pass | 9.9; categories 5 and 8: 9.5 | AR-001 to AR-006 resolved; AR-007, AR-008 new (`Low`) |

## Revision Entries

### ARCH-REV-001 — Baseline

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, `Architecture Design Complete`
- Triggering role, report path, and finding IDs: Solution Designer, `handoff.md`, none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- Baseline established: part B's rule holds for every runtime kind and for members of Teams and Orgs; one cell of its table goes (AR-005). Part C: the side menu loses its protection against crossed rows (AR-001, High), U03 contradicts the target (AR-002), unknown requests lose their name (AR-003), the shell's operations aren't listed (AR-004). Part D passes.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 to AR-006
- Material classification changes: none, `Medium` / `High` confirmed
- Score change: N/A
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: R-1 of the investigation notes

### ARCH-REV-002 — Pass after SR-003

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, SR-003
- Triggering role, report path, and finding IDs: Solution Designer, `solution-revision-record.md`, AR-001 to AR-006
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed: the six findings are resolved in the current documents; two `Low` findings are new

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003 | Design, "Part C: The Model Menu": entering the side menu clears the wait; DS-004; component test with rows A and B; AC-003 |
| AR-002 | Open, Medium | Resolved | SR-003 | Two U03 rows in "Changed Assertions"; the U03 row of the probe table; AC-003 with wheel and keyboard; the component test's number |
| AR-003 | Open, Medium | Resolved | SR-003 | "Shell helper": asked last, adds the name to `unanswered`, the closing check wants it empty; DS-005 |
| AR-004 | Open, Medium | Resolved | SR-003 | The table of requests and answers equals `evidence/probes/app-shell-requests.txt`, less the two update queries that a silent socket never triggers |
| AR-005 | Open, Medium | Resolved | SR-003 | "Life of a published run", row 2: none; the rule names both conditions |
| AR-006 | Open, Low | Resolved | SR-003 | DS-004 written; DS-002 and DS-003 name their nodes |

- New or remaining finding IDs: AR-007, AR-008 (`Low`)
- Material classification changes: none
- Score change: 9.1 to 9.9. Categories 1, 3, 7 and 11 to 10; category 5 to 9.5 (AR-008); category 8 to 9.5 (AR-007)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: R-1 of the investigation notes; U06's sign-in
