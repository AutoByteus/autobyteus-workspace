# Requirements: autobyteus-59, the application chat's message box

## Document Status

- Status: Approved
- Current solution revision ID: SR-002
- Package identifier: autobyteus-59-chat-message-box
- Request / ticket: autobyteus-59
- Requested by: Project Task Manager, run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`
- Requirements owner: Solution Designer
- Date: 2026-12-24
- Approved by and reference: Solution Designer within the direction (user informed, 2026-12-24). The user: "there is small UI problem we need to fix, as you can see, it seems in the input area, there is a scrollbar or something?"
- Exact approved baseline: this document, SR-002. The outcome is that of SR-001; the criteria now name zoom and screen scales
- Behavior-defining supplements: None

## Problem And Desired Outcome

- Problem: the ready-made agent chat for applications (`@autobyteus/application-frontend-sdk/agent-chat`) shows a scrollbar in its empty message box on a page that uses `border-box`. On a page that does not, the box is about twice as high as it should be.
- Desired outcome: one line high while one line is written, growing with the text, a scrollbar only when the text is taller than the limit. The page's own box model makes no difference.
- Success: AC-001 to AC-003.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| User of an application with the chat | Write a message | A clean box of the right height | - |
| Application developer | Use the chat | No styling of their own needed | No change of the chat's interface |

## Use Cases

| UC ID | Kind | Actor and trigger | Steps -> expected outcome | Error and refusal outcomes | Status | Current | Desired | Validity and evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens the chat, writes, deletes, pastes, dictates or sends | The box fits its text up to the limit, then scrolls | None | Changed | E2, E3 | REQ-001 to 003 | Supported normal; the user's screenshot |
| UC-002 | User | Uses the microphone, Send and Stop beside the box | Same as current | Same as current | Passing through | 44 px round buttons | Same as current | SDK tests |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why | Evidence |
| --- | --- | --- | --- |
| A page that styles `.abc-*` itself | Unsupported | The class names are not a public interface | SDK README |

## Scope Guardrail

- In scope: UC-001.
- Out of scope: a new height when only the page's width changes while a text stands in the box (as today, the box scrolls until the next key; FU-004); other parts of the chat panel (Markdown, connecting again), an AutoByteus release, publishing the SDK.
- Non-goals: another look of the box.
- Preserved: UC-002; the box's height, font, colours and limit as they are today on a `border-box` page; the colour and size variables of the chat.
- Prerequisites: None.
- Review authority: a blocking finding cites a REQ, AC or UC of this document.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | No scrollbar while the text fits below the limit | 001 | Must | User's words | E4 | User |
| REQ-002 | The box is as high as its text: one line 44 px on a wide page and 45 px on a narrow one at 100 %, at most 168 px, then it scrolls | 001 | Must | Today's height on a `border-box` page, level with the buttons | E4 | Task |
| REQ-003 | Both hold whether or not the application's page sets `box-sizing: border-box` | 001 | Must | The chat is used in pages of others | E4 | Task |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected | Verification |
| --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 003 | 001 | Empty, 1, 2, 3 and 5 lines, a long wrapping text; page with and without `border-box`; 1280×850, 390×720 and 320×575; at 100 %, at real screen scales from 1.25 to 3 and at the desktop app's zoom steps | `clientHeight` holds `scrollHeight`; no width taken by a scrollbar | Real Chrome with visible scrollbars; the scale given to the browser at its start, not emulated; the desktop app's own zoom |
| AC-002 | 002, 003 | 001 | Same, at 100 % | Same heights in both pages; one line 44 px at 1280, 45 px at 390 and 320, within 0.5 px; as many lines high as the text has; 12 lines: 168 px and scrollable to the last line. Back to one line after deleting and after sending | Real Chrome |
| AC-003 | 002 | 002 | The box beside the microphone and Send | Nothing beside the box moves or changes size on a `border-box` page | SDK tests, picture before and after |

## UI, Interaction, And Experience Requirements

Applicable: Yes. Reference: `evidence/IMP-03-before-after-empty.png`. No new Product design: today's box without its fault.

## Quality And Non-Functional Requirements

None beyond the criteria.

## Data Continuity And Acceptable Loss

Not affected.

## External Contracts And Dependencies

| Contract | Required | Evidence | Risk |
| --- | --- | --- | --- |
| The SDK's public interface | Unchanged | Only an inner style and a measurement | None |
| RELEASE.md, Application SDK packages | An SDK version ships after an AutoByteus release that carries its sources | RELEASE.md, "When" | Applications get the fix only after a release, a publish and their own rebuild. Each is the user's decision |

## Supplemental Artifacts

| Path | Purpose | IDs | Status |
| --- | --- | --- | --- |
| `evidence/measure.mjs.txt` | The measurement of E3 and E4 | AC-001, 002 | Throw-away, for reference |
| `evidence/IMP-03-before-after-*.png` | Pictures | AC-003 | Current |

## Assumptions

None.

## Decisions

| ID | Question | Options | Reasoning | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | 46 px or 44 px for one line? With the border counted, one line needs 46 px | 46, or 1 px less padding at top and bottom | 44: the look of today, level with the 44 px buttons beside it | Solution Designer | Decided |

## Traceability

REQ-001: AC-001. REQ-002: AC-002, AC-003. REQ-003: AC-001, AC-002. All UC-001.

## Readiness Check

Content ready: Yes. Approval recorded: Yes. Ready for design: Yes. Remaining blocker: none.
