# Design Spec — autobyteus-688

## Solution And Approval Basis

- Requirements: `requirements-doc.md`, approved within the founder's direction (SR-002).
- **Part A** (REQ-A1 to A4) is complete and is routed to implementation.
- **Part B** (REQ-B1 to B3) is a design for the founder. Its data contract (below) went to him first.
  - His answer, 2026-12-01: "as long as you are following the design principle and make our architecture better, then it's automatically approved, right? that the ownership is extremely important". The contract direction is approved on that basis, and ownership is the design's leading criterion.
  - **Nothing of B is built before he approves the completed design.**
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

### A-4. One name for an inter-agent input (REQ-A5)

- `global-agent-run-message-runtime-builders.ts:79` writes `input_origin: "inter_agent_delivery"`, the one name every reader knows. This is a clean cut: the second name has no reader, so nothing maps it.
- Stored data: Not affected. Old traces keep no sender, cannot be recovered, and are not changed.
- Server-only; `autobyteus-ts` is not touched.

### Task Size And Architectural Risk (Part A)

- `task_size`: **Medium**: a new test harness across server and web code, one small product change, one doc sentence.
- `architectural_risk`: **Low**: no contract, persistence, ownership or concurrency change. The product change removes a viewer-clock default.
- Escalation trigger: the harness needs a production hook to drive an entry point (DESIGN.md rule 11 forbids test-only production code). That would be a Design Impact back to the Solution Designer.


## Part B — one owner per fact: every agent conversation is its own run's events, folded once

Status: **approved by the founder, 2026-12-01; data contract validated by execution (SR-007, SR-008); sent for independent architecture review.** He said: "as long as you are following the design principle and make our architecture better, then it's automatically approved". Then, on the completed design: "Did you do refactoring or no", which is taken as his go. Routed to independent architecture review (Large, High), then implementation in four steps.

### The rule

> A conversation is its run's own events, in the run's order, folded by one builder. The node sends them; the screen only folds and shows them.

### Ownership map (the founder: "the ownership is extremely important")

Each fact has one owner, and every other part reads it from there.

| Fact | Owner (one) | How others get it | Today's second copy, removed |
| --- | --- | --- | --- |
| An agent run's history (what happened, in what order) | the run's memory traces on its node, written by its runtime's one writer | the history converter (below) | — |
| What a row looks like, built from history | the history converter (server), one per node | history frames | the projection's conversation and Activity builders; the page projection |
| The order of a run's live events | the run's `AgentStreamSequence` (numbers every frame) | `/ws/agent` snapshot base, then numbered frames | the root streams' copies of members' frames, numbered by the root |
| An agent conversation's rows and Activity list | the web's stream handlers, folding one run's frames | the conversation view, the Activity panel, the phone (same code) | `runProjectionConversation`, `runProjectionActivityHydration`, the browse builder, the member merge |
| A user's message as a row | the run's `USER_MESSAGE` event | the stream handlers | three sources: local send, input state, stored trace |
| Pending input (queued, held, forwarded) | the run's input state (`AGENT_INPUT_STATE`) | the pending tray, shown after the rows | pending rows placed among rows by time |
| Which inputs a member may receive, and restoring a stopped root | the Team or Org (root) | the root stream's commands (unchanged) | — |
| Member statuses, the Team tab's message lists, the token meter, the run tree | the root | the root stream (unchanged) | — |
| A run's file changes and background tasks | the run (its own stream) | the run's own stream while shown; its file-change read on open | root-stream copies for members |
| A row's time | the node: frame `occurred_at`, or the trace `ts` in history | shown as a label; never orders | — |

### Data Contract (Principle 17)

Approved in direction by the founder (above). It was refined during the design (marked **refined**).

**C-1. `AGENT_STREAM_SNAPSHOT`:** `{ frames, earlier, input_state, base_sequence, live_sequence_id }`.
- `frames` is the history frames of the window's stored turns, then the live frames of the turns not yet confirmed. Their order is the order to fold.
- `earlier` is the cursor to earlier whole turns, or null.
- `stored` and `turn_frames` are removed.
- Writers: `activeRunSnapshot`, `storedRunSnapshot` (the one function that picks the window, C-5), and the peer relay (unchanged; it forwards).
- Reader: the web's snapshot application. It replaces the view with the fold of `frames` and the given input state.

