# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (requirements, then design) | Initial coherent baseline | N/A | N/A | Approved; design Ready | UC-001..010, REQ-001..012 | First package |
| SR-002 | Mixed (design, one requirement decision) | ARCH-REV-001, round 1 (Fail, Design Impact) | AR-001 to AR-005, L-001, L-002 | Approved; design Ready | Approved; design Ready | UC-004, UC-007; REQ-006, 007, 008; AC-001, 006, 007, 008 | Corrected package |

## Revision Entries

### SR-001 — Dictation in the app chat, recorded by AutoByteus

- Phase and classification: Initial Baseline
- Trigger: Task autobyteus-39
- Prior status: N/A
- Current status: requirements Approved 2026-12-22 by the Solution Designer within the direction (user informed in the conversation); design Ready
- Why recorded: first requirements baseline and the design built on it
- Canonical documents: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `follow-ups.md`
- Supplemental artifacts: `evidence/design-probe/`
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Classification: Medium, architectural risk High (see `design-spec.md`)
- Handoff outcome: see `handoff.md`
- Remaining gaps: R-1, R-2 in `investigation-notes.md`
- Next action: architecture review

### SR-002 — Corrections from architecture review round 1

- Phase and classification: Design Impact, with one requirement decision (DEC-005)
- Trigger: ARCH-REV-001 (`design-review-report.md`), all findings accepted
- Prior status: requirements Approved, design Ready (SR-001)
- Current status: requirements Approved 2026-12-22 by the Solution Designer within the direction (user informed in the conversation); design Ready
- Answers:
  - AR-001: the recording is discarded while the microphone is on and AutoByteus's own surface opens over the app (DEC-005; REQ-007, REQ-008, AC-007). A running transcription finishes
  - AR-002: the third link rule is shared as `applicationHostStore.isPageCovered` and applied to start (REQ-006, AC-008)
  - AR-003: the button also stays while the panel owns a dictation (AC-001)
  - AR-004: creator, window type, missing edges and the forbidden back edge are named
  - AR-005: the frame's launch must still be the wanted one (AC-006)
  - L-001, L-002: corrected
  - Optional suggestions: text typed with no conversation is kept; the developer docs name the client requirement; the app's name truncates, not Cancel
- Intended behavior changed: `Yes`, small: DEC-005
- Unchanged: the two messages, owners, spines, both deviations, FU-001, FU-002
- Classification: still Medium, High
- Next action: architecture review round 2
