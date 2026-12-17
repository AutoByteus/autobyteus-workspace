# Implementation Handoff — autobyteus-876

## Upstream Artifact Package

- [Requirements](requirements-doc.md) SR-011 approved; [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) SR-011 b118bfb158 plus the word-start amendment f2395252d9, [restart evidence](evidence/SR-011/README.md) and [follow-ups](follow-ups.md). The design header still names SR-008; the approved requirements and amendment explicitly cover SR-011. No supplemental UI or interaction spec. Independent architecture review required: [report](design-review-report.md), [history](architecture-review-revision-record.md), ARCH-REV-006 Pass (9.9/10), L-007/008 implemented.
- [Code review](code-review-report.md) and [record](code-review-revision-record.md), [API/E2E report](api-e2e-execution-coverage-report.md) and [record](api-e2e-revision-record.md). CRR-001 passed IR-001. CRR-002 traced F-876-01/02 to the design, fixed in IR-002 (CRR-003). CRR-004 classified F-876-03 as Design Impact; IR-003 passed CRR-005. API-REV-003 confirmed that fix on both platforms, then checkpointed pending revised evidence and the physical check. This round is triggered by the Solution Designer's own measurement of the ARCH-REV-005 residual risk, not an API or code-review failure. Delivery revision: N/A.

## Current Implementation Summary

Rework [IR-004](implementation-revision-record.md), cumulative SR-001–011, ARCH-REV-001–006, CRR-001–005, API-REV-001–003, DR N/A. Both backends share one detector and decode at most 26 s of speech per call with a second of silence on either side. Even inside that limit, Whisper can restart a decoding window at a drifted timestamp. The runtime now removes the repeated opening of such a window, never comparing across chunks. Voice Input prepares before publishing an Update and refreshes missing dependencies in place. Android ends sustained digital silence locally. No new UI, messages, credentials, data formats or API changes. Ready for independent source review, not acceptance or release.

## Key Files Or Areas

All trees use local branch `codex/android-dictation-no-speech-876` under `/Users/normy/autobyteus_org/autobyteus-worktrees/`.

| Tree | Folder | Base | Implementation commits |
| --- | --- | --- | --- |
| R | android-dictation-no-speech-876-runtime | origin/release/0.4 b017a89 | IR-001 3750c05654 → IR-002 324fd8b652 then 8a9fe08437. Backend, detector, model and notices, worker and service startup, dependency bootstrap, launchers, build, tests, DESIGN.md. IR-003 d58bb5e560: runtime/speech_activity.py, runtime/speech_backends.py, tests/test_speech_activity.py, tests/test_voice_input_worker.py and DESIGN.md. IR-004 **58e69f0848**: runtime/speech_backends.py and tests/test_voice_input_worker.py only. |
| X | android-dictation-no-speech-876-extensions | origin/main 2fef20f | IR-001 9fc4543a2a then 2ab2024bcd (package, pin and Update) → IR-002 **f3ae3460da**, voice-input/server/index.mjs and tests/voice-input.test.mjs. |
| W | android-dictation-no-speech-876 | origin/personal ec69b5d018 | IR-001 b9577b6ed5 then b7a9e1bca7, VoiceRecorder.kt including VoiceWav, their tests and phoneDictation.spec.ts. API-REV-001 owns subsequent gated probe edits (921dc0da87, a1f75c971e, e22078900a, 8d335fa3eb). IR-002 9a8b5713ad, IR-003 fcee551f8c and IR-004 on b906ebd0a1: implementation records/evidence only. |

## Routing Classification

**Medium / High — confirmed**, design §Task Size And Architectural Risk. The change remains within the runtime, one Update hook and Android's existing interruption path. Both model paths change for every node running this server. Prior validation covered dependency refresh and Update, but not the new recognition rule. **Code Review**; lightweight direct-route review N/A. IR-004 stays within the R backend owner but changes how both decoders handle a restart. No further design impact observed.

## Reviewed Behavior Implementation Trace

| UC | Outcome | Production path and implementation result |
| --- | --- | --- |
| UC-001 | Keep normal speech, including short replies and long takes without inserted or missing words | DS-001: R transcription_service.py admits FIFO. Backend.transcribe_pcm16 → SpeechActivity.chunks → each range decoded separately with a second of zeros each side (both condition_on_previous_text=False, faster-whisper beam size 1) → spoken_text. IR-004 compares text only at a change in seek inside the same chunk (IMP-21→23). DS-005/006 refresh prepared nodes, below. |
| UC-002 | No invented text on quiet/noise | Backend returns empty without recognition under 0.15 s or with no detected chunks. Otherwise spoken_text keeps segments at compression_ratio ≤ 2.4, trims restart overlaps, joins without separators and strips once. Use the requested language or the first chunk with any kept segment, not a dropped chunk's language (L-004). No text means no language. |
| UC-003 | Report a silenced capture, send nothing | DS-003: VoiceWav counts appended samples and remembers any nonzero byte. After input release, cancellation wins; otherwise an all-zero take of ≥16,000 samples calls onFailure(INTERRUPTED) at stop or limit, without encoding. Coordinator already sends recordingEnded; shellVoiceCapture ends and rejects a pending finish. Store tests show a single error, no N-2 or draft append. |
| UC-004 | Retry independently | One Android recorder per take. Recurrent detector state is local to one detector call. FIFO, idle and retry checks pass; startup zeros under 1 s and a single nonzero sample still finish. |
| UC-005 | Metadata only | DS-002: Handler distinguishes transcribed, no-speech and models. Zero-frame POST and GET both log zero seconds with different outcomes. Refusals unchanged; no audio, text or levels logged. Server imports build_backend only for composition. |
| UC-006 | Preserve other clients | Desktop and iPhone still use C-3. Third-party providers bypass R. The store and provider tests pass; live client intersections remain with API/E2E. |

