# Implementation Handoff — autobyteus-876

## Test Impact Plan

Recorded before edits (SR-004). R and X: N/A — no test catalog. Use their TESTING.md unit, process and fresh-build layers. W: TEST-CATALOG.md, including cross-cutting kind 3 (replaced behavior). Not a change to an agent run, its runtime, server composition or persisted ownership.

| Picked W group | Reason | Cross-cutting |
| --- | --- | --- |
| android-app | Android recorder end decision and byte accumulator | 3 |
| extensions | Voice Input store and N-2; Update, recording and provider consumers | 3 |
| remote-access, phone | Receiving shell message and phone recording lifetime | 3 |
| composer | Existing draft and status behavior on failure/retry | 3 |
| web-shell | Existing error toast (interaction check only) | — |
| ios-app | Shared transcription result; no iOS behavior change | — |

Unaffected: no change to unrelated screens, editor features, projects, memory, agent execution or user data (including tests mocking the voice store only to mount a component), named run interruptions, SDKs/apps, host startup, tools, integration providers or build configuration. No other group asserts the replaced behavior.

| Name or owner | Search before edits | Tests found |
| --- | --- | --- |
| R | git grep -lE 'silent\|pcm_rms\|ARRAY_TYPECODES\|is_probable_no_speech\|vad_filter\|warm_up\|speech_backends\|[Bb]ackend\|voice_input_worker\|[Tt]ranscription\|outcome' tests (alternation) | test_voice_input_worker, test_transcription_service, test_transcription_server; prepare_guard, build-runtime, generate-manifest |
| X | git grep -lE 'voice-input\|[Rr]untimeVersion\|0\.4\.0\|2\.0\.1' tests (alternation) | voice-input and pack-and-catalog |
| W | git grep -lE 'Voice(Wav\|Recorder\|RecordingCoordinator\|AudioInput)\|shellVoiceCapture\|[Vv]oiceInputStore\|recordingEnded\|noSpeech\|VoiceInputButton' -- '*test*' '*Test*' '*spec*' (also INTERRUPTED) | Android VoiceRecorder, VoiceWav and VoiceReplySize; iOS voice input and WAV; shellBridge; store and service, composer status, projects and voice integration fixtures, routes and real-release. No removed W names. |

Additional W search during self-check: `git grep -n '0\.4\.0' -- '*test*' '*Test*' '*spec*'` reached two live probes. Solution Designer confirmed their ownership in e3818c1168.

| Case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| test_transcription_service: CDD 65 dB, 1.5 s each side | R | Add | 001 | Prove baseline failure first, then forwarding; no audio in assertions |
| Service idle/FIFO; worker load, request, warm-up; server stubs/metadata | R | Needs Update | 001,002,005,006 | No prefilter or warm-up flag, real segment shapes, success outcomes distinct |
| RMS, silence and VAD-only assertions | R | Stale / Remove | 001,002 | Obsolete guarantees |
| Segment scores, join and duration boundaries for both entries; noSpeech; GET and empty POST | R | Add | 001,002,005,007 | Shared decision, no language on empty; no payload logging |
| Other worker, HTTP errors/EOF, guard and packaging tests | R | Still Valid | 003,005,007 | Preserve launcher, limits and failure handling |
| voice-input: saved provider skip, carry-over, fixture versions | X | Needs Update | 003 | Skip only when pin matches; keep 1.0-only cleanup |
| Runtime overlay and failure for prepared 2.0.x | X | Add | 003 | Keep settings/model/environment, publish only on success |
| Other extension tests including pack-and-catalog | X | Still Valid | 003,006,007 | Packaging and provider contracts unchanged |
| VoiceRecorderTest, VoiceWavTest | android-app | Add | 004 | All-zero boundary, nonzero, stop, limit, cancel |
| phoneDictation.spec.ts | extensions | Add | 004,006 | Both end paths, one message, no send or edit, next start. Placement corrected before W edits by Solution Designer c5226500c5; voiceInputStore.spec.ts is desktop only. |
| voice-input-extension.real-release.test.ts, extensions-page-probe.mjs | extensions | Needs Update | 007 | Assert 0.4.0 literally; API/E2E updates with the packed 0.4.1 assets. Not implementation test doubles. |
| ToastContainer.spec.ts | web-shell | Still Valid | 004 | Same component, copy and severity; inspect existing button and toast in the interrupted journey |
| VoiceReplySize, existing phoneDictation and voiceInputStore, shellBridge, VoiceTargetStatus, route/extension and composer lifetime, iOS tests and other picked-group cases | W selected groups | Still Valid | 003–007 | Size uses accumulator directly, not recorder; protocol, UI, routing, iOS and unrelated paths untouched |

Selected: IMP-01–03 R regression, matrix, packaging; IMP-04–05 X focus and clean package; IMP-06–09 W recorder, store, repository gates and component interaction. Live model sweeps, emulator and node journeys require API/E2E.
