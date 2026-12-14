# API/E2E Execution Coverage Report — autobyteus-830

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-004`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 4, `/implementation_engineer`: the ticket's second product round (IR-003, SR-005..SR-008): Lead
  Radar 1.2.2 `f7c4b15`, Proofline 0.3.1 `bed662f`. Earlier: round 3 (`/delivery_engineer`, phone e2e on the 1.2.1 release
  file), round 2 (`release-application-sdk.yml` run 49203775253), round 1 (IR-002)
- Prior round reviewed: 3 (`Pass`, 95.9%)
- Base merged since the prior round: `No` (round 4 starts from Lead Radar `3725266` and Proofline `4d543c3`, both still
  `origin/main`)
- Deviations from the investigation's plan: round 1: two test-harness fixes added (API-04), device probe page bundled with
  esbuild and a sixth state added (API-06/07). Round 4: API-17 delayed the scroll by 3 s, not 1 s
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-top-row/tickets/in-progress/autobyteus-830-chat-icon/evidence/api-e2e`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | AutoByteus `5a84ce2e6f` (my clone); Lead Radar `b3ac3bd` test files on `36404ac` product code | macOS 26.5.2 arm64 | Node 22.23.1; built server, SDK and mobile web; Studio `nuxt dev`; Playwright 1.58.2 headless Chromium; Lead Radar built on tarballs of the branch's SDK | Isolated node and `HOME`; scripted model; Tavily stub; viewport 1440×1100 (desktop), 390×844 touch (paired phone); locale en-US |
| ENV-2 | Lead Radar `b3ac3bd`, fresh clone | same | `npm ci` from the committed lockfile: published SDK 0.4.1 | `env -i`, no build output |
| ENV-3 | SDK from `5a84ce2e6f`, Lead Radar CSS `36404ac` | iPhone 17 simulator, iOS 26.1 | Safari 26.1 | 402×662, dpr 3 |
| ENV-4 | same as ENV-3 | Android 15 emulator (arm64) | Chrome 124.0.6367.219 | see the facts file |
| ENV-5 | AutoByteus `78c7186c83`, fresh clone (round 2) | macOS 26.5.2 arm64 | Node 22.23.1, npm 10.9.8, pnpm 10.28.2 (corepack shim) | Isolated `HOME`, `CI=true`, no `node_modules` or `dist` |
| ENV-6 | AutoByteus `8387649a94`, fresh clone (round 2) | same | same; pnpm 10.28.2 installed with npm for steps 6, 7 and API-11 | same |
| ENV-7 | AutoByteus `6ae9c73e53` (`v1.5.17-beta.1`), own clone; Lead Radar `1f3d0c3`, fresh clone (round 3) | macOS 26.5.2 arm64 | Node 22.23.1; built server and phone bundle; Playwright headless Chromium as the paired phone; published SDK 0.4.2; delivery's release file `d963f01e…` | `env -i`, scratch `HOME`, scripted model, Tavily stub, an empty stand-in for the Codex login file |
| ENV-8 | AutoByteus `6bcf695aef` (stable `v1.5.16`), own clone; Lead Radar `f7c4b15` + the test files of `93fdd25`, release file `f284e605…` (round 4) | macOS 26.5.2 arm64 | Node 22.23.1; built server and phone bundle; Studio `nuxt dev`; Playwright Chromium 145 as desktop and as paired phone; published SDK 0.4.2 | `env -i`, scratch `HOME`, scripted model, Tavily stub, a stand-in Codex login file; `API-15-22-environment.txt` |
| ENV-9 | Lead Radar as ENV-8; Proofline `bed662f` and `4d543c3` on the same node (round 4) | Android 15 emulator, my own AVD | Chrome 124, paired over the LAN address | headless; Proofline with a fake key and its saved examples |
| ENV-10 | Proofline `bed662f`, fresh clones (round 4) | Linux arm64 container `node:22-bookworm` | Node 22.23.5, npm 10.9.9, GNU tar 1.34, Debian Chromium 156 | `CI=true`; `gh` replaced by a recording stub; engine AppImage `1.5.16-beta.9` linux-arm64 |

