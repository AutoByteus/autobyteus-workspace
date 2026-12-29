# Implementation Handoff — chat-answer-images-1002

Paths are under `autobyteus-web/` unless they say otherwise. Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images/tickets/in-progress/chat-answer-images-1002`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review not selected (Medium, Low)
- `requirements-doc.md` (SR-004), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (SR-004), all in the ticket folder
- Supplemental task artifacts: `evidence/SR-003-phone-probe.mjs` (the reproduction, started from), `evidence/SR-003-prototype-source.patch` (reference), `evidence/SR-003-ios-touch-check/` (how to drive a finger), `evidence/SR-004-touch-end-prototype.txt` (this round's change, followed)
- Design review report and architecture review revision record: `N/A — not applicable`
- Triggering rework report: `code-review-report.md`, CRR-002 (CR-3), on `api-e2e-validation-report.md`, API-REV-002 (API-16)

## Current Implementation Summary

A picture an agent names by file path in its answer shows on the phone, in the desktop app, in a window that does not share the node's files, and in a browser. That part is as in round 1.

A picture is loaded off the page first and put in when it is complete. The feed measures, puts it in and corrects its place in one step. A picture above the reader waits until no finger is on the feed and the page is still (round 2).

New in this round: the feed hears the end of a touch at the element the touch began on, and holds that element until then. So a picture that waited for the finger shows, also when the growing answer has replaced the touched text. Nothing else changed.

- Implementation cycle: `Rework`, third round
- Implementation revision record: `implementation-revision-record.md`, `IR-003`
- Related revision IDs: `SR-004`, `CRR-002`, `API-REV-002`; architecture review and delivery: `N/A`
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`, branch `codex/autobyteus-1002-chat-answer-images`, base `origin/personal` `1b88350f44`
- `origin/personal` was 15 commits ahead at `2b3c5294be` (2026-12-29, 12:00 CET). A trial merge has one conflict, in `docs/design-cases.md` (two cases added at the same place); none of its changed files is a source file of this change
- Commits of this round: `c3c25d0f63` the feed and its spec, `3f842d9a52` the feed holds the touched element; then this document and the evidence

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 10 source files against the base, three of them new, all in the web app; no server, route, permission or stored data changed (IMP-19). This round changes one of them, `AgentConversationFeed.vue`. The feed's original spec passes unchanged (IMP-17), and the phone page on iOS shows the picture and does not jump (IMP-21, IMP-23).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Pictures by path show on the phone, one after another | `AgentEventMonitor.vue` (provides `imageResourceResolver`) → `MarkdownRenderer.vue` → `conversationImage.ts` (`managed`) → `useAuthorizedObjectUrlMap` → `GET /rest/node-files/content` with the key in the header → object URL → `useLoadedImages` → `useKeepPlace` | Shown at 1.9, 3.6, 5.4 and 7.1 s at 8 Mbit/s; in an answer still being written, in every later frame (IMP-13) |
| UC-002 | The same in a window that does not share the node's files | The same; without a phone key the route's address is loaded | IMP-13, `MSP-1002-2` |
| UC-003 | The desktop app shows them through the route, no longer from disk | As UC-002 | IMP-12, the packaged app |
| UC-004 | At the latest message the feed stays there; a reader's line stays; a visible picture opens in place | `useKeepPlace.ts`: `provideKeepPlace` in `AgentConversationFeed.vue`, `useKeepPlace` in `MarkdownRenderer.vue` | At most 12 px from the bottom, also with a picture named twice; the reader's line at most 1 px in any frame, Chromium and WebKit (IMP-09, IMP-10); 0.0 px on iOS after a drag and a fling (IMP-11) |
| UC-001, UC-004 (AC-014) | A finger on text being written, lifted or taken over: the waiting picture shows without another touch | `AgentConversationFeed.vue`: `handleTouchStart`, `touchedElement` | Chromium and iOS, at the latest message and above a reader who swiped away from it (IMP-20, IMP-21, IMP-22) |
| UC-005 | A run on another node: nothing is read, icon and name | `conversationImage.ts`: `blocked`, `other-node` | No request (IMP-13) |
| UC-006 | Web, `data:`, `//host`, relative pictures as written | `conversationImage.ts`: `direct` | IMP-14 |
| UC-007 | File previews and message media unchanged | `MarkdownPreviewer.vue` keeps its own resolver, which wins; `MediaSegment.vue` not edited | IMP-14. A preview's picture now shows once it is complete (design, "Putting a picture in") |
| UC-008 | What a person opens stays where they opened it | The feed's follow rule is the base's; `useLatestEdgeFollow.ts` is gone | The tapped header moved 0 px for "Thinking" (IMP-09, IMP-12, IMP-13) and for "Show the full message" (IMP-10) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- This round: `components/workspace/agent/AgentConversationFeed.vue` and its new spec `AgentConversationFeed.touchEnd.spec.ts`
- From round 2, unchanged: `composables/workspace/useKeepPlace.ts`, `composables/useLoadedImages.ts`, `MarkdownRenderer.vue`
- Removed: `composables/workspace/useLatestEdgeFollow.ts`
- From round 1, unchanged: `conversationImage.ts`, `useAuthorizedObjectUrl.ts`, `AgentEventMonitor.vue`, `remoteRunFile.ts`, `absoluteFilePathAction.ts`, `markdownImageResource.ts`
- Docs (no change this round): `docs/content_rendering.md`, `docs/remote_access.md`; `docs/agent_execution_architecture.md` is the base's again

