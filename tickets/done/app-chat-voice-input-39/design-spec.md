# Design Spec — Voice Input in the shared app agent chat

Paths: `web/` = `autobyteus-web/`, `sdk/` = `autobyteus-application-frontend-sdk/src/`, `contracts/` = `autobyteus-application-sdk-contracts/src/`.

## Solution And Approval Basis

- Current solution revision ID: SR-002 (answers ARCH-REV-001)
- Approved requirements baseline: SR-002, `requirements-doc.md`, approved by the Solution Designer within the direction (user informed)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read (2026-12-22): `references/design-principles.md`; repo `DESIGN.md`; `autobyteus-web/AGENTS.md`
- Conflicts between project and general principles: none. DESIGN.md rule 9 (no compatibility between versions) does not remove the "older app, newer AutoByteus" case: apps bundle a published SDK. The design adds no negotiation for it; an unknown event is ignored, as with open-link (749)

## Current-State Read

- AutoByteus dictates through one store per window, `web/stores/voiceInputStore.ts`. A caller gives it a target (`key`, `isCurrent`, `appendTranscript`); the store records, transcribes on the right node, appends only to a current target and shows its own messages.
- An app page is a sandboxed frame with origin `null`. It cannot use the microphone or the node's voice route, and this stays so. It talks to its host by window messages: `ApplicationIframeHost.vue` checks them, `ApplicationSurface.vue` acts on them. The same surface serves desktop and phone.
- The SDK panel (`sdk/agent-chat/`) has one text box for all conversations; `setConversation` does not touch its text.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 14 source files in three packages, two of them new owners (SDK voice controls, host dictation) plus one small component; the rest are small additions at existing boundaries. No server code.
- Architectural risk: `High`
- Risk rationale: an external contract grows by two events, and an application gains the ability to ask for a recording and receive its words (privacy boundary). Late words and hidden pages are lifecycle risks.
- Escalation trigger: any need to change the page's sandbox or `allow`, the voice store's flow, the native phone apps, or to add a per-app permission returns to the Solution Designer.

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Probe | `evidence/design-probe/result.txt` | Host can record on a click in the page; page cannot; no click means no user action in the host | Host records; user action is a valid gate | Packaged shell, phone web views (781 proved the tap there) |
| Contract walk | `evidence/design-probe/contract-walk-result.txt` | All main flows and refusals work with the fields below | Data Contract | Stub transcriber |
| Code | `web/stores/voiceInputStore.ts` `startRecording`, `finishDictation`, `cleanup` | Target key set synchronously at start. A finished dictation clears it last (`finishDictation`), a cancel clears it first (`cleanup`), so the host settles by key. A cancelled transcription keeps the store busy until its request ends, and a start then returns silently | Host derives the phase from the store; `busy` field | - |
| Code | `web/stores/applicationLinksStore.ts:60-81` | "Shown and running", "something of AutoByteus is open" and the user-action check live here for links only | Move all three to shared owners | - |
| Review probe | `evidence/architecture-review/host-panel-activation-result.txt` | Typing in a field of the host gives the host user action, which a page's timer could use | Nothing starts while something is open | - |
| Code | `web/components/mobile/applications/MobileApplicationConfigure.vue:6`, `ApplicationFullModeHost.vue` side panel, `ApplicationLinkConfirm.vue`, `ApplicationStopDialog.vue` | Each can cover the notice or its Cancel while the app counts as shown | Discard while the microphone is on | - |
| Code | `web/components/applications/ApplicationSurface.vue:228-263` | On Reload page the new launch ID arrives at once as a prop; the old frame stays until the node answers | Eligibility compares the two IDs | - |
| Code | `sdk/application-client.ts:91-101` | Capability kept beside the client for another SDK entry | Same way for voice | - |
| Code | Lead Radar `src/frontend/app.ts:168-190` | Passes the startup's client; one panel, many conversations | No app source change; drafts per conversation | - |

## Intended Change

The app chat asks AutoByteus to dictate. AutoByteus records and transcribes with its existing store and gives the page the state and the words. The panel puts the words in the box of the conversation that asked.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-008; the iframe contract, SDK startup, SDK chat panel, app host page, the voice store's source list, docs.
- Derived consumers of changed shared structures: `VoiceInputRecordingRequest['source']` gains `'application-chat'`; its readers (`voiceInputStore`, `VoiceInputButton` prop type, `VoiceMicrophonePanel`) need no change, since they only compare with `'settings-test'` or pass it on.
- Deliberately left alone: voice store flow, homes and captures; server; native apps; other AutoByteus boxes; the page's sandbox; the devkit; versions and `MINIMUM_AUTOBYTEUS_VERSION` (release step).
- Follow-ups: FU-001, FU-002.

## Terminology

