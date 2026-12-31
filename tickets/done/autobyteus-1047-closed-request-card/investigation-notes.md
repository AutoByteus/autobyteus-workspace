# Investigation notes: autobyteus-1047

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1047-closed-request-card`, branch `codex/autobyteus-1047-closed-request-card`,
  base `origin/personal` at `8121047481` (fetched 2026-12-30, nothing newer). Finalization target: `personal`.
- Established by reading code and the user's four screenshots; nothing was run except the static mock. Paths are under `autobyteus-web`.

| # | Source | Finding |
| --- | --- | --- |
| 1 | `components/conversation/segments/ToolCallSegment.vue`, `userAction/UserRequestSegment.vue` | A successful `request_user_action` always goes to `UserRequestSegment`: the form while open, else its own gray line. Failed and running calls use `ToolCallIndicator` |
| 2 | `components/conversation/ToolCallIndicator.vue:212-224` | A click sets the right-side tab and the highlighted activity. The arrow is shown on the phone too |
| 3 | `git grep useRightSideTabs components/mobile composables/mobile pages`: no match | The phone reads neither, so a tap on any card does nothing there |
| 4 | `components/mobile/views/MobileActivityDetail.vue`, `docs/remote_access.md:31` | The phone's Activity already opens a call's status, arguments, logs, result and error. FU-003 of autobyteus-1016 and the reason of its DEC-013 were wrong |
| 5 | `composables/mobile/useMobileNavigation.ts:86,133,216` | Details are the entry `screen=activity&activityItem=<id>`, bound to the Activity screen |
| 6 | `components/mobile/MobilePairedShell.vue` | The run screen is mounted only for `screen=run` (`v-if`), and the chat has no kept scroll place. Details on another screen would lose his place; over the run screen the chat stays mounted, as the Activity list does under its details |
| 7 | `services/agentStreaming/handlers/toolActivityProjection.ts:123` | A tool's activity ID is its invocation ID |
| 8 | `stores/agentActivityStore.ts` `_enforceRecentWindow` | A run keeps its recent 100 activities, more after earlier pages are loaded. A card further back opens to "no longer available". The request's questions are on the card in any case |
| 9 | `components/conversation/UserMessage.vue:22-27`, `utils/userActionRequests/answerMessage.ts` | His message holds each question as a quote and its answer; both are shown |
| 10 | `utils/userActionRequests/requestAnswers.ts` `filledIn`; its callers `useUserActionCard.ts:195`, `stores/activeContextStore.ts:332` | Empty questions are left out, so the message alone does not tell an answer's number |
| 11 | `utils/toolCardPresentation.ts`, `services/agentStreaming/handlers/toolLifecycleHandler.ts:201`, `services/eventMonitor/recentEventMonitorPresentationWitness.ts:71` | What a card shows is one structure; its witness values decide when a row is drawn again. `launches` of `delegate_task` is the example of more than one line on a card |
| 12 | `autobyteus-server-ts/src` has no reader of the answer text (grep of its heading) | The server passes it on; changing which questions it names touches no reader but `readAnswers` |
| 13 | `components/workspace/agent/AgentConversationFeed.vue:154` | Waiting and read messages are drawn by the same `UserMessage` |

Second part (2026-12-31, for REQ-005 to REQ-014; paths from the repository's root):

| # | Source | Finding |
| --- | --- | --- |
| 14 | `autobyteus-server-ts/src/agent-execution/shared/runtime-agent-tool-exposure.ts:111-118` | One place gives the tool to every run with a member context outside an application, and adds its name to the requested names |
| 15 | `requestUserActionEnabled` readers: `agent-tool-mcp-session-registry.ts:134`, `request-user-action-mcp-adapter-provider.ts:21`, `agent-tools-mcp-instructions.ts:7`, `autobyteus-runtime-tool-exposure.ts:17`, `agy-agent-run-backend-factory.ts:113,139` | All follow that flag: the MCP tool list, the note, the native runtime's listed tools, Antigravity's eager tools at start and restore. So REQ-012 is one condition: also in the definition's or the Team's names |
| 16 | `selectedToolNames` in the same file | The names of the agent's definition and of its Team arrive there together, read at start and restore |
| 17 | `src/user-action-requests/user-action-requests.ts` | Open requests are kept and closed without looking at the agent's tools: a request asked before the update can still be answered |
| 18 | `src/startup/agent-tool-loader.ts:53` | The tool is in the shared registry as "User Action Tools", so the editors' tool lists can offer it |
| 19 | `tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts:85` | The live measurement uses an agent with `toolNames: []`; it needs the tool listed, and one case without it |
| 20 | `autobyteus-web/stores/activeContextStore.ts:282-332` | One open request per run comes from the server's list; a chat message takes along what is filled in |

Third part (2026-12-31, for the design):

| # | Source | Finding |
| --- | --- | --- |
| 21 | `autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.ts:64-160` | The native runtime creates every requested name the shared registry knows and does not read `requestUserActionEnabled`. An application's agent that lists the tool would get ours there (its call is refused in `ask`); an application's own tool of the name is taken out first (`application-agent-tool-composer.ts:49-60`) |
| 22 | `autobyteus-server-ts/src/agent-tools/mcp/agent-tool-mcp-catalog.ts:104-165` | Over MCP the adapter's `isAvailable` decides, also when the name is requested |
| 23 | `autobyteus-web/stores/userActionRequestsStore.ts`; `user-action-requests.ts:145` | A replacement reaches the window as one list: the old request gone, a new one of the same agent. `applyMessage` then deletes the old draft |
| 24 | `autobyteus-web/electron/windows/windowsPortHolder.ts:4-5` | On Windows, WSL's own relay (`wslrelay.exe`) makes ports of the node's Linux listen on Windows' `localhost`; the app reaches its node that way. So a `localhost` address of such an agent opens in the Windows browser. Read in the code, not tried on Windows |
| 25 | `autobyteus-agent-presentation-contracts/dist` | Built output is committed; the web and the server read it |
| 26 | `origin/personal` `f942368f1d` merged on 2026-12-31 | Changes none of the files of this design |
| 27 | Design reference, commit `36b4e7f3`, run in the browser | Phone and computer: links, description, two requests in a row, recommended answers behave as its specification says |

## Supplements

| Artifact | Purpose | Owner | Status |
| --- | --- | --- | --- |
| Screenshots `8.jpg` to `11.jpg`, saved in the Task | What the user saw | User | Evidence; not copied (public repository) |
| `evidence/mock.html` | The layout: card with the question inside, numbered answers | Solution Designer | Layout only |