**For the Solution Designer, one point beyond SR-004's text: the feed holds the touched element.** Built as prototyped, the picture could still stay away on iOS after a swipe. iOS WebKit sometimes sent no end of the touch at all once the replaced element was collected: 9 of 120 swipes, and 0 of 120 with the element held (IMP-22). So the feed's `activeTouch` flag is now `touchedElement`: null, or the element until the finger lifts. It is still one fact in one place, with no second flag and no timer, and the handlers do what they did. Ryan was told about this case and left it to me whether to include it. `design-spec.md` still names `activeTouch` in four places.

Two points from round 2 where the code is more exact than the design's text, or reads it one way:

- **"Already on the page" is kept per place, not per address.** A place is an address and which of the spots that name it. With the address alone, the second spot of a picture named twice would be put in without a correction when the answer is drawn again while that spot still waits. The renderer spec proves it.
- **Rule 2 of "Keeping the place" at the latest message.** Its text lets a picture above the view wait even when the feed is at its latest message. As in the prototype, it is put in at once there unless a finger is on the feed. Otherwise pictures above the view would wait as long as an answer is being written, because the feed keeps moving.

## Important Assumptions

- ASM-001 is shown: in the packaged app the embedded node answers the window's picture requests with 200 (IMP-12).

## Known Risks

- A touch that moves toward earlier messages after its text was replaced no longer reaches the feed's `touchmove`: old behavior that the design leaves alone.
- While an answer is still being written, "Thinking" opened at the latest message is pulled to the bottom until the person scrolls. That is the base's behavior, FU-006. IMP-09 shows it in its `LIVE` figures, and one −453 px round of `liveTextScrolledInThinking` is the same: a text chunk came between the tap and the scroll.
- A picture above the reader shows its name until the page has been still for 150 ms (design, tradeoff).
- Without a phone key, a picture whose file is missing is asked for again each time the growing answer is drawn anew or opened again. Pictures that exist are asked for once.
- A file rewritten at the same path may keep its old picture in a desktop window until the page reloads (design, Risks). Not tested.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Root-cause classification and refactor decision: as in `design-spec.md`, "Task Design Health Assessment"
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. Every export and returned member of the ten source files has a production reader; a compile with `--noUnusedLocals --noUnusedParameters` reports nothing in them (85 elsewhere)
- Dead code found elsewhere: none recorded
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within the size guardrails: `Yes`; `AgentConversationFeed.vue` has 484 non-blank lines, `MarkdownRenderer.vue` 270; no source file changed by more than 220 lines
- Module cycles: no new pair and no enlarged group. The two review notes list new imports inside groups that were already cyclic, all of them the design's (INV-13, INV-18). Disposition: accepted

## Persisted Data Transition Check

- Approved decision: `Not Affected`; nothing stored changed. Deviation: `None`

## Environment Or Dependency Notes

- `dist-mobile` in the worktree is built from `3f842d9a52`. A desktop build removes it: run `build:mobile-web` again before the phone probe.
- Do not commit the two untracked folders `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`.
- The test environment loads no pictures: a spec that expects one uses `test-support/imageLoading.ts`.
- Ryan's running AutoByteus was not used. My simulators and every probe node are gone.