Load was high throughout (14 to 280 on this machine); no wait was made for it.

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001..003, 005; AC-002..004 | SDK package, devkit, release gates | IMP-02, IMP-03, IMP-09 | — | Reused | implementation-handoff.md | — | SDK source unchanged since `716f3eb46c`; later commits change one devkit test (rerun, 116/116) and documents |
| API-02 | AC-005 | Lead Radar unit, typecheck, validate, package; repository gates | IMP-04, IMP-07, IMP-08 | — | Reused | implementation-handoff.md | — | Same commits |
| API-03 | AC-005 | Lead Radar as CI builds it | Fresh clone: `npm ci --include=dev`, typecheck, `npm test`, build, validate, `package:release`, `scripts/check_secrets.sh`, file-name checks, checksum | ENV-2 | Pass | `API-03-fresh-start.log` | `Tests  255 passed \| 42 skipped (297)`, `Package is valid`, `No secret-like value in 116 files.`, `lead-radar-1.2.1.tar.gz: OK` | Built on published 0.4.1, so this build still has the old worded button (see Residual Risks) |
| API-04 | UC-001..004, 006; AC-001..003, 005 | Studio web + real node, branch SDK | `npx vitest run tests/e2e/lead-radar.ui.e2e.test.ts --no-watch` (with `RUN_LEAD_RADAR_E2E=1`, `AUTOBYTEUS_SERVER_DIR`, `AUTOBYTEUS_WEB_DIR`), cold Vite cache | ENV-1 | Pass | `API-04-06-ui-final-9-of-9.log`; `API-04-UI-830-01-launcher-idle.png`, `-02-launcher-working.png`, `-03-launcher-new-reply.png`; `API-04-UI-789-01-02-chat-open.png`; earlier runs `API-04-01-…`; causes `API-04-02-…` to `API-04-05-…`, `API-04-diag-scripts.txt` | `Tests  9 passed (9)`; screenshots: round icon bottom right, white with spinner, dot on the top-right edge; title bar "Lead Radar" only | First run 6/9. See API-04 failures below |
| API-05 | UC-001, 004..006; AC-001, 004, 005 | Paired phone (mobile web) + real node | `npx vitest run tests/e2e/lead-radar.phone.e2e.test.ts --no-watch` | ENV-1 | Pass | `API-05-phone.log`; `API-05-PHONE-789-01-02-results.png`, `-03-sheet-half.png`, `-06-show-peek.png`, `-08-closed.png` | `"textWidth":160,"room":280,"scrollHeight":45`; `addedBox` y 119.6 below the title bar's bottom 103; screenshots: 52 px icon, no grey line, hint on one line | 1/1 |
| API-06 | UC-001, 002, 003, 005; AC-002..004 | iOS Safari (WebKit), built SDK panel with a scripted agent | Probe page, states closed, working, reply, open, long, overflow | ENV-3 | Pass | `API-06-ios-safari.log`, `API-06-facts.log`, `API-06-ios-<state>.png`, `API-06-07-probe-source.txt` | 52×52, `"radius":"50%"`, right/bottom 16, no words; white + spinner; dot; hint `textWidth 160 ≤ room 292`; overflow hint (516 px) shows "…" on one line | The probe page's title bar is a replica and proves nothing about UC-004. The first try failed in my probe page (bare imports), fixed by bundling |
| API-07 | UC-001, 002, 003, 005; AC-002..004 | Android Chrome, the same page | The same six states | ENV-4 | Pass | `API-07-android-chrome.log`, `API-07-facts.log`, `API-07-android-<state>.png`, `API-06-07-probe-source.txt` | 52×52, right 15.8, bottom 16.0, no words; white + spinner; dot; hint `textWidth 158 ≤ room 303`; overflow hint (503 px) stays one line, `scrollHeight 45` = `clientHeight 45` | For the overflowing hint Chrome 124 cuts the text without "…" (iOS draws it). The design accepts this (`design-spec.md`: "the ellipsis may not draw, which is acceptable") |
| API-08 | AC-005 (release) | The SDK release job from a fresh start | The `verify` job's steps in the workflow's order; then the two failing cases with only the recorded minimum put back | ENV-5 | Fail | `API-08-verify-job-at-78c7186c83.log`, `API-08-cause-probe.log` | `# pass 114`, `# fail 2`, `This devkit needs AutoByteus 1.5.17-beta.1 or later; … is 1.5.16`; probe `# pass 2` | The runner's failure, same counts and cases. Fixed by `aff2407224`; see Round 2 below |
| API-09 | AC-005 (release) | The durable check itself | Guard without the test fix on the pre-release tree (`pnpm -C autobyteus-application-devkit test`); a fixed `1.5.17` installation put into one spawned-CLI case of each file, with and without the guard | scratch clone | Pass | `API-09-guard-on-pre-release-tree.log`, `API-09-mutation-probes.log` | `needs AutoByteus 98.0.0 or later`, `# pass 115`, `# fail 2`; both CLI cases pass without the guard and fail with it; without the `NODE_OPTIONS` line the config one passes again | Temporary edits, not committed |
| API-10 | AC-005 (release) | The SDK release job on the fix | All seven steps of the `verify` job | ENV-6 | Pass | `API-10-verify-job-at-8387649a94.log`, `API-10-pnpm-corepack-shim.log` | `07-publish-dry-run exit=0`; `# pass 117`, `# fail 0`; four `+ @autobyteus/…@0.4.2` | Step 6 first stopped on this machine's corepack shim (`Cannot find module … pnpm/12.29.0/bin/pnpm.cjs`), reproduced with no repository; rerun with the runner's kind of pnpm. FU-004 |
| API-11 | AC-005 (release) | The next release's version step | `pnpm application-sdk:version 9.9.9`, build, four suites, release script test, `application-sdk:verify` | ENV-6 | Pass | `API-11-next-release-version-step.log` | `are at 9.9.9`; `# pass 15`, `48`, `117`, `13`; `versions are consistent` | Restored afterwards |
| API-12 | — | Repository gates | `python3 scripts/check_repository_artifact_hygiene.py`, `python3 scripts/check_licensing.py` in a clean checkout of the branch; the tag run's own gate, `application-sdk-release.mjs verify --tag application-sdk-v0.4.2`, on `d36326e3f7` | ENV-6 | Pass | `API-12-repository-gates.log`, `API-12-verify-tag.log` | exit 0 for all; `Application SDK versions are consistent.` | The workflow has no step for the first two; `TESTING.md` asks for them on a release. No tag was created |
| API-13 | AC-005 (release) | Paired phone + real node, delivery's release file | `npx vitest run tests/e2e/lead-radar.phone.e2e.test.ts --no-watch` at `1f3d0c3`: unchanged, then with only the search's last reply delayed 5 s | ENV-7 | Fail | `API-13-original-as-delivered.log`, `API-13-original-reply-delayed.log`, `API-13-environment-and-release-file.txt` | Unchanged: `1 passed`. Delayed: `+   "name": "Chat with the agent, new reply",`, `1 failed` | Delivery's failure, forced; the unchanged run passing shows the timing dependence. Fixed by `3725266`; see Round 3 below |
| API-14 | AC-001, AC-002, AC-005 | Paired phone + real node, delivery's release file | The phone suite with the fix, three runs in sequence | ENV-7 | Pass | `API-14-fixed-run1.log`, `-run2.log`, `-run3.log`, `API-14-phone-results-dot.png`, `API-14-phone-closed-idle.png` | `Tests  1 passed (1)` three times (load 44 to 52); screenshots: dot after the search, none after reading | The tested file is byte-identical to the committed one |