DS-001 cut details: Silero VAD v6 on one CPU thread, 0.5/0.35 thresholds, 2 s silence, 400 ms speech padding. Reserve one 512-sample window and both pads. Split at the last dip longer than 98 ms or force a cut. Share a short gap at its midpoint so adjacent pads do not overlap. Group consecutive padded segments when the whole range fits in 26 s, preserving interior pauses. The two margins make at most 28 s. A padding-only final window still cannot reopen speech. Pure score tests and the model re-sweep note in R DESIGN.md cover L-005.

DS-001 assembly: segment tuples now carry (text, compression ratio, seek), from the MLX dictionary or faster-whisper attribute (L-008). The previous window tracks every segment, including a dropped one; only retained text contributes to the match. On a window change, repeated_head removes the longest prefix matching the retained suffix in this chunk: ≥6 NFKC-lowercase letters/digits, at a word start in prior text when spaces are present. The cut maps back to the original segment, drops punctuation at the cut and preserves Whisper's leading space on a nonempty continuation. No matching within the same window or across chunks. L-007 covers English and Chinese partial cuts.

DS-004: the stdin worker checks 16 kHz mono PCM16 WAV via Backend.transcribe_file, then delegates to the same PCM path. On success noSpeech follows empty text. Both service and worker call load() for the detector and model, then warm_up() on each directly with the tone, consuming lazy segments before listening/ready. Unload releases both. Scope Guardrail respected.

## Task Design Health Assessment Implementation Check

Bug Fix; Duplicated Policy Or Coordination with a wrong rule; **Refactor Needed Now**, matched. IMP-01 showed rejection before recognition; IMP-10 reproduced misses after IR-001 even without that loudness gate. IMP-17 reproduced the 30 s decoder boundary error despite accurate speech detection. SpeechActivity measures speech presence and owns chunk boundaries, Backend alone decides no speech, and Android checks only exact device silence. Bootstrap alone owns environment freshness. CRR-004 led to SR-010. IMP-21 confirmed that the model can also restart inside a chunk, so SR-011 places the fix in assembly rather than retuning speech detection. No new escalation.

## Legacy / Compatibility Removal Check

Removed silent, pcm_rms, ARRAY_TYPECODES, is_probable_no_speech, vad_filter, the IR-001 no_speech_prob rule, warm_up flags, write_warm_up_clip and temporary warm-up files, launcher stamp checks, direct install overlay/publish and optional no-signal paths. IR-003 removed SpeechActivity.span, _span and the one-decode assumption (L-006), replacing them with chunks and segment/padding/grouping helpers. IR-004 replaces two-field tuples and flat assembly outright. Removed superseded test assertions. No shim, parallel reader, expanded shared shape, new dead code elsewhere or principle deviation. FU-001–003 stay outside scope. Applied shared and project rules. Effective nonempty lines: R backends 198, detector 99, service 52, server 172, worker 105, guard 95, launchers 43/55, build 60. X one self-contained server 500 → 500. W recorder 84. Tests excluded.

**Size signal assessed:** speech_backends.py is +142/−97 vs b017a89 (239 lines cumulative; 67 changed this round). Kept detection and splitting separate in speech_activity.py. Within the approved Backend file, refactored text assembly into pure comparison, original-string slicing and per-chunk joining helpers. No adapter owns its own rule. The file is 198 nonempty lines; a new runtime module would change packaging and the reviewed owner map for this one decision. No file above 500.

## Persisted Data Transition Check

**Directly Usable — No Migration**, design §Persisted Data / State Transition Decision. No deviation. DS-005: X install claims the shared abort slot before asynchronous reads so stop can also cancel during startup. No record or an up-to-date record with a provider field: no preparation. Otherwise progress → prepare (verified overlay → guarded prepare → model check → publish). Only the 1.0 carry-over cleans old working folders and rewrites settings. Success or failure releases only its own slot. Abort during prepare or failure leaves the prior record; retry succeeds in tests.