**C-2. History frames:**
- They have the live message types and schemas.
- They are made by one converter, `historyFrames(traces)` (server, `run-history/projection/`), which replaces `historical-replay-events-to-conversation` and `-to-activities`.
- Its mapping:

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

- It also owns the one display rule "a preface notice after its input".
- `occurred_at` is the trace's `ts`.

**C-3. `USER_MESSAGE`**:
```
{ turn_id, message_id, dedupe_key, content, context_file_paths, sender_peer_node: string | null, occurred_at }
```
- Writer: AgentRun, at its input fact `forwarded`, before the input's preface notice. The converter writes it from a stored user trace.
- Readers: the stream handlers (the row); the pending tray (it drops the entry with that `message_id`).
- **Refined:** the external memory recorder keeps recording the user trace from the `forwarded` fact, as today. Switching it to read the event would change nothing visible, so it is not done.
- **Refined (A-1 F-4): every input that enters a turn is one event with its turn.**
  - A person's input is `USER_MESSAGE`. An agent's input is `INTER_AGENT_MESSAGE`, which gains `turn_id` and is published by AgentRun at the same `forwarded` fact. Today the live frame carries no turn, and the stored entry has none either.
  - A row frame without a turn exists only for run-scoped rows (system instructions).
  - Notices carry the turn they belong to. Step 1 verifies `SYSTEM_TASK_NOTIFICATION` against this and adds `turn_id` where it is missing.

**C-4. Earlier history:**
- The GraphQL query `agentRunHistoryPage(agentRunId, root, before)` returns `{ frames, earlier }`, a JSON list of frames.
- `root` names the run's Team or Org for a member (`{ kind, runId }`), or is null for a standalone or delegated run.
- It replaces `getRunProjection`'s view use, the member projection queries and the three event-monitor page queries.
- The cursor keeps today's binding (subject and active-trace generation; it expires on rewrite or compaction) and counts whole turns.

**C-5. Window:** the newest whole turns holding at least 100 rows; a turn without an id is its own unit. The same rule applies to the snapshot and to the web's trim. DEC-004: payload size on a huge turn is measured on synthetic data in phase 2.

