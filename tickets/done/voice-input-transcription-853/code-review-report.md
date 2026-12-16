# Code Review Report — autobyteus-853 (Voice Input providers)

## Latest Round: Implementation Re-Review of IR-003 (CRR-004)

- Review Entry Point: `Implementation Review`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence: X `2af1da8..58bf77b`, one commit: six string literals in `voice-input/extension.json` (2), `ui/settings.js` (3) and `server/index.mjs` (1). No other line changed. W and R product code are unchanged.
- Trigger: `/implementation_engineer` IR-003, from SR-007 / DEC-014 (ASM-003 measurements; wording only)
- Prior Review Round Reviewed: CRR-003 (Pass)
- Task size / risk: Large / High (unchanged)

**Checks:**
- Each of the six new strings is character-for-character the text in `design-spec.md:986-989` and `data-contract.md:212, 294` (C-4 `preparing`, C-6 description), in English and Chinese.
- No "about 1.8 GB" or "约 1.8 GB" remains in X or in W's Voice Input texts.
- Outside this change, by design:
  - `catalog.json` still carries the published 1.0.0 entry, which is correct for 1.0.0; the 2.0.0 entry is written at release, last.
  - The "about 2 GB" in `autobyteus-server-ts/docs/modules/extensions.md:40` is the §1 example that the design keeps as an example.
- No field, key, status code or behavior changed. The C-4 message stays one literal, owned by Provider.
- No test asserted the old wording; the implementer's IMP-12 asserts the six exact strings in the packed files.
- IMP-13 shows the page at English 1280 and Chinese 390 with no overflow.
- My rerun at `58bf77b`: `npm test` (Node 22, `env -i`), 133/133 pass.

**Scorecard:** every category 10. Category 8 (texts) and category 11 were rechecked; the others are carried from CRR-003. Overall 10.0/10. **Decision: Pass.** No findings.

**Routing:** `/api_e2e_engineer`, for the six strings only. The behavioral checks from the earlier rounds still apply. Then an informational notice to `/implementation_engineer`. No releases authorized.

---

## Earlier Round: Implementation Re-Review of IR-002 (CRR-003)

- Review Entry Point: `Implementation Review`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence: IR-002 changes only R `runtime/transcription_server.py` and `tests/test_transcription_server.py` (`4c984bb..b017a89`, one commit, +128/−17). W and X product code are unchanged (handoff commit `e235a0e0d2`). Both prior findings are in that file, and nothing outside it changed.
- Trigger: `/implementation_engineer` IR-002 handoff
- Prior Review Round Reviewed: CRR-002 (failure-origin, Fail: CR-853-01, CR-853-02)
- Implementation evidence:
  - `evidence/IMP-09-upload-before.log`: the reset reproduced before the fix;
  - `IMP-10-runtime-after.log`: 25 tests on each of Python 3.9, 3.11 and 3.14;
  - `IMP-11-runtime-bundle.log`: the real bundle with MLX; the same 10 s WAV gave 200 with the valid key, then 20/20 HTTP 401 with a wrong key and no socket errors, then 200; EOF exit 0.
- Task size / risk: Large / High (unchanged)

### Prior findings rechecked

| Finding | Status | Verification in the current code |
| --- | --- | --- |
| CR-853-01 (Windows: the stdin watcher blocks the library load) | Resolved (source); the Windows run is API/E2E's | `watch_parent` (`transcription_server.py:146-160`): on `nt`, it polls `kernel32.PeekNamedPipe` on fd 0's handle every 100 ms, so no read is ever pending. The poll fails, and `stopped` is set, when the parent's end closes (broken pipe). POSIX keeps `os.read`. The watcher runs for the process's life, so the invariant holds at the first load and at the idle reload. `serve` now returns 0 without binding if stdin ended during load (`:176-177`), besides the existing check before `listening`. Only the standard library is used (`ctypes`, `msvcrt`), so the guard and launchers are unchanged. The regression test `test_import_can_inspect_stdin_on_first_load_and_idle_reload` peeks the pipe from inside `load()` at the first load and after `idle.fire()`; it proves the fix only on win32 (on POSIX the probe is a no-op), so API/E2E's Windows run is the proof. `test_pipe_eof_during_and_after_warm_up` covers EOF during warm-up: no `listening` line, exit 0. |
| CR-853-02 (a 401 sent before the body is read becomes a reset) | Resolved | `fail(..., unread=)` (`:66-74`) discards an announced in-limit body in ≤ 64 KiB chunks under the existing 30 s socket timeout, then answers. It is used for 401, 404, and the 400 for a missing length or `Transfer-Encoding`. The key is still compared before anything is parsed (`:83`): `recording()` is never called for a refused request, which the test asserts with `parse.assert_not_called()`. An announced body over 25 MB is not drained (413, or 401 first when the key is wrong), as C-3 and F-2 allow; X checks 25 MB before sending. `test_refused_upload_gets_http_error_not_connection_reset` sends a 10 s body in pieces after the headers for 401, 404 and 400 and reads each status. IMP-11 shows 20/20 401s on the real bundle with the same 10 s WAV that reset before. |