### Round 4 cases: no own top row

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-15 | AC-005 | Lead Radar CI steps | Reused IMP-11 (`check.yml` steps, fresh clone of `f7c4b15`); rerun `npm run typecheck` and `npm test` with my two test files | ENV-8 | Reused + Pass | `API-15-typecheck-unit.log`; IMP-11 | `Tests  254 passed \| 42 skipped (296)`, `# exit: 0` | `93fdd25` changes only the two gated e2e files |
| API-16 | AC-009; Proofline `TESTING.md` Fresh-Start Build | Proofline CI job and release job | Each run block of `ci.yml` and `release.yml`, `bash -e`, from fresh clones | ENV-10 | Pass | `API-16-proofline-linux.log`, `API-16-job-scripts.txt` | `# pass 123`, `# fail 0`, `# skipped 0` (the 5 GNU tar tests skipped on macOS ran); `no secret values found`; `Package is valid`; wrong tag `exit 1 (expected 1)`; stray file `exit 1 (expected 1)`; `proofline-0.3.1.tar.gz: OK`; `# status 0` | linux-arm64 engine, the runner uses linux-x64. My first try ran the blocks with `pipefail`, which the runner does not set, and the packaging block ended 141; the whole job was rerun |
| API-17 | AC-008 (UC-009) | Paired phone e2e, the "Show" assertion | Phone suite with `scrollIntoView` starting 3 s late (temporary line, scratch only): test as delivered, then fixed | ENV-8 | Pass | `API-17-delivered-test-late-scroll.log`, `API-17-fixed-test-late-scroll.log` | Delivered test: `expected 2259 to be 16`, `1 failed`. Fixed: `"leadTop":15.640625`, `1 passed` | The delivered wait ("two equal reads") was met before the scroll began. Test code only; fixed in `93fdd25` |
| API-18 | AC-005, AC-008 (UC-007, UC-009) | Studio web and paired phone, release file | Both gated suites, with the fixed wait and the added desktop assertion | ENV-8 | Pass | `API-18-phone.log`, `API-18-ui.log`, `API-18-run-scripts.txt`, `API-18-phone-results.png`, `API-18-phone-show.png`, `API-18-desktop-show.png` | phone `Tests  1 passed (1)`, `"leadTop":15.640625`; ui `Tests  9 passed (9)`; phone results: AutoByteus's "Applications" bar, then the hero; both show pictures: the lead's card starts just under the top edge | The tested files are byte-identical to `93fdd25` |
| API-19 | AC-008 (the durable checks) | The two assertions | Phone and ui suites on a 72 px `scroll-margin-top` build; ui suite on the published 1.2.1 release file | ENV-8 | Pass | `API-19-mutant-72px-phone.log`, `API-19-mutant-72px-ui.log`, `API-19-published-121-ui.log` | Expected failures: `Received:` `71.640625` and `71.5625`; on 1.2.1 `nothing above the hero: expected 55 to be +0`; 8 other ui cases pass each time | Mutants only; nothing committed |
| API-20 | AC-008 (UC-007, UC-009) | Desktop beside the navigation (1440×900), 900×700, 720×600, Full screen, phone 360×640 | Real click or tap on the chat note's "Show", for a new lead and a new draft; top of the page on each | ENV-8 | Pass | `API-20-show.log`, `API-20-fullscreen-show.png`, `API-20-phone360-show.png`, `API-20-esc-note-emulated.png`, `API-20-22-probe-source.txt` | `RESULT PASS`; `"topRow":0`, `"heroTop":0`, `"hostElementsOverTop":[]`; leads `top` 15.66 to 16.34 px, `"uncovered":true`; drafts land as high as the page can scroll | The Esc note picture is **emulated markup**, not the desktop app: it covers 25 px of the headline for 3 s. See Residual Risks |
| API-21 | AC-008 | Android Chrome, paired phone page | The same, by real tap | ENV-9 | Pass | `API-21-android.log`, `API-21-android-show.png` | `"android":"15"`, `RESULT PASS`; `android sheet-lead Show` `top` 16.1; `android sheet-draft Show` 401.89 of 402.18 | The log's desktop and phone lines repeat API-20 |
| API-22 | AC-009 (UC-008) | Proofline 0.3.0 and 0.3.1 on one node: desktop, Full screen, 390×844, Android | Start page, saved KRAS dossier, "How we measure", "← Back to the app", by real click or tap; row height, headline, first content, overlap, sideways scroll | ENV-9 (desktop, Full screen, phone in Chromium as ENV-8) | Pass | `API-22-proofline.log`, `API-22-030-desktop-start.png`, `API-22-031-desktop-start.png`, `API-22-030-phone-start.png`, `API-22-031-phone-start.png`, `API-22-031-android-start.png`, `API-22-031-phone-dossier.png`, `API-22-first-probe.log` | `RESULT PASS`; row 60.8→48.8 (desktop, Full screen), 52.8→44.8 (phone, Android); headline 116.8→72.8 and 108.8→56.8; `moved` lines: 44 and 52 px higher | `API-22-first-probe.log` has 13 `FAIL` lines from **my probe's** measurement (it counted a fixed or invisible element as the first content); screenshots showed no overlap; probe corrected and the whole case rerun |

