# Implementation Handoff — chat-answer-images-1002

Paths are under `autobyteus-web/` unless they say otherwise. Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images/tickets/in-progress/chat-answer-images-1002`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review not selected (Medium, Low)
- `requirements-doc.md` (SR-001), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (SR-002), all in the ticket folder
- Supplemental task artifacts: `evidence/reproduction-phone-cases.patch` (started from), `evidence/prototype-source.patch` (reference only)
- Design review report and architecture review revision record: `N/A — not applicable`
- Triggering rework report: `N/A`

## Current Implementation Summary

A picture an agent names by file path in its answer now shows on the phone, in the desktop app, in a window that does not share the node's files, and in a browser. The run view tells its messages how pictures load: through the node's existing file route, or not at all when another node runs the run. Pictures are read one after another and each shows as it arrives. The feed stays at its latest message when one arrives, and a reader who scrolled up is not moved.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`, `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`; all other revision IDs and finding IDs: `N/A`
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`, branch `codex/autobyteus-1002-chat-answer-images`, base `origin/personal` `1b88350f44` (no newer base commit at 2026-12-29 08:33 CET)
- Commits: `aeb4407e0d` source and tests, `346a6e9175` docs, `52cd33cc08` probe measurement, `fea35e67eb` spec moved to its group, `d80ebea5e7` phone case for an answer still being written; then this document and the evidence

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 9 source files, two of them new, all in the web app; no server, route, permission or stored data changed (IMP-04). The design's three escalation triggers did not occur: the real desktop app loads the pictures (IMP-05), no server change was needed, and the feed's other tests kept their assertions.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Pictures by path show on the phone, one after another | `AgentEventMonitor.vue` (provides `imageResourceResolver`) → `MarkdownRenderer.vue` → `conversationImage.ts` (`managed`) → `useAuthorizedObjectUrlMap` → `GET /rest/node-files/content` with the key in the header → object URL | Shown at 1.9, 3.6, 5.5 and 7.2 s at 8 Mbit/s (IMP-02). In an answer still being written the first shows before the text ends, and no later frame lacks it (IMP-07) |
| UC-002 | The same in a window that does not share the node's files | The same; without a phone key the route's address is the picture's `src` | IMP-02, `MSP-1002-2` |
| UC-003 | The desktop app shows them through the route, no longer from disk | As UC-002 | IMP-05, the packaged app |
| UC-004 | The feed stays at its latest message; a scrolled-up reader stays | `useLatestEdgeFollow.ts`, used by `AgentConversationFeed.vue` | 0 to 12 px from the bottom at every height change; the reader's row did not move (IMP-02) |
| UC-005 | A run on another node: nothing is read, icon and name | `conversationImage.ts`: `blocked`, `other-node` | No request (IMP-02) |
| UC-006 | Web, `data:`, `//host`, relative pictures as written | `conversationImage.ts`: `direct` | IMP-03 |
| UC-007 | File previews and message media unchanged | `MarkdownPreviewer.vue` keeps its own resolver, which wins; `MediaSegment.vue` not edited | IMP-03. `MediaSegment` now also gets its protected media one by one, as the design says; it has no spec of its own |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New: `utils/eventMonitorFilePaths/conversationImage.ts`, `composables/workspace/useLatestEdgeFollow.ts`
- Rewritten part: `useAuthorizedObjectUrlMap` in `composables/useAuthorizedObjectUrl.ts`
- Changed: `AgentEventMonitor.vue`, `AgentConversationFeed.vue`, `MarkdownRenderer.vue`, `remoteRunFile.ts`, `absoluteFilePathAction.ts`, `markdownImageResource.ts`
- Docs: `docs/content_rendering.md`, `docs/remote_access.md`, and `docs/agent_execution_architecture.md` (its follow rule; not in the design's list)

## Important Assumptions

- ASM-001 is now shown: in the packaged app the embedded node answers the picture requests of the window with 200 (IMP-05).

## Known Risks

- Without a phone key, a picture whose file is missing is asked for again each time the growing answer is drawn anew: in IMP-05 the missing file was asked for twice while the answer was written. The pictures that exist were asked for once.
- A file rewritten at the same path may keep its old picture in a desktop window until the page reloads (design, Risks). Not tested.
- Follow-ups FU-001 to FU-004 are the Solution Designer's; I added none.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (only the follow rule's move)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `AgentConversationFeed.vue` went from 495 to 464 non-blank lines.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (`refresh` of `useAuthorizedObjectUrlMap`; the feed's own follow state)
- Dead code found elsewhere: None
- Shared structures remain tight: `Yes` (`blocked` gains one reason; `RunViewFiles` one field)
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within the size guardrails: `Yes`; largest is `AgentConversationFeed.vue`, 464; no source file changed by more than 220 lines
- Module cycles: no new pair and no enlarged group. The two review notes list new imports inside groups that were already cyclic. Three are the design's (INV-13). The fourth, `composables/workspace -> composables`, is the new composable's `useOncePerFrame`, which moved there from the feed. Disposition: accepted, for the same reason.

## Persisted Data Transition Check

- Approved decision: `Not Affected`; nothing stored changed. Deviation: `None`

## Environment Or Dependency Notes

- `dist-mobile` and `electron-dist` in the worktree hold builds of this source (neither is tracked). A desktop build removes the phone bundle: run `build:mobile-web` again before the phone probe.
- Do not commit the two untracked folders `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`.
- Ryan's running AutoByteus was not used.

## Test Impact Plan

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `conversation-view` | The renderer, the feed's follow rule and the messages that show pictures | 3 (a scroll away no longer always stops the following) |
| `user-files` | The path decoding, the new resolver and the object-URL loader live here | — |
| `agent-runs` | `AgentEventMonitor` gives its messages the resolver | — |
| `workspaces` | Its folder holds the specs of `composables/workspace/`, where the new composable lives | — |
| `phone` | The reported surface; the probe module `mobile-file-open-cases.mjs` | — |
| `others` | Reads the whole code base | — |

Unaffected areas:

- No server, core or contract source changes: every server, runtime, `migrations` and SDK group.
- The desktop shell has no source change; AC-003 is checked in an isolated instance, not by its tests: `desktop-shell`, `updates`.
- No text, setting, store or GraphQL operation changes: every remaining web group.

Search (`git grep -P` over all tests, probes and `test-support/`):

| Name Or Owner | Tests Found |
| --- | --- |
| `useAuthorizedObjectUrlMap`, its `refresh` | `useAuthorizedObjectUrl.spec.ts`; no reader of `refresh` |
| `resolveEventMonitorMarkdownFileDestination` | `absoluteFilePathAction.spec.ts`; through the renderer `MarkdownRenderer.spec.ts`, `useMarkdownSegments.spec.ts` |
| `RunViewFiles`, `RUN_VIEW_FILES_KEY` | no direct user; through the run view `AgentEventMonitor.remoteRunFiles.spec.ts` |
| `AgentConversationFeed` and its scrolling | `AgentConversationFeed.spec.ts`; probe cases that scroll the feed: `mobile-conversation-order-688-cases.mjs`, `earlier-page-notice-cases.mjs` |
| `AgentEventMonitor` (it now reads `windowNodeContextStore`) | 14 specs that mount it or a surface around it |
| `MediaSegment`, `MarkdownPreviewer` (the loader's other users) | `MarkdownPreviewer.spec.ts`, `AIMessage.spec.ts` (doubles the segment); no spec of `MediaSegment` itself |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `utils/eventMonitorFilePaths/__tests__/conversationImage.spec.ts` | `user-files` | `Add` | REQ-001, REQ-006, AC-009, AC-010 | The resolver's three answers |
| `composables/__tests__/conversation-view/useLatestEdgeFollow.spec.ts` | `conversation-view` | `Add` | AC-006, AC-007 | The follow rule on its own |
| `composables/__tests__/user-files/useAuthorizedObjectUrl.spec.ts` | `user-files` | `Needs Update` | AC-004, AC-005, AC-008 | Seven cases for the loader's rules |
| `components/conversation/segments/renderer/__tests__/MarkdownRenderer.spec.ts` | `conversation-view` | `Needs Update` | AC-005, AC-008 (404 and 403), AC-010 | Three new tests: whose resolver counts, a shown picture stays, a refused one |
| `components/workspace/agent/__tests__/conversation-view/AgentConversationFeed.spec.ts` | `conversation-view` | `Needs Update` | AC-006, AC-007 | One new test; five tests now start at the bottom and move up, as the design asks; what they assert is unchanged |
| `components/workspace/agent/__tests__/user-files/AgentEventMonitor.remoteRunFiles.spec.ts` | `user-files` (moved from `agent-runs`) | `Needs Update` | AC-001, AC-009 | The run view gives the rule, on the desktop and on the phone |
| `tests/e2e/phone/mobile-file-open-cases.mjs`: `MSP-1002-1`, `MSP-1002-2` | `phone` | `Add` | AC-001, AC-002, AC-004, AC-006 to AC-009 | From the reproduction; now also assert times, feed position, the reader, the missing file and the other node's run |
| The same module: `MSP-1002-3` | `phone` | `Add` | AC-004, AC-005, AC-006 | A scripted model writes the answer while the pictures arrive |
| The same module: `MSP-28`, `MSP-29`, `MSP-30`, `MSP-89` | `phone` | `Still Valid` | UC-005, UC-007 | Attachments, links and media of a conversation |
| Probe cases `MSP-685-1`, `MSP-688-1`, `MSP-688-2` | `phone` | `Still Valid` | UC-004 | They scroll the feed and load earlier pages |
| Probe cases `MSP-44` to `MSP-46` | `phone` | `Still Valid` | UC-007 | Other content through the same renderer |
| `absoluteFilePathAction.spec.ts`, `MarkdownPreviewer.spec.ts`, `MarkdownPreviewer.relativeLinks.spec.ts`, `useMarkdownSegments*.spec.ts` | `user-files`, `file-explorer`, `conversation-view` | `Still Valid` | AC-010 | Links, previews and parsing keep their answers |
| The other specs of the folders in IMP-03, `tests/integration/others` | picked groups | `Still Valid` | — | Not changed |

- Selected to run: IMP-01 to IMP-07

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `conversation-view` | `composables/__tests__/conversation-view/`: 3 → 4; its other folders unchanged | `Still one feature` | How a run's conversation renders and scrolls |
| `user-files` | `utils/eventMonitorFilePaths/__tests__/`: 2 → 3; `components/workspace/agent/__tests__/user-files/`: 3 → 4 (moved in) | `Still one feature` | A node's file read by its path: links, attachments, pictures |
| `agent-runs` | `components/workspace/agent/__tests__/agent-runs/`: 2 → 1 | One file moved out | `AgentEventMonitor.remoteRunFiles.spec.ts` proves how a run's files open, not a run's lifecycle |
| `phone` | probe modules unchanged | `Still one feature` | Three cases in the module for files on the phone |

## Checks Run

All on macOS (Darwin 25.6.0 arm64), Node v22.23.1, under `env -i`. Evidence is in the ticket's `evidence/` folder.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1002-1,MSP-1002-2` after `build:mobile-web` | `ca1fe338ce` plus `evidence/reproduction-phone-cases.patch` only | The code before the change | The reported bug | `Fail`, as expected | `IMP-01-red-on-base.txt` | "MSP-1002-1 Fail: the pictures of an answer show on the phone" |
| IMP-02 | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=…` (12 cases, in the file) after `build:mobile-web` | `52cd33cc08` (bundle built at `346a6e9175`; only the probe changed between) | All changed source, on the production phone bundle and a `nuxt dev` desktop window | AC-001, AC-002, AC-004, AC-006 to AC-009 | `Pass` | `IMP-02-phone-probe.txt`, `IMP-02-phone-measurements.txt`, `IMP-02-MSP-1002-1-phone.jpg`, `-reader.jpg`, `-remote.jpg`, `IMP-02-MSP-1002-2-desktop.jpg` | "mobile-shell probe: Pass"; `arrivedAt`, `feedRecord`, `reader`, `remoteReads` |
| IMP-03 | `vitest run` of the web folders around the change and `tests/integration/others` (list in the file) | `346a6e9175` | All changed source | AC-005, AC-008 (403), AC-010 | `Pass` | `IMP-03-web-specs.txt` | "Tests  1759 passed (1759)" |
| IMP-04 | Both typechecks, web guards, icons, test catalog, licensing, artifact hygiene, `pnpm check:module-cycles --ticket`, server diff | `fea35e67eb` | Whole tree | AC-011 | `Pass` | `IMP-04-gates.txt` | Every "result … 0"; "files changed under autobyteus-server-ts/src": 0 |
| IMP-05 | `node evidence/IMP-05-desktop-app-check.mjs <worktree> <output>`, on the app an earlier run of it built with `--build`: the packaged app of this worktree as an isolated instance, a scripted model on loopback, a message typed in the window | `fea35e67eb` (app built at `52cd33cc08`; only a spec moved between) | The packaged window and its embedded node | AC-003, AC-006, AC-008 | `Pass` | `IMP-05-desktop-app.txt`, `IMP-05-desktop-app-live.jpg`, `IMP-05-desktop-app-reopened.jpg` | "result": "Pass"; four pictures 900×600 through `/rest/node-files/content`, live and reopened |
| IMP-06 | `vitest run` of the moved spec's folder, `agent-runs` and the probe's case-id spec | `fea35e67eb` | The files changed after IMP-03 | AC-009 | `Pass` | `IMP-06-changed-specs.txt` | "Tests  58 passed (58)" |
| IMP-07 | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1002-1,MSP-1002-3,MSP-30,MSP-1002-2` after `build:mobile-web`; the case-id spec | `d80ebea5e7` | As IMP-02, plus an answer still being written | AC-001, AC-002, AC-004 to AC-009 | `Pass` | `IMP-07-phone-live-answer.txt` | "mobile-shell probe: Pass"; in `MSP-1002-3`: `framesWithoutAShownImage` 0 and 0, two requests, `farthestFromBottom` 0 |

- Earlier runs that failed, all by my own check and not the product: three phone runs (a missing bundle after the desktop build; a growth limit set too high; the feed read from outside between a picture's load and the browser's next paint, now measured in the page) and two desktop runs (the script opened the wrong address for a run).
- Base merged this round: `No`
- Not run, and why:
  - A real iPhone or Android phone, and the phone apps: IMP-02 is Chromium with a phone's viewport and touch.
  - A desktop app window bound to another node: `MSP-1002-2` stands in for it, a browser window whose page does not come from the node. IMP-05 is the packaged app with its own embedded node.
  - The rest of the phone probe and the whole web suite: the change does not reach them.

## Frontend Rendered-Result Check

- Affected surfaces: the conversation on the phone, in the desktop app and in a browser window
- References: `requirements-doc.md` (no new screen, control or text)
- Adjacent surfaces reviewed: Markdown file previews and message media, which use the same loader
- Surfaces used: the phone probe and an isolated desktop instance, as `TESTING.md` names them
- Inspected: pictures arriving, all shown, a reader who scrolled up, a missing file between others, another node's run, a live answer and a reopened run
- Issues found and corrected: none in the rendered result
- Check IDs: IMP-02, IMP-05, IMP-07. Not verified: a real phone's WebView or Safari

## Downstream Coverage Hints / Suggested Scenarios

- A return to the list while pictures are still being read, then the same run again. The phone cases leave only after every picture has shown; that a read in progress is dropped on leaving is shown by `useAuthorizedObjectUrl.spec.ts` alone.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The API/E2E engineer's own coverage investigation and execution, starting from `MSP-1002-1` to `MSP-1002-3` and IMP-05.
