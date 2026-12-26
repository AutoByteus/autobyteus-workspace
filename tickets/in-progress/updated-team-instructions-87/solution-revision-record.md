# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Ready for Approval | UC-001 to UC-013, REQ-001 to REQ-007 | Superseded in part by SR-002 |
| SR-002 | Requirements | The user's answers, 2026-12-26 | N/A | Ready for Approval | Ready for Approval | UC-003, 004, 006, 007, 010 to 012; REQ-001 to 003, 006 | Approved with SR-003 |
| SR-003 | Requirements | The user's answer on members, 2026-12-26 | N/A | Ready for Approval | Approved | UC-005, REQ-004, REQ-005 | Requirements approved |
| SR-004 | Design | SR-003 approved | N/A | Approved, no design | Design Ready | UC-001 to UC-013 | Architecture Design Complete, Medium / High |

### SR-001 — Updated versions reach new and existing conversations

- Phase and classification: Requirements, Initial Baseline
- Trigger: autobyteus-87; every reported case reproduced (`evidence/before/result.json`)
- Prior status: N/A
- Current status: requirements Ready for Approval; no design
- Intended behavior changed: Yes, against documented behavior: application conversations follow the updated members (DEC-001), an update while running (DEC-002), open conversations of edited teams and agents (DEC-003)
- Approval impact: the user's yes is needed; asked in the Solution Designer's conversation, 2026-12-26
- Supplements: probe, evidence, follow-ups
- Next action: the user's answers, then the architecture phase

### SR-002 — Installing stops the application; agents read their instructions when they start

- Phase and classification: Requirements, Refinement
- Trigger: the user's answers in the conversation, 2026-12-26: installing stops the application and its agents; he starts it again and continues the conversations himself; "if the agent will restart, why don't we read the new team instruction?"
- Current status: requirements Ready for Approval; no design
- Changed: DEC-002 decided by the user (stop, not "idle agents take it at the next message"); DEC-003 withdrawn, open conversations of edited teams stay as today. The restart of idle agents inside an open conversation left the scope
- Intended behavior changed: Yes
- Approval impact: DEC-002 approved by the user's words; DEC-001 (members) still needs his yes
- Next action: his answer, then the architecture phase

### SR-003 — Application teams follow a changed team with the platform's existing mechanism

- Phase and classification: Requirements, approval
- Trigger: the user, 2026-12-26: "I feel like we have that. And I think this applies to the agent teams for applications as well"; "I want to make it as simple"
- Current status: requirements Approved (baseline SR-003); design not started
- Changed: DEC-001 decided (A). Intended behavior as written in SR-002
- Next action: architecture phase

### SR-004 — First complete design

- Phase and classification: Design, Initial Baseline
- Trigger: SR-003 approved
- Current status: requirements Approved (SR-003, unchanged); `design-spec.md` Ready
- Result: the team's text is read at every start; the package transition runs the existing Stop first; application Team runs follow their definition with the existing mechanism, and the binding stores the members its run reports
- Intended behavior changed: No
- Stored data: one optional field on the binding record; no migration
- Classification: `task_size` Medium, `architectural_risk` High
- Follow-ups: FU-002 added
- Next action: as the handoff rules say