- **Dictation ID:** made by the page for one dictation. It ties start, phases and words together.
- **Host:** AutoByteus's own page that shows the app page.
- **Draft:** unsent text of one conversation in the panel.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | New | none | Panel microphone -> host -> voice store -> words -> the conversation's draft -> user edits -> existing Send | DS-001, DS-002, DS-003 |
| UC-002 | New | none | Status `available: false`, or no host answer -> no button | DS-001 |
| UC-003 | New | none | Store shows its message, target gets nothing -> `ended` with `text: null` | DS-003 |
| UC-004 | New | none | From the page: `cancel`. From AutoByteus: page not current any more, something opens over it while the microphone is on, or the notice's Cancel -> store cleanup -> `ended`, `null` | DS-002, DS-003 |
| UC-005 | Changed | `setConversation` leaves the box | `setConversation` swaps drafts | DS-004 |
| UC-006 | New | none | Notice reads the voice store | DS-002 |
| UC-007 | New | none | Host refuses -> `ended`, `null`, nothing recorded | DS-002 |
| UC-008 | New | none | As UC-001; the store's phone home records; notice in the phone bar | DS-001 to DS-003 |
| UC-009 | Passing through | Panel without microphone | Same: no host answer, or no voice service on the client | DS-001 |
| UC-010 | Passing through | Existing | Unchanged | - |

## Relevant Supplemental Task Artifacts

`evidence/design-probe/` (REQ-002, 005, 006, 008): evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `Yes`, small
- Triggers that fire:
  - *Data contract:* two new messages -> Data Contract below, designed and walked first.
  - *Ownership overlap:* "shown and running", "something open over the page" and "recent user action" gain a second reader -> moved out of `applicationLinksStore`.
  - *Hidden dependency:* the panel finds the voice service through the client -> deviation below.
  - *Several kinds or forms:* desktop and phone hosts -> one surface; the notice has two placements.
  - *Derived data:* the page's phase is derived from the store, never kept a second time by the host.
  - *Unwalked use case:* walked below.
- Deliberate deviations:
  1. Principle 13. The voice service is kept beside the client in a `WeakMap`. Reason: the panel is a separate SDK entry and receives only the client; adding a public client member would publish an API the Task does not ask for. It is set before `onBootstrapped` runs, hides no loop, and "missing" is a real state (standalone page), not an error. Same as `computerDesktopUrlOf`.
  2. Principle 10. The four-line rule for joining words to a draft, and the English status words, exist in the web app and in the SDK. Reason: the SDK is published separately, may not import the web app, and an installed app keeps the copy it was built with in any case. Both copies are tested with the same examples.
- Root cause classification: `No Design Issue Found` for the feature; `Boundary Or Ownership Issue` for the three link-only checks
- Refactor needed now: `Yes`, only that move
- Residual risk: none deferred

## Data Contract (Mandatory)

- Contract location: this section; `web/docs/application-bundle-iframe-contract.md` gets it at implementation.
- Shown to the user: in the conversation, with the approval message. No answer needed.

Both messages use the existing envelope (`channel`, `contractVersion: "4"`, `eventName`, `payload`), exact keys, and carry `applicationId` and `iframeLaunchId` as `open-link` does.

**Page to host:** `autobyteus.application.ui.voice-input`, payload `{ applicationId, iframeLaunchId, request }`

**Host to page:** `autobyteus.application.host.voice-input`, payload `{ applicationId, iframeLaunchId, update }`

| Record / Message | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- |
| both | `applicationId`, `iframeLaunchId` | Which page launch | sender | receiver drops others |
| request `{kind:"watch"}` | `kind` | "Tell me whether dictation is available, now and on changes." Sent when a panel is mounted and each time it opens | SDK voice controls | host dictation (reads availability again, answers `status`) |
| request `{kind:"start", dictationId}` | `dictationId` | Start this dictation (non-empty string) | SDK voice controls | host dictation |
| request `{kind:"stop", dictationId}` | same | Recording finished: transcribe | same | same |
| request `{kind:"cancel", dictationId}` | same | Discard | same | same |
| update `{kind:"status", available, busy}` | `available` | The window can dictate now | host dictation | button shown when `true`, or while the panel owns a dictation (as `isVoiceButtonShownFor`) |
| | `busy` | Any dictation in the window runs or is finishing | host dictation | button disabled when the panel owns none |
| update `{kind:"phase", dictationId, phase}` | `phase` | `"starting"`, `"recording"` or `"transcribing"` | host dictation | button and status row |
| update `{kind:"ended", dictationId, text}` | `text` | The words, or `null` (refused, cancelled, failed, no speech). AutoByteus has already shown why | host dictation | the draft |

- Identities: a page has many dictations over time, at most one active in the window. The host's target key is `application:<iframeLaunchId>:<dictationId>`.
- Lifecycle: `start` -> `phase`* -> exactly one `ended`. After the page cancels it forgets the ID and drops anything later for it. `status` may come at any time after `watch`.
- Order: `ended` before the `status` that says no longer busy.
- No error field: AutoByteus shows the message and the app does not learn the reason (REQ-005). No limit or time field: the page counts its own seconds for display.

