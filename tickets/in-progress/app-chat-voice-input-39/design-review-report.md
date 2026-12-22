# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `9273135861`
- Supplemental Task Artifacts Reviewed: `evidence/design-probe/` (four files), `handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-001
- Current Review Round: 1
- Trigger: Solution Designer, "Architecture Design Complete"
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree code at base `e19bc82c07`; Lead Radar `e395d8e` (scratch clone); a TypeScript-parser import graph (1,649 files); one Chrome probe of this review (`evidence/architecture-review/`)

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: the iframe contract grows by two events, and an application gains a way to start a recording and receive words
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: yes. AutoByteus records, and the app gets state and words only
- Relevant existing behavior and evidence confirmed: `voiceInputStore.ts`, `VoiceInputButton.vue`, the application host, the links opener, the SDK panel and startup, Lead Radar `app.ts:168-190`
- Scope guardrail confirmed: yes
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity, if any: none
- Use cases missing from the design: none. Three situations inside listed use cases are not carried (AR-001, AR-003, AR-005)
- Statements about existing code opened at their lines: they hold, except "Target key ... cleared last" (L-001)

| UC ID | UC Status | Alignment | Trigger / Current Evidence | Spines / Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Fail | Needs Correction | AR-003 |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | New | Pass | Pass | Pass (toasts are at `z-[10000]`, above the app page) | Confirmed | - |
| UC-004 | New | Pass | Pass | Fail (Reload page) | Needs Correction | AR-005 |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | New | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-007 | New | Pass | Pass | Fail | Needs Correction | AR-002 |
| UC-008 | New | Pass | Pass | Fail (Configure over the bar) | Needs Correction | AR-001 |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | - |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | - |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/design-probe/` | Pass | Pass | Pass | Pass | Pass | - |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature | - |
| Root cause explicit | Pass | Two link-only checks gain a second reader | - |
| Refactor decision explicit | Pass | Yes, only that move | - |
| Decision supported | Pass, but incomplete | A third link rule was not compared | AR-002 |

## Data Contract Verdict

| Message | Fields | Identities / Lifecycle | Flows Walked | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ui.voice-input` | Pass | Pass | Pass | Pass | Pass | Pass |
| `host.voice-input` | Pass (the fields are right; how the page reads `available` is AR-003) | Pass: one `ended` per ID; the watcher and the settle after `startRecording` cover the store's silent refusals | Pass | Pass: SDK pages ignore unknown host events (`studio-iframe-bootstrap-provider.ts`, `eventName` check) | Pass | Pass |

Late words: an old `ended` posted to a new page is dropped by ID, because the IDs hold a random part. `busy` is needed and correct: after `cleanup()` during a transcription, `isTranscribing` stays true until the request ends.

## Persisted-Data Transition Verdict

`N/A`: everything is in memory.

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine Off Main Line | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `voiceInputStore` | Pass | Pass | Pass | Pass | Offers all that is needed: start, stop, cancel by key and by source |
| `ApplicationIframeHost` | Pass | Pass | Pass | Pass | Only sender and receiver |
| `ApplicationVoiceInput` | Pass | Pass | Pass | Pass | - |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Recording, transcription, messages | Pass | Pass | N/A | Pass | - |
| Gate for a page's request | Fail | Fail | N/A | Fail | AR-002 |
| SDK voice controls | Pass | Pass | Pass | Pass | The SDK has no Vue |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Shown and running | `applicationLinksStore.ts:60-65`; composable | One owner, moved to `runningApplicationsStore` | Pass (that store already reads the host store; no cycle) | - |
| Recent user action | `applicationLinksStore.ts:81`; composable | One owner, a util | Pass | - |
| "Something of AutoByteus is open over the page" | `applicationLinksStore.ts:67-72` | Not listed | Fail | AR-002 |
| Dictation phase | store; composable | One owner: the store | Pass | - |
| Page's and host's dictation | `AgentChatVoice`; composable | Separate | Pass | - |
| Join rule, status words | SDK; web | Copy, deviation 2 | Pass — deviation recorded, reason holds | An installed app keeps its own copy anyway |

## Dependency Graph Verdict

Module graph: parser over web and frontend SDK, type-only and dynamic imports included, base `e19bc82c07`. There are 26 mutually importing file pairs, none in applications, voice input or the frontend SDK. No listed edge closes a cycle: neither `voiceInputStore` nor `runningApplicationsStore` reaches any file that will import it, and `applicationHostStore` does not reach `runningApplicationsStore`.

The planned graph is explicit: `Fail` (AR-004).

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | Not by the listed edges; an unlisted type edge would | AR-004 | The window type sits with the provider | Fail |
| Edge back against a spine | No | - | - | Pass |
| Lower-level module on a feature | No | - | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | Yes, the client `WeakMap` | `application-client.ts` `computerDesktopUrls` precedent | Set before `onBootstrapped`; "none" is a real state (standalone) | Pass — deviation recorded, reason holds |
| Unused or missing edge | Yes, missing | AR-004 | - | Fail |

Claims about imports: `Pass` ("the running store already imports the host store").

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ApplicationVoiceInput`, `createVoiceInput`, `offerVoiceInput` / `voiceInputOf` | Pass | Pass | Pass | Low | Pass |
| `createAgentChatVoice`, `AgentChatView` additions | Pass | Pass | Pass | Low | Pass |
| `useApplicationDictation` | Pass | Pass | Pass (which launch ID: AR-005) | Low | Pass |
| `ApplicationMicrophoneNotice` | Pass | Pass | Not written | Low | Pass with L-002 |