### Round 2: the SDK 0.4.2 dry run failure

- **Failing case (`Fail`, API-08; AC-005 on the release commit):** expected the four SDK suites to pass in the release
  job; observed devkit 114 of 116: `openConfigureEngine: the capability is known first…` and `validate runs the engine
  check in a separate process…`, publish skipped.
- **Cause:** both built a fake installation at a fixed `1.5.16` and met the devkit's recorded minimum. The release step
  `pnpm application-sdk:version 0.4.2` raised that minimum from `1.5.16-beta.9` to `1.5.17-beta.1`. Test code only; no
  product defect. Classification: `Local Fix`, API/E2E-owned.
- **Why it got this far:** every earlier run of the suites, round 1's reused checks included, was on commits with the old
  minimum; only the release step rewrites it.
- **Fix (`aff2407224`):** the two cases use the helper's default installation version. **Durable check:** the devkit's
  `test` script runs with the recorded minimum replaced by `98.0.0`, also in spawned CLIs, so such a test fails when it
  is written. `TESTING.md` rule 15 (`8387649a94`) states the general rule.
- **Result:** API-10 green on the fix.

### Round 3: the phone e2e on the release file

- **Failing case (`Fail`, API-13; AC-005):** PHONE-789-01 expected the idle button ("Chat with the agent") after the search;
  observed "Chat with the agent, new reply", name and tooltip; the other six facts as expected.
