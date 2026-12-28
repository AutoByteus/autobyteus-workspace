# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | UC-001 to UC-009, REQ-001 to REQ-008, AC-001 to AC-011, DEC-001 to DEC-006 | Approved by the user, 2026-12-28 |
| SR-002 | Design | Architecture investigation | N/A | Requirements Approved | Design Ready | UC-005, ASM-001 (evidence); all REQ | Medium / High; to architecture review |
| SR-003 | Design | ARCH-REV-001, round 1, Fail | AR-001 to AR-007 | Design Ready | Design Ready | REQ-002, REQ-003, REQ-005, REQ-006; AC-003 to AC-007, AC-009 | All seven accepted; back to architecture review |

## Revision Entries

### SR-001 — Requirements baseline with the look

- Classification: Initial Baseline
- Trigger: autobyteus-995, delegated 2026-12-28
- Prior / current status: N/A / requirements Approved; no design yet
- Why recorded: first baseline shown to the user
- Supplements added: `evidence/prototype/`
- Approval impact: baseline SR-001 approved by the user in the Solution Designer's conversation, 2026-12-28, after the pictures and both questions: "As long as you are looking clean, then I will follow your recommendations." It answers DEC-001 (look) and DEC-002 (release); DEC-003 to DEC-006 decided by the Solution Designer
- Task size / risk: N/A
- Remaining gaps: U-001, U-002, R-001 in the investigation notes
- Next action: architecture design

### SR-002 — Design

- Classification: Refinement (design completed; evidence corrected)
- Trigger: architecture investigation after the approval
- Prior / current status: requirements Approved (SR-001), no design / requirements Approved, design Ready
- Requirement changes: none in intended behavior. Evidence corrected: today a tap on the phone's picture already opens AutoByteus's viewer in view, so UC-005 is `Changed`, not `New`; ASM-001 confirmed
- Sections changed: design-spec.md (new); investigation-notes.md, Architecture Investigation Findings; requirements-doc.md, UC-005, ASM-001
- Supplements: the prototype refined after the walk (Maximize in any layout, the keyboard stays with the picture); 35 checks in each of two engines
- Intended behavior changed: No
- Approval impact: none; the look is unchanged
- User direction recorded: the user asked on 2026-12-28 that the Linux computer pauses until the new SDK is out; sent to `/project_task_manager` the same day; reflected in FU-001
- Task size / risk: Medium / High (a new public contract of a published package)
- Remaining gaps: R-001 (real computer, real phone), for API/E2E
- Next action: independent architecture review

### SR-003 — Design revised after architecture review round 1

- Classification: Design Impact
- Trigger: `design-review-report.md`, ARCH-REV-001 (Fail, 9.1)
- Findings, all accepted after the reality check:
  - AR-001: whenever the viewer is maximized and in view it has the focus; a rule by state, not by button
  - AR-002: `giveBack()` asks the screen only when the last reported mode is `control`. The limit (control taken inside AutoByteus's own viewer) is written in the contract; AC-003 is unchanged: a page's Done button lies under that viewer, so the user leaves it first
  - AR-003: the viewer's copy of the mode starts as `view` with each screen
  - AR-004: `openComputerScreen` takes an optional `background` and gives it to noVNC's own property; the viewer styles no noVNC element
  - AR-005: `mobile-applications-986-cases.mjs` is in the file mapping and proves AC-005 and AC-006
  - AR-006: `openHostViewer` without a host line, `novnc.d.ts`, `tsconfig.tests.json`
  - AR-007: the computer viewer is the SDK's part; the phone's is the desktop viewer
  - Suggestion taken: `preventDefault()` when the viewer handles Escape
- Sections changed: Terminology, Design Health, Data Contract, states, narratives, Keys and presses, Ownership Map, Overlap Check, encapsulation, file mapping, removal, sequence, risks, walk, guidance
- Supplements: the prototype has the fixes; 14 more checks in each engine, the earlier 35 again
- Intended behavior changed: No. Approval impact: none
- Task size / risk: unchanged, Medium / High
- Remaining gaps: R-001, for API/E2E
- Next action: architecture review round 2
- Review result: Pass, ARCH-REV-002 on SR-003 (`design-review-report.md`); the reviewer handed the package to the implementation engineer