Empty indirection check: `Pass`. `ApplicationVoiceInput` hides envelope, origin and IDs.

## Subsystem / Capability-Area Allocation Verdict

| Area | Clear | Decision Sound | Right Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Contracts, SDK, web applications, web voice input | Pass | Pass | Pass | Pass | - |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Request and update unions | Pass | Pass | Pass | Pass | - |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Variant Decision | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Unions by `kind` | Pass | Pass | Pass | Pass | Pass | - |

Derived consumers of the changed source list: `Pass` (checked: only the store, `VoiceInputButton`, `VoiceMicrophonePanel`). Vocabulary: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All files in the target mapping | Pass | Pass | Pass | Pass | `agent-chat-view.ts` is at 461 lines; the design keeps it under 500 |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files | Pass | Pass | Low | Pass | Beside their peers |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Two link-only checks | Pass | Pass | Pass | Pass | No dead code seen in the touched files |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path? | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Older apps and hosts | No | Pass | Pass | Additive events in contract "4", as autobyteus-749 |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Six-step sequence | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Late words, derived phase, refused start, draft rule | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Fail`: AR-001 (UC-006, UC-008), AR-003 (UC-001), AR-005 (UC-004). The other walks pass, including Lead Radar A -> B -> A: its key is the binding, which stays the same for one search, and it closes the panel when a search has no conversation.

## Material Premise Validation

### MP-1 — AutoByteus's own surface covers the notice while the microphone is on

- Related requirement: REQ-007, AC-007. Use cases: UC-006, UC-008
- Initiating basis: `User`. While dictating, the user opens Configure from the phone bar's ⋮ menu, or Configure / Agent activity from the desktop controls menu
- Forward path, phone: `navigation.openApplicationConfigure` -> `screen` stays `app` (`useMobileNavigation.ts`, `applicationConfigureOpen`) -> `setShownApplication` keeps the app shown (`MobileApplicationHost.vue:137-140`) -> eligibility stays true, recording goes on -> `MobileApplicationConfigure.vue` is `fixed inset-0 z-30` with its own header, so the bar and its notice are covered
- Forward path, desktop: `openSidePanel` -> overlay `z-10`, panel `right-0 z-20 max-w-xl` (576 px) (`ApplicationFullModeHost.vue:84-94`) -> the panel covers the top centre whenever the app area is narrower than 1,152 px
- Consequence: the microphone is on and no indication or Cancel is visible
- Reachability: `Reachable`

### MP-2 — A page starts a recording from input the user gave to AutoByteus, not to the app

- Related requirement: REQ-006, UC-007. Use case: UC-007
- Initiating basis: `Contract` (an installed page may send `start` at any time; UC-007 names the page that asks by itself)
- Forward path: the user types in AutoByteus's Configure panel over the shown app -> the host window has user activation -> a `start` from the page's timer meets shown, running, bootstrapped, active, not busy -> recording. Measured: `evidence/architecture-review/host-panel-activation-result.txt`
- Consequence: recording that no action in the app asked for, with the notice possibly covered (MP-1)
- Reachability: `Reachable`

### MP-3 — `available` turns false during the app's own recording

- Related requirement: REQ-002, REQ-003. Use case: UC-001
- Initiating basis: `System`. The window regains focus, or the phone page resumes, which reads availability again (`computerDictationHome.ts:89-94`, `phoneDictationHome.ts` `subscribeRecheck`)
- Forward path: `readVoiceInputAvailable` answers `false` for any failed read (`extensionActionClient.ts:51-58`), or Voice Input was turned off in another window -> `available=false` while `isRecording` stays true -> `status {available:false}` -> the panel hides its button
- Consequence: the user cannot stop and keep the words; only the notice's Cancel is left, which discards them
- Reachability: `Reachable`

### MP-4 — Reload page while the node answers slowly

- Related requirement: REQ-008, AC-006. Use case: UC-004
- Initiating basis: `User`. Reload page in the controls menu or the phone's ⋮ menu, during a recording
- Forward path: `reloadPage` writes a new launch ID with status `ready` -> `commitLaunchDescriptor` first awaits `GET /applications/:id/page` (no timeout, `applicationRestClient.ts`) -> only then `launchState` leaves `bootstrapped` (`ApplicationSurface.vue:228-263`)
- Consequence: until the node answers, the old page is still eligible, the microphone stays on, and words can still be delivered to it
- Reachability: `Reachable`

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

All findings are `Within Approved Scope`, change no approved behavior, and go to the Solution Designer.

### AR-001 — AutoByteus's own Configure and side panel can cover the microphone notice (Design Impact, High, category 11)

- Protects: REQ-007, AC-007, UC-006, UC-008
- Problem: the recording continues while the only trusted indication and its Cancel are hidden. DEC-001 rests on that notice instead of a consent question
- Evidence: MP-1
- Required update: decide what happens to a running dictation when AutoByteus puts its own surface over the app, for the phone's Configure, the desktop side panel and the modals (Stop question, link box). Either the notice stays visible and usable there (name its layer and, on the phone, where it shows while Configure is open), or `useApplicationDictation` discards the dictation. Discarding extends REQ-008's list, so update that requirement if you choose it. Walk both hosts and add the cases to AC-007
- Proportionate: one placement or one condition, no new owner

### AR-002 — The links gate has a third rule that dictation neither takes nor rejects (Design Impact, Medium, category 5)

- Protects: REQ-006, UC-007, AC-008
- Problem: the outside-links gate, which the requirements cite as the precedent, also refuses while a controls menu, a side panel, the Stop question or the narrow drawer is open (`applicationLinksStore.ts:67-72`, `applicationExternalLinkOpener.ts:80`). The design compares only two of the three page rules. As designed, a click or key press in AutoByteus's own panel lets the page's timer start the microphone
- Evidence: MP-2
- Required update: add this rule to the overlap check with one owner for both readers, as for the other two, and apply it to `start`; or record why dictation needs no such rule. The page cannot be clicked while these surfaces are open, so refusing costs the user nothing
- Proportionate: moves one existing predicate

### AR-003 — The Stop button disappears when availability drops during the page's own dictation (Design Impact, Medium, category 11)

- Protects: REQ-002, REQ-003, UC-001
- Problem: the contract table gives `available` one reading, "button shown or not". AutoByteus's own rule keeps the button for a target whose dictation still runs (`voiceInputStore.ts:121-124`, `isVoiceButtonShownFor`). Implemented as written, one failed availability read hides Stop in mid-recording
- Evidence: MP-3
- Required update: state the rule in `AgentChatVoice` and the contract table: shown when `available`, or while the panel owns a dictation. Add a test case
- Proportionate: one condition, parity with the existing button

### AR-004 — The planned dependency graph omits edges, one of which would close a cycle (Design Impact, Medium, category 6)

- Protects: REQ-005, REQ-010, UC-001 (the page's voice service)
- Problem: `application-startup/application-bootstrap-provider.ts` will import the `ApplicationVoiceInput` type for `createVoiceInput()`. The service needs a window with `parent` and a `message` listener, and today only `ApplicationStartupWindow` in that same provider file describes one. Using it makes `application-voice-input.ts` and the provider import each other. `application-external-links.ts` avoids this by declaring its own `ApplicationLinksWindow`. The design does not name the service's creator or its window type, and no rule forbids the back edge
- Also missing from the table: `ApplicationFullModeHost.vue` and `MobileApplicationHost.vue` -> `ApplicationMicrophoneNotice.vue`; `agent-chat-voice.ts` and `agent-chat-view.ts` -> `application-voice-input.ts` (types)
- Required update: name the creator with its inputs, say which file declares its window type, forbid `application-voice-input.ts` -> `application-startup/*`, and list the missing edges
- Proportionate: table rows; it removes a decision left to implementation

### AR-005 — On Reload page, the old page stays eligible until the node answers (Design Impact, Medium, category 11)

- Protects: REQ-008, AC-006 ("microphone off within a second"), UC-004
- Problem: the design's walk says "Eligibility turns false" on reload. That is true only after the page descriptor arrives. The `iframeLaunchId` given to `useApplicationDictation` can also be read two ways: the host store's launch (changes at once) or the frame's committed one (changes after the answer)
- Evidence: MP-4
- Required update: make eligibility also require that the frame's launch is still the host store's current launch for that app, and say which launch ID the composable receives
- Proportionate: one comparison of two existing values

### L-001 — "Cleared last" is not true for a cancel (Low, category 1)

`design-spec.md` line 36 says the target key is "cleared last". `cleanup()` clears it first (`voiceInputStore.ts:288-292`); only `finishDictation` clears it last. The design still works, because it settles by key and reports `busy` from the flags. Correct the sentence. Changes approved behavior: `No`.

### L-002 — The notice's inputs are not written (Low, category 7)

`ApplicationMicrophoneNotice` shows the app's name, but its only named source, `voiceInputStore`, has none. Both hosts have it (`shownName`, `appName`). Add its props (name, placement) to the interface table. Changes approved behavior: `No`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | L-001 |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 8 | AR-002 |
| 6 | `Dependency Graph` | 8 | AR-004 |
| 7 | `Interface Boundaries` | 9.5 | L-002 |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 7 | AR-001, AR-003, AR-005 |

Pass bar: 9.5 in every category. Overall: 9.3/10.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- Suggestion: the draft rule drops text typed with no conversation when the next one has its own draft. REQ-009 allows it, and Lead Radar cannot reach it because it closes the panel. Keeping that text for the next conversation without a draft would lose nothing.
- Suggestion: say in the developer docs that `mountAgentChat` needs the client object from startup itself. A copied or wrapped client gets no microphone, without a message.
- The phone bar has little room for "Microphone on for <app>" beside "← Applications" and ⋮. The name should be what truncates, not Cancel.
- `busy` also tells a hidden kept page that a dictation runs elsewhere in the window. REQ-005 approves this field.
- Accepted as recorded: DEC-001 (a notice, not a question), both deviations, and the page that reloads itself.
- Real phones, the packaged desktop and a real transcription are not proven (R-1, R-2).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (four premises, all `Reachable`)
- Score: overall 9.3/10; category 1 9.5 (L-001), 5 8 (AR-002), 6 8 (AR-004), 7 9.5 (L-002), 11 7 (AR-001, AR-003, AR-005)
- Notes: the contract, spines, reuse of the voice store and both deviations hold. The corrections are small and local.
