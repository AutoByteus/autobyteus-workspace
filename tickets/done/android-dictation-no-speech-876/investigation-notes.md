# Investigation Notes: autobyteus-876

## Investigation Meta

- **Package identifier:** `android-dictation-no-speech-876`.
- **Request / ticket:** autobyteus-876, "Android dictation repeatedly reports 'No speech detected' after recording spoken input". Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- **Workspace root:** `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876`.
- **Repository mode:** Git, in three repositories:
  - W, `autobyteus-workspace`: this worktree.
  - R, `autobyteus-voice-runtime`: the runtime, read at `origin/release/0.4` (b017a890e5, v0.4.0).
  - X, `autobyteus-extensions`: Voice Input, read at `origin/main` (2fef20f, Voice Input 2.0.1).
- **Task worktree / branch:** `codex/android-dictation-no-speech-876`.
- **Base:** `origin/personal` at ec69b5d018.
- **Finalization target:** `origin/personal`, plus R and X as the design decides.
- **Bootstrap result:** created 2026-12-17.
- **Bootstrap blocker:** none.
- **Current solution revision ID:** SR-011.
- **Authorities read:**
  - `references/requirements-engineering.md`, `references/finding-the-cause.md` and `references/ticket-scope.md`, all 2026-12-17;
  - `TESTING.md` load rule, from 853.
  - Design phase: `references/design-principles.md`, `references/design-examples.md`, W `DESIGN.md`, and R `DESIGN.md` at `origin/release/0.4`, all 2026-12-17.
- **Investigation status:** cause isolated and proven as a mechanism. Done by reading the code, by measuring the gate and the model with synthesized speech (the model runs at load 19, within TESTING.md), and by correlating the founder's metadata log.

## Initial Request And Clarifications

- **Original request:** Task autobyteus-876 (High), read in full with `get_project_task` on 2026-12-17:
  - The founder taps the mic, speaks, sees the recording UI and timer, taps stop, and gets "No speech detected." instead of a transcript.
  - It is recurring and intermittent: 12:48–12:49 and about 12:58.
  - The task asks to isolate the cause before fixing; to verify repeated spoken attempts, including short clips, retries, 7 s or longer, and true silence; to preserve drafts; and to distinguish errors from silence.
  - Physical Android coverage and its gaps are to be documented.
- **Constraints:**
  - The screenshots are private.
  - No personal audio collection, no live system changes and no release without approval.
  - The founder approved the investigation and the fix.
- **Comment (founder, 2026-12-17):** "docker-8001 reported context; confirm actual route."

## Source Log

