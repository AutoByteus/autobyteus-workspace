# API/E2E Coverage Investigation: autobyteus-59, the application chat's message box

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001, the history rewrite of 2026-12-24, SR-002)
- Design Spec: `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `evidence/SR-002-compare*`, `evidence/IMP-0*-SR-002-*`, `evidence/CRR-001-origin*`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (IR-002)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report / Revision Record: `code-review-report.md`, `code-review-revision-record.md` (`CRR-001`, failure-origin review)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (round 2 adds `API-REV-002`)
- Current Investigation Round: 2
- Trigger: `/implementation_engineer`, "autobyteus-59 IR-002 is implemented and ready for API/E2E again (SR-002, after CRR-001 / CR-001; direct route)"
- Prior Investigation Reviewed: round 1 of this document
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

The ready-made agent chat of `@autobyteus/application-frontend-sdk/agent-chat` must show a message box that is as high as its text (at 100 %: one line 44 px wide / 45 px narrow, at most 168 px), with no scrollbar while the text fits: on a page with or without `border-box`, at 1280×850, 390×720 and 320×575, at 100 %, at real screen scales from 1.25 to 3 and at the desktop app's zoom steps (REQ-001 to 003, AC-001 to 003). SR-002 changes how the height is made: `grow()` writes no height; it counts the lines with the scrollbar off and sets `rows`; `.abc-input` has `height: auto`. Size Small, risk Low.

Commit under test: `fefad63c3e` (code `fe159a9ddb`; `git diff fe159a9ddb fefad63c3e` changes only `tickets/`).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 (changed), UC-002 (passing through).
- Real-use scenarios under UC-001, beyond the designer's list:
  - the user's zoom level or screen scaling, and another browser engine (API-03, API-07, DESK-02, PHONE-02);
  - text a person really types: a wrapping message, emoji, Chinese, Japanese, Korean, Thai, Hindi, Arabic (API-03, API-07). Fallback fonts have other heights than the page's font; a box sized by rows would be too low if they made a line taller;
  - zooming while a draft is in the box (DESK-02);
  - the box sized while it is not on screen: a draft kept while the panel is closed or reduced to its bar, or while the phone hides the kept application (DESK-01, PHONE-01);
  - tapping or typing inside a long, scrolled draft (PHONE-01).
- Scenarios that fit no listed use case: the box's width changes while a text stands in it: the page made narrower, the phone rotated. SR-002 puts it outside the ticket (FU-004).
- Scenarios the designer rejected: a page that styles `.abc-*` itself.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 the box fits its text | `Changed` (again) | SR-002, E7/E8, IMP-01/02 | Every round-1 case that reaches `grow()` is run again |
| UC-002 microphone, Send, Stop beside the box | `Passing through` | IMP-03, IMP-04 | Same place and size, checked again in the real page |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | `grow()`, `.abc-input` | message-box probe (Chrome, bare page) | other engines; wrapping and non-Latin text at real scales | throwaway sweeps |
| Browser integration / user journey | Yes | the chat inside a sandboxed application page | voice-input probe (real host page) | the box in the real page | released desktop app, phone web app |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | the same page in Electron's Chromium | none | Electron's zoom | released desktop app |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No | — | — | box sized while hidden | journeys |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

As round 1. Root `TESTING.md` with `TEST-CATALOG.md`; `docs/isolated-app-instances.md`. No provider key, no model. Fresh-start proof for the SDK: IMP-04 (fresh clone, the release `verify` job's steps) at `fe159a9ddb`: reused.

| Component / Dependency | Working Directory | Start / Setup Command | Notes | Readiness Check | Stop / Cleanup |
| --- | --- | --- | --- | --- | --- |
| Released desktop app 1.5.21-beta.2 | scratch `app-x/` | `gh release download`, sha512, `--appimage-extract`, `isolated-app start --app` under `env -i` | own Xvnc display | instance reports its ports | `isolated-app stop`, stop Xvnc |
| Built node + Nuxt (voice probe) | worktree | SDK and server builds, then the probe | own ports and data | the probe's own waits | the probe removes them; delete my builds |
| Playwright 1.66.1 Firefox, WebKit | scratch `browsers/` | `scripts/setup.sh` | not installed system-wide | launch | delete the folder |

| Data / Fixture / Identity Need | Mechanism | Safety | Cleanup |
| --- | --- | --- | --- |
| An application with the chat | a fixture package whose page is bundled from this checkout's SDK (controls: SR-001 and base SDK); conversation stood in, so no model | invented words only | removed with the instance's data |
| Phone pairing | the test instance's own Phone Setup | test instance only | removed with the instance |

## Independent Group Pick

Disclosure: not independent. I had read the handoff's Test Impact Plan before picking. Made from the diff, the requirements and `TEST-CATALOG.md`.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `app-sdks` | the change is in the frontend SDK | — |
| `app-pages` | how applications look to the user | — |
| `others` | every ticket | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-sdks` | `Both` | reuse IMP-04 |
| `app-pages` | `Both` | run and extend the message-box probe; run the voice probe; journeys |
| `others` | `Both` | reuse IMP-05, IMP-06: `git grep` finds no test outside `app-sdks` and `app-pages` that reads a changed file |

## Existing Durable Coverage Inventory

