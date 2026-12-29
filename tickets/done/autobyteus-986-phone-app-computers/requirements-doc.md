# Requirements: see and take over an application's computer on the phone

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-004`
- Package identifier: `autobyteus-986-phone-app-computers`
- Request / ticket: autobyteus-986 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), in the user's words
- Requirements owner: Solution Designer
- Date: 2026-12-28
- Approved by and reference: `User`, 2026-12-28, in the Solution Designer's conversation, answering DEC-001 and DEC-002 with the prototype pictures in front of him: "Of course, this phone needs to be able to see and control the computers because … we have a job application … a marketing application … the other applications which all need the computer engine … the user needs to be able to … take over and see a screen", and "it would be nice the same style like how the current computers … I mean the UI styling can be like that. … You have like a feed [Fit], you have control, you have maximized stuff like that."
- The user's second message, same day and conversation: "exactly reuse the current … screen reviewer … is it possible to make it as components offered from the platform? … because currently the platform offers to also provide the chat components … Then any application can use the UI component provided by the platform. It's like reusable." Recorded as DEC-006; it confirms DEC-002 (a) and asks that every application gets it.
- Exact approved requirements baseline / solution revision: `SR-001`, with DEC-006 (`SR-002`)
- **Release: required.** After the merge this ticket releases a new beta, as `RELEASE.md` says (the user's word of 2026-12-28, said again the same day; DEC-007). Then it publishes the application SDK packages to npm, as `RELEASE.md`, "Application SDK packages (npm)", says (his word of the same day; DEC-008). The ticket is not finished before both are out. No stable release
- Behavior-defining supplements: `evidence/prototype/iphone-take-over.png` (approved with SR-001)

## Problem And Desired Outcome

- Problem: an application's agent works on its own computer and asks the user to take over for what only he can do (a sign-in, a captcha, a code). On the phone the application cannot show that computer: a paired phone is refused it, so the work stops until he is back at the desktop.
- Affected actors: the user on his iPhone or Android phone; applications that show their agents' computers (Marketing, Job Search).
- Desired outcome: in the application on the phone he sees the agent's computer, takes it over, acts on it (tap, scroll, type) and gives it back, at home and away.
- Definition of success: on iPhone and Android, a person signs in on a web page on an agent's computer from inside an application, with the phone alone.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | On the phone, the user opens an application's page that shows its agent's computer | The page lists its agents' computers and shows the picture, live | Computer gone or stopped: the page says so, as on the desktop | Changed | Refused: `computers.list()` ends in `COMPUTERS_UNAVAILABLE`, the page hides the screen (reproduced; investigation, Runtime findings) | Works as on the desktop | Supported Normal Scenario: the request; Marketing and Job Search pages |
| UC-002 | User | On that page he taps the application's **Take over** | AutoByteus's screen viewer opens over the application in Control; he taps, scrolls and types on the computer | Too many viewers, computer ended: the viewer's existing messages | New | No current supported behavior on the phone | As the steps say | Supported Normal Scenario: the request |
| UC-003 | User | In the viewer he goes back (arrow, Android back) | The computer is given back; he is on the application's page again, which shows it as given back | - | New | None on the phone | As the steps say | Supported Normal Scenario: "give it back" |
| UC-004 | User | In Control he pinches, or moves two fingers | The picture zooms (1x to 4x) and moves; **Fit** returns. Unzoomed, two fingers scroll the computer | - | Changed | Zoom only in View only; in Control a 1920x1080 screen's sign-in field is about 10 px high on a 390 px phone | As the steps say, in every screen the phone's viewer shows (also Computers) | Supported Normal Scenario: signing in from the phone |
| UC-005 | User | In Control he taps a field, then **Keyboard** | The keyboard opens; the picture moves so that the field stays in sight; what he types arrives | - | Changed | iPhone: the keyboard lies over the lower part of the picture (reproduced) | As the steps say | Supported Normal Scenario |
| UC-006 | User | On the application's page he taps the small picture | The same viewer opens in View only, where he can zoom to read | - | New | None | As the steps say | Supported Normal Scenario: "I cannot see it"; the picture is 390 px wide |
| UC-007 | System | The access ends while the viewer is open: the phone is removed, Phone Access is turned off, the application stops, restarts or its page reloads, the node restarts | The stream ends at once; the viewer closes back to the application's page or its message | - | New | The page pass already ends this way for the other phone routes | Same for computers | Supported Explicit Edge Scenario: node access model NA-11, NAS-72 to 74 |
| UC-008 | System | The phone locks or AutoByteus goes to the background during Control | On return the viewer connects again in View only | - | Passing through | Existing rule of the phone's viewer | Same as current | Supported Normal Scenario |
| UC-009 | Contract | An application built with an earlier SDK is used on the phone | It shows the picture and taps work in the page's own picture; typing needs the application rebuilt | - | New | Refused | As the steps say | Supported Normal Scenario: installed Marketing and Job Search |
| UC-010 | User | On the desktop he uses an application's computer | Unchanged: view, take over and type inside the page | - | Passing through | Works (autobyteus-752) | Same as current | Supported Normal Scenario |
| UC-011 | User | On the phone he opens **Computers** (the node's own desktop) | View, Control, clipboard, full screen | - | Passing through | Works (autobyteus-407, 739) | Same as current, plus UC-004 and UC-005 | Supported Normal Scenario |
| UC-013 | System | The page's small picture is shown and the phone is locked, or he uses another app, then comes back | The picture is live again by itself | Computer gone meanwhile: the page says so | New | None on the phone; the SDK's picture would end with "connection-failed" and stay away | As the steps say | Supported Normal Scenario: putting the phone away is everyday use; UC-008 does it for the viewer |
| UC-012 | Contract | A phone, or an application's page, asks for any other computer: one the user keeps, another application's, or a run's outside the application | - | Refused, as today | Passing through | Refused | Same as current | Supported Explicit Edge Scenario: NAS-77/78, ownership check |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| The phone lists and opens agents' computers from its own menu or a run | Unclear | He asked for computers inside an application; the phone's own list is FU-739-05's other half | Task text; follow-up `FU-001` |
| Two people control the same computer at once | Technically Possible but Unsupported/Contrived | One user; the last hand on it wins, as on the desktop | autobyteus-752 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-007, UC-009 and UC-013, and after the merge a new beta and the application SDK on npm (DEC-007, DEC-008). The phone's one existing screen viewer is reused; its changes (UC-004, UC-005) apply wherever the phone shows it.

### Out Of Scope

- The computers the user keeps, and a list of agents' computers in the phone's own menus.
- Changing Marketing or Job Search (their own repositories; `FU-002`): this ticket makes it possible for every application (DEC-007).
- A new way to reach the node from outside; the existing ways (Tailscale, VPN, company address) are used as they are.
- Changing what an agent may do while the user controls its computer.
- A ready-made viewer with its own buttons for an application's page on the desktop (`FU-003`).

### Non-Goals

- Sound, files or a camera from the phone to the computer.
- Fixing noVNC itself.

### Preserved Behavior Boundary

UC-008, UC-010, UC-011, UC-012; no credential in a URL except the existing page pass (NA-8); at most 4 streams per node and 2 per phone.

### Prerequisites

None.

### Review Authority

As the standard of this team: a blocking finding cites a requirement, criterion or use case above; new behavior is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A paired phone that has an application open may list, view and control the computers of that application's own agents, through that application's page only | UC-001, UC-002 | Must | The request | Prototype, iPhone app and Chrome at phone size | DEC-001 |
| REQ-002 | Every other computer stays refused to a phone and to an application's page | UC-012 | Must | Least access | Existing refusals and tests | DEC-001 |
| REQ-003 | That access ends at once when the phone is removed, Phone Access is turned off, the application stops or restarts, or the node restarts | UC-007 | Must | NA-11 | Existing page-pass rules | DEC-001 |
| REQ-004 | On the phone, taking over in an application opens AutoByteus's existing screen viewer over it, in Control, titled with the application's name; going back gives the computer back and tells the page. Every application gets it from the SDK's one computer-screen call, without building anything of its own | UC-002, UC-003 | Must | Keyboard, clipboard, full screen and zoom exist there; one way to handle a computer on the phone | Prototype | DEC-002, DEC-006 |
| REQ-005 | A tap on the application's picture opens the same viewer in View only | UC-006 | Must | The picture is too small to read | Prototype | DEC-002 |
| REQ-006 | In Control, two fingers belong to the picture: pinch zooms 1x to 4x, two fingers move a zoomed picture and scroll an unzoomed computer; one finger is the computer's. A two-finger gesture never clicks on the computer, and the next tap always arrives | UC-004 | Must | Small fields must be hit exactly | Measured: noVNC loses the tap after a pinch 3 of 3 times; with the prototype it arrives on iPhone and Chrome | DEC-002 |
| REQ-007 | While the phone's keyboard is open, the viewer uses the height left above it and keeps the last tapped place in sight | UC-005 | Must | On iPhone the keyboard covers the picture | Prototype, iPhone app | DEC-002 |
| REQ-008 | One computer uses at most one stream from the phone at a time: the page's own picture pauses while the viewer is open | UC-002, UC-006 | Must | Limit of 2 per phone; mobile data | Prototype: one stream open at a time | DEC-003 |
| REQ-009 | Applications built with an earlier SDK keep working on desktop and phone without a change | UC-009, UC-010 | Must | Installed applications | Pages built with the present SDK need only the two routes to show the picture | DEC-004 |
| REQ-011 | On the phone, the page's own picture comes back by itself after the phone was locked or AutoByteus was in the background; the application is not told of an end | UC-013 | Must | He reads the agent's screen in short looks | Same rule as the viewer's | DEC-009 |
| REQ-010 | The page pass and what is typed never reach a log | UC-001, UC-002 | Must | Passwords and codes are typed here | - | NA-8 |

## Acceptance Criteria

| AC ID | Related REQ | Use-Case IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Paired phone, application whose agent has a running computer | The page shows its live picture | Ended computer: the page's own message | Real node and real computer; iPhone app, Android app |
| AC-002 | REQ-001, 004, 006, 007 | UC-002, UC-004, UC-005 | Take over, pinch in, tap a field, Keyboard, type, tap a button | The text is in the field, which stays in sight; the button was pressed | - | iPhone app and Android app, on a 1920x1080 computer |
| AC-003 | REQ-004 | UC-003 | Back from the viewer (arrow; Android back) | The page shows the picture and **Take over** again; the computer has no controlling stream | From full screen, back first leaves full screen | iPhone, Android, automated phone browser |
| AC-004 | REQ-005 | UC-006 | Tap on the page's picture | The viewer opens in View only; nothing reaches the computer | - | Automated phone browser |
| AC-005 | REQ-006 | UC-004 | Ten pinches or two-finger moves, each followed by one tap | Each tap arrives once at its place; no other click on the computer | - | Automated phone browser; iPhone app |
| AC-006 | REQ-002 | UC-012 | A phone, and an application's page on it, asks for a kept computer, another application's and a plain run's | Refused as before | - | Node access tests |
| AC-007 | REQ-003 | UC-007 | With the viewer open: remove the phone; turn Phone Access off; restart the application; reload | The stream ends at once and the viewer is gone | Phone Access off: the viewer stays with its existing "not allowed" message, as in Computers | Node access tests; automated phone browser |
| AC-008 | REQ-008 | UC-002, UC-006 | Open and close the viewer | One stream from the phone while the viewer is open and while it is closed; during a hand-over at most two, for the moment the old one closes | - | Automated phone browser |
| AC-009 | REQ-009 | UC-009, UC-010 | A page built with the present SDK, on desktop and phone | Desktop unchanged; on the phone picture and taps work | - | Automated test with a page of the present SDK |
| AC-010 | REQ-010 | UC-001, UC-002 | View, control, a failed connection | No page pass in the node's log nor in anything AutoByteus or its SDK writes to a console; nothing typed in any log | The browser's own line about a failed WebSocket names its address and cannot be avoided; it stays on the phone | Test over the logs |
| AC-013 | REQ-011 | UC-013 | Picture shown in the page; lock the phone or leave the app for a minute; come back | The picture is live again without a tap; no error in the page | - | iPhone app, Android app; SDK test |
| AC-011 | REQ-001 | UC-001, UC-002 | The phone reaches the node through an address outside the home network | AC-001 and AC-002 hold | - | One run through the node's Tailscale or HTTPS way |
| AC-012 | REQ-006, 007 | UC-011 | The phone's Computers view | Everything as before, with zoom in Control and the keyboard behavior; in landscape too: a fitted picture stays fitted when Control connects and when full screen is left | - | Existing phone tests plus the new ones |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked supplement: `evidence/prototype/iphone-take-over.png`, `evidence/prototype/landscape-full-screen.png` (pictures of the running prototype in the real iPhone app and at phone size)
- Product design package: `N/A — not applicable`: no new screen, button or word; an existing screen appears in a new place and gains zoom
- Normative: the viewer over the application, its title (the application's name), the existing controls and words, **Fit** also in Control
- Illustrative: the application's page itself (a stand-in with Marketing's layout) and the sign-in page
- Product decisions that need the user: none open

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Application iframe contract "4" | Additive only: older pages and older hosts ignore the new messages | Dictation (autobyteus-39) did the same | Low |
| noVNC 1.7.0, unpatched | Its gesture handling is worked around from outside | A contract test pins the package | An upgrade could change it; covered by AC-005 |
| Marketing, Job Search | One rebuild with the new SDK for typing on the phone | Both use SDK `^0.7.0` | Their publishing needs the user's word |

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Android's app behaves as Chrome at phone size did | Not yet tried in the Android app | API/E2E, AC-002 | Open |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | May a paired phone see and control the computers of an application it has open? | Whoever holds the unlocked phone could use what is signed in on such a computer | (a) see and control; (b) see only; (c) stay refused. No reason beyond "phones come later" is recorded. The same phone may already control the node's whole own desktop, use the application and start agents | (a), limited to the open application's own agents' computers and ended by removing the phone. **The user chose (a).** It adds no power of a kind the phone does not have; (b) would not solve his problem | User | Decided |
| DEC-002 | How does taking over look on the phone? | New behavior on his phone | (a) AutoByteus's existing viewer over the application, with zoom also in Control; (b) keyboard and zoom inside each application's page: every fix needs every application rebuilt, and a password would pass through the application's page; (c) an extra button in AutoByteus's bar: a second way beside the application's own Take over | (a). **The user chose (a)**: the same style as the present Computers view | User | Decided |
| DEC-003 | Does the small picture stay live behind the viewer? | 2 streams per phone, mobile data | Pause or keep | Pause; it is covered anyway | Solution Designer | Decided |
| DEC-004 | What do applications built earlier get? | Marketing and Job Search are installed | Picture and taps, or nothing until rebuilt | Picture and taps at once; typing after a rebuild | Solution Designer | Decided |
| DEC-005 | In which mode does the viewer return after the phone was locked? | A forgotten Control | Control or View only | View only, the viewer's existing rule | Solution Designer | Decided |
| DEC-006 | Is the viewer a part that the platform offers to every application? | The user asked for it, as with the agent chat | (a) on the phone, AutoByteus's own viewer opened by the SDK's existing call: every application has it, and an improvement reaches all of them without a rebuild; (b) also a ready-made viewer with its buttons for an application's page on the desktop, like the agent chat: new look on the desktop, which needs his approval with pictures | (a) in this Task: it is what DEC-002 already does. (b) as its own Task directly after (`FU-003`), so that the phone is not held up. The user was told so on 2026-12-28 and may still ask for both together | Solution Designer; the user may change it | Decided |
| DEC-007 | What does this ticket deliver at its end? | The user's word is needed for a release | The user, 2026-12-28: "this ticket doesn't just reflect job or other vertical AI application. We just make it possible. … afterwards … this ticket needs to release the new beta. … Project task manager will send a message to the Linux computer." | The platform only, no application. After the merge this ticket releases a new **beta** as `RELEASE.md` says; no stable release. The Project Task Manager then tells the Linux computer | User | Decided |
| DEC-008 | Is the application SDK published to npm after that beta? | Applications need the new SDK for typing on the phone; `RELEASE.md` ships SDK changes after an AutoByteus release that carries them; a published version cannot be taken back | Publish after the beta, or later | Publish it right after the beta: without it the Linux computer cannot rebuild its applications. **The user chose this**, 2026-12-28: "this release should not only release our product to the beta but also release different like NPM libraries … whatever should be released, should be released" | User | Decided |
| DEC-009 | What happens to the page's small picture when the phone is put away? | It would end with an error each time | Leave it (every application handles it) or bring it back | Bring it back, as the viewer does (UC-008): found by the architecture review; everyday use on a phone | Solution Designer | Decided |

## Traceability

| REQ | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001, 002 | AC-001, 002, 011 |
| REQ-002 | UC-012 | AC-006 |
| REQ-003 | UC-007 | AC-007 |
| REQ-004 | UC-002, 003 | AC-002, 003 |
| REQ-005 | UC-006 | AC-004 |
| REQ-006 | UC-004 | AC-002, 005, 012 |
| REQ-007 | UC-005 | AC-002, 012 |
| REQ-008 | UC-002, 006 | AC-008 |
| REQ-009 | UC-009, 010 | AC-009 |
| REQ-010 | UC-001, 002 | AC-010 |
| REQ-011 | UC-013 | AC-013 |

## Architecture Phase Input

- Preserve: the page pass as the only credential in the stream's URL; ownership by run lookup; one viewer component; contract "4" additive.
- Deferred: the message shapes, where the viewer is mounted and closed, who owns two-finger gestures, how noVNC's current touch is cancelled.

## Readiness Check

- Content ready for approval: `Yes`
- Approval recorded: `Yes`; ready for architecture design: `Yes`
