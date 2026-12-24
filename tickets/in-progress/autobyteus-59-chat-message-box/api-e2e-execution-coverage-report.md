# API/E2E Execution Coverage Report: autobyteus-59, the application chat's message box

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; `/implementation_engineer`, IR-002 ready for API/E2E again (SR-002, after CRR-001 / CR-001; direct route)
- Prior round reviewed: round 1 (`API-REV-001`, `Fail`)
- Base merged since the prior round: `No`
- Deviations from the plan: the Firefox and WebKit sweeps were stopped and run again, because their first form read overflow only from whole-number sizes and SR-001 showed no fault. PHONE-01 gained two cases found on the way (a send refused while the user is away; the phone's largest text size). The group pick was not independent (I had read the Test Impact Plan).
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-59-chat-message-box/tickets/in-progress/autobyteus-59-chat-message-box/evidence` (round 2: the files named `*-R2-*`)

## The result in short

The fix by rows does what the three criteria ask, everywhere I ran it: the released desktop app at 100 % and at its ten zoom steps, the phone web app in Chrome and in Safari's engine, and 12,636 states at 27 real screen scales, with no scrollbar while the text fits. The round-1 failure is gone, and the same checks still catch it on SR-001.

Two things are outside the criteria, are the same on the base branch, and are follow-ups:

- **FU-005** (phone web app, Chrome): a send refused after the user has left the application comes back into a one-row box with a scrollbar until the next key.
- **FU-006** (Firefox): an application's own placeholder that is longer than the box draws a horizontal scrollbar in the empty box. The SDK's default placeholder does not.

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | product source of `fe159a9ddb` (head `fefad63c3e` changes tickets only); controls: SDK `src` of `6cbd4cec65` (SR-001) and `3060fe3960` (base) | Linux x64, Node v22.23.2 | Chrome 151 headless, scrollbars shown | 1280×850, 390×720, 320×575; real scales by `--force-device-scale-factor` |
| ENV-2 | same, built SDK | same | built node, Nuxt dev server, Chrome 151 headless, fake microphone | 1440×900 |
| ENV-3 | same, built into fixture applications | same, private Xvnc | released AutoByteus 1.5.21-beta.2 AppImage (sha512 checked), isolated instance | window 1280×850, application page 957×822 |
| ENV-4 | same | same | Playwright 1.66.1: WebKit 27.2 headless; Firefox 162.0.1 headed on the private Xvnc | WebKit: emulated scale; Firefox: real scale by `layout.css.devPixelsPerPx` |
| ENV-5 | same as ENV-3 | same | phone web app of ENV-3, paired through Phone Setup: Chrome headless at scale 2.625; WebKit with the iPhone 13 profile | 390×720 and 320×575 (page area 390×672, 320×527); WebKit 390×616 |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001, 002 | SDK panel | MB-01 to 05, 07, 08 of the message-box probe | ENV-1 | `Pass` | `API-04-R2-probe.txt` | `== fix: result: Pass; 97 cases, 0 fail` | SR-001: MB-07 fails; base: MB-01 to 04, 07 fail |
| API-02 | UC-002; AC-003 | SDK tests, typechecks, gates | IMP-03 to IMP-05 (SR-002) | — | `Pass` | `IMP-04-SR-002-sdk-release-verify-job.txt`, `IMP-05-SR-002-typechecks-and-gates.txt` | frontend SDK `# pass 78`, devkit `# pass 126` | Reused: code identical at head. `others` stands from IMP-06 (FU-001, FU-002 red on base) |
| API-03 | UC-001; REQ-001, 003 | Firefox and WebKit | `rows-engines.mjs`, `ff-placeholder.mjs` | ENV-4 | `Pass` | `API-03-R2-firefox-webkit.txt`, `API-03-R2-firefox-placeholder.png`, `API-03-R2-*.mjs.txt` | `webkit 27.2 … fix: 0 faults`; `firefox … fix: 84 faults {'long placeholder': 84}` | The 84 are one state, the same on base: FU-006. Round 1's 1 px in WebKit at 0.75 is gone |
| API-04 | UC-001; AC-001, REQ-001 | SDK panel at real scales | MB-06, now with a long wrapping text | ENV-1 | `Pass` | `API-04-R2-probe.txt` | `MB-06 Pass 54`; SR-001 `MB-06 Fail 26` | Failed in round 1 |
| API-05 | UC-001 (dictates); AC-001, 002 | real application page, dictation | `test:e2e:application-voice-input … --released-sdk-ref=application-sdk-v0.5.0` | ENV-2 | `Pass` | `API-05-R2-dictation-probe.txt`, `API-05-R2-VI-16-dictated.png` | `Pass VI-16 …`; 16 of 16; heights 44, 130.75, 44 | The default ref still fails at VI-13 on base (FU-003) |
| API-06 | — | cheap gates on the committed state | catalog, licensing, hygiene, `check:module-cycles --ticket`, `check_secrets.sh` | ENV-1 | `Pass` | `API-06-R2-gates.txt` | `secret gate: PASS`, `no new reciprocal folder pair` | |
| API-07 | UC-001; AC-001, 002 | SDK panel, 27 real scales, text shapes | `rows-sweep.mjs` | ENV-1 | `Pass` | `API-07-R2-real-scale-sweep.txt`, `API-07-R2-*.mjs.txt` | `fix: 12636 measurements, 0 faults` | SR-001 3991, base 12015 |
| DESK-01 | UC-001, 002; AC-001 to 003 | released desktop app, application page | real keys: empty, lines, a sentence word by word, Chinese and emoji, delete, 12 lines, a long draft, send, close and reopen; both page kinds | ENV-3 | `Pass` | `DESK-01-R2-desktop-journey.txt`, `DESK-01-R2-composer.png` | `words with a scrollbar while fitting: 0` (base: `29`); `AC-003 … Send differs in 0` | 100 % |
| DESK-02 | UC-001; REQ-001, AC-001 | the desktop app's own zoom | Ctrl+minus ×1–4, Ctrl+plus ×1–5; typed fresh, and zooming with a draft in the box | ENV-3 | `Pass` | `DESK-02-R2-desktop-zoom.txt`, `DESK-02-R2-zoom-composer.png` | every `fixed …` line ends `fault: none`; `sr001 out3 … fault: opened:20.37 …` | Failed in round 1 |
| DESK-03 | (no use case) | narrower window with a draft | — | — | `Not Tested` | — | — | Outside the ticket by SR-002 (FU-004) |
| PHONE-01 | UC-001, 002; AC-001 to 003 | phone web app, Chrome | as DESK-01, plus the sheet's handle, leaving the application and back, a refused send; 390 and 320 wide | ENV-5 | `Pass` | `PHONE-01-R2-phone-journey.txt`, `PHONE-01-R2-refused-while-away.txt`, `PHONE-01-R2-phone-composer.png` | `words with a scrollbar while fitting: 0` (base: `23`); `refused while away: back again` | The one sequence that leaves a scrollbar is the same on SR-001 and base: FU-005 |
| PHONE-02 | UC-001; AC-001 | phone web app, Safari's engine | the PHONE-01 journey | ENV-5 | `Pass` | `PHONE-02-R2-webkit-journey.txt`, `PHONE-02-R2-webkit-composer.png` | `p9-fixed: … 42 below the limit, 0 of them with overflow` (base: `21`) | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-04, API-07 (real scales 1.25 to 3 and below 1); DESK-02 (the app's zoom steps); DESK-01, API-05, PHONE-01, PHONE-02 (real application page) | `Proven` | |
| AC-002 | Yes | API-01 (heights, lines high, 12 lines, one line again); DESK-01, PHONE-01, PHONE-02 | `Proven` | |
| AC-003 | Yes | API-02 (SDK tests, `IMP-03-SR-002-pictures.png`); DESK-01 and PHONE-01 (Send where it is on the base) | `Proven` | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | every criterion on the surface it names | no physical scaled screen | the user's own screen |
| Changed-boundary execution directness | 90% | 100% | the panel in a real application page, desktop and phone | none | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | released app, real pairing, real node for dictation | the conversation is stood in; the box does not depend on a model | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | released app; real scales by the browser's own switch | no macOS, Windows or real iPhone | those devices |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | delete, send, refused send, close and reopen, leave and return, zoom with a draft, long draft | a width change with a draft is outside the ticket | — |
| User-surface, browser, and desktop-shell confidence | 50% | 95% | desktop journeys and zoom; phone in two engines | WebKit is the Linux build | a real phone |
| Durable regression coverage quality and relevance | 95% | 95% | MB-06 to 08 and VI-16, shown to fail on older source | the desktop zoom and the phone have no durable check of the box (MB-06 covers the same rounding) | — |

