# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-002)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` at `bef33da7be`
- Supplemental Task Artifacts Reviewed: `evidence/design-probe/` (four files), `handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: ARCH-REV-002
- Current Review Round: 2
- Trigger: Solution Designer, SR-002 answering ARCH-REV-001
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Fail)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree code at base `e19bc82c07`; Lead Radar `e395d8e` (scratch clone); a TypeScript-parser import graph (1,649 files); one Chrome probe of this review (`evidence/architecture-review/`). The base did not change since round 1, so the graph is carried from ARCH-REV-001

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
- Use cases missing from the design: none
- Statements about existing code opened at their lines: they hold, except that the phone's connection sheet is called one that AutoByteus raises by itself (L-003)

| UC ID | UC Status | Alignment | Trigger / Current Evidence | Spines / Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | New | Pass | Pass | Pass | Confirmed | - |
| UC-002 | New | Pass | Pass | Pass | Confirmed | - |
| UC-003 | New | Pass | Pass | Pass (toasts are at `z-[10000]`, above the app page) | Confirmed | - |
| UC-004 | New | Pass | Pass | Pass | Confirmed | - |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | - |
| UC-006 | New | Pass | Pass | Pass | Confirmed | - |
| UC-007 | New | Pass | Pass | Pass | Confirmed | - |
| UC-008 | New | Pass | Pass | Pass | Confirmed | - |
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
| Root cause explicit | Pass | Three link-only checks gain a second reader | - |
| Refactor decision explicit | Pass | Yes, only that move | - |
| Decision supported | Pass | All three link rules are compared and moved | - |

## Data Contract Verdict

| Message | Fields | Identities / Lifecycle | Flows Walked | Checked Against Reality | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ui.voice-input` | Pass | Pass | Pass | Pass | Pass | Pass |
| `host.voice-input` | Pass; the button also stays while the panel owns a dictation | Pass: one `ended` per ID; the watcher and the settle after `startRecording` cover the store's silent refusals | Pass | Pass: SDK pages ignore unknown host events (`studio-iframe-bootstrap-provider.ts`, `eventName` check) | Pass | Pass |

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
| Gate for a page's request | Pass | Pass | N/A | Pass | All three rules reused |
| SDK voice controls | Pass | Pass | Pass | Pass | The SDK has no Vue |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Shown and running | `applicationLinksStore.ts:60-65`; composable | One owner, moved to `runningApplicationsStore` | Pass (that store already reads the host store; no cycle) | - |
| Recent user action | `applicationLinksStore.ts:81`; composable | One owner, a util | Pass | - |
| "Something of AutoByteus is open over the page" | `applicationLinksStore.ts:67-72`; composable | One owner, moved to `applicationHostStore.isPageCovered` | Pass (that store already holds three of the four facts) | - |
| Pending link question | links store; composable reads it | One owner | Pass (the opener checks the shared rule itself, so its own question must stay out of it) | - |
| Wanted launch and the frame's launch | host store; `ApplicationSurface` descriptor | Separate | Pass (they differ exactly during a reload, `ApplicationSurface.vue:228-263`) | - |
| Dictation phase | store; composable | One owner: the store | Pass | - |
| Page's and host's dictation | `AgentChatVoice`; composable | Separate | Pass | - |
| Join rule, status words | SDK; web | Copy, deviation 2 | Pass — deviation recorded, reason holds | An installed app keeps its own copy anyway |

## Dependency Graph Verdict

Module graph: parser over web and frontend SDK, type-only and dynamic imports included, base `e19bc82c07`. There are 26 mutually importing file pairs, none in applications, voice input or the frontend SDK. No listed edge closes a cycle: neither `voiceInputStore` nor `runningApplicationsStore` reaches any file that will import it, and `applicationHostStore` does not reach `runningApplicationsStore`.

New edges in SR-002, checked: `applicationHostStore` -> `appLayoutStore` (which imports only Pinia); the composable -> `applicationHostStore` and `applicationLinksStore` (neither reaches it). `application-voice-input.ts` imports only the contracts package and declares its own window type, so the provider's type import closes no cycle.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle | No | The back edge to `application-startup/*` is forbidden, types included | - | Pass |
| Edge back against a spine | No | - | - | Pass |
| Lower-level module on a feature | No | - | - | Pass |
| Boundary bypass | No | - | - | Pass |
| Hidden dependency | Yes, the client `WeakMap` | `application-client.ts` `computerDesktopUrls` precedent | Set before `onBootstrapped`; "none" is a real state (standalone) | Pass — deviation recorded, reason holds |
| Unused or missing edge | No | - | - | Pass |

