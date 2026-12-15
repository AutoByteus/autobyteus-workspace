# Design Review Report — autobyteus-848 (phone dictation)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/phone-dictation-848/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/phone-dictation-848/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/phone-dictation-848/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/phone-dictation-848/design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed: `handoff.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/phone-dictation-848/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer handoff, Architecture Design Complete (Large, High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: branch `codex/phone-dictation-848` at `e57f3da624` (base `origin/personal` `fffc6a9fa7`), read-only. I opened the web voice store and its modules, the composer target, the extension action client, `shellBridge.ts`, `authorizedTransport.ts`, `windowNodeContextStore.ts`, `pageResumeSignal.ts` and the mobile shell's components; the server's `api/rest/extensions.ts`, `node-route-permissions.ts`, `extension-manager.ts`, the extension domain and the Node Access Model; Android's `ShellBridge.kt` and `MainActivity.kt`; and iOS's `ShellBridgeHandler.swift`, `AutoByteusWebViewController.swift`, `AppShellCoordinator.swift`, `SceneDelegate.swift` and `MediaAudioSession.swift`. Module graph: an import parser over `autobyteus-web` (`/tmp/arch-review-scripts/web_graph_848.py`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: four subsystems (server, web, Android, iOS), two native recorders, a store refactor, a change to the phones' permissions and a new bridge contract.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes. Dictation in the phone apps' agent, Team member and Org member inputs. The phone records natively, the connected node transcribes, and the text goes into the draft unsent. A narrow NA-7 exception allows a phone to read readiness and call `transcribe` only. The desktop is unchanged.
- Relevant existing behavior and evidence confirmed:
  - the phone skips availability (`localVoiceInput.ts:52`);
  - the generic action route is owner-only (`node-route-permissions.ts:91-92`), and the gate's default for an unlisted route is OWNER_AND_PHONE (`:137`);
  - the composer target drops a transcript whose destination is not current (`useComposerVoiceTarget.ts`);
  - the shells' bridges are per page and origin-scoped (`ShellBridge.kt:52-62`, `AutoByteusWebViewController.swift:28`).
- Scope guardrail confirmed: yes (In Scope UC-001 to UC-007; preserved UC-008; Out Of Scope and Non-Goals as written).
- Approved change, preserved behavior, and outside scope understood: yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`.
- Remaining material ambiguity: none in the requirements.
- Use cases missing from the design: none.
  - The phone renders only `AgentEventMonitor` → `AgentUserInputTextArea` (`MobileRunTargetView.vue:27,50`).
  - The other `VoiceInputButton` surfaces (`ChatComposer`, `MemorySearchPanel`, `ProjectEditor`, `TaskDescriptionComposer`) are not on the phone, so turning `isAvailable` on there adds no unsupported surface.
- Statements about existing code, opened at their lines: all hold. The one exception is the Risks line on Android's large-message path (L-002).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Unclear: the capture port is undefined (AR-001) | Confirmed | AR-001 |
| UC-002 | New | Pass | Pass (screenshot; same composer) | As UC-001 | Confirmed | AR-001 |
| UC-003 | New | Pass | Pass | As UC-001; the iOS audio session (AR-005) | Confirmed | AR-001, AR-005 |
| UC-004 | New | Pass | Pass | Fail: the phone's foreground re-check has no owner (AR-004) | Confirmed | AR-004 |
| UC-005 | New | Pass | Pass | Fail: the lifecycle signal vs the permission prompt (AR-003); the permission owner (AR-006) | Confirmed | AR-003, AR-006 |
| UC-006 | New | Pass | Pass | Fail: the app-side end on node switch or new document has no owner (AR-003); capture-initiated ends are not on the port (AR-001) | Confirmed | AR-001, AR-003 |
| UC-007 | New | Pass | Pass (`extensionActionClient.ts` codes) | Pass | Confirmed | — |
| UC-008 | Passing through | Pass | Pass | Unclear: the settings Test's diagnostics and live level after the split (AR-001, AR-002) | Confirmed | AR-001, AR-002 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `handoff.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec, Task Design Health Assessment | — |
| Root-cause classification is explicit and evidence-backed | Pass | The store hard-wires the embedded node and web capture (`localVoiceInput.ts:52,66`; `voiceRecording.ts:127`) | — |
| Refactor needed now / no refactor / deferred decision is explicit | Pass | A narrow refactor now: split the flow from capture, homes, availability rule to the node | — |
| Refactor decision is supported by the concrete design sections | Fail | The split's seam (the capture port, and the store/flow state direction) is not designed | AR-001, AR-002 |

