# API/E2E Execution Coverage Report — chat-answer-images-1002

**Result: `Fail`.** The pictures show on every surface that was run. Two things move the reader of a conversation:

1. **A section the person opens at the latest message leaves the screen** (API-06 phone, API-10 desktop). New with this
   change; the base phone page keeps it in place.
2. **A reader who scrolled up is moved on WebKit** when pictures above arrive (API-07): 660 px. AC-007 is not met on
   the iPhone's engine.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md` (times in UTC)
- Round and trigger: 1; implementation's handoff for direct API/E2E
- Prior round reviewed: none
- Base merged since the prior round: `No` (`origin/personal` still `1b88350f44`)
- Deviations from the investigation's plan: `None` in what was proven. API-06 was run twice: the first run's probe did
  not forward the WebSocket through its proxy (WebKit showed an empty conversation), so only the second run counts.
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
| ENV-1 | `50e2038980` | macOS (Darwin 25.6.0) arm64 | Node v22.23.1, Vitest, repository gates | `env -i` |
| ENV-2 | `50e2038980` (app source `aeb4407e0d`; bundle built at `d80ebea5e7`); base `1b88350f44` for API-06 | same | phone page `/mobile`, production bundle; Chrome 159.0.8154.113 and Playwright WebKit 26.0 | 390x844, touch; paired phone; test-owned node on loopback, temporary data root; scripted model |
| ENV-3 | `50e2038980`; app packaged at `52cd33cc08` (no app source change since) | same | packaged desktop app, isolated instance | window bound to a second test-owned node on loopback, connected with its setup code |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-006, 007 / AC-010 | web specs that mount a changed component | `vitest run` on the search-hit specs (command in the file) | ENV-1 | `Pass` | `API-01-search-hit-specs.txt` | `Test Files  65 passed (65)`, `Tests  746 passed (746)` | |
| API-02 | AC-005, 008, 009, 010 | web specs | `Reused` IMP-03, IMP-06 | | `Pass` | | | no app source change since they ran; the moved spec ran after its move (IMP-06) |
| API-03 | AC-011 | gates | `pnpm check:module-cycles --ticket`; server diff; `pnpm check:test-catalog` | ENV-1 | `Pass` | `API-03-gates.txt` | `files changed under autobyteus-server-ts and autobyteus-ts: 0`; `3762 test files in 80 groups ... OK` | no new reciprocal pair; the two review notes (new edges inside cyclic groups) are accepted |
| API-04 | UC-001, 002, 004, 005 / AC-001, 002, 004–009 | phone probe | `Reused` IMP-02, IMP-07 | | `Pass` | | | no app source change since. Limit: its scrolled-up reader reads above content that arrives **below** him (`fromBottom` 512 → 1386), so it does not test pictures loading above a reading position (API-07 does) |
| API-05 | UC-003 / AC-003 | packaged app, embedded node | `Reused` IMP-05 | | `Pass` | | | app built at `52cd33cc08`; no app source change since |
| API-06 | UC-004 / REQ-004 (preserved behaviour) | phone page, base and head | at the latest message, tap "Thinking" of the last answer (30 lines, short reply); second variant: scroll up to the header first (long reply) | ENV-2 | `Fail` | `API-06-phone-thinking.txt`, `API-06-phone-thinking-sheet.jpg`, `API-06-08-phone-probe.mjs` | `THINKSHORT.headerMovedBy`: `chromium-head` -1783, `webkit-head` -1769, `chromium-base` 0, `webkit-base` 0; in the sheet the head's panel shows the end of the reasoning, the header is gone | the scrolled-up variant is unchanged on both (0 px). The 401 lines in this file carry no address; API-08 records the same page's as `/favicon.ico` |
| API-07 | UC-004 / AC-007, REQ-004 | phone page, Chromium and WebKit | answer with 3 pictures above 30 paragraphs; scroll up 600 px before the pictures arrive (each answer held 1.5 s) | ENV-2 | `Fail` | `API-07-phone-reader-position.txt`, `API-07-phone-reader-position-sheet.jpg` | `webkit-head` `"movedBy": 660`, `topByPicturesShown` 369 → 589 → 809 → 1029, `"anchorSupported": false`; `chromium-head` `"movedBy": 0` | the read line leaves the screen on WebKit |
| API-08 | UC-001 / REQ-001, 003 | phone page, both engines | png, jpg, gif, webp, svg; leave after the first shows; open again | ENV-2 | `Pass` | `API-08-phone-formats-and-leave.txt`, `API-08-phone-webkit-after-return.jpg` | `"readsWhileAway": 0`; five entries 320x200 in `afterReturn`; `"keyInUrl": false` throughout | the read in flight when leaving finishes; none starts after it |
| API-09 | UC-002 / AC-002, 005, 008 | desktop window bound to another node | add the node, connect with its setup code, `openNodeWindow`; live answer with 7 pictures and a missing one; reload, open the run again | ENV-3 | `Pass` | `API-09-desktop-other-node.txt`, `API-09-desktop-live.jpg`, `API-09-desktop-reopened.jpg`, `API-09-desktop-missing-picture.jpg`, `API-09-10-desktop-probe.mjs` | every `API-09 …` check `"ok": true`; each picture `"from": "other-node"`, `/rest/node-files/content`; `framesWithoutAShownPicture` all 0; `farthest: 28` | the window reports `nodeSharesThisComputer: true` (loopback); the picture rule does not read it, and no picture was read from disk. Observation, no requirement on it: the missing file was asked for 6 times while the answer grew (once when reopened) |
| API-10 | UC-004 (preserved behaviour) | packaged desktop app | API-06 in the desktop window of API-09 | ENV-3 | `Fail` | `API-09-desktop-other-node.txt`, `API-10-desktop-thinking-sheet.jpg` | `"headerMovedBy": -1943`, `headerOnScreen` true → false | same cause as API-06. No base desktop app was packaged; the base comparison is API-06's (same feed component) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | `Yes` | API-04, API-08 | `Proven` | |
| AC-002 | `Yes` | API-09 (real window), API-04 | `Proven` | |
| AC-003 | `Yes` | API-05 | `Proven` | |
| AC-004 | `Yes` | API-04 (8 Mbit/s: 1.9, 3.6, 5.5, 7.2 s) | `Proven` | |
| AC-005 | `Yes` | API-02, API-04, API-09 | `Proven` | |
| AC-006 | `Yes` | API-04, API-09 | `Proven` | |
| AC-007 | `Yes` | API-07 (Chromium only: 0 px) | `Not Proven` — fails on WebKit 26.0 | |
| AC-008 | `Yes` | API-04, API-09; 403 by API-02 | `Proven` | |
| AC-009 | `Yes` | API-04 (`remoteReads: []`) | `Proven` | |
| AC-010 | `Yes` | API-01, API-02 | `Proven` | |
| AC-011 | `No` | API-03 | `Proven` | |