**C-6. Streams:**
- **Member identity (refined).** `/ws/agent/:agentRunId` serves every agent run. A member is named with its root: `?root_kind=agent_team|agent_org&root_run_id=…`. This is an explicit compound identity (Principle 10), so the node finds the member through its root (`TeamRunExecutionTreeLocationService.findAgent`, or the Org's) and never by a scan.
- **Status and stored reads (refined).** For a member, the node reads status and history at the member's location, the same reads `TeamMemberRunViewProjectionService` uses today.
- **Commands (refined).** A member's own stream takes no commands: they are answered `ERROR` `COMMAND_NOT_ON_MEMBER_STREAM`. A member's commands keep the root route, because the root owns admission and restore (SR-048).
- **Peer runs.** A run on a peer node opens through `/ws/peer-run`, which already relays the agent's own stream.
- **Root streams (refined).** They stop sending members' agent frames, except those the root owns or reads:
  - kept: `AGENT_STATUS`, `TOKEN_USAGE_UPDATED`, `MEMBER_INPUT_MESSAGE`, `TEAM_COMMUNICATION_MESSAGE`, the root's own frames;
  - removed: `SEGMENT_*` and their batches, `TOOL_*`, `TURN_*`, `ASSISTANT_COMPLETE`, `SYSTEM_TASK_NOTIFICATION`, `INTER_AGENT_MESSAGE`, `COMPACTION_*`, `SYSTEM_INSTRUCTIONS_SUPPLIED`, `AGENT_INPUT_STATE`, `FILE_CHANGE`, `BACKGROUND_TASK_UPDATED`, `ARTIFACT_PERSISTED`, and member-correlated `ERROR` that is not a command answer.
  - The two contract packages (`@autobyteus/team-stream-contracts`, `@autobyteus/collaboration-stream-contracts`) lose those member variants. This is a clean cut (DESIGN.md rule 9).

**C-7. Persisted data:** Not affected. The traces are read as today; old runs replay through the same converter.

### Contract walks

| Case | Walk | Result |
| --- | --- | --- |
| UC-1 standalone or delegated, live | `/ws/agent` snapshot `frames`, then numbered frames | one fold |
| UC-2 reload, or the phone | the same snapshot; a stopped run's window is all history frames | the same rows as live (the converter's frames match live frames; the invariant test checks this) |
| UC-3 Team or Org member, Team running | focusing the member opens its own stream with its root; snapshot, then its own numbered frames; switching members closes it | no merge: the founder's 11 reads are in their own turn, in place, or on an earlier page |
| UC-3 member of a stopped Team | the stored snapshot from its location. The first message goes through the Team, which restores it. The member's stream follows its run becoming active (`followAgentRun`, as for a standalone run) and gets an in-band snapshot. | no gap: the in-band snapshot is a full fold |
| UC-4 mid-turn | the running turn only from its live frames (the 461 rule), its earlier turns from history | never split; a member's streaming text is kept (today lost: A-1 F-2) |
| UC-5 earlier history | `agentRunHistoryPage` returns earlier whole turns, folded and put before the rows | equal to folding all at once, because turns are whole; notices included (today missing: A-1 F-3) |
| Pending input | the tray after the rows, from the input state; replaced by its `USER_MESSAGE` row | never placed by time |
| Compaction, notices | frames in the run's order | placed by position (631 FU-001 gone) |
| Tool approval in a member | the card is in the member's own fold; the decision goes on the root stream with that member's id | the approval target tracker's fallback is not needed |
| Peer member in an Org | `/ws/peer-run` for that run | the same fold |
| Refusals | a member's stream with a wrong or missing root: `AGENT_NOT_FOUND`, close 4004; a command on a member's stream: `COMMAND_NOT_ON_MEMBER_STREAM` | explicit |

### Data Contract Validation (executed 2026-12-01, the founder's request: "validate based on the use cases for the data flow spine")

**What ran.**
- A prototype of C-2 over synthesized histories, one vitest worker, under `env -i`, with the load below 40.
- Source: `evidence/contract-prototype/history-frames.integration.test.ts`; results: `evidence/contract-prototype/run-2026-12-01.log`.
- **The node side is real:**
  - the external-runtime recorder writes traces into a temporary folder;
  - the real trace reader and replay builder read them;
  - the prototype converter turns replay events into **run events** and sends them through the node's **one** live mapper (`getAgentRunEventMessageMapper`).