```json
{"channel":"autobyteus.application.host","contractVersion":"4","eventName":"autobyteus.application.ui.voice-input",
 "payload":{"applicationId":"bundle-app__lead-radar","iframeLaunchId":"l1","request":{"kind":"start","dictationId":"d1"}}}
{"channel":"autobyteus.application.host","contractVersion":"4","eventName":"autobyteus.application.host.voice-input",
 "payload":{"applicationId":"bundle-app__lead-radar","iframeLaunchId":"l1","update":{"kind":"ended","dictationId":"d1","text":"Find five more in Berlin"}}}
```

Refused start: the same `ended` with `"text": null` and no `phase` before it.

### Data Contract Validation

| UC ID | Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-001 | start, stop, words | `phase`, `ended.text` | `start`, `stop` | Yes |
| UC-002 | availability on, off | `status.available` | `watch` | Yes |
| UC-003 | failure, denial, no speech | `ended` with `null` | - | Yes |
| UC-004 | cancel by page, by host | `ended`, dropped by ID | `cancel` | Yes |
| UC-004 | new dictation while a cancelled one still finishes | `status.busy` | - | No at first: `busy` added |
| UC-007 | refused start | `ended` with `null` | - | Yes |
| UC-009 | no answer | nothing | `watch` | Yes: no button |

- Checks run: `contract-walk-prototype.mjs` in Chrome with production's sandbox and real capture; result in `contract-walk-result.txt`.

## Persisted Data / State Transition Decision

`Not Affected`: everything is in memory.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 008, 009 | - | Panel mounted or opened | Button shown or hidden | `useApplicationDictation` | Whether voice is offered |
| DS-002 | Primary End-to-End | UC-001, 004, 006, 007, 008 | - | Click on the microphone (or a cancel) | Voice store starts, finishes or discards | `useApplicationDictation` (may it start), `voiceInputStore` (the dictation) | The recording |
| DS-003 | Return-Event | UC-001, 003, 004, 008 | DS-002 at `voiceInputStore` | Store state, words | The conversation's draft | `AgentChatVoice` | Words land in the right place |
| DS-004 | Bounded Local | UC-005 | DS-003 at the draft | `setConversation` | Box shows that conversation's draft | `mountAgentChat` controller | Drafts do not mix |

**Area:** contract file; SDK startup coordinator, two providers, client, panel controller, view, styles; `ApplicationIframeHost`, `ApplicationSurface`, `ApplicationFullModeHost`, `MobileApplicationHost`; `applicationLinksStore`, `runningApplicationsStore`, `applicationHostStore`; `voiceInputStore`, voice types.

## Primary Execution Spine(s)

- DS-001: `AgentChatVoice -> ApplicationVoiceInput (page's port) -> ApplicationIframeHost -> ApplicationSurface -> useApplicationDictation -> voiceInputStore.refreshAvailability -> status back the same way -> AgentChatVoice`
- DS-002: `microphone button -> AgentChatVoice -> ApplicationVoiceInput -> ApplicationIframeHost -> ApplicationSurface -> useApplicationDictation -> voiceInputStore -> capture -> node transcription`

## Return Or Event Spine(s)

- DS-003 (DS-002 at `voiceInputStore`): `voiceInputStore state and appendTranscript -> useApplicationDictation -> ApplicationIframeHost.post -> ApplicationVoiceInput -> AgentChatVoice -> the panel's box`

## Bounded Local / Internal Spines

- DS-004 (DS-003 at the draft; controller): `setConversation(next) -> other conversation? -> AgentChatVoice.cancel -> keep the box's text for the old one -> show the new one's text`

## Spine Narratives (Mandatory)

| Spine | Narrative | Owner | Off-Spine Concerns |
| --- | --- | --- | --- |
| DS-001 | The panel says `watch`. The host reads availability again through the store and answers `status`, then again whenever `available` or `busy` changes, while this page is bootstrapped. No answer means no button. | `useApplicationDictation` | - |
| DS-002 | On a click the panel makes an ID, shows "starting" and sends `start`. The host starts only if the page is current, nothing of AutoByteus is open over it, the user has just acted, and the store is free; otherwise it answers `ended`, `null`. The store's target is `isCurrent` while the page is current. The store does the rest. See Eligibility below. | store for the dictation; composable for eligibility | Notice, user-action check |
| DS-003 | The composable watches the store. While the store's target key is this dictation's, it reports the phase. When the key is gone it sends one `ended` with the words `appendTranscript` received, or `null`. The panel accepts only its current ID, and joins the words to the box. | `AgentChatVoice` | Status row, slow note |
| DS-004 | Drafts are kept by conversation address. Setting the same address again changes neither draft nor dictation. | controller | - |

### Eligibility (two conditions, decided in `useApplicationDictation`)

