# Requirements — pictures in an agent's chat answer (autobyteus-1002)

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-004`
- Package identifier: `chat-answer-images-1002`
- Request / ticket: autobyteus-1002, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-29
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the messages in the Solution Designer's conversation of 2026-12-29: the one with the first handoff, and the one that explains the simpler solution ("wait until your finger is up and the page is still"); for SR-004, the one that explains the picture that stayed away after a swipe
- Exact approved requirements baseline: `SR-004` (`SR-003`, with REQ-003 made precise and AC-014 added; `SR-003` is `SR-001`, with UC-008, REQ-008, DEC-006, DEC-007, AC-012 and AC-013 added, and UC-004, REQ-003, REQ-004, AC-004, AC-006, AC-007 made precise)
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: an agent puts a picture in its answer by its file path (`![...](/abs/file.png)`). The desktop app on the same computer shows it. The phone shows a broken-image icon with the picture's name. A desktop window that does not share the files of the node's computer fails too.
- Affected: Ryan, who reads most answers on the phone; anyone in a desktop window on another node or in a browser.
- Desired outcome: the picture shows there as it does in the desktop app on the same computer.
- Observable success: the same answer shows its pictures on the phone, in a desktop window on this node, in one on another node, and in a browser window.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person opens a run's conversation on the phone; a message has pictures by absolute path or `file://` | The pictures show in the message, in order, as they arrive | A picture that cannot be read shows icon + name; the others still show | Changed | Broken: the page asks its own address for the path, without the key, 401. A `file://` picture gets no address at all. Reproduced, INV-01 | Pictures show | Supported Normal Scenario: Ryan's report with screenshots |
| UC-002 | User | The same conversation in a desktop window that does not share the node's files: a window on another node, or a browser | As UC-001 | As UC-001 | Changed | Broken: the window's own page comes back instead of the picture. Reproduced, INV-02 | Pictures show | Supported Normal Scenario: the Task asks for both |
| UC-003 | User | The same conversation in the desktop app on the node's own computer | As UC-001 | As UC-001 | Refactored | Shows, read from the computer's disk by the window (Ryan's screenshot; read in code) | Same as current | Supported Normal Scenario |
| UC-004 | User | A person reads a conversation that stands at its latest message while pictures arrive; or has scrolled up to read | At the latest message: it stays there. Scrolled up: what they read does not move | — | Changed | With pictures loaded after the text, the feed ended 886 px above the newest message (prototype A, INV-04) | Stays at the latest message; the line a person reads below a picture stays where it is on the screen. A picture that is itself on the screen opens in place | Supported Normal Scenario: every phone conversation with pictures, once UC-001 works |
| UC-005 | User | A run that another node runs; its message names a picture by path | The path is that node's: this node's file at the same path is never read. Icon + name | Same | Changed | This node was asked for the path (401), INV-03 | Not read; icon + name | Supported Normal Scenario: file links have the same rule (autobyteus-471 REQ-003) |
| UC-006 | User | Pictures from the web (`http(s)`), `data:`, `//host/…` or a relative path | As today | As today | Passing through | `direct`, unchanged | Same as current | Supported Normal Scenario |
| UC-007 | User | Pictures in a Markdown file preview (workspace-relative), and media files attached to messages (`MediaSegment`) | As today | As today | Passing through | `docs/content_rendering.md`, "Workspace-Relative Images" | Same as current | Supported Normal Scenario: they use the loader this ticket changes |
| UC-008 | User | A person opens something in a message ("Thinking", "Full message", an error's details) and reads it, at the latest message too | It opens where it stands; the person scrolls down in it to read on | — | Passing through | What was tapped stays on the screen: 0 px on the base in Chromium and WebKit (API-06) | Same as current, also while pictures arrive | Supported Normal Scenario: API/E2E API-06, API-10; code review CR-1 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Raw HTML `<img src="/abs…">` in an answer | Technically possible, rare | Agents write Markdown pictures; the HTML form is rare in past work journals | Search of past work journals; FU-002 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005, for every message kind of a run's conversation (answer, thinking, message from another agent, system notice).

### Out Of Scope

- Any change to the server, to its routes or to what a paired phone may read.
- Showing the pictures of a run on another node (FU-001).
- Pictures by relative path and raw HTML pictures (FU-002): they do not show on the desktop today either.
- Pictures in the Messages view (FU-003).
- Opening a conversation picture larger on the phone (FU-004).
- A release.

### Non-Goals

- Smaller copies of pictures for slow links: the phone reads the file as it is.
- Keeping pictures on the phone for offline use.
- Holding the place for content that is not a picture named by a file path: web pictures, message media, opened sections. They behave as today.

### Preserved Behavior Boundary

UC-003, UC-006, UC-007, UC-008. The feed's own rule for following the latest message stays as it is on the base. The phone's key is sent only in a request header, never in an address.

### Prerequisites

None.

### Review Authority

- A blocking finding cites a requirement, acceptance criterion or use case above.
- New product behavior, policy or promise is a `Requirement Gap` and needs approval first.
- An adjacent concern is a follow-up, not a correction of this ticket.
- A reviewer's comment does not change these requirements; the Solution Designer does.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A picture that a conversation message names by an absolute path or a `file://` address shows in every window of the node: phone, desktop app, a window on another node, browser | UC-001, UC-002, UC-003 | Must | The reported bug | Prototype D: phone and desktop-window cases pass | Task |
| REQ-002 | A paired phone reads nothing it cannot read today, and its key never appears in an address | UC-001 | Must | Task constraint | Prototype uses the existing read route; key seen only in the header | Task |
| REQ-003 | Several pictures in a message show one after another, in order, each as soon as it has arrived. A picture above what the person sees may wait until the finger is up and the page is still; one that arrives at the latest message may wait while a finger is on the conversation. Lifting the finger ends the wait, also when the text under it has been written anew meanwhile. A picture that is shown stays shown while others arrive and while the message grows | UC-001, UC-002 | Must | On an 8 Mbit/s link four 1.6 MB pictures otherwise show nothing for 7 s | Prototype C: 1.9, 3.5, 5.2, 6.9 s; INV-20 | DEC-001, DEC-007 |
| REQ-004 | A conversation that stands at its latest message stays there when a picture arrives. For a reader below an arriving picture, the line they read stays where it is on the screen, in every browser the product runs in | UC-004 | Must | Otherwise pictures push the text out of view | INV-14 to INV-17: 0 px in Chromium, WebKit 26.0 and iOS 26.1 | DEC-002, DEC-006 |
| REQ-005 | A picture that cannot be read (missing, or closed to the phone) shows the icon and its name; the other pictures still show | UC-001, UC-002, UC-003 | Must | Today's look for a failed picture | Prototype D: 404 | DEC-003 |
| REQ-006 | For a run that another node runs, this node reads no file for its pictures; the icon and name show | UC-005 | Must | This node may hold a different file at that path | Prototype A and D: no read | DEC-004 |
| REQ-007 | Web, `data:`, `//host` and relative pictures, Markdown file previews and message media behave as today | UC-006, UC-007 | Must | Preserved behavior | Existing specs | Scope |
| REQ-008 | What a person opens in a message stays where they opened it, and a person who scrolls down in it to read on is not moved by a picture that arrives | UC-008 | Must | Preserved behavior that the first solution broke | INV-15 | CR-1 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | Phone page, production bundle, paired phone; an answer with pictures by absolute path (one with a space in its name) and by `file://` | Every picture shows at its real size | The key is in a request header only; no 401 or 403 | Phone probe case |
| AC-002 | REQ-001 | UC-002 | A desktop window that does not share the node's files | The pictures show | — | Probe case; say what stands in for the window |
| AC-003 | REQ-001 | UC-003 | The real desktop app of the worktree build with its embedded node | The pictures show | — | Isolated desktop instance |
| AC-004 | REQ-003 | UC-001 | Phone at 8 Mbit/s; four pictures of about 1.6 MB | At the latest message each shows as it arrives, in order; the first in well under the time of all four | A shown picture is never blanked | Phone probe case with times |
| AC-005 | REQ-003 | UC-001 | An answer keeps growing after its picture is shown | The picture stays and is read once | — | Component test |
| AC-006 | REQ-004 | UC-004 | The feed stands at the latest message; pictures arrive, also when they are the last thing in it and when one is named twice | 0 to 40 px from the bottom in every frame | — | Phone probe case |
| AC-007 | REQ-004 | UC-004 | The reader has scrolled up; pictures arrive **above** what they read | The line they read stands at the same place on the screen (1 px or less) in every frame | A picture that is on the screen opens in place | Phone page in Chromium and WebKit; measure the line on the screen, not `scrollTop` |
| AC-008 | REQ-005 | UC-001 | One picture's file does not exist, between two that do | Icon and name for it; the other two show | A file closed to the phone (403) looks the same | Phone probe case; the 403 may be a component test |
| AC-009 | REQ-006 | UC-005 | A run on another node names a path that also exists on this node | No request for that path; icon and name | — | Phone probe case |
| AC-010 | REQ-007 | UC-006, UC-007 | Web, `data:`, `//host`, relative pictures; workspace-relative pictures in a file preview; message media | As before | — | Existing and new unit tests |
| AC-012 | REQ-008 | UC-008 | At the latest message, tap "Thinking"; then scroll down in it while its own pictures above the reader arrive | The tapped header does not move; the line read stays (1 px or less) | "Full message" opens in place too | Phone page in Chromium and WebKit; desktop app |
| AC-013 | REQ-004 | UC-004 | iOS: pictures above arrive while a finger drags the page, and while the page glides after a fling | The page follows the finger and glides on as without pictures; no jump | The pictures are in place once the page is still | iOS simulator with a real drag and fling |
| AC-014 | REQ-003 | UC-001, UC-004 | The agent is still writing; the person touches the text being written, rests or swipes, and lifts the finger; then a picture arrives. Once at the latest message, once with the picture above a reader who swiped up | The picture shows without another touch: at the latest message as soon as it has arrived, above the reader once the page is still | The same when the system takes the touch over (`touchcancel`) | Component test for both ends of a touch; phone page in Chromium and on the iOS simulator with a real touch |
| AC-011 | REQ-002 | UC-001 | The finished change | No file under `autobyteus-server-ts/src` changed | — | Diff |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, without Product Design: no new screen, control or text. Pictures use the look they have on the desktop, and a failed one uses the browser's icon and name as today.
- Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Conditions | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, AC-001, AC-011 | Security | The phone's key only in a header; no new route or permission | Phone | Request log of the probe |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| `GET /rest/node-files/content?path=` | Stays as it is: the phone may use it; it refuses AutoByteus's own files to phones | `autobyteus-server-ts/src/api/rest/node-files.ts`, `user-file-reply.ts:81-93`, `api/security/phone-permissions.ts:17` | None found |

## Supplemental Artifacts

None that define behavior. Evidence is listed in `investigation-notes.md`.

## Assumptions

| ID | Assumption | Why | Validation / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | In the real desktop app the window's key is added to picture requests | UC-003 moves from disk to the node's route | AC-003 on an isolated desktop instance / API/E2E | Confirmed: API/E2E API-05 (AC-003) |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How do several pictures arrive on a slow link? | Ryan reads on the phone | All at once: 7.0 s of nothing. All in parallel: all arrive at 6.6 s. One by one: 1.9, 3.5, 5.2, 6.9 s | One by one: same total time, first picture much sooner, in reading order | Solution Designer | Decided |
| DEC-002 | Who keeps the feed at the latest message when a picture arrives? | Without it the fix leaves the newest text 886 px out of view | Leave it, or follow | Hold it, by correcting the place in the step that puts the picture in. The first answer, a wider follow rule, broke UC-008 (CR-1) | Solution Designer | Decided |
| DEC-003 | What shows for a picture that cannot be read? | — | Today's icon and name, or a new message | Keep today's look; no new text needed | Solution Designer | Decided |
| DEC-004 | A run on another node | This node may hold another file at that path | Read here (wrong file), fetch from the peer (new contract), or refuse | Refuse, as file links do; fetching is FU-001 | Solution Designer | Decided |
| DEC-005 | Should the desktop app on the same computer keep reading from disk? | One path or two | Two paths by window, or the node's route everywhere | The node's route everywhere: one rule, and the window need not share the node's disk | Solution Designer | Decided |
| DEC-006 | Who holds the reader's line where the browser does not (iPhone)? | Ryan reads on the phone; 660 px off the screen (CR-2) | Leave it out for iOS 26 and older; or correct it in code | Correct it: the iPhone is the main case of this ticket, and the correction is one measured step | Solution Designer | Decided |
| DEC-007 | What about a finger on the screen? | iOS drops a correction made under a finger, and stops a glide at one (INV-16) | Correct anyway; or let the picture wait until the page is still | Wait. A picture above the view waits unseen; one at the latest message shows its name only while the finger is down | Solution Designer | Decided |

## Traceability

| Requirement | Use Cases | Acceptance Criteria |
| --- | --- | --- |
| REQ-001 | UC-001, 002, 003 | AC-001, 002, 003 |
| REQ-002 | UC-001 | AC-001, 011 |
| REQ-003 | UC-001, 002, 004 | AC-004, 005, 014 |
| REQ-004 | UC-004 | AC-006, 007, 013 |
| REQ-005 | UC-001, 002, 003 | AC-008 |
| REQ-006 | UC-005 | AC-009 |
| REQ-007 | UC-006, 007 | AC-010 |
| REQ-008 | UC-008 | AC-012 |

## Architecture Phase Input

- Paths to map: UC-001 to UC-008.
- Constraints: no server change; the key only in a header; one decision for "this path is on another node".
- Risk to verify: ASM-001.

## Readiness Check

- Use cases, scope, non-goals, requirements, criteria, scenario basis, decisions and assumptions recorded: `Yes`
- Product design: `N/A`
- Content ready for approval: `Yes`; remaining blocker: none
- Approval and exact basis recorded: `Yes`; ready for architecture design: `Yes`
