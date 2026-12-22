# Requirements Document — Voice Input in the shared app agent chat

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-002
- Package identifier: app-chat-voice-input-39
- Request / ticket: autobyteus-39 (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`)
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: `Solution Designer within the direction (user informed)`; the Task says "The team owns the solution". No decision needs the user (Decisions)
- Exact approved requirements baseline / solution revision: SR-002, this file (SR-001 plus DEC-005: REQ-006, REQ-007, REQ-008, UC-004, UC-007 and AC-001, AC-006 to AC-008)
- Behavior-defining supplements and their approved versions: none

Note on IDs: this Task's key `autobyteus-39` is also cited in the repo for older, unrelated work (the page isolation of 2025/26). In code comments cite this ticket as `autobyteus-39 (app chat voice)`.

## Problem And Desired Outcome

- Problem: with Voice Input on, a user can speak to an agent in AutoByteus but must type to the agent inside an application. The app chat has no microphone.
- Affected actors: users of apps with the shared chat panel (Lead Radar and others); application developers.
- Desired outcome: the shared chat panel offers the same dictation as AutoByteus's own message box, when Voice Input is enabled and available.
- Observable definition of success: in Lead Radar's chat, built with the new SDK and opened in the new AutoByteus, the user speaks, sees the words in that search's message box, edits them and sends as usual.

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| App user | Speak instead of type | Words in the box of the chat they are in, never sent by themselves | Always knows when the microphone is on; can discard |
| App developer | Pick up the feature | Works in `mountAgentChat` with no source change | Documented versions and rebuild |
| AutoByteus | Keep apps isolated | The app gets text only | No microphone, audio, device list, voice settings or node API for the app |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | User clicks the microphone in an app's chat | click -> speak -> Stop -> words appended to the box -> edit -> Send | UC-003, UC-004 | New | No current supported behavior; the SDK panel has a box and Send only (`agent-chat-view.ts`) | As described | Supported Normal Scenario; the Task |
| UC-002 | User | User opens an app chat while Voice Input is off, missing, not ready, or the host cannot record | Chat opens without a microphone; typing and sending work | - | New | Same chat, no microphone | As described; it appears or goes when availability changes | Supported Normal Scenario; platform rule (`VoiceInputButton.vue`, `isVoiceButtonShownFor`) |
| UC-003 | User | Permission denied, microphone missing or lost, no speech, or transcription failed | AutoByteus shows its usual message; box unchanged; user can type, send or retry | is itself the refusal | New | In AutoByteus: localized toasts (`voiceInputStore.ts`) | Same messages for the app chat | Supported Normal Scenario; the Task ("denied") |
| UC-004 | User | User cancels, or changes chat, closes the chat, reduces it to its bar, leaves or reloads the app, or stops it, during a dictation; or opens one of AutoByteus's own menus, panels or questions over the app while the microphone is on | Recording discarded, microphone off; no words land anywhere | - | New | In AutoByteus: leaving the draft discards | As described | Supported Normal Scenario; the Task |
| UC-005 | User | User switches between conversations in one panel with unsent text | Each conversation shows its own unsent text | - | Changed | One box for the whole panel: text written for search A stays when search B is shown (`agent-chat.ts` `setConversation` leaves the box) | Each conversation keeps its own unsent text while the page is open | Supported Normal Scenario; Lead Radar uses one panel for all searches (`app.ts` `showSearchInChat`) |
| UC-006 | User | An application starts a recording | AutoByteus itself shows that the microphone is on for that app, with Cancel | - | New | - | As described | Supported Explicit Edge Scenario; the Task ("respect ... application isolation") |
| UC-007 | Contract | An app page asks for dictation without a recent user click or key press, while it is not the shown running app, while one of AutoByteus's own menus, panels or questions is open over it, or while another dictation runs | Refused; nothing recorded | is itself the refusal | New | - | As described | Supported Explicit Edge Scenario; precedent: outside links (autobyteus-749) |
| UC-008 | User | User dictates in an app chat in the AutoByteus phone app | Same as UC-001 with the phone's microphone | UC-003, UC-004 | New | Phone dictation exists for AutoByteus's own chats (autobyteus-848) | Same in app chats | Supported Normal Scenario; one app surface serves both |
| UC-009 | Contract | An app built with an older SDK runs in the new AutoByteus, or a new-SDK app in an older AutoByteus, or standalone | The chat works, without a microphone | - | Passing through | Works | Same as current | Supported Normal Scenario; apps are released separately |
| UC-010 | User | User dictates in AutoByteus's own boxes; types and sends in an app chat | Unchanged | - | Passing through | Works | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| An app records audio itself or receives audio | Technically Possible but Unsupported | The Task: "not a request for audio attachments"; it would break isolation | Probe: the page's own request fails with `SecurityError` |
| Two dictations at once | Technically Possible but Unsupported | One dictation per window is the platform rule | `voiceInputStore.ts` |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-008. "The shared app agent chat" is the SDK's `mountAgentChat` panel.

### Out Of Scope

- Dictation in an app's own fields (Lead Radar's search request box) and a public dictation API for apps (FU-002).
- Changes to Voice Input itself: engine, settings, permission handling, transcription, the native phone apps.
- Standalone apps (opened outside AutoByteus): no microphone.
- Release, SDK publication, version bump, Lead Radar release or any app rollout (not authorized; FU-001).

### Non-Goals

- A per-app voice permission or setting.
- Translating the SDK panel (it is English today).
- Keeping unsent text after the app page closes or reloads.

### Preserved Behavior Boundary

UC-009, UC-010. The page's sandbox, its `allow` list and the iframe contract version ("4") do not change.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | When Voice Input can dictate in this window, the app chat shows a microphone button left of Send; otherwise it shows none. It follows changes while the chat is open. It is disabled while another dictation runs or finishes in the window. | UC-001, UC-002, UC-008 | Must | Parity | Contract walk | Task |
| REQ-002 | Clicking it records; clicking Stop transcribes; the words are appended to the text in that conversation's box, joined as in AutoByteus's own box. Nothing is sent by dictation. | UC-001, UC-008 | Must | "the intended editable draft, not straight to the agent" | Probe, contract walk | Task |
| REQ-003 | The panel shows the state (starting, recording with time, transcribing, the slow note) with AutoByteus's words. Typing and sending stay usable throughout. | UC-001, UC-003 | Must | Parity | N/A | Task |
| REQ-004 | The dictation uses AutoByteus's existing microphone choice, permission and Voice Input settings, and shows AutoByteus's existing messages for denial, failure and no speech. The box stays unchanged then. | UC-003 | Must | "Respect existing microphone permission, voice settings" | N/A | Task |
| REQ-005 | The app receives only: whether dictation is available, whether it is busy, the state of its own dictation, and its words. Never the microphone, audio, device names, voice settings, error details or a node address. | UC-006, UC-007 | Must | Isolation | Probe | Task |
| REQ-006 | A dictation starts only for the application shown and running, on a recent click or key press by the user, when none of AutoByteus's own menus, panels or questions is open over it, and when no other dictation runs. | UC-007 | Must | An app must not start the microphone by itself, nor from what the user types into AutoByteus | Probe: activation false without a click; review probe: typing in AutoByteus's panel gives activation | DEC-001, DEC-005 |
| REQ-007 | While an application's dictation has the microphone, AutoByteus shows outside the app's page that the microphone is on for that app by name, with Cancel, which discards the recording. The app cannot hide or cover it, and the microphone is never on while AutoByteus's own menu, panel or question lies over the app (REQ-008). | UC-004, UC-006 | Must | The user can trust what they see, not only what the app draws | N/A | DEC-001 |
| REQ-008 | The dictation is discarded and its words are never delivered when, before they arrive, the user cancels, shows another conversation, closes or reduces the chat, leaves, reloads or stops the app, or the window changes node. While the microphone is on, it is also discarded when AutoByteus's controls menu, Configure, Agent activity, Stop question, link question or narrow-window navigation opens over the app; once only the transcription runs, opening one of these changes nothing and the words still arrive. | UC-004 | Must | "must not misplace a transcript" | Contract walk | Task, DEC-005 |
| REQ-009 | Each conversation in a panel keeps its own unsent text while the page is open. Text written while no conversation is shown goes to the next one shown, unless that one has its own. | UC-005 | Must | Without it, words dictated for one chat appear in another's box | N/A | DEC-002 |
| REQ-010 | An app that uses `startApplication` and `mountAgentChat` gets this by rebuilding with the new SDK, without source changes. | UC-001, UC-009 | Must | "Make clear what existing apps need" | Read: Lead Radar passes the client it got from startup | Task |
| REQ-011 | Older apps, older AutoByteus versions and standalone apps keep working, without a microphone. | UC-009 | Must | Apps are released separately | 749 precedent | Task |
| REQ-012 | The docs say how it behaves, what an app may and may not receive, and what an existing app needs (SDK, AutoByteus version, rebuild, reinstall), naming Lead Radar. Version numbers not yet decided are described, not invented. | UC-009 | Must | Task | N/A | Task, DEC-003 |

## Acceptance Criteria

| AC ID | REQ IDs | UC IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002, 003 | UC-001 | An app in AutoByteus (browser window), Voice Input available, box holds "Please" | Microphone -> "Recording... Tap stop when you are done." with time -> Stop -> "Transcribing voice input..." -> box is "Please <words>"; the words can be edited; no message was sent | If availability turns false while recording, Stop stays and the words still arrive | Real browser, real host page, real capture from a fake device |
| AC-002 | REQ-002, 010 | UC-001 | Lead Radar built from its unchanged source with this SDK, one search with a conversation | Dictated words land in that search's box; after an edit, Send delivers exactly the edited text through Lead Radar's own send | - | Journey with the real Lead Radar package on an isolated node |
| AC-003 | REQ-001 | UC-002 | Voice Input off, then turned on, then off, with the chat open | No microphone; appears; goes. Typing and sending work in each state | - | Component + browser |
| AC-004 | REQ-003, 004 | UC-003 | Permission denied; no speech; transcription fails | AutoByteus's existing message shows; box unchanged; typing, sending and a new dictation work | - | Component + browser (denied) |
| AC-005 | REQ-008, 009 | UC-004, UC-005 | Change to another conversation while recording, and while transcribing | Microphone off; no words in either box, also after the transcription would have finished | - | SDK test + browser |
| AC-006 | REQ-008 | UC-004 | Close the chat; reduce it to its bar (narrow page); leave the app; Reload page; Stop the app; each while recording | Microphone off within a second; no words appear; the chat works again when reopened | Leaving while transcribing: the words are dropped. Reload page while the node does not answer: the microphone is off at once and no words reach the old page | SDK + component + browser (leave) |
| AC-007 | REQ-007 | UC-006 | An app dictation has the microphone | AutoByteus shows the app's name and that the microphone is on, above the page (desktop) or in its bar (phone); Cancel discards; it goes when the microphone closes | Opening the controls menu, Configure, Agent activity, the Stop question or the link question (desktop), or the menu or Configure (phone), turns the microphone off and discards the recording; opening one while transcribing does not lose the words | Component (both hosts) + browser screenshot |
| AC-008 | REQ-006 | UC-007 | A page asks to start: from a timer; from a timer just after the user typed in Configure; while hidden; with another app's IDs; while a dictation runs | Nothing is recorded; the page is told its dictation ended without words (wrong IDs: no answer) | - | Host component tests; timer case in the browser |
| AC-009 | REQ-005 | UC-006 | Inspect every message the page receives; the page calls `getUserMedia` | Only the contract's fields; the page's own call still fails | - | Contract tests + browser |
| AC-010 | REQ-009 | UC-005 | Text in A, show B, type in B, show A | A's text, then B's own; a sent message leaves no saved text | Text written with no conversation goes to the next shown | SDK test + browser |
| AC-011 | REQ-011 | UC-009 | App built with SDK 0.5.0 in this AutoByteus; new-SDK page with a host that never answers; standalone page | Chat works, no microphone, no error | - | SDK tests + browser with the published-SDK Lead Radar |
| AC-012 | REQ-001, 002, 007 | UC-008 | Production phone layout with the recording shell fixture (as MSP-848-1) | Microphone in the app chat; words reach the box; the phone bar shows the notice with Cancel | - | Mobile bundle probe |
| AC-013 | REQ-012 | UC-009 | Read the docs | Behavior, isolation and adoption are stated, Lead Radar named | - | Doc review |
| AC-014 | REQ-003, 004 | UC-010 | Existing dictation in AutoByteus's own boxes; existing app chat and outside links | Unchanged | - | Existing suites |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX supplement, runnable reference, Product ticket, design repository, confirmation, visual baseline: `N/A — not applicable` (parity with two approved surfaces: the AutoByteus message box and the SDK panel)
- Required states:
  - Button: 44 px round, left of Send. Names: "Start voice input", "Stop recording", "Starting microphone...", "Transcribing...". Grey at rest, red with a square while recording, a spinner while starting. It keeps the keyboard focus through the states.
  - Status row above the box, in AutoByteus's words, including after 2 s of transcribing "Still transcribing. The first recording after a pause can take up to 30 seconds."
  - Colours come from the panel's `--agent-chat-*` properties. Reduced motion is respected.
  - AutoByteus's notice: a small pill, top centre over the page (wide window), "Microphone on for <app>" and Cancel; on the phone, in AutoByteus's own bar, so nothing covers the chat. When space is short the app's name is cut, never Cancel. Localized (en, zh-CN).
- Product decisions that need the user: none.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Requirement | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-005, 006, 007 | Security / Privacy | The page's sandbox and permissions are unchanged; no dictated words in logs | Host and SDK | Code review, AC-009 |
| QR-002 | REQ-003 | Accessibility | State announced (`role="status"`); buttons named; works by keyboard | Panel and notice | SDK/component tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Unsent text and dictations are in memory only.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Application iframe contract "4" | Grows by two events; older sides ignore them | `application-bundle-iframe-contract.md`; 749 | None |
| SDK packages (npm) | Installed apps bundle the SDK, so they need a rebuild | `docs/custom-application-development.md`, Lead Radar `package.json` (`^0.5.0`) | Next version is the release owner's |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/design-probe/` | Host-recording premise and contract walk | REQ-002, 005, 006, 008 | Done | Evidence only |

## Assumptions

| ID | Assumption | Why | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A tap in the app page counts as the user's action in the host page inside the real iOS and Android apps | REQ-006 on the phone | Proven in real apps by autobyteus-781 (`release-deployment-report.md`, AC-007) for links, which use the same check | Accepted |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How does the user stay in control when an app can start the microphone? | An installed app gains a way to receive what the user says | (a) nothing extra; (b) ask once per app; (c) AutoByteus records and shows its own notice with Cancel | (c). AutoByteus records, so the app gets only words. A click is required, and the notice cannot be faked away by the app. (b) adds a step to something meant to be easier than typing, and the system permission already exists. Limit: an app could still label its button misleadingly; the notice is what reveals it. This is a small exception to 749's "nothing of AutoByteus over the app's page", like its link box | Solution Designer | Decided |
| DEC-002 | Keep unsent text per conversation? | With one box, words dictated for one search show up in another | (a) leave; (b) clear on change; (c) keep per conversation | (c). It is what AutoByteus's own box does; (b) loses text. It also changes typed text, for the better | Solution Designer | Decided |
| DEC-003 | Version numbers? | Apps need to know what to use | Bump now / describe | Describe. RELEASE.md leaves the numbers to the release step, and no release is authorized | Solution Designer | Decided |
| DEC-005 | What happens when AutoByteus's own menu, panel or question opens over the app during a dictation? | It can cover the notice, so the microphone would be on unseen | (a) keep the notice above everything; (b) stop and transcribe; (c) discard while the microphone is on, let a running transcription finish; and start nothing meanwhile | (c). One rule for every such surface, the same as for outside links. (a) puts a pill over AutoByteus's own headers and dialogs. (b) would give the words to an app the user may just be going to stop. A finished recording is not lost: the microphone is off and its chat is still the shown one | Solution Designer | Decided |
| DEC-004 | Do app authors switch it on? | Reach | Opt-in option / automatic | Automatic: Ryan wants it wherever the shared chat is; it only shows when the user has Voice Input on | Solution Designer | Decided |

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001, 002, 008 | AC-001, 003, 012 | - |
| REQ-002 | UC-001, 008 | AC-001, 002, 012 | probe |
| REQ-003 | UC-001, 003 | AC-001, 004, 014 | - |
| REQ-004 | UC-003 | AC-004, 014 | - |
| REQ-005 | UC-006, 007 | AC-009 | probe |
| REQ-006 | UC-007 | AC-008 | probe |
| REQ-007 | UC-004, 006 | AC-007, 012 | - |
| REQ-008 | UC-004 | AC-005, 006 | contract walk |
| REQ-009 | UC-005 | AC-005, 010 | - |
| REQ-010 | UC-001, 009 | AC-002 | - |
| REQ-011 | UC-009 | AC-011 | - |
| REQ-012 | UC-009 | AC-013 | - |

## Architecture Phase Input

- Paths to map: UC-001 to UC-010.
- Constraints: one voice store per window; one app surface for desktop and phone; the contract stays "4"; SDK files stay under 500 lines.
- Deferred to design: message fields, owners, how the chat reaches the host.
- Known risks: real phone web views and the packaged desktop shell were not probed.

## Readiness Check

### Content Ready For Approval

- Use cases, scope, testable criteria, supported scenarios, visible decisions: `Yes`
- Product design evidence: `N/A`; UI/UX approval: `N/A`
- Content ready for approval: `Yes`; blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (within the direction). Exact basis: SR-002. Ready for architecture design: `Yes`. Blocker: none
