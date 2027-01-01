# Requirements Document

## Document Status

- Status: `Draft` (reopened 2027-01-01 in a smaller scope, SR-007; the December approval covers the December design only)
- Current solution revision ID: `SR-001`
- Package identifier: `phone-fold-composer-836`
- Request / ticket: autobyteus-836 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), with the founder's words verbatim in the Task (2026-12-14)
- Requirements owner: Solution Designer
- Approved by and reference:
  - The founder confirmed the behavior (round 1: "our agent inputs becomes like a keyboard icon when I click it again it goes back again you know that's the behavior").
  - He delegated the round-2 approval to the Solution Designer's validation (2026-12-14: "if you have validated by yourself then I would say it's automatic approve"). My validation of 103cd6a7 is in SR-002.
  - The requirements are within the direction.
- Behavior-defining supplements: the Product Team's approved UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md`, with VIS-001…011 in `visual-references/`. Design repository `personal` @ 315a48e2; approved revision 103cd6a7; source pin b8485fcf1b. Its transitions TR-001…010 and its Implementation Fidelity Boundary are normative.

## Problem And Desired Outcome

- **Problem:** on the phone, the message box is always open at the bottom of a run's conversation and takes about a sixth of the screen (S-01).
- **Desired outcome:**
  - a tap on the conversation folds the box into a small keyboard-like button at the bottom right;
  - a tap on the button brings the box back, with nothing lost;
  - phone only.
- **Definition of done (Task):** the founder sees how it behaves (screens) before it is built and checks it on his phone. Nothing is released without his word.

## Scope Since SR-007 (2027-01-01, the founder: "this ticket is just about, if I tap in the main screen area ...")

- **In:** UC-001 to UC-005 (fold, unfold, what never folds, Stop while folded, the waiting dot), with UC-007 to UC-009 preserved.
- **Out:** UC-006 and UC-010 (setting rows) become follow-up FU-003. The keyboard setting on every `/mobile` screen (AC-007, UC-011 to UC-016, DEC-006) is dropped; a blank screen after unfolding is solved on the run screen only.
- **Open, with the Product Team (`product-design-request-2.md`):** the icon (keyboard or pencil); the fold during dictation (848), with a draft while the run works (925), and around agents' request cards.
- The rows below are December's and are revised when the new design is approved.

## Use Cases

