# Solution Revision Record: autobyteus-961

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-961; the user, 2026-12-26: design from Desktop Control | N/A | N/A | Approved | All | Baseline |
| SR-002 | Design | SR-001 | N/A | N/A | Ready | DS-001 to DS-004 | Design complete; `Large`, `High` |
| SR-003 | Design | ARCH-REV-001 (Fail, Design Impact) | AR-001, AR-002, AR-003 | Ready | Ready | UC-002, UC-004; REQ-002, REQ-004; AC-003, AC-004, AC-006; DS-001, DS-002 | The three findings resolved; `Large`, `High` |
| SR-004 | Requirements and design | The user, 2026-12-26 | N/A | Approved; Ready | Approved; Ready | UC-011, REQ-010, AC-014, DEC-008 | The Computer Use Operator gets the extension; `Large`, `High` |
| SR-005 | Design | ARCH-REV-002 (Fail, Design Impact) | AR-004, AR-005 | Ready | Ready | UC-004, UC-011; AC-014; DS-002 | Both resolved; `Large`, `High` |
| SR-006 | Requirements and design | The user, 2026-12-26 | AR-005 | Approved; Ready | Approved; Ready | UC-011, REQ-010, AC-014 withdrawn; DEC-008 | The user ticks the operator himself; `Large`, `High` |
| SR-007 | Design | Implementation Engineer's question, 2026-12-26 | N/A | Ready | Ready | UC-002; REQ-002; AC-003 | The native adapter hands a JSON answer to the model once |
| SR-008 | Evidence decision | API/E2E's request, 2026-12-26 | N/A | Approved; Ready | Approved; Ready | AC-007, R-01; DEC-009 | The Linux half runs on a node the Project Task Manager arranges |
| SR-009 | Evidence and release decision | The user, 2026-12-26, Task autobyteus-971 | N/A | Approved; Ready | Approved; Ready | AC-007, R-01; DEC-007, DEC-009, DEC-010 | Merge and beta now; Linux afterwards |

## Revision Entries

### SR-001 — Requirements baseline

- Classification: Initial Baseline
- Trigger: the Task, and the user's message of 2026-12-26 in this run
- Approval: Solution Designer within the direction; the user is informed in this run's conversation, 2026-12-26. DEC-007 (when the catalog lists the new engine) stays the user's, at release
- Supplements: `contract-prototype/`
- Next action: design

### SR-002 — Design

- Classification: Refinement; intended behavior changed: `No`
- Contract version 10 was written and run first (21 of 21 calls equal). It changed the gateway: arguments written as JSON text
- Classification rationale: `design-spec.md`, Task Size And Architectural Risk
- Remaining: a Linux check (R-01), the skill's commands in a real computer (R-02)
- Next action: hand off by the rules

### SR-003 — Findings of the first architecture review

- Classification: Design Impact; intended behavior changed: `No`; approval of `SR-001` stays
- Trigger: `design-review-report.md`, ARCH-REV-001. Reality check: all three stand; checked again in the code
- AR-001: the run decides for skills too, by the existing `profileKindOf`. A required argument of `SkillService`; each caller and what it passes is named. `IntegrationAccessRule` asks only for the agent's own skills. AC-006 names the three forms (verification only)
- AR-002: the answers' fields are in the contract; the host types them as `unknown`; the adapter gives an error that is no refusal the code `COMPUTER_TOOL_FAILED`. Proven with the prototype
- AR-003: the three tests are in the inventory
- Reviewer's suggestion about `null`: a named choice in the contract validation and the contract test
- Classification again: `Large`, `High`. Remaining: R-01, R-02
- Next action: architecture review, round 2

### SR-004 — The Computer Use Operator gets the extension

- Classification: user change to intended behavior, added while SR-003 is in review
- Trigger and approval: the user in this run, 2026-12-26: "configure the computer use operator with the extension". DEC-008 (which screen it uses) decided by the Solution Designer; user informed
- Changed: UC-011, REQ-010, AC-014, DEC-008; design: two files in autobyteus-agents. The contract, AutoByteus and the extension do not change
- Agent Package Creator keeps its tick: it uses the tools today
- Next action: architecture review, round 2, on SR-004

### SR-005 — Findings of the second architecture review

- Classification: Design Impact; intended direction unchanged, approvals of `SR-001` and `SR-004` stay
- Trigger: `design-review-report.md`, ARCH-REV-002. Reality check: both stand
- AR-004: `profileKindOf` and its type move to `agent-run-config.ts`; all importers change. The module-cycles check passes with the move and the planned imports
- AR-005: the operator's own skill says what to do when a computer is asked for and the Computer Engine's tools are missing. UC-011 and AC-014 name the case
- Classification again: `Large`, `High`. Next action: architecture review, round 3, on these two points

### SR-006 — The user ticks the Computer Use Operator himself

- Classification: user change to intended behavior; withdraws SR-004. Approval: the user in this run, 2026-12-26: "we don't have to add this extension to the computer user operator. It depends on the user. When they add it, then they get it."
- Withdrawn: UC-011, REQ-010, AC-014 and both files of the operator. AR-005 goes with them
- Kept: AR-004's answer from SR-005. The skill draft has three sentences on the user's desktop and a computer, for any agent that has both
- Next action: architecture review, round 3
- Review result: `Pass`, ARCH-REV-003, round 3. AR-006 (Low, a stale reference in the Readiness Check) corrected; no intended behavior changed

### SR-007 — One JSON answer on the native runtime

- Classification: design detail; intended behavior unchanged (`REQ-002`: the same results on every runtime). Approval of `SR-001` stays
- Trigger: the Implementation Engineer: `ExtensionAgentTool` gives the model the whole answer object, so its JSON twice
- Decision: his option (b). It also applies to other extensions' answers of this form, such as Desktop Control's; they lose only the repeat
- One file, its contract unchanged: no new architecture review; the code review covers it. `Large`, `High` as before

### SR-008 — The Linux half of AC-007

- Classification: Evidence Decision (DEC-009); requirements and design unchanged
- Trigger: the API/E2E engineer has no Linux x86_64 with KVM
- Decision: Solution Designer; the direction is the Task's own ("For a check on Linux, tell the Project Task Manager")
- Request: `linux-check-request.md`; sent to the Project Task Manager on 2026-12-26

### SR-009 — Merge and beta now, Linux afterwards

- Classification: Evidence Decision (DEC-010) and release decision (DEC-007), both the user's, relayed in Task autobyteus-971 on 2026-12-26 in his own words
- DEC-009 is replaced: nothing had run on Linux. `linux-check-request.md` now describes the check on the released beta
- Requirements' intended behavior and design unchanged
- `release-request.md`: what is merged and published, in which order, and what a trial merge showed
