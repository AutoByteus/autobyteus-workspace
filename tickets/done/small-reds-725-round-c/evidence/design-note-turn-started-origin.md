# Design note: a `TURN_STARTED` without `origin` must not stall a run (autobyteus-725 Round A FU-002, DEC-C3)

Author: implementation engineer, Round C phase C-1, 2026-12-03. **A note only.** Nothing here is built without the
founder's word (DEC-C3). Read at base `464bda0e9b`.

## The risk (proven in Round A, not reachable today)

- autobyteus-695 made a canonical `TURN_STARTED` carry `origin` ("input" or "provider").
  `resolveAgentRunTurnStartOrigin` (`agent-execution/domain/agent-run-event-turn-id.ts:24-31`) throws when it's missing
  or unknown.
- It's called inside the batch's post-delivery step:
  - `dispatchProcessedAgentRunEvents` delivers every event of the batch first, then calls `onCanonicalEventsDispatched`
    (`agent-execution/events/dispatch-processed-agent-run-events.ts:41-42`).
  - That callback runs `observeAgentRunInputEvents` → `agent-run-input-lifecycle.ts:16`, then
    `reconcileUncertainDispatch`, `reconcileAndPublishInputState` and `scheduleRootShutdownEvaluation`
    (`agent-execution/domain/agent-run.ts:347-352`). After it, `publishSourceEvents` drains input (`:354`).
- A throw at that `TURN_STARTED` skips the rest. Round A's probe (`tickets/done/small-reds-725/evidence/IMP-A4-03-throw-probe.log`):
  - The events still reach the stream, memory and journal.
  - The run does not turn to error and no `ERROR` is published.
  - The forwarded input stays `forwarded` forever, and the next input stays `queued` and is never dispatched.
  - The only trace is `[AgentRun] failed to publish runtime events …` (`agent-run.ts:137`).
  - So the run's input queue stalls silently.
- **No producer omits it today.** The five producers set it:
  - AutoByteus: `autobyteus-stream-event-converter.ts:27`, 185.
  - Codex: `codex-turn-event-converter.ts:54`.
  - Claude: `claude-session-event-converter.ts:233`.
  - AGY: `agy-stream-event-converter.ts:64`.
  - ACP (Grok Build, DeepSeek harness): `acp-session-update-converter.ts:88`.
- But each builds the payload itself, so a new producer or a refactor can drop it. Round A found 51 test fixtures that
  had.

## Proposal

1. **One typed constructor every producer uses (compile time).**
   - Add `turnStartedEvent({ runId, turnId, origin, statusHint, … })` in `agent-execution/domain`, with
     `origin: AgentRunTurnStartOrigin` required by type.
   - The five converters call it instead of building `{ turn_id, origin }`, and test fixtures use it too, so they can't
     drift again.
   - Then a producer without `origin` doesn't compile.
2. **The dispatch boundary can't stall the queue (runtime).**
   - Check `origin` where the batch enters the run, before delivery (in `dispatchProcessedAgentRunEvents`, ahead of the
     pipeline), not inside the post-delivery observer.
   - Run the post-delivery steps so that one failing step can't skip the others. Observe, reconcile, publish the input
     state and schedule the shutdown evaluation, each guarded (or the latter three in a `finally`). The drain after the
     batch runs even when an observer threw.
3. **What a missing origin means: the founder's choice** (DEC-C3):
   - **(a) Treat it as `"provider"` with one warning** naming the run and runtime.
     - Safe for the queue: a provider turn never claims a message, so a wrong guess can't attach the wrong input.
     - The backend's own dispatch result still settles a forwarded input.
     - Cost: the producer bug stays quiet except for the log line.
   - **(b) Fail the turn visibly**: publish an `ERROR` naming the runtime's missing origin, and finish the forwarded input as
     failed so the next one is dispatched.
     - The bug is seen at once.
     - Cost: the user sees an error for a turn that may have worked.
   - Either way the queue keeps moving. Step 1 makes the case unreachable for built-in producers, so the choice only
     matters for a future producer that bypasses the constructor.
4. **Test:** a unit case where one batch [`TURN_STARTED` without origin, `TURN_COMPLETED`] leaves the forwarded input
   settled (as chosen in 3) and the next queued input dispatched. Round A's probe source is the starting point
   (`tickets/done/small-reds-725/evidence/A4-turn-origin-throw.probe.test.ts`).

## Size and risk (for the founder's decision)

- Step 1 is a mechanical change to five converters plus fixtures.
- Step 2 touches the run's dispatch boundary: every runtime, on every batch.
- Suggested classification for its own Task: `Small`/`Medium`, `Medium` risk. Validation: the whole server unit suite
  plus one live turn per runtime.
