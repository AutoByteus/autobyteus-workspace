# API/E2E Coverage Investigation: autobyteus-59, the application chat's message box

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-001)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (incl. the history rewrite of 2026-12-24)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `evidence/measure.mjs.txt`, `evidence/IMP-03-*`
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md` (IR-001)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report / Code Review Revision Record: `N/A — not applicable` (direct route)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: `/implementation_engineer`, "autobyteus-59 is implemented and ready for API/E2E (direct route)"; `/solution_designer`, rewritten history (fix is now `6cbd4cec65`, was `6c268cee85`)
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this document

## Current Requirement And Design Basis

The ready-made agent chat of `@autobyteus/application-frontend-sdk/agent-chat` must show a message box that is as high as its text (one line 44 px wide / 45 px narrow, at most 168 px), with a scrollbar only past the limit, whether or not the application's page sets `border-box` (REQ-001 to 003, AC-001 to 003). The design changes two places: `.abc-input` (own box model, 10 px top and bottom padding) and `grow()` (counts the border). Size Small, risk Low.

Commit under test: `85ae6c2ea5` (head). `git diff 6c268cee85 6cbd4cec65` outside `tickets/` is empty, and `git diff 6cbd4cec65 HEAD` changes only `tickets/`, so results made on `6c268cee85` still hold.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 (changed), UC-002 (passing through).
- Real-use scenarios added: the user's zoom level or screen scaling, and another browser engine (API-03, DESK-02, PHONE-02), under UC-001.
- Scenarios that fit no listed use case: the panel gets narrower while a draft is in the box (window resized, phone rotated) — DESK-03, see Ambiguities.
- Scenarios the designer rejected: a page that styles `.abc-*` itself.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 the box fits its text | `Changed` | SR-001, E3/E4, IMP-01/02 | Prove in a real application page on desktop and phone, not only on a bare page |
| UC-002 microphone, Send, Stop beside the box | `Passing through` | IMP-03, IMP-04 | Same place and size as before, checked again in the real page |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | `grow()`, `.abc-input` | message-box probe (Chrome, bare page, 100 %) | zoom/scaling, other engines | throwaway sweep |
| Browser integration / user journey | Yes | the chat inside a sandboxed application page | voice-input probe (real host page, asserts no size) | the box's size in the real page | released desktop app, phone web app |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | the same page in Electron's Chromium | none | Electron's engine and its zoom | released desktop app |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No | — | — | a kept page hidden and shown again (size read while hidden) | phone leave and return |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-59-chat-message-box`
- Project type: pnpm workspace; SDK in TypeScript; web in Nuxt; Electron desktop; server in Node
- Testing guideline: `TESTING.md` (root), with `TEST-CATALOG.md`
- Conflicting or unclear instructions: none found
- Changed build-input paths: `autobyteus-application-frontend-sdk/**` matches; `autobyteus-web/package.json` changes one `test:*` line (not a build input). Fresh-start proof for the SDK is IMP-04 (fresh clone, the release `verify` job's steps) on identical files: reused.
- Required environment variables or secrets: `N/A` — no provider key, no model

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Browser probes", "Rules" | probes own their stack; isolated instances only | never the user's AutoByteus; fresh `--output-dir` |
| `TESTING.md` "Cheap gates" | `check:module-cycles --ticket`, catalog, licensing, hygiene, secret gate | on clean commits |
| `docs/isolated-app-instances.md` | isolated desktop instance | `isolated-app start --app <extracted AppImage>` |
| `application-voice-input-probe.mjs` header | built server and SDK, own node and Nuxt server | `env -i`, temp `HOME` |

| Component / Dependency | Working Directory | Start / Setup Command | Notes | Readiness Check | Stop / Cleanup |
| --- | --- | --- | --- | --- | --- |
| Released desktop app 1.5.21-beta.2 | scratch `app/` | `gh release download`, `--appimage-extract`, `isolated-app start --app` under `env -i` | own Xvnc display | instance reports its ports | `isolated-app stop`, stop Xvnc |
| Built node + Nuxt (voice probe) | worktree | built by the probe | own ports and data | the probe's own waits | the probe removes them |
| Playwright Firefox, WebKit | scratch `browsers/` | `playwright-core install`, three libraries unpacked without sudo | not installed system-wide | launch | delete the folder |

| Data / Fixture / Identity Need | Mechanism | Safety | Cleanup |
| --- | --- | --- | --- |
| An application with the chat | a fixture package whose page is bundled from this checkout's SDK (and once from the base SDK as control); conversation stood in, so no model | invented words only | removed with the instance's data |
| Phone pairing | the instance's own Phone Setup | test instance only | removed with the instance |

## Independent Group Pick

Disclosure: I had already read the handoff's Test Impact Plan when I made this pick, so it is not independent. It was made again from the diff, the requirements and `TEST-CATALOG.md`.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `app-sdks` | the change is in the frontend SDK | — |
| `app-pages` | how applications look to the user; the catalog entry names `agent-chat` | — |
| `others` | every ticket | — |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-sdks` | `Both` | reuse IMP-04 |
| `app-pages` | `Both` | reuse the new probe's result; run and extend the voice probe; journeys |
| `others` | `Both` | reuse IMP-05, IMP-06 |

The search over all tests (`abc-input`, `agent-chat`, `mountAgentChat`) also hits the phone cases `mobile-applications-39-cases.mjs` and `-781-cases.mjs`; no `phone` group change is involved.

## Existing Durable Coverage Inventory

| Path / Test | Current Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `app-pages/application-chat-message-box-probe.mjs` (new) | height and scrollbar on a bare page | AC-001..003 | `Still Valid` | IMP-01 fails on old, IMP-02 passes | extend: screen scaling (API-04) |
| `app-pages/application-voice-input-probe.mjs` | dictation into a real application page | UC-001 "dictates" | `Needs Update` (asserts no size) | header, VI-02 | add VI-16 (API-05) |
| Frontend SDK `agent-chat-*` tests | behavior on a fake DOM, no layout | UC-002 | `Still Valid` | IMP-04 | keep |
| `phone/mobile-applications-39-cases.mjs` | dictation on the phone; reads the box's text | — | `Still Valid` | no size assertion | keep, not run |
| `phone/mobile-applications-781-cases.mjs` | builds a page with the chat entry | — | `Still Valid` | does not drive the box | keep, not run |

## Planned Cases

| Case ID | UC / Criteria | Reality Check | Boundary / Surface | Kind | Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001, AC-002 | `UC-001, as written` | SDK panel, Chrome | `Reused` | IMP-01, IMP-02 | identical source and probe files |
| API-02 | UC-002; AC-003 | `UC-002, as written` | SDK tests, typechecks, gates | `Reused` | IMP-03 to IMP-06 | identical files |
| API-03 | UC-001; REQ-001, REQ-003 | `Passed` | SDK panel in Chrome, Firefox, WebKit at 22 zoom factors, old source as control | `Temporary Probe` | `zoom-sweep.mjs` | 3168 engine runs; engines are not installed for repository probes |
| API-04 | UC-001; AC-001, REQ-001 | `Passed` | real screen scales 125 to 300 % at the three AC sizes | `Durable` | MB-06 in the message-box probe, Chrome started with `--force-device-scale-factor` | first planned with emulated scaling, which passed and missed the fault |
| API-05 | UC-001 (dictates); AC-001, AC-002 | `UC-001, as written` | real application page, web renderer, real node | `Durable` | VI-16 in the voice probe; run the whole probe | dictation grows the box in the real page |
| DESK-01 | UC-001, UC-002; AC-001..003 | `UC-001, as written` | released desktop app, application page | `Journey` | empty, lines, 12 lines, delete, send, close and reopen with a draft; both page box models; old SDK as control | the user saw the fault here |
| DESK-02 | UC-001; REQ-001 | `Passed` | the desktop app's own zoom | `Temporary Probe` | Ctrl+plus / Ctrl+minus steps, measure | real zoom, not emulated |
| DESK-03 | (no use case); REQ-001 | `Passed` | desktop window narrowed with a draft | `Temporary Probe` | type, narrow the window, measure | observation of behavior the ticket did not change |
| PHONE-01 | UC-001, UC-002; AC-001..003 | `UC-001, as written` | phone web app, Chrome with visible scrollbars, 390×720 and 320×575 | `Journey` | as DESK-01, plus leave and return, rotate with a draft | narrow layout; the phone hides a kept page |
| PHONE-02 | UC-001; AC-001 | `Passed` | phone web app, WebKit (iPhone engine) | `Journey` | empty, several lines, 12 lines | Safari's engine in the real app |
| API-06 | — | `UC-001, as written` | cheap gates on the committed state | `Existing Test` | `check:module-cycles --ticket`, `check:test-catalog`, licensing, hygiene, secret gate | TESTING.md |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who, And Why | Coincidences | What The Test Holds Or Scripts | Result |
| --- | --- | --- | --- | --- | --- |
| API-03 | A person who zooms the page or uses Firefox or Safari opens the chat and writes | a user with small or large text | none | zoom reproduced by the device scale factor | `Passed` |
| API-04 | A person on a laptop at 150 % scaling writes a message | Windows default on many laptops | none | device scale factor | `Passed` |
| DESK-02 | The user presses Ctrl+plus or Ctrl+minus, then writes | anyone who changes the text size | none | the real menu keys | `Passed` |
| DESK-03 | The user types a draft, narrows the window or rotates the phone, sends later | ordinary | none | window resize | `Passed` |
| PHONE-02 | An iPhone user opens the application's chat and writes | ordinary | none | WebKit desktop build as the iPhone engine | `Passed` |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why |
| --- | --- | --- |
| API-04 | `autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs` (MB-06) | the probe measures only at 1 device pixel per CSS pixel |
| API-05 | `autobyteus-web/tests/e2e/app-pages/application-voice-input-probe.mjs` (VI-16) | no test measures the box in a real application page |

## Durable Coverage To Update

None beyond the two additions.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron.
- Instructions used: `TESTING.md` "Test layers" and "Rules"; `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the whole change (it lives in the application's own page).
- Shell-specific behavior: the zoom of the desktop window.
- Approach: a released desktop app hosts a fixture application built with the commit's SDK. The fix reaches users exactly this way (the application is built again; AutoByteus needs no change), so no worktree desktop build is needed.
- The user's running app is not touched: isolated instance, own display, `env -i`.

## Live Environment And Fixture Plan

- Order: Xvnc; isolated instance; import the two fixture packages; desktop journeys; enable remote access, pair; phone journeys; stop.
- Evidence: measured box geometry (`clientHeight`, `scrollHeight`, height, scrollbar width) as JSON, and screenshots.
- Owned processes: Xvnc, the isolated instance, headless browsers; scratch folder `scratch-59-api-e2e`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| A real iPhone or Android phone, a real Safari | no device or macOS here | low: WebKit and a narrow Chrome are run | `No` — not required by any criterion | listed as residual |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| A draft in the box while the panel gets narrower is not measured again (unchanged by this ticket; no listed use case names it) | `Design Impact` in the skill's terms, but outside the ticket by `ticket-scope.md`: a follow-up, not a reroute | `implementation-handoff.md` "Known Risks"; DESK-03 | Solution Designer through `follow-ups.md` |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (two additions)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: API-03 was run while this plan was being written (it is a throwaway probe and changes nothing in the repository). What the run changed in the plan: emulated scale factors (API-03, first API-04) do not round layout as real zoom or screen scaling does. After DESK-02 and API-04 failed, DESK-03, PHONE-01 and PHONE-02 were left for the next round, because a new `grow()` changes what they measure.
