# API/E2E Coverage Investigation — autobyteus-830

The plan. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-008)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-008)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `evidence/solution/` (the founder's two screenshots, the hint probe)
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001 to IR-003)
- Code Review Report: `N/A — not applicable` (direct route)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first result)
- Current API/E2E Revision ID: `API-REV-004`
- Current Investigation Round: 4, the ticket's second product round (plan in [Round 4](#round-4--no-own-top-row)). Earlier: [Round 2](#round-2--the-sdk-042-dry-run-failure), [Round 3](#round-3--the-phone-e2e-on-the-release-file); the sections before them are round 1's
- Trigger: round 1, `/implementation_engineer` handoff (IR-002); round 2, `/delivery_engineer` release failure (run 49203775253); round 3, `/delivery_engineer` phone e2e failure before tagging Lead Radar 1.2.1; round 4, `/implementation_engineer` handoff IR-003 (the founder's round 2 request). task_size Small, architectural_risk Low
- Prior Investigation Reviewed: round 1 (this file)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- The SDK chat panel's launcher is a round, icon-only button. Its label is its accessible name and tooltip:
  "Chat with the agent", "Agent working…" (white button, spinner), ", new reply" with a dot on the edge (REQ-001..003).
- The panel's input hint stays on one line; Lead Radar's hint is "Ask about these leads" (REQ-004).
- Lead Radar 1.2.1 has no grey line under or beside its title (REQ-005). The phone's 116 px scroll margin, which existed
  only for the wrapping line, is removed; the standard 72 px applies.
- Nothing else in the panel or the page changes. No server, web, contract or stored-data change.
- Change risk (from the diff): CSS geometry and one `drawLauncher` function in the SDK; markup, CSS and one string in Lead
  Radar. What can go wrong is visual or in-page: shape, name, hint clipping, scroll clearance, a stale test. The node,
  server, web app and phone bundle cannot be reached by this change.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-006.
- Added from the implemented behavior:
  - UC-001/006: Escape closes the panel and focus returns to the launcher; Enter opens it again (`agent-chat-view.ts` `close`).
  - UC-002: opening the chat from the working button while a real turn runs.
  - UC-004: on a phone, a note's **Show** scrolls a lead under the sticky title bar (`app.ts` `showInPage`,
    `block: "start"`): with the line gone and the margin back to 72 px the lead must still clear the bar.
  - UC-005: the founder's phone is Android (his screenshots); the designer left WebKit/iOS open (investigation notes U-1).
- Scenarios that fit no listed use case: `None`.
- Designer-rejected scenario (not tested): an app that wants the worded pill back.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 launcher | Changed | REQ-001/002, design "The Launcher" | Prove shape, no text, name/tooltip, open by click, tap and keyboard, desktop and phone |
| UC-002 working | Changed | REQ-002/003 | Prove on a real running turn; opening from the working button |
| UC-003 unseen reply | Changed | REQ-002 | Prove the dot and name after a turn ends with the chat closed, and clearing |
| UC-004 title bar | Changed | REQ-005 | Brand only, desktop and phone; Show still clears the bar |
| UC-005 hint | Changed | REQ-004 | Shown whole on one line on a phone; a long hint stays one line (Chromium, iOS, Android) |
| UC-006 rest of chat | Passing through | design Change Scope | Existing Lead Radar journeys pass unchanged |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | Frontend SDK contract stays 7; `launcherLabel` type unchanged | SDK tests, release checks (IMP-02/03) | — | — |
| Frontend component / state | Yes | SDK `drawLauncher`, launcher/dot/placeholder CSS; Lead Radar header, hint | SDK tests on a fake DOM | Real layout: size, shape, one-line hint, computed colors | Browser |
| Browser integration / user journey | Yes | Lead Radar page in Studio web and on the paired phone | Lead Radar ui/phone e2e (find the button by test ID only) | Nothing asserts the new look or the header clearance | Browser e2e with added assertions |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | The app page in the desktop renderer | Studio web e2e | — | Browser |
| Desktop shell / Electron | No | No Electron code changed | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | No | Model behavior untouched | — | — | — |
| Mobile device engines | Yes | iOS WebKit and Android Chromium rendering of the same CSS | IMP-01 (desktop WebKit, Chromium) | Device fonts, safe area | Temporary probe on simulator/emulator |

