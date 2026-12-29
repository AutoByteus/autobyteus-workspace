# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | UC-001–UC-010, REQ-001–REQ-009, AC-001–AC-011, DEC-001–DEC-006 | Requirements approved within the direction |
| SR-002 | Design | Approved requirements SR-001 | N/A | N/A | Ready | same | Medium, High risk: architecture review |

## Revision Entries

### SR-001 — Opening never waits for a runtime; its answers are kept

- Phase and classification: Initial Baseline
- Triggering evidence: the Task with the user's words of 2026-12-28 and 2026-12-29; the baseline measurement
- Prior status: N/A; current: requirements Approved, design N/A
- IDs affected: all
- Why recorded: basis for the design
- Sections: `requirements-doc.md`, `investigation-notes.md`
- Supplements: two probes, `evidence/baseline-server.json`
- Product design: none
- Intended behavior changed: Yes (first baseline)
- Approval: Solution Designer within the direction; the user informed in the Solution Designer's conversation, 2026-12-29. No `Needs user` decision
- Classification: N/A
- Remaining gaps: U-1 to U-3 in the investigation notes
- Next action: design

### SR-002 — Saved setup and runtime answers are two things

- Phase and classification: Design
- Prior status: design N/A; current: design Ready, requirements unchanged
- Sections: `design-spec.md`; investigation notes, Architecture Investigation Findings; `docs/design-cases.md` Case 92
- Intended behavior changed: No
- Approval impact: none; SR-001 stays the basis
- Classification: Medium, High (shared contract changes meaning; kept state with invalidation and concurrency; the start's refusal rule)
- Handoff outcome: `Architecture Design Complete` → architecture reviewer (`handoff-solution-design.md`)
- Remaining gaps: none that block
- Next action: independent architecture review
