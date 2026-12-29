# API/E2E Execution Coverage Report — chat-answer-images-1002

**Result: `Pass` (round 3).** The fault of round 2 is fixed. A picture that arrives after a finger touched text that was
still being written now shows without another touch: at the latest message and above a reader who swiped up, after a
rest and after a swipe, in Chromium (7 rounds) and on the iOS 26.1 simulator (9 rounds). A drag on iOS while pictures
arrive does not move the line being read.

Not run: a real iPhone or Android phone; a touch the iOS system takes over (component test and Chromium only); a real
model.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-003`
- Test progress log: `api-e2e-test-progress.md` (times in UTC)
- Round and trigger: 3; implementation's handoff IR-003 (SR-004, after CRR-002) for direct API/E2E
- Prior round reviewed: 2 (`API-REV-002`, `Fail`, 79%)
- Base merged since the prior round: `No`. `origin/personal` is at `db7a7106bc`, 98 commits past `1b88350f44`. A trial
  merge has one conflict, in `docs/design-cases.md`; `autobyteus-web/docs/remote_access.md` merges by itself. No other
  file changed on both sides.
- Deviations from the investigation's plan: API-18 and API-20 reuse the implementation's runs. In iOS round 1 the finger
  lifted before the text was redrawn, so its end was heard; round 6 is the resting round at the latest message that
  meets the failing condition.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images/tickets/in-progress/chat-answer-images-1002/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route` (no durable test changed by API/E2E)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `f40b797d67` (app source `9e53dc45b7`), round 2 | macOS (Darwin 25.6.0) arm64 | Node v22.23.1, Vitest, repository gates | `env -i` |
| ENV-2 | same; phone bundle built at `6c59e01de6` | same | phone page `/mobile`, production bundle; Chrome 159.0.8154.113 and Playwright WebKit 26.0 | 390x844, touch; paired phone; test-owned node on loopback, temporary data root; scripted model |
| ENV-3 | same; app packaged at `6c59e01de6` | same | packaged desktop app, isolated instance | window bound to a second test-owned node, connected with its setup code |
| ENV-4 | as ENV-2 | iOS 26.1 simulator (iPhone 17), own, deleted | the phone page in a `WKWebView` | touches by XCUITest |
| ENV-5 | `311457ade6` (app source `3f842d9a52`), round 3 | macOS (Darwin 25.6.0) arm64 | Node v22.23.1, Vitest, repository gates | `env -i` |
| ENV-6 | same; phone bundle built from `3f842d9a52` | same | as ENV-2 | as ENV-2; in API-16 the picture read is held until the answer has ended; a piece every 120 ms |
| ENV-7 | as ENV-6 | iOS 26.1 simulator (iPhone 17), own, deleted | the phone page in a `WKWebView` | touches by XCUITest; scripted model as ENV-6 |

## Cases

