# Architecture Review Revision Record: extension-environment (autobyteus-94)

## Revision Index
| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, `Architecture Design Complete` | SR-001, SR-002 | N/A | Fail | 9.1; category 1: 7 | AR-001 to AR-005 |
| ARCH-REV-002 | Round 2, SR-003 | SR-003 | Fail | Pass | 9.95; category 1: 9.5 | AR-001 to AR-005 resolved; AR-006 new |

## Revision Entries

### ARCH-REV-001: the first review
- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, `Architecture Design Complete`
- Triggering role, report path, finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A. Current: `Fail` (`Requirement Gap` and `Design Impact`)
- Baseline: the data contract, the ownership of the rule and the import graph hold. Open are the Windows app's node, a name that is taken, the number of version reads, and one caller of the rule outside the plan.

#### Prior Finding Resolution
None

- New finding IDs: AR-001 (`High`), AR-002, AR-003, AR-004 (`Medium`), AR-005 (`Low`)
- Material classification changes: none (`Medium`, `High`)
- Score change: first score
- Recommended recipient: Solution Designer
- Remaining risks: see the report's Residual Risks

### ARCH-REV-002: the revision holds
- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, SR-003 (commit `86397f2d73`)
- Triggering role, report path, finding IDs: Solution Designer, `solution-handoff.md`, AR-001 to AR-005
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: `Fail` (ARCH-REV-001). Current: `Pass`
- Delta: UC-012 and its text, the word "user's desktop", one read of the host per request, the archive check, and one dependency row were reviewed as new design. The base is unchanged; the import graph was measured again with the new files.

#### Prior Finding Resolution
| Finding | Status | Checked in |
| --- | --- | --- |
| AR-001 | Resolved | `requirements-doc.md` UC-012, AC-010, AC-013, QR-001, DEC-007, DEC-008; `design-spec.md` contract table, cases, Web Text, walk; the picture. Its facts run: `desktop`, `userDesktop: null`, 0 reads, Install refused |
| AR-002 | Resolved | `design-spec.md` types, file, GraphQL, inventory with the glossary entry; no old name left in requirements or design; "user's desktop" is free in the sources |
| AR-003 | Resolved | DS-001, DS-002, DS-004, Ownership Map, the planned test. Run with a stand-in of 30 ms: three lists at once 1 read (before: 7 for one list); a failed read is tried again |
| AR-004 | Resolved | Inventory row for `check-archive.sh`; its planned calls run: no reason for the engine, `desktop` for GNOME |
| AR-005 | Resolved | Dependency row; the graph stays the same |

- New finding IDs: AR-006 (`Low`)
- Material classification changes: none (`Medium`, `High`)
- Score change: 9.1 to 9.95; categories 3, 5, 6 and 11 to 10, category 1 from 7 to 9.5
- Recommended recipient: Implementation Engineer; the Solution Designer is informed
- Remaining risks: see the report's Residual Risks
