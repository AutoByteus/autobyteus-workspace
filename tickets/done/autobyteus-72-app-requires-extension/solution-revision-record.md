# Solution Revision Record

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (requirements and design) | Task autobyteus-72, the user's plan of 2026-12-25 | N/A | N/A | Requirements Approved, design Ready | UC-001 to UC-008, REQ-001 to REQ-007, DEC-001 to DEC-005 | Architecture Design Complete; ARCH-REV-001 Fail |
| SR-002 | Mixed (requirements wording and design) | ARCH-REV-001 on SR-001 (`design-review-report.md`) | AR-001, AR-002 | Design Fail (Design Impact) | Requirements Approved, design Ready | UC-002, UC-004, UC-005, UC-006; REQ-002, REQ-003; AC-004, AC-009; DEC-003 | Architecture Design Complete |

### SR-001 — An application can require an extension

- Phase and classification: Initial Baseline
- Trigger: the user's approval of the plan (2026-12-25) and the Task's text
- Prior status: N/A
- Why recorded: first coherent requirements and design
- Supplements: `ui/configuration-page-mock.png`, state probe
- Intended behavior changed: `Yes` (new behavior)
- Approval: Solution Designer within the direction; the user is informed in the conversation with the contract and the picture
- Post-design classification: Medium, High (new public package contract, SDK method and routes)
- Remaining gaps: ASM-001, for the rendered check
- Next action: architecture review

### SR-002 — Needs a newer AutoByteus, and the window of another node

- Phase and classification: Design Impact
- Trigger: ARCH-REV-001 (Fail), AR-001 and AR-002
- Prior status: SR-001, requirements Approved, design failed review
- AR-001: a sixth state `needsNewerAutoByteus`, with its words and a link to updating AutoByteus; the probe now runs it on the real manager
- AR-002: the notice gets the node's name and whether the screen has links as two separate props; the desktop panel names the node when the window shows another one
- Non-blocking points taken: the documents and the sample read again when the part is used; DS-003 says that the page scrolls again when the wanted extension becomes installed (kept for the first start on Windows); the architecture test checks direct imports
- Intended behavior changed: `Yes`, two cases named within REQ-002 and REQ-003
- Approval: Solution Designer within the direction; the user is informed in the conversation
- Supplements: picture with the new line; probe extended; FU-002 added
- Classification: unchanged, Medium and High
- Remaining gaps: none beyond the rendered checks
- Next action: architecture re-review
