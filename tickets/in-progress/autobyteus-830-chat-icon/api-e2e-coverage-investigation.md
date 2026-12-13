# API/E2E Coverage Investigation — autobyteus-830

The plan. Results, scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-001a)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `evidence/solution/` (the founder's two screenshots, the hint probe)
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001, IR-002)
- Code Review Report: `N/A — not applicable` (direct route)
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: `/implementation_engineer` handoff (IR-002), task_size Small, architectural_risk Low, direct to API/E2E
- Prior Investigation Reviewed: none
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
- API-06/07: the probe page is bundled with esbuild (the SDK imports packages by bare name), and a sixth state with a hint longer than the box was added: the old hint fits these screens, so it did not show clipping.

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (updated)
- Reroute Required Before Validation Execution: `No`
