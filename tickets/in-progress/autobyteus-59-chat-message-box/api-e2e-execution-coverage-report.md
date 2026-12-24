# API/E2E Execution Coverage Report: autobyteus-59, the application chat's message box

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/implementation_engineer`, ready for API/E2E (direct route); `/solution_designer`, rewritten history
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the plan: API-04 was first run with Playwright's emulated `deviceScaleFactor` and passed; that method does not round layout as a real scale does, so the case was rewritten to start Chrome with `--force-device-scale-factor` and the pass is withdrawn. PHONE-01, PHONE-02 and DESK-03 wait for a new `grow()`. I had read the handoff's Test Impact Plan before making the group pick.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-59-chat-message-box/tickets/in-progress/autobyteus-59-chat-message-box/evidence`

## The finding in short

At 100 % zoom on a screen with scale 1 the fix is correct everywhere I measured. **Under the desktop app's zoom, or on a scaled screen, the fixed box still shows a scrollbar while its text fits, at some steps even when empty.** This is the fault of the ticket (REQ-001, AC-001).

- Released desktop app, its own Ctrl+plus / Ctrl+minus: scrollbar at 76 % and 158 % in the empty box, and with typed lines at 83 %, 91 % and 110 %. 5 of 10 steps measured fresh are affected (the old SDK: 10 of 10, every state).
- Chrome at a real screen scale of 150, 175, 200 and 300 %, at 1280×850, 390×720 and 320×575: 18 of 30 runs of MB-06 have a scrollbar (for example 1280 wide, 150 %, 3 lines; 390 wide, 175 %, empty). Also at 110 % and 275 % in the wider sweep; none at 100, 125, 262.5 and 350 %.

