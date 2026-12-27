# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This record holds the history of the rounds.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / first review of the design | SR-002 to SR-004 | N/A | Fail (Design Impact) | 9.4; 7 (Design Walk) | AR-001 to AR-005 |
| ARCH-REV-002 | 2 / answers to ARCH-REV-001, and the user's DEC-005 | SR-005 | Fail | Pass | 9.95; 9.5 (Removal And Legacy) | AR-001 to AR-006 |
| ARCH-REV-003 | 3 / answer to the code review's CR-001 | SR-006, SR-007 | Pass | Pass | 9.95; 9.5 (Interface Boundaries) | AR-006, AR-007 |

## Revision Entries

### ARCH-REV-001 — Sound structure, five gaps around the tool's callers, readers and text

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 1, first review
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: SR-002; SR-003 and SR-004 (arrived during the review; one name each)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What baseline was established: one owner for the switch, the accounts in a type of their own and the asking agent stopped last all hold. No new module cycle.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 to AR-005 (Medium)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: 9.4; category 11 is 7 (AR-001, AR-003), category 1 is 8 (AR-002), category 2 is 8 (AR-004, AR-005)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the findings rest on reading the code, not on a run

### ARCH-REV-002 — Limits belong to their account; the five gaps are closed

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 2, SR-005
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001 to AR-005
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Fail (Design Impact)
- Current authoritative decision: Pass
- What changed in the review result: categories 1, 2 and 11 are 10; category 10 is 9.5 for one wording finding. The new data model (`AccountReading`, `RuntimeReading`, two views) was reviewed first and holds.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-005, E-13 | `useAccount` reads the installed version when nothing has checked the runtime, by the step of `startSignIn`; AC-003 starts on a fresh server |
| AR-002 | Open, Medium | Resolved | SR-005, DEC-004, E-14, E-15 | Only an agent that has the switch tool gets the accounts; both hosts know the agent's tool names. No exception for the router |
| AR-003 | Open, Medium | Resolved | SR-005, E-16 | `continueRuns` once more after the asking agent's stop; claims keep it to one continue |
| AR-004 | Open, Medium | Resolved | SR-005, E-17 | The journal is named as a reader, QR-002 and DEC-002 allow the email there, the converter file is mapped |
| AR-005 | Open, Medium | Resolved | SR-005 | The tool's text says: stopped when the turn ends, the next message starts you; after one minute you continue by yourself |

- New or remaining finding IDs: AR-006 (Low, wording)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: 9.4 to 9.95; AR-001 to AR-005 resolved, AR-006 new
- Recommended recipient: Implementation Engineer; the Solution Designer is informed
- Remaining risks or uncertainty: real second accounts of Codex, Grok and Antigravity; the two new steps in the switch are designed, not run

### ARCH-REV-003 — The asking agent is continued after any failed turn

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 3, SR-007
- Triggering role, report path, and finding IDs: code reviewer, `code-review-report.md`, CRR-001, CR-001; Solution Designer, `solution-handoff.md`
- Relevant solution revision IDs: SR-006 (test scope, wording), SR-007
- Prior authoritative decision: Pass
- Current authoritative decision: Pass
- What changed in the review result: the walk of UC-003 at the old limit is redone on each runtime. Round 2 had passed it although it held for Codex only. Category 10 is 10, category 7 is 9.5 for one wording finding.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001, AR-002, AR-004, AR-005 | Resolved | Resolved | SR-005 | Implemented; their parts of the design are unchanged |
| AR-003 | Resolved | Resolved, on all four runtimes only now | SR-007, DEC-006, E-19 | The failure is recorded at once on every runtime; the finder no longer asks this one run for the kind |
| AR-006 | Open, Low | Resolved | SR-006 | The words about other versions are gone from Data Model and Key Tradeoffs |

- New or remaining finding IDs: AR-007 (Low, wording)
- Material classification changes: none; Medium / High
- Score change and the findings behind it: 9.95 as before; AR-006 resolved, AR-007 new
- Recommended recipient: Implementation Engineer; the Solution Designer is informed
- Remaining risks or uncertainty: the case on Claude, Grok and Antigravity is designed, not run