API-06 / API-10 breaks behaviour no criterion names: what the feed did before when the person opens a section.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | API-01..10 | AC-007 fails | the fix, then API-07 again |
| Changed-boundary execution directness | 60% | 95% | real bundle, app, nodes, routes (API-04..10) | negligible | — |
| Cross-boundary integration realism and mock gap | 50% | 90% | API-09 two real nodes and a real window | scripted model; second node on loopback | a node on another computer |
| Environment, configuration, identity, fixture fidelity | 60% | 90% | real pairing and setup code; isolated instance | no real phone; WebKit stands in for iPhone | a device check |
| Failure, edge-case, lifecycle, recovery | 75% | 75% | missing file, leaving, formats pass | the feed under a height change the person or a late picture causes fails | the fix |
| User-surface, browser, desktop-shell | 40% | 50% | API-06..10 | two visible failures | the fix |
| Durable regression coverage quality | 75% | 75% | the ticket's specs and phone cases | nothing durable covers either failure; the phone probe runs Chrome only | cases in the next round |

- Overall post-repository confidence: 59%
- Overall final confidence: **75%**
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `No` (AC-007)
- Any final applicable category below `90%`: `Yes` — requirement proof, failure/edge, user surface, durable coverage
- Default target of 95% met: `No`
- Confidence-limiting residual risks: the two failures; no real iPhone or Android phone.