**Cause.** `grow()` writes `scrollHeight + offsetHeight - clientHeight`: three whole numbers, each rounded on its own. When the real height is a fraction above that sum, the box is short by less than a pixel and a scrollbar appears. Example at 158 % zoom, empty: the box needs 44.445 px, `grow()` writes 44 (`DESK-02-desktop-zoom.txt`, `partsEmpty` in the script's output). At 175 % scale, `clientHeight` equals `scrollHeight` (43 and 43) while a 15 px scrollbar shows, so the whole-number properties cannot even detect it.

**What I tried over `grow()` in the running page (nothing committed to the product):**

| Sum or setting | Desktop zoom (70 states) | Real scale (140 states) | Heights at 100 % |
| --- | --- | --- | --- |
| current | 12 with a scrollbar | 16 | 44, 44, 66, 87 (AC-002) |
| round the real border width up | 1 | 8 | same |
| current + 1 px | 0 | 0 | 45, 45, 67, 88: breaks AC-002 |
| also `overflow-y: hidden` below 168 px | 0 | 0 | same; the design rejected it because of a panel that gets narrower without a new measurement |

With the last row patched into the source for one run, the whole probe passes, 61 of 61 (`API-04-real-screen-scale.txt`).

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Applicable` (the result is Fail)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | product source of `85ae6c2ea5` (= `6cbd4cec65`); old = SDK `src` of `3060fe3960` | Linux x64, Node v22.23.2 | Chrome 151 headless, scrollbars shown | 1280×850, 390×720, 320×575 |
| ENV-2 | same | same | built node, Nuxt dev server, Chrome 151 headless, fake microphone | 1440×900 |
| ENV-3 | same, built into a fixture application | same, private Xvnc | released AutoByteus 1.5.21-beta.2 AppImage (sha512 checked), isolated instance | window 1280×850, application page 957×822 |
| ENV-4 | same | same | Playwright 1.66.1: Firefox 162.0.1, WebKit 27.2 | emulated factors only |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001, 002 | SDK panel | IMP-01, IMP-02 | | `Pass` | | | Reused: source and probe files identical on `6cbd4cec65`. Scale 1 only |
| API-02 | UC-002; AC-003 | SDK tests, typechecks, gates | IMP-03 to IMP-06 | | `Pass` | | | Reused: identical files. IMP-06's two red suites are FU-001, FU-002 |
| API-03 | UC-001; REQ-001, 003 | SDK panel, three engines, emulated factors | `node zoom-sweep.mjs <engine>` | ENV-1, 4 | `Fail` | `API-03-zoom-engine-sweep.txt`, `API-03-*.mjs.txt` | `webkit 27.2 \| fix \| 1056 \| 24` | Chrome and Firefox 0 of 1056, but **emulated factors do not stand for zoom or screen scale** (API-04, DESK-02). The WebKit 1 px at 0.75 is the same cause |
| API-04 | UC-001; AC-001, REQ-001 | SDK panel at real screen scales | the message-box probe, MB-06 | ENV-1 | `Fail` | `API-04-real-screen-scale.txt`, `API-04-real-screen-scale.png`, `API-04-forced-*.mjs.txt` | `FIXED source: result: Fail; 61 cases, 18 fail; MB-06 18 of 30 fail` | MB-01 to MB-05 pass. Old source fails too; the patched control passes 61 of 61 |
| API-05 | UC-001 (dictates); AC-001, 002 | real application page, dictation | `test:e2e:application-voice-input … --released-sdk-ref=application-sdk-v0.5.0` | ENV-2 | `Pass` | `API-05-dictation-probe.txt`, `API-05-VI-16-*.png` | `16 cases ran, 16 pass`; VI-16 heights 44, 131, 44; old SDK: `the empty box is 90 px` | Scale 1. With the default ref VI-13 fails for a reason older than this ticket (FU-003) |
| API-06 | — | cheap gates at `dfb7a788d4` | catalog, licensing, hygiene, `check:module-cycles --ticket`, `check_secrets.sh` | ENV-1 | `Pass` | `API-06-gates.txt` | `secret gate: PASS`, `no new reciprocal folder pair` | |
| DESK-01 | UC-001, 002; AC-001 to 003 | released desktop app, application page | type with Shift+Enter, delete, paste to 12 lines, send, close and reopen with a draft; page with and without `border-box`; old SDK as control | ENV-3 | `Pass` | `DESK-01-desktop-journey.txt`, `DESK-01-old-and-fixed-composer.png`, `DESK-01-*.mjs.txt` | fixed `44/42/42/0`, old `44/42/44/15`; every AC-003 line `SAME` | 100 % zoom |
| DESK-02 | UC-001; REQ-001 | the desktop app's own zoom | Ctrl+minus ×1–4, Ctrl+plus ×1–5, reload, open, type | ENV-3 | `Fail` | `DESK-02-desktop-zoom.txt`, `DESK-02-zoom-composer.png`, `DESK-02-zoom-*.mjs.txt` | `zoom 0.761  opened:20 …`, `zoom 1.577  opened:10 …`; in the picture the fixed empty box at 76 % and 158 % has a scrollbar | |
| DESK-03 | (no use case); REQ-001 | narrower window with a draft | — | | `Next Round` | | | Waits for a new `grow()` |
| PHONE-01 | UC-001, 002; AC-001 to 003 | phone web app, Chrome | — | | `Next Round` | | | Waits for a new `grow()` |
| PHONE-02 | UC-001; AC-001 | phone web app, WebKit | — | | `Next Round` | | | Waits for a new `grow()` |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | holds at scale 1: API-01, API-05, DESK-01. Fails on scaled screens and under zoom: API-04, DESK-02 | `Not Proven` (fails) | |
| AC-002 | Yes | API-01, DESK-01 (scale 1) | `Proven` at scale 1 | |
| AC-003 | Yes | DESK-01, API-02 | `Proven` | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | API-04, DESK-02 | AC-001 fails | a fix |
| Changed-boundary execution directness | 75% | 95% | DESK-01, 02 | — | — |
| Cross-boundary integration realism and mock gap | 75% | 90% | real app page; conversation stood in | no live agent (send is unchanged) | — |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | released app; real scale by Chrome's switch | no physical HiDPI screen, macOS or Windows | the user's own screen |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 75% | delete, send, reopen | phone leave and return, narrower panel: next round | PHONE-01, DESK-03 |
| User-surface, browser, and desktop-shell confidence | 50% | 75% | DESK-01, 02 | phone web app not run | PHONE-01, 02 |
| Durable regression coverage quality and relevance | 90% | 95% | MB-06, VI-16, both shown to fail on the old SDK | zoom itself has no durable check (MB-06 covers the same rounding) | — |

- Overall post-repository confidence: 70%
- Overall final confidence: 81% (in the result: the fix does not meet REQ-001)
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `No` (AC-001)
- Any final applicable category below `90%`: `Yes`: requirement proof, edge cases, user surface
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: phone web app; a physical scaled screen

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Project Desktop Validation`, plus Chrome at real screen scales
- Gap addressed: the implementation's checks ran on a bare page at scale 1; the user sees the box in the desktop app
- Browser validation: done for the screen scales; the phone web app is left for the fixed code

## Desktop Application Validation

- Approach: released app, fixture application built with this commit's SDK and once with the old one
- Web-equivalent: DESK-01. Shell-specific: DESK-02 (the window's zoom)
- Effect on any already-running desktop application: `None` (isolated instance, own display, clean environment)
- Not directly proven: real screen scaling inside Electron (measured in Chrome, the same engine); macOS, Windows. On macOS scrollbars are usually overlaid, so the fault shows there mainly with a mouse or "always show scroll bars"

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`. No data is touched.

## Compatibility / Legacy Scope Check

- Backward compatibility introduced, tolerated or ambiguous in scope: `No`
- Compatibility-only or legacy behavior observed: `No`
- Durable coverage added for compatibility only: `No`
- Reroute classification: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` | `Updated`: MB-06, real screen scales. **Red on the current fix** | API-04 | |
| `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` | `Updated`: VI-16, box size after dictation | API-05 | |

- Attached for proportional test-code review: `Not Applicable` (failure-origin review)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Agent conversation | stood in by the fixture page | the box does not depend on a model | none for layout |
| Microphone and transcription | Chromium's fake device, stubbed node routes | as the existing probe | none for layout |
| Screen scaling | `--force-device-scale-factor` | no scaled physical screen | low: corroborated by real zoom in the released app |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated instance `iso-43953-0d33` | Yes | `isolated-app stop` | see revision record |
| Xvnc `:64` | Yes | stopped | see revision record |
| Playwright Firefox and WebKit, unpacked libraries, AppImage | Yes | deleted | see revision record |
| Untracked SDK `dist/` folders in the worktree (my build) | Yes | deleted | see revision record |
| Probe scripts and logs | Yes | kept in `scratch-59-api-e2e` for the rerun | kept |

## Preliminary Classification

- What each failing case held, delayed or scripted: nothing held or delayed. API-04 sets the screen scale with Chrome's switch and types lines; DESK-02 presses the app's zoom keys and types lines. Both are ordinary use of UC-001, as the reality checks say.
- `Design Impact` (recommended owner: Solution Designer). `grow()` does what the design prescribes (`scrollHeight + offsetHeight - clientHeight`). That sum of rounded numbers cannot be right at non-whole scales; the design's statement that it was right at 1.1 and 2 pixels per point does not hold (scrollbar at both); and the variant that works was rejected in the design. Which way to go is a design decision.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-001 (fails under zoom and screen scaling)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer
- Next recipient: `/code_reviewer` (failure-origin review)
- Notes: nothing was pushed or merged. The history now has API/E2E commits on top of `85ae6c2ea5`.
