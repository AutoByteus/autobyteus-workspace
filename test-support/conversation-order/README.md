# Conversation order invariant (autobyteus-688 A-1)

Run from the workspace root:

```sh
pnpm test:conversation-order
```

One synthetic run history is played through every way a conversation is opened, and every way must show the same rows
in the same order. Every order bug of this family (628, 681, 688, the sender rows of 585 and 677) was one way of
opening a conversation fitting partial copies of the history together differently from the others.

## What runs

- **The histories** (`syntheticRunHistory.ts`, invented content only): the run's timeline as its `AgentRun` delivers
  it, each step at its node time. Each input's row events follow its turn's start, as the run's row step publishes them
  (`inputRowEvents`, autobyteus-688 C-3).
  - **H-long:** 45 ordinary turns, more than three stored windows.
  - **H-handover:** the founder's shape: a runtime switch (its marker, its hand-over notice as the next input's preface),
    one turn of eleven `run_bash` journal reads, then later turns that push it out of the stored window.
  - **H-toolheavy:** one turn of 120 tool calls.
  - **H-mixed:** a preface notice with its input, a standalone notice, an inter-agent message and a compaction.
  - **H-failed** (autobyteus-83): three turns that end in a usage-limit failure (one holds a provider compaction), with a
    normal turn after the first. Each failure is one card at its turn in every view and none reads as completed. The node's
    failure recorder and store are the real ones (`turn_failures.jsonl`); a stored read waits for the failure lines, as the
    node confirms a turn only after they are written.
- **The node** is real: the external runtime's memory recorder (`RuntimeMemoryEventAccumulator`,
  `ExternalRuntimeMemoryWriter`, `RuntimeSwitchRecorder`) writes a temporary memory folder; the stored window
  (`LocalMemoryRunViewProjectionProvider`), the run's stream sequence and snapshot (`AgentStreamSequence`,
  `activeRunSnapshot`, `storedRunSnapshot`), the earlier pages (`readHistory` with a cursor, as `agentRunHistoryPage`
  answers it), and the Team and Org presentation adapters read it.
- **The view** is real: the frames are sent as JSON and parsed by the web's own parsers, then applied by the stream
  handlers, the snapshot application and the feed builder (`buildRecentEventMonitorPresentation`,
  as `AgentConversationFeed` shows it; earlier pages put into the one conversation by `applyEarlierHistoryPage`). The
  run-list store is the web's own (AR-002); only the GraphQL client is replaced, answering empty results.
- **Between them** there is no HTTP and no socket. One GraphQL layer is restated in the harness because there is no
  GraphQL server: `agentRunHistoryPage`'s answer, the page's history frames (`historyFrames`) as JSON and its cursor.

## The Step 1 writer gate

`history-frames-writers.integration.test.ts` (autobyteus-688 Part B, Step 1, SR-013): for each runtime with a recorded
converter fixture (Codex, Claude, Grok/ACP, Antigravity) and for native, the runtime's real event converter output goes
through the run's row-shaping pipeline (file changes, segment lifecycle, the input row step, status) into its memory
writer, and the same events through the node's live mapper. The stored history as history frames (`historyFrames`),
folded by the web's stream handlers, must give the rows the live frames give, each tool row with its card kind and
arguments. DeepSeek has no converter fixture and is not covered.

## A compaction inside a turn (autobyteus-60)

`compaction-card.integration.test.ts` compares each view with the order the work happened in, not with another view: a
card that every way of opening puts in the same wrong place would pass the equality above. One turn is compacted twice
between its texts and tools, with each runtime's own payload code (Claude's recorded SDK frames through its tracker and
converter; Grok, DeepSeek Harness and Antigravity builders). It is opened at every step, reconnected at every step, and
followed with the connection lost around each compaction report.

A view that connects while the turn runs shows every row, each card between the output before and after it. A view that
connects once the turn is stored shows the node's stored history: from the last successful compaction's card on, since
that compaction moved the earlier records into an archive segment the chat does not read
(`autobyteus-server-ts/docs/modules/run_history.md`, Archive / Rotation / Retention Boundaries). A failed compaction
moves nothing.

## Entry points

| ID | Way of opening | Path |
| --- | --- | --- |
| E1 | Live from the start | a page on the run's own stream from step 0; it reconnects at a runtime switch (a new activation) |
| E2 | Stopped run, opened or reloaded | `storedRunSnapshot`, then `applyAgentStreamSnapshot`: the reference |
| E3 | Active run opened at a turn boundary, and mid-turn | the same page, connected at step k |
| E4 | Team member opened while its Team runs | its own stream named with its root (autobyteus-688 C-6), connected at step k: its snapshot, then its own frames |
| E5 | Org member | as E4, named with its Org |
| E6 | Earlier pages | E2 scrolled up to the beginning, each page read before the view's first shown turn: its newest rows are E2's window, and it holds every input, tool call and notice |

Every window is cut by one rule (autobyteus-688 C-5: the newest whole turns holding at least 100 rows, on the node and
in the view), so every way of opening shows exactly E2's rows (full equality).

## Rules

- Synthesized data only; temporary folders are removed after each case.
- No production hook: every path is driven through code the app runs.
- Run it under `env -i` with an allowlist: it imports server code.
- A failing case is a product defect: report it with its cause.
