# Architecture Review Revision Record — autobyteus-910-agent-kept-computers

> Note by the Solution Designer, at the reviewer's request, 2026-12-22: DS-005 has left this ticket on Ryan's word (SR-011, DEC-014) and must not be built here. The valid review for autobyteus-910 is **ARCH-REV-003**; ARCH-REV-004 and ARCH-REV-005 cover only DS-005 and belong to FU-910-06.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Medium / High) | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.6; categories 1, 11 = 8 | AR-001 to AR-003 |
| ARCH-REV-002 | Round 2: SR-003, answers ARCH-REV-001 | SR-003 | Fail | Fail (Design Impact) | 9.8; category 11 = 8 | AR-001 to AR-003 resolved; AR-004 new |
| ARCH-REV-003 | Round 3: SR-004, answers ARCH-REV-002 | SR-004 | Fail | Pass | 9.95; category 7 = 9.5 | AR-004 resolved; AR-005 new (Low) |
| ARCH-REV-004 | Round 4: DS-005 added after the pass (SR-008) | SR-008 | Pass | Fail (Design Impact), DS-005 only | 9.6; categories 1, 11 = 8 | AR-005 resolved in code; AR-006, AR-007 new |
| ARCH-REV-005 | Round 5, DS-005 only: SR-009 and SR-010, answer ARCH-REV-004 and a second probe | SR-009, SR-010 | Fail (DS-005 only) | Pass | 9.95; category 1 = 9.5 | AR-006, AR-007 resolved; AR-008 new (Low) |
| ARCH-REV-006 | Round 6, DS-006 only: SR-013, answers CR-002 | SR-011 to SR-013 | Pass (ARCH-REV-003, valid for this ticket) | Pass | 9.95; category 1 = 9.5 | AR-006 to AR-008 left with DS-005; AR-009 new (Low) |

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

### ARCH-REV-005 — Only the owner decides where a saved key is sent

- Canonical design review report: `tickets/in-progress/autobyteus-910-agent-kept-computers/design-review-report.md`
- Review round and trigger: round 5, DS-005 only. SR-010 @ `07674a5a8a`, `handoff-design.md`. SR-009 @ `1fe9c38844` got no result of its own: `/solution_designer` asked to wait for SR-010.
- Triggering role, report path, and finding IDs: `/solution_designer`; `design-review-report.md` of ARCH-REV-004; AR-006, AR-007.
- Relevant solution revision IDs: SR-009, SR-010
- Prior authoritative decision: Fail for DS-005 (ARCH-REV-004)
- Current authoritative decision: Pass
- What changed: fourteen operations joined the list (twenty-seven in six resolvers): sources, server settings, Gemini setup, Memory Sync. Round 4 had wrongly called leaving out the server settings right.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-006 | Open | Resolved | design spec, DS-005 table and Change Scope |
| AR-007 | Open | Resolved | UC-012, REQ-009; DS-005 "Not in the list" |

- New or remaining finding IDs: AR-008 (Low, category 1): wording of REQ-009 and a table cut in two.
- Material classification changes: none (Medium / High).
- Score change: 9.6 to 9.95. Category 1: 8 to 9.5. Category 11: 8 to 10.
- Recommended recipient: `/implementation_engineer`.
- Remaining risks or uncertainty: FU-910-05 and autobyteus-782 stay open; AC-014 and AC-001 bring the proof.

### ARCH-REV-006 — A stop closes the browser first

- Canonical design review report: `tickets/in-progress/autobyteus-910-agent-kept-computers/design-review-report.md`
- Review round and trigger: round 6, DS-006 only. SR-013 @ `58121d565b`, `handoff-design.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`; `code-review-report.md` (CRR-002), CR-002.
- Relevant solution revision IDs: SR-011, SR-012, SR-013
- Prior authoritative decision: Pass (ARCH-REV-003, the valid one for this ticket)
- Current authoritative decision: Pass
- What changed: `KeptComputers.stop` closes Chromium over DevTools before Docker's stop, at most 10 s, and goes on when that fails. Rounds 1 to 3 had accepted "Stop keeps logins" without a measurement.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AR-006, AR-007 | Resolved | Left the ticket with DS-005 | SR-011, FU-910-06 |
| AR-008 | Open (Low) | Left the ticket with DS-005 | SR-011, FU-910-06 |

- New or remaining finding IDs: AR-009 (Low, category 1): the UC-011 row still says "Unchanged".
- Material classification changes: none (Medium / High).
- Score change: 9.95, as in ARCH-REV-003. Category 1: 10 to 9.5. Category 7: 9.5 to 10.
- Recommended recipient: `/implementation_engineer`.
- Remaining risks or uncertainty: a browser that hangs was not measured; MKC-01 to MKC-04 and the user's Stop bring the proof in a real node.