- **Cause:** the case asserted a state that depends on whether the panel was connected to the search's run before its turn
  ended. Connected: the dot (correct product behaviour, the reply is unread). Not connected: no dot (FU-002). Test code only.
  Classification: `Local Fix`, API/E2E-owned; no product finding. The assertion was mine from round 1, where I had found
  this cause in the UI suite and not applied it here.
- **Fix (Lead Radar `3725266`):** the search's last reply is held until the panel received the node's `READY` frame, so the
  dot is certain and asserted exactly; the idle button is asserted after the replies were read.
- **Release file:** unchanged. Only `tests/e2e/lead-radar.phone.e2e.test.ts` differs from `1f3d0c3`.

### API-04 failures met and their causes

Each cause was reproduced or measured before the fix; none was product behavior this ticket changes.

| Failure | Cause (how established) | Fix |
| --- | --- | --- |
| UI-80-02: `/chat` never opened; API-36: a 504 `Outdated Optimize Dep` | A cold `nuxt dev` optimizes markdown-it, dompurify and katex when the run view is first asked for and drops that navigation. Cold cache: fails, four 504s at the click; warm: passes, no 5xx (`API-04-02`) | Harness warm-up of `/chat` (`support/studio-web.ts`), baseline fix `afed92f` |
| UI-789-01, my new assertion: no button named exactly "Chat with the agent", then no dot | The dot after the instant scripted search depends on timing: the chat's event connection is opened after the turn has ended and is refused (`RUNTIME_NOT_ACTIVE`), so no turn event arrives (`API-04-03`) | Assert the idle state after one opening, in `b3ac3bd`. Pre-existing trigger: FU-002 |
| UI-789-01, my new assertion: the button's colour never returned to idle | Chromium keeps `:hover` on a button that was clicked, hidden while the chat was open and shown again; title bar and button report `:hover` together (`API-04-04`) | Assert that the white working look is gone, not the exact shade, in `b3ac3bd`. Hiding the button while the chat is open is older than this ticket; only the shade differs |
| API-36 once: `Failed to fetch applications` | Studio's store logs this when a navigation aborts its in-flight list; the failing run had stopped UI-789-01 midway. Probe: 6 of 6 aborted fetches log the line (`API-04-05`) | Listed as outside the application, transport failure only (HTTP errors still fail), baseline fix `afed92f` |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 round icon button, title bar without the grey line, tap opens (desktop and phone). Round 2 removes Lead Radar's title bar (REQ-007, AC-008) | Yes | API-04, API-05; the button on 1.2.2: API-18 | Proven | — |
| AC-002 names in three states, no visible text | Yes | API-04, API-01, API-06, API-07; new reply and idle on the phone: API-14 | Proven | — |
| AC-003 spinner while working, icon returns | Yes | API-04, API-01, API-06, API-07 | Proven | — |
| AC-004 hint whole on one line on a phone; long hint stays one line | Yes | API-05, API-06, API-07, API-01 | Proven | — |
| AC-005 Lead Radar unit, ui e2e, phone e2e pass; SDK tests pass | Yes | API-01, API-02, API-03, API-04, API-05; SDK tests on the release commit plus fix: API-08 (fail), API-10; phone e2e on the release file: API-13 (fail), API-14; ui e2e there: delivery's 9/9, reused; on 1.2.2: API-15, API-18 | Proven | — |
| AC-008 Lead Radar 1.2.2: no own top row on desktop, Full screen and phone; hero first; nothing of AutoByteus covers it; a jumped-to lead lands with its top visible | Yes | API-18, API-20, API-21; regression caught: API-19 | Proven | The desktop app's 3 s Esc note was not run in the app (emulated, API-20): a transient notice, stated for the founder |
| AC-009 Proofline 0.3.1: top row there and tighter; headline clearly higher than 0.3.0; "How we measure" and "← Back to the app" work | Yes | API-22 (on a node), API-16; before-and-after also IMP-15 | Proven | — |
| AC-010 releases, fresh install and update keep data | Yes | — | Not Proven (delivery's; waits for the founder's word, DEC-007) | Outside API/E2E |

## Validation Confidence Scorecard

