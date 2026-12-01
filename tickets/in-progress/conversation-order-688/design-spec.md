# Design Spec — autobyteus-688

## Solution And Approval Basis

- Requirements: `requirements-doc.md`, approved within the founder's direction (SR-002).
- **Part A** (REQ-A1 to A4) is complete and is routed to implementation.
- **Part B** (REQ-B1 to B3) is a design for the founder. Its data contract (below) goes to him first; the rest of B's design follows his answer. **Nothing of B is built before he approves it.**
- Authorities read: `design-principles.md`, `architecture-design.md`, `DESIGN.md`, `TESTING.md`, `agent_websocket_streaming_protocol.md`. No conflict found. One discrepancy is recorded and fixed by REQ-A3: the web architecture doc's trace-file sentence.
- Evidence: `investigation-notes.md`.

## Part A — the invariant test, the run list's clock, the doc

### Change Scope (Part A)

| Change | Files |
| --- | --- |
| Add | `test-support/conversation-order/` (`vitest.config.mts`, `README.md`, `syntheticRunHistory.ts`, `conversationEntryPoints.ts`, `conversation-order.integration.test.ts`); a mobile-shell probe case `MSP-688-1` |
| Modify | root `package.json` (script `test:conversation-order`, as `test:native-input-history`); `autobyteus-web/services/agentStreaming/agentStreamMutationEffects.ts` and its two callers in `agentStreamMessageProjector.ts`; `autobyteus-web/docs/agent_execution_architecture.md` (one sentence); `TESTING.md` "Test layers" (one row for the new command, `docs(testing)` commit: a new harness is a rule change TESTING.md allows) |
| Keep | the regression spec commit `f998bd9af0` (merged with the ticket after beta.6) |
| Leave alone | every conversation builder, loader and reconciler: B decides their future; 631 FU-001 and FU-005 (DEC-002) |

### A-1. The invariant test (REQ-A1)

**Layer.** Workspace native-to-web integration, as `test-support/native-input-history/` does:
- real server code;
- real web stores and handlers;
- one vitest process, under its own config reusing the web's;
- no HTTP.

The phone is proven separately on the phone bundle (TESTING.md: renderer behavior the phone offers).

**One history, written once, read by every entry point.** `syntheticRunHistory.ts` builds a scripted list of canonical `AgentRunEvent`s with invented content. The same list feeds both of:
- **the store:** the real external-runtime recorder path (`RuntimeMemoryEventAccumulator` with `ExternalRuntimeMemoryWriter`) into a temporary memory folder, plus each input's `forwarded` fact, as AgentRun delivers it;
- **the stream:** the real mapper (`getAgentRunEventMessageMapper`) into frames with `occurred_at`.

The native writer is a second history source when the native fixture of `native-input-history` can produce the shapes cheaply. Otherwise its absence is recorded, and B's prototype covers it.

**Shapes**, all invented:
- **H-long:** 3 or more windows of ordinary turns.
- **H-handover:** a runtime-switch notice, then one turn of 11 `run_bash` reads of a journal, then later turns whose stored window no longer holds that turn. This is the founder's shape.
- **H-toolheavy:** one turn of 120 tool calls, more than a window.
- **H-mixed:** a preface notice with its input, a standalone notice, an inter-agent message, and a compaction.

**Entry points.** Each returns the rows the view shows, normalized to `[row kind, sender, text, tool invocation ids and statuses, turn]`:

| ID | Entry point | Production path driven |
| --- | --- | --- |
| E1 | Live from the start | every frame through `dispatchAgentStreamMessage` into a fresh context |
| E2 | Stopped run, opened or reloaded | `storedRunSnapshot` (real provider over the final traces) then `applyAgentStreamSnapshot` |
| E3 | Active run opened mid-turn | a real `AgentStreamSequence` fed the events to point k; `activeRunSnapshot`; `applyAgentStreamSnapshot`; then the frames after k |
| E4 | Team member opened while its Team runs | frames to k into the member's context as `TeamStreamingService` dispatches them; then `memberLoader.ensure` with a Team target whose `fetchProjection` is the real provider over the traces at k and whose `liveToolAuthority` is true; then the frames after k |
| E5 | Org member | E4 with the Org target |
| E6 | Earlier pages | the browse presentation's rows for each earlier page, then the window's rows |

**Assertions.**
- For each history and each k (a turn boundary and mid-turn), every entry point's rows equal E2's rows over the window E2 shows.
- E6's concatenation equals the run's full rows.
- Where today's design cuts windows differently (the server counts 100 events, the web 100 "visual events"; investigation audit item 6), the test compares from the first row both show. It also asserts that the only difference is rows missing at the oldest edge. B tightens this to full equality.
- A case that fails for another reason is a product defect. It is reported to the Solution Designer with its cause (TESTING.md rule 9) and not skipped.

