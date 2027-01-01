# Requirements Document

## Document Status

- Status: `Approved` (SR-013, 2027-01-01): one tap folds, also with the keyboard open. The rest is delivered (SR-009, v1.5.24-beta.6).
- Package: `phone-fold-composer-836`; Task autobyteus-836 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: the project task manager (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`); the founder resumed the Task himself on 2027-01-01 in a smaller scope (his words: `product-design-request-2.md`).
- Requirements owner: Solution Designer
- **Approval of SR-013 (the founder, 2027-01-01, on v1.5.24-beta.6):** "it feels weird when I have to click like two tabs and then it was collapsed to the keyboard icon ... Why not one tab, right? Whenever I click the middle". About the rest: "your current implementation is super nice ... There's like a blue dot. That was perfect." ("Tab" is his voice input's "tap".)
- **Approval of the earlier baseline:**
  - The founder set the behavior (2027-01-01): "if I tap in the main screen area, then the chat component ... just goes into as a keyboard ... I want to do input again. I just click it again."
  - He approves a round through my own test (2026-12-14): "if you have validated by yourself then I would say it's automatic approve". Round 3 passed it (SR-008).
  - He left the icon to me ("you know the best in the industry") and needs no phone link for this round ("No, you don't have to switch tail scale on. No worries.").
  - All of this is within his direction, so I approved the baseline and told him.
- **Behavior-defining supplement:** the Product Team's UI/UX spec for round 3, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-fold-composer-836/ui-ux-spec.md`, with VIS-001 to VIS-008 and VIS-011 to VIS-014 beside it, except its two-tap rule (TR-004 and where it is repeated), which DEC-012 replaces (design repository `personal`, final commit 9871168d, reference 794f579e; tested by me, SR-010). Where it and this document differ, this document decides.
- December's requirements (UC-006, UC-010 to UC-016, AC-007, AC-008, AC-010, DEC-005, DEC-006) are in git history. Dropped IDs are not reused.
- Authorities read: `requirements-engineering.md`, `ticket-scope.md`, `reality-check.md`, `finding-the-cause.md` (2027-01-01).

## Problem And Desired Outcome

- **Problem:** on the phone, the message box always stands under a run's conversation and takes about a sixth of the screen.
- **Desired outcome:** a tap on the conversation turns the box into one small keyboard icon at the bottom right. A tap on the icon brings the box back, ready to type, with nothing lost. Phone only.

## Use Cases

"The box" is everything under the conversation: the message box with its notices.

| UC | Actor / trigger | Outcome | Status | Current behavior | Validity and evidence |
| --- | --- | --- | --- | --- | --- |
| UC-001 | A phone user reads a run and taps the conversation | The box folds into the icon; the conversation gets the room | New | The box is always open (S-01) | Normal; the founder's request |
| UC-002 | He taps the icon | The box is back with its text, files and skill tags, the cursor in its field and the keyboard open | New | — | Normal; the founder's request |
| UC-003 | He scrolls, swipes, presses long, clears a text selection, or taps something that acts on a tap (link, button, file, tool card, picture), or anywhere on an agent's request card | Only that happens; nothing folds | New (guard) | — | Normal; everyday reading |
| UC-004 | The agent works and the box is folded | Stop stands beside the icon, also when a draft waits; pressed, it shows it is stopping, then goes | New | Stop is in the box; with a draft, Send replaces it (autobyteus-925) | Normal |
| UC-005 | Text, files or skill tags wait in the folded box | The icon has a blue dot, and its spoken name says a draft waits | New | — | Normal |
| UC-017 | The keyboard is open, for the box or for a request card's field, and he taps the conversation | One tap closes the keyboard and folds the box, with the dot when a draft waits. To close only the keyboard he uses the phone's own way (Back on Android, the check mark on the iPhone): the box stays | Changed (SR-013) | The first tap only closes the keyboard, the second folds | Normal; the founder met it twice (2026-12-14, and on the beta). Every tap on the icon opens the keyboard, so each return to reading took two taps |
| UC-018 | He dictates into the box (starting, recording, transcribing) and taps the conversation | Nothing folds | New (guard) | — | Normal; the box is the only place that shows the recording (autobyteus-848) |
| UC-019 | The box is folded and he types an answer in an agent's request card | The icon and Stop step aside while the keyboard is up, so they don't cover the card's Send | New | — | Normal; request cards open with the box folded too |
| UC-020 | The box unfolds or grows, or the keyboard opens, while the latest message is in view | The latest message stays in view. A reader further up keeps their place | New | The box covers the last lines (blank screen in round 1) | Normal; the founder's first round |
| UC-021 | He taps the icon twice quickly while a draft waits | The box unfolds; nothing is sent | New (guard) | — | Normal; a double tap is a habit, and Send appears where the icon was |
| UC-022 | A message did not reach the node while the box is folded | The box opens with its draft and notice | New | The notice shows in the box (autobyteus-540) | Normal; one coincidence (the connection) |
| UC-007 | Anyone who uses the box | The form is exactly as today | Preserved | — | The founder: "you shouldn't change my agent input form because I need you like upload files context files" |
| UC-008 | Desktop user; iPad user | Unchanged; the box never folds | Preserved | — | Phone only, his request |
| UC-009 | A run without a box (read-only, an application's run, a computer that can't be reached, the Agent Builder's notice) | No icon | Preserved | No box | `AgentEventMonitor.vue:45-52` |
| UC-023 | Anyone who uses the node desktop's keyboard on the phone (autobyteus-986) | Unchanged | Passing through | `useKeyboardHeight.ts`, used by `MobileDesktopViewer.vue:200` | Its keyboard measure is extended for this ticket (design) |

### Rejected scenarios

- Remembering the fold for the next time a run opens: nobody asked for it. A run opens with the box open.
- Folding when a message is sent: not asked for.

## Scope Guardrail

- **In scope:** UC-001 to UC-005, UC-017 to UC-022.
- **Out of scope:** the form's look and functions; sending, attaching and stopping themselves; phone screens other than the run screen; a stable release; an App Store or Google Play review.
- **Release: one beta** (the founder, 2027-01-01; REQ-REL-001 below).
- **Follow-ups:** FU-001 to FU-005 (`follow-ups.md`).
- **Prerequisites:** none.

## Acceptance Criteria

Proof on the phone means the production `/mobile` build.

| AC | UC | Observable outcome | Proof |
| --- | --- | --- | --- |
| AC-001 | 001 | On a phone, in both orientations, one plain tap on the conversation (text, empty space, code, a table) folds the box into the icon at the bottom right | Component tests; a phone probe case |
| AC-002 | 003 | Each guard in UC-003 leaves the box open. A tap on a choice in a request card picks it and does not fold | Component tests; a phone probe case |
| AC-003 | 002 | The icon brings the box back with its text, files and skill tags, and its field has the focus within the same tap | Component tests; a phone probe case |
| AC-004 | 017 | With the keyboard open, one plain tap on the conversation closes the keyboard and folds the box. The icon then stands at the bottom right, with the dot when a draft waits, and the draft is unchanged. The same holds while he types in a request card. After Android's Back, one tap folds too. A second tap right after the first changes nothing | Component tests; Android emulator with its real keyboard, in Chrome and in the Android app; iOS Simulator with its software keyboard |
| AC-005 | 004 | Folded and working: Stop is left of the icon, with and without a waiting draft. Pressed, it shows "Stopping…", then goes when the run stops | Component tests; a phone probe case |
| AC-006 | 005 | The dot and the spoken name show for text other than spaces, for files, and for skill tags, and for nothing else | Component tests |
| AC-017 | 020 | At the latest message, unfolding, a growing box and an opening keyboard keep the latest message in view, and the run's header stays on the screen. Further up, the place is kept | Android emulator, in Chrome and the app; a phone probe case |
| AC-011 | 018 | No tap folds from the press on the microphone until the text is in the box | Component tests |
| AC-012 | 019 | With the box folded and the keyboard up for a request card's field, the icon and Stop are away until the keyboard has gone | Component tests; Android emulator |
| AC-013 | 021 | A fast double tap on the icon with a draft waiting unfolds the box and sends nothing; the field keeps the focus | A phone probe case |
| AC-014 | 022, 009 | A message that did not reach the node opens the box. Another run opens with the box open. A run without a box has no icon | Component tests |
| AC-015 | 001 | Folded, the last message can scroll clear of the icon, also with the Largest text size | A phone probe case |
| AC-009 | 007, 008, 023 | The form's files have no diff. The desktop and iPad never fold. The viewport setting is back to normal on every other phone screen. The node desktop's keyboard tests pass unchanged | Diff; component tests; existing tests |
| AC-016 | 002 | On an iPhone, the tap on the icon opens the keyboard | iOS Simulator with its software keyboard; the founder's check on his phone (DEC-007) |

## Release

**REQ-REL-002: a second beta carries the one-tap change (SR-013).** The founder, 2027-01-01: "remember we need to do a beta releas thanks". This is his word for that beta; don't ask him again for it. The delivery engineer cuts it after the merge, under the same rules as below; AC-018 and AC-019 apply to it again. REQ-REL-001 is met by v1.5.24-beta.6.

**REQ-REL-001: one beta release carries this change.** The founder, 2027-01-01: "please write in the requirement, we need one beta review for this, a beta release for this."

- After validation and the merge into `personal`, the delivery engineer cuts one beta with `RELEASE.md`. This is the founder's word for that beta; don't ask him again for it.
- It happens once. If a beta that another ticket cuts first already contains this change, that beta meets this requirement.
- A stable release, and anything sent to Apple's or Google's review, still needs his own word.

| AC | Observable outcome | Proof |
| --- | --- | --- |
| AC-018 | A published beta contains this change: the GitHub pre-release with the Android app, the TestFlight upload and the server image, each checked as `RELEASE.md` says | The release report |
| AC-019 | The founder is told the beta's version and how to try the fold on his phone | The delivery result; the Solution Designer tells him |

## Experience

- The icon is a keyboard in a 44 px white circle at the bottom right; Stop is the box's own red Stop, left of it. Exact sizes, colors, places and words: the Product spec.
- English and Chinese words for the icon's spoken name.

## Data Continuity

Nothing is stored. The draft stays on the run's `AgentContext`, as today.

## Decisions

| ID | Question | Decision and reason | Owner |
| --- | --- | --- | --- |
| DEC-002 | Can the draft survive the fold? | Yes. The run's context owns it; the box stays mounted and hidden | Solution Designer (evidence) |
| DEC-003 | Which devices? | Phones: the screen's shorter side, or the window, is under 600 px. iPads keep the box | Solution Designer with Product |
| DEC-004 | Change the input form? | No | The founder, 2026-12-14 |
| DEC-007 | How is the iPhone proved? | The team has no iPhone. The Simulator shows that the software keyboard opens; the founder checks his phone with the beta. Left unproven until then: a real iPhone. Low risk: the field gets the focus inside the tap, which is what Safari asks for | Solution Designer |
| DEC-012 | How many taps fold the box while the keyboard is open? | One. Two taps had been my choice, so that a tap away from the keyboard would not hide the draft at once. The dot already says that a draft waits, and the icon brings it back in one tap | The founder, 2027-01-01 |
| DEC-008 | Which icon? | The keyboard. A pencil means "write something new" or "edit" here and in other apps | Solution Designer, left to me by the founder |
| DEC-011 | AC-003 and AC-006: how are skill tags proved on the phone? | By the component tests. The phone's run screen offers no skill tags today (`MobileRunTargetView.vue` passes no `skill-tagging`; only the desktop's `AgentWorkspaceView.vue` does), so no one can have one waiting there. Text and files are proved on the production `/mobile` build. No tag is injected into a phone test | Solution Designer |
| DEC-010 | Is it released? | Yes, one beta after the merge. He tries it on his phone there | The founder, 2027-01-01 |
| DEC-009 | Product's three additions (stay at the latest message; half a second without taps on the returned box; the tap is not handed to Chrome's search panel) | Accepted. The first repairs the founder's blank screen; the second prevents an unfinished message from being sent, which can't be undone; the third keeps Google's panel from covering the icon in Chrome, a supported way to open `/mobile` | Solution Designer |

## Assumptions And Risks

- Dictation has been tried only with a simulated microphone; the rule reads the voice store's state, which existing tests cover.

## Readiness

Ready for design: all use cases have a basis, every criterion has a proof, and no decision waits for the founder.