## Project Execution Discovery

- Worktrees: AutoByteus `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-chat-icon` (`5a84ce2e6f`),
  Lead Radar `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-lead-radar` (`36404ac`), both branch
  `codex/autobyteus-830-chat-icon`.
- Project type: TypeScript; an SDK package, and an application that runs inside an AutoByteus node (web and phone).
- Testing guidelines: AutoByteus `TESTING.md`; Lead Radar `TESTING.md` (and `RELEASE.md` § Checks Before Tagging).
- Conflicting or unclear instructions: none.
- Changed build-input paths:
  - AutoByteus `autobyteus-application-frontend-sdk/**`, `autobyteus-application-devkit/tests/**` → the SDK workflow's
    `verify` job. Proven from a scratch clone by IMP-02/03 (`716f3eb46c`) and IMP-09 (`59ebf48f17`): reused.
  - Lead Radar `package.json`, `package-lock.json` (version only) → its Fresh-Start Build. IMP-04 ran it with local SDK
    tarballs; the committed lockfile (published SDK 0.4.1, what CI runs on push) is not covered → API-03.
- Required secrets: `N/A`. No provider key. The Lead Radar harness links the machine's Codex login file into a
  throwaway `CODEX_HOME` for the node's readiness check and makes no Codex call (its `TESTING.md`).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| AutoByteus `TESTING.md` | Workspace rules | Rerun by impact; one heavy run at a time; isolated data; Rule 9 |
