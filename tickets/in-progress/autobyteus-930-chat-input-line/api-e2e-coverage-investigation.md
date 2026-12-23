# API/E2E Coverage Investigation — autobyteus-930

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-001 with SR-002's AC-002 clarification)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-002)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `evidence/design/before-after-phone.png`, `render-chat.cjs`, `base.log`, `proposal.log`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-002)
- Code Review Report / Revision Record: `N/A — not applicable`
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: `/implementation_engineer`, IR-002 ready for direct API/E2E
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

In the SDK's chat panel: no line above the message input or the work text, idle and working, at every width (REQ-001, AC-001). Messages scrolled partly behind the input fade out in the panel's own colour; the last message is sharp at the end; the list's scrollbar is never faded (REQ-002, AC-002). What the panel scrolls into view (failed card, model list) and "Latest" stay fully visible and usable (REQ-003, AC-003, AC-004). Ryan sees phone-size pictures of the built result before the merge (REQ-004, AC-005; delivery's step). One file changed: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-styles.ts` (`ec229bdd64`). No SDK or application release without Ryan's word.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-003, UC-004
- Real-use scenarios added from investigating the implemented behavior: the agent's reply arrives piece by piece and the list follows it (part of UC-002; `agent-chat-view.ts` `draw` calls `scrollToEnd` while working, and `atEnd` reads `scrollHeight`, which the new `::after` item must not change); a Windows contrast theme (AC-002 with the panel's forced colours)
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected: `None`

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 reads while idle | `Changed` | I-01 | Prove no line, fade, sharp end |
| UC-002 follows while working | `Changed` | I-02 | Prove no line, fade, follow unchanged |
| UC-003 failed card and model list | `Passing through` | I-05 | Prove fully visible above the fade |
| UC-004 "Latest" | `Passing through` | I-06 | Prove sharp, tappable, goes to the end |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | The panel's stylesheet | SDK tests (78), design render (Chromium, WebKit) | Fake DOM has no layout; the render page is not a real application and does not stream | Browser |
| Browser integration / user journey | Yes | Scroll geometry of the message list | Render script (static states) | Streaming follow, touch scroll, Firefox, real phone engines, real app CSS | Browser, phone simulators |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | Same panel inside AutoByteus's application frame | None real | Panel in the running product | Browser against a real node |
| Desktop shell / Electron-specific | No | No shell code; the panel is a web page in a sandboxed frame | — | — | — |
| Process / lifecycle, persisted data, workers, external integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-930-chat-input-line`
- Project type: pnpm workspace (Node 22, pnpm 10.28.2); the SDK package is plain TypeScript; the product is a Nuxt web app, a node server and phone shells
- Testing guideline: `TESTING.md`, `TEST-CATALOG.md` at the repository root; for the application, Lead Radar's own `TESTING.md`
- Conflicting or unclear instructions: none
- Changed build-input paths: `autobyteus-application-frontend-sdk/src/**` matches `autobyteus-application-*/**`. Fresh-start build: API-11
- Required secrets: `N/A` (scripted model, made-up keys)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Layers, probes, safety | Probes own their stack; `env -i`; never the user's app; SDK workflow builds, packs and installs the SDK packages |
| Probe headers (`application-voice-input-probe.mjs`, `mobile-applications-39-cases.mjs`) | How the panel runs in a real app page | Built server and SDK packages; `pnpm -C autobyteus-web test:e2e:application-voice-input`, `test:e2e:mobile-shell --cases=MSP-39-1` |
| Lead Radar `TESTING.md`, `tests/e2e/support/*` (`c3ba654`, 1.4.0) | The one application that uses the panel | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=… AUTOBYTEUS_WEB_DIR=… npx vitest run tests/e2e/page/`; scripted model; made-up Codex key file |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| AutoByteus server build | worktree | `pnpm -C autobyteus-server-ts build` | Untracked `dist/` | `dist/app.js` exists | Stays in the worktree until it is removed |
| Phone bundle | worktree | `pnpm -C autobyteus-web build:mobile-web` | `dist/public` | `index.html` exists | same |
| Test node | scratch | Lead Radar's `startEnvironment()` | Own data folder and port | Harness waits | Harness `cleanup()` |
| Lead Radar | scratch `lr/` | clone, `npm ci`, overlay the built SDK, `npm run build`, `package:release` | Never the user's checkout | Release file exists | Delete the scratch folder |

| Data / Fixture / Identity Need | Creation Method | Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Leads and search | Lead Radar's synthetic corpus and Tavily stand-in | Made-up data only | Removed with the node |
| Model | Scripted local model (copied into scratch and given a piece-by-piece reply) | No provider key | Stopped with the run |
| Phone pairing | The node's own Phone Access pairing | Test node only | Removed with the node |

## Independent Group Pick

I took this run over and had already read the implementation handoff, with its Test Impact Plan, before this pick. The pick below was made from the catalog and my own search over all tests.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `app-sdks` | The change is in the frontend SDK | — |
| `others` | Every ticket | — |
| `app-pages` | It changes how an application looks to the user; `application-voice-input-probe.mjs` mounts the panel in a real application page | — |
| `phone` | `mobile-applications-39-cases.mjs` mounts the panel on the phone | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-sdks`, `others` | Both | Reuse IMP-05, IMP-12 |
| `app-pages` | API/E2E (implementation found the probe, did not select it) | Run the voice probe (API-09): it is a cheap proof that the panel still works in a real application page |
| `phone` | API/E2E only (the plan's search did not list `mobile-applications-39-cases.mjs`) | Run `MSP-39-1` only (API-10). No other phone case mounts the panel |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-application-frontend-sdk/tests/*.test.mjs` | Controller, DOM classes, voice | UC-001…UC-004 | `Still Valid` | No assertion on the removed lines | Reuse IMP-05 |
| `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` | Voice Input in the panel, horizontal geometry of one voice note | UC-001 | `Still Valid` | No vertical geometry or border assertion | Run (API-09) |
| `autobyteus-web/tests/e2e/phone/mobile-applications-39-cases.mjs` | The phone bar while the microphone is on | UC-001 | `Still Valid` | Same | Run (API-10) |
| `evidence/design/render-chat.cjs` | The look, static states | AC-001…AC-004 | `Still Valid` | IMP-06 | Reuse |
| Lead Radar `tests/e2e/page/*.e2e.test.ts` (other repository) | The application's chat on desktop and phone against a real node | UC-001…UC-004 | `Still Valid` | No border assertion | Run with the branch's SDK (API-08) |

New durable coverage: `Use Temporary Executable Probe Only`. The change is a look, approved by picture. The design rules out a test that matches the stylesheet's text; the SDK has no browser test layer, and a pixel test of a 16 px fade would be brittle.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…UC-004 | `No user sequence` | SDK package | `Reused` | IMP-05 (78/78), IMP-08, IMP-11 (typechecks) | Source unchanged since `ec229bdd64` |
| API-02 | AC-001…AC-004 | `No user sequence` | Built panel, Chromium and WebKit | `Reused` | IMP-06 (22 lines equal `proposal.log`), IMP-07 (scrollbar) | same |
| API-03 | — | `No user sequence` | Repository gates, `others` folders | `Reused` | IMP-10, IMP-12 (154 pass, 1 base failure NAS-86) | same |
| API-04 | UC-001…UC-004; AC-001…AC-004 | `Passed` | Built panel: released 0.6.0 against this branch in Chromium, Firefox, WebKit | `Temporary Probe` | Same states on both builds: scroll geometry, border widths, what is painted over the list's end, "Latest", failed card and list, native macOS classic scrollbar, forced colours | Measurement; no browser layer in the SDK |
| API-05 | UC-002, UC-001, UC-004; AC-001, AC-002, AC-004 | `Passed` | Lead Radar on a real node, paired phone 390×844 (touch) | `Journey` | Search, open chat, send; reply arrives piece by piece; sample follow each frame; idle; touch scroll up, fade, tap "Latest". Run with released 0.6.0 (before) and the branch SDK (after) | Needs a real node, app and model stand-in |
| API-06 | UC-003; AC-003 | `UC-003, as written` | Same node and phone | `Journey` | A scripted turn fails; tap Switch model; open the model list; both stand above the fade | same |
| API-07 | UC-001, UC-002; AC-001 | `Passed` | Same node, desktop 1280×720 in the web app | `Journey` | Open the chat, send, follow the reply, scroll, look | same |
| API-08 | UC-001…UC-004 | `No user sequence` | Lead Radar's page suites with the branch SDK | `Existing Test` | `npx vitest run tests/e2e/page/ --no-watch --no-file-parallelism` | The application's own regression tests |
| API-09 | UC-001 | `No user sequence` | `app-pages` voice probe | `Existing Test` | `pnpm -C autobyteus-web test:e2e:application-voice-input` | Group pick |
| API-10 | UC-001 | `No user sequence` | `phone` MSP-39-1 | `Existing Test` | `pnpm -C autobyteus-web test:e2e:mobile-shell -- --cases=MSP-39-1` | Group pick |
| API-11 | — | `No user sequence` | Fresh-start build of the SDK packages | `Temporary Probe` | Fresh clone, `pnpm install --frozen-lockfile`, the SDK workflow's `verify` build and packed-package check | Build input changed |
| API-12 | UC-001, UC-002, UC-004; AC-001, AC-002, AC-004 | `Passed` | Real Android Chrome (emulator), real touch | `Temporary Probe` | Built panel page with a scripted client: swipe, fade, tap "Latest", streamed reply follows | No Android device; engine and touch are what can differ |
| API-13 | UC-001, UC-002, UC-004; AC-001, AC-002 | `Passed` | iOS Simulator Safari | `Temporary Probe` | Same page: idle, scrolled, working, streamed reply follows | No iPhone |
| API-14 | UC-001; AC-002 | `Passed` | Linux arm64 VM, Chromium and Firefox with their own scrollbars | `Temporary Probe` | Same page: the scrollbar is not faded | A platform that is not this Mac |
| API-15 | UC-001; AC-002 | `Passed` | Windows 11 PC, Edge | `Temporary Probe` | Same page: the real Windows scrollbar is not faded | Depends on the PC being reachable |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-04 | A user of any application reads, scrolls, meets a failed turn, on any browser; one with a Windows contrast theme does the same | Anyone who uses the chat | 0 | Scripted messages stand in for a conversation | `Passed` | — |
| API-05 | He sends a message in Lead Finder on his phone, watches the reply arrive, scrolls up to reread, taps "Latest" | Ryan's own situation | 0 | The model is scripted and writes one piece every fraction of a second, as a real model does over a few seconds | `Passed` | — |
| API-07 | The same at a desk | Any desktop user | 0 | same | `Passed` | — |
| API-12, API-13 | The same on an Android phone or an iPhone | Phone users | 0 | Scripted client instead of a node | `Passed` | — |
| API-14, API-15 | A Linux or Windows user reads a long chat with a mouse | Desktop users | 0 | Scripted messages | `Passed` | — |

## Durable Coverage To Add

None.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop shell: Electron; the change touches no shell code.
- Web-equivalent behavior: all of it (a page in the application's sandboxed frame).
- Chosen approach: the web app and phone bundle against a test node (API-05…API-10). No Electron build: it would draw the same page with the same Chromium engine.
- Running desktop application: never touched.

## Live Environment And Fixture Plan

- Order: build server and phone bundle → prepare Lead Radar (before and after copies) → journeys → suites → simulators → Linux VM → cleanup.
- One heavy run at a time.
- Evidence: measured values in logs, screenshots at phone and desktop size.
- Owned: scratch `/private/tmp/ab930.ZIvB8E`, the test node and browsers each harness starts, a test-only simulator and emulator, a throwaway VM.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| A physical iPhone or Android phone | None attached; simulators are used | Momentum scrolling feel on real glass | No | Ryan sees the pictures (AC-005) |
| Linux x64, Mac Intel | No machine; same engine and CSS | Negligible | No | — |
| Windows (API-15) | The PC is offline | Negligible: the same Chromium engine was proven on macOS and Linux | No | Run when the PC is on |
| A Firefox scrollbar that takes space, on Linux | This Firefox build draws only an overlay scrollbar (found during API-14) | Negligible: scrollbars are painted above a list's content | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