### Delta checks

- **Behavior kept:**
  - An invalid or missing `Content-Length` still ends in 400 (it parses to 0 → `unsupported_audio`).
  - A negative length drains nothing.
  - The GET readiness check has no body, so nothing to drain.
  - The outcomes logged in the request metadata are unchanged.
- **Windows stdin:** the stdin pipe that C-2 specifies is what X spawns. The PeekNamedPipe watcher would end at once if stdin were not a pipe, which C-2 does not support.
- **Draining a refused body:** a refused client can make the server read up to 25 MB of input it then throws away, bounded by the same limit and timeout as an authorized upload. This is proportionate, and sharing is off by default.
- **Structure:**
  - The drain lives in the one error helper; `unsupported_audio` is a small named helper.
  - No new module edges. The Python `ast` graph is unchanged from CRR-001 (only standard-library imports were added).
  - `transcription_server.py` stays under 200 lines.
  - Not patch-on-patch: the early-error path is reshaped once.
- **Checks run by this review:** `env -i … python3 -B -m unittest discover -s tests -p 'test_*.py'` at `b017a89`: 25 tests OK on macOS. The code changed since my last run, so a rerun was due.

### Scorecard (CRR-003)

| # | Category | Score | Note |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | CR-853-01 and CR-853-02 resolved in the code |
| 2–10 | (all) | 10 | carried from CRR-001; the delta adds no data, spine, ownership, dependency, interface, file, naming, compatibility or cleanup change |
| 11 | Tests And API/E2E Readiness | 10 | regression tests added for both findings; Windows proof routed to API/E2E |

Overall 10.0/10. **Decision: Pass.**

### Routing (CRR-003)

- `/api_e2e_engineer`:
  - DEC-013 API-11 on Windows with the actual launcher, including an idle reload and the lifeline (stdin end during load and after listening), and the `test_transcription_server.py` run on Windows;
  - API-03 real key rotation, repeated at 10 s;
  - then the remaining gates.
- Informational notice to `/implementation_engineer`.

---