```text
page is current   = bootstrapped
                    AND the frame's launch ID == the launch ID the host store has now for the app (ApplicationSurface's prop)
                    AND runningApplicationsStore.isShownAndRunning(applicationId)
page is uncovered = NOT applicationHostStore.isPageCovered AND applicationLinksStore.pending is null

start             : current AND uncovered AND recent user action AND store not busy
while starting or recording : current AND uncovered, else discard at once
while transcribing          : current, else discard
delivering words (isCurrent): current
```

`isPageCovered` is today's `isSomethingOpen`: controls menu (on the phone also Configure), side panel, Stop question, narrow-window navigation. The link question is separate, because the link opener reads `isPageCovered` itself when its own question is confirmed.

## Spine Actors / Main-Line Nodes

`AgentChatVoice`, `ApplicationVoiceInput`, `ApplicationIframeHost`, `useApplicationDictation`, `voiceInputStore`.

## Ownership Map

```text
AgentChatVoice (sdk/agent-chat/agent-chat-voice.ts; planned)
- Decides: button shown (available, or it owns a dictation) and enabled (not busy, or it owns one); which words are
  accepted (its current ID only)
- Holds: its current dictation {id, phase}, last status, elapsed seconds
- Creates: the button, the status row, dictation IDs (counter + random; never crypto.randomUUID: missing on plain HTTP)
- Publishes to: ApplicationVoiceInput (requests); the view's box through one callback
- Used by: DS-001, DS-002, DS-003
- Does not own: the box and drafts (view, controller), whether recording is allowed (host)

ApplicationVoiceInput (sdk/application-voice-input.ts; planned)
- Decides: which incoming messages are real (parent window, host origin, contract, page IDs)
- Holds: its listeners; the client -> service WeakMap
- Used by: startup coordinator (creates, disposes), the panel
- Does not own: any dictation state

mountAgentChat controller (sdk/agent-chat/agent-chat.ts; existing, modified)
- Now: holds the conversation, its live connection and history
- After: also holds the unsent text of conversations not shown, and cancels dictation when the conversation changes

AgentChatView (sdk/agent-chat/agent-chat-view.ts; existing, modified)
- After: also places the voice controls, gives and sets the box's text, cancels dictation when its composer goes away
  (close, peek, dispose)

ApplicationIframeHost (web/components/applications/ApplicationIframeHost.vue; existing, modified)
- After: also validates voice requests (emits `voiceInput`) and posts voice updates to its frame
- Does not own: eligibility

useApplicationDictation (web/composables/applications/useApplicationDictation.ts; planned)
- Decides: whether this page may dictate now; when to discard because it no longer may (Eligibility)
- Holds: whether the page watches; this page's dictation {id, key, received words}
- Starts: voiceInputStore dictations with source 'application-chat'
- Publishes to: its page, through `post`
- Used by: ApplicationSurface (one per page)
- Does not own: recording, transcription, messages to the user, availability (voiceInputStore)

ApplicationMicrophoneNotice (web/components/applications/ApplicationMicrophoneNotice.vue; planned)
- Decides: nothing. Shows app name + Cancel while the store's source is 'application-chat' and it is starting or recording
- Does not own: state

runningApplicationsStore (web/stores/runningApplicationsStore.ts; existing, modified)
- After: also answers `isShownAndRunning(applicationId)` (moved from applicationLinksStore, same rule)

applicationHostStore (web/stores/applicationHostStore.ts; existing, modified)
- Now: holds what the shown app's controls open (side panel, Stop question, controls menu)
- After: also answers `isPageCovered` (moved from applicationLinksStore, same rule; it reads appLayoutStore for the
  narrow-window navigation)

applicationLinksStore (web/stores/applicationLinksStore.ts; existing, modified)
- After: uses the three shared checks; still holds its own pending question

voiceInputStore (web/stores/voiceInputStore.ts; existing, unchanged)
- Decides / holds: the one dictation of the window, availability, messages
```

`startApplicationWithDependencies` also creates, attaches and disposes the voice service, beside the external links.

## Thin Entry Facades / Public Wrappers

None added.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why It Exists | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Microphone notice | DS-002 | User | Says who is listening; Cancel | REQ-007 | In the page, the app could hide it |
| Microphone cut-off when something opens | DS-002 | `useApplicationDictation` | Discard while starting or recording | REQ-007, REQ-008 | In each surface, one would be forgotten |
| User-action check | DS-002 | `useApplicationDictation`, links | `navigator.userActivation.isActive` | REQ-006 | Two copies |
| Joining words to a draft | DS-003 | `AgentChatVoice` | Trim, space | REQ-002 | - |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Holder Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Record, transcribe, messages | voice, transcrib, getUserMedia | web, SDK, server | `voiceInputStore.ts` | Reuse | - |
| Discard an app's dictation from the notice | cancelOperation | web | `voiceInputStore.cancelOperationForSource` | Reuse | - |
| Shown and running | shownApplicationId, isShown | web | `applicationLinksStore.ts:60` | Move | - |
| Something open over the page | controlsMenuOpen, sidePanel, isSomethingOpen | web | `applicationLinksStore.ts:67` | Move to `applicationHostStore.isPageCovered`; it already holds three of the four facts | - |
| User action | userActivation | web | `applicationLinksStore.ts:81` | Move to `web/utils/userActivation.ts` | - |
| Page message checks | event.source, launch hints | SDK, web | provider and iframe host | Reuse contract helpers | - |
| Voice controls for the panel | - | SDK | Vue components in web | Create | The SDK has no Vue and cannot import web |