DS-006: both launchers delegate to prepare_guard.bootstrap. Under .venv.lock it creates a missing venv, refreshes requirements for an absent, empty or mismatching stamp and writes the requirements SHA-256 only on success. A matching environment skips pip. Guarded prepare still owns the model lock and stdin lifeline. Tested concurrent refresh, failure/retry and an actual missing dependency in an isolated copy with unchanged weights (IMP-11/14). No user data migration or log rewrite.

## Environment Or Dependency Notes

macOS 26.5.2 arm64, Node 22.23.1 / pnpm 10.28.2, Android SDK 35 / OpenJDK 17. IR-002–004 commands used env -i with PATH, USER, temporary HOME and TMPDIR; Python bytecode off, local test flags as noted. Both requirements files add onnxruntime>=1.14,<2. The runtime archive includes the adapter, byte-identical model (SHA-256 4cbf549b8326f60f80f2536d9eefeb450a9abe83365a098031c89719f1be17d2) and the full MIT notice with both copyright lines. Synthetic inputs and ticket-only probe environments; no private data, owner install, credentials, personal node, VM or device. No release, catalog change or deployment. Local version numbers in evidence identify test artifacts only.

**Testing-guideline discrepancy:** R TESTING.md still names the former Electron voiceInputRuntimeService.ts (absent in W, see FU-002). Its linked 655 drive_worker.py prints a full reply, which this ticket forbids. Used content-free local subprocess checks instead. The live client today is the extension; API/E2E owns that integration and loopback request probes. No build workflow change; no workflow dispatch here.

## Test Impact Plan

### IR-001 plan (historical; see IR-002 for replacements)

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
| voice-input: saved provider skip, carry-over, fixture versions | X | Needs Update | 003 | Skip only when pin matches; keep 1.0-only cleanup. SR-005: import VERSION, not a literal |
| Runtime overlay and failure for prepared 2.0.x | X | Add | 003 | Keep settings/model/environment, publish only on success |
| Other extension tests including pack-and-catalog | X | Still Valid | 003,006,007 | Packaging and provider contracts unchanged |
| VoiceRecorderTest, VoiceWavTest | android-app | Add | 004 | All-zero boundary, nonzero, stop, limit, cancel |
| phoneDictation.spec.ts | extensions | Add | 004,006 | Both end paths, one message, no send or edit, next start. Placement corrected before W edits by Solution Designer c5226500c5; voiceInputStore.spec.ts is desktop only. |
| voice-input-extension.real-release.test.ts, extensions-page-probe.mjs | extensions | Needs Update | 007 | Assert 0.4.0 literally; API/E2E switches to the package pin or manifest at validation (SR-005). Not implementation test doubles. |
| ToastContainer.spec.ts | web-shell | Still Valid | 004 | Same component, copy and severity; inspect existing button and toast in the interrupted journey |
| VoiceReplySize, existing phoneDictation and voiceInputStore, shellBridge, VoiceTargetStatus, route/extension and composer lifetime, iOS tests and other picked-group cases | W selected groups | Still Valid | 003–007 | Size uses accumulator directly, not recorder; protocol, UI, routing, iOS and unrelated paths untouched |

Selected: IMP-01–03 R regression, matrix, packaging; IMP-04–05 X focus and clean package; IMP-06–09 W recorder, store, repository gates and component interaction. Live model sweeps, emulator and node journeys require API/E2E.

### IR-002 Test Impact Plan (before edits)

SR-006–009; re-entry after CRR-002 / API-REV-001 F-876-01/02. Same classification. R and X: N/A — no test catalog. W has no new product or test changes by implementation; reuse the IR-001 groups including extensions (kind 3); gated consumers are with API/E2E. Further search: git grep -lE in R tests for no_speech_prob, NO_SPEECH_ABOVE, write_warm_up_clip, warm_up, transcribe_file/pcm16, prepare_model_install, build_backend, Backend, bootstrap, prepare_guard, runtime and requirements-; X tests for voice-input, runtimeVersion, bootstrap-complete, install(ctx), prepare; W test/spec paths for removed R names, guard/stamp and runtimeVersion.

| Tests | Decision | Why |
| --- | --- | --- |
| R test_voice_input_worker | Replace old score and temp warm-up cases; Add span, margins, no model on nonspeech, explicit warm-up, unload, WAV format and both library call shapes | AC-001,002,006,007; reproduce original failures first using short synthetic clips |
| R test_transcription_server, test_transcription_service | Needs Update: service load/idle and launch stubs; Still Valid: FIFO, CDD regression, refusal, metadata, EOF | AC-001,002,005,006 |
| R test_speech_activity | Add: span boundaries and real bundled ONNX noise/zeros when dependencies installed | AC-001,002; stand-in-only CI still works |
| R test_prepare_guard, build-runtime.test.mjs | Needs Update: existing lock fixtures, archive contents. Add stamp transitions, failures, concurrent bootstraps, license and model checks | AC-003,008; DS-006 |
| R generate-manifest; other worker/guard cases | Still Valid | Metadata, failure and protocol contracts preserved |
| X voice-input.test.mjs | Needs Update: older runtime and carry-over now prepare; Add: stop and preparation failure. Still Valid: skip, unrelated provider and download paths | AC-003,006,007,008 |
| X pack-and-catalog, computer-engine, private-network-own-vpn | Still Valid | No contract change to packaging or other extensions |
| W real-release and extensions-page probes; all previous W groups | Still Valid; API-REV-001 already replaced the pins. Android and web production unchanged. | AC-003–007; no change to W consumers |