`Kept` rows are round 2 results that still hold: since `f40b797d67` only the feed's handling of the end of a touch, its
new spec and one line of `docs/design-cases.md` changed, and these cases send no touch. `Reused` rows are the
implementation's runs; each file has a header and the line named here.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-006, 007, 008 / AC-010, 014 | web specs that mount the feed or its host | `Reused` IMP-18; `vitest run` of the specs outside its folders and the new touch-end spec | ENV-5 | `Pass` | `IMP-18-web-specs.txt`, `API-01-r3-specs.txt`, `API-01-r2-specs.txt` | `Tests  704 passed (704)`; `Tests  22 passed (22)` | round 2's 7 specs (100 tests) name owners this round did not touch |
| API-02 | AC-005, 008, 009, 010 | web specs | `Reused` IMP-18 for what mounts the feed, IMP-14 for the rest | ENV-5, ENV-1 | `Pass` | `IMP-18-web-specs.txt`, `IMP-14-web-specs.txt` | `704 passed`; `Tests  1773 passed (1773)` | |
| API-03 | AC-011 | gates; server diff | `Reused` IMP-19 | ENV-5 | `Pass` | `IMP-19-gates.txt` | `production errors: 0`; `3764 test files in 80 groups ... OK`; `no new reciprocal folder pair`; server diff `0` | catalog check run again by me: OK |
| API-04 | AC-001, 004, 006, 008, 009 | phone probe | `Reused` IMP-24 (6 cases) and IMP-13 (13 cases) | ENV-5, ENV-2 | `Pass` | `IMP-24-phone-probe.txt`, `IMP-13-phone-probe.txt`, `IMP-13-phone-measurements.txt` | `mobile-shell probe: Pass`; `remoteReads: []` | IMP-24 reran the cases that scroll the feed on `3f842d9a52` |
| API-05 | AC-003, AC-012 (pictures in "Thinking") | packaged app, embedded node | `Reused` IMP-12 | ENV-3 | `Pass` | `IMP-12-desktop-app.txt` | five entries under `live`; `thinking.header.worst: 0` | Kept: no touch |
| API-06 | UC-008 / AC-012 (header) | phone page, both engines | at the latest message tap "Thinking"; second variant: scroll up to the header first | ENV-6 | `Pass` | `API-06-r3-phone-thinking.txt`, `API-16-r3-phone-probe.mjs` | `headerMovedBy 0` four times | run again: a tap goes through the changed handlers |
| API-07 | UC-004 / AC-007 | phone page, both engines | 3 pictures above 30 paragraphs; scroll up before they arrive | ENV-2 | `Pass` | `API-07-r2-phone-reader-position.txt`, `API-07-r2-webkit-reader-position-sheet.jpg` | `movedBy 0` (WebKit), every frame 0 and 0.5 px | Kept |
| API-08 | UC-001 / REQ-001, 003 | phone page, both engines | png, jpg, gif, webp, svg; leave while they load; open again | ENV-2 | `Pass` | `API-08-r2-phone-formats-and-leave.txt`, `API-08-r2-after-return-sheet.jpg` | `readsWhileAway 0`; five entries 320x200 | Kept |
| API-09 | UC-002 / AC-002, 005, 008 | desktop window bound to another node | live answer with 7 pictures and a missing one; reload, open again | ENV-3 | `Pass` | `API-09-r2-desktop-other-node.txt`, `API-09-r2-desktop-live.jpg`, `API-09-10-r2-desktop-sheet.jpg`, `API-09-10-desktop-probe.mjs` | every line `ok` | Kept |
| API-10 | UC-008 / AC-012 | packaged desktop app | API-06 in the window of API-09 | ENV-3 | `Pass` | `API-09-r2-desktop-other-node.txt`, `API-09-10-r2-desktop-sheet.jpg` | `headerMovedBy 0` | Kept |
| API-11 | UC-008 / AC-012 (line read) | phone page, both engines | `Reused` IMP-09 `openedThinking` | ENV-2 | `Pass` | `IMP-09-phone-page.txt` | `headerMovedByTap 0` | Kept |
| API-12 | UC-008 / AC-012 ("Full message") | phone page, both engines | `Reused` IMP-10 `fullMessageAtLatest` | ENV-2 | `Pass` | `IMP-10-phone-extra.txt` | toggle `worstMove 0` | Kept |
| API-13 | UC-004 / AC-006, 007, 013 | iOS simulator | drag while pictures arrive above, with its control; a finger held at the latest message. Fling: `Reused` IMP-23 | ENV-7, ENV-5 | `Pass` | `API-13-r3-ios-drag.txt`, `IMP-23-ios-drag.txt` | `line moved by the pictures: 0.0 px`; the `spacer` control jumps 256 px; at latest `at most 12` from the end | |
| API-14 | UC-007 / AC-010 | file preview, phone | a chat link to a Markdown file with a large, a missing and an SVG picture | ENV-2 | `Pass` | `API-14-r2-phone-file-preview.txt`, `API-14-r2-file-preview-sheet.jpg` | large one 900x600, `gone` `load-failed` | Kept |
| API-15 | UC-004 / AC-006 | phone page, both engines | `Reused` IMP-09 `picturesLastAtLatest`, IMP-10 `namedTwiceAtLatest` | ENV-2 | `Pass` | `IMP-09-phone-page.txt`, `IMP-10-phone-extra.txt` | `worstFromBottom 12` | Kept |
| API-16 | UC-001, 004 / AC-014, REQ-003 | phone page: Chromium; iOS simulator | while the answer is being written, rest or swipe on its text and lift; the picture then arrives, at the latest message or above a reader who swiped up. Chromium also `touchCancel`. Control: no touch | ENV-6, ENV-7 | `Pass` (round 2: `Fail`) | `API-16-r3-phone-touch.txt`, `API-16-r3-chromium-sheet.jpg`, `API-16-r3-ios-sheet.jpg`, `API-16-r3-phone-probe.mjs`, `API-16-r3-ios-touch/` | `shown` 157 to 322 ms (Chromium), 100 to 202 ms (iOS); `heard` holds no end while the touched element is off the page; reader line moved 0.5 px (Chromium), 0 (iOS) | |
| API-17 | UC-004 / AC-007 | phone page, both engines | 60 turns; read a line under an older page's 3 pictures while they arrive | ENV-2 | `Pass` | `API-17-r2-phone-older-page.txt`, `API-17-r2-webkit-older-page-sheet.jpg` | every frame 0.5 px (Chromium), 0 (WebKit) | Kept |
| API-18 | AC-014 | iOS simulator, a count | `Reused` IMP-22: 120 swipes on text being written | ENV-5 | `Pass` | `IMP-22-ios-swipes.txt` | on `3f842d9a52` `lost 0` twice (60 each); 4 and 5 lost before the element was held | a single run cannot show this rare case |
| API-20 | AC-014 | the new spec, with and without the change | `Reused` IMP-17 | ENV-5 | `Pass` | `IMP-17-touch-end-specs.txt` | `4 failed \| 2 passed (6)` without; `29 passed` with | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | `Yes` | API-04, API-08 | `Proven` | |
| AC-002 | `Yes` | API-09 | `Proven` | |
| AC-003 | `Yes` | API-05 | `Proven` | |
| AC-004 | `Yes` | API-04 | `Proven` | |
| AC-005 | `Yes` | API-02, API-09 | `Proven` | |
| AC-006 | `Yes` | API-04, API-09, API-13, API-15 | `Proven` | |
| AC-007 | `Yes` | API-07, API-13, API-17 | `Proven` | |
| AC-008 | `Yes` | API-04, API-09; 403 by API-02 | `Proven` | |
| AC-009 | `Yes` | API-04 | `Proven` | |
| AC-010 | `Yes` | API-01, API-02, API-14 | `Proven` | |
| AC-011 | `No` | API-03 | `Proven` | |
| AC-012 | `Yes` | API-05, API-06, API-10, API-11, API-12 | `Proven` | |
| AC-013 | `Yes` | API-13 | `Proven` | |
| AC-014 | `Yes` | API-16, API-18, API-20 | `Proven` | |