**The founder's shape must fail on `v1.5.15-beta.5`** (AC-A1). The H-handover E4 case is run once against that tag in a temporary worktree, and the result is recorded.

**Phone (MSP-688-1).**
- A mobile-shell probe case opens a run with the H-handover shape on the phone bundle and asserts that the last row is the agent's summary text, not a tool card.
- It uses the probe's existing way of providing history.
- If no existing fixture can produce the shape, the engineer asks the Solution Designer for an evidence decision before building one.

### A-2. The run list's clock (REQ-A2)

- `conversationMutationEffects(eventMonitor, occurredAt)` loses its default `new Date().toISOString()`: `occurredAt` becomes required.
- Its two callers in `agentStreamMessageProjector.ts` (lines 66 and 171) pass the frame's `occurred_at`. The parser already requires it on every message that makes a row (protocol doc "Row Times").
- No other caller exists (Read: `grep conversationMutationEffects(`).
- **Revised by DEC-005.** The shared `conversationResult` takes `occurredAt: string | null`:
  - timed frames and `AGENT_COMMAND_ACK` pass `occurred_at`;
  - `MEMBER_INPUT_MESSAGE` passes `received_at`;
  - `AGENT_INPUT_STATE` passes its newest `accepted_at`, or null;
  - `SEGMENT_END` and `AGENT_STATUS` pass null;
  - with null, the navigation is `{ kind: 'NONE' }` while `conversationChanged` stays.
- Test: a unit spec dispatches a timed frame with a fixed `occurred_at` under a mocked system clock set to another time, and asserts the run's navigation effect carries exactly the frame's time.

### A-3. The doc (REQ-A3)

In `agent_execution_architecture.md` "Bounded Recent Event Monitor Window", "reads only `raw_traces_active.jsonl`" becomes: it reads the run's chat traces, meaning its runtime-switch segments and then the active file (`memory-file-store.ts` `readChatRawTraces`); compaction segments are not read.

### Task Size And Architectural Risk (Part A)

- `task_size`: **Medium**: a new test harness across server and web code, one small product change, one doc sentence.
- `architectural_risk`: **Low**: no contract, persistence, ownership or concurrency change. The product change removes a viewer-clock default.
- Escalation trigger: the harness needs a production hook to drive an entry point (DESIGN.md rule 11 forbids test-only production code). That would be a Design Impact back to the Solution Designer.

## Part B — one source, one order, one builder (for the founder)

### The rule

> A conversation is its run's own events, in the run's order, folded by one builder. The node sends them; the screen only folds and shows them.

Concretely:
- **one source:** every agent conversation, whatever the run is (standalone, delegated, Team member, Org member, on a peer node), is fed only by that run's own stream;
- **one order:** the run's order. Stored turns come first, then the turns not yet confirmed, then the live frames by number. A turn is never cut;
- **one builder:** the web's stream handlers. Stored history arrives as the same frames as live;
- **every row is an event:** a user's message gets its own event. A pending input is not a row: it is shown after the rows until its event arrives.

### Data Contract (Principle 17; awaiting the founder)

**C-1. The agent stream snapshot (`AGENT_STREAM_SNAPSHOT`), changed:**

```
{
  frames: AgentFrame[],            // the run's history from the window's first turn, in order: stored turns replayed
                                   // as frames, then the frames of the turns not yet confirmed. Folded by the handlers.
  earlier: string | null,          // cursor to the earlier whole turns; null when the frames start at the run's start
  input_state: AgentInputStateDto | null,   // unchanged
  base_sequence: number,           // unchanged
  live_sequence_id: string | null  // unchanged
}
```

- **Removed:** `stored` (the projection: conversation entries, activities, summary, `lastActivityAt`, `hasEarlierActiveTraceEvents`) and `turn_frames` (now part of `frames`).
- **Readers:** the web's snapshot application. It folds `frames` with the stream handlers into an empty conversation and Activity list.
- **Writers:** `activeRunSnapshot`, `storedRunSnapshot` and the peer relay.
- A frame in `frames` carries no sequence number. Only frames after the base are numbered, as today.

**C-2. History frames:**
- They have the same message types and payload schemas as live frames.
- One server converter makes them from the run's memory traces. Each stored row kind has its frame:

| Stored | Frames |
| --- | --- |
| user input | `USER_MESSAGE` (C-3) |
| input from another agent | `INTER_AGENT_MESSAGE` |
| assistant text, reasoning, media | `SEGMENT_START`, one `SEGMENT_CONTENT` with the whole text, `SEGMENT_END` |
| tool call and result | `SEGMENT_START` of the tool's type, then its final `TOOL_EXECUTION_*` (status, result or error, logs) |
| notice | `SYSTEM_TASK_NOTIFICATION` |
| compaction | `COMPACTION_STATUS` |
| system instructions | `SYSTEM_INSTRUCTIONS_SUPPLIED` |
| turn end | `TURN_COMPLETED` |

