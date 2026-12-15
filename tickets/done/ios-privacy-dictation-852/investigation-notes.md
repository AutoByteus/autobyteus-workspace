# Investigation Notes — autobyteus-852 (iOS privacy policy: dictation)

## Investigation Meta

- Package: autobyteus-852 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), prerequisite for autobyteus-851 (submit iOS 1.5.18 (404), built from `v1.5.18-beta.3`).
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852`, branch `codex/ios-privacy-dictation-852`, base `origin/personal` `a7ebaa88b0` (fetched 2026-12-15 18:18 CET).
- Finalization target: `personal`. No release, no binary, no App Store Connect change, no code change (the Task).
- Shipped source read at tag `v1.5.18-beta.3` = `e39e4e934c` (commit `7570ade7f8`). Voice Input extension: `AutoByteus/autobyteus-extensions` `origin/main` `0b81a63` (catalog lists `voice-input` 1.0.0). Voice runtime: `AutoByteus/autobyteus-voice-runtime` tag `v0.3.2` (pinned by the extension).
- How established: **Read** = source read at the refs above; **Prior run** = autobyteus-848's validation evidence; **External** = Apple's public pages, fetched 2026-12-15.
- Authorities read: `solution-designer` SKILL.md, `requirements-engineering.md`, `ticket-scope.md`, `design-principles.md`, `handoff.md`, the templates, `DESIGN.md`.
- The founder (2026-12-15, in this conversation): "the source code is very clear. I'm just using the voice and send to the computer to do transcription. And then just the input into the agent … input area." Investigation kept to the source on that basis; no runtime probe.

## Source Log

| # | Source | Finding |
| --- | --- | --- |
| S-1 | `docs/privacy/ios-mobile-privacy-policy.md` (unchanged since `5bd29cfb7b`, "Last updated: June 28, 2026") | Covers the app's local data, camera/QR and node communication. No microphone, dictation, media cache, retention/deletion or consent-withdrawal text. |
| S-2 | `autobyteus-ios/AutoByteusMobile/Info.plist:55-56` @tag | `NSMicrophoneUsageDescription`: "AutoByteus records your dictation and sends it to your connected node to turn speech into draft text." No `NSSpeechRecognitionUsageDescription`; no `Speech` framework anywhere in `autobyteus-ios` (grep `SFSpeech\|import Speech`: none). |
| S-3 | `autobyteus-ios/AutoByteusMobile/Shell/ShellVoiceRecorder.swift` @tag | Permission asked at the first start (`AVAudioApplication.requestRecordPermission`); denied → `PERMISSION_DENIED`, nothing recorded. Samples converted to 16 kHz mono in memory (`VoiceWav`); on stop the WAV is base64-encoded and handed to the page; no file write. Route loss / interruption → `interrupted`, take discarded. |
| S-4 | `autobyteus-ios/README.md:12` @tag | "in-memory dictation … Losing the active microphone, an interruption or leaving the foreground discards the take. The demo has no recorder. On Stop or at ten minutes the app returns one mono WAV to the page, not to a server." |
| S-5 | `autobyteus-ios` grep `NSLog\|os_log\|print(` @tag | Only `NativeMediaPlayer.swift:109` and `MediaAudioSession.swift:63` (error type / code). No audio or text logged. |
| S-6 | `autobyteus-ios/project.yml` @tag | No Swift packages or third-party dependencies (no `packages:`); no analytics or advertising code. No `PrivacyInfo.xcprivacy` in the repo. |
| S-7 | `autobyteus-web/stores/voiceInput/phoneDictationHome.ts:17-22` @tag | The phone page transcribes only on the node this page is open on (`origin === window.location.origin`) and only with an active phone credential. |
| S-8 | `autobyteus-web/stores/voiceInputStore.ts:242-244`, `components/agentInput/AgentUserInputTextArea.vue:231-238` @tag | The transcript goes into the composer draft (`AgentContext.requirement`, page memory). Not saved to storage (no `localStorage` for drafts). Sent only by the user's Send. |
| S-9 | `autobyteus-server-ts/src/api/rest/extensions.ts:50-51,94-98` @tag; `docs/modules/extensions.md:192-193` | `POST /rest/voice-input/transcribe` passes the WAV to Voice Input `transcribe`. "Neither the audio nor the text is logged." |
| S-10 | `autobyteus-server-ts/src/logging/http-access-log-policy.ts:72-78`, `config/logging-config.ts:68-76` @tag | Access log records method, URL, status and time, never bodies. Default mode `errors`: only failed requests (≥ 400) are logged. |
| S-11 | `extensions.md` "Voice Input"; catalog `voice-input` 1.0.0: "Speech becomes text on this computer" | `offeredOn: desktop-node`: only a desktop app's own node offers Voice Input; Docker/Linux server nodes answer `available: false`, so the phone shows no button there. |
| S-12 | `autobyteus-extensions` `voice-input/server/index.mjs:260-285` | `transcribe` writes the WAV to `ctx.dir/temp/recording-<pid>-<n>.wav`, the local worker transcribes it, then `fs.rm` in `finally`. Logs only lifecycle lines (worker start/stop, language), never audio or text. |
| S-13 | `autobyteus-voice-runtime` v0.3.2 `runtime/voice_input_worker.py`, `metadata/runtime-assets.json` | Whisper small (MLX on Apple silicon, faster-whisper on CPU) loaded from the local model folder. The model downloads from Hugging Face only at install (`prepare`). Transcription makes no network call. Errors go to stderr (a traceback), not the text. |
| S-14 | `autobyteus-ios/AutoByteusMobileCore/Media/MediaRangeCache.swift:4-11` @tag | Played node media is cached on the phone (Caches/media-cache, max 500 MB, least-recently-used dropped). A node's entries are deleted when the node is removed (`AppShellCoordinator.swift:147-152`). Not in the current policy. |
| S-15 | 848 `tickets/done/phone-dictation-848/requirements-doc.md` REQ-004; `api-e2e-execution-coverage-report.md` AC-002, AC-005 (Prior run) | REQ-004 privacy rules (memory only, connected node only, after stop, late transcript dropped, nothing logged) were approved and validated on iOS (API-08-resumed, API-10-resumed). Physical microphone not proven (FU-002, accepted). |
| S-16 | grep `privacy` / `privacy-policy` in `autobyteus-ios` and `autobyteus-web` @tag | No in-app link to the privacy policy. |

## External Contracts (Apple, fetched 2026-12-15)

- **App privacy details** (https://developer.apple.com/app-store/app-privacy-details/):
  - "'Collect' refers to transmitting data off the device in a way that allows you and/or your third-party partners to access it for a period longer than what is necessary to service the transmitted request in real time."
  - "'Third-party partners' refers to analytics tools, advertising networks, third-party SDKs, or other external vendors whose code you've added to your app."
  - "Data that is processed only on device is not 'collected'."
  - "Audio Data: The user's voice or sound recordings."
  - "You're responsible for keeping your responses accurate and up to date … you do not need to submit an app update in order to change your answers."
- **App Review Guidelines 5.1.1(i)** (https://developer.apple.com/app-store/review/guidelines/): the policy must identify what data the app collects, how and all uses, confirm the protection given by any third party with whom data is shared, and "explain its data retention/deletion policies and describe how a user can revoke consent and/or request deletion". The privacy policy must also be linked "within the app in an easily accessible manner".
- **5.1.1(ii)**: purpose strings must clearly and completely describe the use. **2.5.14**: a clear indication when recording.
- Not an Apple source: developer reports (forums) that uploads using required-reason APIs such as `UserDefaults` without a privacy manifest get ITMS-91053.

## Existing Use Cases (shipped in 1.5.18 (404))

| ID | Use case | Fact source |
| --- | --- | --- |
| EU-1 | The owner taps the microphone in an agent/Team/Org message box; first time, iOS asks for microphone access | S-3, S-15 |
| EU-2 | The app records into memory until Stop or 10 minutes; leaving the app, an interruption or a lost microphone discards the take | S-3, S-4 |
| EU-3 | On Stop the page sends the WAV to the connected node only; the node transcribes locally and deletes its temp file | S-7, S-9, S-12, S-13 |
| EU-4 | The text is added to the draft; nothing is sent until Send; a transcript for a draft no longer shown is dropped | S-8, S-15 |
| EU-5 | Connected to someone else's node: the audio goes to that operator's computer | S-7 (any paired node's origin) |

## Assumptions, Unknowns And Risks

| ID | Kind | Statement | Basis / why it does not block |
| --- | --- | --- | --- |
| A-1 | Assumption (owner's published statement) | The developer runs no node that App Store users connect to (no hosted AutoByteus). | The current policy says the app "does not provide a hosted AutoByteus cloud account by default"; App Review uses the offline bundled demo (734/738). If this ever changes, the App Privacy answers must be re-assessed. |
| A-2 | Substantiated (SR-003, S-17); binary not inspected | Build 404 was built from `v1.5.18-beta.3` (`7570ade7f8`). | `release-ios.yml` run #404 built and uploaded it; the build number is the run number. |
| U-1 | Fact (SR-003; was an unknown) | A node stopped mid-transcription (crash, power loss) leaves the temp WAV in `<node data>/extensions/voice-input/data/temp/`; nothing sweeps it at the next start; Remove deletes it (S-12, S-18, S-19). Whether a normal quit mid-transcription leaves it was not measured. | It stays on that computer, which the user or the node's operator controls; the developer has no access. The policy now states it (SR-003). Follow-up FU-852-003 → autobyteus-857. |
| U-2 | Unknown | A modified or third-party node can handle audio however its operator chooses. | Stated in the policy as the operator's responsibility. |
| R-1 | Risk for 851 (out of scope here) | No in-app privacy-policy link (5.1.1(i)); no privacy manifest (S-6). | Build 1.5.15 (380) was approved without either (Computer Use Operator journal, 2026-12-15), and 404 processed to Ready to Submit. Follow-ups FU-852-001, FU-852-002. |

## Supplemental Artifact Inventory

- `app-privacy-assessment.md` (this folder): the evidence and answer for autobyteus-851, written for the founder/PM.

## SR-003 additions (2026-12-15, reopened for the interruption exception and build provenance)

| # | Source | Finding |
| --- | --- | --- |
| S-17 | GitHub Actions API (public), `release-ios.yml` runs; `autobyteus-ios/scripts/resolve-ios-release-metadata.py:57-80` and `release-ios.yml:176` @tag | `CFBundleVersion` = `GITHUB_RUN_NUMBER`, and a tag push builds `release_ref = github_sha`. Run **#404** (id 49569396728): push of tag `v1.5.18-beta.3`, head `7570ade7f8`, success, job "Archive And Upload To App Store Connect" step "Upload IPA to App Store Connect/TestFlight" success, finished 2026-12-15 16:56:22Z = 17:56 CET. That matches 851's App Store Connect reading (upload Dec 15 5:56 PM, build 404, version 1.5.18). Run numbers are unique per workflow, so build 404 comes from this run. The binary itself was not inspected. |
| S-18 | `autobyteus-server-ts/docs/modules/extensions.md:201,214` @personal | Voice Input's `ctx.dir` is `<data dir>/extensions/voice-input/data/`. Remove deletes `<id>/` (so the temp folder). Update keeps `data/`. |
| S-19 | `autobyteus-extensions` tag `voice-input-v1.0.0` vs `origin/main` `0b81a63` | `voice-input/server/index.mjs` identical: the released 1.0.0 is the source read (temp handling unchanged; no sweep). |
| S-20 | `git diff 7570ade7f8 0a9fc54e74` (beta.3 → beta.4) over `autobyteus-ios`, the web voice and remote-access code, the server dictation route and logging | No change. Run #405 (`v1.5.18-beta.4`) was in progress at 2026-12-15 17:55Z; a build 405 would have the same dictation handling. |