| UC | Actor / Trigger | Steps And Outcome | Status | Current | Desired | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Phone user reading a run | Tap the conversation (not a link or control) → the box folds into the bottom-right button; the conversation gains the room | New | Box always open | As described | S-01, S-03 |
| UC-002 | Phone user | Tap the button → the box opens with the draft, attached files and skill tags as they were | New | — | As described | S-05 |
| UC-003 | Phone user scrolling, selecting text, or tapping a link, file, tool card or button in the conversation | No fold | New (guard) | — | No accidental fold | Task leads |
| UC-004 | Phone user while the agent works | Stop stays reachable when folded (how: Product design) | New | Stop is in the box (S-06) | Reachable | S-06 |
| UC-005 | Phone user with a draft or files waiting | The folded button shows that something is waiting | New | — | Shown | Task leads |
| UC-006 | Phone user (Switch model card after a failed turn; same rows in New run) | Labels like "Runtime" do not break mid-word, and values show as much as fits | Fix in passing | "Runti / me"; values cut short (S-01, S-07) | Readable | S-01 |
| UC-007 | Phone user | The input form (Context Files row with "(drag, paste, or upload)" and +, the thumbnails, the hint) stays exactly as today; only the whole form folds | Preserved (founder, 2026-12-14: "you shouldn't change my agent input form because I need you like upload files context files") | Today's form | Unchanged | S-01; founder's screenshot 2026-12-14 |
| UC-008 | Desktop user | Unchanged | Preserved | — | — | S-03 |
| UC-009 | Read-only run, or a run an application owns | No box today; no button | Preserved | — | — | S-03 |
| UC-010 | Phone user on New run, a run's Settings, a choice or text sheet, or an application's settings | The same setting rows (`MobileSettingRowShell`) show whole labels and values with the rest of the row (UC-006's change passes through) | Passing through (found in design, A-07) | Rows as today | Whole labels; values use the rest of the row | investigation A-07 |
| UC-011 | Phone user pairing by pasting a link (`MobilePairingBootstrap.vue:74`) | With the keyboard up, the paste field and its button stay visible above the keyboard; the page resizes | Passing through (ARCH-REV-001 AR-001) | Page pans in Android Chrome | Resized; field and button visible | AR-001 |
| UC-012 | Phone user on New run (`MobileRunSetup.vue:10`) and its sheets: choice-sheet search (`MobileChoiceSheet.vue:21`), text sheet (`MobileTextSheet.vue:20`); the same sheets open from a run's Settings and the Switch model card | With the keyboard up, the screen's header or the sheet's title and the focused field stay above the keyboard | Passing through (AR-001) | Pans | Resized | AR-001 |
| UC-013 | Phone user configuring an application (`MobileApplicationConfigure.vue:69`) | With the keyboard up, the header and the field stay visible | Passing through (AR-001) | Pans | Resized | AR-001 |
| UC-014 | Phone user searching Files (`MobileFiles.vue:7`) | With the keyboard up, the search field and the bar stay; the results fill the space above the keyboard | Passing through (AR-001) | Pans | Resized | AR-001 |
| UC-015 | Phone user controlling the node desktop with the keyboard (Control; `MobileNodeDesktop.vue:121-133`) | With the keyboard up, the screen bar stays; the remote picture refits, whole, into the space above the keyboard (Control never zooms: `usePictureZoom.ts:31`); taps on the picture still land at the right desktop point after the refit; typing reaches the node | Passing through (AR-001); the Solution Designer's decision DEC-006 | Pans: the bar slides off, and the keyboard covers the picture's lower part | Resized and refit, no code change | AR-001 |
| UC-016 | Phone user pasting into the node desktop's clipboard (`MobileNodeDesktopClipboard.vue:17,84-95`) | The paste row with Send stays in view: its existing keep-in-view on `resize`/`visualViewport` resize still applies | Passing through (AR-001) | Kept in view | Unchanged | AR-001 |

## Scope Guardrail

- **Out of scope:**
  - the desktop composer;
  - message sending, attachments and stop behavior themselves;
  - releases.
- **Non-goals:**
  - a new composer design beyond folding, and the two fixes in passing.
- **Preserved:**
  - UC-008 and UC-009;
  - every draft and attachment rule (the context owns the draft, S-05).

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Do the screens go to the Product Team first? | The Task's "Done when" says the founder sees how it behaves (screens) before it is built. That is a product-experience request. **Decided:** a Product Design request (New Request), with these use cases and leads. | Solution Designer | Decided |
| DEC-002 | Can the draft survive folding? | The context owns the draft text, files and skill tags (S-05), so hiding the box loses nothing. **Feasible.** | Solution Designer | Decided (evidence) |
| DEC-004 | Change the input form on the phone? | The founder said no (2026-12-14, verbatim in UC-007). **Decided by the founder:** the form is unchanged; only folding is added. | Founder | Decided |
| DEC-003 | Which devices? | The founder said "mobile phone". The phone UI also runs on iPad, and iPad landscape has its own split layout. Recommendation for the Product Team to confirm: phone widths. iPad keeps the open box unless the design shows a reason. | Product / founder | Open (in the brief) |

## Acceptance Criteria

| AC | UC | Observable outcome | Verification |
| --- | --- | --- | --- |
| AC-001 | UC-001, UC-003 | On a phone (shorter side < 600 px or window < 600 px), a plain tap on the conversation folds the box into the 44 px keyboard button (VIS-002). Scroll, swipe, long press, clearing a selection, and taps on controls (TR-002) never fold. | Component tests plus a browser sweep with touch |
| AC-002 | UC-002 | The button brings the box back as it was, focused in the same tap. Draft, files and skill tags are kept. | Component tests; Android emulator walk |
| AC-003 | UC-001 | With the keyboard up (focus plus `visualViewport` reduced), the first tap only closes it. After Android Back (keyboard gone, focus kept), one tap folds. | Android emulator walk with Gboard |
| AC-004 | UC-004 | While the run works and the box is folded, Stop sits left of the button. Stopping shows a spinner, then Stop goes away (VIS-004/005). | Component tests; sweep |
| AC-005 | UC-005 | A dot shows for text (ignoring whitespace), files or skill tags (VIS-003). The accessible name says the draft is waiting. | Component tests |
| AC-006 | UC-001 | Folded, the conversation gets 60 px of room at its end; the last message ends above the button (VIS-006). | Sweep |
| AC-007 | UC-002, UC-011…016 | With the keyboard up, in Android Chrome and in the Android app, each keyboard-taking `/mobile` screen meets its use case's outcome (UC-002, UC-011…016): header or sheet title kept, focused field visible, the node desktop refit and its taps right (VIS-007/008). | Android emulator walk, in Chrome and the Android app, over the run screen, pairing paste, New run with its sheets, application configure, Files search, node desktop Control and clipboard paste; plus iOS Simulator on the run screen, New run and node desktop Control |
| AC-008 | UC-006 | Setting-row labels never break inside a word. Values take the rest of the row, cut with "…" (VIS-009/010). | Component tests plus screenshots at Largest, 360 and 412 px |
| AC-009 | UC-007, UC-008, UC-009 | The box's form is unchanged; the desktop is unchanged; no button on read-only, application-owned or unreachable runs; iPad keeps the box (VIS-011); opening another run or widening resets the fold (TR-010); a not-delivered notice opens the box (TR-008). | Component tests; a file diff of the form components |
| AC-010 | R-001 | On a real iPhone, the unfold tap opens the keyboard. | The founder's device check (no iPhone available to the team; DEC-005) |

DEC-006 (Solution Designer, UC-015): with the page resized for the keyboard, the node desktop in Control refits its picture into the space above the keyboard. Control has no zoom, so nothing the user set is lost, the whole remote screen stays visible while typing, and the bar stays. **Decided:** keep this (no code change); the walk proves taps map correctly after the refit. If they do not, it is a Design Impact (fallback F-1 in the design).

DEC-005 (Solution Designer, the proof of AC-010): the team has no iPhone, but this Mac has the iOS Simulator with its software keyboard. **Decided:** the evidence is an iOS Simulator run of the iOS app (the unfold tap shows the software keyboard), plus the founder's device check on a real iPhone. The focus stays synchronous in the tap, which is Apple's condition for the keyboard.

## Readiness

`Approved`: the requirements and the supplement are ready for design.
