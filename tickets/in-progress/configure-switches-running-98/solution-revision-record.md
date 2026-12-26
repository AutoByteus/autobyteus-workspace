# Solution Revision Record

## SR-001 (2026-12-26): requirements baseline for the user's decisions

- Trigger: Task autobyteus-98 (the user, 2026-12-26); follows autobyteus-86, DEC-004
- Prior result: `N/A`
- Requirements: UC-001 to UC-012, REQ-001 to REQ-009, AC-001 to AC-011; replaces autobyteus-86 REQ-001 and REQ-002 (the sentence) and the second half of autobyteus-844 REQ-010
- Investigation: first round; design: not started
- Intended behavior changed: `Yes`
- Approval: open; DEC-001, DEC-002, DEC-003 are the user's
- Classification and handoff: `N/A`
- Next action: the user's answers, then architecture design

## SR-002 (2026-12-26): approved requirements and design

- Trigger: the user's answer, 2026-12-26
- Prior result: SR-001, open for approval
- Requirements: Approved by the user. DEC-001 to DEC-003 decided as recommended. New: a pick in a chat is saved in Configure (UC-009 changed, REQ-010, AC-012, AC-013, DEC-007, DEC-008); DEC-009 on open chats; REQ-004, 005, 006, 007, 009 and AC-004 made precise. autobyteus-844 REQ-010 and AC-013 are replaced
- Design: `design-spec.md`, first version; Medium, High risk
- Follow-ups: FU-001
- Intended behavior changed: `Yes`, by the user
- Classification: `Architecture Design Complete`
- Next action: independent architecture review

## SR-003 (2026-12-26): design built on autobyteus-97

- Trigger: Project Task Manager, 2026-12-26: autobyteus-97 changes the same run lifecycle code and merges first
- Prior result: SR-002, in architecture review
- Requirements: unchanged; one delivery condition (the order)
- Design: Current-State Read, Data Contract (`AGENT_AT_REST`: when it is sent), DS-002 (reason of the FAILED case), DS-005 trigger 1, Ownership Map, reuse and overlap checks, file mapping, sequence, risks, walk, tests. The trigger on `FAILED` is gone
- Found in the new walk: "at rest" must be told after `FAILED`, and only on the change from working; a restart after a failed commit would otherwise have repeated itself
- Intended behavior changed: `No`; no renewed approval
- Classification: `Architecture Design Complete`, unchanged Medium, High risk
- Next action: the running architecture review, on this revision