- Each history frame's `occurred_at` is the trace's `ts`.
- The display rule "a preface notice shows after its input" moves into this converter, its one owner. It is a real display rule (memory order is notice first, so the runtime reads it first), not a fix for a bug.
- The converter replaces the projection's conversation and Activity builders.

**C-3. A new run event and frame, `USER_MESSAGE`:** an input entered the conversation.

```
USER_MESSAGE { turn_id, message_id, dedupe_key, content, context_file_paths, sender_peer_node: string | null, occurred_at }
```

- **Writer:** AgentRun, from its input fact `forwarded` (every runtime has it), published before the input's preface notice.
- **Readers:**
  - the stream handlers make the user row;
  - the pending tray drops the input-state entry with the same `message_id`;
  - the external memory recorder writes the user trace from it, so the stored order is the published order.
- `MEMBER_INPUT_MESSAGE` stays a Team event for the Team tab's message lists only.

**C-4. Earlier history:** a read for one agent run, `{ frames: AgentFrame[], earlier: string | null }`. It returns the whole turns before the cursor, at least 50 rows, made by the same converter. The web folds them with the same handlers and puts them before the rows it shows. Because turns are whole, folding earlier turns separately gives the same rows as folding everything together.

**C-5. The window:** the newest whole turns, holding at least 100 rows. The node uses it for the snapshot; the web uses it to trim. A turn is never cut (DEC-004 sizes this).

**C-6. Which stream feeds a conversation:**
- `/ws/agent/:agentRunId` for every agent run: standalone, delegated, Team member, Org member. A run on a peer node goes through the node's existing relay of the same stream (`/ws/peer-run`).
- The node's agent stream learns to find a member's status and stored files through its Team or Org.
- The Team and Org streams stop feeding conversations. Commands keep their Team or Org route.
- What the root views still read from member frames (approvals of unfocused members, file changes, token usage) is inventoried in the design.

**C-7. Persisted data:** Not affected. The traces are read as today; no stored record changes; old runs replay through the same converter.

### Contract walks (by reading; the prototype comes next)

| Case | Walk |
| --- | --- |
| UC-1 single agent, live | snapshot `frames` (stored turns plus the running turn), then numbered frames. One fold. |
| UC-2 reload or phone | the same snapshot. A stopped run has all its window's turns from storage. The same fold, so the same rows. |
| UC-3 member while the Team runs | the member's own snapshot: no merge with what the Team stream showed, because the Team stream no longer feeds conversations. The founder's 11 reads are in their own older turn, in their place, or not yet loaded. |
| UC-4 mid-turn | the running turn comes only from its frames (today's 461 rule), so it is never split. |
| UC-5 earlier history | whole earlier turns, folded and put first. |
| Pending input | shown after the rows; replaced by its `USER_MESSAGE` row. Never placed by time (681 C-3 cannot happen). |
| Compaction | a frame in the run's order; placed by position, not time (631 FU-001 cannot happen). |

**Validation still to run:**
- A prototype over synthesized traces: history frames folded by the handlers give the same rows as the live frames of the same history, for each runtime writer (U-3).
- With the founder's yes, a read-only count of rows per turn over his stored runs (DEC-004).

### 631 items (REQ-B2)

- **FU-001:** gone by construction (C-5, walks).
- **FU-005:** the file goes (C-2 replaces the Activity builder).
- **SD FU-004:** no change (DEC-003). Time only labels a row; making one stamp would change `autobyteus-ts`'s memory writer, and that is not worth it.

### What B removes (expected; confirmed in the full design)

On the web:
- the stored-projection conversation and Activity builders (`runProjectionConversation`, `runProjectionActivityHydration`);
- the member merge: most of `memberLoader`, plus `teamMemberToolStateReconciliation`, `unstoredToolCallPlacement` and `overlayPendingUserMessages`;
- the browse presentation's own builder;
- the 100-visual-event eviction rules.

On the server:
- the projection's conversation and Activity builders for views;
- the Team and Org member projection queries;
- the page projection (`event-monitor-active-trace-page-*`).

### Steps (sizes and risks, to be refined)

1. **History frames and `USER_MESSAGE`** (server). Medium. Risk: the converter must cover every stored kind of every runtime; the prototype proves it first.
2. **The web folds `frames`**; the stored builders go. Medium. Risk: Activity details that only the projection carried today.
3. **Members on their own stream** (server lookup through Team and Org; web switches member views). Large, High. Risk: access rules for a member's stream (Node Access Model) and the root views' remaining needs (U-2).
4. **Whole-turn windows and earlier history** (C-4, C-5); the browse presentation goes. Medium. Risk: a visible scroll change (to be decided with the design).

Part A's test is the acceptance test for each step.