| Lead Radar `TESTING.md` | Suites and environment | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… AUTOBYTEUS_WEB_DIR=…`; build and `package:release` first; phone bundle via `pnpm -C autobyteus-web build:mobile-web` |
| `implementation-handoff.md` | Handoff hints | Pack the SDK from this branch into a scratch copy (same 0.4.1 name: drop lockfile and `node_modules`); Playwright's own browser; real paths, not `/tmp` (FU-001) |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| My clone of `5a84ce2e6f` | `/private/tmp/a830e/ab` (mode 700 parent) | `pnpm install --frozen-lockfile`; SDK, server, `build:mobile-web`; `pnpm pack` | Node 22 | Build exit 0 | Delete the scratch folder |
| Scratch Lead Radar | `/private/tmp/a830e/radar` | clone of `36404ac`; SDK tarballs; `npm install`, `build`, `package:release` | — | `npm ls` shows the four tarballs | Same |
| Node, Studio web, scripted model, Tavily stub, Chromium | started by the suites | the suites' `beforeAll` | one suite at a time | suite | suite `afterAll`; check no process is left |
| iOS Simulator, Android emulator | — | my own throwaway devices | one at a time | boot completed | shutdown and delete them |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Searches, leads, drafts, chat turns | scripted model and `tests/e2e/support/corpus.ts` | Synthetic; node data in the scratch `TMPDIR` | Removed by the suite |
| Tavily key | synthetic `tvly-…` per run | Never a real key | Removed with the node |
| Paired phone | Phone Access pairing on loopback | Test node only | Removed with the node |

## Persisted Data Transition Coverage Basis

`Not Affected`: no stored data changes (requirements "Data Continuity", handoff).

## Independent Group Pick

`N/A — no test catalog` (neither `TESTING.md` at these commits has one).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| SDK `tests/agent-chat-controller.test.mjs`, `agent-chat-fake-dom.mjs` | Name, title, no text, working, unseen, custom label, one-line CSS rule | AC-002..004 | Still Valid (updated by IR-002) | 48/48 (IMP-02) | Reuse |
| Lead Radar `tests/topbar-style.test.ts` | Header padding, search box height; pill case removed | AC-001 | Still Valid | diff `36404ac` | Reuse (IMP-04) |
| Lead Radar other unit tests (`tests/*.test.ts`) | Domain and renderer | AC-005 | Still Valid | 255 passed (IMP-04) | Reuse |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` | Studio journeys; finds the launcher by test ID | AC-001..003, 005 | Needs Update | Nothing asserts the new launcher, title bar or states | Add assertions in UI-789-01 |
| Lead Radar `tests/e2e/lead-radar.phone.e2e.test.ts` | Phone journey: sheet, reply, Show | AC-001, 004, 005 | Needs Update | Same; `peek` check ignores the title bar | Add assertions in PHONE-789-01 |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts`, `search-deletion.e2e.test.ts`, `upgrade-from-1.1.0.e2e.test.ts` | Backend, deletion, upgrade through the node | — | Out Of Scope | No `src/backend/` or `application.json` change; none renders the launcher or header | Not run |
| AutoByteus web, server, phone probe | Host app | — | Out Of Scope | No web or server source changed | Not run |
| Devkit `tests/application-devkit.test.mjs` | Watcher case fixed | baseline | Still Valid | 116/116 (IMP-09) | Reuse |

A search of both Lead Radar e2e files for the removed line, the old hint and launcher text found no assertion of them.

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001..003, 005; AC-002..004 | SDK package, devkit, release gates | Reused | IMP-02, IMP-03, IMP-09 | SDK source unchanged since `716f3eb46c`; the later commits change one devkit test (rerun in IMP-09) and documents |
| API-02 | AC-005 | Lead Radar unit, typecheck, validate, package; repository gates | Reused | IMP-04, IMP-07, IMP-08 | Same commits |
| API-03 | UC-004/005 | Lead Radar as CI builds it | Existing Test | Fresh clone of `b3ac3bd` (`36404ac` and this round's two test commits): `npm ci --include=dev`, typecheck, test, build, validate, `package:release`, secret check | The committed lockfile is not covered by IMP-04 |
| API-04 | UC-001..004, 006; AC-001..003, 005 | Studio web + real node, SDK from `5a84ce2e6f` | Durable | `npx vitest run tests/e2e/lead-radar.ui.e2e.test.ts --no-watch` | Required by AC-005; new assertions prove the look and states in a real browser |
| API-05 | UC-001, 004..006; AC-001, 004, 005 | Paired phone + real node | Durable | `npx vitest run tests/e2e/lead-radar.phone.e2e.test.ts --no-watch` | Same, on the founder's surface |
| API-06 | UC-005, UC-001; AC-004 | iOS Simulator Safari (WebKit) | Temporary Probe | The built SDK panel mounted on a static page with a scripted client; screenshots and in-page measurements | U-1. Not durable: the project has no device test surface for application pages |
| API-07 | UC-005, UC-001; AC-004 | Android emulator Chrome | Temporary Probe | The same page | The founder's platform; same reason |

- Test progress log needed: `Yes`

## Durable Coverage To Add

None (no new file).

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 | Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (UI-789-01) | Launcher 48 px, round, icon only, named and titled; title bar is the brand; while a turn runs with the chat closed: "Agent working…" with spinner, opens the chat; after it: dot and ", new reply", cleared by opening; Escape returns focus, Enter opens | Needs SDK ≥ 0.4.2: with the published 0.4.1 these assertions fail by design |
| API-05 | Lead Radar `tests/e2e/lead-radar.phone.e2e.test.ts` (PHONE-789-01) | Launcher 52 px, icon only, inside the screen; title bar is the brand; hint whole on one line; after Show the new lead is below the title bar | Same |
| API-04 | Lead Radar `tests/e2e/support/studio-web.ts`, `lead-radar.ui.e2e.test.ts` (set-up, API-36) | Added during execution (baseline fix, own commit): warm the dev server's `/chat` view before the cases; list Studio's application-list fetch aborted by a navigation | Causes proven in the report (API-04) |

## Durable Coverage To Remove

None beyond the implementation's removed pill-wrap case (agreed: nothing wraps any more).

## Desktop Application Validation Plan

- Desktop framework: Electron. No Electron code changed.
- Web-equivalent behavior: the app page rendered in the desktop's renderer → Studio web in Chromium (API-04).
- Shell-specific behavior: none. No desktop instance is started; no running application is touched.

## Live Environment And Fixture Plan

- Order: build (my clone) → API-03 → API-04 → API-05 → API-06 → API-07; one heavy run at a time.
- Environment: `env -i` with scratch `HOME`/`TMPDIR` on a real path; `PLAYWRIGHT_BROWSERS_PATH` set to the machine's.
- Evidence: suite logs, screenshots (`LEAD_RADAR_E2E_SHOTS`), device screenshots and measurements.
- Cleanup: scratch folder, simulator and emulator devices created here, any process left.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| A physical phone | None attached; emulator and simulator are used | Low | No | The founder sees it after release |
| The tooltip as the OS draws it | A native tooltip is not in the page's screenshot; `title` is asserted | Negligible | No | — |
| A real model provider | The change does not reach model behavior | None | No | — |
| Published SDK 0.4.2 build of Lead Radar | Not published (no publication without the founder) | The release must use `^0.4.2` (design Release Plan) | No | Delivery |

## Changes To The Plan During Execution

- The two harness fixes above (found by the first UI run).
- Round 2: API-11 was to run the devkit suite at the old minimum; API-09 already shows the recorded value no longer matters, so it became the version-step probe. API-10's step 6 was rerun with a real pnpm 10.28.2 (report, API-10).
- API-06/07: the probe page is bundled with esbuild (the SDK imports packages by bare name), and a sixth state with a hint longer than the box was added: the old hint fits these screens, so it did not show clipping.

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (updated)
- Reroute Required Before Validation Execution: `No`

## Round 2 — the SDK 0.4.2 dry run failure

Written after the fix was committed, from the reproduction.

**The failure.** `release-application-sdk.yml` run 49203775253, job "Verify the four packages", step "Test the four
packages", on `codex/autobyteus-830-sdk-0.4.2` @ `78c7186c83`: devkit 114 of 116, publish skipped (log lines:
`evidence/delivery/sdk-verify-49203775253-failure.txt` on the delivery branch). The release step
`pnpm application-sdk:version 0.4.2` had raised the devkit's `MINIMUM_AUTOBYTEUS_VERSION` from `1.5.16-beta.9` to
`1.5.17-beta.1`.

**Changed surface.** Devkit test code and the testing guideline only. No product source changes.

**Guideline.** `TESTING.md`, Fresh-start build: already lists `autobyteus-application-*/**` as a build input and says to
run the SDK workflow's `verify` steps from a fresh clone; this round follows it.

**Why it was not seen earlier (round 1 and implementation).** The SDK suites ran on the ticket's commits, where the
recorded minimum was still `1.5.16-beta.9`. Only the release step rewrites it.

**Existing tests.**

| Path / Test | Validity Decision | Why | Action |
| --- | --- | --- | --- |
| `tests/application-config-engine.test.mjs` "openConfigureEngine: the capability is known first…" | Needs Update | Fixed installation version `1.5.16` against the recorded minimum; the helper's default exists for tests not about the minimum | Use the default, assert `FAKE_INSTALLATION_VERSION` |
| `tests/autobyteus-engine.test.mjs` "validate runs the engine check in a separate process…" | Needs Update | Same | Same |
| `tests/autobyteus-engine.test.mjs` "the recorded minimum is a valid AutoByteus release version" | Replace | Would read the raised value under the guard | Move to the new file; read the built file's text |
| Other devkit tests with a fixed version (`1.5.10`, `1.5.14`, `1.0.0`) | Still Valid | Their own explicit minimum, or older than any minimum | Keep |
| Contracts, frontend and backend SDK tests; `scripts/application-sdk/application-sdk-release.test.mjs` | Still Valid | The first three have no AutoByteus version; the release script test uses its own fixtures | Run in the job |

**Durable check.** The next change that would cause this is a test that depends on the recorded minimum. The devkit's
`test` script runs with that value replaced by `98.0.0` (`tests/helpers/raised-minimum.mjs` and its hooks), in the test
processes and in the CLIs they spawn; `tests/minimum-autobyteus-version.test.mjs` proves the replacement is in effect,
so the check cannot pass by doing nothing. `TESTING.md` rule 15 states the general rule.

| Case ID | What Must Be Proven | Kind | Planned Command Or Steps |
| --- | --- | --- | --- |
| API-08 | The runner's failure reproduces from a fresh start, and its cause | Probe | Fresh clone of `78c7186c83`; the `verify` job's steps in the workflow's order; then the two cases with only the recorded minimum put back |
| API-09 | The guard catches such a test before a release, in-process and in a spawned CLI | Temporary Probe | Guard without the test fix on the pre-release tree; a fixed version put into one spawned-CLI case of each file |
| API-10 | The fixed commit passes the whole `verify` job | Durable | Fresh clone of the fix commit; all steps of the job |
| API-11 | A later release's version step leaves the suites green | Temporary Probe | `pnpm application-sdk:version 9.9.9` in the scratch clone, then build, the four suites, the release script test, `verify` |
| API-12 | The committed tree passes the repository gates | Probe | Artifact hygiene and licensing checks |

Not testable here: the GitHub runner itself (ubuntu-latest); delivery's dry run on the branch is that proof.


## Round 3 — the phone e2e on the release file

Written after the fix was committed, from the reproduction.

**The failure.** PHONE-789-01 failed on delivery's attempt 1 (Lead Radar `1f3d0c3`, release file `d963f01e…`): the chat
button's name and tooltip were "Chat with the agent, new reply", expected "Chat with the agent" (log and screenshot:
`evidence/delivery/lead-radar-e2e-attempt-1-phone-failure.txt`, `lead-radar-phone-attempt-1-new-reply-dot.png` on the
delivery branch). DEC-006 requires both browser suites on the release file.

**Changed surface.** One Lead Radar test file. No product source.

**Product behaviour, not a finding.** The dot is set when the panel's live connection sees a turn complete while the chat is
closed (`agent-chat.ts`, `markUnseen`). Here the search's answer was unread, so the dot is right. The panel connects once, when
the page loads the conversation; when the turn had already ended it shows no dot (FU-002).

**Test validity.** PHONE-789-01's assertion of the idle button straight after the search: `Needs Update` (mine, round 1). It
passed or failed with whether the panel was connected before the turn ended. I had found that cause in the UI suite in round 1
and left the phone suite asserting it, against Lead Radar `TESTING.md` ("A case that depends on timing is made independent of
it: hold the scripted model at a step"). UI-789-01 asserts idle only after the chat was opened, which holds in both timings:
`Still Valid`.

**Fix and durable check.** Hold the search's last reply (`heldBy`) until the panel received the node's `READY` frame for the
run; `startSearch` returns after the run started, so the connection reaches a live run. Then the dot is certain: assert it
exactly, and assert the idle button after the replies were read. Lead Radar `TESTING.md` already states the rule, so the
guideline does not change.

| Case ID | What Must Be Proven | Kind | Planned Command Or Steps |
| --- | --- | --- | --- |
| API-13 | The failure and its cause, on delivery's release file | Probe | My own `v1.5.17-beta.1` node and phone bundle, fresh clone of `1f3d0c3`; the phone suite unchanged; then with only the search's last reply delayed 5 s |
| API-14 | The fixed case passes and does not depend on timing | Durable | The phone suite with the fix, three runs in sequence on delivery's release file |

Reused: delivery's UI suite 9/9 on the same release file; the UI test file is unchanged.

## Round 4 — no own top row

Written before any durable change or execution.

**Basis.** REQ-007, REQ-008, AC-008, AC-009 (SR-008), UC-007..009; `design-spec.md` § "Round 2". AC-010 (release) is
delivery's and waits for the founder. Under test: Lead Radar `f7c4b15` (1.2.2), Proofline `bed662f` (0.3.1). No AutoByteus
or SDK change.

**Changed surface.** Two applications' page markup and styles, on every host surface that shows them: desktop beside the
navigation, Full screen, the phone page. Testing guidelines: each application's `TESTING.md`.

**Real triggers.** A lead or draft is scrolled into view only by the chat note's "Show" (`app.ts` `showInPage`, a smooth
`scrollIntoView`). Proofline's views change by "How we measure", "Back to the app" and an example chip.

**Host check.** Ticket 749 (no AutoByteus element over an entered app's page) is in every release from `v1.5.15-beta.14`,
so in each release the listing allows (`1.5.16-beta.9` up). The desktop app's only element in Full screen is a 3 s "Press
Esc" note at the top centre (`ApplicationFullScreenEscNote.vue`); a browser does not show it.

**Existing tests.**

| Test | Decision | Why |
| --- | --- | --- |
| Lead Radar phone e2e, "Show" assertion (lead 16 px from the top) | `Needs Update` | It waits for the smooth scroll by "two equal reads 300 ms apart", which also holds before the scroll starts. Harmless with the old loose assertion, not with an exact one |
| Lead Radar ui e2e | `Needs Update` (add) | "Show" on desktop asserts the highlight only, not where the lead lands (UC-009) |
| Lead Radar "nothing above the hero" (both suites) | `Still Valid` | To be shown to fail on the old page |
| Lead Radar unit, typecheck; `search-style.test.ts` | `Still Valid` | The top-row test's remaining case, moved |
| Proofline page and unit tests | `Still Valid` | Markup and script unchanged |

**Independent group pick:** `N/A — no test catalog` (neither application has one).

**Recorded results reused** (same commits as under test): IMP-11 (Lead Radar `check.yml` steps, fresh clone), IMP-12 (ui
9/9, phone 1/1 on AutoByteus `0cb73348f5`), IMP-13 (Proofline tests 118 pass on macOS, build, validate), IMP-15 (static
screenshots and inspections, also Android start and results). IMP-15's "lead scrolled into view" called `scrollIntoView`
itself, instantly, on the first lead: it does not prove the "Show" jump.

**Host for my runs:** AutoByteus **stable `v1.5.16`**, built from the tag. The releases promise it (REQ-009), and no
recorded run used it.

| Case ID | What Must Be Proven | Kind | Planned Command Or Steps |
| --- | --- | --- | --- |
| API-15 | Lead Radar 1.2.2 passes its CI steps (AC-005) | Reused (IMP-11) | typecheck and unit tests rerun on my test commit |
| API-16 | Proofline 0.3.1 passes its CI and release job steps from a fresh clone on Linux (GNU tar tests included) | Probe | `node:22-bookworm` container: `ci.yml` and `release.yml` steps, recording `gh`. Its `TESTING.md` requires this: build inputs changed |
| API-17 | The phone e2e does not depend on when the smooth scroll starts | Probe + Durable | Delay `scrollIntoView` by 3 s (scratch only; 1 s as first planned could end inside the old test's first read): old test, then fixed test |
| API-18 | Lead Radar ui and phone suites, with the added desktop assertion, pass on stable 1.5.16 (AC-005, AC-008) | Durable | Both suites on the release file built from the commit |
| API-19 | The two assertions catch a regression | Probe | Mutant with the 72 px margin; the published 1.2.1 release file |
| API-20 | "Show" (lead and draft) on desktop, Full screen, narrow window and small phone lands below the top edge, uncovered (AC-008) | Probe | Real tap or click on the note's Show, stable 1.5.16 |
| API-21 | The same on a phone emulator (AC-008) | Probe | Own Android 15 AVD, Chrome, paired phone page |
| API-22 | Proofline 0.3.0 against 0.3.1: saved dossier and evaluation view under the tighter row; "How we measure" and "Back" on the phone (AC-009) | Probe | Both versions on one node; desktop, Full screen, 390x844 |

**Not planned:** iOS Safari (AC-008 asks for one phone emulator; nothing engine-specific is added); a real phone; the
desktop app (no shell code changes; the Esc note's place is shown by emulating its markup in API-20); a running Proofline
dossier on the node (same compact layout as the saved one; the live state is in the page tests); Lead Radar real-node,
search-deletion and upgrade e2e (backend, agents, manifest unchanged).