## Data Contract Verdict

| Record / Message | Fields: meaning, writer, reader | Identities / lifecycle | Flows walked with example | Checked against real deps | Layers follow it | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| N-1 `GET /rest/voice-input` `{available}` | Pass | Pass | Pass | Pass (gate default `:137`) | Pass | Pass |
| N-2 `POST /rest/voice-input/transcribe` | Pass | Pass | Pass (UC-002 example) | Pass (body limit, codes); 16 kHz is Step 1's gate | Pass | Pass |
| B-1 bridge messages | Pass (field review; `durationMs` dropped) | Pass (`id` page-made, echoed) | Pass | Pass (`hello` precedent, per-origin bridge) | Pass | Pass |

The format rate is left open on purpose behind Step 1's gate ("16 kHz, else 48 kHz and about 3.5 minutes"). The contract does not change either way, so this is not a finding.

## Persisted-Data Transition Verdict (When Applicable)

N/A. No stored data changes, and the desktop's microphone key is unchanged.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs owner | Naming | One owner per node | Off-spine | Secondary attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 dictate | Pass | Pass | Pass | Pass | Fail: capture-initiated ends have no step (AR-001) | Pass | N/A | Fail (AR-001) |
| S-2 availability | Pass | Pass | Pass | Pass | Fail: "app foreground" has no owner on the phone | Pass | N/A | Fail (AR-004) |
| S-3 phone capture | Pass | Pass | Pass | Pass | Pass | Pass | Pass (at S-1 "capture") | Pass |
| S-4 app lifecycle end | Pass | Pass | Pass | Pass | Fail: the trigger (which lifecycle signal) and the node-switch/new-document end are not owned | Pass | Pass | Fail (AR-003) |
| S-5 node transcription | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public entry clear | Internals stay internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `voiceInputStore` (components' one entry) | Pass | Fail: today the store state carries web-capture internals (`types/voiceInput.ts` `VoiceInputStoreState`: `audioContext`, `audioWorklet`, `stream`, `flushPromiseResolve`, `captureWatchdogTimer`); the design moves their ownership to `webAudioCapture` without saying they leave the store | Pass | See AR-002 (scored under Dependency Graph) | — |
| Dictation routes N-1/N-2 | Pass | Pass | Pass (the gate judges the pattern) | Pass | — |
| B-1 bridge | Pass | Pass | Pass (main frame, origin) | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Transcript destination and draft merge | Pass | Pass (reused unchanged) | N/A | Pass | — |
| Credentialed fetch | Pass | Pass (`authorizedFetch`; the desktop gets no bearer, so Electron's origin credential applies as today) | N/A | Pass | — |
| Phone foreground signal | Fail | Fail: `services/liveStreamLifecycle/pageResumeSignal.ts:58` (`subscribePageResume`) already owns "the page became visible again" | — | Fail (AR-004) | — |
| Extension readiness | Pass | Pass (`ExtensionItem.ready`, `extension-manager.ts:348-360`) | Pass (`isVoiceInputAvailable`) | Pass | See Residual Risks on roles |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| "Is Voice Input available" | `voiceInputStore.ts:47-48` → node rule | One owner (node) | Pass | — |
| "Which node dictates" | the homes | One owner per runtime | Pass | — |
| Recording identity | `shellVoiceCapture` | One owner | Pass | — |
| 10-minute limit | the app recorders | One owner | Pass | — |
| Phone microphone permission | ownership map: the recorder; file map: `MainActivity.kt` ("if it would pass 500, the permission request goes into `voice/`") | One owner | Fail | The permission owner and its file are undecided (AR-006) |
| `transcribe` via two routes | generic route `extensions.ts:68`, N-2 | Separate on purpose | Pass: a change to who may dictate touches N-2's gate only | — |
| **iOS app audio session (not in the design's check)** | `MediaAudioSession.swift:19-28` (sets `.playback`, restores the previous category at `end`) and the new `ShellVoiceRecorder` (`AVAudioSession`, file map) | — | Fail | Two writers of one process-wide category (AR-005) |
| **The phone's "page visible again" signal (not in the design's check)** | `pageResumeSignal.ts:58` | — | Fail | No owner named for S-2 on the phone; the desktop's `window` `focus` listener (`localVoiceInput.ts:37`) moves into `computerDictationHome` (AR-004) |

## Dependency Graph Verdict

Module graph of the current code:
- Tool: an import parser over `autobyteus-web`, type-only imports included (`/tmp/arch-review-scripts/web_graph_848.py`), at `e57f3da624`.
- Mutual pairs in the area:
  - `stores/voiceInputStore.ts` [value] ↔ `stores/voiceInput/localVoiceInput.ts` [type];
  - `stores/voiceInputStore.ts` [value] ↔ `stores/voiceInput/voiceRecording.ts` [type].

  Both modules are "plain functions on the one public store; they call its other actions through it" (`localVoiceInput.ts:13-18`, `voiceRecording.ts:11-16`).
- None of the new edges closes a cycle: `windowNodeContextStore`, `shellBridge`, `authorizedTransport`, `extensionActionClient` and `nodeStore` do not reach `voiceInputStore`.

The planned graph is explicit: `Fail`.
- The edges below the store are listed.
- It does not say whether `voiceDictation`, the homes and `webAudioCapture` keep the existing pattern (take the store, import its type and call its actions). That pattern keeps both pairs and creates three more.
- The alternative is that each module owns its state and publishes to the store, so the store → module direction holds.
- The ownership map points both ways. It moves state to the modules (`voiceDictation` holds `transcriptTarget` and the attempt generation; `webAudioCapture` holds the stream and context). It also says the store "holds the states, error, latestResult", which the flow writes.

| Common Dependency Break | Adds/Extends | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Undecided (AR-002) | `voiceInputStore.ts:4-5` ↔ `localVoiceInput.ts:11`, `voiceRecording.ts:9` | Cause: the flow's state (`isStarting`, `isRecording`, `isTranscribing`, `transcriptTarget`, `startupAttemptGeneration`) and web capture's state (`stream`, `audioContext`, `audioWorklet`, `flushPromiseResolve`, watchdog, `liveInputLevel`) live in the store's state, so the modules must reach back into it. Move: decide the owner of each state group and the direction: the store reads, or the modules publish through one narrow sink | Fail (AR-002) |
| An edge against a spine | No | — | — | Pass |
| Shared/lower module → feature | No | `types/voiceInput.ts` imports only `types/extensions` (type) | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | homes chosen once at store creation | — | Pass |
| Unused or missing edge | Missing | `phoneDictationHome` has no edge to the foreground signal S-2 needs (AR-004) | See AR-004 | Fail (AR-004) |

Import claims in the design: none were made beyond the planned edges. `N/A`.

## Interface Boundary Verdict

| Interface | Subject clear | Singular | Identity explicit | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `VoiceCapture` (port) | Pass | Unclear | Fail | Medium | Fail (AR-001) |
| `DictationHome` | Pass | Pass | Fail: its members (`capture`, `nodeBaseUrl()`, the availability read, initialization and listeners) are implied, not listed | Low | Fail (AR-001) |
| N-1, N-2 | Pass | Pass | Pass | Low | Pass |
| B-1 | Pass | Pass | Pass (`id`) | Low | Pass |

Principle 8's empty indirection check: `Pass`. `VoiceCapture` has two real I/O implementations, and `DictationHome` pairs a node with a capture per runtime.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation clear | Decision sound | Supports spine owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Web `stores/voiceInput/` | Fail | Pass | Fail | Fail | AR-001, AR-002 |
| Server `api/rest/extensions.ts` + extensions domain | Pass | Pass | Pass | Pass | L-001 path |
| Android `voice/`, `web/`, `MainActivity` | Fail | Pass | Fail | Fail | AR-003, AR-006 |
| iOS `Shell/` | Fail | Pass | Fail | Fail | AR-003, AR-005 |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| WAV layout (worklet, two native encoders) | Pass | Pass (one per platform; three languages) | Pass | Pass | Same layout as `voice-input-recorder.worklet.js:17-29` |
| Error-code → message mapping | Pass | Pass (`voiceDictation` owns it) | Pass | Pass | Web capture's errors are localized strings today (`buildMicrophoneAccessError`); see AR-001 |

## Shared Structure Tightness Verdict

| Structure | One meaning | Redundant removed | Overlap controlled | Variant decision | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `VoiceInputStoreState` | Pass | Undecided (AR-002) | Pass | N/A | Carried in AR-002 | `voiceInput: ExtensionItem` becomes `available: boolean` (design) |
| `{available}` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed: `Pass`. The store's consumers are `VoiceInputButton`, `VoiceInputStatusRow`, `VoiceMicrophonePanel` and `extensionsStore.ts:129,192`. The design keeps the store's public surface, so none of them changes.

One meaning per word: `Pass` ("dictation home" internal; "Voice Input" unchanged).

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `voiceDictation.ts`, `webAudioCapture.ts`, homes, `shellVoiceCapture.ts` | Pass | Pass | N/A | Pass | — |
| `extensionActionClient.ts` | Pass | Pass | N/A | Pass | Gains the two dictation calls; the generic call stays for settings |
| `autobyteus-server-ts/src/extensions/…/voice-input-availability.ts` | Pass | Pass | N/A | Pass | L-001: the folder is "…" |
| Android `MainActivity.kt` | Fail | Fail | N/A | Fail | The permission request is placed by line count, not by owner (AR-006) |
| `VoiceRecorder.kt`, `ShellVoiceRecorder.swift` | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/extensions/…/voice-input-availability.ts` | Fail (L-001) | Pass | Low | Pass with L-001 | `domain/` holds the other rules (`extension-availability.ts`) |
| Others | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `localVoiceInput.ts` | Pass | Pass | Pass | Pass | — |
| `voiceRecording.ts` | Pass | Pass | Pass | Pass | — |
| Web availability rule + `GetExtensions` read for availability | Pass | Pass (N-1) | Pass | Pass | — |
| Desktop transcription via the generic route | Pass | Pass (N-2) | Pass | Pass | The generic route stays for settings (`getSettings`, `setLanguage`) |
| The "later stage" comment | Pass | N/A | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Retention | Clean cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Desktop to N-1/N-2 | No | Pass (DESIGN.md rule 9) | Pass | — |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–5 | Pass (Step 1's runtime gate first; the desktop specs guard Step 2) | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| B-1 exchange | Yes | Pass (UC-002) | N/A | Pass | — |
| `VoiceCapture` port | Yes | Fail | N/A | Fail | See AR-001 |

## Design Walk Verdict

`Fail`. My own walk:

- **UC-001 to UC-003, stop path:** carried through S-1, S-3 and S-5.
- **DEC-007, limit reached:** the app sends `recordingFinished{limitReached:true}` unasked. DEC-007 says "transcribe what they have", so the flow must start the transcription without a stop press. No S-1 step or port member receives an app-initiated finish (AR-001).
- **UC-006, background:** `recordingEnded{BACKGROUND}` is likewise unsolicited (AR-001).
  - The design says the end comes from "`onPause`/`onStop`" (Android) and "the scene lifecycle hook" (iOS).
  - On Android, the runtime permission dialog pauses the activity.
  - On iOS, the permission alert makes the scene resign active.
  - An end tied to `onPause` or `sceneWillResignActive` therefore cancels the very start UC-005 is prompting for (AR-003, P-1).
- **UC-006, node switch:**
  - The design's walk says "the page unloads → the app discards".
  - In code, Android's `openPage` calls `destroyWebHost()` and builds a new `ShellBridge` (`MainActivity.kt:209-231`). iOS builds a new `WebShellViewController` (`AppShellCoordinator.swift:224-226`).
  - The page cannot be relied on to send `cancelRecording` while it unloads.
  - No app owner is named that ends the recorder on page-host teardown or on a new document (`onPageStarted`, `didStartProvisionalNavigation`) (AR-003, P-2).
- **UC-004, foreground:**
  - The desktop re-reads on `window` `focus` (`localVoiceInput.ts:37`).
  - The phone's WebViews report foreground through `visibilitychange`, which `pageResumeSignal.ts` already owns.
  - `phoneDictationHome` starts nothing, so AC-003's "returns to the foreground" has no trigger (AR-004).
- **UC-003, iOS, a protected media file opened during a recording** (a file in the same conversation; NA-8 `playMedia`):
  - `MediaAudioSession.begin()` sets `.playback`, and `end()` restores the earlier category.
  - The recorder's session and engine are changed under it, and no rule says what the recording does (AR-005, P-3).
  - On Android the player is another activity, so `onStop` ends the recording as BACKGROUND once AR-003 fixes the signal.
- **UC-005, Android:**
  - The permission result arrives at `MainActivity.onRequestPermissionsResult` (`MainActivity.kt:151-154`, today routed to `qrScanCoordinator`).
  - The ownership map gives the request to the recorder, while the file map gives it to `MainActivity` or `voice/` by line count (AR-006).
- **UC-007 and UC-008:** walk through (codes, availability refresh; the desktop on N-1/N-2). The settings Test's level meter and diagnostics need the capture port to carry them (AR-001).

## Material Premise Validation (Only When Needed)

### P-1 — The phone's microphone permission prompt fires the lifecycle signal the design uses for "left the foreground"

- Related requirement: REQ-003, REQ-004; DEC-004.
- Use cases: UC-005, UC-006.
- Initiating basis kind: `User`.
- Trigger: the first press of the microphone with no permission yet (UC-005, AC-004).
- Support evidence: the composer's `VoiceInputButton`. The design's `startRecording` path asks the OS for the permission at that press.
- Forward path:
  - Android: `requestPermissions` opens the system permission activity over `MainActivity`, and `MainActivity.onPause` runs. `onStop` does not, because the dialog is translucent.
  - iOS: the microphone alert makes the scene resign active (`sceneWillResignActive`). It does not enter the background.
- Consequence: an end wired to `onPause` or `sceneWillResignActive` ends the pending start. After "Allow", nothing records, and UC-005's "allow → recording starts" fails.
- Reachability: `Reachable`.
- Review consequence: AR-003 names the signal: `onStop` on Android, `sceneDidEnterBackground` on iOS, or an equivalent that the prompt does not fire.

### P-2 — A node switch during a recording tears down the page host without a page message

- Related requirement: REQ-004 ("Recording ends on … switching node").
- Use cases: UC-006, AC-005.
- Initiating basis kind: `User`.
- Trigger: the page's node list (`showNodeList`), then another node.
- Support evidence: `ShellBridge.Actions.onShowNodeList` → `renderList(SwitchList)` → `onOpenNode` → `flow.open(entry)` → `openPage` → `destroyWebHost()` (`MainActivity.kt:209-231, 283-291`). On iOS, `AppShellCoordinator.openPage` (`:224`).
- Forward path: the old WebView is destroyed with its bridge, and no `cancelRecording` is guaranteed from an unloading page.
- Consequence: unless the app ends the recorder on teardown, the microphone stays open for a page that no longer exists. That breaks the privacy constraint of REQ-004.
- Reachability: `Reachable`.
- Review consequence: AR-003 names the app owner and trigger.

### P-3 — On iOS, a protected media file opened while recording

- Related requirement: REQ-004 (recording ends on interruption); NA-8 (`playMedia`).
- Use cases: UC-003, UC-006.
- Initiating basis kind: `User`.
- Trigger: while recording, the owner taps a video or audio file in the same conversation.
- Support evidence: `ShellBridgeAction.PlayMedia` / iOS `NativeMediaPlayer` (`NativeMediaPlayer.swift:34`, `MediaAudioSession`).
- Forward path: the player shows inside the app, and `MediaAudioSession.begin()` sets `.playback` and activates the session (`MediaAudioSession.swift:19-28`). The app stays in the foreground, so no background signal fires.
- Consequence:
  - the recorder's input is cut by a category without input;
  - at `end()` the session goes inactive and the earlier category is restored;
  - the recording's outcome is undefined (no B-1 reason is sent).
- Reachability: `Reachable`.
- Review consequence: AR-005 names one rule.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. The data contract (N-1, N-2, B-1), the server boundary and the removal plan are sound. The web refactor's seam and the apps' recording lifetime are not designed far enough to build on.

## Findings

### AR-001 — The capture port and the home are named, not defined, so capture-initiated ends have no path (Design Impact, Medium, Interfaces)

- Protects: UC-001 to UC-003 and UC-006 to UC-008; REQ-004, REQ-005, REQ-007; DEC-007; AC-005, AC-006, AC-008.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:** `types/voiceInput.ts` "owns `VoiceCapture`, `DictationHome`", but the design lists no members. The spine uses `home.capture`, `capture.finish()`, `capture.cancel()` and `home.nodeBaseUrl()`. That is not enough to build the flow both captures plug into:
  - **App- or capture-initiated ends** reach the flow through no member:
    - `recordingFinished{limitReached:true}`, which DEC-007 says is transcribed without a stop press;
    - `recordingEnded{BACKGROUND|INTERRUPTED}`;
    - the web watchdog's "no capture frames" (`voiceRecording.ts:33-56`).

    The design does not say who drives: a promise the flow awaits, or an event the capture raises to the flow.
  - **The finish payload:**
    - the settings Test (UC-008) shows diagnostics (`VoiceMicrophonePanel.vue:80`, `VoiceInputCaptureDiagnostics`);
    - the phone gives none;
    - `limitReached` exists only on the phone.
  - **The live level** (`liveInputLevel`, written by the worklet, read by the settings Test, `VoiceMicrophonePanel.vue:106`) has no member.
  - **Errors:** `voiceDictation` owns "the messages per code", but web capture produces localized strings today (`buildMicrophoneAccessError`). `VoiceCaptureError` is named without its codes or its mapping from web errors.
  - **`DictationHome`'s availability read:** `hello.recording` plus N-1, and its listeners.
- **Required update:** write both interfaces in the design:
  - `start(...)`, with its result and its failure codes;
  - `finish()` → `{ wav, diagnostics | null, limitReached }`;
  - `cancel()`;
  - how an unsolicited end reaches the flow, and which flow step handles each one;
  - the level;
  - the home's members.

  Name the owner that drives each.
- **Why proportionate:** it is the one seam the refactor exists to create. Without it, each capture would invent its own end path, and the flow would branch on the capture kind, which is what the refactor exists to avoid.
- Recipient: Solution Designer.

### AR-002 — The store's state and the direction between the store and its modules are undecided (Design Impact, Medium, Dependency Graph)

- Protects: UC-001 to UC-008; REQ-007; AC-008.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:**
  - The existing modules take the store and call it back, which makes two mutual pairs: `voiceInputStore.ts` ↔ `localVoiceInput.ts` and `voiceInputStore.ts` ↔ `voiceRecording.ts`, both found by the parser.
  - All of their state lives in `VoiceInputStoreState`. That includes web-capture internals (`audioContext`, `audioWorklet`, `stream`, `flushPromiseResolve`, `captureWatchdogTimer`, `hasReceivedCaptureStats`) and computer facts (`audioInputDevices`, `microphonePermissionState`, `microphoneDeviceId`).
  - The ownership map moves ownership of these to `voiceDictation`, `webAudioCapture` and `computerDictationHome`. It also leaves the store "holding the states", which the flow writes.
  - The planned graph does not say whether the new modules import the store. If they do, both pairs remain and three more appear. If they don't, the design must say how they publish.
  - The settings panel's reads go through the store: devices, permission, microphone, level and latest result (`VoiceMicrophonePanel.vue:20-118`). The design does not say how those reads are served once their owner is `computerDictationHome` or `webAudioCapture`.
- **Required update:**
  - For each state group, name its owner: flow, web capture, computer home or store.
  - Name the direction: for example, the store creates the home and the flow and reads their reactive state, with no module importing the store. Alternatively, the flow writes through one narrow sink that the store passes in.
  - List which `VoiceInputStoreState` fields leave the store.
  - Add the resulting edges, and the forbidden `module → voiceInputStore`, to the Dependency Rules.
- **Why proportionate:** the pairs exist today and the refactor touches every file in them. Deciding now costs a paragraph. Leaving it to implementation either keeps the cycle or splits state ownership between the store and the modules.
- Recipient: Solution Designer.

### AR-003 — The apps' recording lifetime is not decided: which lifecycle signal ends it, and who ends it on node switch or a new document (Design Impact, Medium, Design Walk)

- Protects: UC-005, UC-006; REQ-003, REQ-004; DEC-004; AC-004, AC-005.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:**
  - **The lifecycle signal.**
    - On Android, the design ends the recording on "`onPause`/`onStop`", and on iOS on "the scene lifecycle hook".
    - The permission prompt fires Android's `onPause` and iOS's `sceneWillResignActive` (P-1). Wired to either of those, UC-005's first press asks for the permission and then cancels its own start.
  - **Node switch and new document.**
    - The design's walk relies on "the page unloads → the app discards".
    - No app owner or trigger is named. Android tears down the page host in `destroyWebHost()` and builds a new `ShellBridge` (`MainActivity.kt:215-222`). iOS builds a new `WebShellViewController` (`AppShellCoordinator.swift:224-226`).
    - A reload or new document in the same WebView (`onPageStarted`, already used for full screen at `MainActivity.kt:225`; iOS `didStartProvisionalNavigation`, `AutoByteusWebViewController.swift:81`) has no end either (P-2).
  - **The recorder's instance:** who creates and holds it, and so who can reach it from these hooks (per bridge, or per activity or scene), is not stated.
- **Required update:**
  - Name the signal: Android `onStop`, iOS `sceneDidEnterBackground`, or equivalents the permission prompt does not fire.
  - Name the owner that holds the recorder instance and ends it on page-host teardown and on a new document.
  - Draw both on S-4.
- **Why proportionate:** both are reachable on the supported path (P-1, P-2). One breaks UC-005's happy path, and the other leaves the microphone open against REQ-004.
- Recipient: Solution Designer.

### AR-004 — The phone's foreground re-check (S-2) has no owner; an existing signal owner is not reused (Design Impact, Medium, Data-Flow Spines)

- Protects: UC-004; REQ-002; AC-003.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:**
  - S-2 starts at "input shown or app foreground", but on the phone only "input shown" has a trigger (`VoiceInputButton.vue:73-76`).
  - The desktop's re-read on `window` `focus` (`localVoiceInput.ts:35-38`) moves into `computerDictationHome`, and `phoneDictationHome` starts nothing.
  - The phone WebViews report foreground with `visibilitychange`. The web already owns that signal in `services/liveStreamLifecycle/pageResumeSignal.ts` (`subscribePageResume`, `:58`), and the phone shell uses it (`MobilePairedShell.vue:145`).
  - As designed, AC-003's "the app returns to the foreground" has no trigger.
- **Required update:** name S-2's phone trigger and its owner. For example, `phoneDictationHome` subscribes to `subscribePageResume` and calls the store's `refreshAvailability`. Add the edge to the Dependency Rules and the item to the overlap check.
- **Why proportionate:** it is one edge to an existing owner, and without it the acceptance criterion cannot pass.
- Recipient: Solution Designer.

### AR-005 — On iOS, two owners would set the app's audio session (Design Impact, Medium, Ownership Overlap And Reuse)

- Protects: UC-003, UC-006; REQ-004; preserved NA-8 playback.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:**
  - `MediaAudioSession` owns the shared `AVAudioSession` while the player shows. It saves the earlier category, sets `.playback` and restores the earlier category at the end (`MediaAudioSession.swift:8-51`).
  - `ShellVoiceRecorder` will set a recording category on the same process-wide session. The design's overlap check does not list the session.
  - Opening a protected media file during a recording (P-3) is reachable inside the foreground app. The player's category cuts the recorder's input, and no B-1 reason or rule covers it.
  - Separately, the restore at `end()` brings back whatever category was set before, which may be the recorder's.
- **Required update:** add the audio session to the overlap check and give it one rule. For example:
  - the recorder ends its recording as `INTERRUPTED` before the player begins, with `playMedia` checking the recorder first;
  - or the bridge refuses to open the player while recording;
  - or one app-level session owner serves both.

  Name who drives it.
- **Why proportionate:** one sentence and one call site. Without it, the player and the recorder silently break each other on a supported path.
- Recipient: Solution Designer.

### AR-006 — The Android permission request's owner and file are undecided (Design Impact, Medium, Owner-To-File Mapping)

- Protects: UC-005; REQ-003; AC-004.
- Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:**
  - The ownership map gives "the permission request" to `VoiceRecorder`.
  - The file map puts it in `MainActivity.kt`, "if it would pass 500, … into `voice/`". The owner is chosen by line count.
  - Android delivers the result to `MainActivity.onRequestPermissionsResult` (`MainActivity.kt:151-154`), which today forwards to `qrScanCoordinator`, the existing owner of the camera permission flow (precedent).
  - The edge between the activity and the recorder (or a coordinator) is not in the Dependency Rules.
- **Required update:**
  - Name one owner. For example, a `voice/` permission coordinator following `QrScanCoordinator`'s shape, which `MainActivity` forwards the result to.
  - Give it its file.
  - Add `MainActivity → <owner>` and `<owner> → VoiceRecorder` (or the reverse, with who drives the sequence) to the Dependency Rules.
- **Why proportionate:** the permission is the only path into recording on first use. Its owner should not move with a line count.
- Recipient: Solution Designer.

### L-001 — The server file's folder is "…" (Low, Owner-To-File Mapping)

- `autobyteus-server-ts/src/extensions/…/voice-input-availability.ts`. The other availability rule is in `src/extensions/domain/extension-availability.ts`. Write the folder.

### L-002 — The Risks line points at the wrong direction of the bridge (Low, Design Walk)

- "Android's large-message path exists" is the page → app path (`ShellBridge.kt:61`, `LARGE_MESSAGE_CHARS`).
- The WAV goes app → page: Android through `JavaScriptReplyProxy.postMessage`, which must also be kept for the unasked messages; iOS through `evaluateJavaScript` (`ShellBridgeHandler.swift:145`).
- Restate the risk for that direction on both platforms.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 8 | AR-004 |
| 4 | Boundary Encapsulation | 10 | — (the store-state concern is scored once, under AR-002) |
| 5 | Ownership Overlap And Reuse | 8 | AR-005 |
| 6 | Dependency Graph | 8 | AR-002 |
| 7 | Interface Boundaries | 8 | AR-001 |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 8 | AR-006, L-001 |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-003, L-002 |

- Overall: **8.9/10** (98/11). Below the 9.5 bar in categories 3, 5, 6, 7, 9 and 11.

## Classification

`Design Impact`. No requirement changes are needed.

## Recommended Recipient

Solution Designer.

## Residual Risks

- **Roles not used (suggestion, not a finding):**
  - The node's existing way to use an extension itself is a role (`provides`, `enabledProvider`, `computer-engine-role.ts`, `private-network-role.ts`).
  - The design instead names the `voice-input` id on the server, which is the first id-specific code in the extensions domain.
  - A role would need a contract version and a change to the Voice Input package in `autobyteus-extensions`, outside this ticket's scope. The web already names the id (`localVoiceInput.ts:55`), so the id-based route is proportionate.
  - Worth one sentence in the design's overlap check.
- **The gate's default for the security exception:** N-1/N-2 are open to phones because they are unlisted (`node-route-permissions.ts:137`), and the new NAS rows and AC-007 tests pin that behavior. Listing them explicitly next to `/rest/node-files` would make the exception visible in the gate itself. This is a suggestion.
- **Size of an iOS `evaluateJavaScript` reply:** a 10-minute WAV is about 26 MB of base64. Step 3 and Step 4 should measure one at the limit (L-002).
- **iOS demo:** `DemoWebViewController` also installs `ShellBridgeHandler` (`:16`). Its `hello` should not offer `recording`, or N-1 on the demo origin must answer `false`.
- **Step 1's gate** (16 kHz with the voice runtime) is correctly placed before the apps are built.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (P-1, P-2, P-3 Reachable, forward-traced)
- Score: overall 8.9/10. Categories below 10:
  - 3 Spines 8 (AR-004);
  - 5 Ownership 8 (AR-005);
  - 6 Dependency Graph 8 (AR-002);
  - 7 Interfaces 8 (AR-001);
  - 9 Owner-To-File 8 (AR-006, L-001);
  - 11 Design Walk 8 (AR-003, L-002).
- Notes: The node boundary (N-1/N-2 under the gate's default and NA-7 docs) and B-1's message contract are sound. All six Medium findings are local design additions. None changes behavior or needs the founder.
