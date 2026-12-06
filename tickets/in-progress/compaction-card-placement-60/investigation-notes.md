# Investigation Notes — compaction card placement (autobyteus-60)

- Worktree: `/home/autobyteus/workspace/autobyteus-60`, branch `autobyteus-60-compaction-card-placement`, base `origin/personal` `db4d07c775` (2026-12-06).
- Root cause and history come from autobyteus-68 (`analysis.md`, a context file of Task autobyteus-60). They are summarised in E-0, not repeated.
- Environment used: `corepack pnpm install --frozen-lockfile --filter "./autobyteus-web..." --filter "./autobyteus-*-contracts" --ignore-scripts`, then `npx nuxi prepare` in `autobyteus-web`, then `pnpm run build` in each `autobyteus-*-contracts` (without that, specs that mount components fail to resolve `@autobyteus/application-sdk-contracts`). Specs run with `NUXT_TEST=true npx vitest run <paths>`.
- Note for later roles: building the contracts leaves `autobyteus-application-sdk-contracts/dist/` untracked in the worktree. Never commit it.

## Evidence

| ID | Source / Command | Observation |
| --- | --- | --- |
| E-0 | autobyteus-68 `analysis.md` | The card was correct from `41dade3181` (2026-06-02). autobyteus-681 (`dc8cfcd886`, merged `585526d725` 2026-12-01, first in `v1.5.15-beta.6`) let `findOrCreateAIMessage` continue a *complete* block of the same turn, so a loaded block keeps the rest of its turn. A compaction closes the block mid-turn; with Claude-shaped events the turn id stays the same, so the next output continues the closed block, and the card, placed by time before the first later *block*, falls after the whole block. 681's investigation sampled runs without compaction, and its only guard test has the Codex shape. |
| E-1 | `probes/ab68CompactionOrder.probe.spec.ts.txt` on `db4d07c775` | P1 `["USER:Do the work.","AGENT:[before compaction \| after compaction]","CARD(completed)"]`; P2 `["USER:Do the work.","AGENT:[part 1 \| part 2 \| part 3]","CARD(completed)","CARD(completed)"]`. Red. |
| E-2 | same, P3 (Codex: `phase: started`, `requested_turn_id: turn-1`, `execution_turn_id: turn-2`) | `["USER…","AGENT:[before compaction]","CARD(started)","AGENT:[after compaction]"]`. Correct in every version. |
| E-3 | `probes/ab60ReloadOrder.probe.spec.ts.txt` on `db4d07c775` (frames shaped as `history-run-events.ts:89-99` writes a stored Claude boundary, folded by `foldHistory`, a fresh view's fold; frame shape corrected in SR-002, E-13) | R1 (reload, finished turn) `AGENT:[before \| after], CARD(started)`; R2 (reload of a running turn, then live output) `AGENT:[before \| after \| live], CARD`; R3 (reload of a running turn, then a live compaction, then live output) `AGENT:[before \| live after], CARD(completed)`. All red. |
| E-4 | `services/agentStreaming/handlers/__tests__/turnBlockContinuation.spec.ts` | 681's five cases: a loaded block is complete and holds its turn; live output of that turn continues it; another turn, a notice, or an event without a turn id starts a new block. |
| E-5 | `autobyteus-server-ts/src/run-history/projection/history-run-events.ts:8-13, 89-99, 104` | A reload is the run's stored history as live frames, folded by the same handlers. Each stored turn ends with a synthetic `TURN_COMPLETED` (`closeTurn`, also at the end of a still-running turn), which is why a loaded block is complete. A stored compaction is one `COMPACTION_STATUS` frame carrying `provider` and `kind: provider_compaction_boundary` when it has a boundary key. |
| E-6 | Prototype (reverted; not committed): in `handleCompactionStatus`, when the existing close rule fires and the last message is an agent block, mark it complete and set a block field "ended at a compaction"; in `findOrCreateAIMessage`, do not continue a complete same-turn block that has it. | P1 `AGENT[before], CARD, AGENT[after]`; P2 `AGENT[1], CARD, AGENT[2], CARD, AGENT[3]`; P3 unchanged; R1–R3 `AGENT[before], CARD, AGENT[after…]`. `AgentCompactionLiveFlow.spec.ts`, `turnBlockContinuation.spec.ts`, `agentStatusHandler.spec.ts`, `recentEventMonitorWindow.clockOrder.spec.ts`, and all of `services/agentStreaming` and `services/eventMonitor`: 36 files, 361 tests, green. |
| E-7 | First prototype variant: set the field only when marking complete changed `isComplete` | R3 stays red: after a load the block is already complete (E-5), so the close "changes nothing", the field is never set, and the live output continues the block. **The field must be set whenever the compaction ends the block, whether or not it was already complete.** |
| E-8 | `autobyteus-server-ts/src/agent-execution/backends/{grok/grok-build,deepseek-harness/deepseek-harness,antigravity/stream/agy}-compaction-status-payload.ts` | Grok, DeepSeek Harness and Antigravity also send `provider` and the same `turn_id`, so they have the Claude problem today and the same fix covers them. The Claude payload uses `claude.status_compacting` (compacting), then `claude.compact_boundary` (compacted) (`claude-compaction-status-payload.ts:5-30`). |
| E-9 | `autobyteus-server-ts/src/agent-memory/services/provider-compaction-boundary-recorder.ts:33-76` | One stored trace per boundary key, `ts = provider_timestamp ?? event time`. Reload therefore shows one card per compaction, at that time. |
| E-10 | `tickets/done/response-blocks-681/*.md` | No mention of compaction anywhere in 681's ticket. |
| E-11 (SR-002, from ARCH-REV-001 AR-001) | `services/agentStreaming/agentStreamSnapshotApplication.ts:26-36`; `AgentStreamingService.ts:316-323` | A reconnect (page hidden, connection lost, history cursor expired) receives `AGENT_STREAM_SNAPSHOT`, and `applyAgentStreamSnapshot` folds it into the **same** context. It clears the activities, resets the view baseline and replaces the conversation, but keeps `context.state.compactionStatus`. The stored compaction frames carry the live operation id (`raw-trace-to-historical-replay-events.ts:127`; Claude `provider_event_id = operationId`, `claude-compaction-status-payload.ts:29, 46`), so the activity id is the same as the live one and `shouldCloseCurrentAIMessageForCenterCompaction` (`agentStatusHandler.ts:256-267`) finds the compaction already seen: no close. |
| E-12 | `probes/ab60SnapshotOrder.probe.spec.ts.txt` (S1) | Live compaction, then the real `applyAgentStreamSnapshot` into the same context with the stored frames, then live output. Base: `AGENT[before \| after \| live after reconnect], CARD`. SR-001 design alone: the same (red). SR-001 plus `context.state.compactionStatus = null` before the snapshot fold: `AGENT[before], CARD, AGENT[after \| live after reconnect]`. With that prototype, `components/workspace/agent`, `services/agentStreaming`, `services/eventMonitor` and `stores`: 179 files, 1727 tests green. Prototype reverted. |
| E-13 | `claude-compaction-status-payload.ts:29-37`; `provider-compaction-boundary-recorder.ts:33-76` | A Claude compaction is stored as **two** traces, because the compacting status and the boundary have different boundary keys (the source surface is part of the key). Both carry the operation id, so a reload folds `started` then `completed` of one activity. The SR-001 R-probes used one frame with `provider_event_id` = the boundary key, which the server never writes; corrected in SR-002 (all probes red on base and green with the prototype). |
| E-14 | `stores/tokenUsageCompactionMarks.ts:14-26`; `components/workspace/usage/TokenUsageMeterPanel.vue:273-281`; `agentStatusHandler.ts:103-108` | The meter's "compaction completed" mark (the previous reading shown muted with a note, for the `autobyteus` and `claude_agent_sdk` runtimes, until that run's next live model call) fires when a fold reaches a `completed` status that differs from the previous one. On a first open it fires for a stored completed compaction. On a reconnect today it fires too, because the stored `started` frame replaces the status before the stored `completed` frame (E-13). Resetting the status before the snapshot fold therefore makes a reconnect behave exactly as a first open does, and as today's reconnect already does for Claude. |

