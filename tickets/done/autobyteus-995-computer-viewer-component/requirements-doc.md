# Requirements: a ready-made computer viewer for applications

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `autobyteus-995-computer-viewer-component`
- Request / ticket: autobyteus-995 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`
- Requirements owner: Solution Designer
- Date: 2026-12-28
- Approved by and reference: `User`; the user in the Solution Designer's conversation, 2026-12-28, after the pictures and both questions: "As long as you are looking clean, then I will follow your recommendations."
- Exact approved requirements baseline: `SR-001`
- Behavior-defining supplements: `evidence/prototype/desktop.png` (the look on the desktop), as of 2026-12-28
- Release: a new beta and the application SDK on npm after the merge; no stable release (DEC-002)

## Problem And Desired Outcome

- Problem: the application SDK gives an application only the bare picture of an agent's computer. Each application builds its own View / Take over buttons and messages around it, and keeps its own copy of who has control. That copy goes wrong when the user gives the computer back in the phone's viewer.
- Affected actors: people who use an application that shows a computer; people and agents who build applications.
- Desired outcome: an application gets the whole computer viewer from the platform, as it gets the agent chat, and never tracks who has control. It works on the desktop and on the phone.
- Definition of success: the sample application Computer Desk shows a computer with the platform's viewer and has no button, message or state of its own for it.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| User of an application | Watch the agent's computer, step in, give it back | The same viewer in every application | He approves the look |
| Application builder | Show a computer | One part to place, given the computer's ID | Nothing to track or draw |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens a page of an application that shows a computer | The picture appears, view only | UC-006 | Changed | The application draws the bar and texts itself | The viewer brings them | Supported Normal Scenario; Computer Desk |
| UC-002 | User | Clicks **Take over**, works, clicks **Give back** (desktop) | The bar says "You have control"; mouse and keyboard, Escape included, go to the computer; afterwards "View only" | The connection ends: UC-006 | Changed | The application's own buttons and state | The viewer's own | Supported Normal Scenario; Computer Desk |
| UC-003 | User | Clicks Maximize | The viewer fills the application's page; Restore, or Escape while view only, brings it back | None | New | No current supported behavior in an application; AutoByteus's Computers tab has it | As in the Computers tab | Supported Normal Scenario; Task, FU-003 "full screen" |
| UC-004 | User | On the phone, taps **Take over** | AutoByteus's own viewer opens in control; after giving back there, the application's button says **Take over** | Closing that viewer without giving back also returns to view only | Changed | The viewer opens, but an application that does not listen keeps the wrong button | Right without any work by the application | Supported Normal Scenario; autobyteus-986 |
| UC-005 | User | On the phone, taps Maximize, or the picture | AutoByteus's own viewer opens, view only | None | Changed | A tap on the picture opens it, view only; an application has no button for it (`hosted-computer-screen.ts:59-60`) | See Steps | Supported Normal Scenario; FU-003 |
| UC-006 | System | The computer was removed, too many screens are open, or the connection fails | A short text in place of the picture; **Try again** where trying again can help | This is the refusal case | Changed | Each application writes its own texts | The viewer's own | Supported Normal Scenario; `onEnded` reasons |
| UC-007 | Contract | The application's own code ends the user's turn (for example its own "Done" button) | Control is given back; the viewer shows view only | Nothing happens when the user has no control | Changed | `setMode("view")` plus own state | One call | Supported Normal Scenario; the applications named in the Task |
| UC-008 | Contract | The application leaves the page or shows another computer | The viewer and its connection are gone | None | Changed | `close()` | One call | Supported Normal Scenario |
| UC-009 | Contract | An application uses the SDK's bare picture (`showComputerScreen`) | Works as today | As today | Passing through | SDK 0.8.0 | Same as current | Supported Normal Scenario; published SDK |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Real browser full screen from inside an application | Technically Possible but Unsupported | The application's frame does not permit it; Maximize fills the application's page, as the Computers tab's fills the app window | `ApplicationIframeHost.vue` |
| The application is told each time control changes | Technically Possible but Unsupported | The outcome is that no application tracks it; an application that needs it uses `showComputerScreen` | Task, Outcome |

## Scope Guardrail (Mandatory)

### In Scope

- UC-001 to UC-008: the viewer in the application frontend SDK, its documentation, and Computer Desk using it.
- The release after the merge: a new beta and the application SDK on npm (DEC-002).

### Out Of Scope

- Changing applications in other repositories (the Task's "Later"): FU-001.
- The Computers tab and AutoByteus's own viewer on the phone: their look and behavior stay.
- Which computers an application may show, and the limits on open screens.

### Non-Goals

- Clipboard, keyboard or fit buttons on the desktop; a title inside the viewer; other languages (the SDK's chat is English too).

### Preserved Behavior Boundary

- UC-009: `showComputerScreen` and its published contract stay.
- One user stream per shown computer.

### Prerequisites

None.

### Review Authority

- A blocking finding cites an approved requirement, acceptance criterion or use-case ID.
- New product behavior is a `Requirement Gap` and needs the user's approval.
- An adjacent concern is a follow-up unless it is a prerequisite.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An application shows a computer by placing one part and naming the computer; the picture, state, buttons and messages come with it | UC-001, UC-006 | High | "components offered from the platform" | Prototype | User |
| REQ-002 | The viewer alone holds who has control, and shows it rightly however control ends | UC-002, UC-004, UC-007 | High | The application's copy goes wrong | Prototype | Task |
| REQ-003 | The user can enlarge the viewer to the application's whole page and bring it back | UC-003 | Medium | FU-003; the Computers tab has it | Prototype | Task |
| REQ-004 | On a phone, Take over and Maximize open AutoByteus's own viewer | UC-004, UC-005 | High | Works on desktop and phone | Prototype with a stand-in host | Task |
| REQ-005 | The viewer looks as in the approved pictures and takes the application's own colours | UC-001 to UC-006 | High | He approves the look | Pictures | User |
| REQ-006 | The application can give control back and can remove the viewer | UC-007, UC-008 | High | An application ends the user's turn itself | Prototype | Investigation |
| REQ-007 | The bare picture stays available and unchanged | UC-009 | High | Published contract | N/A | Investigation |
| REQ-008 | Computer Desk shows its computer with the viewer; the builder's guide leads with it | UC-001 to UC-006 | Medium | The sample is what builders copy | N/A | Task "Later" (DEC-003) |

## Acceptance Criteria

| AC ID | REQ IDs | UC IDs | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | An application mounts the viewer with a computer's ID | The picture appears with "View only", **Take over** and Maximize | "Connecting…" only when it takes noticeably long | Browser test, and a real computer |
| AC-002 | REQ-002 | UC-002 | Take over on the desktop | "You have control", **Give back**; typing reaches the computer without a click first; the page does not move | Escape goes to the computer, and the application does not get it | Browser test in Chromium and WebKit |
| AC-003 | REQ-002, REQ-006 | UC-002, UC-007 | Give back, by the button or by the application | "View only", **Take over**; typing no longer reaches the computer | Without control: nothing happens | Browser test |
| AC-004 | REQ-003 | UC-003 | Maximize on the desktop | The viewer fills the application's page; Restore brings it back | Escape restores while view only and the application does not get it; the next Escape is the application's | Browser test in Chromium and WebKit |
| AC-005 | REQ-002, REQ-004 | UC-004 | Take over on the phone, then give back or close in AutoByteus's viewer | AutoByteus's viewer opens in control; afterwards the application shows "View only" and **Take over** | An older AutoByteus without that viewer: the viewer works in the page, as `showComputerScreen` does | Host and application together in a phone-sized browser; the Android emulator when available |
| AC-006 | REQ-004 | UC-005 | Maximize on the phone | AutoByteus's viewer opens, view only | The same older-AutoByteus rule: it fills the application's page | As AC-005 |
| AC-007 | REQ-001 | UC-006 | The computer is removed, too many screens are open, or the connection fails | "This computer was removed"; "Too many screens are open. Close one first." with **Try again**; "This computer can't be shown" with **Try again** | Try again shows the computer, view only | Browser test |
| AC-008 | REQ-006 | UC-008 | The application removes the viewer | Nothing of it is left in the page and its connection is closed, also when removed while still connecting | None | Browser test |
| AC-009 | REQ-005 | UC-001 to UC-006 | Compare with the approved picture | The same bar, texts, buttons and frame; the accent is the application's | None | Screenshots of Computer Desk |
| AC-010 | REQ-007 | UC-009 | An application built with the 0.8.0 contract uses `showComputerScreen` | Works unchanged | None | The existing SDK tests stay green |
| AC-011 | REQ-008 | UC-001 to UC-006 | Read Computer Desk's source and the builder's guide | Computer Desk has no Take over button, control state or screen messages of its own; the guide shows the viewer first | None | Source check, and Computer Desk run |

## UI, Interaction, And Experience Requirements

- Applicable: Yes
- Linked UI/UX supplement: `evidence/prototype/desktop.png`; Product Team not involved (the design reuses the Computers tab's approved bar)
- Design repository, Product ticket and UI/UX specification: N/A
- UI/UX user-confirmation reference: DEC-001; his condition: it looks clean
- Normative details: one frame; a bar over the picture with the state on the left, **Take over** / **Give back** and Maximize on the right; soft button, accent frame while in control; ended: text on a light panel without the bar
- Illustrative: the page around the viewer and what is on the computer's screen
- Accessibility: every button has a name; the state is announced; larger buttons under touch

## Quality And Non-Functional Requirements

| Quality ID | REQ / AC IDs | Area | Constraint | Scope | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-007 / AC-010 | Compatibility | Only additions to the published SDK | Frontend SDK | Existing tests |
| QR-002 | REQ-001 / AC-001 | Performance | An application that has not shown a computer yet does not load the screen library (about 400 KB) | Applications built with a bundler that splits code | Build output |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: No

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Frontend SDK on npm | Applications outside this repository get the viewer only with a published version | `package.json`, 0.8.0 | Without a release nobody else can use it (DEC-002) |
| The bridge to AutoByteus's viewer (autobyteus-986) | Already takes "view" and "control" | `application-computer-viewer.ts` | None found |

## Supplemental Artifacts

| Artifact | Purpose | REQ / AC | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/prototype/desktop.png` | The look | REQ-005 / AC-009 | Ready | Approved by the user (DEC-001) |
| `evidence/prototype/computer-viewer.ts.txt`, `sdk-additions.patch`, `checks.txt` | Throwaway prototype and its checks | REQ-001 to REQ-006 | Evidence | N/A |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The devkit's bundler takes the viewer's lazy import of the screen | QR-002 | Prototype: the devkit bundles it into its one file, and it runs; a bundler that splits code gets a separate file | Confirmed |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Is this the look inside applications? | The Task asks for his approval with pictures | The pictures | It is the Computers tab's bar with fewer buttons. Recommend: yes. **Answer: yes, as long as it looks clean** | User | Decided |
| DEC-002 | Release after the merge? | Applications get the viewer only through npm | No release; beta and SDK on npm; stable | A new beta and the application SDK on npm; no stable. Without it, no application outside this repository can use the viewer. **Answer: follow the recommendation** | User | Decided |
| DEC-003 | Does Computer Desk change here or later? | The Task lists it under "Later" with two others | In this repository; the others are not | Here: it proves the viewer in a real application, and builders copy it. The others stay later (FU-001) | Solution Designer | Decided |
| DEC-004 | A title in the viewer? | FU-003 mentions one | Two applications put theirs in their page header | No: it would be said twice | Solution Designer | Decided |
| DEC-005 | Full screen | FU-003 mentions it | The application's frame forbids real full screen | Fill the application's page, as the Computers tab fills the app window | Solution Designer | Decided |
| DEC-006 | Tell the application when control changes or the screen ends? | A field nobody reads is a burden | No known application needs it once the viewer shows it | No; add it when an application needs it. `showComputerScreen` has both | Solution Designer | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-006 | AC-001, AC-007 | `desktop.png` 1, 4 |
| REQ-002 | UC-002, UC-004, UC-007 | AC-002, AC-003, AC-005 | `desktop.png` 2 |
| REQ-003 | UC-003 | AC-004 | `desktop.png` 3 |
| REQ-004 | UC-004, UC-005 | AC-005, AC-006 | `checks.txt` |
| REQ-005 | UC-001 to UC-006 | AC-009 | `desktop.png` |
| REQ-006 | UC-007, UC-008 | AC-003, AC-008 | `checks.txt` |
| REQ-007 | UC-009 | AC-010 | SDK tests |
| REQ-008 | UC-001 to UC-006 | AC-011 | N/A |

## Architecture Phase Input

- Preserve: the published `showComputerScreen` contract; 986's bridge and viewer.
- Deferred to design: the component's exact contract, what the bare screen must newly offer it, where the style lives, the tests' stand-in computer.
- Verified in the architecture phase: ASM-001; Maximize under a CSS transform; the picture's surrounding colour.
- Known risk: a real phone and a real computer were not tried with the prototype.

## Readiness Check

### Content Ready For Approval

- Use cases, scope, requirements, criteria, scenario basis, evidence and decisions: Yes
- UI/UX approval recorded: Yes
- Content ready for approval: Yes

### Approved Basis Ready For Design

- Approval recorded: Yes
- Exact basis recorded: Yes
- Approved requirements package ready for architecture design: Yes
- Remaining blocker: none