## Earlier Round: API/E2E Failure-Origin Review (CRR-002)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `N/A` (failure-origin round; the implementation-review body below is CRR-001's and stays as context, and the scorecard is not repeated)
- Trigger: `/api_e2e_engineer` API-REV-001 Fail (68.6%), requesting focused failure-origin review
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md` (API-REV-001)
- Failing Case IDs:
  - API-11 (AC-011, REQ-003): Windows x64, built-in;
  - API-03 (AC-005, REQ-007, UC-013): stale key after rotation.
- Exact Failing Commands / Execution Mode:
  - API-11: the DEC-013 runner `bash scripts/build-runtime.sh win32 x64; node verify/run.mjs`, real bundle, R `4c984bb` with X `d143a2f` (`evidence/API-11-runner.md`);
  - API-03: `evidence/API-03-reproduce.md` on the Mac, real X against the shared R/MLX listener.
- Failure Evidence Paths:
  - `evidence/API-11-windows.log`, `API-11-runner.md`, `API-11-cleanup.log`;
  - `evidence/API-03-rotation.log`, `API-03-reproduce.md`, `API-03b-node.log`.
- Task size / risk: Large / High (unchanged)

### Failing scenarios still represent approved behavior

| Case | Scenario basis | Validity |
| --- | --- | --- |
| API-11 | UC-003, REQ-003, AC-011: choose this computer on a supported platform → prepare → listening → transcribe. Windows x64 is a shipped target (four bundles, IMP-02) | Supported Normal Scenario |
| API-03 | UC-013 (New key → old key refused), AC-005 (key replaced → `transcribe` fails with the cause's message; the desktop shows it). Another node dictating with the key it had before the owner made a new one | Supported Normal Scenario |

### F-853-02 → CR-853-01: on Windows, the stdin watcher blocks the backend's library load

- **Severity / category:** High, category 1. AC-011 fails on win32: the server never reaches `listening`.
- **Evidence:**
  - `API-11-windows.log:25-50`: faulthandler stacks 18 s apart. Thread A is in `transcription_server.py:134` `os.read(0, 1)` (`watch_parent`). Thread B is in `numpy/_core/multiarray.py` `create_module`, under `faster_whisper/audio.py:16` ← `speech_backends.py:160 load` ← `transcription_service.py:25 _load` ← `transcription_server.py:151`. The status stayed `loading` for 571 s.
  - The A/B run in the same venv (`:55-69`): `import numpy` takes 132 ms when idle, but with a thread pending in `os.read(0,1)` it completes only after stdin ends (7004 ms EOF, 7062 ms imported). With faster_whisper pre-imported before the watcher (a test-only control), the server reached `ready-here` and transcribed real speech.
- **Cause:** `serve()` starts `watch_parent` (`:140-141`), a synchronous read pending on the stdin pipe, before `build_backend`/`TranscriptionService` load the speech libraries (`:150-151`). On Windows, synchronous I/O on a file object is serialized, so loading numpy's extension module (which queries the standard handles) waits behind the pending read until stdin closes.
  - 1.0.0's `serve` read stdin only on the main thread after loading, so it never hit this.
  - The guard is not affected: its children get `stdin=DEVNULL` (`prepare_guard.py:42`), and the Windows guard and cancel checks passed (`API-11-windows.log:4, 10, 22`).
  - macOS and Linux pass.
- **Required invariant (owner: implementation, R `transcription_server.py`):**
  - No synchronous read may be pending on stdin while the backend loads libraries: at the first load, and at the idle reload after 30 minutes (UC-015, AC-019), which builds the backend again.
  - Keep the lifeline: stdin's end still stops the server, during and after load (C-2, S15, F-6).
  - Starting the watcher after the first load meets the invariant only if the idle reload loads no new native library on Windows, which nobody has shown. A watcher with no pending read on Windows covers both loads, for example one that polls the pipe for EOF without blocking. The mechanism is the implementer's choice.
  - Add a regression check that would have caught it (a stand-in backend that imports a module while the watcher is running, on win32) and rerun the Windows API-11 including an idle reload.
- **Classification:** `Local Fix`, implementation-owned. The design's lifeline (stdin, S15) stands; only the watcher's mechanism and order change.
- **Review gap:** Not reasonably detectable in source review. The block is Windows' serialization of synchronous pipe I/O between threads; the code and its tests are correct on the platforms they ran on. I record this rather than claiming a miss.

### F-853-01 → CR-853-02: a key refused before the body is read reaches the client as "cannot be reached"

- **Severity / category:** High, category 1. AC-005 / UC-013: the remote node's `transcribe` fails with "The transcription server at <host> cannot be reached." instead of "The transcription server refused the key." The desktop shows that message.
  - The status is right (`key-refused`, from the follow-up check), and nothing leaks: this is not an auth bypass.
- **Evidence:**
  - `API-03-rotation.log:32`: a 10 s recording (320 KB) gave wire `POST:EPIPE, GET:401`, while the server logged `refused-key` twice.
  - `:5`: the same in the first run.
  - `:33-39`: 5, 15, 30, 45, 60, 120 and 600 s recordings got `POST:401`. The failure is timing-dependent.
  - `API-03b-node.log`: a Fastify gate returned `POST:401` in 9 of 9 trials.
- **Cause:** R `transcription_server.py:70-73` answers 401 before reading the announced body. The handler then returns and the connection closes with unread request data. The TCP stack resets the connection, and the client gets `EPIPE` while still writing, before it reads the 401.
  - X `index.mjs:283-287` maps any fetch rejection to `unreachable`. That mapping is right for a real network failure.
  - The data contract already records this effect for 413 (F-2, `data-contract.md:162, :365`) and solves it there with the client's own 25 MB check. No such client-side check is possible for a key.
- **Required invariant (owner: implementation, R):** a request whose announced body is within the 25 MB limit gets its 401 (or any other early answer) delivered to the client. For example, read and discard the announced body (≤ 25 MB, under the existing 30 s socket timeout) before answering, or answer and then close gracefully after draining. The key is still checked before the body is parsed or used.
  - X needs no change.
  - C-3's rows are unchanged ("With a key, a request without the right key gets 401").
  - Add a regression test in `test_transcription_server.py`: a wrong-key POST with a body of several hundred KB must read a 401, not a reset.
- **Classification:** `Local Fix`, implementation-owned.
- **Review gap:** Yes. CRR-001 read `dispatch` rejecting before the body read and accepted it, without connecting it to the contract's own F-2 note that an early refusal closes the connection and the client sees "cannot be reached". That note was in the data contract I reviewed, so this was detectable. In CRR-001's terms, category 1 should not have been 10: this is a High on UC-013/AC-005.

### Not attributed to implementation

- Windows 801 MB vs Linux 934 MB (control): ASM-003 is API/E2E's to settle. No source defect is evidenced.
- API/E2E's X `TESTING.md` `2af1da8` is test documentation; reviewing it is not part of this round.

### Routing

- Classification: `Local Fix` ×2, implementation-owned (R `transcription_server.py` only).
- After the fix: source review (CR-853-01/02), then API/E2E reruns API-11 (Windows, with an idle reload) and API-03 (rotation at 10 s, repeated), plus its remaining gates.
- Recommended recipient: `/implementation_engineer`.

---

## Implementation Review (CRR-001, context for the round above)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (through SR-006; REQ-001–020, AC-001–019)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (read in full, including Dependency Rules, the in-flight rule, File Mapping, Removal Plan and Guidance For Implementation)
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md` (C-1 to C-7, the C-4 status table), `follow-ups.md` (FU-001–FU-004), the Product Team's revision 3 `ui-ux-spec.md` (referenced by the design)
- Relevant Solution Revision IDs: SR-001 to SR-006
- Design Review Report Reviewed As Context: `design-review-report.md` (round 4, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-004 (AR-001, AR-003, AR-004; residual notes of ARCH-REV-004)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: `/implementation_engineer` handoff for IR-001 (Large/High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin fields: N/A

**Reviewed source:**

| Repository | Worktree | Base | Reviewed |
| --- | --- | --- | --- |
| W (workspace) | `autobyteus-worktrees/voice-input-transcription-853` | `cf9c0e4b0f` | `835a3afe3a` (source); `f24172c998` (handoff docs) |
| X (extensions) | `…-853-extensions` | `0b81a63` | `13a43e8`, `d143a2f` (`88c44e8` is the designer's `DESIGN.md`) |
| R (voice runtime, `release/0.4`) | `…-853-runtime` | `da82b0a` | `f110fd8`, `4c984bb` |

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: three repositories, a new network-listening server, secret handling, a persisted-data carry-over; the classification holds.

## Review Scope

- **Changed implementation and behavior reviewed:**
  - R: `speech_backends.py`, `transcription_service.py`, `transcription_server.py`, `prepare_guard.py`, `voice_input_worker.py` (`serve-http`), both launchers, `build-runtime.sh`, the four test modules and the docs (16 files, +885/−284).
  - X: `voice-input/server/index.mjs`, read in full (all eight sections); `ui/settings.js` and `ui/index.html` for the key and origin handling; `extension.json`; `tests/voice-input.test.mjs`; `tests/pack-and-catalog.test.mjs`; README.
  - W: `ExtensionsManager.vue`, `ExtensionCard.vue`, `VoiceMicrophonePanel.vue`, `extensionsStore.ts`, `computerDictationHome.ts`, `voiceInputStore.ts`, the locales, `docs/modules/extensions.md` and the four specs.
- **Files / areas reviewed:** all source files in the three diffs.
- **Explicit exclusions:**
  - the Product Team's page design itself (approved revision 3), which was reviewed for key and origin handling only;
  - release steps, which are not authorized;
  - the privacy policy (REQ-017), which Delivery coordinates with 852/851 per the design's File Mapping row "Modify (after 852)" and the handoff.

## Use Cases And Behavior Basis

- **Approved requirements basis understood:** Yes. Every node chooses `built-in` (this computer's AutoByteus Transcription Server) or `endpoint` (a standard `/v1/audio/transcriptions` service). Sharing is off by default. A key never leaves without the owner asking. The carry-over from 1.0.0 happens at Update. The microphone panel appears only on the dictation node (REQ-019).
- **Design spec's use cases and production paths verified against the implementation:** Yes; see the table.
- **Design review report and round confirmed:** ARCH-REV-004, Pass.
- **Behavior-basis status:** `Confirmed`
- **Changed or newly discovered behavior:** None.
- **Remaining material ambiguity:** None.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | X `index.mjs:42-63`: the URL rule. User info, query and hash are refused. http requires every resolved address to be private (BlockList `:34-40`, a DNS lookup cancelled by abort). The saved key is kept only for the same origin (`:57-58`). `/v1` is trimmed. The page sends `apiKey` only when typed, `null` on Remove or on another origin (`ui/settings.js:328-332`). |
| UC-002 | Confirmed | `transcribe` → `send` (`:455-480`, `:276-302`): `redirect:'manual'`; 401/403 → `key-refused`; a refused or unreachable call turns the status Not ready only while its token is current (`:474`); a key echoed in `error.message`, `text` or `language` is refused (`:294-298`). |
| UC-003 | Confirmed | `begin` (`:355-399`): prepare → `startServer` → `ready-here`. Failures map to `prepare-failed`, `port-in-use` or `start-failed`. `change` refuses `built-in` without a build (`:439`). |
| UC-004 | Confirmed | `change('sharing'/'newKey')` (`:443-450`) stores `sharing:{port, apiKey}` or `null` (an impossible state cannot be stored). `providerView` lists non-internal IPv4 addresses and no key (`:64-71`). The server binds `0.0.0.0` only while sharing (`:183`). |
| UC-005 | Confirmed | `current` refreshes a check older than 30 s (`:420-425`). `probe` is bounded by 3 s. `check` keeps a result only if the status did not move (`:323-333`). |
| UC-006 | Confirmed | `install` (`:483-492`): overlay over `runtime/` (the venv and model are kept) → publish `installation.json` → remove `temp/` and `downloads/` → `settings.json` with `provider` last. An interruption before the last step repeats at the next Update. 1.0.0's `serve` is unchanged in R. |
| UC-007, UC-008 | Confirmed | The desktop and the phone both reach `transcribe` through the node; the built-in path sends to `127.0.0.1:<life.port>` with the sharing key (`:464`). |
| UC-009 | Confirmed | `setLanguage` persists without new work; provider saves go through `persist` then `begin` (`:426-454`). All saves are serialized (`:504-507`). |
| UC-010, UC-012 | Confirmed | The `model` form field is sent when set; the service's `error.message` is passed through unless it contains the key (`:292-296`). |
| UC-011 | Confirmed | No node change; 1.0.0 keeps dictating until the Update runs `install`. |
| UC-013 | Confirmed | `newKey` replaces `sharing.apiKey` and `begin` restarts the server with the new key. The R server compares keys with `hmac.compare_digest` before reading the body. |
| UC-014 | Confirmed | W `ExtensionsManager.vue`: the panel shows on `voice.dictatesOn(windowNode.entryId)`. `voiceInputStore.ts` `dictatesOn` compares with `computer.entryId`, which `computerDictationHome.ts` exposes. |
| UC-015 | Confirmed | R `transcription_service.py`: idle release after 30 minutes under the Condition; the next request reloads. The server keeps listening. |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, REQ-011, C-1 | User | node owner | send recordings to a chosen service | Voice Input page → `setProvider` | Normal | `endpoint()` → `persist` → `begin` → `check` | saved, checked, status by C-4 | requirements UC-001; C-1 | Supported Normal Scenario | Use |
| S-2 | UC-003/004, C-2, C-4 | User | node owner | transcribe on this computer, optionally shared | `setProvider(built-in)`, `setSharing` | Normal | `begin` → `prepare` → `startServer` → `ready-here` | Ready, addresses and key on request | UC-003/004 | Supported Normal Scenario | Use |
| S-3 | MP-001–004, AR-001 | User | node owner | Off / Remove / Update / switch while preparing | node `unload` → `stop` | Explicit Edge | `clearWork` aborts work, kills the prepare tree, joins `tasks` and `writes` | settles before the node's `fs.rm`/`install`; no stale start | design Walk rows; data-contract §in-flight | Supported Explicit Edge Scenario | Use |
| S-4 | MP-005/006, AR-003 | System | the server process | the server ends after `listening` | child `close` | Explicit Edge | `ended` → current handle check → one restart per 10 min, else `server-stopped` | C-4 row | design Walk; C-4 | Supported Explicit Edge Scenario | Use |
| S-5 | MP-007, AR-004 | Operational | the node restarted while preparing | a second bring-up | `prepare` under `prepare_guard.py` | Explicit Edge | OS lock; `waiting-for-lock`; stdin EOF stops children | waits, then repeats the steps | design Walk; R tests | Supported Explicit Edge Scenario | Use |
| S-6 | UC-006, C-7 | Operational | the owner updates 1.0.0 | carry-over | node Update → `install` | Normal | overlay → publish → cleanup → settings last | 1.0.0 dictates until the last step | C-7 | Supported Normal Scenario | Use |
| S-7 | UC-014, REQ-019 | User | the desktop owner | open another node's Extensions page | `ExtensionsManager.vue` | Normal | `dictatesOn(entryId)` | no microphone panel on a node that does not dictate | REQ-019 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The http-only-to-private rule resolves names only at save; a later DNS change is not rechecked | S-1, REQ-011 | DNS change after save | the saved URL can resolve to a public address later | `index.mjs:46-55`; design §Guidance "the URL rule resolves names only at save time" | Reject | — | Accepted residual of ARCH-REV-004, recorded in the design |
| C-02 | Link-local and IPv4-mapped IPv6 addresses are refused for http | S-1 | owner enters such an address | refused with the https message | `:36-40, :53` | Reject | — | Stricter than the rule on the safe side; the rule lists private ranges only |
| C-03 | A dictation in flight while the owner saves a provider, sharing or key change fails with the transcription client's "unreachable" or abort text, not a "settings changed" text | S-1/S-2 × UC-005 | a settings save during another device's dictation | `clearWork` aborts `work`; `send`'s fetch rejects → `unreachable` (`:287`) or `throwIfAborted` (`:465, :470`); status is untouched (`:474`) | `:345-354, :455-480` | Reject | — | Two individually supported actions; no requirement defines the concurrent workflow. The outcome AC-005 defines for an in-flight dictation (fails, nothing inserted) holds, and the status is protected; only the wording is generic. |
| C-04 | `ExtensionsManager.vue`'s note keeps the pre-existing `!windowNode.isEmbeddedWindow` condition beside the new `dictatesOn` | S-7 | — | same value on every supported window today | W diff; base condition | Reject | — | Pre-existing and not changed by this ticket; no behavior difference |
| C-05 | `index.mjs` has 500 non-empty lines (base 282) in one module | design Deliberate Deviations; X `DESIGN.md:38` | — | — | line count | Reject | — | At the limit, not over; one module per package is the recorded deviation, and its reason (the package format) holds |
| C-06 | `ExtensionCard.vue:196` has an `item.id === 'computer-engine'` check | design row "Must Not Contain `item.id` checks" | — | — | base has it | Reject | — | Pre-existing (808). `statusInPage` is a prop (`:178, :213`) passed by the manager, with no id check added |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table above; S-3 to S-5 traced: `clearWork` aborts work and stops `life`, joining `tasks`/`checking` (`:345-354`); `stop` awaits work and writes (`:412-415`); `startServer`'s signal is removed at `listening` (`:213`), so later aborts never end a listening server; stop is SIGTERM plus stdin end, then SIGKILL at 4 s (`:189-197`), inside the node's 5 s bound; prepare cancel is SIGTERM, then SIGKILL at 2 s; an end report acts only for the current handle and not on request (`:378-383`); Try again changes nothing unless the status is Not ready (`:440`) | — |
| Matches behavior-defining supplemental artifacts | 1 | Pass | C-4 states and messages in `state(...)` calls; `ready` covers `loading` so the microphone stays while the model loads and `transcribe` awaits `tasks` (`:308, :461`); C-5 View carries no key (`:416-419`); only `revealApiKey` returns one (`:508-511`); the page follows revision 3 (handoff IMP-07 screenshots) | — |
| Data contract followed | 2 | Pass | `settings.json` `{language, provider}` with `provider` `{kind:'built-in', sharing}` or `{kind:'endpoint', url, apiKey, model}` as C-1; `installation.json` as C-1b; C-2 lines parsed strictly (`:205-215`); C-3 multipart and status mapping (`:276-302`) against R `transcription_server.py` | — |
| Persisted-data transition | 2 | Pass | C-7 only in `install` (`:483-492`), with provider last; no old-shape read at request time; `start` loads settings as saved (`:406-408`) | — |
| Reusable owned structures | 2 | Pass | `state()` builds every C-4 status; `answer()` maps HTTP to status once | — |
| Shared-structure tightness | 2 | Pass | `sharing` merges port and key (UC-004 fix); no parallel flags | — |
| Data-flow spine preserved | 3 | Pass | DS-001–010 run through Settings → Server files → Server process → Transcription client → Provider; Carry-over only at Update; the web DS-009 runs through `dictatesOn` | — |
| Off-spine concern clarity | 3 | Pass | stderr request lines go to `ctx.log`; key-bearing lines are dropped (`:200-204`); the restart rule stays in Provider | — |
| Task design health preserved | 4 | Pass | the eight sections in the design's order (`:1, 31, 73, 138, 179, 223, 304, 482, 494`) | — |
| Ownership boundary | 4 | Pass | Provider alone owns `status`, `work`, `life` (C-4 single status source); the web reads readiness from the node and the dictation home owns `entryId`; `ExtensionsManager.vue` does not import `EMBEDDED_ENTRY_ID` | — |
| Existing capability reuse | 4 | Pass | speech backends moved, not rewritten (R `speech_backends.py` from v0.3.2 `voice_input_worker.py`); the web reuses the extensions store poll | — |
| Repeated coordination ownership | 4 | Pass | all saves go through one `serialize` chain (`:334-338, :504-507`) | — |
| No unjustified duplication | 4 | Pass | none found | — |
| Empty indirection | 4 | Pass | `TranscriptionService` holds the lock, the waiting rule and idle (an invariant); `dictatesOn` decides a fact | — |
| Authoritative Boundary Rule | 4 | Pass | the contract object calls Provider/Settings/Carry-over only (`:495-512`); Server process, Server files and Transcription client receive values and never read Settings or Provider | — |
| Dependency graph | 5 | Pass | **R, Python `ast` graph, base → head:** base `voice_input_worker → {faster_whisper, mlx_whisper}`; head `voice_input_worker → speech_backends, transcription_server`; `transcription_server → speech_backends, transcription_service`; `transcription_service → speech_backends`; speech libraries and numpy only in `speech_backends`. No back edge to `voice_input_worker`, no cycle; matches Dependency Rules rows 704–710. **W, TypeScript parser over the six changed files, base vs head:** the only new edge is `ExtensionsManager.vue → ~/stores/voiceInputStore` (row 711, Allowed); no `~/types/node` (row 712). **X:** `index.mjs` adds only `node:` built-ins (`dns/promises`, `net`, `os`, `readline`, `timers/promises`, `crypto.randomBytes`); the in-module section rules are checked by reading (rows 713–717) | — |
| Visible dependencies | 5 | Pass | `ctx` and values are passed to every section; the runtime passes backend and clock into `TranscriptionService`; module-level Provider state follows the part's life (design §collaborators) | — |
| Interface clarity | 6 | Pass | `setProvider` selects by `kind`; `setSharing {on}`; `newApiKey`; `revealApiKey`; `dictatesOn(entryId)` | — |
| Separation / file responsibility | 7 | Pass — deviation recorded, reason holds | one server module per package (design Deliberate Deviations; X `DESIGN.md:38`); R has four modules named by owner | — |
| File placement | 7 | Pass | R flat bundle folder; X `voice-input/{server,ui}`; W changes in their owners | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | `built-in`/`endpoint`, `sharing`, `life`/`work`, `dictatesOn`, `statusInPage` keep one meaning each | — |
| Patch-on-patch control | 9 | Pass | `4c984bb` reshapes the parent-EOF exit; `d143a2f` extends the echo check to every result field; neither wraps an earlier fix | — |
| Test scenarios and assertions | 11 | Pass | X test names map to the design's test row (in-flight rule, stale check, restart once, waiting-for-lock, carry-over across an interrupted overlay, stop before listening); R tests cover C-3, the key, limits, busy, the WAV check, stdin and idle with an injected clock; W specs assert AC-018 and AC-013 | — |
| Fixtures/helpers coherent | 11 | Pass | scripted runtime and endpoint in X; stand-in backend in R | — |
| No stale or compatibility-only tests | 11 | Pass | 1.0.0's worker and install tests replaced; `pack-and-catalog` fixture moved to C-6 | — |
| Test Plan: tests outside the picked groups | 11 | None | the four W specs are in `extensions`, which the plan picked (`node scripts/test-catalog/files.mjs extensions` lists all four); R and X: `N/A — no test catalog` | — |
| Test Plan: folder and name | 11 | Pass | no test moved or renamed; changes stay in existing files | — |
| Test Plan: catalog entries and check | 11 | Pass | no catalog change needed (no new folder or group) | — |
| API/E2E readiness | 11 | Pass | the handoff names the open checks: real Update, container (ASM-001/002), non-MLX/Windows, shared and third-party network paths, ASM-003; the opt-in real-release test still describes the published 1.0.0 and needs the new package fixture | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| X `voice-input/server/index.mjs` | 282 | 500 | Pass (at the limit) | delta 218 non-empty; rewrite by sections | eight sections by owner, in the design's order | right | deviation recorded, reason holds | none |
| X `voice-input/ui/settings.js` | 0 | 433 | Pass | new file; the page's script | one owner (the page) | right | — | none |
| X `voice-input/ui/index.html` | 129 | 189 | Pass | — | page markup | right | — | none |
| R `speech_backends.py` | 0 | ≈200 | Pass | moved from `voice_input_worker.py` | backends | right | — | none |
| R `transcription_server.py`, `transcription_service.py`, `prepare_guard.py`, `voice_input_worker.py` | — | each well under 200 | Pass | — | one owner each | right | — | none |
| W changed files | — | small deltas | Pass | — | — | — | — | none |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | no `provider`-missing reader; the carry-over is migration-owned (C-7). `serve` is the runtime's own unchanged command, per the design |
| No legacy old-behavior retention | Pass | 1.0.0's install-time download, temp-file transcription, stdin JSON client, `IDLE_STOP_MS` and old messages are removed (Removal Plan rows checked against `index.mjs`); the "about 2 GB" Remove text is replaced in both locales |
| Dead code removed (Principle 17) | Pass | none found in the touched files; `voice_input_worker.py` lost the moved backends (−203) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new provider model, the `serve-http` protocol and the carry-over.
- Files or areas: W `autobyteus-server-ts/docs/modules/extensions.md` (updated); X README and DESIGN (updated); R DESIGN, README and TESTING (updated); the privacy policy (REQ-017, coordinated by Delivery).

## Additional Material Premise Validation

None. The premises used are the design's MP-001 to MP-007 and AR-001/003/004, all `Confirmed` in the code (S-3 to S-5).

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10.0/10.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-004 (designer and implementer) are unchanged.

## Classification

N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (per `get_handoff_rules`), then an informational notice to `/implementation_engineer`.

## Checks Run By This Review

The handoff's Checks Run covered these suites. I reran the cheap ones once, at a low load (5–8), to confirm independently; the code had not changed since the handoff.

| Check | Command | Result |
| --- | --- | --- |
| X extension tests | `env -i PATH=… HOME=<temp> node --test tests/voice-input.test.mjs` | 16/16 pass |
| R Python tests | `env -i … python3 -m unittest discover -s tests -p 'test_*.py'` | 23 pass |
| W focused specs (Node 22; SDK contracts built temporarily, then removed) | `env -i PATH=<node22>… npx vitest run --maxWorkers=2` on ExtensionsManager, ExtensionCard, extensionsStore, phoneDictation, voiceInputStore specs | 5 files, 91/91 pass |
| R import graph | Python `ast` over `runtime/*.py`, base `da82b0a` vs HEAD | as in the Dependency graph row |
| W import graph | TypeScript `createSourceFile` over the six changed files, base vs HEAD | one new allowed edge |

A first W run under `env -i` picked Homebrew Node 25 and failed on `localStorage`. TESTING.md requires Node 22, and the rerun on Node 22 passed; this was my environment, not the code.

## Residual Risks

- Not exercised here; these are API/E2E's to prove:
  - the real 1.0.0 → 2.0.0 Update;
  - a container node reaching the Mac (ASM-001/002);
  - faster-whisper and Windows (the `msvcrt` lock loop);
  - shared-server traffic over a real LAN or Tailscale;
  - third-party endpoints.
- Design-accepted residuals: DNS is checked only at save, mode 0600 has no effect on win32, the Extensions page polls every 4 s, and older nodes show older texts.
- C-03, rejected above: if the Product Team later wants an "interrupted by a settings change" message, it is a new requirement, not a defect here.

## Latest Authoritative Result

- Review Decision: **Pass** (CRR-004, IR-003 copy re-review; CRR-003 for IR-002)
- Review Entry Point: Implementation Review (Targeted Delta Review)
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: 10.0/10; every category 10 (category 1 rescored after CR-853-01/02 were resolved; the others carried from CRR-001)
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - CR-853-01 is resolved in the source; its proof is API/E2E's Windows API-11, including an idle reload and the lifeline.
  - CR-853-02 is resolved, with real-bundle evidence (IMP-11).
  - CRR-002's Fail is superseded.
  - No releases authorized.
