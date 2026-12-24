# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, ARCH-REV-003 (pass) | N/A | `Initial Baseline` | SR-022, ARCH-REV-003 | Implemented; checks pass |

## Revision Entries

### IR-001: Usage per runtime model with who paid

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-003 on SR-022.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed, code at `0cff88fece`; `task_size=Large`, `architectural_risk=High`, both unchanged.
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Why this baseline is recorded: initial implementation handoff.
- Approved behavior IDs affected: UC-001 to UC-009; AC-001 to AC-012, AC-014 to AC-016, AC-027 to AC-029. AC-013 is the founder's check.
- Implementation delta and changed areas: handoff, What Changed and the behavior trace.
- Local validation and result: handoff, Local Implementation Checks Run. One failure that the base has too (FU-005).
- Next recipient or routing: code review (Large, High).
- Remaining limitations or risks: handoff, Known Risks; live suites with paid models not run.