| Date | Type | Source / command | Finding |
| --- | --- | --- | --- |
| 2026-12-17 | User | The five Task screenshots (viewed, kept private) | Android app `org.autobyteus.mobile`, Project Task Manager chat. 12:48:50 notice; 12:48:55 recording 0:03; 12:49:41 notice; 12:58:31 notice; 12:58:41 recording 0:07. The notice is the store's info toast "No speech detected." |
| 2026-12-17 | Command | `docker ps` (read-only) | `docker-8001` is container `autobyteus-server-0` (`autobyteus/autobyteus-server:beta`, port 8001). |
| 2026-12-17 | Command | Read-only `docker exec` of `extension.json`, `settings.json` (key redacted, never printed) and `extension.log` | `docker-8001` runs Voice Input **2.0.1**, provider `{"kind":"endpoint","url":"http://10.0.100.162:52572","model":null}`, language `auto`. Settings were saved 2026-12-17 09:30 UTC; it was updated to 2.0.1 at 04:21 UTC. |
| 2026-12-17 | Command | `ipconfig getifaddr en0`; `lsof -iTCP:52572` | 10.0.100.162 is this Mac, and port 52572 is its Built-in server (python, pid 73677): the Mac node's Voice Input with sharing on. So the route is **phone → docker-8001 → Voice Input 2.0.1 Other server → the Mac's Built-in server (MLX, whisper-small)**. |
| 2026-12-17 | Command | Modification times only, on the Project Task Manager memory folders of both nodes | `docker-8001`'s PM run `2f41a1df…` was active at 11:58:36 UTC (12:58:36 CET), which matches the 12:58 screenshots. The phone chat was on `docker-8001`. No conversation content was read. |
| 2026-12-17 | Runtime | `~/.autobyteus/server-data/extensions/voice-input/extension.log` on the Mac, request lines (metadata only, REQ-009 of 853) | Requests from `10.0.100.162` (docker-8001 through Docker Desktop) around the screenshots: 11:48:27 (25.54 s), 11:48:34 (5.22 s), **11:48:48 (5.3 s)**, **11:48:59 (4.78 s)**, then 11:52:07 (12.74 s), 11:53:13 (5.76 s), 11:54:52 (13.06 s), 11:55:39 (6.3 s), and lines with 0 s at 11:57:19 and 11:58:04. All have outcome `ok` (HTTP 200). |
| 2026-12-17 | Code | X `voice-input/server/index.mjs:296-301` (`send`) | `noSpeech: !text`: any HTTP 200 with empty `text` becomes "no speech". |
| 2026-12-17 | Code | W `autobyteus-web/stores/voiceInputStore.ts:248-252` | `result.noSpeech` → outcome `no-speech` → toast `settings.voiceInput.store.noSpeechDetected`, "No speech detected." No client-side silence check exists: grep of `stores/voiceInput/*`. |
| 2026-12-17 | Code | R `runtime/transcription_service.py:53-55`, `runtime/speech_backends.py:43-51` | Before the model runs, `silent()` returns empty text when duration < 0.15 s or **whole-clip RMS < 120** (int16). It is an absolute level and is logged as `ok`. |
| 2026-12-17 | Code | R `runtime/transcription_server.py:86-124` | `do_GET = do_POST`; `seconds` is set only after the WAV is parsed. A 0-second `ok` line is either a `GET /v1/models` status probe or a WAV with zero frames. |
| 2026-12-17 | Code | X `index.mjs:420-424` (`current`) | A status read probes the endpoint again when the last check is more than 30 s old, which explains the sporadic 0-second lines. |
| 2026-12-17 | Code | W `autobyteus-android/.../voice/VoiceAudioInput.kt:20-31` | `AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, 16000, MONO, PCM_16BIT)`, with no gain stage and no effect. |
| 2026-12-17 | Code | W `autobyteus-android/.../voice/VoiceRecorder.kt` | Reads 20 ms blocks until stop. A read error (count ≤ 0) fails the take. No level or silenced-capture check. |
| 2026-12-17 | Web | Android CDD §5.4.2 ([12.1](https://android.googlesource.com/platform/compatibility/cdd/+show/refs/tags/android-platform-12.1.0_r10/5_multimedia/5_4_audio-recording.md)) | For `VOICE_RECOGNITION`: a 1 kHz tone at **90 dB SPL SHOULD give RMS 2500** (16-bit), and **automatic gain control MUST be disabled by default**. |
| 2026-12-17 | Code | W `autobyteus-ios/.../MediaAudioSession.swift:24-25`; W `webAudioCapture.ts:93-95` | iOS records with `.record`/`.default`. The desktop uses `getUserMedia({audio:{channelCount:1}})`, with Chrome's default `autoGainControl`. Neither has Android's gain-off calibration. |
| 2026-12-17 | Command | `adb devices -l` | No Android device is attached to this Mac. |
| 2026-12-17 | User | The founder's screenshot at 13:50 CET (kept private) | "The microphone is unavailable…" again, with **no "Casting screen"** in the status bar. So the 13:18 failure was **not explained by casting**: the casting hypothesis is weakened. The failure has persisted for 30 minutes or more. |
| 2026-12-17 | Code | W `VoiceRecordingCoordinator.kt:28-63`; `VoiceAudioInput.kt:20-31`; `VoiceRecorder.kt:56-78` | The phone reports this one text for three different causes, and the page cannot tell them apart: (1) the audio mode is `MODE_IN_CALL` or `MODE_IN_COMMUNICATION`, a system-wide mode that a call or a voice/video-call app (or a Bluetooth headset call) sets and can leave set; (2) audio focus is refused; (3) `AudioRecord` cannot be created or started, because another capture holds the microphone (which may be this app's own earlier take). (Corrected, as the implementation engineer found: `VoiceRecorder.kt` sets `failure = INTERRUPTED` after `input.start()` and before `onStarted` and the first read, so a first-read error gives `recordingEnded INTERRUPTED`, not this text.) A busy attempt or missing permission gives other texts (`BUSY`, `PERMISSION_DENIED`), so they are ruled out. Nothing is sent to the node, so no node log records it. |
| 2026-12-17 | User | The founder, after 13:50: "just now I turned off my casting program and now it seems like it's coming back again" | The microphone works again once the casting program is closed. The status bar at 13:50 showed no "Casting screen", but the program was still running. Established by the founder's observation: the casting program held the microphone (cause 1, 2 or 3; which one is not needed). The app's "microphone unavailable" text was correct. No design change. |
| 2026-12-17 | User | The founder's screenshot at 13:54 CET (kept private): casting on again, "The microphone is unavailable…" again | **Reproduced by the founder:** casting on → the microphone is unavailable; casting off → it works. Established: the casting program holds the microphone. The app's text is correct. |
| 2026-12-17 | User + Runtime | The founder, after 13:54: "I can use it now but the no speech is definitely not caused by the casting". The Mac's metadata log, 12:51–12:54 UTC (read-only) | The casting program explains only "microphone unavailable"; the casting-silence idea for "No speech detected" is withdrawn. The log shows a 0-second `ok` line every 30 s from docker-8001: its Voice Input status checks (X `current()`). This supports reading the earlier 0-second lines (11:57:19, 11:58:04) as status checks, not empty recordings. The main cause stays the loudness gate (the 12:48–12:49 full-length recordings answered empty). REQ-003 stays as a general Android safeguard required by the Task ("distinguish errors from silence"), not as an explanation of the founder's case. |
| 2026-12-17 | Code | W `autobyteus-ios/AutoByteusMobile/Shell/ShellBridgeHandler.swift:122-124`; `ShellVoiceRecorder.swift:95-125` | The iPhone app already ends a take as `INTERRUPTED` when iOS sends an audio-session interruption (a call, Siri or another app taking the input), when the input device goes away (route change `oldDeviceUnavailable`), or when the input is lost. iOS takes the microphone by **interrupting** the session, whereas Android's concurrent-capture policy can **silence** it (zeros, no error). So the case REQ-003 fixes on Android has no known iOS equivalent. Inferred from the code and Apple's audio-session model; not tested on an iPhone. The iPhone gets the main fix through the speech server, as every client does. |
| 2026-12-17 | Probe (SR-011) | `evidence/SR-011/` | ARCH-REV-005's residual risk (spacing at chunk joins) is measured: correct. The same run found that inside a chunk faster-whisper can restart a window at a drifted timestamp and repeat the last words. Decoding without timestamps fixes that but drops Chinese punctuation and sometimes writes traditional characters. Trimming a new window's repeated opening words fixes it without either cost (MLX 56/56, faster-whisper 55/56; the miss is one misheard word). Mixed English/Chinese takes lose the English, runtime 0.4.0 included (FU-003) |
| 2026-12-17 | Probe (SR-010) | `evidence/SR-010/` (`long2.py`, full ordered text) | CRR-004 is confirmed: one decode over a span longer than 30 s repeats or loses words at whisper's window seam on both backends, and runtime 0.4.0 does too on MLX. Chunks of at most 26 s, cut at the detector's pauses and each decoded alone, are exact on every varied long take on both backends, at chunk limits of 15–28 s. Identical sentences repeated back to back collapse with every decode, 0.4.0 included. My SR-008 `long.py` check could not see added text |
| 2026-12-17 | Device | Read-only `adb` on the phone the founder attached (`adb devices -l`, `getprop`, `dumpsys package org.autobyteus.mobile`) | Xiaomi 25067PYE3C, Android 17 (SDK 37). `org.autobyteus.mobile` 1.5.18-beta.3 is release-signed and was installed by `com.miui.packageinstaller`. W's `applicationId` has no debug suffix (`autobyteus-android/app/build.gradle.kts:44`), so a debug build cannot install over it without an uninstall (DEC-001) |
| 2026-12-17 | Probe (SR-008) | `evidence/SR-008/` (own venvs and models in the probe folder; synthesized audio only) | CRR-002 was confirmed: unpadded short Chinese answers score `no_speech_prob` up to 0.856, inside the hallucination band (0.81–0.87), on both backends. `avg_logprob` overlaps too. Silero VAD v6 found speech in 86/86 speech clips and in 0/19 noise clips. The chain (too short → VAD span → model on the span with 1 s margins, `condition_on_previous_text=False` → drop `compression_ratio` > 2.4) is correct on all clips and long takes on both backends; the VAD costs ≤ 45 ms per 10 s. The model's raw misses on unpadded "好" (MLX, 60 dB) and "对，可以" (70 dB) disappear with the 1 s margin. MLX's 30 s-quiet loop disappears once the VAD trims the quiet |
| 2026-12-17 | Code | R `prepare_guard.py:60-67`; `voice-input-worker.sh:52-54`; `.cmd:54-57`; `scripts/build-runtime.sh:49-53`; X `index.mjs:156-177` | The venv's stamp is presence-only, so a changed requirements file never reaches an installed venv. The build copies a fixed module list. X's `prepare` = overlay + guarded runtime prepare + publish |
| 2026-12-17 | Code (ARCH-REV-001 AR-001, re-checked) | X `index.mjs:73-135` (`overlay`), `:409` (`start`), `:482-491` (`install`); W `autobyteus-server-ts/src/extensions/services/extension-manager.ts:467-482` | `install(ctx)` returns early when `installation.json` exists and settings hold `provider`, so on every 2.0.x node an Update to a new Voice Input keeps the old runtime. `start` uses the record without a version check. `overlay` is the only code that installs a runtime version, and it keeps `.venv` and `models/`. The server runs `install` from the staged package before `swapIn`; when `install` throws, the old package stays. |
| 2026-12-17 | Code (ARCH-REV-001 AR-002, re-checked) | W `shellVoiceCapture.ts:46-65`; `voiceInputStore.ts:204-205,227-275`; `shellBridge.ts:77,158-161` | `recordingFailed` rejects only the start promise, so one arriving after start leaves `finishDictation` waiting. `recordingEnded` rejects both promises and calls `onEnded`. `endDictation` shows the end text and `cleanup` moves the generation on synchronously, so the pending `finishDictation` returns without a second message. That works with stop pressed and at the limit. The bridge accepts only the reasons `BACKGROUND` and `INTERRUPTED` and drops any other, so a new reason would hang an older node's page. |
| 2026-12-17 | Code | R `.github/workflows/release-voice-runtime.yml:27,64-80,104-113` | The runtime's own workflow runs on `ubuntu-latest` and `windows-latest` and can be dispatched manually, so a Linux runner for faster-whisper exists. |
| 2026-12-17 | User | The founder's screenshot at 13:18 CET (kept private), with the phone on the Mac node | The red toast "The microphone is unavailable. It may be in use by a call or another app." The status bar shows **"Casting screen"** (the phone is mirroring its screen). |
| 2026-12-17 | Code | W `VoiceRecordingCoordinator.kt:52-63`, `VoiceAudioInput.kt:20-31`, `VoiceRecorder.kt:56-78` | `MICROPHONE_UNAVAILABLE` is raised on the phone **before any audio is sent**, in only these cases: the audio mode is in-call or in-communication; audio focus (`AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE`) is refused; `AudioRecord` fails to initialize or start; or a read fails before `onStarted`. The node and its provider are not involved. A screen cast that carries audio typically holds audio focus or the microphone. Inferred, not reproduced: the phone is not attached. A cast that leaves the microphone open but silenced would instead give all-zero audio, which today reads "No speech detected" (UC-003). |

## Existing Use Cases And Supported Product Paths

| UC | Path | Evidence |
| --- | --- | --- |
| Phone dictation on a node whose Voice Input uses Other server (848, 853) | The Android app records PCM16 at 16 kHz (VOICE_RECOGNITION), base64 to the page, N-2 to the node, Voice Input `transcribe`, `send()`, POST to the server. The server's `silent()` gate runs, then the model; `{text}` comes back; `noSpeech = !text`; the page appends the draft or shows a notice. | Sources above |
| The same on a node with Built-in | Identical after `send()`, which goes to `127.0.0.1`. Loopback requests are not logged. | X `index.mjs:456-462` |
| Desktop dictation | `getUserMedia` (AGC on by default), then the same N-2 path. | W `webAudioCapture.ts` |
| iPhone dictation | AVAudioSession `.record`/`.default`, then the same N-2 path. | W iOS sources |

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Implication |
| --- | --- | --- | --- | --- |
| `gate.py`: macOS `say` speech at 16 kHz, scaled so its speaking RMS equals the CDD level for the given SPL (RMS = 2500 / 10^((90 − SPL)/20)); R's `silent()` imported from `release/0.4` | 70 dB SPL, no pauses | Clip RMS 217, judged speech | Measured | — |
| same | 65 dB SPL, no pauses | Clip RMS 122, judged speech (barely) | Measured | — |
| same | **65 dB SPL with 1.5 s pauses before and after** | Clip RMS 89, judged **silent**, so the answer is "No speech detected" | Measured | A normal take (tap, pause, speak, pause, stop) at normal loudness is discarded before the model. |
| same | **60 dB SPL, with or without pauses** | Clip RMS 50–68, judged **silent** | Measured | Normal conversational level at arm's length fails every time. |
| same | 75 dB SPL with pauses | Clip RMS 284, judged speech | Measured | Speaking louder or closer passes, which explains the intermittency. |
| `window.py`: the same speech plus a quiet floor (σ 3), compared with pure noise | Loudest-200 ms-window RMS: speech at 55/60/65/70 dB SPL gives 56/100/178/317; zeros 0; noise σ 3/10/30 gives 3/10/30 | Measured | A whole-clip average penalizes pauses. A short-window measure separates speech from stationary noise far better. Real non-stationary noise (handling, breath) is not represented, so no pure level threshold is a complete speech detector. |
| `model.py`: the installed whisper-small-mlx, run read-only in a separate `env -i` process at load 19 (nothing of the running server touched); gate bypassed | English at 55/60/65/70 dB SPL with pauses; Chinese (`say -v Tingting`) at 60/65 dB SPL with pauses | **Every clip transcribed correctly**: "Please send the final text to the operator and check the demo this evening." and "请把最终文本发给操作员,今天晚上检查掩饰。" (the last word is a TTS/model homophone, the same at every level), about 0.2 s each. The gate called all of them except 70 dB "silent". | Measured | **Cause proven as a mechanism:** the gate discards speech the model reads correctly. |
| same | Exact zeros; noise σ 3 | Empty text | Measured | — |
| same | Noise σ 10 and σ 30 | **Garbage**: long runs of one Sinhala or Georgian letter, language `nn` | Measured | The gate cannot simply go: without a filter the model invents text on noise (REQ-002). |
| `segments.py`: the same model; the model's per-segment signals | Speech at 60/65 dB SPL; noise σ 10/30; a 300 ms handling bump (σ 400) in σ 10; breath-like modulated noise | Speech: `no_speech_prob` 0.04–0.06, `compression_ratio` 1.06. All four noises: `no_speech_prob` 0.79–0.83, `compression_ratio` 12.5–20.8. Loudest-200 ms RMS: speech 110/195, bump **404**, breath **68**. | Measured | A level threshold cannot separate the bump and breath from speech. Whisper's standard no-speech / compression signals (`no_speech_prob` > 0.6, `compression_ratio` > 2.4, the defaults of OpenAI's `transcribe`) separate every case with a wide margin. |

| `short.py`: the same model; "Yes.", "OK, go ahead.", "是的。" at 60/65 dB SPL with 0.5/2 s pauses | Short answers | All transcribed. `no_speech_prob`: English 0.04–0.24; "是的" 0.36–0.54. `compression_ratio` 0.33–0.65. | Measured | Short real answers sit well below noise, except short Chinese at the quiet end. |
| `sweep.py`: the same model; "Yes."/"No."/"好"/"是的"/"对，可以" at 55 and 60 dB SPL with 2 s pauses; white noise σ 5/20/60/150 at 2/7/12 s; brown noise σ 20/100; 50 Hz hum; a bump every second | Thresholds | Speech `no_speech_prob`: at 60 dB 0.22–0.47; at 55 dB up to **0.63** ("是的"). Noise: **0.77–0.93** for every noise that produced text (12 s white σ 5/20 produced no segment). Whisper's silence hallucination **"Thank you."** (white σ 5, brown σ 20) has `compression_ratio` 0.56 and `no_speech_prob` 0.81–0.86: only `no_speech_prob` catches it. Hum → "you" (0.87). At 55 dB, "对，可以" came back as garbage with `avg_logprob` −7.01 and `no_speech_prob` 0.37: a model limit at whisper-quiet levels, not a gate. | Measured | Rule: drop a segment when `no_speech_prob` > **0.65** or `compression_ratio` > **2.4**. Margins: speech at 60–70 dB ≤ 0.54 (0.11 below); noise ≥ 0.77 (0.12 above). The promised range is 60–70 dB SPL (SR-002). |
| Note | Load | The founder (2026-12-17): "regardless of the load". The model runs from `short.py` onward ran at load 26–32. | — | — |

- **Probe folder** (synthesized audio only; not committed): `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876-probe` (`gate.py`, `window.py`, `model.py`, `segments.py`, `short.py`, `sweep.py`, `audio/*.wav`). Commands: `python3 -I <probe>/gate.py <probe>`; `python3 -I <probe>/window.py <probe>`; model runs: `env -i PATH=/usr/bin:/bin HOME=<tmp> TMPDIR=<tmp> <venv>/bin/python -I <probe>/model.py <probe> <model-dir>` (the same for `segments.py`), with any whisper-small-mlx model directory and a venv with `mlx-whisper` 0.4.3.
- **Temporary diagnostics:** none. Nothing was changed on the founder's nodes, server or phone. The reads were `docker ps`, `docker exec cat`/`find`/`ls`/`grep` of Voice Input files with the key redacted, the Mac's metadata log, and file modification times.
- **Reproduction for implementation:** `gate.py` shows the gate rejecting CDD-level speech. A failing unit test should be built from the same scaled clip against `silent()`/`TranscriptionService` (R).

## Correlation With The Founder's Attempts (Read, Inferred)

- **Clocks.** The phone clock is CET and the log is UTC (+1 h).
- **12:48–12:49 CET.** At 12:48:50 the notice is visible; the request 11:48:48 UTC (5.3 s) answered `ok` just before. A new recording is at 0:03 at 12:48:55; the next request is 11:48:59 (4.78 s). Both are real-length recordings answered with HTTP 200 and, per the notices, empty text. With the model this happens either through the `silent()` gate or because the model found nothing. The gate is the likely one: the model run is pending (see above), and the measurement shows the gate rejects normal Android-level speech.
- **12:58 CET.** No request with seconds > 0 reached the Mac after 11:55:39 UTC. The 0-second lines at 11:57:19 and 11:58:04 are either status probes or WAVs with zero frames; the log cannot tell them apart.
  - A zero-frame WAV gives exactly "0 s, ok, empty", which is "No speech detected".
  - The 12:58:31 notice may also be an older notice still on screen; the screenshot shows one with a close button.
  - Undetermined. The design makes the two cases distinguishable (REQ-004).
- **The founder's real audio levels are unknown and will not be collected.** The cause is therefore established as a mechanism, Measured on CDD-calibrated synthetic speech, plus consistency with the log. It is not a measurement of his recordings.

## External Contracts, Standards, And Dependencies

| Contract | Constraint |
| --- | --- |
| Android CDD §5.4.2 | VOICE_RECOGNITION: 90 dB SPL → RMS 2500; AGC off by default. Normal speech of 60–70 dB SPL at the mic gives a speaking RMS of about 80–250. |
| Android concurrent capture (Android 10+) | A capture silenced by a privileged or concurrent client receives zeros without an error; `AudioRecordingConfiguration.isClientSilenced()` (API 29) reports it. Recorded from Android's documentation; not reproduced here. |
| C-3 (853), `POST /v1/audio/transcriptions` → `{text}` | It has no field for "silent" versus "nothing recognized". Voice Input maps empty text to `noSpeech`. |
| REQ-009 (853) | Metadata-only request line: time, caller, seconds, outcome. |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown | The founder's phone model, Android version, app build and audio route. The screenshots show an Android phone with a "R" roaming bar, LTE and Wi-Fi. | Not needed for the mechanism. Physical coverage is a recorded gap. |
| U-2 | Unknown | Whether the 12:58 notices came from zero-frame WAVs. | The design makes the outcomes distinguishable in the metadata log and on the phone. |
| U-3 | Resolved | Whether whisper-small invents text without the gate. | Yes, on noise (σ 10/30, bumps, breath); its segment signals flag every such case (`segments.py`). |
| R-1 | Risk | No Android device on this Mac, so physical coverage depends on the founder's phone after a release. | Evidence decision at validation. |

## Requirement Implications

- The defect is the runtime's absolute whole-clip RMS gate. It rejects speech captured at Android's own calibration. The phone path is otherwise sound.
- "No speech detected" currently stands for three different facts: the gate fired, the model found nothing, or the audio had no samples or exact zeros (a silenced microphone). The task requires errors to be distinguished from silence.
- Drafts must stay unchanged on every failure. 848 already guarantees this on the web side; it is preserved.
