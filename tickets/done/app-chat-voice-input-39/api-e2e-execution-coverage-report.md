# API/E2E Execution Coverage Report: autobyteus-39 (app chat voice)

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; `/code_reviewer`, implementation review Pass (CRR-004, on IR-003) after delivery DR-001. Round 1:
  CRR-002 on IR-002, SR-002
- Prior round reviewed: round 1 (`API-REV-001`, Pass, 95.3%)
- Base merged since the prior round: `Yes`, `origin/personal` `6303ae9239` in `0f4ddbb108`. The rerun plan is in the
  investigation's Round 2 section; it reran `API-R3` and takes `DEL-01` to `DEL-03` and `IMP-08-r3` for the rest.
- Deviations from the investigation's plan, and why: API-09 added (AC-013 had no case); API-08 not run (see its row). Both
  are recorded in the investigation's Changes To The Plan.
- Evidence folder (absolute path; the handoff message gives the commit that holds it):
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-39-app-chat-voice-input/tickets/in-progress/app-chat-voice-input-39/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `a33b82c655` | Linux x64 (Ubuntu host); build inside an `ubuntu:22.04` container | Fresh clone, Node 22.23.2, pnpm 10.28.2, Go 1.27.4 | Frozen-lockfile install, build-only trust |
| ENV-2 | `a33b82c655` + the probe edit | Linux x64 | Built node, Nuxt dev server, Google Chrome headless | Throwaway data root; fake capture device; dictation routes and conversations stood in |
| ENV-3 | `a33b82c655` | Linux x64 | Packaged desktop app (`linux-unpacked` from ENV-1) as an isolated instance, renderer sandbox on (`NoNewPrivs: 1`, `Seccomp: 2`), host page `file:///…/app.asar/…` | Owned Xvnc display (1600x1060 window), private PipeWire server with one virtual microphone, throwaway HOME and data root; Voice Input 2.0.2 installed from the signed public catalog with built-in `faster-whisper-small`; fake Codex CLI as the agent runtime; real Lead Radar `e395d8e` built with this SDK; the browser probe's page as a second application ("Configuration Probe") |
| ENV-5 | `7ea7ebb971` (merged tree; product and test sources as at `ff7a9bb2e5`) | Linux x64 | Node 22.23.2, clean environment, ticket worktree | For the base control, the one server test file of this ticket put back to `6303ae9239`, then restored |
| ENV-4 | `e19bc82c07` (base) | Linux x64 | Detached checkout in scratch, Google Chrome headless | Throwaway data root |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R1 | UC-001 to 009; AC-005, 009, 010, 011 | SDK packages | Reused `IMP-01` | | `Pass` | | | Ran at `583e0a3717`; no product file changed since |
| API-R2 | AC-005 to 010, 014 | Web and Electron specs | Reused `IMP-02` | | `Pass` | | | Same |
| API-R3 | project gates; AC-014 | Server architecture rules on the merged tree (server unit files: reused `IMP-03`) | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others --no-watch`; base control: `node-access-boundaries.test.ts` with `server` and `scripts` as at `6303ae9239` | ENV-5 | `Fail` (one test outside this change) | `API-R3-merged-architecture.log`, `API-R3-base-nas-guard.log` | `application-framework-boundaries.test.ts (26 tests)` passes; `Tests  1 failed \| 80 passed (81)`; both runs `[ 'NAS-86' ]` | `NAS-86` is named by no test on the base either; recorded there as FU-902-05 (ticket phone-account-switch-902), so no new row here. `NAS-83` to `89` are fixed by the base |
| API-R4 | AC-007, 012, 014 | Phone bundle, merged tree | Reused `IMP-08` round 3 (`MSP-39-1`, at `ff7a9bb2e5`) and delivery `DEL-03` (11 phone cases at `0f4ddbb108`), `DEL-02` | | `Pass` | | | Judged from `IMP-08-r3-phone-MSP-39-1.log` (`MSP-39-1 Pass`, 360 and 390 px `cancelCut=False`, three cancels within 90 ms) and its screenshot. `DEL-03`'s one failure was the old case opening a removed button, fixed at `ff7a9bb2e5` |
| API-R5 | project gates | Typecheck, guards, module cycles; fresh-clone web and server | Reused `IMP-10`, `IMP-04` | | `Pass` | | | Product code unchanged except the seven IR-002 files, covered by the rerun plan; the cheap gates ran again in API-07 |
| API-R6 | AC-011 | Lead Radar with its published SDK 0.5.0 | Reused `IMP-11` | | `Pass` | | | Published SDK unchanged |
| API-00 | release build | Fresh-start desktop build | `pnpm install --frozen-lockfile`; `prepare-build-trust.mjs build-only`; `pnpm build:electron:linux:x64` | ENV-1 | `Pass` | `API-00-desktop-build-excerpt.log` | `== done`, `AutoByteus_personal_linux-x64-1.5.20-beta.9.AppImage` | Linux x64 only |
| API-01 | UC-004; AC-005 (and VI-01 to VI-14: AC-001, 003 to 011) | Host, contract and chat panel in a browser | `pnpm -C autobyteus-web test:e2e:application-voice-input` | ENV-2 | `Pass` | `API-01-browser-probe.log`, `API-01-browser-probe-result.json` | `Pass VI-01` to `Pass VI-15`; `VI-06.whileTranscribing` has `boxInB` = `draft for B`, `boxInA` = `draft for A`; `"unexpectedBrowserErrors": []` | VI-06 extended this round |
| API-02 | UC-004; AC-006, REQ-008 | Late microphone stream after a cancel | New case VI-15 in the same probe; negative control with `await release()` removed from `stillWanted()` | ENV-2 | `Pass` | `API-01-browser-probe-result.json`, `API-02-negative-control.log` | Result `VI-15`: each of three cancel paths `tracksArrivedAfter` 1, `liveTracks` 0, `transcriptions` 0. Control: `Fail VI-15` while VI-01 to VI-09 pass | Product source restored after the control |
| API-03 | AC-001, 003 to 011 | Whole browser probe on the changed file | Same run as API-01 | ENV-2 | `Pass` | `API-01-browser-probe.log` | 15 `Pass` lines | |
| API-04 | UC-001, 002, 005; AC-001, 002, 005, 006, 007, 010 | Packaged desktop, real capture, real transcription, real Lead Radar | `journey-lr.mjs`: D-01 dictate; D-02 edit and Send; D-03 change search while recording and transcribing; D-04 Cancel, close chat, leave app; D-05 controls menu, Stop question, menu during transcription; D-06 silence; D-07 full screen | ENV-3 | `Pass` | `API-04-desktop-journey-result.json`, `API-04-desktop-journey.mjs`, `API-04-voice-input-test-real-transcript.png`, `API-04-D-01-recording-notice.png`, `API-04-D-01-words-in-box.png`, `API-04-D-02-sent.png`, `API-05-D-05-controls-menu.png`, `API-05-D-06-no-speech.png`, `API-05-D-07-full-screen.png`, `API-04-run1-result.json`, `API-04-run2-result.json` | `D-01` box `Note: Please summarize the meeting notes.`, `inChat` false; `D-02` one `commands/sendChatMessage` whose `text` is exactly the edited text; `D-04` release 45 to 231 ms measured at the audio server; `"browserErrors": []` | Two earlier runs failed on my script (see Temporary Methods); the third passed all seven |
| API-05 | UC-002, 006, 007; AC-003, 004 (no speech), 006, 007, 008, 009; QR-001 | Packaged desktop: refusals, isolation, activation rule, Voice Input off/on, logs | `refusals.mjs` (R-01 to R-08), `toggle.mjs`, byte search of all app files | ENV-3 | `Pass` | `API-05-desktop-refusals-result.json`, `API-05-desktop-refusals.mjs`, `API-05-R-01-probe-app-chat.png`, `API-05-R-05-configure-open.png`, `API-05-desktop-toggle-result.json`, `API-05-desktop-toggle.mjs`, `API-05-AC-003-settings-off.png`, `API-05-AC-003-voice-input-off.png`, `API-05-AC-003-voice-input-on-again.png`, `API-05-log-search.txt` | R-01 to R-08 all `Pass` (R-01 `"ownMicrophone": "SecurityError"`; R-02 `"mostStreams": 0`); toggle `"result": "Pass"`, `samePage` true in all four states; `TOTAL 15 hits, 0 that are not the text the journey sent`; `leftover recording files: 0` | The chat in the probe application shows "The conversation couldn't be loaded" because its conversation is a fixture address; its send is the fixture's own |
| API-06 | AC-014 | Outside-links probe at the base | `test:e2e:application-header-and-links --released-sdk-ref=application-sdk-v0.1.1` at `e19bc82c07` | ENV-4 | `Pass` (purpose met: base behaves the same) | `API-06-base-links-probe.log`, `API-06-base-links-result.json` | `the sandbox blocked the released-SDK link once: 2`, HL-01 to HL-15 recorded | The same closing-count failure as `IMP-06`, so it is older than this ticket (FU-004, out of scope) |
| API-07 | project gates | Changed test file and new evidence | `node --check`; `pnpm check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `git diff --check` | ENV-2 | `Pass` | `API-07-gates.log` | five `exit 0` | |
| API-08 | UC-008; AC-012 (addition) | Released Android app in an emulator | Not run | | `Not Tested` | | | Optional. No Android SDK here; native capture code is unchanged by this ticket; an emulator is not a real phone. AC-012's stated verification is API-R4 |
| API-09 | AC-013; REQ-012 | Documentation | Read the added docs | | `Pass` | `API-09-docs-excerpt.txt` | `#### Dictating a message`; "Your page does not get the microphone"; `**What an existing application needs**, Lead Radar for example` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-04 (D-01), API-01 (VI-02) | `Proven` | |
| AC-002 | Yes | API-04 (D-01, D-02) | `Proven` | |
| AC-003 | No | API-05 (toggle), API-01 (VI-04) | `Proven` | |
| AC-004 | No | API-01 (VI-05: denied, no speech, failure), API-04 (D-06, real silence) | `Proven` | |
| AC-005 | Yes | API-04 (D-03), API-01 (VI-06), API-R1 | `Proven` | |
| AC-006 | Yes | API-04 (D-04, D-05), API-01 (VI-07), API-02 (VI-15), API-R1, API-R2 | `Proven` | |
| AC-007 | Yes | API-04 (D-01, D-05, D-07), API-01 (VI-08, VI-11), API-R4 | `Proven` | |
| AC-008 | Yes | API-05 (R-02 to R-06), API-01 (VI-10), API-R2 | `Proven` | |
| AC-009 | Yes | API-05 (R-01, R-07), API-01 (VI-01, VI-03), API-R1 | `Proven` | |
| AC-010 | No | API-04 (D-03), API-01 (VI-06, VI-12), API-R1 | `Proven` | |
| AC-011 | Yes | API-01 (VI-13), API-R1, API-R6 | `Proven` | |
| AC-012 | No | API-R4 (production phone bundle with the recording shell, the stated verification) | `Proven` | A real phone is outside the criterion's verification; see residual risks |
| AC-013 | No | API-09 | `Proven` | |
| AC-014 | Yes | API-R2, API-R3, API-R4, API-06 with `IMP-06` | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | All 14 criteria: API-01, 02, 04, 05, 09, R1 to R6 | AC-012 rests on a recording shell, as it states | A real phone |
| Changed-boundary execution directness | 85% | 97% | The real chain page, host, voice store, node, extension in the packaged app (API-04, 05) | Window node change while dictating only in specs | none reachable by a user in a desktop app page |
| Cross-boundary integration realism and mock gap | 75% | 93% | Real transcription, real Lead Radar, real audio server (API-04, 05) | Microphone is virtual and the sentence synthesized; the phone's native recorder is stood in | A physical microphone and a real phone |
| Environment, configuration, identity, and fixture fidelity | 75% | 93% | Fresh-clone build, signed catalog extension, isolated instance (API-00, ENV-3) | Linux only; no macOS or Windows OS permission prompt | Packaged macOS and Windows runs |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | Cancel while opening with a negative control, discard paths, OS-level release, refusals, silence (API-02, 04, 05) | A microphone unplugged mid-recording was not driven here (capture path unchanged) | An unplug case on hardware |
| User-surface, browser, and desktop-shell confidence | 80% | 95% | Browser probe, packaged Linux app, phone bundle | Desktop shell proven on Linux only | Other operating systems |
| Durable regression coverage quality and relevance | 96% | 96% | VI-01 to VI-15, host and SDK specs; VI-15 fails on the broken code | The desktop journey is evidence, not a repository test | |