Claims about imports: `Pass` ("that store imports only Pinia"; "contracts package only" is a planned rule).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `ApplicationVoiceInput`, `createVoiceInput`, `offerVoiceInput` / `voiceInputOf` | Pass | Pass | Pass | Low | Pass |
| `createAgentChatVoice`, `AgentChatView` additions | Pass | Pass | Pass | Low | Pass |
| `useApplicationDictation` | Pass | Pass | Pass (the frame's committed launch) | Low | Pass |
| `ApplicationMicrophoneNotice`, `createStudioIframeVoiceInput`, `isPageCovered`, `isShownAndRunning` | Pass | Pass | Pass | Low | Pass |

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
| Three link-only checks | Pass | Pass | Pass | Pass | No dead code seen in the touched files |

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
| Late words, derived phase, refused start, draft rule, Eligibility | Yes | Pass | Pass | Pass | - |

## Design Walk Verdict

`Pass`. Walked again for SR-002, against the code:

- **Something opens while the microphone is on.** Desktop: the controls menu reports through `setControlsMenuOpen`; the side panel, Stop question and narrow navigation are store facts; the link question is `pending`. Phone: menu and Configure both report through `setControlsMenuOpen` (`MobileApplicationHost.vue:141`). Each makes the page covered, and the composable discards.
- **Something opens while transcribing.** Only "current" counts, so the words arrive.
- **A page timer while the user types in Configure.** Refused: covered.
- **Reload page with a slow node.** The new launch ID reaches `ApplicationSurface` as a prop at once, the comparison fails, and the recording is discarded. Late words are refused by `isCurrent`.
- **Availability drops while recording.** The button stays, and Stop still transcribes.
- **Confirming a link question.** `isPageCovered` leaves `pending` out, so the opener's second check still passes.
- **Lead Radar A -> B -> A.** Passes as in round 1.

## Material Premise Validation

The four premises were reachable in SR-001. SR-002 answers each one.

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

`Pass`

## Findings

AR-001 to AR-005, L-001 and L-002 are resolved; see ARCH-REV-002 in the revision record. One new Low:

### L-003 — The connection sheet is not raised by AutoByteus itself (Low, category 1)

- Protects: REQ-007. Scope: `Within Approved Scope`. Changes approved behavior: `No`
- Problem: Key Tradeoffs names "the phone's connection sheet after a lost connection" as something AutoByteus raises by itself. The user opens it with Check on the offline banner (`MobileApplicationHost.vue:50`, `MobilePairedShell.vue:76`). REQ-007 also says the microphone is "never on" while AutoByteus's own panel lies over the app, although REQ-008's list leaves this sheet out
- What is built stays clear: REQ-008's list decides, so the sheet does not end a recording. The notice stays visible, because the sheet is at most 85% of the height with a translucent backdrop (`MobileBottomSheet.vue:7-9`)
- Required update: correct the sentence, and let REQ-007 refer to "the surfaces listed in REQ-008". It can be done in passing
- Recipient: implementation, for the wording in the docs it writes; the Solution Designer for its own documents

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | L-003 |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 (carried from ARCH-REV-001) | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 (carried from ARCH-REV-001) | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - |

Pass bar: 9.5 in every category. Overall: 10.0/10 (9.95 before rounding).

## Classification

`N/A` (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- AutoByteus surfaces outside REQ-008's list, such as the phone's connection sheet or a delete question from the wide sidebar, do not end a recording. The notice stays visible behind them, but its Cancel waits until they close. Outside links have the same limit today.
- `busy` also tells a hidden kept page that a dictation runs elsewhere in the window. REQ-005 approves this field.
- Opening AutoByteus's menu discards a recording even for a glance (DEC-005, accepted trade-off).
- Accepted as recorded: DEC-001, both deviations, and the page that reloads itself.
- Real phones, the packaged desktop and a real transcription are not proven (R-1, R-2).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; below 10: category 1 9.5 (L-003)
- Notes: ready for implementation.
