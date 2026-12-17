# Requirements Document: autobyteus-876

## Document Status

- **Status:** Approved.
- **Current solution revision ID:** SR-011.
- **Package identifier:** `android-dictation-no-speech-876`.
- **Request / ticket:** autobyteus-876, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (High).
- **Requested by:** `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). The founder approved the investigation and the fix.
- **Requirements owner:** Solution Designer.
- **Date:** 2026-12-17.
- **Approved by and reference:** Solution Designer, within the direction: the founder approved the investigation and fix (Task autobyteus-876). The founder is informed in the Solution Designer's conversation of 2026-12-17.
- **Exact approved requirements baseline:** SR-011 (this document). SR-011 makes AC-001's long-take comparison check the pipeline (nothing repeated, added or lost) against the model's own reading of each sentence, and lists single misread words as model accuracy; approved by the Solution Designer within the direction, the founder informed. Earlier: SR-010 makes AC-001's long takes compare the full text in order, adds a varied take with short pauses, and adds the founder's phone to AC-003 (DEC-001). It is approved by the Solution Designer within the direction, and the founder is informed. Earlier: SR-008 SR-008 adds two long takes to AC-001 (varied sentences; a 12 s pause mid-take) and updates ASM-001; intended behavior is unchanged. SR-007 adds REQ-007 and AC-008, the release the founder approved on 2026-12-17.
  - SR-002 narrowed REQ-001's promised range to 60–70 dB SPL on measured evidence, added short answers, and widened AC-002's noise set.
  - SR-003 bounds REQ-003 to takes of 1 s or longer, made only of exact zeros (which is what Android delivers to a silenced capture).
  - SR-004 changes REQ-003's text to the existing "Recording was interrupted…" text, after architecture review AR-002, and adds a take longer than 30 s to AC-001.
  - All three were approved within the direction.
- **Behavior-defining supplements:** none.

## Problem And Desired Outcome

- **Problem:** dictating from the Android app often ends with "No speech detected." although the founder spoke.
  - The transcription server discards a recording before the speech model sees it when the whole recording's average loudness (RMS) is below 120 on the 16-bit scale.
  - Android records dictation from its voice-recognition source, which is calibrated low and has automatic gain off (Android CDD §5.4.2). Normal speech held at a normal distance, with the natural pause before and after, falls below that line.
  - Speaking louder or closer passes, so the failure looks random.
  - Separately, a microphone that delivers no sound at all, because another app took it or it is muted, is also reported as "No speech detected", so the user cannot tell a fault from silence.
- **Affected actors or systems:**
  - Android users of any node whose Voice Input uses the AutoByteus transcription server: Built-in on that node, or another node's Built-in through Other server.
  - Desktop and iPhone dictation use the same server, with louder capture.
- **Desired outcome:**
  - Normal speech from Android is transcribed.
  - A take with no speech still says "No speech detected" without invented words.
  - A take in which the microphone gave no sound says the recording was interrupted, not that there was no speech.
- **Observable definition of success:** AC-001 to AC-007.

## Use Cases

| UC | Kind | Actor and trigger | Steps → outcome | Error outcomes | Status | Current behavior (evidence) | Desired behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Android user dictates on a node whose Voice Input uses the AutoByteus server (Built-in, or Other server pointing at another node's shared Built-in) | Tap mic, speak normally (pauses allowed), tap stop → the words appear in the draft | Server unreachable, busy or failed: the existing failure texts; the draft is unchanged | Changed | Speech at 60 dB SPL, or 65 dB SPL with 1.5 s pauses, is judged silent, giving "No speech detected" (investigation-notes, `gate.py`) | Transcribed | Supported Normal Scenario (848, 853) |
| UC-002 | User | The same user records and says nothing (room quiet or background noise) | Tap mic, stay silent, tap stop → "No speech detected."; the draft is unchanged | — | Passing through, re-verified | Gate → empty text → "No speech detected." | Same as current; no invented words | Supported Normal Scenario (848 no-speech outcome) |
| UC-003 | User / System | Android user dictates while the microphone gives no sound at all (another app or the system silenced the capture, or the mic is muted) | Tap mic, speak for 1 s or longer, tap stop (or reach the 10-minute limit) → "Recording was interrupted, for example by a call. Nothing was sent."; nothing is sent; the draft is unchanged | — | Changed | Exact-zero audio is sent and returns "No speech detected." (inferred: zeros are below every gate). A microphone that cannot be opened at all already gives this text (13:18 screenshot, investigation-notes). | Reported as a microphone problem, distinct from silence | Supported Normal Scenario: Android silences concurrent capture without an error |
| UC-004 | User | Repeated attempts: back-to-back takes, short (about 1–2 s) and long (7 s or more), and a retry after "No speech detected" or a failure | Each take is independent and gets its own correct outcome | — | Passing through, re-verified | 848 / 853 behavior | Same as current | Task requirement |
| UC-005 | Operational | The server's owner reads the request log to diagnose dictation | Each transcription line says whether the recording was judged to have no speech; status checks are distinguishable from recordings | — | Changed | Status probes, empty recordings and real recordings are all logged as `ok`; "0 s ok" is ambiguous (investigation-notes) | The outcome tells speech, no speech and status check apart, still metadata only | Supported: REQ-009 of 853 made this log the diagnostic surface |
| UC-006 | User | Desktop and iPhone dictation; nodes whose Other server is a third-party service | As today | As today | Passing through | — | Same as current, except the fixed gate | 853 |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why not a use case |
| --- | --- | --- |
| Whispering, or speech below normal level (under 60 dB SPL at the mic) | Unclear | No product promise covers it. At 55 dB, whisper-small itself garbled one Chinese phrase (`sweep.py`). The fix targets normal speech at Android's own calibration. |
| Voice Input 1.0 nodes (runtime 0.3.x worker, the same gate) | Technically Possible but Unsupported here | 1.0 is fixed by updating to 2.x, as 853's release notes tell users. |

## Scope Guardrail

### In Scope

UC-001, UC-003 and UC-005, and re-verification of UC-002 and UC-004. The beta release of the fix (REQ-007).

### Out Of Scope

- The speech model, its choice and its quality.
- Third-party providers' own silence handling.
- The phone and desktop user interface beyond the existing texts.
- iPhone silenced-capture detection (FU-001).
- Voice Input 1.0.
- Collecting any of the founder's audio.

### Non-Goals

- A perfect speech/no-speech detector for every kind of noise. The model's own no-speech handling remains the final judge.

### Preserved Behavior Boundary

- 848 and 853:
  - the N-1/N-2 shapes and codes;
  - drafts are unchanged on every non-transcript outcome;
  - the existing message texts;
  - the C-3 HTTP contract (`{text}` only);
  - metadata-only logging (REQ-009 of 853, no audio or text).

### Prerequisites

None.

### Review Authority

As the template states.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The AutoByteus transcription server does not discard as silent a recording that contains normal speech at Android's voice-recognition calibration: normal speech of 60–70 dB SPL at the microphone, per CDD §5.4.2 (90 dB SPL = RMS 2500), short answers of one or two words included, with up to 2 s of quiet before and after. Such recordings reach the speech model and are transcribed. | UC-001 | Must | The cause found | Gate rejection Measured (`gate.py`); the model transcribes English and Chinese sentences and short answers at 60–70 dB SPL with pauses correctly (`model.py`, `short.py`, `sweep.py`). | Task; investigation-notes |
| REQ-002 | A recording with no speech (quiet room or steady background noise) is still answered with empty text, so "No speech detected." is shown and no words are invented. | UC-002 | Must | Preserved: the reason the gate exists | Measured: without a filter the model invents text on noise; its `no_speech_prob`/`compression_ratio` flag every noise case and no speech case (`segments.py`) | 848 |
| REQ-003 | On Android, a take of 1 s or longer whose captured audio contains no sound at all (every sample exactly zero, which is what Android delivers to a silenced capture) ends as an interrupted recording, the existing outcome for a microphone lost during a take. The phone shows "Recording was interrupted, for example by a call. Nothing was sent."; nothing is sent to the node, and the draft is unchanged. This holds whether the take ends by stop or by the 10-minute limit, and on nodes whose web page predates this change. A shorter all-zero take is sent as today, because a working microphone can deliver zeros while it starts. | UC-003 | Must | Distinguish errors from silence (Task) | An exact-zero check needs no API and covers a silenced capture (Android delivers zeros to it) | Task |
| REQ-004 | The server's metadata line for a transcription request records whether it was answered with text or judged to have no speech, and status checks are logged distinguishably from transcription requests. No audio or text is logged. | UC-005 | Should | Makes the next field report diagnosable without collecting audio | N/A | Task ("isolate"); REQ-009 of 853 |
| REQ-005 | Every take is independent. Back-to-back takes, short takes (about 1–2 s of speech) and long takes (7 s or more) each get their own correct outcome. A retry after any outcome works, and the draft changes only on a transcript. | UC-004 | Must | Task | N/A | Task |
| REQ-006 | Desktop, iPhone and third-party-provider dictation behave as today apart from benefiting from REQ-001. The C-3 contract, N-1/N-2 and the message texts are unchanged. | UC-006 | Must | Preserved | N/A | 848, 853 |
| REQ-007 | This ticket is released. The runtime patch, a Voice Input release with the catalog, and an AutoByteus beta release (it carries the Android change) are published, each following its repository's RELEASE.md, with version numbers set at release (none is fixed here). Updating Voice Input on a node then brings the fixed speech server (DS-005). | UC-001, UC-003, UC-005 | Must | The founder, 2026-12-17: "For this ticket we need to do release thanks write in the requirement" | 853 released the same chain (beta, runtime, voice-input, catalog) | The founder |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected | Failure outcome | Verification intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Synthesized English and Chinese sentences and short answers ("Yes.", "No.", "好", "是的", "对，可以") scaled to the CDD level for 60, 65 and 70 dB SPL, with 0 s and 2 s of quiet before and after, sent to a test instance of the server; plus long takes at 65 dB SPL: about 45 s of speech throughout, 30 s of quiet and then a sentence, about 50 s of varied sentences, about 45 s of varied sentences with 0.3 s pauses, and two sentences with a 12 s pause between them | The right words for every clip. For the long takes, every sentence once for each time it is said, in order, with nothing repeated, added or lost. The comparison is a word-level alignment (characters for Chinese) after normalizing case, punctuation, spaces and numerals, against the model's own reading of each sentence alone. A single word read differently is listed as model accuracy, not failed | Any "no speech", or any repeated, added or lost word or sentence, fails | API/E2E on a test server (darwin MLX; linux faster-whisper on a runner) |
| AC-002 | REQ-002 | UC-002 | Silent clips: exact zeros; white noise σ 5, 20, 60 and 150 at 2, 7 and 12 s; brown noise; 50 Hz hum; handling bumps; breath-like noise, sent to the same server | Empty text (→ "No speech detected.") | Invented words fail | Same |
| AC-003 | REQ-001, REQ-005 | UC-001, UC-004 | The Android app (emulator, synthetic audio injected at CDD level) to a test node whose Voice Input uses Other server to a test Mac node's shared Built-in, as `docker-8001` does | The draft gets the words, for back-to-back takes of about 1–2 s, 5 s and 7 s or more, including a retry after a no-speech take | — | API/E2E on the emulator, and on the founder's phone (DEC-001) |
| AC-004 | REQ-003 | UC-003 | The Android recorder fed exact zeros for 1 s or longer; and, separately, fed zeros for less than 1 s, and zeros followed by one non-zero sample | The 1 s zero take: `recordingEnded` with reason `INTERRUPTED`; nothing posted; the draft unchanged; the phone shows the interrupted text; the next take can start. This holds both with stop pressed and at the 10-minute limit. The other two takes: `recordingFinished` as today | — | Android unit test, a web store test of `recordingEnded` with a stop pending and without one, plus the emulator |
| AC-005 | REQ-004 | UC-005 | One transcription with speech, one silent, and one status check against the test server | Three distinguishable metadata lines; no audio or text in any log | — | API/E2E |
| AC-006 | REQ-002, REQ-005 | UC-002, UC-004 | Android take with no speech, then an immediate spoken take | "No speech detected." and an unchanged draft, then the words | — | API/E2E |
| AC-007 | REQ-006 | UC-006 | 853's existing desktop and iPhone checks and a third-party endpoint | Unchanged | — | Rerun where the two sides meet (TESTING.md) |
| AC-008 | REQ-007 | UC-001 | Delivery | The runtime patch tag and assets, the Voice Input package in the signed catalog, and the AutoByteus beta tag and assets are published. A node on Voice Input 2.0.x offers the Update, and after it, the node's speech server reports the new runtime version | A missing asset, an unsigned catalog, or an Update that keeps the old runtime fails | Delivery Engineer, per each RELEASE.md |

## UI, Interaction, And Experience Requirements

- **Applicable:** No new UI. The existing texts are used. N/A for Product design fields.

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Constraint |
| --- | --- | --- | --- |
| QR-001 | REQ-004 | Privacy | Metadata only; no audio, text or level history in any log. |
| QR-002 | REQ-001 | Performance | The server gate adds no more than about 50 ms per 10 s of audio. |

## Data Continuity And Acceptable Loss

- **Persisted data affected:** No.

## External Contracts And Dependencies

| Contract | Constraint |
| --- | --- |
| Android CDD §5.4.2 | VOICE_RECOGNITION level and AGC off (investigation-notes) |
| C-3 (853) | Unchanged; empty `text` still means "no speech" |

## Assumptions

| ID | Assumption | Validation | Status |
| --- | --- | --- | --- |
| ASM-001 | whisper-small transcribes CDD-level speech correctly once it reaches the model, and noise can be kept empty | SR-008 measured on MLX and on faster-whisper (macOS CPU): with a speech detector (Silero VAD) in front and a 1 s margin, every AC-001-style clip is transcribed and every AC-002-style clip is empty (`evidence/SR-008`). The model's own `no_speech_prob` cannot keep noise empty without losing short answers. Linux is confirmed on a runner (DEC-003) | Confirmed on macOS for both backends |
| ASM-002 | The founder's failing takes were below the gate, not something else | Consistent with the log (5 s recordings answered `ok`, then the notice). His audio is not collected; REQ-004 makes the next occurrence diagnosable. | Accepted as inference |

## Decisions

| ID | Question | Why it matters | Options | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How is a physical Android phone covered? | Until 2026-12-17 no Android device was attached. On 2026-12-17 the founder attached his phone over USB with ADB debugging on and said: "You can use Android phone whatever you want. if it helps you." It is a Xiaomi 25067PYE3C on Android 17 (SDK 37), with `org.autobyteus.mobile` 1.5.18-beta.3, release-signed and installed by the MIUI installer (read-only `adb` check) | (a) Emulator with CDD-level synthetic audio plus a unit test on the recorder; (b) the founder's phone after a release; (c) also the founder's phone now, with a test build | (c), added to (a). The real microphone path (`VOICE_RECOGNITION` on real hardware) is what the emulator cannot show. Rules: never uninstall, clear or change the installed app or its data. A debug build with the same application ID cannot install over a release-signed app, so the test build gets a test-only application ID suffix set at build time and not committed, and is uninstalled afterwards. Sound: only the synthesized clips, played from the Mac's speaker near the phone, sent to a test node, never to the founder's nodes. Keep only the transcribed text and pass/fail; delete recordings; tell the founder before playback starts. AC-003's takes (about 1–2 s, 5 s, 7 s or more, a retry, true silence) run on the phone. Fallback (2026-12-17, 19:28 CET): the two suffixed test apps installed with the founder's approval, but Xiaomi lets only the owner grant RECORD_AUDIO (`pm grant` was denied), and the permission was still not granted when the rest of the round finished. The physical microphone and acoustic path is therefore left to the founder's own use after the release (option b). The test apps were uninstalled and the installed 1.5.18-beta.3 was unchanged (`evidence/API-08.log`). AC-003 is covered by the emulator and the real server route; the physical microphone is an accepted unverified scope. | Solution Designer (offered by the founder) | Decided |
| DEC-002 | Release of the fix | A fix only reaches the founder through releases: the runtime, Voice Input, and the Android app for REQ-003 | Release, or no release | The Task said no release without approval. **The founder approved it on 2026-12-17**: "For this ticket we need to do release thanks write in the requirement". It is a beta release, as for 853. The delivery engineer decides the steps from each RELEASE.md, without asking the founder to confirm each one (the founder's standing rule). Updating the founder's own nodes is his action, not part of delivery. | Founder | Decided (REQ-007) |
| DEC-003 | Evidence decision: where AC-001 and AC-002 run for faster-whisper (Linux), requested by API/E2E on 2026-12-17 | No Linux host is available. A Mac CPU run does not prove Linux behavior, and R's release workflow runs no speech probes | (a) A throwaway branch `e2e/876-sweep` on R only, with its own push-only workflow (`permissions: contents: read`, no secrets) on a GitHub-hosted `ubuntu-latest` runner. It builds the candidate linux-x64 runtime and runs faster-whisper on synthesized fixtures only. No release workflow, artifacts, catalog or keys; logs carry pass/fail and the segment signals, never audio or transcripts of anything but the synthetic fixtures. The run and the branch are deleted afterwards, both deletions are verified, and the redacted output is kept in the ticket. (b) Accept the risk untested | (a) is the 853 pattern (DEC-013 there), uses no credentials, runs no production or release workflow, and leaves nothing behind. The risk is not low enough for (b): faster-whisper loses its VAD in this design. Choose (a) | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001, AC-003 |
| REQ-002 | UC-002 | AC-002, AC-006 |
| REQ-003 | UC-003 | AC-004 |
| REQ-004 | UC-005 | AC-005 |
| REQ-005 | UC-004 | AC-003, AC-006 |
| REQ-006 | UC-006 | AC-007 |
| REQ-007 | UC-001, UC-003, UC-005 | AC-008 |

## Architecture Phase Input

- **Paths:**
  - Android recorder → page → N-2 → Voice Input `send()` → server gate → model;
  - the server's metadata line.
- **Preserve:** C-3, N-1/N-2, the message texts and drafts.
- **Deferred to design:**
  - the new gate's measure and threshold (from ASM-001's measurements);
  - where the silenced-capture check lives in the Android recorder;
  - the metadata fields;
  - the release chain: the runtime patch and the Voice Input pin.
- **Verify:** faster-whisper's `vad_filter` behavior on CDD-level speech (Linux Built-in).