- Overall post-repository confidence: 85%
- Overall final confidence: 95.3% (round 2 keeps the scores: every place where the two sides meet was run on the merged tree)
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  1. No real phone. The phone layout and protocol are proven with a recording shell; the native capture code is unchanged.
  2. Packaged macOS and Windows apps were not run. No platform-specific code changed.
  3. The microphone was a virtual PipeWire device carrying synthesized speech.
  4. The browser probe and the desktop journeys were not repeated on the merged tree; the base changed nothing they
     exercise (investigation, Round 2).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Project Desktop Validation`
- Confidence gap or residual risk it addresses, and the expected gain: nobody had run the packaged app's `file:` window, its
  user-activation rule, its media permission or a real transcription. Gain: 85% to 95%.
- Browser validation needed, and why or why not: yes, the changed boundary is an iframe-to-host journey (API-01 to 03).

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: as planned (isolated instance over CDP, own display,
  own audio server).
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent API-01 to
  03; shell-specific API-04 and API-05 (`file:` host messaging, activation refusals, device choice, release of the capture
  stream at the audio server).
- Effect on any already-running desktop application: `None`. The user's app, display, sound server, data and node
  containers were not used.
- Behavior not directly proven and its confidence consequence: macOS and Windows shells (categories 4 and 6).

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: N/A
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: N/A
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: None

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (an older app working without a
  microphone is the normal additive behavior of the contract, not a second path)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs`, VI-06 | `Updated` | API-01 | |
