# Investigation Notes

## Meta

- Package: `response-blocks-681`. Task autobyteus-681.
- Worktree: this one, on branch `codex/response-blocks-681`.
  - It was paused on 2026-11-30 until autobyteus-677 was delivered, then resumed on 2026-12-01.
  - On resume it was fast-forwarded to `origin/personal` @ `1131b41003`, which includes 677.
  - Nothing is committed yet.
- Reproduction tools (copies are in `evidence/investigation/`):
  - **The capture** (`capture.mjs`) runs an isolated node with a temporary data root and a real Claude Agent SDK Team member.
    - Model: `claude-haiku-4-5-20251001`, the catalog's haiku. The signed-in CLI runs with the real `HOME`.
    - It records every Team stream frame, the member's stored projection (`getTeamMemberRunProjection`: conversation, activities and `hasEarlierActiveTraceEvents`) and every event-monitor active-trace page.
    - All data is synthetic: the prompts are in `prompt*.txt`.
  - **The replay** (`replay.investigation.spec.ts.txt`) is a vitest file run in `autobyteus-web`. It is not committed. It feeds the captured frames through the production member dispatch (`toAgentProjectionMessage` → `dispatchAgentStreamMessage`), then builds:
    - the live messages and their "latest" presentation;
    - the reloaded conversation (`buildConversationFromProjection`);
    - the earlier-pages browse presentation;
    - the **member load in a live Team** (`reconcileTeamMemberToolState`, exactly as `memberLoader` calls it).
  - Outputs: `run*-replay.json`.

## Where the split is NOT (reproduced, not assumed)

- **The runtime is not the difference.** Both of the founder's engineers run `claude_agent_sdk`. I checked run metadata only.
- **The live stream groups correctly.**
  - Runs 1 and 3 (8 tool calls in one turn, a background task, then a provider-started turn) live: one AI message per turn, `user | ai(tool×6–8, text) | notice | ai(tool×2–3, text)`.
  - In run 3 the background completion landed mid-turn while sequential calls were running; still one message per turn.
  - Every status frame during the turn is `running`; nothing closes the message mid-turn.
- **The reloaded conversation groups correctly.** In runs 1, 3, 5 and 6, `buildConversationFromProjection` gives one AI message between user messages.
- **The earlier-pages browse view groups correctly.** In runs 3 and 5 it gives one assistant item per `turnGroupId`, e.g. 120 tool calls in one item.
- **The founder's API/E2E engineer run has normal stored data.** I read field names and turn ids only, no content. All its traces in the active file carry turn ids: one long turn of tool calls with assistant text between groups.

## Cause (reproduced, runs 5 and 6)

**A member load in a live Team adds stray single-tool blocks.**

- `services/runHydration/memberLoader.ts:128` calls `reconcileTeamMemberToolState`. It runs when the member is loaded while its Team is active and not recovering (`liveToolAuthority`, `teamMemberProjectionHydrationService.ts:39`). The Org has the same path (`agentOrgContextHydration.ts:183`, `agentOrgContextsStore.ts:172`).
- The reconciliation decides every tool id that is either in the stored projection or retained in the live state (`currentActivities` from the Activity store, plus the live conversation).
- Each decided tool **not present in the stored conversation window** is pushed as its own message, `{ type: 'ai', segments: [that one tool], isComplete: true }`, at the end of the conversation (`teamMemberToolStateReconciliation.ts:137–140`). `AIMessage.vue` renders one avatar per message, so each of these becomes its own row with the agent's picture. They also sit **below** the latest response even though they are older.

**Why live state and the stored window differ: three windows counted three ways.**

| Window | Owner | Counts |
| --- | --- | --- |
| Stored projection window | server, `RECENT_RUN_PROJECTION_EVENT_LIMIT = 100` (`recent-run-projection-policy.ts`) | the last 100 **replay events of any kind**: user, text, notice, tool |
| Live Activity store | web, `RUN_ACTIVITY_WINDOW_LIMIT = 100` (`runActivityWindowPolicy.ts`) | the last 100 **tool calls** |
| Live conversation window | web, `RECENT_EVENT_MONITOR_VISUAL_LIMIT = 100` (`recentEventMonitorWindow.ts`) | the last 100 **visuals** |

So the live store holds about one older tool call for every non-tool event (text, notice, user message) in the stored window. Each of those becomes a stray one-tool block.

**The prediction was confirmed:**

| Run | Stored window | Member load result | Live view |
| --- | --- | --- | --- |
| Run 5: 120 tool calls, 1 closing text | 99 tools + 1 text | 1 single-tool block | one block |
| Run 6: 120 tool calls, a text line after each batch of 10 | 90 tools + 10 texts | 10 single-tool blocks at the bottom (`ai[tool]:complete` ×10) | one block |

**Why the founder saw it on the API/E2E engineer and not on the 654 implementation engineer.**

- The API/E2E engineer writes text between tool groups and receives background-task notices, so its stored window has many non-tool events. That gives many stray rows: the screenshot's eight consecutive Bash/Write rows, each with a picture.
- The 654 implementation engineer's run is one turn of mostly tool calls, so it gives few or none.
- The load happens when a member is opened in a running Team window, or after the Team's state is rebuilt. It is not a property of the runtime.

## Design notes (for the design spec)

- The intended rule: the consecutive output of one agent is one block until the person or another agent speaks, or a real turn boundary. That rule already holds in the live, reloaded and browse paths.
- The defect is in the one place that **creates blocks while merging live and stored state**. A tool the stored window does not show must not become a block of its own.
- Three window definitions with one name ("recent 100") is a one-owner-per-fact problem (principle 11). The design must decide whether the fix only stops creating blocks, or also aligns the windows.

## Additional findings (2026-12-01, after the cause)

- **A second, smaller split (C-2): a load in the middle of a turn.**
  - `buildConversationFromProjection` marks every loaded agent block complete (`runProjectionConversation.ts:323`), and `findOrCreateAIMessage` opens a new block after a complete one (`segmentHandler.ts:258`).
  - So output that continues the turn after any load lands in a second block: opening a running agent, a member load, or a rebuild.
  - Replayed on run 3, with a load at the third tool call: `user | ai(3) | ai(6) | notice | ai(4)`. Live without the load: `user | ai(9) | notice | ai(4)`.
- **The stored projection already carries each agent-output entry's `turnId`** (the Team member projection in the capture; `run-projection-types.ts:51–55`, "the web ignores it").
- **Memory is written through a queue beside the stream** (`agent-run-memory-recorder.ts` `attachToRun` → `enqueue`). A tool call the view has seen can therefore be not yet stored, completed ones included.
- **The DEC-002 rule was checked on real frames.** A stray call is older when its Activity time is before the stored window's first entry:
  - run 5: 1 of 1 stray classified older;
  - run 6: 10 of 10 (`run5-replay.json`, `run6-replay.json`, `memberLoad.dec002`).
- **The phone shares the path.** `MobileRunTargetView.vue` renders the same `AgentEventMonitor`, and the stores and handlers are the same.
