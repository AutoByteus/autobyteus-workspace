# Solution Revision Record

| Revision | Phase | Trigger | Findings | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-1070 | N/A | N/A | Approved; design Ready | REQ-001 to REQ-005 | Architecture Design Complete |
| SR-002 | Evidence, Design | ARCH-REV-001, Fail | AR-001, AR-002 | Approved; design Needs Revision | Approved; design Ready | REQ-004, REQ-005, AC-007, UC-006, UC-007 | Architecture Design Complete |
| SR-003 | Requirements wording, Evidence | CRR-003 on API-REV-001 | CR-002, AR-003 | Approved; design Ready | Approved; design Ready | UC-004, UC-006, AC-005, AC-007 | Evidence Decision (DEC-005, DEC-006) |

## SR-001 — Every waiting notice with the next input

- Classification: `Initial Baseline`, requirements and design.
- Trigger: the Task with the user's words and his comment on priority, 2027-01-01.
- Prior status: N/A. Current: requirements `Approved`, design `Ready`.
- Why: a restarted agent worked 47 minutes on old skill texts, because an input carried one notice only.
- Evidence: both gaps reproduced; 29 late skill notices and 16 affected wakes counted in real runs; the target contract proven as a prototype.
- Supplements added: `probes/` (2), `evidence/` (2). Product design: none.
- Intended behavior changed: `Yes`. It replaces DEC-006 of autobyteus-324 (one notice per message).
- Approval: the Solution Designer within the direction, 2027-01-01; the user informed in the message "Notices together: what I decided".
- Classification: `Medium`, `High` (shared message contract, every input of every runtime). Rationale in `design-spec.md`.
- Handoff: `handoff-architecture-review.md`.
- Project documents: `docs/design-cases.md` Case 103.
- Remaining gaps: R-1, a real runtime, for API/E2E.
- Next action: architecture review.

## SR-002 — Replay moves only the notices that were stored first

- Classification: `Design Impact` (AR-001 High, AR-002 Low), ARCH-REV-001 on SR-001.
- Reality check: holds. Sending two messages in a row to a working agent is ordinary use; the user said so himself on 2027-01-01.
- Why: the replay rule judged by time. Records in shown order, written in one millisecond, were moved.
- Evidence added: the writer of every user record since 2026-04-30 from git and from 12,177 stored files; a fixed clock shows the defect in every run. The reviewer's request to confirm the old external value: confirmed.
- Changed: requirements (the "same millisecond" scenario is supported, now part of UC-006 and AC-007; wrong row removed), notes, design (D-4, Data Contract "Which Stored Order", mapping, walk, guidance), the native probe (fixed clock instead of a wait).
- AR-002: the three compositions are listed as comment-only changes.
- Intended behavior changed: `No`. REQ-004 already asked for the same order after reopening; approval of SR-001 stands.
- Classification: `Medium`, `High`, unchanged. Remaining gap: R-1.
- Next action: architecture review, round 2.

## SR-003 — AC-005 names what each runtime can do

- Classification: `Requirement Gap` (CR-002) from code review CRR-003 on API-REV-001; AR-003 (Low) from ARCH-REV-002.
- Reality check: holds. AC-005 asked DeepSeek for something it cannot do, as the product's own page says. The mistake was the Solution Designer's: a runtime named in a criterion without a look at the code.
- Changed: AC-005 and UC-004 by capability; AC-007 and UC-006 say "input and notice rows"; DEC-005 (two notices already sent may start two turns); DEC-006 (tool rows: FU-001); the baseline line (AR-003). Notes: a table of the runtimes; R-1 closed. Design: the walk's row for UC-004 only.
- Intended behavior changed: `No`. REQ-001 always said "every notice … that may go with that kind of input", and no runtime behaves differently from what was built and reviewed.
- Approval: the Solution Designer within the direction; the user informed.
- No source, test or design change, so the reviews of SR-002 (ARCH-REV-002) and of the source (CRR-002) still hold. Classification `Medium`, `High`, unchanged.
- Accepted without a real run (DEC-007; its row was added to the requirements on the delivery engineer's request): Grok Build 1. It refuses the message in the same code as DeepSeek, which ran; an existing unit test covers its version.
- Handoff: `handoff-sr-003.md`. Next action: API/E2E judges API-04, API-07 and API-08 again from its existing evidence.