## Census: every place that continues, closes or reads an agent block (the Task's required list)

Searched with `grep -rn "findOrCreateAIMessage|markConversationComplete|isComplete\s*=\s*true|isComplete: true"` and `"messages\[.*length - 1\]|messages.at(-1)|\.isComplete\b"` over `autobyteus-web` (tests excluded), plus every `type: 'ai'` creation.

### A. Callers of `findOrCreateAIMessage` (continue or open a block)

| # | Place | Turn id passed | Today after a compaction ended the block (Claude shape) | With the fix |
| --- | --- | --- | --- | --- |
| A1 | `segmentHandler.ts:78` `handleSegmentStart` (new text/reasoning/tool segment) | yes | continues the closed block: **the bug** | new block after the card |
| A2 | `segmentHandler.ts:403` `createSyntheticSegmentFromContent` (content for an unseen segment) | yes | same as A1 | same as A1 |
| A3 | `toolLifecycleHandler.ts:115` `createSyntheticToolSegment`, non-projectable fallback (tool event with no segment yet) | yes or null | same as A1 when a turn id is present | same as A1 |
| A4 | `toolLifecycleHandler.ts:145` `createSyntheticToolSegment` | yes or null | same | same |
| A5 | `agentStatusHandler.ts:134` `handleError`, diagnostic error | yes or null | same | the error row goes after the card (it happened after) |
| A6 | `agentStatusHandler.ts:154` `handleError`, terminal error | yes or null | same | same |
| A7 | `teamHandler.ts:42` inter-agent message in its turn (688 C-3) | yes or undefined | same | same |
| A8 | `systemTaskNotificationHandler.ts:23` notice | never | new block after any complete block | unchanged (the rule's turn branch never applies) |

`handlers/index.ts:5` only re-exports; `agentStatusHandler.spec.ts:72` mocks it. No caller outside `services/agentStreaming/handlers`.

### B. Writers that close a block (`isComplete = true`)

All go through `markConversationComplete` (`agentStatusHandler.ts:240-254`) except one creation:

| # | Place | When | Mid-turn? | Affected by the fix? |
| --- | --- | --- | --- | --- |
| B1 | `agentStatusHandler.ts:60` `handleAgentStatus` | Idle, Offline, non-recoverable Error | No (turn end) | No |
| B2 | `:73` `handleAssistantComplete` | assistant complete | turn end | No |
| B3 | `:80` `handleTurnCompleted` | live turn end, and the reload's synthetic turn end (E-5) | No | No. The 681 continuation after a load depends on it and stays. |
| B4 | `:88` `handleTurnInterrupted` | turn interrupted | No | No |
| B5 | `:110-113` `handleCompactionStatus` | provider compaction entering a center-feed phase (`shouldCloseCurrentAIMessageForCenterCompaction`, `:256-267`) | **Yes** | **Yes. The only change.** |
| B6 | `:149` `handleError`, "Error executing tool …" | tool error | Yes | No. Its later same-turn output keeps continuing the block (681 behavior). No card, so no placement issue; out of scope. |
| B7 | `:167` `handleError`, terminal error | after the error segment | turn end | No |
| B8 | `runSubmission/localUserSubmission.ts:233-245` | a local send the node never saw; pushes a complete block with no `turnId` | n/a | No (no turn id, so never continued) |

### C. Readers of block boundaries or the last block

| # | Place | What it reads | Effect of a compaction now splitting the block |
| --- | --- | --- | --- |
| C1 | `eventMonitor/recentEventMonitorWindow.ts:76-90` `flattenConversation` | gives each segment its block's time | after the split, the "after" block has its own (later) time: **this is what places the card** |
| C2 | `:129-142` `mergeCompactionsIntoConversation` | card before the first row whose time is later; at an equal time the message goes first | unchanged; relies on ASM-001 |
| C3 | `:149-213` `buildRecentEventMonitorPresentation` | groups a block's consecutive segments into one row; a card or notice breaks the group | unchanged |
| C4 | `:103-112` `markUsageRows` | usage on each block's last row | a split response shows usage on each block's last row, as it did before 681; usage is filled only for stored or fixture blocks (no live writer found: `grep completionTokens\s*=`) |
| C5 | `agentStreaming/historyWindow.ts:19-23` `turnOfSegment` | a segment's turn: its stream identity, else its block's `turnId` | both blocks hold the same turn, so the window keeps them together (a turn is never split) |
| C6 | `segmentHandler.ts:313-318` `timeOfSegmentMessage` | the time of the block holding a segment (Activity rows from SEGMENT_END) | a segment after the compaction takes the "after" block's time, which is more accurate |
| C7 | `segmentHandler.ts:344-358` `findStreamSegment`, `:323-342` `findSegmentById`, `toolLifecycleHandler.ts:150-168` `ensureToolLifecycleSegment` | search **all** blocks for an existing segment | a segment begun before the compaction still updates in the "before" block; no new block is opened for it |
| C8 | `agentStatusHandler.ts:277-342` interrupt and error terminalisation | the last block's open tool segments | after a split, only the last block's open tools are terminalised; a tool started before the compaction and still open at an interrupt keeps its state. Pre-681 behavior; a compaction runs between model calls, when the earlier calls have finished. |
| C9 | `historyWindow.ts:72-80` `putEarlierPageFirst` (earlier page) | identities | a page is folded by the same handlers, so the same split rule applies |
| C10 | `collaborationMessages/collaborationParticipantMessages.ts:134, 175` | `page.messages.at(-1)` of collaboration pages | another data set (participant messages), not agent blocks; not affected |

### E. The close rule's input: `context.state.compactionStatus` (SR-002)

Search: `grep -rn "compactionStatus"` over `autobyteus-web` (tests excluded).

| # | Place | Role |
| --- | --- | --- |
| E1 | `types/agent/AgentRunState.ts:57` | declared, `null` on a new view (first open) |
| E2 | `agentStatusHandler.ts:97, 102` `handleCompactionStatus` | reads it as `previousStatus` (close rule, meter mark, activity id via `projectCompactionStatusToActivity`), then writes the new status |
| E3 | `compactionActivityProjection.ts:100-135` | uses `previousStatus` to match a provider lifecycle's later events to the same activity |
| E4 | `stores/agentRunStore.ts:436`, `stores/agentOrgContextsStore.ts:424`, `stores/agentTeamRunStore.ts:226` | after a confirmed native termination, set it from `applyConfirmedNativeTermination` (native, not provider, compactions) |
| E5 | `agentStreamSnapshotApplication.ts:26-36` | **does not reset it** while it replaces everything else the fold builds (AR-001) |

The folds into a context are:
- `foldHistory` (test support);
- `earlierHistory.ts:45`, into a **fresh** context, so `null`;
- `applyAgentStreamSnapshot`, into the **existing** context, its only caller being `AgentStreamingService.ts:321`, the run, member and Org stream.

The `mobile/*` hits are local computed names, not this state.

### D. Where the card's place comes from

- Live and reload use the same path: `handleCompactionStatus`, then `projectCompactionStatusToActivity` (`compactionActivityProjection.ts`, `centerTimelineTimestamp = occurred_at` for a center phase), then `agentActivityStore.upsertCompactionActivity`. That keeps the first center-phase time, and `buildRecentEventMonitorPresentation` reads it.

## Consequence for the design

Exactly one place closes a block mid-turn because of a compaction (B5), and A1–A7 are the places that would wrongly continue it. Neither the wire nor the stored data needs anything new.

The close rule also depends on `compactionStatus` (§E). A fold that rebuilds the view must start it as a first open does, or a reconnect misses every stored compaction it saw live (E-11, E-12).
