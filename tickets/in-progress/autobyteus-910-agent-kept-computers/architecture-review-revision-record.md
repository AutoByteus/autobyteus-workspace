# Architecture Review Revision Record — autobyteus-910-agent-kept-computers

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Medium / High) | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.6; categories 1, 11 = 8 | AR-001 to AR-003 |
| ARCH-REV-002 | Round 2: SR-003, answers ARCH-REV-001 | SR-003 | Fail | Fail (Design Impact) | 9.8; category 11 = 8 | AR-001 to AR-003 resolved; AR-004 new |
| ARCH-REV-003 | Round 3: SR-004, answers ARCH-REV-002 | SR-004 | Fail | Pass | 9.95; category 7 = 9.5 | AR-004 resolved; AR-005 new (Low) |
| ARCH-REV-004 | Round 4: DS-005 added after the pass (SR-008) | SR-008 | Pass | Fail (Design Impact), DS-005 only | 9.6; categories 1, 11 = 8 | AR-005 resolved in code; AR-006, AR-007 new |

## Revision Entries

### ARCH-REV-001 — Agents stop computers and create ones that stay

- Canonical design review report: `tickets/in-progress/autobyteus-910-agent-kept-computers/design-review-report.md`
- Review round and trigger: round 1. SR-002 @ `9b5ded58ba`, `handoff-design.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A.
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed: first review. The ordering of stop against command, the matching of folder names and the module graph hold.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium, category 1), AR-002 (Medium, category 11), AR-003 (Low, category 7).
- Material classification changes: none (Medium / High).
- Score change: N/A.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: nothing was run on a Computer Engine; AC-001 needs its real run.

### ARCH-REV-002 — What the agent is told when the user deletes

- Canonical design review report: `tickets/in-progress/autobyteus-910-agent-kept-computers/design-review-report.md`
- Review round and trigger: round 2. SR-003 @ `8495307189`, `handoff-design.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; `design-review-report.md` of ARCH-REV-001; AR-001 to AR-003.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Fail
- What changed: the three findings are resolved. The rule "present or gone", new in SR-003, misreads a computer that is being deleted.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-001 | Open | Resolved | REQ-005, UC-008, AC-006, DS-001 table, `takeBack` |
| AR-002 | Open | Resolved | design spec, Texts and Folders |
| AR-003 | Open | Resolved | design spec, DS-001 and Interface table |

- New or remaining finding IDs: AR-004 (Medium, category 11).
- Material classification changes: none (Medium / High).
- Score change: 9.6 to 9.8. Category 1: 8 to 10. Category 7: 9.5 to 10. Category 11 stays 8: AR-002 resolved, AR-004 new.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: nothing was run on a Computer Engine; AC-001 needs its real run.

### ARCH-REV-003 — A computer being deleted counts as gone

- Canonical design review report: `tickets/in-progress/autobyteus-910-agent-kept-computers/design-review-report.md`
- Review round and trigger: round 3. SR-004 @ `877c1bee45`, `handoff-design.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; `design-review-report.md` of ARCH-REV-002; AR-004.
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed: one read, `KeptComputers.current(id)`, treats `removing` as gone for every answer after a wait.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-004 | Open | Resolved | design spec, DS-001, DS-002, test notes; `computer-kept.ts` `delete` |

- New or remaining finding IDs: AR-005 (Low, category 7), to fix in implementation.
- Material classification changes: none (Medium / High).
- Score change: 9.8 to 9.95. Category 11: 8 to 10. Category 7: 10 to 9.5.
- Recommended recipient: `/implementation_engineer`.
- Remaining risks or uncertainty: nothing was run on a Computer Engine; AC-001 needs its real run.

### ARCH-REV-004 — A phone and the Key Vault's GraphQL operations

- Canonical design review report: `tickets/in-progress/autobyteus-910-agent-kept-computers/design-review-report.md`
- Review round and trigger: round 4, DS-005 only. SR-008 @ `f59157d6a0`, `handoff-design.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; N/A (new scope: UC-012, REQ-009, AC-014, DEC-014).
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: Pass (ARCH-REV-003)
- Current authoritative decision: Fail for DS-005. What ARCH-REV-003 passed stands.
- What changed: thirteen GraphQL operations get the owner check. The Skills operations that remove the same tokens are missing, and REQ-009's "uses" says more than DEC-014 decided.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-005 | Open (Low) | Resolved in the code | `computer-kept.ts`: `remaining` |

- New or remaining finding IDs: AR-006 (Medium, category 11), AR-007 (Medium, category 1).
- Material classification changes: none (Medium / High).
- Score change: 9.95 to 9.6. Category 1: 10 to 8. Category 7: 9.5 to 10. Category 11: 10 to 8.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: no request was sent to a node; most of the thirteen are read from the code only.