## Main Domain Subject Naming Check

| Name | Natural? | One Meaning? | Risk | Action |
| --- | --- | --- | --- | --- |
| dictation | Yes | Yes (848) | Low | Add **App chat dictation** and **Microphone notice** to `GLOSSARY.md` |
| voice-input (events) | Yes | Yes, the feature's name | Low | - |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Shown and running | links store; planned composable | One owner | Same fact | Moves to `runningApplicationsStore` |
| 1 | Recent user action | links store; planned composable | One owner | Same fact | Moves to a util |
| 3 (ARCH-REV-001) | Something open over the page | links store; planned composable | One owner | Same fact | Moves to `applicationHostStore.isPageCovered` |
| 3 | A pending link question | links store | One owner: the links store | The composable only reads `pending` | - |
| 3 | Current launch of an app | host store; `ApplicationSurface`'s committed descriptor | Separate owners | One is the wanted page, the other the page in the frame; their difference is the reload | - |
| 1 | Dictation phase | `voiceInputStore`; composable | One owner: the store | The composable derives it | Composable holds only ID, key, words |
| 1 | Dictation in the page | host; `AgentChatVoice` | Separate owners | The page needs its own ID to drop late words; a change to what the panel shows touches only the page | - |
| 1 | Cancel when the page stops being eligible | composable; `isCurrent` in the store | Separate owners | `isCurrent` guards the append; the composable turns the microphone off at once. Both read the one "page is current" value | - |
| 4 | - | - | - | Nothing new | Settled |

## Ownership Boundaries

- `voiceInputStore` is the only way to record. The app host never touches a capture or the transcription route.
- `ApplicationIframeHost` is the only sender to and receiver from the page.
- `ApplicationVoiceInput` is the only SDK file that knows the two event names.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `voiceInputStore` | homes, captures, node route | `useApplicationDictation`, notice | Using `DictationHome` or `transcribeWithVoiceInput` | Extend the store |
| `ApplicationIframeHost` | frame window, message checks | `ApplicationSurface` | Another `message` listener for the page | Extend its emits/exposed method |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `web/composables/applications/useApplicationDictation.ts` | `voiceInputStore`, `runningApplicationsStore`, `applicationHostStore`, `applicationLinksStore` (`pending` only), `web/utils/userActivation.ts`, contract types | DS-001 to DS-003 | Allowed |
| `web/stores/applicationHostStore.ts` | `web/stores/appLayoutStore.ts` | `isPageCovered` | Allowed (that store imports only Pinia) |
| `web/components/applications/fullMode/ApplicationFullModeHost.vue`, `web/components/mobile/applications/MobileApplicationHost.vue` | `web/components/applications/ApplicationMicrophoneNotice.vue` | Notice | Allowed |
| `web/components/applications/ApplicationSurface.vue` | `useApplicationDictation` | DS-002 | Allowed |
| `web/components/applications/ApplicationMicrophoneNotice.vue` | `voiceInputStore` | Notice | Allowed |
| `web/stores/applicationLinksStore.ts` | `runningApplicationsStore`, `applicationHostStore`, `web/utils/userActivation.ts` (no longer `appLayoutStore`) | Links | Allowed |
| `sdk/agent-chat/agent-chat.ts` | `sdk/application-voice-input.ts` | DS-001 | Allowed |
| `sdk/agent-chat/agent-chat-view.ts` | `sdk/agent-chat/agent-chat-voice.ts` | DS-002, DS-003 | Allowed |
| `sdk/agent-chat/agent-chat-voice.ts`, `sdk/agent-chat/agent-chat-view.ts` | `sdk/application-voice-input.ts` (type `ApplicationVoiceInput`) | DS-001 to DS-003 | Allowed |
| `sdk/application-startup/application-bootstrap-provider.ts` | `sdk/application-voice-input.ts` (type) | `createVoiceInput` | Allowed |
| `sdk/application-startup/studio-iframe-bootstrap-provider.ts` | `sdk/application-voice-input.ts` (`createStudioIframeVoiceInput`) | Startup | Allowed |
| `sdk/application-startup/application-startup-coordinator.ts` | `sdk/application-voice-input.ts` (`offerVoiceInput`, type) | Startup | Allowed |
| `sdk/application-voice-input.ts` | contracts package only | Messages | Allowed |
| `sdk/application-voice-input.ts` | `sdk/application-startup/*` (types included) | - | Forbidden (cycle with the provider) |
| `voiceInputStore` | anything of applications | - | Forbidden (back edge) |
| `sdk/application-voice-input.ts` | `sdk/agent-chat/*` | - | Forbidden (back edge) |
| SDK | `autobyteus-web` | - | Forbidden |

