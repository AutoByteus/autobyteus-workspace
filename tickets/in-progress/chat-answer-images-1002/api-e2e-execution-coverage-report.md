# API/E2E Execution Coverage Report — chat-answer-images-1002

**Result: `Fail` (round 2).** The faults of round 1 are fixed. One new fault remains:

- On the phone, a finger that touches text **while the answer is still being written** is never heard lifting. A picture
  that arrives afterwards at the latest message stays a broken-picture placeholder with its name, also after the answer
  has finished, until the person touches the screen again (API-16; REQ-003, UC-001). Seen in Chromium and with real
  touches on iOS 26.1.

Fixed since round 1: opening "Thinking" at the latest message leaves its header where it was, phone and desktop
(API-06, API-10); a reader above arriving pictures is not moved on WebKit (API-07).

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md` (times in UTC)
- Round and trigger: 2; implementation's handoff IR-002 (SR-003, after CRR-001) for direct API/E2E
- Prior round reviewed: 1 (`API-REV-001`, `Fail`, 75%)
- Base merged since the prior round: `No`. `origin/personal` is at `554a1c0a34`, 47 commits past `1b88350f44`; the only
  files both sides changed are `autobyteus-web/docs/remote_access.md` and `docs/design-cases.md`.
- Deviations from the investigation's plan: API-16 got its own iOS simulator run after Chromium reproduced it. API-17 ran
  WebKit with `isMobile: false` (needed for `mouse.wheel`). The first two iOS rounds did not start under machine load
  and were repeated by the last two.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images/tickets/in-progress/chat-answer-images-1002/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Applicable` (result is `Fail`; no durable test changed by API/E2E)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `f40b797d67` (app source `9e53dc45b7`) | macOS (Darwin 25.6.0) arm64 | Node v22.23.1, Vitest, repository gates | `env -i` |
| ENV-2 | same; phone bundle built at `6c59e01de6` | same | phone page `/mobile`, production bundle; Chrome 159.0.8154.113 and Playwright WebKit 26.0 | 390x844, touch; paired phone; test-owned node on loopback, temporary data root; scripted model |
| ENV-3 | same; app packaged at `6c59e01de6` | same | packaged desktop app, isolated instance | window bound to a second test-owned node, connected with its setup code |
| ENV-4 | as ENV-2 | iOS 26.1 simulator (iPhone 17), own, deleted | the phone page in a `WKWebView` | touches by XCUITest; scripted model writing a piece every 200 ms |

## Cases