Selected: IMP-10 reproduction; IMP-11–14 runtime, real detector, local model checks, bootstrap including first-install launcher and fresh packaging; IMP-15–16 X focused and clean builds. Full acceptance, Linux runner, live Update and emulator are with API/E2E.

### IR-003 Test Impact Plan (before edits)

SR-010 / ARCH-REV-005, F-876-03 from API-REV-002 and CRR-004. Medium / High. R: N/A — no test catalog. In R searched tests and runtime via git grep -lE '_?span|spoken_text|transcribe_(pcm16|file)|_transcribe_audio|warm_up|SpeechActivity' and inspected callers. X tests and W test/spec search for SpeechActivity / spoken_text / speech_activity found no consumers. No W/X changes: prior groups remain valid, the existing API/E2E gated checks exercise R through C-3.

| Test Path Or Case | Decision | AC / why |
| --- | --- | --- |
| R tests/test_speech_activity.py | Replace span tests with segments, padding, no padding-only restart, grouped chunks; add last dip, forced cut, exact cap, order and no overlap; update ONNX zeros and noise | AC-001,002; L-005/006 |
| R tests/test_voice_input_worker.py | Update activity stubs, warm-up, one-chunk and no-chunk cases. Add multi-chunk ordering, margins, language, repeated/empty output and raw spacing | AC-001,002,006,007; L-004 |
| R tests/test_transcription_service.py, test_transcription_server.py, test_prepare_guard.py, build-runtime and generate-manifest | Still Valid: service/worker contract, idle lifecycle, metadata, lock and archive entries unchanged | AC-001,002,005,007,008 |
| W/X and the remaining IR-001/002 groups | Still Valid; no Android, web, extension, bootstrap, launchers, HTTP or package shape changes. Only client intersections with changed recognition need live rechecking. | AC-003–008 |

Selected: IMP-17 ordered baseline reproduction first, IMP-18 clean matrix and build, IMP-19 segment/reference equivalence and timing, IMP-20 local real backend replay including raw spacing. API/E2E owns packaged server sweeps on MLX and Linux, client checks and DEC-001 device evidence.

### IR-004 Test Impact Plan (before edits)

SR-011 at b118bfb158 and amendment f2395252d9 / ARCH-REV-006. Design-impact re-entry from Solution Designer's measurement of ARCH-REV-005 residual risk, not an API failure. R: N/A — no test catalog. R git grep -nE 'Segments|spoken_text|_transcribe_audio|_keep|\.seek|compression_ratio|speech_backends' runtime and tests. X tests and W test/spec search for _transcribe_audio, spoken_text, repeated_head, speech_backends: no affected consumers. Existing W groups unchanged.

| Test Path Or Case | Decision | AC / why |
| --- | --- | --- |
| R tests/test_voice_input_worker.py | Update segment and library stubs for seek and per-chunk input. Add full and partial trimming, word start, normalized lengths, punctuation and spaces, same-window and cross-chunk preservation, plus filtered segment/window handling | AC-001,002,006,007; L-007/008 |
| R tests/test_transcription_server.py (empty segment stub), test_transcription_service.py, test_speech_activity.py, test_prepare_guard.py, build-runtime and generate-manifest | Still Valid: entry contracts, detector, guard, metadata, packaging unchanged | AC-001,002,005,006,007,008 |
| W/X and remaining IR-001–003 groups | Still Valid. No change to HTTP, settings, launcher, installation, Android or web; recheck changed model intersections downstream | AC-003–008 |

Selected: IMP-21 original restarted-window reproduction, IMP-22 clean matrix and build, IMP-23 narrow raw-boundary and live-worker replay. API/E2E owns packaged server sweeps, phone and client intersections.

## Checks Run

### IR-004 — decoder restarts within a chunk

Implementation-scoped checks on macOS arm64 in env -i with temporary HOME, TMPDIR, USER and PATH, bytecode off. Ticket-only speech environments and synthesized inputs, HF_HUB_OFFLINE=1; counts and match indicators only. No physical device or live provider used. No merge or rebase.