## Broader Validation Decision

- Decision: `Required` (run)
- Execution mode: `Browser` (Chromium, WebKit) and `Project Desktop Validation`
- Gap it addressed: happy-dom has no layout or scrolling; the phone probe runs Chrome only; no real window bound to
  another node had been run.
- Browser validation needed: yes; both failures are visible only there.

## Desktop Application Validation

- Approach: isolated instance of the worktree's packaged app, plus a test-owned node added and opened as a user does.
- Web-equivalent behaviour: API-09 rendering and feed position, API-10. Shell-specific: API-09 (the window attaches the
  other node's credential to picture requests: every request carried it in the header, none in an address), API-05.
- Effect on any already-running desktop application: `None`.
- Not directly proven: a node on another computer.

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy behaviour observed in implementation: `No`
- Durable coverage added or retained only for compatibility behaviour: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, moved or removed by API/E2E this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | scripted OpenAI-compatible endpoint on loopback | the behaviour is how an answer renders; no provider needed | none for rendering |
| iPhone | Playwright WebKit 26.0 with a phone's viewport | no device | the shipped iOS engine may differ; iOS 27 reportedly adds scroll anchoring (not tested) |
| Slow link | each picture answer held 1.5 s (API-07, 08) | makes the order of events repeatable | real arrival varies; IMP-02 measured 1.7–1.9 s per picture at 8 Mbit/s |
| Other computer | second node on loopback | one machine | the window reads it as sharing the computer |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe scripts, scratch folder `/private/tmp/1002-api.PGdx8e` | `Yes` | copied into `evidence/`, folder removed | removed |
| Base checkout (`1b88350f44`, detached worktree) | `Yes` | `git worktree remove` | removed |
| Test nodes, temp data roots, browsers | `Yes` | stopped and removed by each probe | `rootRemoved: true`; no process of this run left |
| Isolated app instance | `Yes` | `isolated-app stop` | data root removed, ports released; `isolated-app list` empty |

## Preliminary Classification

**`Design Impact`** for both failures; recommended owner: Solution Designer.

- **API-06 / API-10.** The implementation follows design follow rule 3: on every change of the content's height, a
  following feed scrolls to the bottom. A section the person opens is such a change, so what they opened it to read is
  scrolled away. The requirements ask to follow arriving content (REQ-004 names pictures), not this. The design has to
  say what a change the person makes does. Code: `composables/workspace/useLatestEdgeFollow.ts` (`ResizeObserver`).
  Held, delayed or scripted: the model's reasoning and reply are scripted; nothing held.
- **API-07.** The design holds a scrolled-up reader only by not scrolling; that works where the browser anchors the
  scroll position. WebKit 26.0 does not (`CSS.supports('overflow-anchor','auto')` false), so content that loads above
  the reader pushes the text down. The design has to say who holds the position there, or the requirement has to be
  narrowed with the user's approval. Held, delayed or scripted: each picture answer held 1.5 s. The iOS app is a
  WKWebView on the node's page (iOS 17.0 up). WebKit's notes for Safari 27 announce scroll anchoring
  (https://webkit.org/blog/18325/webkit-features-for-safari-27-0/), so this is expected to affect iOS 26 and earlier;
  not tested on any device.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-007
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer (failure-origin review confirms)
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: follow-up FU-005 recorded (a picture path in a message received from an agent on another node, shown in a local
  run, is read from this node; read in code, not run).
