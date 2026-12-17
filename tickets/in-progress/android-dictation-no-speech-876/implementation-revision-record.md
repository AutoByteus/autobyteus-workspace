# Implementation Revision Record — autobyteus-876

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), round 2 | N/A | Initial Baseline | SR-001–005, ARCH-REV-001–002; CRR, API-REV, DR N/A | Ready for independent source review |
| IR-002 | Code Reviewer [CRR-002](code-review-report.md) on [API-REV-001](api-e2e-execution-coverage-report.md); Architecture Reviewer [round 4](design-review-report.md) | F-876-01, F-876-02 | Design Impact, rework after solution revision | SR-001–009, ARCH-REV-001–004, CRR-001–002, API-REV-001; DR N/A | Ready for independent source review |

## Revision Entries

### IR-001 — normal-level dictation and silenced Android recordings (2026-12-17)

- Initial Baseline. Prior result and triggering findings: N/A. Current: implemented; local checks pass. Medium / High, Code Review. Architecture Reviewer handed off ARCH-REV-002 on SR-004. Solution Designer confirmed test locations and added SR-005 version sourcing before this first handoff. No change to behavior, scope or risk.
- REQ-001–006, UC-001–006. Replace the loudness gate and duplicate policies, get the program onto prepared nodes (AR-001), end a silenced recording through the existing interruption path (AR-002), and distinguish remote outcomes without logging contents.
- R 3750c05654: speech_backends, transcription_service, transcription_server, voice_input_worker, three test files, DESIGN.md. X 9fc4543a2a + 2ab2024bcd: Voice Input pin, Update, extension.json, tests using exported VERSION. W b9577b6ed5 + b7a9e1bca7: VoiceRecorder.kt including VoiceWav, their tests, and phoneDictation.spec.ts; the retry helper now acknowledges a new post only.
- IMP-01–09 in [implementation-handoff.md](implementation-handoff.md): reproduced rejection, then passed 24 Python cases per interpreter, two R packaging cases, four local bundles, 23 focused and 137 full X cases, package checksum, 10 Android cases, 73 web cases, both mounted interactions, type baselines and repository checks. Not API/E2E acceptance.
- Remaining: real speech/noise sweeps with synthetic inputs on both backends, emulator and shared-node upgrade, two real-package probe updates, AC-007 intersections. No physical device coverage. Separate pre-start microphone investigation unchanged. No release authorization (DEC-002).

### IR-002 — detect speech before decoding; prepare installed runtimes on Update (2026-12-17)

- Rework. Prior: IR-001 passed CRR-001; API-REV-001 failed AC-001, F-876-01 (MLX) and F-876-02 (faster-whisper). Code Reviewer CRR-002 classified Design Impact. Solution Designer SR-006–009 (SR-008 recognition and dependency refresh; SR-009 resolves AR-005 and L-001–003) → Architecture Reviewer ARCH-REV-003 Fail → ARCH-REV-004 Pass. DR N/A. Current: implemented, focused checks pass, ready for independent source review, Medium / High.
- UC-001/002/004–006, REQ-001/002/004–007; no change to UC-003/REQ-003. The model score discarded short unpadded speech and long leading silence disrupted recognition. R 324fd8b652 replaces that rule in speech_backends with a shared SpeechActivity, bundled Silero v6 and MIT notice, first-to-last span plus margins, no conditioning on earlier text, repetition-only output filter and separate warm-up in worker/service. prepare_guard, launchers, requirements, build, tests and DESIGN.md cover requirements-hash bootstrap under lock and packaging. R 8a9fe08437 corrects the final padding-only window after a closed span and adds the regression.
- X f3ae3460da: voice-input/server/index.mjs and tests/voice-input.test.mjs. Update takes the abortable work slot, uses prepare before publication and restricts cleanup/settings to carry-over. No new W product edits. Reuse W IR-001 and API-REV-001 probe work.
- [Implementation checks](implementation-handoff.md): IMP-10→13 targeted recognition 2/7 → 7/7 each Mac backend, 105/105 reference detector spans, 30.52 ms median gate per 10 s. IMP-11/12 final 31/31 with dependencies, 30 + one dependency skip each on three bare interpreters, two packaging tests, four audited archives. IMP-14 real offline missing-dependency refresh, fresh venv install, both workers and HTTP startup. IMP-15/16 X 26 focused and 140 full tests, packaged checksum.
- Remaining: real Linux and full MLX sweep, live prepared-node Update, emulator and client intersections, DEC-001 device gap, retry after interrupted local unpack. SR-007 / DEC-002 now authorizes release by Delivery after acceptance; versions at release, no artifacts published here.