`Reused` rows are the implementation's runs on `6c59e01de6`; no app source changed after `9e53dc45b7`, and each file has
a header and the line named here.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-006, 007 / AC-010 | web specs | `vitest run` on the 7 specs naming a changed owner that IMP-14 did not run | ENV-1 | `Pass` | `API-01-r2-specs.txt` | `Test Files  7 passed (7)`, `Tests  100 passed (100)` | |
| API-02 | AC-005, 008, 009, 010 | web specs | `Reused` IMP-14 | ENV-1 | `Pass` | `IMP-14-web-specs.txt` | `Test Files  192 passed (192)`, `Tests  1773 passed (1773)` | |
| API-03 | AC-011 | gates; server diff | `Reused` IMP-15; `git diff --name-only 1b88350f44 f40b797d67 -- autobyteus-server-ts/src autobyteus-ts/src` | ENV-1 | `Pass` | `IMP-15-gates.txt` | `production errors: 0`; `3763 test files in 80 groups ... OK`; `no new reciprocal folder pair`; the server diff lists 0 files | |
| API-04 | AC-001, 004, 006, 008, 009 | phone probe | `Reused` IMP-13 (13 cases) | ENV-2 | `Pass` | `IMP-13-phone-probe.txt`, `IMP-13-phone-measurements.txt` | `mobile-shell probe: Pass`; `arrivedAt` in order; `remoteReads: []` | |
| API-05 | AC-003, AC-012 (desktop, pictures in "Thinking") | packaged app, embedded node | `Reused` IMP-12 | ENV-3 | `Pass` | `IMP-12-desktop-app.txt` | five entries under `live`; `thinking.header.worst: 0`, `line.worst: 0.1875` | |
| API-06 | UC-008 / AC-012 (header) | phone page, both engines | at the latest message tap "Thinking"; second variant: scroll up to the header first | ENV-2 | `Pass` (round 1: `Fail`) | `API-06-r2-phone-thinking.txt`, `API-06-r2-phone-thinking-sheet.jpg`, `API-06-17-r2-phone-probe.mjs` | `headerMovedBy 0` four times (round 1: -1783, -1769) | |
| API-07 | UC-004 / AC-007 | phone page, both engines | 3 pictures above 30 paragraphs; scroll up 600 px before they arrive (each held 1.5 s) | ENV-2 | `Pass` (round 1: `Fail`) | `API-07-r2-phone-reader-position.txt`, `API-07-r2-webkit-reader-position-sheet.jpg` | `webkit-head` `movedBy 0` (round 1: 660), `anchorSupported false`; every frame 0 and 0.5 px | |
| API-08 | UC-001 / REQ-001, 003 | phone page, both engines | png, jpg, gif, webp, svg; leave while they load; open again | ENV-2 | `Pass` | `API-08-r2-phone-formats-and-leave.txt`, `API-08-r2-after-return-sheet.jpg` | `readsWhileAway 0`; five entries 320x200; `keyInUrl false` | |
| API-09 | UC-002 / AC-002, 005, 008 | desktop window bound to another node | live answer with 7 pictures and a missing one; reload, open again | ENV-3 | `Pass` | `API-09-r2-desktop-other-node.txt`, `API-09-r2-desktop-live.jpg`, `API-09-10-r2-desktop-sheet.jpg`, `API-09-10-desktop-probe.mjs` | every line `ok`; one read per picture, `gone.png` too (round 1: 6) | |
| API-10 | UC-008 / AC-012 | packaged desktop app | API-06 in the window of API-09 | ENV-3 | `Pass` (round 1: `Fail`) | `API-09-r2-desktop-other-node.txt`, `API-09-10-r2-desktop-sheet.jpg` | `headerMovedBy 0` (round 1: -1943) | |
| API-11 | UC-008 / AC-012 (line read) | phone page, both engines | `Reused` IMP-09 `openedThinking` | ENV-2 | `Pass` | `IMP-09-phone-page.txt` | `headerMovedByTap 0`; `lineMovedByPictures` 1 and 0 | |
| API-12 | UC-008 / AC-012 ("Full message") | phone page, both engines | `Reused` IMP-10 `fullMessageAtLatest` | ENV-2 | `Pass` | `IMP-10-phone-extra.txt` | toggle `worstMove 0` | |
| API-13 | UC-004 / AC-013 | iOS simulator | `Reused` IMP-11 (drag, fling, at latest) | ENV-4 | `Pass` | `IMP-11-ios-phone-page.txt` | `line moved by the pictures: 0.0 px`; the `spacer` control jumps 253 and 275 px | |
| API-14 | UC-007 / AC-010 | file preview, phone | a chat link to a Markdown file with a large (held 2.5 s), a missing and an SVG picture | ENV-2 | `Pass` | `API-14-r2-phone-file-preview.txt`, `API-14-r2-file-preview-sheet.jpg` | large one 900x600, `gone` `load-failed`, `keyInHeader true` | the base loader also read one after another (read in code) |
| API-15 | UC-004 / AC-006 | phone page, both engines | `Reused` IMP-09 `picturesLastAtLatest`, IMP-10 `namedTwiceAtLatest` | ENV-2 | `Pass` | `IMP-09-phone-page.txt`, `IMP-10-phone-extra.txt` | `worstFromBottom 12` | |
| API-16 | UC-001, 004 / REQ-003 | phone page; iOS simulator | while the answer is being written, at the latest message, touch the text and lift; a picture comes later in the answer. Controls: the same touch on finished text; no touch | ENV-2, ENV-4 | `Fail` | `API-16-touch-on-written-text.txt`, `API-16-touch-chromium-sheet.jpg`, `API-16-touch-ios-sheet.jpg`, `API-16-ios-touch/`, `API-06-17-r2-phone-probe.mjs` | Chromium `onWrittenText`: `feedEnd 0`, `touchedElementStillOnPage false`, `naturalWidth 0` 5 s after the answer, 900 after another touch. iOS rounds 6 (finger resting 0.4 s) and 7 (swipe): no `feed touchend` for the first touch, `naturalWidth 0`, then 900 | controls (rounds 4, 5; `onStillText`, `noTouch`) show the picture. A quick tap (71 ms, round 3) lifted before the next piece and was heard |
| API-17 | UC-004 / AC-007 | phone page, both engines | 60 turns; scroll up until the older page loads; read a line under its 3 pictures while they arrive | ENV-2 | `Pass` | `API-17-r2-phone-older-page.txt`, `API-17-r2-webkit-older-page-sheet.jpg` | every frame 0.5 px (Chromium), 0 (WebKit) | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | `Yes` | API-04, API-08 | `Proven` | |
| AC-002 | `Yes` | API-09 | `Proven` | |
| AC-003 | `Yes` | API-05 | `Proven` | |
| AC-004 | `Yes` | API-04 | `Proven` | |
| AC-005 | `Yes` | API-02, API-09 | `Proven` | |
| AC-006 | `Yes` | API-04, API-09, API-15 | `Proven` | |
| AC-007 | `Yes` | API-07, API-17 | `Proven` | |
| AC-008 | `Yes` | API-04, API-09; 403 by API-02 | `Proven` | |
| AC-009 | `Yes` | API-04 | `Proven` | |
| AC-010 | `Yes` | API-01, API-02, API-14 | `Proven` | |
| AC-011 | `No` | API-03 | `Proven` | |
| AC-012 | `Yes` | API-05, API-06, API-10, API-11, API-12 | `Proven` | |
| AC-013 | `Yes` | API-13 | `Proven` | |