Post-repository = after API-01..05 (Chromium only). Final = after the two device probes.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 98% | API-04, API-05, API-06, API-07 | Negligible | — |
| Changed-boundary execution directness | 96% | 96% | Branch SDK built into the app, real browsers | Lead Radar with the *published* 0.4.2 does not exist yet | The release build |
| Cross-boundary integration realism and mock gap | 95% | 95% | Real node, real Studio web and phone bundle | Model scripted and Tavily stubbed; the change does not reach them | — |
| Environment, configuration, identity, and fixture fidelity | 88% | 95% | ENV-1, ENV-3, ENV-4 | No physical phone; desktop app shell not run (no Electron change) | The founder's phone after release |
| Failure, edge-case, lifecycle, and recovery evidence | 93% | 95% | Working, Stop, failed turns, refused attach, overflowing hint, Escape and focus | A dropped connection's missing dot is read, not run (FU-002, older behavior) | — |
| User-surface, browser, and desktop-shell confidence | 88% | 96% | Desktop web, paired phone, iOS Safari, Android Chrome | Emulated devices | A physical phone |
| Durable regression coverage quality and relevance | 95% | 95% | New assertions in both suites; warm-up makes a fresh checkout pass | The suites are gated (not in CI) and need SDK ≥ 0.4.2 | — |

- Overall post-repository confidence: 93%
- Overall final confidence: 95.7% (98, 96, 95, 95, 95, 96, 95)
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: see Latest Authoritative Result.

### Round 2 (the release failure)

| Confidence Category | Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 98% | API-08, API-10 | The GitHub run itself | Delivery's dry run |
| Changed-boundary execution directness | 98% | The changed tests run in the release job's own command | — | — |
| Cross-boundary integration realism and mock gap | 95% | All seven job steps, real npm, packed tarballs installed with npm and pnpm 10, 11, 12 | Fake installation in the devkit suites, as before | — |
| Environment, configuration, identity, and fixture fidelity | 92% | Fresh clone, isolated `HOME`, the job's order and tool versions | macOS, not `ubuntu-latest` | Delivery's dry run |
| Failure, edge-case, lifecycle, and recovery evidence | 97% | API-09 mutations; API-11 next version step | — | — |
| User-surface, browser, and desktop-shell confidence | N/A | No user surface changes in round 2 | — | — |
| Durable regression coverage quality and relevance | 95% | The guard proven by mutation, and proves itself active | It covers the recorded minimum; another value a release rewrites would need its own (rule 15) | — |

- Round 2 confidence: 95.8% (98, 98, 95, 92, 97, 95), simple average. No category below 90%.
- Broader validation for round 2: `Not Required`. The changed boundary is the test suite and the release job's steps,
  run directly from a fresh start; the one gap, the Linux runner, is closed only by delivery's dry run on the branch.

### Round 3 (the phone e2e)

| Confidence Category | Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 98% | API-14; delivery's UI 9/9 on the same file | Negligible | — |
| Changed-boundary execution directness | 97% | Delivery's release bytes on the released node and phone bundle | — | — |
| Cross-boundary integration realism and mock gap | 95% | Real node, real pairing, real panel connection | Scripted model, Tavily stub | — |
| Environment, configuration, identity, and fixture fidelity | 95% | Own build of the released tag, published SDK 0.4.2 | An emulated phone, a stand-in Codex file | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | API-13 forces the failing timing | A slow connection is covered by the order in the code (the reply is released only after `READY`), not by a probe | — |
| User-surface, browser, and desktop-shell confidence | 95% | The paired phone journey with screenshots | Chromium, not a physical phone | — |
| Durable regression coverage quality and relevance | 96% | Exact assertions in both states, ordered by a causal signal | The suite is gated, not in CI | — |

- Round 3 confidence: 95.9% (98, 97, 95, 95, 95, 95, 96), simple average. No category below 90%.
- Broader validation for round 3: `Not Required` beyond API-14, which is itself the real surface.

### Round 4 (no own top row)

Post-repository = after API-15..19. Final = after the probes on the node (API-20..22).

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 98% | API-18, API-20..22 on every surface AC-008 and AC-009 name | The desktop app itself | — |
| Changed-boundary execution directness | 90% | 97% | A release file built from the commit and both Proofline packages on a stable node | Not the published release files (none exist yet) | AC-010 |
| Cross-boundary integration realism and mock gap | 90% | 95% | Real node, pairing, Studio web and phone bundle, real chat notes | Scripted model, Tavily stub, Proofline's saved examples; no live search | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | Stable `v1.5.16` from its tag, Android emulator, Linux runner steps | No real phone, no iOS, linux-arm64 not x64 | Delivery's pipeline |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | Late scroll forced (API-17), mutants, 720×600 and 360×640, pages too short to scroll a draft to the top | — | — |
| User-surface, browser, and desktop-shell confidence | 80% | 95% | Desktop web, Full screen, 390×844, 360×640, Android Chrome, screenshots | Desktop app not run; its Esc note emulated | The founder's desktop app |
| Durable regression coverage quality and relevance | 95% | 95% | Exact "Show" positions in both suites, proven to fail on the old margin and page | Suites are gated (not in CI); Full screen, narrow and draft positions are probe-only | — |