| Path / Test | Current Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `app-pages/application-chat-message-box-probe.mjs` (MB-01..08) | height and scrollbar on a bare page | AC-001..003 | `Needs Update` | MB-06 types only short `line N` rows at real scales; AC-001 also names a long wrapping text | add it to MB-06 |
| — its MB-06 width check, loosened by 1 px below 100 % | harness sanity: the frame has the intended size | — | `Still Valid` | the sizes are far from the 900 px breakpoint; the texts of MB-06 are not near a wrap | keep |
| `app-pages/application-voice-input-probe.mjs` (VI-16) | dictation into a real application page | UC-001 | `Still Valid` | asserts the box's size after dictation | run |
| Frontend SDK `agent-chat-*` tests | behavior on a fake DOM, no layout | UC-002 | `Still Valid` | fake window got `getComputedStyle` | keep |
| `phone/mobile-applications-39-cases.mjs`, `-781-cases.mjs` | dictation and chat entry on the phone | — | `Still Valid` | no size assertion | keep, not run |

## Planned Cases

Prior failures first: API-04, DESK-02, API-03.

| Case ID | UC / Criteria | Reality Check | Boundary / Surface | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-04 | UC-001; AC-001, REQ-001 | `Passed` | real screen scales and zoom-like factors, three sizes | `Durable` | MB-06 of the message-box probe, with a long wrapping text added | failed in round 1 |
| DESK-02 | UC-001; REQ-001, AC-001 | `Passed` | the desktop app's own zoom | `Temporary Probe` | Ctrl+minus / Ctrl+plus steps, reload, open, type lines, a wrapping text, emoji and Chinese; zoom with a draft in the box | failed in round 1 |
| API-03 | UC-001; REQ-001, 003 | `Passed` | Chrome, Firefox, WebKit: zoom factors and text shapes; Firefox also at a real scale | `Temporary Probe` | `rows-engines.mjs` | WebKit failed in round 1; Safari's engine not run by anyone on SR-002 |
| API-07 | UC-001; AC-001, 002 | `Passed` | Chrome at 27 real scales, three sizes, both page kinds, text shapes, a long placeholder; SR-001 and base as controls | `Temporary Probe` | `rows-sweep.mjs` | rows assume every line is one line height |
| API-01 | UC-001; AC-001, AC-002 | `UC-001, as written` | SDK panel, Chrome, 100 % | `Durable` | MB-01..05, 07, 08 | the probe is rerun with my addition |
| API-02 | UC-002; AC-003 | `UC-002, as written` | SDK tests, typechecks | `Reused` | IMP-03 to IMP-05 | code identical at head |
| API-05 | UC-001 (dictates); AC-001, AC-002 | `UC-001, as written` | real application page, real node | `Durable` | the voice probe, VI-16 | dictation sizes through `grow()` |
| DESK-01 | UC-001, UC-002; AC-001..003 | `UC-001, as written` | released desktop app, application page | `Journey` | as round 1; SR-001 and base SDK as controls | `grow()` changed |
| PHONE-01 | UC-001, UC-002; AC-001..003 | `UC-001, as written` | phone web app, Chrome with visible scrollbars, 390×720 and 320×575 | `Journey` | as DESK-01, plus reduce to the bar and back, leave and return, a long draft | narrow sheet |
| PHONE-02 | UC-001; AC-001 | `Passed` | phone web app, WebKit (iPhone engine) | `Journey` | empty, several lines, wrapping text, 12 lines | Safari's engine in the real app |
| DESK-03 | (no use case) | — | narrower window with a draft | — | not run | outside the ticket by SR-002 (FU-004) |
| API-06 | — | `UC-001, as written` | cheap gates on the committed state | `Existing Test` | `check:module-cycles --ticket`, `check:test-catalog`, licensing, hygiene, secret gate | TESTING.md |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who, And Why | Coincidences | What The Test Holds Or Scripts | Result |
| --- | --- | --- | --- | --- | --- |
| API-03 | A person who uses Firefox or Safari, zoomed or not, opens the chat and writes | ordinary | none | zoom stood for by the device scale factor | `Passed` |
| API-04, API-07 | A person on a scaled screen writes a message, in their language, with emoji | ordinary; 150 % is a common Windows default | none | the scale given to Chrome at start | `Passed` |
| DESK-02 | The user presses Ctrl+plus or Ctrl+minus, then writes; or zooms while a draft is in the box | anyone who changes the text size | none | the real keys | `Passed` |
| PHONE-02 | An iPhone user opens the application's chat and writes | ordinary | none | WebKit desktop build as the iPhone engine | `Passed` |

## Durable Coverage To Add

None new.

## Durable Coverage To Update

| Case ID | Test Path | Change | Why |
| --- | --- | --- | --- |
| API-04 | `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` (MB-06) | also a long wrapping text at each scale | AC-001 names it, and no real-scale case types a text that wraps |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- As round 1: a released desktop app hosts a fixture application built with the commit's SDK. The fix reaches users this way (the application is built again; AutoByteus needs no change).
- Web-equivalent behavior: the whole change. Shell-specific: the window's zoom.
- The user's running app is not touched: isolated instance, own display, `env -i`.

## Live Environment And Fixture Plan

- Xvnc; isolated instance; import the fixture packages; desktop journeys; enable phone access, pair; phone journeys; stop.
- Evidence: measured box geometry as JSON, and screenshots.
- Owned processes: Xvnc, the isolated instance, headless browsers; scratch folder `scratch-59-api-e2e`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| A real iPhone or Android phone, a real Safari, macOS, Windows, a physical scaled screen | no device or system here | low: WebKit, a narrow Chrome and real device scale factors are run | `No` — not required by any criterion | listed as residual |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| A text in the box while its width changes | decided: outside the ticket | SR-002, FU-004 | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (one update; one `TESTING.md` rule)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the unchanged probe was run at `fefad63c3e` before this rewrite (97 of 97), and API-07 was started while it was written. Neither changes the repository.
