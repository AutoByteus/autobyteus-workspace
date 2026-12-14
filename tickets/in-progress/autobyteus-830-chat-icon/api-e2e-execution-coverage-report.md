# API/E2E Execution Coverage Report — autobyteus-830

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, `/implementation_engineer` handoff IR-002
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan: two test-harness fixes added (API-04); the device probe page is bundled with
  esbuild and has a sixth state with an overflowing hint (API-06/07)
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-chat-icon/tickets/in-progress/autobyteus-830-chat-icon/evidence/api-e2e`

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
| AC-001 round icon button, title bar without the grey line, tap opens (desktop and phone) | Yes | API-04, API-05 | Proven | — |
| AC-002 names in three states, no visible text | Yes | API-04, API-01, API-06, API-07 | Proven | — |
| AC-003 spinner while working, icon returns | Yes | API-04, API-01, API-06, API-07 | Proven | — |
| AC-004 hint whole on one line on a phone; long hint stays one line | Yes | API-05, API-06, API-07, API-01 | Proven | — |
| AC-005 Lead Radar unit, ui e2e, phone e2e pass; SDK tests pass | Yes | API-01, API-02, API-03, API-04, API-05 | Proven | — |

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

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Other` (iOS Simulator Safari, Android emulator Chrome)
- Gap addressed: after the repository suites only Chromium had rendered the button and the hint; the founder's phone is
  Android, and the designer left WebKit open (investigation notes U-1). Shape, placement and hint clipping are
  engine-dependent.
- Browser validation: done (API-04, API-05).

## Desktop Application Validation

No Electron code changed; the page's web behavior is proven in API-04. No desktop instance was started; no running
application or its data was touched.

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

- Attached for proportional test-code review: `Not Applicable` (direct route)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | Scripted model (suites); scripted agent client (probes) | The change does not reach model behavior | None for this change |
| Tavily | Stub server, synthetic key | No real key; unchanged behavior | None |
| Phones | Simulator, emulator | No physical device attached | Fonts and hardware safe area are the simulated ones |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/a830e` (clones, builds, scratch copy, probe page, logs) | Yes | Deleted after evidence was committed | Done (folder gone) |
| iOS simulator `a830-probe` | Yes | Shut down and deleted | Done |
| Android AVD `a830` (inside the scratch folder), emulator-5580 | Yes | Emulator stopped; deleted with the scratch folder | Done (no device listed) |
| Probe server on 127.0.0.1:48830, background tasks | Yes | Stopped | Done (no process or listening port left) |
| Temporary diagnostics (scratch copy only) | Yes | Never committed; scripts kept in `API-04-diag-scripts.txt` | Done |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Residual risks for delivery:
  1. Release order (design Release Plan): Lead Radar 1.2.1 must be built on `^0.4.2`. With today's ranges and lockfile it
     builds on 0.4.1 and keeps the worded button (API-03), and the new e2e assertions fail.
  2. FU-002: no unseen dot for a reply the page did not see live. Older behavior, not urgent. FU-001 stands.
  3. Not seen on a physical phone or in the packaged desktop app.