- Overall post-repository confidence: 81%
- Overall final confidence: 96%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: a physical scaled screen, macOS, Windows, a real iPhone

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Project Desktop Validation`, the phone web app, and Firefox and WebKit
- Gap addressed: the repository checks mount the panel on a bare page; users see it in an application page in AutoByteus
- Browser validation: done (PHONE-01, PHONE-02)

## Desktop Application Validation

- Approach: released app, three fixture applications built with this commit's SDK, SR-001's and the base's
- Web-equivalent: DESK-01. Shell-specific: DESK-02 (the window's zoom)
- Effect on any already-running desktop application: `None` (isolated instance, own display, clean environment). The test instance's Nodes page lists other nodes on the network; none was touched
- Phone access was turned on in the test instance only, for headless browsers on this computer; it went with the instance
- Not directly proven: a real screen scale inside Electron (measured in Chrome, the same engine); macOS, Windows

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
| `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` | `Updated` (`67dde9e8cc`): MB-06 also types a long wrapping text. Round 1's MB-06 (real scales) stays; IR-002 added MB-07, MB-08 and four scales | API-04 | |
| `TESTING.md` | `Updated` (`c9b982e88d`): Rule 16, a check that fits pixels runs at a real scale | — | |
| `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` | unchanged this round; VI-16 from round 1 | API-05 | |

- Attached for proportional test-code review: `Not Applicable` (direct low-risk route)

On the implementation's one looser check: MB-06 lets the frame's width come out 1 px short. In API-07 only scales below 1 gave such a frame, the sizes are far from the panel's 900 px breakpoint, and no MB-06 text is near a wrap. I accept it.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Agent conversation | stood in by the fixture page; a message starting `refuse` is refused after 6 s | the box does not depend on a model | none for layout |
| Microphone and transcription | Chromium's fake device, stubbed node routes | as the existing probe | none for layout |
| Screen scaling | `--force-device-scale-factor`; Firefox `devPixelsPerPx`; WebKit emulated | no scaled physical screen | low: the desktop app's real zoom agrees |
| Phone | headless Chrome at a forced scale; WebKit with an iPhone profile; the typed address was this computer's own | no phone here | real devices not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Isolated instance `iso-43329-ddfd` | Yes | `isolated-app stop` | see revision record |
| Xvnc `:64` | Yes | stopped | see revision record |
| AppImage, its unpacked copy, Playwright browsers, libraries, phone profiles, fixtures, source copies | Yes | deleted | see revision record |
| Untracked SDK `dist/` folders in the worktree (my build) | Yes | deleted | see revision record |
| Probe scripts and logs | Yes | kept in `scratch-59-api-e2e` | kept |

## Preliminary Classification

`N/A` — no failing case.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: none
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient: `/delivery_engineer`
- Notes: nothing was pushed or merged. The repository is public; the Project Task Manager has to clear any merge into `origin/personal`. No release or SDK publish. Applications already built keep the fault until an SDK release and their own rebuild. Follow-ups FU-005 and FU-006 are not urgent.
