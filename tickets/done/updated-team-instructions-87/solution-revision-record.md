# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Ready for Approval | UC-001 to UC-013, REQ-001 to REQ-007 | Superseded in part by SR-002 |
| SR-002 | Requirements | The user's answers, 2026-12-26 | N/A | Ready for Approval | Ready for Approval | UC-003, 004, 006, 007, 010 to 012; REQ-001 to 003, 006 | Approved with SR-003 |
| SR-003 | Requirements | The user's answer on members, 2026-12-26 | N/A | Ready for Approval | Approved | UC-005, REQ-004, REQ-005 | Requirements approved |
| SR-004 | Design | SR-003 approved | N/A | Approved, no design | Design Ready | UC-001 to UC-013 | Architecture Design Complete, Medium / High |
| SR-005 | Mixed | ARCH-REV-001 (Fail, Design Impact) | AR-001 to AR-005 | Design Ready | Design Ready | UC-005, 010, 011; REQ-006; AC-002, AC-004; DEC-006, DEC-007 | Architecture Design Complete, Medium / High |
| SR-006 | Mixed | Finding of another ticket, by the Project Task Manager; ARCH-REV-002 | AR-007 | Design Ready | Design Ready | UC-010, UC-014; AC-002 | Architecture Design Complete, Medium / High |
| SR-007 | Mixed | CRR-002 (Fail, Design Impact) | CR-003, CR-004 | Design Ready | Design Ready | UC-005; REQ-005; AC-004; DEC-008 | Architecture Design Complete, Medium / High |
| SR-008 | Requirements | The user asks for the release, 2026-12-27; delivery's note on AC-004 | N/A | Merged | Merged, release open | Delivery Conditions; AC-004 (example) | Release Requested |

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

### SR-005 — An application that is off is not stopped; a connected page sees new members

- Phase and classification: Mixed, Refinement
- Trigger: architecture review ARCH-REV-001 of SR-004. All five findings pass the reality check and are accepted
- AR-001: only an application in the running list is stopped. One that is off keeps its state, and its open conversations at rest are taken up again on the new version (DS-004, DEC-006)
- AR-002: a whole-team connection names the producer from the event (DS-005)
- AR-003, AR-004: the computer event relay is listed; one function makes a member's entry
- AR-005: Reload checks nothing beforehand and cannot go back: said in the design, UC-011 and REQ-006 (DEC-007)
- Intended behavior changed: No; UC-010, UC-011 and REQ-006 say more exactly what the direction and today's behavior are. User informed
- Classification: unchanged, Medium / High
- Next action: architecture review, round 2
- Review result: Pass, ARCH-REV-002 (commit `87a6c4e131`); the reviewer sent the package to implementation. Open, Low: AR-006 (two imports for the Dependency Rules table, added by implementation); AR-007 (UC-010 is "Changed", not "Passing through", since DEC-006: to correct with the next requirements edit)

### SR-006 — The old version's agents release the skill folders before the new ones start

- Phase and classification: Mixed, Refinement
- Trigger: reported from another application's update: agents of a replaced version hold the workspace's skill folders, so a renamed agent cannot start. It passes the reality check (a real update; one cause) and belongs here (UC-003, REQ-002)
- Already covered: a running application, by the Stop before the replacement
- Changed: DS-004 ends all open conversations at rest first and brings them back afterwards, no longer one by one. UC-014 added, AC-002 extended
- Not taken: ending only the runs of agents the new version no longer has. A skill can also move while its agent stays
- AR-007: UC-010 is "Changed". AR-006: rows added by implementation
- Intended behavior changed: No, within the direction. Classification: unchanged, Medium / High
- Next action: architecture review of this delta; then implementation adapts `takeUpOpenConversationsAgain` and adds the tests
- Review result: Pass, ARCH-REV-003 (commit `c61b9ea4e9`); the reviewer sent the package to implementation. Open, Low: AR-008 (between the two passes the user's Stop can still act, and autobyteus-98's waiting switches start only after DS-004): both sentences corrected by implementation, whose second pass reads each binding again

### SR-007 — The binding also says who left

- Phase and classification: Mixed, Refinement
- Trigger: code review CRR-002, CR-003: Brief Studio refuses the file of a member that was replaced while it worked. It passes the reality check (the user edits the team while its writer drafts; the platform lets the writer finish) and comes from this ticket
- Cause in the design: only the server's readers of `members` were searched, not the applications that read the public binding (`docs/design-cases.md`)
- Decision (DEC-008): `formerMembers`, with addresses, in the stored and the public binding, instead of `formerMemberRunIds`; one function, `applicationMemberOfRun`, for the two sample applications and the computer event relay. The reviewer's choice (a), the address in the event's producer, was not taken: it leaves the catch-up and the computers
- CR-004 travels with it: `producers` of a Team target is removed
- Intended behavior changed: No; REQ-005 and AC-004 say what REQ-004 already implied. Classification: unchanged, Medium / High
- Next action: architecture review of this delta, then implementation
- Review result: Pass, ARCH-REV-004 (commit `7ac0980873`); the reviewer sent the package to implementation. Open, Low: AR-009 (the reason given for the order in Brief Studio's catch-up is not true; the file found last is shown, as on the live path): the sentence is corrected by implementation

### SR-008 — The user asks for the release

- Phase and classification: Requirements, Refinement; no software change
- Trigger: the user, 2026-12-27: "we need to do release for this ticket. Can you write into the requirements? and afterwards send a message to the delivery engineer." The ticket was already merged (`802029f87b`)
- Changed: the release is written as a delivery condition, a beta as in the Task. AC-004's example is corrected: Brief Studio's own team cannot be edited, so no user reaches that case there (API-05)
- Approval: the user's request
- Next action: the Delivery Engineer releases after the Project Task Manager's answer
