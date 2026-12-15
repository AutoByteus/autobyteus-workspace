# Requirements Document — autobyteus-848

## Document Status

- Status: **Approved** (SR-001).
- Package: autobyteus-848, "Dictate into agent and team messages on Android and iOS using the connected node's Voice Input extension".
- Requested by: Project Task Manager (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Requirements owner: Solution Designer. Date: 2026-12-15.
- Approved by: the Solution Designer within the direction, with the founder informed in the SD's conversation on 2026-12-15.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-dictation-848`, branch `codex/phone-dictation-848`, base `origin/personal` `fffc6a9fa7`. Finalization target `personal`; **no release**.
- Evidence: `investigation-notes.md`.

## Problem And Desired Outcome

- **Problem:** on the phone, an agent's or Team member's message box has no AutoByteus microphone (the founder's screenshot). The web skips Voice Input on the phone, and a paired phone cannot reach the extension at all.
- **Desired outcome:**
  - In the AutoByteus Android and iOS apps, a microphone button shows in agent, Team member and Org member message inputs when the connected node has Voice Input installed, on and ready.
  - A press records on the phone, with the phone's microphone permission, and the connected computer transcribes the recording.
  - The text is added to that same draft, editable and unsent.
- **Success:**
  - the founder dictates into a Team member's message box on his phone and sees the words in the draft;
  - every failure says what happened and leaves the draft as it was;
  - the desktop is unchanged.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| The owner on his phone (Android or iOS app) | Speak a message instead of typing it | The words in the draft, to edit and send himself | Records only with his permission; never sends by itself |
| The connected node (the owner's desktop node with Voice Input) | Transcribe on that computer | Text back to the phone that asked | Only the phone's own paired credential; nothing but `transcribe` |

## Use Cases

| UC ID | Kind | Actor and trigger | Steps → outcome | Errors and refusals | Status | Current (evidence) | Desired | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The owner, in the Android app, in a standalone agent's message input | Press the microphone; speak; press stop → "Transcribing…" → the text is added to that draft, after any existing text, unsent | UC-004 to UC-007 | New | No button on the phone (`localVoiceInput.ts` skips the phone) | The button, recording in the app, transcription on the node, text in the draft | Supported Normal (the Task, the screenshot) |
| UC-002 | User | The owner, in the Android or iOS app, in a **Team or Org member's** message input | As UC-001 | As UC-001 | New | As UC-001 (Seen in the screenshot) | As UC-001, into that member's draft | Supported Normal (the screenshot) |
| UC-003 | User | As UC-001, in the **iOS** app | As UC-001 | As UC-001 | New | As UC-001 | As UC-001 | Supported Normal (the Task names iOS) |
| UC-004 | System | The phone opens a message input | The button shows only when the connected node reports Voice Input installed, on and ready AND the app can record; otherwise it is absent, as on the desktop | A node without Voice Input, or off or not ready: no button; a node or connection failure while reading: no button | New | Never shown | Shown under exactly those conditions; checked again when the input appears and when the app comes back to the foreground | Supported Normal |
| UC-005 | User | The first press, with no microphone permission yet | The phone's own permission prompt → allow → recording starts | Denied (now, or earlier): a clear message saying dictation needs the microphone and how to allow it in the phone's settings; nothing is recorded | New | — | As stated | Supported Normal |
| UC-006 | User / System | While recording or transcribing, the recording is cancelled without a press: the owner opens another conversation or member, switches to another node, or the app leaves the foreground; or an OS interruption (a call) ends it | The recording stops; nothing that was not yet transcribed is sent; a transcript that arrives for a draft no longer shown is dropped, not added anywhere | — | New (the web's target rule exists; the phone's recording is new) | The web drops a transcript whose target is not current (`useComposerVoiceTarget.ts`) | As stated, on both apps | Supported Normal (the Task's privacy constraint) |
| UC-007 | System | Transcription fails | A clear message per cause; the draft is unchanged; the button is ready again | Voice Input turned off or removed (the button then disappears); busy; recording too long; the node unreachable or the connection lost; no speech heard; any other failure | New | — | As stated | Supported Normal (the Task's failure list) |
| UC-008 | User | The owner dictates on the **desktop** app | Same as current | Same as current | Passing through | Works (autobyteus-516, 654) | Same as current | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why not a use case | Evidence |
| --- | --- | --- | --- |
| `/mobile` opened in a plain phone browser, not the AutoByteus app | Technically Possible but Unsupported | The browser has no shell bridge to record with, and on the usual `http` connections it cannot record at all. The button is absent. | `remote_access.md:51`; the bridge exists only in the apps |
| Transcribing on the phone (a phone speech model) | Unsupported | The direction: "transcribe on that computer without a phone model" | the Task |
| Dictating into other phone fields (search, settings, the new-run form outside the message box) | Unsupported | The direction names agent and Team message inputs | the Task |
| Changing Voice Input's language or settings from the phone | Unsupported | Settings stay the owner's on the desktop (NA-7) | `extensions.md` (`getSettings`, `setLanguage`) |
| A node other than the one the app is connected to (for example the desktop's embedded node seen from the phone) | Unsupported | "Use only the authorized connected node" | the Task |

## Scope Guardrail (Mandatory)

### In Scope
UC-001 to UC-007, on the Android and iOS apps.

### Out Of Scope
- Voice Input's own model, languages and accuracy.
- Installing or configuring Voice Input from the phone.
- Offering Voice Input on Docker or Linux nodes.
- Any other phone screen.
- A release.
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`, `AGENTS.md`) are not changed (lesson L7). The Node Access Model (`node_access_model.md`), the canonical contract for phone permissions, is updated with this change, as `DESIGN.md` requires.

### Non-Goals
- Live, word-by-word transcription.
- Background recording.
- Dictation in a plain phone browser.

### Preserved Behavior Boundary
- UC-008: desktop dictation, its microphone choice and Test.
- The composer's draft, Send and attachments.
- Every other phone permission (NA-7 unchanged except DEC-002's exception).

### Prerequisites
None found.

### Review Authority
The founder decides scope. Reviewers judge against this document and the design spec's Change Scope.

## Requirements

- **REQ-001 (UC-001 to UC-003):**
  - In the Android and iOS apps, an agent's, Team member's or Org member's message input shows the microphone button when UC-004's conditions hold.
  - Pressing it records with the phone's microphone; pressing stop sends the recording to the connected node's Voice Input `transcribe`.
  - The returned text is added to that draft after any existing text, unsent and editable.
  - The button is the desktop's own voice button, in the same place: inside the message box, just left of Send (`AgentUserInputTextArea.vue:40`). On the phone it and Send are both 44×44 CSS px, the phone's touch-target rule (`remote_access.md:66`; DEC-008). The text never runs under either button (DEC-009).
- **REQ-002 (UC-004):** availability:
  - it comes from the node the app is connected to, and only from it;
  - the button is absent whenever the node does not report Voice Input installed, on and ready, or the app cannot record;
  - it is checked again when an input appears and when the app returns to the foreground.
- **REQ-003 (UC-005):** recording needs the phone's own microphone permission, asked at the first press. When it is denied, nothing is recorded, and the owner gets a clear message on how to allow it.
- **REQ-004 (UC-006), privacy:**
  - Audio stays in the app's memory for one recording only and is never saved to the phone.
  - It is sent only to the connected node's origin, with the page's own credential, and only after the owner presses stop.
  - Recording ends on stop, on leaving the conversation or member, on switching node, when the app leaves the foreground, or on an OS interruption. There is no separate Cancel button, as on the desktop's message box (DEC-010).
  - A transcript is added only to the draft that started it while that draft is still shown; otherwise it is dropped.
  - Neither audio nor transcript is logged on the phone or the node.
- **REQ-005 (UC-007):** each failure gives a clear message and leaves the draft unchanged:
  - Voice Input turned off or removed (the button then disappears);
  - busy;
  - recording too long;
  - node unreachable or connection lost;
  - no speech;
  - any other failure.
- **REQ-006 (UC-004, the node):** a paired phone may read only whether Voice Input is installed, on and ready, and may call only its `transcribe` action, on that node. Every other extension route and operation stays owner-only.
- **REQ-007 (UC-008):** desktop dictation is unchanged.

## Acceptance Criteria

- **AC-001 (REQ-001; UC-001, UC-002):** on the Android app, against a test node with Voice Input ready, dictating real speech into a standalone agent's input and into a Team member's input adds the spoken words to each draft, unsent. Proven on an emulator.
- **AC-002 (REQ-001; UC-003):** the same on the iOS app, at least in a Team member's input. Proven on a simulator.
- **AC-003 (REQ-002; UC-004):** on both apps, there is no button for a node without Voice Input, with it off, or not yet ready. The button appears after Voice Input becomes ready and the input is shown again, or the app returns to the foreground.
- **AC-004 (REQ-003; UC-005):** on both apps, with the permission denied, a press records nothing, sends nothing and shows the message.
- **AC-005 (REQ-004; UC-006):** on both apps, a conversation or node switch during recording adds nothing to any draft and sends nothing. An app moved to the background stops the recording. A spec proves that a late transcript for a draft no longer shown is dropped.
- **AC-006 (REQ-005; UC-007):** the messages for Voice Input off, unreachable node and no speech are shown on both apps, with the draft unchanged; the other codes are proven by specs.
- **AC-007 (REQ-006):** server tests:
  - a phone credential reads Voice Input's readiness and calls `transcribe`;
  - the same phone is refused (`403 NODE_ROUTE_NOT_PERMITTED`) on another extension action, the extension list, install, settings and `setLanguage`;
  - the Node Access Model gains the matching scenario rows.
- **AC-008 (REQ-007; UC-008):** the desktop's dictation specs and its existing probe pass unchanged.

## Data Continuity And Acceptable Loss

No stored data changes. Audio is never stored.

## Decisions

| ID | Decision | Owner | Reasoning |
| --- | --- | --- | --- |
| DEC-001 | The phone records natively in the AutoByteus apps, through the shell bridge (the page asks; the app records and hands the WAV to the page), not with the web page's `getUserMedia`. | Solution Designer | Phones commonly reach the node over plain `http`, where a WebView page cannot record. A native recorder works on every connection way, with the phone's own permission prompt. It is the only workable mechanism (lesson L15). |
| DEC-002 | A narrow exception to NA-7 for paired phones: read Voice Input's readiness, and call only its `transcribe`. Nothing else under extensions. | Solution Designer, the founder informed | His direction is dictation through the connected node with the phone's authorization. The narrowest grant that does it. Installing and settings stay the owner's (precedent: autobyteus-781's phone application exception). |
| DEC-003 | No button when dictation is unavailable, as on the desktop: no disabled button, no hint. | Solution Designer | Consistent with desktop UC-008 and the phone's rule "what is not on the phone is simply absent" (`remote_access.md:66`). |
| DEC-004 | Recording ends when the app leaves the foreground. | Solution Designer | Privacy, and the OS would stop a WebView's audio anyway. Background recording is a non-goal. |
| DEC-005 | The recording's format and length follow what `transcribe` accepts (U-1). A recording that reaches the node's limit stops there and says so. | Solution Designer | One limit, the node's. |
| DEC-007 | Refines DEC-005. The phone apps stop a recording at **10 minutes**, say so, and transcribe what they have. | Solution Designer | It bounds the audio handed through the bridge (about 26 MB of base64 at 16 kHz). A message dictated in one go is far shorter. The desktop keeps the node's limit (about 17 minutes). |
| DEC-008 | On the phone, the voice button **and Send** are 44×44 CSS px; on the desktop both keep today's size. | Solution Designer, the founder informed | The phone's approved screen spec requires 44×44 touch targets; Send at 36 px already falls short of it (`MessagePrimaryActionButton.vue:14,45`), and a 44 px microphone beside a 36 px Send would look mismatched. One variable set by the `/mobile` root, as `--composer-font-size` is. |
| DEC-009 | The composer's text keeps clear of its visible action buttons: the right padding clears Send, plus the microphone when it shows. This applies on the desktop and the phone. | Solution Designer, the founder informed | Today the padding clears only Send, so when the microphone shows, on the desktop too, it covers the end of the last line. One rule in the composer, for the textarea and the mention mirror alike. The desktop's visible change is the removal of that overlap. |
| DEC-010 | No separate Cancel button in the phone's message box: "cancellation" (the Task) means the recording cancelled without a press, by leaving the conversation, member, node or app, by an OS interruption, or by the permission prompt dismissed (UC-005). Asked by implementation (IR-001 DI-002). | Solution Designer, the founder informed | The desktop's message box has none (`VoiceInputStatusRow.vue`: text and timer only; Cancel exists only on the project and memory screens, `VoiceTargetStatus`), and the founder asked for the same button as on the desktop. A recording started by mistake is stopped, and its text deleted, as on the desktop. |
| DEC-011 | CR-848-02: no phone-only microphone glyph on the recording button; the phone keeps the desktop's own button exactly. The two identical red squares while an agent is answering (the recording stop beside the answer's stop) are a desktop and phone question, recorded as FU-001. | Solution Designer, the founder informed | The founder asked for the same button as on the desktop (REQ-001, DEC-010). A clearer distinction belongs to both screens, designed once, not to a phone-only variant. |
| DEC-012 | **Evidence decision** (asked by API/E2E, for AC-001, AC-002 and AC-005), refining DEC-006. Feeding speech into the simulator's or emulator's microphone safely is not possible here: the host's default input would capture the founder's room, and a virtual audio device is a system-wide change. So:<br>**iOS:** hosted tests give the recorder a synthetic PCM source through its audio-input parameter. That parameter is the real input-source seam; production passes the device microphone, and there is no launch argument or test-only branch in the app (DESIGN.md rule 11). The tests post the real `AVAudioSession` interruption and route notifications. The rest is real: permission and session, 16 kHz conversion, WAV, bridge reply, paired test node, Voice Input transcription, draft.<br>**Android:** the emulator's gRPC `injectAudio` first; if unavailable, the same seam in an instrumented test.<br>**Run for real on both:** the button's presence (AC-003), a permission denial (AC-004), real transcription of a phone-format WAV (IMP-01) and the largest WAV through the web view (IMP-13).<br>**Accepted untested scope:** a physical microphone capturing real speech, and physical audio-route changes, in the apps (FU-002). | Solution Designer | The risk is low and bounded: `AVAudioEngine` and `AudioRecord` input are standard APIs, and every step after the buffer is proven for real. The untested scope is closed by the founder's own first use after a release. Not taken: a dedicated test device with a loopback (hardware the team lacks here). Capturing the host's microphone is unsafe. |
| DEC-013 | The microphone in use going away mid-recording (a headset or Bluetooth microphone disconnected) ends the recording as an interruption: the message is shown, nothing is sent, and the draft is unchanged. On iOS that is a route change `oldDeviceUnavailable`, or an engine configuration change that stopped it; on Android, an `AudioRecord` read error. Any other route change is only observed. Asked by implementation (IR-004). | Solution Designer | Otherwise the recording would silently stop capturing and send partial audio. It is an OS interruption under UC-006 and REQ-005's clear failure. |
| DEC-014 | **Evidence decision** (asked by API/E2E, API-REV-001 Blocked): iOS's remaining journey, AC-002 (a Team member's real dictation) and the iOS parts of AC-003 to AC-006 (demo, foreground and denial, interruption, late-result privacy, errors), is **not accepted as untested**. It is run on this Mac in one worker, the private test build kept, as soon as TESTING.md allows (the 1-minute load under 20, no other heavy run). No pause or quiet window is asked of anyone (the founder's rule), and no other host. While the load blocks it, the ticket waits at API/E2E. If it stays blocked, the founder chooses a slot. **The founder's slot (2026-12-15), in reply to the load blocker, given to API/E2E directly:** "Just run no worries". It covers the two retained single-case runs only, now, despite a load above 20: the corrected Android case, then the iOS journey, one at a time; no builds, no parallel runs, no pause asked of anyone, no change to the host. | Solution Designer | iOS is half of the requested platforms, and DEC-012 accepted only the physical-hardware gap. The live WKWebView reply and the late-result privacy are not proven by the hosted tests alone. Android is proven for real (API-07, API-09). |
| DEC-006 | **Evidence plan:** UC-001 to UC-003 are proven with the real apps on an Android emulator and an iOS simulator, against an isolated test node with Voice Input installed, using real speech. Synthesized speech (macOS `say`) is fed into the emulator's or simulator's microphone, which takes the host's audio input. If the host cannot route audio into it, API/E2E asks for an evidence decision then. The founder's own phone and nodes are never used. | Solution Designer | Feasibility of the proof (requirements-engineering): the devices exist on this Mac; no credentials or money. |
