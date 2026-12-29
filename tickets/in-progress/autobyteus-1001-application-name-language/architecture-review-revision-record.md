# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, first review | SR-001 | N/A | Fail (Design Impact) | 9.5; 7 (category 11) | AR-001 to AR-004 |
| ARCH-REV-002 | Round 2, SR-002 | SR-002 | Fail (Design Impact) | Fail (Design Impact) | 9.8; 8 (category 11) | AR-005; AR-001 to AR-004 resolved |
| ARCH-REV-003 | Round 3, SR-003 | SR-003 | Fail (Design Impact) | Pass | 10; 10 | AR-005 resolved |

## Revision Entries

### ARCH-REV-001 — First review: contract, names and imports hold; the list's load rule, two orders and the published records are open

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff.md`; none
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: at `4366bc76a9`, the data contract, the shown name in the store with `manifestName` for the page, and resolving recorded names by application id hold. The planned imports make no new cycle.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002, AR-003 (Medium), AR-004 (Low)
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: that a switch does not load an open page again is read in the code, not run (AC-004)

### ARCH-REV-002 — Round 1's findings are resolved; the new load rule does not read again after a failure

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-002 at `cb7e231503`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff.md`; AR-001 to AR-004
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Fail`, `Design Impact` (ARCH-REV-001)
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review: the two reads of DS-003, two list orders, the store's records and the glossary were checked again in the documents; the load rule was run, a failed read included.

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | DS-003, mapping, walks, AC-012; both list-load probes and the host's 10 tests pass with the rule |
| AR-002 | Open, Medium | Resolved | DS-002, the mapping rows of the vault tab and the groups, AC-003 |
| AR-003 | Open, Medium | Resolved | Ownership Boundaries, Dependency Rules, Risks |
| AR-004 | Open, Low | Resolved | Mapping, documents row |

- New or remaining finding IDs: AR-005 (Medium), new in SR-002
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: 9.5 to 9.8; category 4 from 8 to 10 (AR-003), 5 from 9.5 to 10 (AR-004), 11 from 7 to 8 (AR-001 and AR-002 resolved, AR-005 new)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: how often a first read fails was not measured; that a switch does not load an open page again is read in the code, not run (AC-004)

### ARCH-REV-003 — The load rule reads again after a failure; the design passes

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, SR-003 at `66bd842686`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff.md`; AR-005
- Relevant solution revision IDs: `SR-003`
- Prior authoritative decision: `Fail`, `Design Impact` (ARCH-REV-002)
- Current authoritative decision: `Pass`
- What changed in the review: only the load rule and the texts that name it; all else is carried from round 2, with the source and the base unchanged.

#### Prior Finding Resolution

| Finding | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-005 | Open, Medium | Resolved | DS-003, walk, mapping, AC-012, `probes/list-load-rule.diff.txt`; 50 of 50 tests in `components/applications/fullMode` with the rule applied, the three probes included |

- New or remaining finding IDs: none
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: 9.8 to 10; category 11 from 8 to 10 (AR-005)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: that a switch does not load an open page again is read in the code, not run (AC-004)