- Round 4 post-repository confidence: 89.3% (85, 90, 90, 90, 95, 80, 95)
- Round 4 final confidence: 95.7% (98, 97, 95, 95, 95, 95, 95), simple average. No category below 90%.
- Every critical acceptance criterion directly proven: `Yes` (AC-010 is delivery's)
- Broader validation for round 4: `Required`, done. Gap: the suites covered one desktop window and one phone size, only a
  lead, not Full screen or an Android browser, and not Proofline on a node. Mode: `Other` (temporary browser and Android
  probes on my own node).

## Broader Validation Decision

Round 1 (rounds 2 to 4 state their own above).

- Decision: `Required`
- Execution mode: `Other` (iOS Simulator Safari, Android emulator Chrome)
- Gap addressed: after the repository suites only Chromium had rendered the button and the hint; the founder's phone is
  Android, and the designer left WebKit open (investigation notes U-1). Shape, placement and hint clipping are
  engine-dependent.
- Browser validation: done (API-04, API-05).

## Desktop Application Validation

No Electron code changed; the page's web behavior is proven in API-04 and, for round 4, in API-18 and API-20..22. No
desktop instance was started; no running application or its data was touched. The one shell-only element over these pages
is the desktop app's 3 s "Press Esc to exit full screen" note (`ApplicationFullScreenEscNote.vue`): its place was
measured with its markup emulated in the browser (API-20), not in the app.

## Persisted-Data Transition Checks

`Not Affected`: no stored data changes.

## Compatibility / Legacy Scope Check

- Backward compatibility introduced or tolerated in scope: `No`
- Compatibility or legacy behavior observed: `No`
- Coverage added for compatibility only: `No`

## Durable Coverage Changed In The Codebase

- Added, updated or removed this round: `Yes` (updated), Lead Radar branch `codex/autobyteus-830-chat-icon`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `tests/e2e/lead-radar.ui.e2e.test.ts` (UI-789-01) | Updated, `b3ac3bd` | API-04 | Button facts in three states, title bar, hint, keyboard |
| `tests/e2e/lead-radar.phone.e2e.test.ts` (PHONE-789-01) | Updated, `b3ac3bd` | API-05 | 52 px button, title bar, hint on one line, Show clears the bar |
| `tests/e2e/support/studio-web.ts`, `lead-radar.ui.e2e.test.ts` (set-up, API-36) | Updated, `afed92f` (baseline fix) | API-04 | Warm-up; the aborted application-list fetch |

- Round 2, AutoByteus branch `codex/autobyteus-830-sdk-0.4.2-test-fix` (`aff2407224`; guideline `8387649a94`):

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-application-devkit/tests/application-config-engine.test.mjs` | Updated: default installation version; `NODE_OPTIONS` passed to its CLI | API-09, API-10 | |
| `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs` | Updated: default installation version; the format case moved out | API-10 | |
| `autobyteus-application-devkit/tests/minimum-autobyteus-version.test.mjs` | Added: recorded minimum's format; the guard is in effect | API-09, API-10 | |
| `autobyteus-application-devkit/tests/helpers/raised-minimum.mjs`, `raised-minimum-hooks.mjs` | Added: the guard | API-09 | |
| `autobyteus-application-devkit/package.json` (`test`) | Updated: `--import` the guard, run the new file | API-10 | |
| `TESTING.md` | Rule 15 | — | |

- Round 3, Lead Radar branch `codex/autobyteus-830-chat-icon` (`3725266`):

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `tests/e2e/lead-radar.phone.e2e.test.ts` (PHONE-789-01) | Updated: reply held until the panel is live; dot and idle asserted | API-14 | |

- Round 4, Lead Radar branch `codex/autobyteus-830-top-row` (`93fdd25`, on `f7c4b15`):

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `tests/e2e/lead-radar.phone.e2e.test.ts` (PHONE-789-01) | Updated: "Show" waits for where the lead comes to rest (poll), not for a still page | API-17, API-18, API-19 | The earlier wait could be met before the scroll started |
| `tests/e2e/lead-radar.ui.e2e.test.ts` (UI-789-01) | Updated: added the desktop "Show" position, 16 px below the top edge | API-18, API-19 | It asserted the highlight only |

- Proofline: no test changed by me (`bed662f` as delivered).
- Attached for proportional test-code review: `Not Applicable` (direct route)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | Scripted model (suites); scripted agent client (probes) | The change does not reach model behavior | None for this change |
| Tavily | Stub server, synthetic key | No real key; unchanged behavior | None |
| Phones | Simulator, emulator | No physical device attached | Fonts and hardware safe area are the simulated ones |
| Proofline's model and key (round 4) | Fake key, saved examples | The real Nebius key is never held; no backend change | No live dossier run |
| GitHub `gh` (round 4, API-16) | Recording stub | Nothing may be published | The real publish step is unrun |
| Desktop app's Esc note (round 4) | Its markup emulated in the browser | The app was not built or run | Position from the component's classes, not from the app |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/a830e` (clones, builds, scratch copy, probe page, logs) | Yes | Deleted after evidence was committed | Done (folder gone) |
| iOS simulator `a830-probe` | Yes | Shut down and deleted | Done |
| Android AVD `a830` (inside the scratch folder), emulator-5580 | Yes | Emulator stopped; deleted with the scratch folder | Done (no device listed) |
| Probe server on 127.0.0.1:48830, background tasks | Yes | Stopped | Done (no process or listening port left) |
| Temporary diagnostics (scratch copy only) | Yes | Never committed; scripts kept in `API-04-diag-scripts.txt` | Done |
| Round 2: `/private/tmp/ab830sdk.f8IrmW` (two clones, scratch `HOME`, job script, logs) | Yes | Deleted after evidence was committed | Done (folder gone; no process left; the temporary folders my failing runs left, removed by name) |
| Round 2: worktree `autobyteus-830-sdk-fix`, branch `codex/autobyteus-830-sdk-0.4.2-test-fix` | Yes | Kept: delivery takes the commits from it | Kept |
| Round 3: `/private/tmp/ab830r3.0dFsxe` (own AutoByteus and Lead Radar clones, scratch `HOME`, scripts, the published 1.2.0 file) | Yes | Deleted after evidence was committed | Done (folder gone; no process left) |
| Round 3: branch `codex/autobyteus-830-api-e2e-round3` (in the worktree above) | Yes | Kept: holds the round's documents | Kept |
| Round 4: `/private/tmp/ab830r4.Y7uC4A` (AutoByteus, Lead Radar and Proofline clones, scratch `HOME`, engine AppImage, scripts, screenshots, logs) | Yes | Deleted after evidence was committed | Done (folder gone, 14 GB freed) |
| Round 4: Android AVD `ab830r4` (inside that folder), emulator-5580 | Yes | Emulator stopped; deleted with the folder | Done (no device listed) |
| Round 4: container `ab830r4-proofline`, background tasks | Yes | Run with `--rm`; tasks ended | Done (no container or process of mine) |
| Round 4: adb server (running since 2026-12-13) | No | Left as it is | Untouched |

## Latest Authoritative Result

- Result: `Pass` (round 4), confidence 95.7%
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-010 (delivery's, on the founder's
  word)
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Round 4: Lead Radar `93fdd25` (my test-only commit on `f7c4b15`; the package is unchanged by it), Proofline `bed662f`,
  both on branch `codex/autobyteus-830-top-row`, not pushed, nothing published. Test-review decision:
  `Not Required — direct low-risk route`.
- Rounds 2 and 3: resolved and released (`API-REV-002`, `API-REV-003`).
- For the founder, via the Solution Designer (DEC-007), before he decides on the release:
  1. Lead Radar's name is no longer at the top of the page on the phone or in Full screen (beside the navigation
     AutoByteus shows it). The drafts card further down still says "nothing is sent or posted by Lead Radar". The design
     walk's "host's strip" in Full screen does not exist since ticket 749.
  2. In the desktop app's Full screen, AutoByteus's "Press Esc to exit full screen" note would cover part of the Lead
     Radar headline for its 3 seconds (`API-20-esc-note-emulated.png`, emulated). Proofline's row has empty space there.
  3. Proofline moved: desktop and Full screen row 12 px shorter, headline 44 px higher; phone row 8 px shorter, headline
     52 px higher. The design walk's totals differ; the CSS values are the design's.
- Residual risks for delivery:
  1. Not seen on a physical phone, on iOS (round 4) or in the packaged desktop app.
  2. Lead Radar's real-node, search-deletion and upgrade e2e were not run (backend, agents and manifest unchanged); hosted
     CI and Proofline's release workflow on GitHub (linux-x64) were not run.
  3. FU-006: Proofline's tests open macOS keychain dialogs when `HOME` is moved; use the `CHROME_BIN` wrapper on a Mac.
  4. FU-001, FU-002, FU-004, FU-005 stand, none urgent.