| Contract | Owner | Importers | Spine |
| --- | --- | --- | --- |
| Voice request and update messages | `contracts/application-iframe-contract.ts` | `ApplicationIframeHost.vue`, `useApplicationDictation.ts`, `sdk/application-voice-input.ts`, `agent-chat-voice.ts` (types) | DS-001 to DS-003 |

Collaborators are passed as arguments. Process-wide bindings: the client `WeakMap` (deviation 1) and Pinia stores as everywhere in web.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ApplicationVoiceInput { request(request), subscribe(listener) -> unsubscribe, dispose() }` | The page's line to AutoByteus | Send requests, deliver updates | Dictation ID inside the message | Hides envelope, origin and IDs |
| `ApplicationBootstrapProvider.createVoiceInput(): ApplicationVoiceInput \| null` | Host kind | Studio: a service; standalone: `null` | - | Beside `createExternalLinks` |
| `createStudioIframeVoiceInput(voiceWindow: ApplicationVoiceWindow, launchHints: ApplicationIframeLaunchHints): ApplicationVoiceInput` | The page in AutoByteus | Create the service; called only by the studio provider with its startup window | - | `ApplicationVoiceWindow` (`parent`, add/remove a `message` listener) is declared in this same file, as `ApplicationLinksWindow` is in `application-external-links.ts` |
| `offerVoiceInput(client, voiceInput)`, `voiceInputOf(client): ApplicationVoiceInput \| null` | A client's voice service | Attach, find | client object | Not exported from `index.ts` |
| `createAgentChatVoice(doc, { voiceInput, addWords })` -> `{ button, status, watch(), cancel(), dispose() }` | Panel voice controls | DS-001 to DS-003 in the page | - | With `voiceInput: null` the button never shows |
| `useApplicationDictation({ page, post })` -> `{ handle(request) }`; `page` is a ref: `{ applicationId, iframeLaunchId }` of the page in the frame while it is bootstrapped and still the wanted launch, else `null` | One page's dictations | DS-001 to DS-003 in the host | `iframeLaunchId` is the frame's committed one (`launchDescriptor`) + dictation ID | `ApplicationSurface` computes `page`, comparing the descriptor's launch ID with its `iframeLaunchId` prop. Cleans up with its component |
| `ApplicationMicrophoneNotice` props `{ applicationName: string, placement: 'over-page' \| 'bar' }` | The notice | Text and Cancel | - | Names come from the hosts: `shownName`, `appName` |
| `applicationHostStore.isPageCovered`, `runningApplicationsStore.isShownAndRunning(applicationId)` | The shown app | Facts for links and dictation | application ID | - |
| `ApplicationIframeHost`: emit `voiceInput(request)`, exposed `postVoiceInput(update)` | The frame | Transport | frame | - |
| `AgentChatView`: `draft()`, `setDraft(text)`, `cancelDictation()` | The box | - | - | - |

## Interface Boundary Check

All: singular responsibility `Yes`; explicit identity `Yes`; selector risk `Low`.

## Subsystem / Capability-Area Allocation

| Area | Owns | Spines | Decision |
| --- | --- | --- | --- |
| SDK contracts | Messages and validators | all | Extend |
| SDK startup and client | Page's voice service | DS-001 to DS-003 | Extend |
| SDK agent chat | Controls, drafts | all | Extend |
| Web applications | Eligibility, transport, notice | DS-001 to DS-003 | Extend |
| Web voice input | Dictation | DS-002 | Reuse |

## Draft File Responsibility Mapping

Same as the final mapping; nothing was extracted beyond the two moved checks.

## Reusable Owned Structures Check

| Structure | Shared File | Owner | Why | Tight? | Must Not Become |
| --- | --- | --- | --- | --- | --- |
| Request and update unions | contract file | SDK contracts | Both sides | Yes | A general page-to-host call channel |

## Shared Structure Tightness Check

Each union member has only the fields its kind needs; no optional fields; overlap risk `Low`.

## Final File Responsibility Mapping

See the next table.

## Applied Patterns

Observer (store state -> page updates; page listeners) inside `useApplicationDictation` and `ApplicationVoiceInput`.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility | Must Not Contain |
| --- | --- | --- | --- |
| `contracts/application-iframe-contract.ts` | Modify | Two events: names, types, exact-key validators, creators (stays under 500 lines) | Policy |
| `autobyteus-application-sdk-contracts/tests/application-iframe-contract.test.mjs` | Modify | Every kind accepted; extra, missing and wrong fields refused | - |
| `sdk/application-voice-input.ts` | Add | The page's voice service and its place beside the client | Dictation state |
| `sdk/application-startup/application-bootstrap-provider.ts` | Modify | `createVoiceInput` on the interface | - |
| `sdk/application-startup/studio-iframe-bootstrap-provider.ts` | Modify | Creates the service | - |
| `sdk/application-startup/standalone-same-origin-bootstrap-provider.ts` | Modify | Returns `null` | - |
| `sdk/application-startup/application-startup-coordinator.ts` | Modify | Create, attach before `onBootstrapped`, dispose | - |
| `sdk/agent-chat/agent-chat-voice.ts` | Add | Controls and page-side dictation | Conversation logic |
| `sdk/agent-chat/agent-chat-view.ts` | Modify | Place controls; draft get/set; cancel when the composer goes away (stays under 500 lines) | Voice state |
| `sdk/agent-chat/agent-chat.ts` | Modify | Drafts per conversation; cancel on change | DOM |
| `sdk/agent-chat/agent-chat-styles.ts` | Modify | Button and status row | - |
| `sdk/application-client.ts`, `sdk/index.ts` | Keep | No public API change | - |
| `sdk` tests: new `tests/agent-chat-voice.test.mjs`, `tests/application-voice-input.test.mjs`; `application-startup.test.mjs`, `agent-chat-fake-dom.mjs`; the `test` script's file list | Add / Modify | - | - |
| `web/composables/applications/useApplicationDictation.ts` | Add | Host side of one page's dictation | Recording |
| `web/components/applications/ApplicationIframeHost.vue` | Modify | Validate and pass requests; post updates; never log words | Eligibility |
| `web/components/applications/ApplicationSurface.vue` | Modify | Connect the two | - |
| `web/components/applications/ApplicationMicrophoneNotice.vue` | Add | The notice; `placement: 'over-page' \| 'bar'` | State |
| `web/components/applications/fullMode/ApplicationFullModeHost.vue` | Modify | Notice over the page; its "nothing over the page" comment | - |
| `web/components/mobile/applications/MobileApplicationHost.vue` | Modify | Notice in the bar | - |
| `web/stores/runningApplicationsStore.ts` | Modify | `isShownAndRunning` | - |
| `web/stores/applicationHostStore.ts` | Modify | `isPageCovered` | Voice or link rules |
| `web/stores/applicationLinksStore.ts` | Modify | Use the three shared checks | Its own copies |
| `web/utils/userActivation.ts` | Add | `hasRecentUserAction()` | - |
| `web/types/voiceInput.ts` | Modify | Source `'application-chat'` | - |
| `web/stores/voiceInputStore.ts`, `web/stores/appLayoutStore.ts`, `web/stores/voiceInput/*` | Keep | - | - |
| `web/localization/messages/{en,zh-CN}/applications.ts` | Modify | Notice text | - |
| web tests beside each file; a browser probe in `web/tests/e2e/app-pages/`; a phone case beside MSP-781/848 | Add / Modify | See Guidance | - |
| Docs: `web/docs/application-bundle-iframe-contract.md`, `web/docs/applications.md`, `web/docs/remote_access.md`, `web/docs/electron_packaging.md` (source list), `docs/custom-application-development.md` (chat panel, isolation, adoption), SDK `README.md`, `GLOSSARY.md`, test catalog | Modify | REQ-012 | Invented version numbers |

## Folder Boundary Check

New files sit beside their peers (`composables/applications`, `components/applications`, `src/agent-chat`); clear ownership, low risk.

## Derived Layering

Page controls -> page service -> window messages -> host page -> voice store. No layer is skipped.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the links store's own `isShownAndRunning`, `isSomethingOpen` and inline user-action check.
- Compatibility wrappers kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `applicationLinksStore` local `isShownAndRunning` | Second reader | `runningApplicationsStore.isShownAndRunning` |
| Its local `isSomethingOpen` | Second reader | `applicationHostStore.isPageCovered` |
| Inline `navigator.userActivation` cast there | Second reader | `web/utils/userActivation.ts` |

No dead code was noticed while reading the touched files; no systematic search was made.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Contract version "5" | A new capability | Rejected | It would break every installed app; two additive events, as 749 did |
| Capability flag in the bootstrap payload | Tell the page voice exists | Rejected | The payload has exact keys, so SDK 0.5 pages would refuse it; `watch` and no answer do it |
| `allow="microphone"` for the page | Simplest for the SDK | Rejected | Breaks isolation and would still need the node's transcription route |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| Late words | Change to B while A transcribes: page sends `cancel d1`, forgets `d1`; a later `ended d1` is dropped | Dropping by "is a dictation running?", which would accept `d1`'s words into B's new dictation |
| Host phase | Derived in one watcher from the store's flags while `transcriptTarget?.key === key` | A second state machine in the host |
| Refused start | `ended` with `null` at once, no message | Silence: the button would hang in "starting" |

Draft rule, in `setConversation(next)`:

```text
same address as now            -> box and dictation stay
from a conversation            -> cancel dictation; keep the box's text under its address (forget if empty)
from none, box has text, and
  next has no kept text        -> the text stays for next
otherwise                      -> keep the box's text under "no conversation"; box = kept text of next, or empty
```

## Change / Refactor Sequence

1. Contract events and tests.
2. Move the three checks; links tests stay green.
3. Host: composable, frame, surface, notice, strings.
4. SDK: service, startup, voice controls, drafts, styles.
5. Browser probe with a real page; then the Lead Radar journey.
6. Docs, glossary, catalog.

## Key Tradeoffs

- AutoByteus's notice is a small exception to "nothing over the app's page" (749). Without it only the app would say that the microphone is on.
- Opening AutoByteus's menu while recording discards the recording, even when only a glance was meant. One rule for all surfaces is simpler and safe (DEC-005).
- Notices that AutoByteus raises by itself (a toast, the phone's connection sheet after a lost connection) do not end a recording: they do not replace the page, and the notice stays visible beside or behind them.
- Closing the panel discards a dictation also while transcribing, as leaving a draft does in AutoByteus.
- A page that reloads itself (`location.reload()`) during a recording is not handled separately: such a page never starts again today, and the notice's Cancel and every leave path still end the recording.

## Risks

- Real phone web views and the packaged desktop are not proven with this feature; both halves (tap reaches the host: 781; recording: 848) are shipped.
- The notice shares its place with the 3-second Esc note: it goes below it.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002 | Pass | - |
| UC-003 | Pass | The store shows the message, clears the target, the watcher sends `ended` |
| UC-004: page cancels, then starts again at once | Fixed | The store refuses silently while the old request finishes -> `busy` |
| UC-004: leave, stop, node change | Pass | Page not current, or its component goes away -> cancel by key |
| UC-004: Reload page while the node does not answer (AR-005) | Fixed | The old page stayed eligible -> launch IDs are compared; the prop changes at once |
| UC-001: availability read fails while recording (AR-003) | Fixed | Stop would have vanished -> button stays while the panel owns a dictation |
| UC-005: Lead Radar A -> B -> A, and no conversation -> first | Fixed | Text typed before the first conversation would have vanished -> rule above |
| UC-006, UC-008 | Fixed | A pill over the phone's tall sheet would cover the chat's header -> the bar |
| UC-006 desktop: controls menu, side panel, Stop question, link question, narrow navigation (AR-001) | Fixed | The notice could be covered -> discard while the microphone is on; words of a running transcription still arrive |
| UC-006, UC-008 phone: menu, Configure, link question (AR-001) | Fixed | Same rule; the phone host already reports menu and Configure through `setControlsMenuOpen` |
| UC-010: links while something is open, and Open in the link question | Pass | Same rule from its new place; `pending` is not part of it, so confirming still works |
| UC-007: timer, hidden page, busy | Pass | - |
| UC-007: page timer while the user types in Configure (AR-002) | Fixed | Refused: page covered |
| UC-009: SDK 0.5 page, older host, standalone | Pass | - |
| UC-010 | Pass | Store flow unchanged |
| Dependencies, inventory, removals | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `None` (feature). The probe scripts show the working shape.
- In `useApplicationDictation`, also settle after `startRecording` resolves: the store can refuse in the same tick, before a watcher runs. Send `ended` exactly once per ID.
- A dictation is this page's only if its key matches; `busy` is `isStarting || isRecording || isTranscribing`.
- Stop watching when the page is no longer bootstrapped; the next page sends its own `watch`.
- Send updates only through the frame's own `contentWindow`. Log kinds and IDs at most, never `text`.
- `watch` calls `initialize()` or `refreshAvailability()` as `VoiceInputButton.vue` does.
- Voice button: keep the element across states. Use `aria-disabled` and ignore clicks in its own starting/transcribing states, so keyboard focus is not lost.
- Developer docs: `mountAgentChat` needs the very client object from startup; a copied or wrapped client gets no microphone.
- Notice in the phone bar: the app's name truncates, Cancel never does.
- `addWords` must also grow the box and redraw Send, as typing does.
- The panel's `submit` does not touch the dictation: words that arrive after a send go to the now empty box, as in AutoByteus.
- Tests: use raw mouse or keyboard events for the "no click" browser case; Playwright `evaluate` and locator calls count as a user action.
- Lead Radar journey: build the unchanged source at `e395d8e` in a scratch clone against packed local SDK tarballs. Do not push to its repository. Never use the user's running node (port 29695).
- Real transcription: try the installed-extension path on an isolated node on this host; if that is not possible, API/E2E asks for an evidence decision.
- Do not bump versions, publish or release.
