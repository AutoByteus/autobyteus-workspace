# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record holds the history.

## Revision Index
| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / Architecture Design Complete | SR-001 | N/A | Fail (Design Impact) | 9.5; 8 | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | 2 / the answer to ARCH-REV-001 | SR-002 | Fail | Pass | 9.9; 9.5 | AR-001 to AR-004 resolved; AR-005, AR-006 (`Low`) new |

## Revision Entries

### ARCH-REV-001: initial baseline
- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the design of SR-001 from `/solution_designer`
- Relevant solution revision IDs: SR-001
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- Baseline: direction, spines, ownership, interfaces, file mapping and removal pass. The skill half, untried before, was
  tried with the server's own classes and works (`evidence/architecture-review/skills-probe.txt`). Module graph of
  `5e77d09f71`: 62 two-way pairs, cyclic groups of 79 and 2 modules, `extensions` in none; it is reused while the base stays.

#### Prior Finding Resolution
None.

- New or remaining finding IDs: AR-001 (extensions join the import cycle), AR-002 (a missing kit source is silent),
  AR-003 (frozen contract, strict foreign parser), AR-004 (other readers of an agent's tools and skills); all Medium
- Material classification changes: none
- Score change: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: see Residual Risks in the report, first of all the typed text in the work journal

### ARCH-REV-002: SR-002 resolves the four findings
- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-002 from `/solution_designer`
- Relevant solution revision IDs: SR-002
- Prior authoritative decision: `Fail`, `Design Impact` (ARCH-REV-001)
- Current authoritative decision: `Pass`
- What changed in the review: the skill half was tried again in its new form (`skills-probe-sr002.txt`), the rule for
  telling the subscribers was tried (`publish-probe.txt`), and the module graph was repeated with further planned edges
  (`module-graph-round2.txt`).

#### Prior Finding Resolution
| Finding | Prior status | Current status | Verified in |
| --- | --- | --- | --- |
| AR-001 | Open, Medium | Resolved | The kit names folders, `S/skills` reads them; graph measured: groups 79 and 2, 62 pairs, `extensions` in none |
| AR-002 | Open, Medium | Resolved | "Where the kits come from on each host": both sources throw when not set, the standalone host names its empty kits, all `SkillService` instances ask one source; start order read in both hosts |
| AR-003 | Open, Medium | Resolved | "Who owns the form of a tool in contract 8": unknown fields ignored, a new keyword is a new version, a fixed fixture guards it; the list compared with the parser (rest: AR-006) |
| AR-004 | Open, Medium | Resolved | "Pages that show an agent's tools and skills": a decision for each reader; own search finds no other; the query is owner only |

- New or remaining finding IDs: AR-005 and AR-006, both `Low`, for implementation in passing
- Material classification changes: none (`Large`, `High`)
- Score change: overall 9.5 to 9.9; category 2 from 8 to 9.5, 6 and 8 from 8 to 10, 7 from 10 to 9.5
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: see Residual Risks in the report