**REQ-003 is not met in one sequence no criterion names** (API-16). REQ-003 lets a picture wait only when it is above
what the person sees, and only until the finger is up. Here it is on the screen, the finger is up, and it waits.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 50% | all 13 criteria have direct proof | a Must requirement (REQ-003) fails | the fix, then API-16 again |
| Changed-boundary execution directness | 60% | 95% | real bundle, app, nodes, routes, real iOS touches | negligible | — |
| Cross-boundary integration realism and mock gap | 50% | 90% | two real nodes and a real window | scripted model; second node on loopback | a node on another computer |
| Environment, configuration, identity, fixture fidelity | 60% | 90% | real pairing and setup code; isolated instance; iOS simulator | no real phone | a device check |
| Failure, edge-case, lifecycle, recovery | 75% | 75% | missing file, leaving, older page, drag and fling pass | a touch during writing leaves the feed's finger state wrong | the fix |
| User-surface, browser, desktop-shell | 50% | 75% | round 1's two visible faults gone on every surface | one visible fault on the phone | the fix |
| Durable regression coverage quality | 75% | 75% | `useKeepPlace`, `useLoadedImages`, renderer specs; `MSP-1002-*` | nothing durable covers a lost finger-up; the phone probe runs Chrome only | a feed spec for API-16 |

- Overall post-repository confidence: 61%
- Overall final confidence: **79%**
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes` (REQ-003 is nonetheless broken, above)
- Any final applicable category below `90%`: `Yes` — requirement proof, failure/edge, user surface, durable coverage
- Default target of 95% met: `No`
- Confidence-limiting residual risks: API-16; no real iPhone or Android phone (Chromium stands in for Android); not run
  with a real model.

## Broader Validation Decision

- Decision: `Required` (run)
- Execution mode: `Browser` (Chromium, WebKit), iOS simulator, `Project Desktop Validation`
- Gap it addressed: happy-dom has no layout, scrolling or touch dispatch; the phone probe runs Chrome only.
- Browser validation needed: yes; API-16 is visible only with real touch dispatch.

## Desktop Application Validation

- Approach: isolated instance of the worktree's packaged app, plus a test-owned node added and opened as a user does.
- Web-equivalent behaviour: API-09 rendering and feed position, API-10. Shell-specific: API-09 (credential on picture
  requests in a header), API-05.
- Effect on any already-running desktop application: `None`.
- Not directly proven: a node on another computer; a desktop with a touch screen (API-16's cause is shared code, not run).

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy behaviour observed in implementation: `No`
- Durable coverage added or retained only for compatibility behaviour: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, moved or removed by API/E2E this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | scripted OpenAI-compatible endpoint on loopback; pieces every 120 or 200 ms in API-16 | the behaviour is how an answer renders | API-16 needs only that a piece arrives while the finger is down; not measured with a real model |
| iPhone | iOS 26.1 simulator (`WKWebView`, XCUITest touches); Playwright WebKit 26.0 | no device | a real device and Safari's own chrome not run |
| Android phone | Google Chrome, 390x844, CDP touch events | no device | Android Chrome not run |
| Slow link | picture answers held (API-07, 08, 14, 17) | repeatable order | real arrival varies |
| Other computer | second node on loopback | one machine | the window reads it as sharing the computer |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes and harness, scratch folder `/private/tmp/1002-api2.SrbVKa` | `Yes` | copied into `evidence/`, folder removed | removed |
| Simulator `api1002-touch` | `Yes` | `simctl shutdown`, `delete` | deleted |
| Test nodes, temp data roots, browsers | `Yes` | stopped and removed by each probe | `rootRemoved: true`; no process of this run left |
| Isolated app instance | `Yes` | stopped by the probe | `isolated-app list` empty |

## Preliminary Classification

**`Design Impact`**, recommended owner: Solution Designer (failure-origin review confirms; it may judge it a `Local Fix`).

- The design passes the feed's `activeTouch` to `provideKeepPlace` as "a finger is on the feed", and a picture at the
  latest message waits while it is true. `activeTouch` is set on `touchstart` and cleared by a `touchend` or
  `touchcancel` that reaches the feed (also by window blur or the page being hidden).
- Text being written is replaced with every piece (`MarkdownRenderer`, `v-html`). A lift is delivered to the touched
  node; once that node is out of the page it no longer reaches the feed, so `activeTouch` stays true until a later touch.
- The base has the same flag (read in code, not run): it can hold the gate for loading an earlier page until the next touch.
  Pictures waiting on it are new with this change.
- A fix looks small (for example, listening for the end on the touch's own target), but it changes the feed's input
  handling, which the design left as the base's.
- Held, delayed or scripted: the answer's text and its pace. No picture read was held in API-16.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: none; requirement not met: REQ-003 (API-16)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: follow-ups unchanged this round.