| the same file, VI-15 (and header comments) | `Added` | API-02 | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime | Repository's fake Codex CLI | Dictation does not touch a model; no provider call is needed | None for dictation |
| Microphone and speaker | PipeWire virtual device; sentence synthesized with libespeak-ng | No unattended way to speak into hardware; the user's sound server was not used | Real room audio and device quirks untested |
| Capture device and dictation routes (browser probe) | Fake device, stood-in routes | Deterministic timing and failures | Closed by API-04 and 05 |
| Phone's native recorder | Recording shell fixture (API-R4) | No device | Real phone untested |
| Tavily key of Lead Radar | Made-up value | The search's result is irrelevant here; searches end "Failed" | None for dictation |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated desktop instance `iso-39793-9951`, Xvnc on `127.0.0.1:5999`, private PipeWire | `Yes` | Stopped | Ports released; no process of this run left |
| Scratch `/home/ryan-ai/hdd_drive/ab39-e2e` (clone, base checkout, app, data root, model, caches) | `Yes` | Deleted; `scripts/`, `logs/`, `audio/` and small fixtures kept (13 MB) | Done |
| `ubuntu:22.04` image pulled for the build | `Yes` | `docker rmi ubuntu:22.04` | Removed; other images and the user's containers untouched |
| Temporary break of `webAudioCapture.ts` (negative control) | `Yes` | `git checkout --` | Restored; no product file differs from HEAD |
| Python with `venv` for the test app only (the host's `python3` lacks `ensurepip`, so the extension showed "Model preparation failed") | `Yes` | A wrapper on the isolated app's PATH; deleted with the scratch | Host unchanged; FU-008 |
| Desktop journey runs 1 and 2 | `Yes` | Script corrected: run 1 had a 1200 px window where the chat panel covered the history list; run 2 typed before the chat had switched to the new search | Run 3 passed; runs 1 and 2 results kept |
| Refusal run 1 | `Yes` | R-01 expected `NotAllowedError`; the sandboxed frame answers `SecurityError` | Check corrected to "not allowed, sandbox unchanged" |

Observation, not reproduced: the first "Start Test" click in Settings right after selecting the microphone did not start a
recording; the second did. That screen is unchanged by this ticket, and every first dictation in the app chat started on
the first click.

## Latest Authoritative Result

- Result: `Pass` (round 2, merged tree)
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): N/A
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: nothing was pushed, merged, released or published. The hold on merging to `origin/personal` stands.