## Test Impact Plan

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `conversation-view` | The renderer, the messages that show pictures, and the feed around them, which keeps its place when one is put in. The feed's follow rule is the base's | — |
| `user-files` | The path decoding, the resolver and the object-URL loader live here; the run view's rule for files | — |
| `agent-runs` | `AgentEventMonitor` gives its messages the resolver | — |
| `workspaces` | Its folder holds the specs of `composables/workspace/`, where `useKeepPlace.ts` lives | — |
| `file-explorer` | `MarkdownPreviewer` shows its pictures through the changed renderer | — |
| `phone` | The reported surface; the probe module `mobile-file-open-cases.mjs` | — |
| `others` | Reads the whole code base | — |

Unaffected areas:

- No server, core or contract source changes: every server, runtime, `migrations` and SDK group.
- The desktop shell has no source change; AC-003 and AC-012 are checked in an isolated instance, not by its tests: `desktop-shell`, `updates`.
- No text, setting, store or GraphQL operation changes: every remaining web group.

Search (`git grep -P` over all tests, probes and `test-support/`):

| Name Or Owner | Tests Found |
| --- | --- |
| `useAuthorizedObjectUrlMap`, its `refresh` | `useAuthorizedObjectUrl.spec.ts`; no reader of `refresh` |
| `resolveEventMonitorMarkdownFileDestination` | `absoluteFilePathAction.spec.ts`; through the renderer `MarkdownRenderer.spec.ts`, `useMarkdownSegments.spec.ts` |
| `RunViewFiles`, `RUN_VIEW_FILES_KEY` | `MarkdownRenderer.spec.ts`; through the run view `AgentEventMonitor.remoteRunFiles.spec.ts` |
| `AgentConversationFeed` and its scrolling | `AgentConversationFeed.spec.ts`; probe cases that scroll the feed: `mobile-conversation-order-688-cases.mjs`, `earlier-page-notice-cases.mjs` |
| `handleTouchEnd`, `handleTouchCancel`, `touchend`, `touchcancel` on the feed | No spec ended a touch on the feed: `AgentConversationFeed.spec.ts` starts and moves one. The other hits belong to the PDF viewer, the desktop viewer and the control gestures |
| `AgentEventMonitor` (it now reads `windowNodeContextStore`) | 14 specs that mount it or a surface around it |
| `MediaSegment`, `MarkdownPreviewer` (the loader's other users) | `MarkdownPreviewer.spec.ts`, `AIMessage.spec.ts` (doubles the segment); no spec of `MediaSegment` itself |
| `useLatestEdgeFollow` (removed) | only its own spec, removed with it |
| Tests that expect a picture's `src` | `MarkdownRenderer.spec.ts`, `AgentEventMonitor.remoteRunFiles.spec.ts`; both now use the stand-in for `Image` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `composables/__tests__/conversation-view/useKeepPlace.spec.ts` | `conversation-view` | `Add` | AC-006, AC-007, AC-013 | When a place is corrected, by how much, and when it waits: 12 tests |
| `composables/__tests__/conversation-view/useLoadedImages.spec.ts` | `conversation-view` | `Add` | AC-004, AC-008 | Loaded, failed, dropped, asked again |
| `composables/__tests__/conversation-view/useLatestEdgeFollow.spec.ts` | `conversation-view` | `Stale / Remove` | — | Its composable is gone (added in round 1; not on the base) |
| `components/conversation/segments/renderer/__tests__/MarkdownRenderer.spec.ts` | `conversation-view` | `Needs Update` | AC-005 to AC-008, AC-010 | Five new tests this round: put in when loaded, not a picture, by the feed once and then in the flush that draws it, named twice, no longer named |
| `components/workspace/agent/__tests__/conversation-view/AgentConversationFeed.touchEnd.spec.ts` | `conversation-view` | `Add` (round 3) | AC-014 | A finger that lifts, or is taken over, from text the growing answer has replaced: the waiting picture is put in |
| `components/workspace/agent/__tests__/conversation-view/AgentConversationFeed.spec.ts` | `conversation-view` | `Still Valid` | UC-008 | The base's file, unchanged: it proves the follow rule is the old one |
| `utils/eventMonitorFilePaths/__tests__/conversationImage.spec.ts` | `user-files` | `Add` (round 1) | REQ-001, REQ-006, AC-009, AC-010 | The resolver's three answers |
| `composables/__tests__/user-files/useAuthorizedObjectUrl.spec.ts` | `user-files` | `Needs Update` (round 1) | AC-004, AC-005, AC-008 | Seven cases for the loader's rules |
| `components/workspace/agent/__tests__/user-files/AgentEventMonitor.remoteRunFiles.spec.ts` | `user-files` (moved from `agent-runs` in round 1) | `Needs Update` | AC-001, AC-009 | The run view gives the rule, on the desktop and on the phone |
| `tests/e2e/phone/mobile-file-open-cases.mjs`: `MSP-1002-1`, `MSP-1002-2` | `phone` | `Add` (round 1) | AC-001, AC-002, AC-004, AC-006 to AC-009 | Times, feed position, pictures below a reader, the missing file, the other node's run |
| The same module: `MSP-1002-3` | `phone` | `Add` (round 1), extended | AC-004 to AC-007, AC-012 | Now also a picture named twice as the last thing, pictures above a reader, and "Thinking" at the latest message, per frame on the screen. Chrome keeps such a line by itself, so AC-007 is proven by IMP-09, IMP-10 and IMP-11 |
| The same module: `MSP-28`, `MSP-29`, `MSP-30`, `MSP-89` | `phone` | `Still Valid` | UC-005, UC-007 | Attachments, links and media of a conversation |
| Probe cases `MSP-685-1`, `MSP-688-1`, `MSP-688-2` | `phone` | `Still Valid` | UC-004 | They scroll the feed and load earlier pages |
| Probe cases `MSP-44` to `MSP-46` | `phone` | `Still Valid` | UC-007 | Other content through the same renderer |
| `absoluteFilePathAction.spec.ts`, `MarkdownPreviewer.spec.ts`, `MarkdownPreviewer.relativeLinks.spec.ts`, `useMarkdownSegments*.spec.ts` | `user-files`, `file-explorer`, `conversation-view` | `Still Valid` | AC-010 | Links, previews and parsing keep their answers |
| The other specs of the folders in IMP-14, `tests/integration/others` | picked groups | `Still Valid` | — | Not changed |

- `test-support/imageLoading.ts` (new) is the shared stand-in for the browser's `Image`; not a test file.
- Selected to run this round: the groups the feed reaches, IMP-17 to IMP-24

### Group Evaluation

| Group | Test Files Before → After (against the base) | Answer | Reason |
| --- | --- | --- | --- |
| `conversation-view` | `composables/__tests__/conversation-view/`: 3 → 5; `components/workspace/agent/__tests__/conversation-view/`: 2 → 3; its other folders unchanged | `Still one feature` | How a run's conversation renders and scrolls |
| `user-files` | `utils/eventMonitorFilePaths/__tests__/`: 2 → 3; `components/workspace/agent/__tests__/user-files/`: 3 → 4 (moved in) | `Still one feature` | A node's file read by its path: links, attachments, pictures |
| `agent-runs` | `components/workspace/agent/__tests__/agent-runs/`: 2 → 1 | One file moved out | `AgentEventMonitor.remoteRunFiles.spec.ts` proves how a run's files open, not a run's lifecycle |
| `phone` | probe modules unchanged | `Still one feature` | Three cases in the module for files on the phone |

## Checks Run

All on macOS (Darwin 25.6.0 arm64), Node v22.23.1. Evidence is in the ticket's `evidence/` folder; commands are complete in each file.

**Round 3**, on the change to the feed:

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-17 | `vitest run` of the new spec without the change, then of its folder with it | `c3c25d0f63`; the folder again on `3f842d9a52` in IMP-18 | The feed, `MarkdownRenderer.vue`, `useKeepPlace.ts` | AC-014 | Red without the change, `Pass` with it | `IMP-17-touch-end-specs.txt` | "4 failed", then "29 passed"; `AgentConversationFeed.spec.ts` (19 tests) |
| IMP-18 | `vitest run` of the web folders the feed reaches and `tests/integration/others` | `3f842d9a52` | As IMP-17, with all that mounts the feed | AC-014, UC-008 | `Pass` | `IMP-18-web-specs.txt` | "Tests  704 passed (704)" |
| IMP-19 | Both typechecks, web guards, icons, test catalog, licensing, artifact hygiene, module cycles, server diff | `3f842d9a52` | Whole tree | AC-011 | `Pass` | `IMP-19-gates.txt` | Every "result … 0"; the last number, files changed under `autobyteus-server-ts/src`, is 0 |
| IMP-20 | `IMP-20-touch-end-probe.mjs`: rest and swipe, `touchend` and `touchcancel`, at the latest message and above the reader, on the bundle before and after | `3f842d9a52` | The phone page in Chrome | AC-014, AC-006, AC-007 | `Pass` | `IMP-20-touch-end.txt`, `IMP-20-LATEST-rest.jpg` | `shownAfterMs`: null in all 8 rounds before; `readersLineMovedAtMost` |
| IMP-21 | `IMP-21-ios-touch-end/run.mjs`: the same on iOS 26.1 with XCUITest touches: rest, a hold of 1.5 s, swipe | `3f842d9a52` | The phone page in a `WKWebView` | AC-014, AC-013 | `Pass` | `IMP-21-ios-touch-end.txt`, `IMP-21-ios-ABOVE-swipe.jpg` | `shownAfterMs`; "on the page: false" = the touched text was replaced |
| IMP-22 | `IMP-22-ios-swipes/`: 120 swipes on text being written, counting ends of a touch that never came | `c3c25d0f63`, then `3f842d9a52` | iOS WebKit, then the feed | AC-014 | 9 of 120 lost without holding the element; 0 of 120 with it, and 0 of 120 in the app as built: `Pass` | `IMP-22-ios-swipes.txt` | `lost` |
| IMP-23 | `IMP-11-ios-phone-page/run.mjs`, one round each: drag, fling, a held finger, the control | `3f842d9a52` | The phone page on iOS | AC-006, AC-007, AC-013 | `Pass` | `IMP-23-ios-drag.txt` | "line moved by the pictures: 0.0 px"; the control jumps by 253 px |
| IMP-24 | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=…` (6 cases that touch or scroll the feed) | `3f842d9a52` | The phone bundle and a `nuxt dev` desktop window | AC-001, AC-002, AC-004 to AC-009, AC-012 | `Pass` | `IMP-24-phone-probe.txt` | "mobile-shell probe: Pass" |

**Round 2**, still valid: this round changes only how the feed hears the end of a touch, and the Solution Designer kept the results of AC-001 to AC-013. IMP-14 and IMP-15 are replaced by IMP-18 and IMP-19 for what the feed reaches.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-08 | `SR-003-phone-probe.mjs`, API-06 and API-07 | `4f14037bad` | Round 1's code, before this change | CR-1, CR-2 | `Fail`, as expected | `IMP-08-red-before-round-2.txt` | `headerMovedBy` −1783 and −1769; WebKit `movedBy` 660 |
| IMP-09 | `SR-003-phone-probe.mjs`, API-06, API-07, MORE, API-08, LIVE | `6c59e01de6` | The phone page in Chromium and WebKit | AC-005 to AC-007, AC-012 | `Pass` | `IMP-09-phone-page.txt` | The same figures 0; `picturesLastAtLatest` 12; `openedThinking` |
| IMP-10 | `IMP-10-phone-extra-probe.mjs`: five formats while an answer is written, a picture named twice, visible and above pictures per frame, "Show the full message" | `6c59e01de6` | As IMP-09 | AC-005 to AC-007, AC-012 | `Pass` | `IMP-10-phone-extra.txt` | `withoutHeight` 0 of 50 in each engine; `worstFromBottom` 12; `worstMove` 0 or 1 |
| IMP-11 | `IMP-11-ios-phone-page/run.mjs`: the real phone page in a `WKWebView`, iOS 26.1 simulator, XCUITest drags, flings and a held finger | `6c59e01de6` (bundle built just before `9e53dc45b7` from the same source) | The phone page on iOS | AC-013, AC-006 | `Pass` | `IMP-11-ios-phone-page.txt`, `IMP-11-ios-fling-app-3.jpg`, `IMP-11-ios-atlatest-app-1.jpg` | "with a finger on the feed 0"; 0.0 px; the control `spacer` jumps by 253 and 275 px |
| IMP-12 | `IMP-05-desktop-app-check.mjs … --build` (extended): the packaged app as an isolated instance, messages typed in the window | `6c59e01de6` | The packaged window and its embedded node | AC-003, AC-006, AC-008, AC-012 | `Pass` | `IMP-12-desktop-app.txt`, `IMP-12-desktop-app-live.jpg`, `IMP-12-desktop-app-thinking.jpg` | "result": "Pass"; `thinking.header.worst` 0, `thinking.line.worst` 0.19 |
| IMP-13 | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=…` (13 cases) after `build:mobile-web` | `6c59e01de6` | All changed source, on the phone bundle and a `nuxt dev` desktop window | AC-001, AC-002, AC-004 to AC-009, AC-012 | `Pass` | `IMP-13-phone-probe.txt`, `IMP-13-phone-measurements.txt`, `IMP-13-MSP-1002-1-phone.jpg`, `IMP-13-MSP-1002-3-above.jpg`, `-thinking.jpg` | "mobile-shell probe: Pass" |
| IMP-14 | `vitest run` of the web folders around the change and `tests/integration/others` | `6c59e01de6` | All changed source | AC-005, AC-008 (403), AC-010 | `Pass` | `IMP-14-web-specs.txt` | "Tests  1773 passed (1773)" |
| IMP-15 | Both typechecks, web guards, icons, test catalog, licensing, artifact hygiene, `pnpm check:module-cycles --ticket`, server diff | `6c59e01de6` | Whole tree | AC-011 | `Pass` | `IMP-15-gates.txt` | Every "result … 0"; the last number, files changed under `autobyteus-server-ts/src`, is 0 |
| IMP-16 | `IMP-16-plain-address-step.mjs`: a plain address answered with `no-cache`, as a desktop window or browser loads it | `6c59e01de6` | Chrome and WebKit themselves, five formats | The design's height condition | `Pass` | `IMP-16-plain-address-step.txt` | 249 every time; one request per picture |

- Round 1: IMP-01 (the reported bug on the base) still holds. IMP-02 to IMP-07 are replaced by the rows above; their files stay for the reports that name them.
- Runs that failed by my own check and not the product: IMP-11 first looked for a line that does not exist at the latest message; IMP-10 first put the platform's text in the wrong answer, and once listed more runs than the phone's list shows.
- This round, four of my own runs were not a result: IMP-20 first waited for a run list that a phone without a run does not show; its first rounds at the latest message also showed the picture before the change, because it came while a paragraph was being added; IMP-21 first rested its finger too briefly for the text to be replaced; and one round of it waited for a finger lift that never came, which led to IMP-22.
- Base merged this round: `No`
- Not run, and why:
  - A real iPhone or Android phone, and the phone apps themselves: IMP-11 and IMP-21 to IMP-23 are the phone page in a web view of my own on a simulator.
  - A touch the iOS system takes over: XCUITest cannot cause one. `touchcancel` is shown by the component test and in Chromium.
  - The packaged desktop app again: it has no touch, and this change does nothing without one.
  - A desktop app window bound to another node: `MSP-1002-2` stands in for it, a browser window whose page does not come from the node.
  - Safari on a desktop window: IMP-16 measures WebKit with plain addresses, IMP-09 and IMP-10 WebKit with the phone page.
  - The rest of the phone probe and of the web suite: the change does not reach them.

## Frontend Rendered-Result Check

- Affected surfaces: the conversation on the phone, in the desktop app and in a browser window; Markdown file previews
- References: `requirements-doc.md` (no new screen, control or text)
- Adjacent surfaces reviewed: message media, which uses the same loader
- Surfaces used: the phone probe, the phone page in Chromium, WebKit and an iOS simulator, and an isolated desktop instance
- Inspected: pictures arriving at the latest message, above, below and on the screen; a missing one between others; one named twice; "Thinking" and the full message opened; a live answer; a reopened run; a drag, a fling and a held finger
- Issues found and corrected: none in the rendered result
- This round: a finger that rests on, holds or swipes over text being written; the picture on the screen and above the reader
- Check IDs: IMP-09 to IMP-13, IMP-20 to IMP-24

## Downstream Coverage Hints / Suggested Scenarios

- Loading earlier pages while pictures arrive: `MSP-688-1` and `MSP-688-2` pass, but their pages hold no pictures.
- A Markdown file preview with a large picture on a slow link: it now shows its name until the picture is complete. I ran only the preview's specs.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The API/E2E engineer's own coverage investigation and execution, above all AC-014 (API-16 in Chromium and on iOS, also with the picture above the reader) and one iOS round with the drag.
- On iOS one swipe proves little: without holding the element, about 1 in 13 lost its end. `IMP-22-ios-swipes/` counts them.