| ID | Command / steps | Commit | Environment / boundary | AC | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-21 | Python -IB; reproduce SR-011 diag2 via join.py stimulus 0, using the synthetic SR-010/long2.py fixture prelude and the SR-011 join prelude before model loading. Backend.load, warm_up, transcribe_pcm16, unload | R d58bb5e560 | Python 3.11, ticket faster-whisper CPU on Mac. Same 26 s cap; a different quiet floor than IMP-17. | 001 | Fail as expected | [Reproduction](evidence/IMP-21-restart.log) `fw restart 2 544 561 561 False`: 17 extra normalized characters. Not an open F-876-03; that earlier case already passed. |
| IMP-22 | python -B -m unittest discover -s tests -v with three bare interpreters then with installed dependencies | R 58e69f0848 | Fresh clone. 3.9.6, 3.11.15 and 3.14.2; then ticket fw 3.11.15. Both seek mappings, same-window and cross-chunk repeats, dropped segment tracking, six-character threshold, full/partial trims, Chinese, mid-word, NFKC expansions and composition; unchanged detector, CLI, HTTP and guard | 001,002,005,006,007 | Pass | [Summary](evidence/IMP-22-runtime-summary.log), [matrix](evidence/IMP-22-runtime.log). 42 cases per interpreter, only real ONNX skipped without dependencies; **42/42** with dependencies. |
| IMP-22 build | node --test tests/*.test.mjs; bash scripts/build-runtime.sh <platform> <arch> × 4; node scripts/generate-manifest.mjs; compare manifest checksums, module contents including speech_backends.py, detector, requirements, notices and launcher delegation | R 58e69f0848 | Same clone, Node 22, X VERSION; Darwin arm64 and x64, Linux x64 and Windows x64 packaged locally | 001,007,008 | Pass | [Packaging](evidence/IMP-22-packaging.log) 2/2 tests, four manifest matches; not target execution. |
| IMP-23 | IMP-21 replay plus join.py Chinese varied sentences (reference from SR-011/chunk2.py) and SR-010 case 1 with 0.3 s pauses. Compare normalized ordered output, raw boundary spacing and punctuation counts. Then python -B voice_input_worker.py serve with transcribe-file on the restart case. | R 58e69f0848 | Extracted Darwin bundles; actual MLX and faster-whisper on Mac via ticket Python, not Linux or the launcher. | 001,006,007 | Pass | [Replay](evidence/IMP-23-ordered.log) `fw restart 2 544 561 544 True 1 16 True`. One restart, 17 extra characters removed. All 3/3 ordered matches per backend, English joins with one space and Chinese without, Chinese punctuation 12 on both; both workers returned the expected ordered result and language, exit 0. |

Reuse unchanged IMP-06/07/09, IMP-14 bootstrap, IMP-15/16 X and IMP-19 detector checks. API-REV-003's controls stand where inputs are unchanged, not as evidence of SR-011 or a real microphone. Full word/character alignment, packaged server and client intersections, Linux and DEC-001 remain with API/E2E.

### IR-003 — ordered chunk decoding (text assembly superseded)

Local checks only. R d58bb5e560 on macOS arm64, clean clone via git clone --no-local after the initial reproduction. env -i with temporary HOME, TMPDIR, PATH, USER and Python bytecode off. Isolated ticket models, HF_HUB_OFFLINE=1; no content in logs. Source, test, packaging and live worker checks do not replace acceptance.

| ID | Command / steps | Commit | Environment / boundary | AC | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-17 | Python -IB, load SR-010/long2.py fixture prelude, cases 0 and 1; direct Backend.load/warm_up/transcribe_pcm16/unload; compare normalized full output in order | R 8a9fe08437 | Ticket probe MLX and Mac CPU faster-whisper on Python 3.11 | 001 | Fail as expected | [Reproduction](evidence/IMP-17-ordered-reproduction.log): case 0, 565 vs 544 characters on each, one decode. Case 1 (0.3 s pauses), MLX 536 vs 544, faster-whisper 544 matched. |
| IMP-18 | python -B -m unittest discover -s tests -v on three bare interpreters then with installed dependencies | R d58bb5e560 | Python 3.9.6, 3.11.15 and 3.14.2; then ticket fw 3.11.15. Split, grouping and padding, forced cut, language, margins, zeros and noise, service, CLI, HTTP and guard | 001,002,005,006,007 | Pass | [Summary](evidence/IMP-18-runtime-summary.log), [matrix](evidence/IMP-18-runtime.log): 37 cases per interpreter; only the real ONNX test skipped on bare interpreters, **37/37** with dependencies. |
| IMP-18 build | node --test tests/*.test.mjs; bash scripts/build-runtime.sh <platform> <arch> × 4; node scripts/generate-manifest.mjs; inspect modules, detector, notices, launcher and SHA-256 using X VERSION | R d58bb5e560 | Node 22; darwin arm64 and x64, linux x64 and win32 x64 packaged locally | 001,007,008 | Pass | [Packaging](evidence/IMP-18-packaging.log) 2/2 tests, four manifest matches; not target execution. |
| IMP-19 | Compare chunks to faster-whisper 1.2.1 get_speech_timestamps(max_speech_duration_s=26) + greedy grouping. Compare generated score streams using the reference routine with the same scores. Time seven warm 10 s trials with float conversion and margins | R d58bb5e560 | Ticket fw Python; SR-010/long2 and SR-008/sweep2 synthetic inputs, seed 876 for separate score tests | 001,002; QR-002 | Pass | [Detector](evidence/IMP-19-detector.log): 114 fixture matches, 512/512 score sequences, no overlaps or ranges over 26 s. Median 25.84 ms per 10 s, excluding recognition. |
| IMP-20 | IMP-17 plus cases 6–8 (12 s internal silence, 30 s leading silence, short control). Observe raw kept segments, compare join and check English boundary whitespace before normalization. Then python -B voice_input_worker.py serve with transcribe-file for case 0. | R d58bb5e560 | Extracted Darwin bundles with their respective probe MLX and faster-whisper libraries on the arm64 Mac; worker entry, not launcher or Linux | 001,006,007 | Pass | [Replay](evidence/IMP-20-ordered.log): 5/5 exact per backend; both varied takes 544/544 in two decodes, all four measured boundaries spaced. Both workers ready, correct ordered text and language, exit 0. |

Base merged this round: **No**. R-only rework; no X or W source, package input other than R code, launcher or dependency changes. Reuse IMP-06/07/09, IMP-14 bootstrap, IMP-15/16 X and prior W controls. API-REV-002 resolved F-876-01/02 and passed its historical Update, emulator and client intersections on IR-002. Those results do not prove chunking on Linux or the new physical phone scope. Live coverage below is for API/E2E.

### IR-002 — Update and prior runtime (single-span recognition superseded)

Local implementation evidence, not API/E2E acceptance. Isolated macOS environment as above. R clean clones at 324fd8b652 then **8a9fe08437**; X clean package cloned from **f3ae3460da**. Commands below omit the env allowlist. Only metadata and match results were recorded.

| ID | Command / steps | Commit | Environment / boundary | AC | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-10 | Python -IB, HF_HUB_OFFLINE=1; build synthetic fixtures from the prelude of evidence/SR-008/sweep2.py; Backend.load, warm tone, transcribe_pcm16, unload; compare normalized output only | R 3750c05654 | Ticket probe Python 3.11.15, MLX and faster-whisper Mac CPU. Indices 36/40/44/48 unpadded short replies; 84/100 controls; 103 long leading silence | 001,002 | Fail as expected | [Reproduction](evidence/IMP-10-reproduction.log) `correct 2 of 7` on each backend before edits. |
| IMP-11 | Each Python: -B -m unittest discover -s tests -v | R both clones | 3.9.6, 3.11.15, 3.14.2 without runtime dependencies, then 3.11.15 with ticket fw dependencies. Worker, service FIFO and idle, CDD regression, real ONNX noise/zeros, guard stamp transitions and contention, server outcomes and EOF | 001,002,003,005,006,007 | Pass after local fix | [Summary](evidence/IMP-11-runtime-summary.log), [matrix](evidence/IMP-11-runtime.log). Additional regression exposed an all-padding terminal window reopening an already ended span. Final: 31 cases each, only the real ONNX test skipped on bare interpreters; **31/31** with dependencies. |
| IMP-12 | node --test tests/*.test.mjs; bash scripts/build-runtime.sh for darwin arm64/x64, linux x64 and win32 x64; node scripts/generate-manifest.mjs; inspect tar entries and checksums, version from X VERSION | R both clones | Node 22; tar, SHA-256, notice lines, program and model bytes, requirements, launcher delegation | 003,007,008 | Pass | [Summary](evidence/IMP-12-packaging-summary.log), [build](evidence/IMP-12-packaging.log). 2/2 tests, four manifest matches per clone. Packaging only, not Windows/Linux execution. |
| IMP-13 | Replay IMP-10 with Backend.load/warm_up/transcribe_pcm16/unload. Compare span alone with faster_whisper.vad.get_speech_timestamps (1.2.1); seven warm 10 s gate trials with repeated synthetic speech, float conversion and padding | R both clones; span/timing final only | Ticket probe Python 3.11; MLX and faster-whisper on Mac. Not a full end-to-end or Linux run | 001,002,006; QR-002 | Pass | [Model results](evidence/IMP-13-models.log): `correct 7 of 7` on each; `synthetic fixtures 105 different indices []` for span boundaries alone. Median 30.52 ms, not including recognition. |
| IMP-14 | Extract darwin-arm64; run bin/voice-input-worker prepare --backend mlx --lock-file … with existing model; serve with synthetic WAV, then serve-http on loopback ephemeral port, EOF | R both builds | Disposable copy of probe venv, missing onnxruntime, empty stamp. Offline model and pip (local matching wheel only) | 001,003,007,008 | Pass | [Refresh](evidence/IMP-14-bootstrap.log): installed dependency, correct hash, unchanged weights inode/size/mtime and no subsequent stamp rewrite. Worker ready and nonempty response; HTTP listening and clean EOF. |
| IMP-14 (fresh) | Launch extracted bin/voice-input-worker serve --backend mlx in a second extraction without .venv; drive worker directly via ticket fw Python -B voice_input_worker.py serve --backend faster-whisper | R 8a9fe08437 | Public pip dependencies, offline test model, synthetic file, Python 3.11 | 001,007,008 | Pass | [First install](evidence/IMP-14-bootstrap.log) both workers ready, nonempty response and clean exit; `Fresh .venv created, stamp matches requirements sha256`. |
| IMP-15 | node --test --test-concurrency=1 tests/voice-input.test.mjs tests/pack-and-catalog.test.mjs | X 2ab2024bcd + two new checks then f3ae3460da | Node 22, real part, scripted launcher, loopback | 003,006,007,008 | Fail as expected → Pass | [Update](evidence/IMP-15-update.log): two former direct-overlay failures, then 26/26, including preparation failure, early stop, lock-wait cancellation and retry, same pin skip, carry-over. |
| IMP-16 | npm test; node scripts/pack.mjs voice-input --expect-version from extension.json; shasum -a256 -c on generated checksum in dist | X f3ae3460da | Node 22, clean clone, no catalog publish | 003,007,008 | Pass | [Full suite and package](evidence/IMP-16-package.log): 140/140 and checksum OK. |

Base merged this round: **No**. W product, Android tests and phone store suite unchanged since IR-001. Reuse IMP-06/07/09 and API-REV-001 API-02/02b for the W checks including the probe edits, not the superseded R/X model and Update results. No changes to W startup, GraphQL contracts, generated SDKs or module graph by IR-002. Broader live checks are listed below.

### IR-001 — original reproduction and W evidence (R and X checks superseded)

Local implementation evidence only. File links are in this ticket. Clean clones for R and X use `git clone --no-local --depth=1 --single-branch -b codex/android-dictation-no-speech-876` from the implementation tree. Commands below omit the env allowlist (HOME, PATH, USER and temp dir, Python bytecode off, Android SDK and Java paths or bundle version where applicable).

| ID | Command / steps | Commit | Environment / exercised boundary | AC | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | python3.11 -B -m unittest discover -s tests -p test_transcription_service.py -k test_cdd -v | R b017a89 + new test only, then 3750c05654 | Mock backend; generated two-second PCM at CDD-equivalent 65 dB plus 1.5 s each side, whole-clip RMS ≈89. Warm-up excluded. | 001 | Fail as expected → Pass | [Red](evidence/IMP-01-reproduction.log) `AssertionError: 0 != 1`; green below |
| IMP-02 | Each Python: -B -m unittest discover -s tests -v | R 3750c05654 | Fresh clone; 3.9.6, 3.11.15, 3.14.2. Both stand-ins, worker, service, loopback HTTP incl simulated non-loopback metadata, guard, EOF. | 001,002,005,006,007 | Pass | [Matrix](evidence/IMP-02-runtime.log): 24/24 each incl test_cdd; no live decoding |
| IMP-03 | node --test tests/*.test.mjs; bash scripts/build-runtime.sh for darwin arm64/x64, linux x64 and win32 x64, node scripts/generate-manifest.mjs, compare SHA-256 | R 3750c05654 | Fresh clone; Node 22, local test build version in header; bundle contents and manifest | 003,007 | Pass | [Bundles](evidence/IMP-03-packaging.log): 2 tests, four sha256 OK. Packaging, not target execution. |
| IMP-04 | node --test --test-concurrency=1 tests/voice-input.test.mjs tests/pack-and-catalog.test.mjs | X 9fc4543a2a then 2ab2024bcd | Node 22; actual extension, scripted launcher, loopback | 003,006,007 | Pass | [Update](evidence/IMP-04-update.log) 23/23 both, including failed download, skip, retention and carry-over |
| IMP-05 | npm test; node scripts/pack.mjs voice-input --expect-version `$version` (extension.json); shasum -a 256 -c `voice-input-$version.tar.gz.sha256` in dist | X 9fc4543a2a then 2ab2024bcd | Separate clean clones, Node 22 | 003,007 | Pass | [Package](evidence/IMP-05-extension.log) 137/137 twice; final package OK. Supersedes earlier package. |
| IMP-06 | ./gradlew --offline --no-daemon --max-workers=2 -Pkotlin.compiler.execution.strategy=in-process :app:testDebugUnitTest --tests 'org.autobyteus.mobile.voice.*' | W b9577b6ed5 | Android JVM 17; WAV and recorder with injected byte blocks | 004 | Pass | [JUnit](evidence/IMP-06-android.log) 7 + 3, 0 failures; exact ten-minute cap in samples, no wall-clock wait |
| IMP-07 | pnpm -C autobyteus-web test:nuxt with the five files in the header --run --maxWorkers=1 --reporter=verbose | W e3818c1168 → b7a9e1bca7 (same code at 2e5da038b6) | Nuxt, Vitest 3.2.7: phone, desktop store, shell bridge, target status and toast | 004,006,007 | Fail → Pass | [Web](evidence/IMP-07-web.log) 72 + 1 timeout, then 73/73. The helper misread the preceding start as the retry after auto-end. Wait for a new post, not a longer timeout. |
| IMP-08 | pnpm install --frozen-lockfile --offline --child-concurrency=1; pnpm -C autobyteus-server-ts typecheck, pnpm -C autobyteus-web typecheck; python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py, pnpm check:test-catalog, pnpm check:module-cycles --ticket | W b9577b6ed5, 2e5da038b6, ac52fd57c7 and d50243b862 | Workspace checks on Node 22 and system Python | All | Pass | [Gates](evidence/IMP-08-gates.log) Zero production errors; test baselines unchanged (848 server / 85 web). Ticket mode ec69b5d018 → ac52fd57c7, no findings or warnings to disposition. Catalog 3659/65, licensing and hygiene OK. |
| IMP-09 | Temporary Nuxt mount and click-through in the phone fixture, command in header | W 2e5da038b6 | Vue Test Utils / happy-dom, icon stub, real components, mocked native posts | 004 | Pass | [Preview](evidence/IMP-09-component.log): both modes show enabled start, dismiss, retry → Stop recording. 3/3 including existing panel check. |

## Frontend Rendered-Result Check

IR-002–004: Not applicable; only recognition and Update internals changed. IR-001: No new UI, copy or layout (REQ-003, AR-002). Inspected coordinator → bridge → store, VoiceInputButton, useToasts and ToastContainer. IMP-07 verifies the new trigger's store effects. IMP-09 mounted the existing button and notices with the real phone store in a disposable local Nuxt component preview. Clicked Start, simulated recordingStarted, then either clicked Stop (transcribing, disabled) or left it recording. Sent recordingEnded INTERRUPTED; verified one error-class notice and enabled start control, dismissed it and clicked again. Both returned to recording with the draft untouched. No in-scope component adjustment. DOM inspection only: no CSS geometry, icons, accessibility on-device, full WebView or physical microphone claim.

## Important Assumptions And Known Risks

- The field cause remains an inference (ASM-002). Synthetic results do not prove physical microphone levels. Exact digital silence for 1 s or more would also count as interruption on a functioning device. The revised DEC-001 physical run belongs to API/E2E, not implementation. The separate pre-start microphone issue cleared when the casting program closed; no changes to permission, audio mode, focus or startup.
- A genuine exact repeat of six or more letters/digits at a restarted window may be removed; a shorter repeat can remain. A word start is required for spaced text. Mixed English/Chinese in one recording remains outside scope (FU-003). Timestamps stay enabled to preserve punctuation and script.
- ASM-001: a forced cut inside uninterrupted speech may straddle a word. Many identical back-to-back repetitions can collapse, a measured pre-existing model limit. A targeted Mac result is not the full recognition sweep. Linux faster-whisper, long takes and noise on both platforms still require acceptance evidence. The detector is bundled; pip may need network access for the dependency. Existing weights were preserved locally, not a network-cost claim for a live upgrade.
- As in the design, killing an Update mid-unpack can leave mixed runtime modules. Retry Update. Failure before publication does not advance the installed version. No unapproved compatibility fallback.
- Delivery doc sync: R README's archive description (“no model”) must distinguish the bundled detector from separately fetched recognition weights; X README runtime pin/manifest and Update wording need review. The design cases in design-spec.md require the founder's agreement before adding them to project rule files.

## Downstream Coverage Hints / API, E2E And Executable Validation Still Required

1. API/E2E: verify SR-011 on packaged MLX and Linux faster-whisper (DEC-003 including runner cleanup). Include the restarted-window stimulus from IMP-21, the existing AC-001/002 set and original long-take regressions. Use word alignment (characters for Chinese) to the model's reading of each sentence alone; report an isolated substitution separately as model accuracy, but no repeated, added or missing words. Check raw boundary spacing and punctuation without logging content. Reuse unchanged detector timing from IMP-19.
2. Resume API-REV-003, reuse its unchanged Update, Android and caller evidence and recheck changed recognition intersections. Physical AC-003/API-08 remains with API/E2E under DEC-001: use the safe playback window arranged with the founder, notify before playback, protect the installed app and its data, use a test-only suffixed app, test node and approved synthetic sound only, delete recordings and remove the test build. Observe all conditions in the approved requirements. No audio or transcript logs.
3. **Delivery owns AC-008** after acceptance. SR-007 / DEC-002 supersedes the earlier release hold: founder approved this ticket's runtime patch, Voice Input release with signed catalog and AutoByteus beta. Follow each RELEASE.md; confirm numbers at release, keep X VERSION as the source for runtime expectations. Verify the Update is offered to a currently installed node and it reports the new server version after Update. No publishing performed by implementation.