AC-014's note on `touchcancel` is shown by the component test (API-20) and in Chromium (API-16); XCUITest cannot make
iOS take a touch over. The criterion's required iOS proof (rest and swipe with a real touch) is complete.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | all 14 criteria proven on the surfaces they name; REQ-003 now met | `touchcancel` not on iOS | a device check |
| Changed-boundary execution directness | 75% | 95% | real bundle, real touches in two engines, the failing condition met and recorded | negligible | — |
| Cross-boundary integration realism and mock gap | 90% | 90% | two real nodes and a real window (round 2, untouched since) | scripted model; second node on loopback | a node on another computer |
| Environment, configuration, identity, fixture fidelity | 90% | 90% | real pairing and setup code; isolated instance; iOS simulator | no real phone | a device check |
| Failure, edge-case, lifecycle, recovery | 75% | 95% | the lost finger-up, cancel, the iOS end that never came (120 swipes), missing file, leaving, older page, drag and fling | two fingers at once not run (same as the base) | — |
| User-surface, browser, desktop-shell | 90% | 95% | every visible fault of rounds 1 and 2 gone on the surface where it showed | desktop with a touch screen not run (same code as Chromium) | — |
| Durable regression coverage quality | 90% | 90% | the touch-end spec fails without the fix; `useKeepPlace`, `useLoadedImages`, renderer specs; `MSP-1002-*` | no spec can see that the feed holds the touched element; the phone probe runs Chrome only | — |

- Overall post-repository confidence: 86%
- Overall final confidence: **93%**
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default target of 95% met: `No`. What is left is a real phone, a real model and a node on another computer; none can be
  reached from here, and no further run on this machine would close it.
- Confidence-limiting residual risks: no real iPhone or Android phone; not run with a real model; "the element is held"
  has no durable guard (a comment at `touchedElement` states why it is there).

## Broader Validation Decision

- Decision: `Required` (run)
- Execution mode: `Browser` (Chromium, WebKit), iOS simulator
- Gap it addressed: happy-dom has no layout, scrolling or real touch dispatch, and cannot show iOS dropping the end of a
  touch.
- Browser validation needed: yes; API-16 is visible only with real touch dispatch.

## Desktop Application Validation

- Approach: round 2's results kept (isolated instance of the worktree's packaged app and a test-owned node). Not run
  again: this round's change acts only on touch events.
- Effect on any already-running desktop application: `None`.
- Not directly proven: a node on another computer; a desktop with a touch screen.

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy behaviour observed in implementation: `No`
- Durable coverage added or retained only for compatibility behaviour: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, moved or removed by API/E2E this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | scripted OpenAI-compatible endpoint on loopback; a piece every 120 ms in API-16 | the behaviour is how an answer renders | not measured with a real model |
| iPhone | iOS 26.1 simulator (`WKWebView`, XCUITest touches); Playwright WebKit 26.0 | no device | a real device and Safari's own chrome not run |
| Android phone | Google Chrome, 390x844, CDP touch events | no device | Android Chrome not run |
| Slow link | picture reads held (API-07, 08, 14, 16, 17) | repeatable order | real arrival varies |
| Other computer | second node on loopback | one machine | the window reads it as sharing the computer |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes and harnesses, scratch folders of rounds 2 and 3 | `Yes` | copied into `evidence/`, folders removed | removed |
| Simulators `api1002-touch`, `api1002-r3` | `Yes` | `simctl shutdown`, `delete` | deleted |
| Test nodes, temp data roots, browsers | `Yes` | stopped and removed by each probe | `rootRemoved: true`; no process of this run left |
| Isolated app instance (round 2) | `Yes` | stopped by the probe | `isolated-app list` empty |

## Preliminary Classification

`N/A` — no failure.

## Latest Authoritative Result

- Result: `Pass`
- Final confidence: 93%
- Criteria not proven: none
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (direct route, `Medium` / `Low`)
- Notes: follow-ups unchanged this round. For delivery: the base has moved (above); the ticket ends with the merge into
  `personal`, its verification and cleanup, with no release without Ryan's word.
