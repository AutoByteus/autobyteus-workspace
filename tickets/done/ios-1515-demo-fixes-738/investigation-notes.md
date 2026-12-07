# Investigation Notes: autobyteus-738 (ios-1515-demo-fixes-738)

- Authorities read:
  - solution-designer SKILL.md;
  - references `requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`;
  - my lessons L1–L9;
  - the 734 report and follow-ups (record copy `/Users/normy/autobyteus_org/autobyteus-delivery-records/ios-1515-presubmit-734-20261205/`; I wrote them);
  - the PM's message of 2026-12-05: no hurry; the next iOS version goes with the stable 1.5.15; keep the 734 probes re-runnable and say how.
- Architecture gates: `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (root), read 2026-12-05 before design (see `design-spec.md`).

## Bootstrap

| Item | Value |
| --- | --- |
| Ticket worktree | `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738` |
| Branch | `codex/ios-1515-demo-fixes-738` |
| Base | `origin/personal` at `b441ecbb5ca1ab34e14f6f237a90ce76ca3c387c` (fetched 2026-12-05) |
| Finalization target | `personal`, by the normal delivery route. No tag, no `release-ios.yml` run, nothing on App Store Connect (Task) |
| Founder's checkout | `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`: has his uncommitted work; only `git fetch` and `git worktree add` were run there |
| Code compared with the tested build | `git diff --stat v1.5.15-beta.10 HEAD -- autobyteus-web/demo autobyteus-web/services/agentStreaming autobyteus-web/components/mobile autobyteus-ios` is empty. Personal has the same code in these paths as 372, so 734's evidence applies |

## D-4: in the demo, no Team, Org or member opens (734 FU-001)

How each point was established:

1. **The defect itself, measured (734):** the same probe on 372 and 352. Team, Org and member rows fail on 372 and open on 352.
2. **Read: the client.**
   - A Team's or Org's member is opened from its own stream (autobyteus-688 C-6, DEC-016). `services/agentStreaming/memberAgentStreams.ts` `showMemberStream` opens `/ws/agent/:agentRunId?root_kind=agent_team|agent_org&root_run_id=…` (`AgentStreamingService.connect`, lines 182–184).
   - The open succeeds at the stream's first applied snapshot and fails on a refusal or loss before it (`MemberOpenFailedError`).
   - A Team's or Org's open selects its first member, so every Team or Org row goes through this path (`useMobileRunOpening.ts`).
3. **Read: the real node.**
   - `autobyteus-server-ts/src/api/websocket/agent.ts:90–103` reads the root (`memberRootOf`). A partly named root gets `AGENT_NOT_FOUND` + 4004.
   - `services/agent-streaming/agent-stream-handler.ts:104–177` locates the member through its root (`agent-stream-members.ts`; not found → 4004). It then sends `CONNECTED`, `AGENT_STATUS` (the live run's, else the member's offline status) and the stored snapshot, and follows the member's run.
   - Lines 192–197: any command on a member's stream gets `COMMAND_NOT_ON_MEMBER_STREAM` (commands go on the root's stream).
4. **Read: the demo.**
   - `autobyteus-web/demo/streams/index.ts` has the route `/^\/ws\/agent\/([^/]+)$/`: `if (!agent || agent.run.kind !== 'agent') return unknownRun(...)` (close 4004 "run not found"). It ignores `root_kind`/`root_run_id`, and so refuses every Team and Org member.
   - `demo/streams/agentStream.ts` already serves CONNECTED, AGENT_STATUS, the snapshot (`demoHistoryFrames`) and the agent's frames (`world.onChange` `agent_frame`) for any `DemoAgent`.
   - `demo/streams/teamStream.ts` now sends only member status and token frames (688 C-6: "its conversation is its own stream's").
   - Commits `43164556c7` and `15378ad45d` (688 Part B) changed the client and the demo's stream payloads but left the route's member refusal as it was.
5. **Read: the demo world model** (`demo/world/DemoWorld.ts`). A Team's or Org's members are `run.agents` with `agent.run` = the root run (`kind: 'team' | 'org'`). Delegated runs are their own `DemoRun`s.
6. **Read: tests.**
   - `demo/__tests__/demoStreams.spec.ts` opens `/ws/agent/` only for standalone runs (lines 46, 96, 111); nothing covers a member stream.
   - No iOS UI test opens a Team, Org or member in the demo. The smoke opens Try demo, the demo code and link, Leave demo, a kept share and blocked network; `DemoIPadUITests` checks the layout.

## D-3: the demo's Messages shows a raw error (734 FU-002)

1. **Measured (734):** the same error on 372 and 352.
2. **Read: the contract.** `autobyteus-collaboration-stream-contracts/src/collaboration-participant-messages-dtos.ts:49–53` is strict: `{messages, counterparts, hasMore}`, since `ffec4d785d` (autobyteus-565).
   - Order: newest first (`createdAt` descending, then `messageId`).
   - Pages of at most 50 after a `before` cursor `{createdAt, messageId}`.
   - `counterparts`: the agents of the page that the root's tree does not name (kinds `past`, `run`, `remote`).
3. **Read: the client.** `services/collaborationMessages/participantMessagesQuery.ts` sends `rootKind`, `rootRunId`, `agentRunId`, `before` and parses the answer with the same strict schema.
4. **Read: the demo.**
   - `demo/world/participantMessages.ts:37–40` builds `{messages, pastParticipants}`, and its own `schema.parse` throws. The error text is what the screen shows.
   - `demo/world/content/messages.ts` produces messages **oldest first** and `pastParticipants: []` always. Every counterpart in the demo is a participant of the root's tree.
   - `demo/graphql/collaboration.ts:58–60` ignores `before`.
5. **Read: tests.** No demo test parses a Messages answer.

## D-1: the page stays under the status bar after sending (734 FU-003)

**Measured on a real node**, beta.10 source = personal in these paths (`autobyteus-ios`, `components/mobile`, `components/agentInput` unchanged). Setup:
- Release build with testability, iOS 26.1 simulator "738 iPhone 17";
- a throwaway node from `native-video-node.mjs` (README stack), under `env -i` with its own HOME and data root;
- a temporary diagnostic in the 734 worktree only, never in this ticket's worktree (see "Temporary diagnostics" below).

The diagnostic logs, at each keyboard event, the web view's scroll view (offset, insets, zoom) and the page (`scrollY`, `visualViewport`, the run screen's top). A probe opens a run, taps the composer, types and sends, then reads the frame of "Back to runs" and taps it. `TICKET738_FIX` tries a candidate repair 1.5 s after the keyboard has hidden.

| Moment | Native zoom / offset | Page `scrollY`, `scrollX` | Run screen top (CSS px) | "Back to runs" frame (pt) |
| --- | --- | --- | --- | --- |
| Run open, before typing | 1.00 / (0, −62) | 0, 0 | 0 | y 65 |
| Keyboard open (composer focused) | **1.0672** / (13.7, 471.7) | 500, 13 | −404 | y −367 |
| Keyboard hidden after Send (no repair) | **1.0672** / (13.7, 92.7) | **145, 13** | **−49** | **y 12** (under the 62 pt status bar) |
| Repair `page`: `window.scrollTo(0, 0)` | 1.0672 / (13.7, 92.7) | 0, 0 | 0 | y 65 |
| Repair `native`: offset reset to −insets | 1.0672 / (0, −62) | 0, 0 | 0 | y 65 |

What the table establishes:
- **Two effects, both WebKit's answer to the page:**
  1. **Focus zoom.** WebKit zooms a focused text field whose font is under 16 px. The composer's font is `0.9375rem` = 15 px (`components/agentInput/AgentUserInputTextArea.vue:408`), and the measured zoom is 1.0672 = 16/15. **The zoom does not go back after the keyboard closes.**
  2. **Leftover scroll.** To reveal the focused composer, WebKit scrolls the document (`scrollY` 500). After the keyboard hides it keeps `scrollY` 145. The document can scroll at all because it is 96 px taller than its visible area: `scrollHeight` 874 against `clientHeight` 778, the 62 + 34 pt safe-area insets of the automatic content inset. The run screen is `position: fixed; inset: 0; height: 100dvh` (`MobileRunTargetView.vue:2`).
- **Scroll repairs:** either one puts the header back (y 65). Neither undoes the zoom.
  - Screenshot `evidence/d1/d1-none-vs-page.png`: after the page repair, the text is still 7 % larger, and the right edge (the ⋮ menu, the Send button) is clipped.
  - So a complete repair needs both: no focus zoom, and the document back at its top when the keyboard closes.
- **Native side:** no app code configures the web view's scroll view or the keyboard (`grep` in `autobyteus-ios/AutoByteusMobile`), in either the node's `AutoByteusWebViewController` or the demo's `DemoWebViewController`. The cause is the page, not the shell.
- **"Back to runs" under the status bar:** on this run, a tap on it at y 12 did return to the list (`CHECK none back-returns true`). In 734 the same tap failed in the demo check. The tap is intermittent; the visible shift happens every time.
- **Only the simulator?** No. Focus zoom under 16 px and keeping the reveal scroll are WebKit behaviors, not the simulator's. They apply to iOS Safari too (a browser opening `/mobile`). A real device wasn't available (734 "Not tested").
- **The 16 px experiment: prepared, not run.** `TICKET738_FIX=font16` (a user script sets `textarea, input { font-size: 16px }`) and `font16page` (the same plus `window.scrollTo(0, 0)`) are in the probe copy (`test4Font16`, `test5Font16Page`).
  - Not run: the machine's load average stayed at 250–360 (TESTING.md machine load; one heavy run at a time). There is no deadline (PM, 2026-12-05).
  - What stands without it:
    - the zoom factor is exactly 16/15, the composer's 15 px against WebKit's 16 px threshold;
    - every other `/mobile` text field is already `text-base` (16 px): `MobileRunSetup.vue:12`, `MobileChoiceSheet.vue:22`, `MobileFiles.vue:11`, `MobileNodeDesktopClipboard.vue:20`;
    - `nuxt.config.ts` sets no viewport meta, so Nuxt's default `width=device-width, initial-scale=1` applies; nothing limits the zoom.
  - What it leaves open: whether, without the zoom, WebKit still leaves a scroll after the keyboard closes. The design therefore takes both parts. The implementation measures the combined fix with these probe copies on its own build (design-spec.md, D-1 verification).
- **Other `/mobile` text fields under 16 px:** `MobilePairingBootstrap.vue:74` (`text-sm` = 14 px, the paste-a-link field before pairing). It zooms the same way. The composer is shared with the desktop: `AgentUserInputTextArea.vue` (`.composer-text`), and its mention mirror `ComposerMentionMirror.vue:51–56` must keep the same metrics. The desktop's other composer `components/chat/ChatMessageInput.vue` (`text-[0.9375rem]`) uses the same mirror and does not appear on `/mobile` (it is only in `ChatNewSurface.vue`).
- **Where the run screen's composer comes from:** `MobileRunTargetView.vue` → `components/workspace/agent/AgentEventMonitor.vue` → `AgentUserInputForm.vue` → `AgentUserInputTextArea.vue`.

Temporary diagnostics (finding-the-cause rules):
- `Ticket738KeyboardDiag.swift` plus a one-line `install` call in `AutoByteusWebViewController.viewDidLoad` and `DemoWebViewController`, and the probe `Ticket738KeyboardProbe.swift`.
- They were only ever in the **734 worktree**, removed after the measurement and never committed.
- Copies are kept for the implementation as reproduction: `evidence/d1/Ticket738KeyboardDiag.swift.probe-copy` and `Ticket738KeyboardProbe.swift.probe-copy`.
- Logs: `evidence/d1/diag.log`, `evidence/d1/xcodebuild-keyboard-probe.log`.

## D-2: no offline hint on an idle run (734 FU-004)

1. **Measured (734 step 3.11):** with the node stopped and the user idle on an open run, the header stays green / "Idle". Send says "Your message was not sent: not connected to the node…".
2. **Read: the run list's hint.**
   - `MobileRunList.vue:36` shows the "Can't reach <node>" banner when `connection !== 'connected'`.
   - That state comes from `MobilePairedShell.vue:177–181` (`sessionStore.authorizedApiReachable`), which changes only on a check: open, Retry, Check (`checkStatus`, `MobilePairedShell.vue:142–153`). It is not a live signal either.
3. **Read: the run header.**
   - `MobileRunTargetView.vue` builds the dot and the line with `mobileRunSubjectLine` (`utils/mobile/mobileRunSubjectLine.ts`).
   - That helper already has an `unreachable` form: error dot, "Not reachable". Only a remote run (`remoteView.unreachable`) feeds it.
4. **Read: what knows the loss live.**
   - Each view's stream: a standalone run's, or a member's own stream since C-6.
   - `AgentStreamingService.onConnectionChange` reports `lost` (with `retryable`) and `opened`/`bound` (`AgentStreamingService.ts:84, 368–385`).
   - `AgentRunStreamReconnection` (`agentRunStreamReconnection.ts`) schedules the retries. Its state (`waiting`/`attempting`/`held`/`connected`/`idle`) lives in a plain class, not in Vue state.
   - A deliberate re-synchronisation (page hidden ≥ 30 s) drops and reopens the stream (`resynchronize`), so a loss can last a moment without the node being gone.
5. **Read: the shell's recovery for a Team stream (541).** `teamStreamRecoveryStore` holds `exhausted` per root, and the run screen shows a notice from it (`MobileRunTargetView.vue` `recoveryNotice`). That is the existing pattern of a reactive stream-state store.

## Architecture investigation (after approval)

| Question | Answer | Source |
| --- | --- | --- |
| Does a deliberate re-synchronisation report a loss? | No: `dropConnection` calls the client's intentional `disconnect()`, which emits no `onDisconnect`. A snapshot gap `reopen()` reports one `lost` | `AgentStreamingService.ts:164–168, 368–374`; `transport/types.ts:16`; `WebSocketClient.ts:89–90` |
| Which id is a shown stream keyed by? | Standalone: the run id (`agentRunStore.ts:288`). Team member: the member's agent run id, checked equal to its context's `state.runId` (`teamMemberStreams.ts:15–19`). Org agent: `identity.agentRunId`, its context from `getAgentContext(identity.agentRunId)` (`agentOrgContextsStore.ts:163–166`) | as cited |
| The node's error message on a stream | `{type:'ERROR', payload:{code, message, error_scope:null, error_effect:null, turn_id:null, occurred_at, …}}` | `autobyteus-server-ts/src/services/agent-streaming/models.ts:92–101` |
| Does the demo's agent stream serve a member as is? | Yes: snapshot from `conversationOf(world, agent)`, frames from `agent_frame` of that agent, a new snapshot on `run_lifecycle` of `agent.run` (the root for a member). Only commands differ (the node refuses them on a member stream) | `demo/streams/agentStream.ts` |
| Who reads the demo's Messages answer? | The client query (strict parse) and the demo's own `participantMessageOf` for reference content | `participantMessagesQuery.ts:11–27`; `demo/rest/content.ts:51` |
| Why can the document scroll on `/mobile`? | The shell root is `min-h-screen` (100vh), taller than the visible area with the safe-area insets | `MobileRemoteAccessShell.vue:2`; D-1 table (`scrollHeight` 874 vs `clientHeight` 778) |
| Which `/mobile` text fields are under 16 px? | The run composer (`.composer-text` 15 px) and the pairing paste field (`text-sm`); all others `text-base` | see D-1 above |
| Where is the run screen's composer? | `MobileRunTargetView` → `AgentEventMonitor` → `AgentUserInputForm` → `AgentUserInputTextArea` | as cited |
| Committed evidence with pairing links | 19 files of earlier tickets (FU-738-001) | `Grep pairing(%3D\|=)eyJ` over `tickets/` |

## FU-REL13-01: the scan test fails on a slow simulator (added 2026-12-07)

- Measured in the release, not here: beta.13 iOS job, attempt 1 (`tickets/done/release-beta13-20261207/evidence/delivery/ios-attempt1-failures.txt` on `origin/personal` `127bc64358`). The test taps Scan at t = 19.15 s, waits for "Demo code found" from 21.32 s, and checks at 22.38 s and 26.33 s; the hint is gone by then, and `XCTAssertTrue` at `DemoUITests.swift:48` fails. Attempt 2 passed.
- Read: `QRCodeScannerViewController.swift:11` `demoFoundPause = 0.7`; line 68 sets the hint; line 70 opens the demo after the pause. The test (`DemoUITests.swift:43–51`) asserts the hint, then `waitForDemo`.
- Same attempt: `testFirstScreen` failed with "Failed to terminate org.autobyteus.mobile" at `DemoUITests.swift:127`: the simulator did not stop the app between tests, not a test assertion (FU-738-003).
- Base drift: `origin/personal` moved past this ticket's base (`b441ecbb5c` → `127bc64358`) in files near this change (`services/agentStreaming/agentStreamSnapshotApplication.ts`, `handlers/agentStatusHandler.ts`, `demo/graphql/runs.ts`, `runHistory.ts`, `autobyteus-ios/Info.plist`, `project.yml`, README). Not in `DemoUITests.swift`. The merge of the base follows TESTING.md "After a base refresh".

## Sources and commands

- `git -C /Users/normy/autobyteus_org/autobyteus-workspace-superrepo worktree add -b codex/ios-1515-demo-fixes-738 … origin/personal`
- D-1 measurement:
  - node: `env -i PATH=… HOME=<temp> TMPDIR=… node autobyteus-web/tests/e2e/native-video-node.mjs --output-dir=<temp> --origin-host=192.168.2.158 --listen-host=192.168.2.158 --secrets-file=<temp, mode 600>`, run from the 734 worktree;
  - probe: `xcodebuild … -configuration Release ENABLE_TESTABILITY=YES MARKETING_VERSION=1.5.15 CURRENT_PROJECT_VERSION=372 -only-testing:AutoByteusMobileUITests/Ticket738KeyboardProbe test`;
  - log: `xcrun simctl spawn <udid> log show --predicate 'eventMessage CONTAINS "T738DIAG"'`.
