# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative; this file holds the history of the rounds.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, the Solution Designer's handoffs of SR-011 and SR-012 | SR-012 | N/A | Fail (Design Impact) | 8.8; Data-Flow Spines 7 | AR-001 to AR-007 |
| ARCH-REV-002 | Round 2, the Solution Designer's handoff of SR-013 | SR-013 | Fail (Design Impact) | Pass | 9.9; Data Contract and File Mapping 9.5 | AR-001 to AR-007 resolved; AR-008, AR-009 |
| ARCH-REV-003 | Round 3, the Solution Designer's handoff of SR-015 after CR-005 | SR-015 (SR-014) | Pass | Fail (Design Impact) | 9.8; Interface Boundaries 8 | AR-008, AR-009 resolved; AR-010, AR-011 |
| ARCH-REV-004 | Round 4, the Solution Designer's handoff of SR-016 | SR-016 | Fail (Design Impact) | Pass | 9.95; Use Cases And Behavior Basis 9.5 | AR-010 resolved; AR-011 open in one line |

## Revision Entries

### ARCH-REV-001 — First review of the design

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 1, the first handoff of the design (SR-011). SR-012 arrived before a result was sent, so this round covers it and there is no separate result for SR-011
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/architecture-review-handoff.md`; none
- Relevant solution revision IDs: SR-012 (with SR-011)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, Design Impact
- What baseline was established: contract, storage, feed, marks, the tool's exposure and D-12 (`get_agent_status`) hold against the code. The way back of a refused answer, the outcome of a box message, requests of another node, the rule for the platform's tool, one import cycle and the way to a card outside the loaded chat need a revision.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High); AR-002 to AR-006 (Medium); AR-007 (Low)
- Material classification changes: none; Large, High
- Score change and the findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-002 — The revised design passes

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 2, the revised design (commit `fedacb1883`)
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/architecture-review-handoff.md`; AR-001 to AR-007
- Relevant solution revision IDs: SR-013
- Prior authoritative decision: Fail, Design Impact
- Current authoritative decision: Pass
- What changed in the review: the whole difference between SR-012 and SR-013 was read against the code; DS-003, DS-002 and DS-007 were walked again; the module-cycles check was repeated with SR-013's planned imports (exit 0, no new pair). New in the basis, at the user's wish: `waiting_for_user` says what the agent asked.

#### Prior Finding Resolution

| Finding ID | Prior status | Current status | Evidence |
| --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | DS-003's way back is drawn; D-9 has a row per sender; `refusalFor: 'sender'` rejects and the projector does not get the refusal; files in the mapping |
| AR-002 | Open, Medium | Resolved | `SendOutcome`; both ways to send note the open request first and mark it only when delivered |
| AR-003 | Open, Medium | Resolved | D-13: one rule for this node's requests, one for a peer's; waiting messages count |
| AR-004 | Open, Medium | Resolved | `requestUserActionEnabled` in the exposure, asked by D-3, D-4 and D-5; tests with an application's own tool |
| AR-005 | Open, Medium | Resolved | `types/workspace/outgoingUserMessage.ts`; the check gives exit 0 |
| AR-006 | Open, Medium | Resolved | D-14: the feed alone reads back and moves; stops and failure named |
| AR-007 | Open, Low | Resolved | All five files are in the mapping |

- New or remaining finding IDs: AR-008 (Low, stale sentence), AR-009 (Low, one file missing from the mapping)
- Material classification changes: none; Large, High
- Score change and the findings behind it: 8.8 to 9.9. Spines 7, and ownership, dependencies, interfaces and design walk 8, to 10; data contract 8 to 9.5 (AR-008); file mapping stays 9.5 (AR-009)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-003 — Archive ends the request; its refusal in a group loses the reason

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 3, D-15 and DS-008 (commit `3a2702a4c0`), after API-F-001 and CRR-003
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/architecture-review-handoff.md`; CR-005
- Relevant solution revision IDs: SR-015; SR-014 changed no design
- Prior authoritative decision: Pass
- Current authoritative decision: Fail, Design Impact
- What changed in the review: UC-010 was walked again for each kind of run, each way out of the list and each place that shows a request. My round 2 marked UC-010 `Confirmed` and, like the design, looked only at the row; an open chat on a second device was missed. D-15 closes that.

#### Prior Finding Resolution

| Finding ID | Prior status | Current status | Evidence |
| --- | --- | --- | --- |
| AR-008 | Open, Low | Resolved | Key Tradeoffs says that the content is in C and not in D; the contract table names all importers |
| AR-009 | Open, Low | Resolved | `agent-tool-mcp-session-registry.ts` is in Target Mapping; the field is required |

- New or remaining finding IDs: AR-010 (Medium), AR-011 (Low); follow-up FU-005
- Material classification changes: none; Large, High
- Score change and the findings behind it: 9.9 to 9.8. Data contract and file mapping 9.5 to 10 (AR-008, AR-009 resolved); interfaces 10 to 8 (AR-010); use cases 10 to 9.5 (AR-011)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: see Residual Risks in the report

### ARCH-REV-004 — The refused group archive gives its reason

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 4, commit `88f20f66b7`
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/architecture-review-handoff.md`; AR-010, AR-011
- Relevant solution revision IDs: SR-016
- Prior authoritative decision: Fail, Design Impact
- Current authoritative decision: Pass
- What changed in the review: the difference between SR-015 and SR-016 was read against the code, and UC-016 was walked from the click to the message.

#### Prior Finding Resolution

| Finding ID | Prior status | Current status | Evidence |
| --- | --- | --- | --- |
| AR-010 | Open, Medium | Resolved | `failureReasons` in the service's result, the GraphQL type and the mutation, all in Target Mapping; `RunGroupArchiveOutcome` and `runGroupArchiveSummary` already take it; tests; UC-016, REQ-018, AC-019, DEC-022 |
| AR-011 | Open, Low | Open in one line, Low | D-15 and the investigation notes are corrected; the Ownership Map (line 330) still says "while a run below works" |

- New or remaining finding IDs: AR-011
- Material classification changes: none; Large, High
- Score change and the findings behind it: 9.8 to 9.95; interfaces 8 to 10 (AR-010 resolved)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: see Residual Risks in the report
