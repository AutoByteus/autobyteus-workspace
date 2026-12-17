# Design Review Report: autobyteus-876 (Android dictation reports "No speech detected")

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/requirements-doc.md` (SR-004; UC-001 to UC-006, REQ-001 to REQ-006, AC-001 to AC-007)
- Upstream Investigation Notes: `…/android-dictation-no-speech-876/investigation-notes.md`
- Upstream Solution Revision Record: `…/android-dictation-no-speech-876/solution-revision-record.md` (SR-001 to SR-004)
- Reviewed Design Spec: `…/android-dictation-no-speech-876/design-spec.md` (SR-004, commit `e8700ab2cb`)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md` ("Round 2"), `follow-ups.md` (FU-001, FU-002)
- Relevant Solution Revision IDs: SR-003, SR-004
- Architecture Review Revision Record: `…/android-dictation-no-speech-876/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: the Solution Designer's re-review request after ARCH-REV-001 (Fail: AR-001, AR-002)
- Prior Review Round Reviewed: 1 (ARCH-REV-001)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - Carried from round 1 (the bases are unchanged): R `origin/release/0.4` `b017a89`; X `origin/main` `2fef20f`; W this worktree.
  - Checked this round:
    - X `index.mjs:78, 123-135, 400-411, 483-490`;
    - W `autobyteus-server-ts/src/extensions/services/extension-manager.ts:467-482`;
    - `autobyteus-web/stores/voiceInput/shellVoiceCapture.ts:39-67`;
    - `stores/voiceInputStore.ts:43-47, 204-205, 222-293`;
    - `utils/remoteAccess/shellBridge.ts:145-165`;
    - `localization/messages/en/settings.ts:234`;
    - the Android `VoiceRecorder.kt` and `VoiceRecordingCoordinator.kt:75-81`.

## Routing Classification Review

- Medium / High. Independent review is required: Yes.
- User approval of the design: not required (design-spec.md:8). The founder approved the investigation and the fix. The release waits for him (DEC-002).

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
- SR-004 changes REQ-003's visible outcome to the existing interrupted text: "Recording was interrupted, for example by a call. Nothing was sent." It was approved within the direction.
  - It still separates a fault from silence, which is what the Task asked.
  - It adds two takes of about 45 s to AC-001.

| UC ID | Design Alignment | Evidence | Spines Coherent | Review Status |
| --- | --- | --- | --- | --- |
| UC-001 | Pass | Pass | Pass. DS-005 brings runtime 0.4.1 to nodes already on 2.0.x (AR-001 resolved). | Confirmed |
| UC-002 | Pass | Pass | Pass | Confirmed |
| UC-003 | Pass | Pass | Pass. A silent take ends as `recordingEnded INTERRUPTED` through the page's existing end path (AR-002 resolved). | Confirmed |
| UC-004 | Pass | Pass | Pass. The store is idle after a silent take, and the web store test pins it. | Confirmed |
| UC-005 | Pass | Pass | Pass | Confirmed |
| UC-006 | Pass | Pass | Pass. Desktop Built-in nodes get 0.4.1 at Update (DS-005). | Confirmed |

## Supplemental Artifact Coherence Verdict

Pass. The handoff's "Round 2", the requirements (SR-004), the design and the solution revision record agree.

## Task Design Health Assessment Verdict

Pass (carried).

## Data Contract Verdict

| Record / Message | Field Meaning | Lifecycle | Flows Walked | Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Request metadata line `outcome` | Pass | Pass | Pass | Pass | Pass | Pass (carried) |
| C-3 answer | Pass | Pass | Pass | Pass | Pass | Pass (carried) |
| N-2 `recordingEnded` `reason` | Pass. The set is unchanged (`BACKGROUND`, `INTERRUPTED`); `INTERRUPTED` also covers a silent take. | Pass. It is valid after start, which the page already handles. | Pass, with stop pending and at the limit (walk below) | Pass. Older node pages accept it: `shellBridge.ts:158-161` drops only unknown reasons. | Pass | Pass |
| `installation.json` `runtimeVersion` | Pass (the shape is unchanged) | Pass. It is now also read by `install` at Update. | Pass | Pass (X `:78, :409, :484-486`) | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Voice Input's installed runtime (`runtime/`, `installation.json`) | Directly usable. The program is refreshed at Update by `install` through the existing `overlay` + `publish`, keeping `.venv` and `models/`. | Pass | Pass. It reuses 853's carry-over step, and the requirements and the bootstrap stamp are unchanged. | Pass, as checked below. | Pass | AR-001 resolved |

Migration safety, against the code:
- `install` runs from the staged package after the old instance is stopped (`extension-manager.ts:467-482`; `runUpdate` unloads first).
- The whole archive is downloaded and its checksum checked before any file is written (X `:123-131`).
- A throw keeps the old package.
- Once the record says 0.4.1, a later Update skips the download.

## Spine Inventory Verdict

Pass.
- DS-003 is now drawn through to the store: `VoiceRecorder` → coordinator `ended(…, "INTERRUPTED")` (`:77`) → bridge → `shellVoiceCapture` → `endDictation`.
- DS-005 is added: Update → `install` → `overlay` → `publish` → swap → `start`.

## Boundary Encapsulation Verdict

Pass. `overlay` stays the only installer of a runtime version, and `install` and `prepare` only decide when it runs. `VoiceRecorder` stays the only owner of samples.

## Existing Capability / Subsystem Reuse Verdict

Pass. The design reuses `overlay`/`publish` (X), and the `INTERRUPTED` end path (W) instead of adding a second path after start.

## Ownership Overlap Verdict

| Item | Owners | Holds Against Code | Problem |
| --- | --- | --- | --- |
| "This audio has no speech" | `Backend` | Pass (carried) | |
| "Install runtime VERSION" | `overlay` (X `:123-135`), called from `prepare` and `install` | Pass | |
| How a phone take ends after start | the coordinator's `ended`, then `shellVoiceCapture` and the store | Pass: one path, reused | |

## Dependency Graph Verdict

Pass. No import edge is added in R, X or W. The web change is a test only.

## Interface Boundary Verdict

Pass (carried). `install(ctx)` keeps its contract shape, and the extension contract is unchanged.

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass. The file mapping adds X `install` and its tests, and the W web store test. The web sources are correctly listed as "Keep".

## Removal / Decommission and Legacy Verdicts

Pass (carried). AR-002's fix needs no compatibility path: the reused reason is valid on every node version.

## Change / Refactor Safety, Example Adequacy

Pass.
- The validation sequence prepares the test Mac node on Voice Input 2.0.1 and then updates it to 2.0.2, which exercises DS-005.
- The examples name the rejected shapes: a `recordingFailed` after start, a new reason, and a version check in `start`.

## Design Walk Verdict

Pass. My walks, with the code:

| Case | Walk | Result |
| --- | --- | --- |
| UC-001 on a node already on 2.0.1, with a 0.4.0 record | Update → `install` → record 0.4.0 ≠ 0.4.1 → `overlay` (download, checksum, unpack over `runtime/`; `.venv` and `models/` untouched) → `publish` → swap → `start` reads the 0.4.1 record → server 0.4.1 with the segment rule | Pass |
| Update repeated | record 0.4.1 → skip | Pass |
| Update offline, or with no 0.4.1 asset | `overlay` throws before any write → the old package stays, record 0.4.0 → retry later | Pass |
| A node that never prepared Built-in (endpoint only) | no record → return. A later Prepare downloads 0.4.1. | Pass |
| UC-003, stop pressed after ≥ 1 s of zeros | `VoiceRecorder` → `onFailure(INTERRUPTED)` → `ended(id, "INTERRUPTED")` → `shellVoiceCapture` (:59-65) rejects the pending `finished` and calls `onEnded`. `owns()` is still true, because the capture is released only in `finishDictation`'s `finally`. → `endDictation` shows `recordingInterrupted` once → `cleanup` advances the generation synchronously (:289). So `finishDictation`'s catch sees `!isCurrent()` and returns, and its `finally` clears `isTranscribing`. | Pass |
| UC-003 at the 10-minute limit on zeros | no finish pending → `onEnded` → `endDictation` → `cleanup` → `releaseCapture` clears `isRecording` | Pass |
| UC-003 on an older node's page | `INTERRUPTED` is an accepted reason (`shellBridge.ts:160`) → same path | Pass |
| UC-004 retry | the store is idle (`toggleRecording` guard :296) → the next take starts | Pass |
| UC-002, UC-005, warm-up | carried | Pass |

## Material Premise Validation

MP-001 and MP-002: Reachable (ARCH-REV-001). Both are now walked by the design and resolved. No new premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open.

### AR-001: the runtime pin does not reach nodes already prepared with runtime 0.4.0
Resolved. Verified at:
- design-spec.md: DS-005; the Persisted Data decision; the `install` row and the X test row in the file mapping; the walk row "UC-001 on a prepared node";
- against X `index.mjs:78, 123-135, 409, 483-490` and W `extension-manager.ts:467-482`.

### AR-002: the page's capture cannot take a microphone failure after recording has started
Resolved, by a different route than the one I suggested. The silent take ends as the existing `recordingEnded INTERRUPTED`.
- The route is sound: it uses a message the page already handles in both states, on every node version, whereas my suggestion would still have hung older nodes' pages (`shellBridge.ts:158-161`).
- Verified against `shellVoiceCapture.ts:59-65`, `voiceInputStore.ts:204-205, 222-293`, `VoiceRecordingCoordinator.kt:77`, and the walk above.
- The visible text is REQ-003 as revised in SR-004.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 10 | (AR-001 resolved) |
| 3 | Data-Flow Spines | 10 | |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 10 | (AR-002 resolved) |

Overall: 10/10. Every category is 10, and there are no Low findings.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary pass rule), then an informational note to `/solution_designer`.

## Residual Risks

- **faster-whisper without VAD, and takes over 30 s:** validated on R's `ubuntu-latest` runner (`release-voice-runtime.yml`), with AC-001's two 45 s takes. A failure goes back as a Design Impact, as the design says.
- **An Update killed during the local unpack:** `overlay` writes file by file (`.new`, then rename). A process kill in that sub-second window can leave a mix of 0.4.0 and 0.4.1 modules under the old package, and Built-in then reports `start-failed`. Retrying the Update completes it, because the record still says 0.4.0. Network failures cannot cause this, since the archive is checked before any write.
- **The interrupted text says "for example by a call".** A cast or another app is the likelier cause, but the text stays true. Approved in SR-004.
- **The design cases** the design proposes for X's and W's `DESIGN.md` wait for the founder's agreement, as the design says.

## Latest Authoritative Result

- Review Decision: Pass.
- Material-Premise Gate: Pass (MP-001 and MP-002, walked).
- Score: overall 10/10. No category is below 10, and there are no Low findings.
- Notes: AR-001 and AR-002 are resolved and verified against the code. Implementation may proceed. The release waits for the founder (DEC-002).
