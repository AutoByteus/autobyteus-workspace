# Investigation Notes — autobyteus-688

## Investigation Meta

- Package: autobyteus-688; worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/conversation-order-688`; branch `codex/conversation-order-688`; base `origin/personal` `88ac6f7057` (the code under `autobyteus-web/services/{runHydration,agentStreaming}`, `autobyteus-server-ts/src/{services/agent-streaming,run-history}` is unchanged since `e11a7373a2`).
- How each finding was established: **Read** (code at the base) or **Reproduced** (a test was run). Nothing in these notes was copied from the founder's runs; his run was read for its shape only (question 1).
- Authorities read: see requirements-doc.md.

## Question (1): screenshots covered by 681

**Reproduced.**
- `autobyteus-web/services/runHydration/__tests__/handOverReadingMemberLoad.spec.ts` (commit `f998bd9af0` after the rebase; was `976c846c1e`) fails on `v1.5.15-beta.5` and passes on personal: eleven hand-over reads in an older turn, member loaded while its Team runs.
- Command: `pnpm -C autobyteus-web exec vitest run services/runHydration/__tests__/handOverReadingMemberLoad.spec.ts` after `pnpm prepare:shared-types` and `pnpm exec nuxt prepare`.

## How a conversation is put together (Read)

**Single agent (`/ws/agent/:runId`), autobyteus-461 SR-087:**
- `agent-stream-sequence.ts` numbers every frame of the run, keeps the frames of each unconfirmed turn, and drops them once the turn's end is seen and its records are written.
- `agent-stream-snapshot.ts` `activeRunSnapshot` keeps the stored entries of confirmed turns and sends the frames of the unconfirmed ones ("Each turn so comes from one source").
- The web's `agentStreamSnapshotApplication.ts` builds the stored part with `buildRunStoredState`, which uses `runProjectionConversation`, the second builder. It replays the turn frames through the stream handlers, the first builder.

**Every run has that sequence:**
- `agent-run-resource-manager.ts:96` attaches it to every AgentRun.
- Team members are AgentRuns made by the run manager (`flat-team-agent-execution-handle.ts:212`).

**`/ws/agent` cannot serve a member today:**
- `agent-stream-handler.ts:101-106` reads status through `getRunStatusProjection`, which reads the agent's metadata by run ID and answers `MISSING` for a run stored under its Team.
- `readStored` is `getAgentRunViewProjectionService().getProjection(runId)`, which reads the standalone layout.
- A member's stored files are read by `TeamMemberRunViewProjectionService` through its location (`requireLocation`), and by the Org's `agent-org-member-run-view-projection-service.ts`.

**A Team or Org member's view:**
- `memberLoader.ts` fetches `getTeamMemberRunProjection` or `getAgentOrgMemberRunProjection`, which carry no base.
- It builds the conversation with `buildConversationFromProjection`.
- While the root runs (`liveToolAuthority`), it merges with what the view shows through `reconcileTeamMemberToolState`. The browser's own Activity list is accumulated from root-stream frames since the page opened.
- Tool calls missing from the stored window are placed by `placeUnstoredToolCall` (time against the window's first entry).
- Pending inputs are kept by `overlayPendingUserMessages`.

**Root streams carry members' frames:**
- `TeamStreamingService.dispatchMessage` applies them with the root's `change_sequence` to each member's context.
- `agent_websocket_streaming_protocol.md` "Team Server Messages".

**Stored window (`local-memory-run-view-projection-provider.ts`):**
- It replays all chat traces (`buildHistoricalReplayEvents`) and keeps the last 100 event-monitor events (`recent-run-projection-policy.ts`).
- The stored Activity starts at the same event: the stored conversation and Activity share one window. **This corrects assessment.md**, which called them two windows. The differing window is the browser's live-accumulated Activity list.
- `hasEarlierActiveTraceEvents` is set when there are more than 100 events.

**Earlier pages:**
- `buildActiveTracePage` serves 50 events per page as "central-only" page events.
- They are shown by a separate browse presentation (`eventMonitorActiveTraceBrowse*.ts`; doc lines 1086-1116), a third builder.
- The web also trims live rows to 100 "visual events" with completed and mutable eviction rules (`enforceRecentConversationWindow`; doc lines 1118-1124).

**The user's own message:**
- No agent-stream event carries it: `agent-run-event-message-mapper.ts:107-170` maps no user-message type.
- The row comes from the local send, `AGENT_INPUT_STATE` (`userMessageProjection.ts`) and, after a reload, the stored user trace.
- In a Team, `MEMBER_INPUT_MESSAGE` is built by the Team (`team-run-agent-access.ts:45`), not by the member's run.
- *(Corrected, ARCH-REV-001 AR-001.)* The `forwarded` fact (`composeAgentRunInputObserver`) is **not** the moment: it comes after its turn's `TURN_STARTED`, and after the preface notice that `settlePreface` publishes (`agent-run.ts:420-430`). On native and Claude its turn comes only from the observed turn start (`agent-run-input-admission-state.ts:243-262, 292-304`). The moment is the claimed input's canonical `TURN_STARTED` in AgentRun's pipeline (design-spec.md C-3). The external recorder writes the user trace from `forwarded` today (`runtime-memory-event-accumulator.ts:82-109`).

**Memory order versus display order:**
- Both writers store a preface notice before its input, because the runtime must read the notice first.
- The view shows the input first. `raw-trace-to-historical-replay-events.ts:137-170` (`orderPrefaceNoticesAfterTheirInput`) reorders on replay, by time or source event.
- This is a real display rule, not a bug. It belongs in one place.

**Trace kinds replayed** (`raw-trace-to-historical-replay-events.ts:206-298`):
- user (with or without a sender);
- assistant, reasoning;
- tool_call and tool_result;
- system_task_notification;
- provider_compaction_boundary;
- run-scoped system instructions.

Each corresponds to a live frame type: SEGMENT_*, TOOL_*, SYSTEM_TASK_NOTIFICATION, INTER_AGENT_MESSAGE, COMPACTION_STATUS, SYSTEM_INSTRUCTIONS_SUPPLIED. The user message, which has none, needs a new one.

**Two server times:**
- Native traces stamp `Date.now()` in `autobyteus-ts` (`raw-trace-ingestion.ts:20,88`; `memory-manager.ts:437`).
- Live frames carry AgentRun's one `occurredAt` (protocol doc "Row Times").

**Within-turn sequence:** the stored `seq` counts within a turn (`memory-manager.ts:197` `nextSeq(turnId)`; `external-runtime-memory-writer.ts:42`).

**631 items today:**
- FU-001: compaction rows are placed by time (`recentEventMonitorWindow.ts:186-200`); the live row's time is now the node's (`compactionActivityProjection.ts:190`).
- FU-004: run list `conversationMutationEffects` `occurredAt = new Date()` (`agentStreamMutationEffects.ts:53`).
- FU-005: `runProjectionActivityHydration.ts:82` `return new Date()`.

**Readers of the stored conversation shapes:**
- the web (`runStoredStateLoader`, member hydration, `eventMonitorActiveTrace*`);
- the web demo node (`demo/streams/agentStream.ts`, `demo/graphql/runs.ts`);
- peer nodes (`remote-requests.ts`, `peer-client.ts`, `peer-run-stream-session.ts`).

No Android or iOS code reads them (the phone apps wrap the web).

## Audit: one fact, two partial copies, merged by time or window rules (REQ-B3)

1. A member's conversation: a stored projection without a base, merged with root-stream frames (681, 688).
2. The browser's Activity list (accumulated since the page opened) against the stored window, merged by `reconcileTeamMemberToolState`.
3. A user's own message: the local send, the input state and the stored trace (three copies, no event). A pending input is placed by time (681 C-3).
4. A Team member's input row: the Team's `MEMBER_INPUT_MESSAGE` against the member's stored user trace (two producers).
5. Earlier history: a third builder and a separate browse presentation against the live conversation.
6. Windows: the server's 100 events against the web's 100 "visual events" with its own eviction rules. Both can cut a turn.
7. Stored (memory) order against display order: the preface reorder heuristic (one legitimate rule, kept in one place).
8. Sender: the stored user trace against the live `sender_id` (585, 677). The second builder makes this possible.
9. Run list: live activity time from the viewer's clock against history from the node's (628 FU-004).
10. One event, two server times: trace `ts` against frame `occurred_at` (SD FU-004).

**Checked, not diseased:** the Team tab's participant message lists, which are loaded and then appended within one `live_sequence_id` (autobyteus-358).

## Unknowns

- U-1: events per turn in real use. This sizes the whole-turn window; it needs the founder's yes to count over his runs (DEC-004).
- U-2: which root-stream member frames the Team and Org views still read for themselves (approvals of unfocused members, file changes, token usage). The design inventories them.
- U-3: whether every trace kind replays to frames that fold to the same rows as live, per runtime. The design's prototype checks this.

## Findings of the invariant test (A-1, implementation, 2026-12-01; Reproduced)

- **F-1 (fixed in A, REQ-A5):** a direct inter-agent message shows as the person's own after a reload.
  - `global-agent-run-message-runtime-builders.ts:79` writes `direct_inter_agent_delivery`. `autobyteus-ts/src/agent/message/inter-agent-sender.ts:7` accepts only `inter_agent_delivery`, so the user trace stores `senderId: null`.
  - The second name has one writer and no reader (grep).
- **F-2 (B evidence, B-002 and Step 3):** a Team or Org member opened while its text streams loses that text until a reload.
  - `memberLoader.load` replaces the view with the stored window, which lacks the open segment: the external recorder writes it at SEGMENT_END.
  - The reconciler keeps tools only.
  - A single agent (E3) keeps it through SR-087's unconfirmed-turn frames.
- **F-3 (B evidence, B-003 and Step 4):** earlier pages show no notices. The page DTO and the GraphQL union have no notice visual (`buildEventMonitorActiveTracePageEvents`; `event-monitor-active-trace-page.ts`).
- **Passing:** 26 of 33 cases, including every E1 to E5 case of H-long, H-handover and H-toolheavy, and the founder's-shape E4.
- **F-4 (B evidence, Steps 1 and 2):** an agent's message that opens a turn, opened mid-turn (E3), splits the turn into two blocks.
  - Live shows `[-]:inter_agent` then `[turn-3]:tool,text`; a reload shows `[turn-3]:inter_agent,tool,text`.
  - Cause: `historical-replay-events-to-conversation.ts` gives an `inter_agent_message` entry no `turnId`. `activeRunSnapshot` keeps turnless entries from storage while the rest of the unconfirmed turn comes from frames, and 681 S-1 continues a block only for the same turn. The live `INTER_AGENT_MESSAGE` frame carries no turn either.
  - It was already reachable on Team and Org paths; the F-1 fix made it reachable on standalone runs. Recorded as `it.fails`.
