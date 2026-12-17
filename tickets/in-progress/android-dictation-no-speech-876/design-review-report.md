# Design Review Report: autobyteus-876 (Android dictation reports "No speech detected")

The latest canonical report is authoritative; `architecture-review-revision-record.md` holds the round history.

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/requirements-doc.md` (SR-003; UC-001 to UC-006, REQ-001 to REQ-006, AC-001 to AC-007)
- Upstream Investigation Notes: `…/android-dictation-no-speech-876/investigation-notes.md`
- Upstream Solution Revision Record: `…/android-dictation-no-speech-876/solution-revision-record.md` (SR-001 to SR-003)
- Reviewed Design Spec: `…/android-dictation-no-speech-876/design-spec.md` (SR-003, commit `4988ad581d`)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md`, `follow-ups.md` (FU-001, FU-002)
- Relevant Solution Revision IDs: SR-003
- Architecture Review Revision Record: `…/android-dictation-no-speech-876/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the Solution Designer's review request, 2026-12-17
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis, the code at:
  - R `autobyteus-voice-runtime` `origin/release/0.4` `b017a89`: `speech_backends.py`, `transcription_service.py`, `transcription_server.py`, the requirements files;
  - X `autobyteus-extensions` `origin/main` `2fef20f`: `voice-input/server/index.mjs`, `extension.json`;
  - W this worktree: `VoiceRecorder.kt`, `VoiceRecordingCoordinator.kt`, `VoiceAudioInput.kt`, `autobyteus-web/stores/voiceInput/shellVoiceCapture.ts`, `stores/voiceInputStore.ts`, `utils/remoteAccess/shellBridge.ts`.

## Routing Classification Review

- Task size Medium, architectural risk High. It changes what "no speech" means for every node on the AutoByteus server, on both backends, and it has a release chain. Independent review is required: Yes.
- User approval of the design: "not required" (design-spec.md:8). The founder approved the investigation and the fix, so this is consistent with the route.

## Use Cases And Behavior Basis

- Overall Basis Status: Confirmed.
  - The cause is measured as a mechanism: the whole-clip RMS < 120 gate (R `transcription_service.py:54`, `speech_backends.py:43-51`) against CDD-level speech (`gate.py`, `model.py`).
  - The route is confirmed read-only: phone → docker-8001 → Voice Input 2.0.1 Other server → the Mac's Built-in server.
- Every prospective blocking finding traces to an approved ID: Yes.

| UC ID | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Pass for new installs | Pass | Fail. The fixed runtime never reaches a node already on Voice Input 2.0.x, which includes the founder's Mac (AR-001). | Needs Correction | AR-001 |
| UC-002 | Pass | Pass (`segments.py`, `sweep.py`) | Pass | Confirmed | |
| UC-003 | Pass | Pass | Fail. The page cannot take a `recordingFailed` after `recordingStarted` (AR-002). | Needs Correction | AR-002 |
| UC-004 | Pass | Pass | Fail on the UC-003 path: the hung take blocks the retry (AR-002) | Needs Correction | AR-002 |
| UC-005 | Pass | Pass (`transcription_server.py:57-124`) | Pass | Confirmed | |
| UC-006 | Pass | Pass | Pass, apart from AR-001 for desktop Built-in nodes | Needs Correction | AR-001 |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| investigation-notes.md | Pass | Pass | Pass | Pass | Pass | none |
| handoff, follow-ups.md | Pass | Pass | Pass | Pass | Pass | none |

## Task Design Health Assessment Verdict

Pass. "One fact decided in three places" (`silent()`, `is_probable_no_speech`, `vad_filter`) is verified against R. So is the response: one owner, `Backend`, with the wrong signal (level) replaced by the model's own segment signals.

## Data Contract Verdict

| Record / Message | Field Meaning | Lifecycle | Flows Walked | Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Request metadata line `outcome` | Pass (`transcribed`, `no-speech`, `models`) | Pass | Pass | Pass. X passes the line through unparsed (`index.mjs:201`). | Pass | Pass |
| C-3 answer | Pass (unchanged) | Pass | Pass | Pass | Pass | Pass |
| N-2 `recordingFailed` | Pass (the code set is unchanged) | Fail. It now arrives after `recordingStarted`, a moment the page's capture has never handled (AR-002, scored under Design Walk). | Fail | Fail (`shellVoiceCapture.ts:46-50`) | Fail | see AR-002 |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient | Choice Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| A node's prepared runtime: `ctx.dir/runtime/` and `installation.json` `{runtimeVersion: "0.4.0", …}` | The design says "Persisted data: not affected" (:168) and that X's change is "a version pin" (:15, :408) | Fail | Fail | Fail | Fail | AR-001. Pinning `VERSION = '0.4.1'` changes nothing on a node already prepared with 0.4.0. |

## Spine Inventory Verdict

| Spine | Readable | One Owner Per Node, In Call Order | Verdict |
| --- | --- | --- | --- |
| DS-001 | Pass | Pass for the server path | Pass |
| DS-002 | Pass | Pass | Pass |
| DS-003 | Pass | Fail. It ends at "`recordingFailed` → 'The microphone is unavailable…'" and skips the page's capture owner (`shellVoiceCapture`) and the store's finish path (`voiceInputStore.finishDictation`), both left "Keep" (:412). | Fail (AR-002) |
| DS-004 | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

Pass.
- `Backend.transcribe_pcm16` / `transcribe_file` are the only entry to the rule, and the service and the worker never inspect segments.
- `VoiceRecorder` is the only owner of samples on the phone.

## Existing Capability / Subsystem Reuse Verdict

Pass. The design reuses `MICROPHONE_UNAVAILABLE`, the outcome field and `Backend`. Note for AR-001: the 853 overlay mechanism (`overlay()`, X `index.mjs:123-135`) already exists to put a new runtime over `runtime/` while keeping the model and `.venv`.

## Ownership Overlap Verdict

| Item | Owners | Holds Against Code | Problem |
| --- | --- | --- | --- |
| "This audio has no speech" | `silent()` (service :54), `is_probable_no_speech` (worker), `vad_filter` (:175) → `Backend` | Pass (verified at `b017a89`) | |
| Too-short threshold | inside `silent` (:48) → `Backend` constant | Pass | |
| "The microphone gave nothing" | coordinator before start, `VoiceRecorder` after | Pass (`VoiceRecordingCoordinator.kt:60-63`; `VoiceRecorder.kt:58-79`) | |
| Library-internal skipping | mlx-whisper / faster-whisper defaults | Pass (left alone, recorded) | |

## Dependency Graph Verdict

Pass.
- R: the edges removed are `transcription_service.py → silent` and `voice_input_worker.py → is_probable_no_speech`. No edge is added. The runtime graph checked in 853 stays acyclic.
- W and X: no new import edge.
- AR-002's fix stays inside the existing `voiceInputStore → shellVoiceCapture` direction.

## Interface Boundary Verdict

Pass.
- `transcribe_pcm16(pcm, language_mode)` and `transcribe_file(path, language_mode)` lose `warm_up`.
- `spoken_text(segments)` is a pure function over (text, no_speech_prob, compression_ratio).
- faster-whisper 1.2.1's `Segment` carries `no_speech_prob` and `compression_ratio`, and so do mlx-whisper 0.4.3's segment dicts (the pins in `requirements-*.txt`).

## Subsystem Allocation, Reusable Structures, Shared Structure Tightness, File Responsibility, Placement

Pass. `spoken_text` is one function in `speech_backends.py`, with one join (`"".join(...).strip()`) for both backends. That fixes faster-whisper's `" ".join` spacing in Chinese (:179-181). The file mapping misses the two web files AR-002 needs; that is counted under AR-002.

## Removal / Decommission and Legacy Verdicts

Pass.
- `silent`, `pcm_rms`, `ARRAY_TYPECODES`, `is_probable_no_speech`, `vad_filter` and `warm_up` are removed, each with its only callers named (verified at `b017a89`).
- `ok` is not kept, because no code reads it.

## Change / Refactor Safety, Example Adequacy

Pass for the sequence's order. The reproduction test (65 dB, 1.5 s pauses, RMS 89) is the right first failing test. The release step (5) assumes that a pin bump delivers the runtime, which is AR-001.

## Design Walk Verdict

Fail. My walks:

| Case | Walk | Result |
| --- | --- | --- |
| UC-001 on a new 2.0.2 install | `setProvider(built-in)` → `prepare` → `overlay()` downloads 0.4.1 → `serve-http` → the segment rule | Pass |
| UC-001 on a node already on 2.0.1 with runtime 0.4.0 (the founder's Mac) | Update to 2.0.2 → `install(ctx)`: `installation()` exists (:484), and settings have `provider` (:486) → return. → `start`: `prepared = record` (:409), the 0.4.0 record, read without a version check (:78) → `startServer` runs `runtime/` 0.4.0 → `silent()` still discards CDD-level speech | **Fail (AR-001)** |
| UC-002 noise | the model → segments with `no_speech_prob` 0.77–0.93 → dropped → `""` → `no-speech` | Pass (MLX measured; faster-whisper via the escalation) |
| UC-003, stop tapped after ≥ 1 s of zeros | `VoiceRecorder` → `onFailure(MICROPHONE_UNAVAILABLE)` after `onStarted` → coordinator `recordingFailed` → `shellVoiceCapture.onMessage`. `recordingFailed` rejects only `started`, which is null after `recordingStarted` (:42-50). `finished` stays pending and the subscription is dropped → the store's `finishDictation` awaits forever (`voiceInputStore.ts:239`), `isTranscribing` stays true, no text is shown | **Fail (AR-002)** |
| UC-003, the 10-minute limit reached on zeros | `recordingFailed` with no `finish()` pending → no event reaches the store (`onSelfFinish`/`onEnded` are not called) → `isRecording` stays true | **Fail (AR-002)** |
| UC-003, if `finished` were rejected | the store's `finishDictation` catch maps errors through `phoneTranscriptionMessage` (`voiceInputStore.ts:56-62, 261`), which knows only `ExtensionActionError` codes → "voiceTranscriptionFailed", not the microphone text | **Fail (AR-002)** |
| UC-004 retry after UC-003 | blocked by the hung take | Fail (AR-002) |
| UC-005 | POST text → `transcribed`; empty → `no-speech`; GET → `models`; refusals unchanged | Pass |
| Warm-up | the 440 Hz tone goes through the model; the result is ignored | Pass |

## Material Premise Validation

### MP-001: Voice Input is updated from 2.0.1 to 2.0.2 on a node whose Built-in runtime 0.4.0 is already prepared
- Related requirement: REQ-001, UC-001, UC-006; the design's own release chain (Change / Refactor Sequence step 5: "runtime v0.4.1, Voice Input 2.0.2 and the catalog").
- Initiating basis kind: User / Operational. The owner updates Voice Input from the catalog, the only delivery the design plans.
- Support evidence:
  - the founder's Mac runs a shared Built-in server (investigation-notes, `lsof -iTCP:52572`), which exists only in Voice Input 2.0.x;
  - docker-8001 runs 2.0.1.
- Forward path:
  1. Node Update → the new package's `install(ctx)` (X `index.mjs:483-490`). `installation()` reads `installation.json` (:78), and settings already hold `provider` (:486) → returns.
  2. The node starts it → `start` (:400-411): `prepared = record` (0.4.0).
  3. `begin` → `startServer(ctx, prepared, …)` runs `runtime/` as unpacked by 0.4.0.
  4. Only `overlay()` compares `runtimeVersion` with `VERSION` (:126), and it runs only from `prepare` (when `prepared` is null) or from the 1.0.0 carry-over.
- Consequence: every node already on 2.0.x keeps runtime 0.4.0 with the RMS gate. The fix reaches only fresh installs, and the founder's reported route stays broken.
- Reachability: Reachable.

### MP-002: a silenced capture of 1 s or more on Android (UC-003 itself)
- Related requirement: REQ-003, AC-004, REQ-005.
- Initiating basis kind: User / System: the approved UC-003 trigger.
- Forward path: as in the Design Walk rows for UC-003. Every message is new only in its timing: `MICROPHONE_UNAVAILABLE` used to be raised only before `onStarted` (`VoiceRecorder.kt:58-66`; `VoiceRecordingCoordinator.kt:60-63`). After `onStarted` the recorder's failure is `INTERRUPTED` → `recordingEnded`.
- Consequence: the page hangs in "transcribing", or stays "recording" at the 10-minute limit. The approved text is not shown, and a retry is blocked.
- Reachability: Reachable.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Design Impact.

## Findings

### AR-001: the runtime pin does not reach nodes already prepared with runtime 0.4.0
- Type: Design Impact.
- Severity: High. It lowers category 2 (Data Contract And Persisted Data): the design leaves out the persisted-data transition of `runtime/` and `installation.json`, which implementation cannot decide safely on its own.
- Protects:
  - REQ-001 and UC-001: the founder's route, a 2.0.x Mac Built-in;
  - UC-006: desktop Built-in nodes;
  - the design's own release chain.
- Scope status: Within Approved Scope. Delivering the fixed server to existing nodes is the fix itself, not a new behavior.
- Problem:
  - The design treats X's change as "a version pin" and says persisted data is not affected (:15, :168, :408).
  - Voice Input 2.0.x reads `installation.json` without a version check (`index.mjs:78`, `:409`), and its `install` does nothing for a node already on 2.0.x (:484-486).
  - So after Update to 2.0.2, `runtime/` and `installation.json` stay 0.4.0, and the server keeps the RMS gate.
- Evidence: X `index.mjs:78, 123-135, 400-411, 483-490` at `2fef20f`; investigation-notes (the Mac's Built-in on :52572; docker-8001 on 2.0.1); MP-001.
- Required update: in X's design, name the transition owner and its steps. For example:
  - Voice Input's `install(ctx)` at Update: when `installation.json` exists with `runtimeVersion !== VERSION`, run `overlay()` (download and check 0.4.1, unpack over `runtime/`), then `publish()` the new record. This keeps `models/` and `.venv`, since the requirements are unchanged and the stamp stays valid.
  - An interrupted Update keeps the old package and its old record (the node's rule), so the step is safe to repeat.
  - Settings are untouched.
  - Add it to the file mapping and the X test row: a 2.0.1 install with a 0.4.0 record → after `install`, the record is 0.4.1 and the model is kept. Walk it.
- Why proportionate: it reuses 853's `overlay()`/`publish()` in the owner that already does the 1.0.0 carry-over, with one condition and no new state.
- Recommended recipient: Solution Designer.

### AR-002: the page's capture cannot take a microphone failure after recording has started
- Type: Design Impact.
- Severity: High. It lowers category 11 (Design Walk): the design walk cannot carry UC-003 through the target spines, and the approved outcome breaks on the supported path.
- Protects: REQ-003, AC-004 (the phone shows the microphone text; the draft is unchanged), REQ-005 (a retry after any outcome works), UC-003, UC-004.
- Scope status: Within Approved Scope. N-2's shape and codes are unchanged; only the page's handling of an existing message at a new moment is added.
- Problem:
  - Until now `MICROPHONE_UNAVAILABLE` was sent only before `recordingStarted`. The new silent-take check sends it after (DS-003).
  - The page's capture (`shellVoiceCapture.ts:46-50`) treats `recordingFailed` as a start failure only: it rejects `started` (already null) and unsubscribes. It never rejects `finished` and never tells the store.
  - So after stop, the store's `finishDictation` awaits forever. At the 10-minute limit, the store stays recording.
  - Even with `finished` rejected, the store's finish path maps errors with `phoneTranscriptionMessage` (`voiceInputStore.ts:56-62, 261`). That would show "voice transcription failed", not "The microphone is unavailable…".
  - The design lists `voiceInputStore.ts` as "Keep" and leaves `shellVoiceCapture.ts` out of the area (:183-184, :412).
- Evidence: `shellVoiceCapture.ts:39-67, 80-86`; `voiceInputStore.ts:49-62, 204-205, 222-268`; `VoiceRecorder.kt:58-79`; `VoiceRecordingCoordinator.kt:66-81`; MP-002.
- Required update: draw DS-003 through to the store and name the owners. For example:
  - `shellVoiceCapture` on `recordingFailed`:
    - rejects `finished` with `VoiceCaptureError(code)` when a finish is pending;
    - otherwise, after start (the limit case), reports it through the capture events. This could be a new `onFailed(code)` event, or the existing `onEnded` path with a mapped reason; the design names which.
  - The store's `finishDictation` catch maps a `VoiceCaptureError` through `captureErrorMessage(error, onPhone)` before the transcription mapping. That gives `PHONE_CODE_MESSAGES.MICROPHONE_UNAVAILABLE` (`voiceInputStore.ts:40`).
  - Add both files to the mapping, add web tests (a failure after start with stop pending, and at the limit), and walk UC-003 and UC-004 again.
- Why proportionate: two small changes in the existing owners, with no new message or code.
- Recommended recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | |
| 2 | Data Contract And Persisted Data | 7 | AR-001 |
| 3 | Data-Flow Spines | 10 | (DS-003's missing owners are counted under AR-002) |
| 4 | Boundary Encapsulation | 10 | |
| 5 | Ownership Overlap And Reuse | 10 | |
| 6 | Dependency Graph | 10 | |
| 7 | Interface Boundaries | 10 | |
| 8 | Shared Structures | 10 | |
| 9 | Owner-To-File Mapping | 10 | |
| 10 | Removal And Legacy | 10 | |
| 11 | Design Walk | 7 | AR-002 |

Overall: 9.5/10 (summary only; 104/11). Two categories are below the 9.5 bar, so the review fails.

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- **faster-whisper without VAD:** the thresholds are measured on MLX only. The design's escalation (a runner failure becomes a Design Impact) is the right gate. Make sure a Linux runner is actually available at validation, so the gate does not become a skipped check.
- **`no_speech_prob` and `compression_ratio` are per decoding window (30 s), not per segment, in both libraries.** The rule therefore keeps or drops whole windows. The measured clips are single-window. Takes over 30 s have no measurement yet; AC-003's long takes (7 s or more) do not reach 30 s.
- **The silent-take bound** (1 s of exact zeros) is sound for `VOICE_RECOGNITION`, which has no noise gate. The design's risk note covers a device that sends zeros while working.

## Latest Authoritative Result

- Review Decision: Fail.
- Material-Premise Gate: Pass (MP-001 and MP-002 Reachable).
- Score: overall 9.5/10 (104/11). Below 10:
  - Data Contract And Persisted Data: 7 (AR-001);
  - Design Walk: 7 (AR-002).
- Notes:
  - The server-side design is clean: one owner for the no-speech rule, the right signal, and complete removals.
  - The two findings are at the edges: delivering the runtime to existing nodes, and the page receiving the new failure.