- **The web side is real:** every frame is parsed by the web's strict `parseAgentStreamMessage` and folded by the web's stream handlers.
- **Histories:**
  - H-long, H-handover (the founder's shape) and H-toolheavy, all over a window;
  - H-mixed: a preface notice, a standalone notice, an agent's message, a compaction;
  - H-edge: reasoning, a failed tool with a log, a tool asked for approval and denied, an interrupted turn.

**Results, by use case and spine:**

| Spine / use case | Check | Result |
| --- | --- | --- |
| S-1, UC-1 and UC-2 (open, reload, the phone's same code) | history frames folded equal today's live view (E1) | **Equal** for H-long, H-handover, H-toolheavy and H-mixed. H-edge is not comparable here: its history has no input-state events, the only source of today's live user rows. |
| S-1 and S-2 under B | history frames folded equal B's live frames folded | **Equal** for 4 of 5 histories. H-edge differs: **F-5** (below). |
| UC-4 (open mid-turn), the 461 rule | confirmed turns from history, plus the open turn's live frames, equal B's live | **Equal** for all 5 |
| S-3, UC-5 (earlier history) | whole turns folded in two parts, at every turn boundary, equal one fold | **Equal** at every cut (H-mixed, H-edge) |
| C-2 frame shape | every history frame passes the web's strict parser | **Passed**: no frame refused |
| S-5 (a user message) | user rows from the C-3 event | Equal, with a stand-in: `USER_MESSAGE` does not exist yet; the Team's `MEMBER_INPUT_MESSAGE` carries the same user-row payload |

**What the validation changed in the contract:**
- **V-1: one owner of the frame shape.** The converter makes **run events**, not frames, and the node's one live mapper makes the frames. History and live then cannot drift in shape. C-2 is refined to: `historyFrames` = replay → run events → the live mapper.
- **V-2: an agent's message must be published in its turn** (C-3 refined after F-4). UC-4 for H-mixed was equal only after this. Today's router publishes it before the turn starts.
- **V-3: the stored text of an agent's message is what the runtime read**, wrapped as "You received a message from the agent ...". The row shows the message itself.
  - Today the web unwraps it with its own parser (`utils/collaboration/interAgentDelivery.ts`), and the work journal with another (`teammate-message-envelope.ts`, two envelope forms).
  - Under B the converter unwraps it with the node's reader (`parseTeammateMessage`): one reader on the node, shared with the journal. The web's parser goes.
- **V-4 (F-5): a denied tool is read back as an error.**
  - The recorder stores `{ status: "denied" }` (`runtime-tool-trace-sequencer.ts:148`). The read-back reports "denied" only when a provider's `provider_state` is also present (`raw-trace-to-historical-replay-events.ts:91`).
  - Today's reload has the same mismatch.
  - The converter, now the rule's one owner, reads the stored denial. Step 1 checks why the `provider_state` condition was added before it is dropped.
- **V-5: no screen reader for some live-only fields.** The stored compaction has no `runtime_kind`, and the web never reads it; the history frame sends null. Tool logs are not stored, so after a reload a tool shows no logs; they appear in the Activity panel only, today as well. Both are accepted.

**Second round (same day, the founder: "if you have any further things to validate, ... afterwards send for review"):**

| Check | Result |
| --- | --- |
| The native writer (`autobyteus-ts` `MemoryManager`, driven in its loop's order: the user message; one model response with text and two tool calls; the tool results; a closing response with reasoning and text) | **Equal**: history rows = live rows, in order (8 rows) |
| C-5, the newest whole turns folded alone, on H-long, H-handover and H-toolheavy | **Equal** to the same rows of the whole history, including a window that is one 120-call turn |
| A call awaiting approval when the run stopped (H-edge, turn 4) | Live shows "awaiting approval". History has the stored call with no result and shows it "running", as today's reload does. See V-6. |
| H-edge with turn 4 added: UC-4 and UC-5 | **Equal** |

- **V-6: a call never decided before its run died.** A Stop ends a turn with `TURN_INTERRUPTED` and `TOOL_EXECUTION_INTERRUPTED`, which are stored as interrupted and read back as such. A call with no stored result exists only when the node died mid-call, which is interrupted execution: out of scope by default (Principle 6). The converter shows such a call as it is stored, like today. No contract change.

**Still not executed, and why it is not needed before review:**
- **System instructions:** run-scoped, Activity-only rows; their frame type already exists, and the converter maps one replay event to it.
- **Media:** the same segment path as text, with `segment_type: media`.
- **The real `USER_MESSAGE`:** the stand-in carries the same user-row payload; the event is new code in Step 1.
- **Member routing by root:** a server lookup with no data difference.

Step 1's gate runs them for real.

**Conclusion.**
- The data contract holds for every use case and spine checked, for the external and the native writer: history and live give the same rows (32 checks in two rounds).
- It is cleaner after validation, through V-1 to V-3.
- The one real gap found (V-4/F-5) is in today's read-back rule, which the contract gives one owner.

### Spines

| ID | Spine | Owner |
| --- | --- | --- |
| S-1 (primary, open) | View focus → web agent stream service (run, root) → `/ws/agent` session → `AgentStreamSequence` base + `historyFrames(window)` → snapshot → web fold (stream handlers) → rows and Activity | the run's agent stream |
| S-2 (primary, live) | runtime event → AgentRun stamps and publishes → `AgentStreamSequence` numbers → session egress → web fold | AgentRun, then the sequence |
| S-3 (earlier) | scroll to top → `agentRunHistoryPage` → `historyFrames(earlier turns)` → web fold of the page → put before rows | the history converter |
| S-4 (member command) | member view → root stream command (member id) → root admission → AgentRun | the root (unchanged) |
| S-5 (user message) | input `forwarded` → AgentRun publishes `USER_MESSAGE` → S-2; the pending tray drops the entry | AgentRun |

### Removal plan

| Removed | Why it can go |
| --- | --- |
| Web: `runProjectionConversation.ts`, `runProjectionActivityHydration.ts`, `runStoredStateLoader`'s projection path, `teamMemberToolStateReconciliation.ts`, `unstoredToolCallPlacement.ts`, `overlayPendingUserMessages`, the member-loading half of `memberLoader.ts` (all of it, if file loading moves to the stream open), `teamMemberProjectionHydrationService.ts`, member hydration in `agentOrgContextHydration.ts` and `teamRunContextHydrationService.ts`, `TeamToolApprovalTargetTracker.ts`, `eventMonitorActiveTraceBrowse*.ts` and `eventMonitorActiveTracePageService.ts`, the visual-event eviction rules in `recentEventMonitorWindow.ts`, and `dispatch_agent` of conversation frames in the Team and Org views | one fold replaces them |
| Server: `historical-replay-events-to-conversation.ts`, `-to-activities.ts`, `run-projection-dedupe.ts` (if only the projection uses it), `event-monitor-active-trace-page-*`, `recent-run-projection-policy.ts` (becomes C-5), the GraphQL `getTeamMemberRunProjection`, `getAgentOrgMemberRunProjection` and the three page queries, the member projection services' view methods, and the root projectors' member conversation frames | replaced by `historyFrames`, C-4 and C-6 |
| Tests asserting the removed paths | rewritten to the fold, or deleted (DESIGN.md rule 11) |

Before deleting anything not on the view path (for example `getRunProjection`'s `summary` for other readers), the implementation lists its readers; a reader outside the view path keeps its own read.

### Steps, sizes and risks

| Step | What | Size | Risk |
| --- | --- | --- | --- |
| 1 | `historyFrames`, `USER_MESSAGE`, and `turn_id` on `INTER_AGENT_MESSAGE` and on every turn-scoped row frame (server, contracts); **gate:** the prototype for every runtime writer | Medium | the converter covers every stored kind; the gate proves it |
| 2 | `/ws/agent` snapshot `frames`; the web folds it; the stored builders go (standalone, delegated, peer) | Medium | Activity details only the projection carried (checked by the invariant test) |
| 3 | Members on their own stream (server lookup with root, command refusal; web member focus opens it); the root streams drop member conversation frames; the member merge goes | Large | access (Node Access Model: the member stream uses the same owner credential as `/ws/agent`); a stopped Team's restore through the member's follower; the phone's member view |
| 4 | Whole-turn window and earlier history (C-4, C-5); browse presentation and page queries go | Medium | the visible scroll change (DEC-006) |

Part A's invariant test is the acceptance test of every step, tightened to full equality at step 4.

### Decisions

- **DEC-006 (Solution Designer, the founder informed):**
  - Earlier history is put into the one conversation, not into a separate frozen browse view.
  - The "back to latest" arrow stays for unseen new rows.
  - Scrolling up keeps what it loaded until the view is reopened.
  - Simpler, and the same in what the user reads. A memory cap on very long scrolls is phase 2.
- **DEC-003** stands: two server times, no change.

### What stays unsolved (said plainly)

- Statuses still reach the web on two streams (root rows and the agent's own). That is one value replaced, never merged by time; it is not this disease and not worth moving now.
- Memory order and display order still differ for a preface notice; one rule in one converter is the honest answer.
- A huge newest turn makes a large first screen (DEC-004; measured later).
- Two server times per event (DEC-003).

### Task Size And Architectural Risk (Part B)

- `task_size`: **Large**: several subsystems (agent streaming, run history, two contract packages, Team and Org views, the web's hydration).
- `architectural_risk`: **High**: changed stream contracts, a changed ownership boundary (members' conversations move from root streams to their own), and an access path for member streams.
- Route after the founder's approval: independent architecture review.
