# Agent Runtime Loop and Native Interrupt

**Status:** Active
**Date:** 2026-05-14

## Purpose

This document is the canonical runtime-loop overview for the TypeScript
AutoByteus single-agent runtime after the native interrupt redesign.

The important ownership rule is:

- `AgentWorker` owns runtime lifecycle, bootstrap, shutdown, and selecting the
  next external turn trigger from the event inbox.
- `AgentTurnRunner` owns the finite LLM/tool/continuation loop for one
  `AgentTurn`.
- `AgentRuntime.interrupt()` is side-band control for the active turn. It is
  not a queued user event and it is not a synonym for `stop()`.

## Runtime Lifecycle

1. `AgentRuntime.start()` starts `AgentWorker`.
2. `AgentWorker` performs runtime init:
   - `AgentEventStore`
   - `AgentStatusDeriver`
   - `AgentEventInbox`
   - `AgentEventScheduler`
3. `AgentWorker` runs direct bootstrap through `AgentBootstrapper.run(context)`.
4. `SystemPromptProcessingStep` directly appends the platform-owned configured
   Skills catalog, validates the complete instruction, and configures the LLM.
5. `AgentReadyEvent` moves the runtime to the ready/idle state.
6. The worker loop waits for the next dispatchable event entry.

Bootstrap and shutdown are lifecycle work. They are not part of an agent turn,
and normal generation interrupt does not run shutdown cleanup.

### External Turn Boundaries And Error Classification

`AgentExternalEventNotifier` publishes the native runtime's external lifecycle
contract. Every started/completed/interrupted boundary carries the same
canonical `turn_id` captured before terminal runtime state is cleared. A live
runtime with an active turn projects as `running`; a live runtime with no active
turn projects as `idle`. Ordinary segment/tool/progress publication is not a
turn opener and must not be used as a lifecycle-recovery shortcut after a turn
has settled.

Error publication requires an explicit classification; there is no default
terminal effect:

```ts
type AgentErrorNotificationClassification =
  | { scope: 'turn'; effect: 'diagnostic' | 'terminal'; turnId: string }
  | { scope: 'runtime'; effect: 'terminal' };
```

The notifier serializes this as additive `error_scope`, `error_effect`, and,
for turn-scoped errors, `turn_id` payload fields. Use `turn/diagnostic` when the
current turn can continue, `turn/terminal` only when that exact turn failed,
and `runtime/terminal` only when the runtime as a whole failed. Runtime-global
errors must not carry a turn id. Publishers must preserve the active turn id
before mutating/clearing terminal state and should publish the classified error
before any companion error status so downstream normalization can validate the
effect monotonically.

## Turn Scheduling

External user, inter-agent, and supported system inputs enter the runtime
through `AgentRuntime.submitEvent(...)` and are queued in the `turn_start` lane
of `AgentEventInbox`.
When the worker selects a `UserMessageReceivedEvent` or
`InterAgentMessageReceivedEvent`, it:

1. creates an `AgentTurn` through `AgentRuntimeState.startActiveTurn()`;
2. starts the turn execution through `AgentTurn.startExecution(...)`;
3. runs `new AgentTurnRunner(context, turn).run(trigger)` inside that active
   turn;
4. observes turn settlement asynchronously;
5. emits `AgentIdleEvent` after a completed or recovered turn and clears the
   active turn only when the same turn is already settled. A turn whose recovery
   itself fails remains in the terminal error status, but the settled active-turn
   slot is still released.

Only one active turn is allowed per runtime.

`AgentEventInbox` is the runtime event inbox. It has three lanes:

- `turn_start` for external `UserMessageReceivedEvent` and
  `InterAgentMessageReceivedEvent` entries;
- `active_turn` for awaitable active-turn controls such as tool approvals and
  external tool results;
- `runtime_lifecycle` for runtime lifecycle events (`LifecycleEvent`).

`AgentEventScheduler` dispatches `turn_start` entries only while the runtime
is idle. While a turn is active, it dispatches lifecycle entries and
`active_turn` controls so the active turn can be interrupted, approved, or fed
external tool results without starting another turn.

Every turn-start entry is stamped with authoritative `user`, `agent`, or
`system` origin before input conversion. `InterAgentMessageReceivedEvent` is
always agent-origin; `UserMessageReceivedEvent` uses its `SenderType.USER`,
`SenderType.AGENT`, or `SenderType.SYSTEM` value. `SenderType.TOOL` is not an
external turn-start origin. `AgentTurn` retains the resolved origin through LLM
request assembly and compaction attempt authorization.

Input offered while a turn runs does not wait in the inbox for the next turn.
`Agent.appendToActiveTurn(turnId, message)` (`AgentRuntime.appendToActiveTurn`)
offers it to that turn's `TurnInputIntake`; the turn's next model request takes
it, after any compaction at that boundary, and it is `taken` or `refused`
exactly once. A refused input (no running turn, the turn ended first, the
runtime stopped) was never recorded or sent, and the caller starts the next turn
with it. See
[Memory Design](./agent_memory_design.md#input-offered-to-a-running-turn).

When compaction exhausts its bounded direct-generation attempts, the turn goes
on whenever it can: before a request that still fits the input budget, and after
a final answer, the failure is a diagnostic, the operation is cleared and the
next turn is not blocked. Only a request that cannot be sent without compaction
holds its turn (the block names `heldTurnId`, with a fresh failure epoch). A
later accepted user-origin input may grant one exact retry permit; agent/system
input, stale/duplicate permits and input queued before failure cannot. At the
held boundary input A remains held with its identity/content/attachments. After
B grants recovery, success resumes A before B once each. Exhaustion retains the
block; B is not future retry credit. When no plan can fit the request
(`cannot_fit`), the turn ends with an error and nothing waits. This is in-memory
admission, not a durable deferred-message store or same-ID workflow across
backend restart. See
[Memory Design](./agent_memory_design.md#4-failure-held-input-and-retry-permission).

`AgentRuntime.submitEvent(...)` rejects unsupported operational events instead
of hiding them in the lifecycle queue. Tool approval decisions are not
turn-starting runtime input: callers must use
`Agent.postToolExecutionApproval(...)`, which delegates to
`AgentRuntime.postToolApprovalEvent(...)`, an awaitable active-turn event entry,
`ToolApprovalInboxEventHandler`, and
`AgentRuntimeState.postToolApprovalEventToActiveTurn(...)` before waking the active
turn's `TurnToolInputPort.postApproval(...)`. If there is no active turn, no
pending invocation, a stale turn id, or an interrupted turn, the runtime returns
an explicit non-turn-starting rejection result.

External tool results use the same active-turn boundary through
`AgentRuntime.postToolResultEvent(...)`, `ToolResultInboxEventHandler`, and
`AgentRuntimeState.postToolResultEventToActiveTurn(...)` before waking
`TurnToolInputPort.postToolResult(...)`. Same-turn TOOL continuations remain
inside `AgentTurnRunner`/`ToolPhase`/`ToolContinuationInputBuilder` and must not
enter the runtime event inbox as `SenderType.TOOL` user input.

## Turn Execution Ownership

`AgentTurnRunner` is the only normal owner of the LLM/tool reasoning loop. Each
loop iteration applies the ready status, runs `LlmPhase.run(...)` and dispatches
its outcome through one plain `switch` to a named handler:

- `output_limited` → `handleOutputLimited(...)`: the consecutive-stop counter,
  the hidden recovery note, `AgentTurn.beginContinuation()`, a runner-built
  continuation input, or the exhaustion error after the last recovery;
- `size_refused` → the provider refused the request as too long: when a
  hard-cap compaction was requested, the runner sends again once, and the next
  call's boundary compacts first; with no compaction to request, or on a second
  refusal in a row, the turn ends with the size message
  ([Memory Design § 8.2](./agent_memory_design.md#82-provider-size-refusal));
- `compaction_blocked` → `waitForCompactionRetry()`: a request that cannot be
  sent without compaction is held; waits for the user's compaction retry and
  reruns the same prepared input;
- `final` → `completeWithFinalResponse(...)`;
- `tool_invocations` → `runToolStep(...)`: starts the tool batch, publishes the
  pending statuses, runs `ToolPhase`, processes the results, clears the batch,
  records the ordered results and builds the continuation input.

The consecutive output-limit counter resets for every other outcome. The runner
is the only owner of the tool-batch lifecycle (`AgentTurn.startToolInvocationBatch`
/ `clearActiveToolInvocationBatch`); `AgentTurn` owns the turn state (LLM call
sequence, continuation flag, active tool batch) and the phases read it there.

The runner uses these collaborators:

- `AgentInputPipeline`
  - converts external user/inter-agent triggers into an `LLMUserMessage`;
  - runs configured input processors;
  - preserves current-turn context-file media payloads and appends a generated
    `Reference files:` block for context files that resolve to local absolute
    paths;
  - represents a tool continuation without context-file media as
    `llmUserMessage: null`, while a continuation with media produces the user/media
    carrier required by the next provider request;
  - preserves inter-agent metadata such as `sender_agent_id`,
    `original_message_type`, and `reference_files`;
  - adds exactly one generated `Reference files:` block to recipient-visible
    inter-agent input when structured `reference_files` are present.
- `LlmPhase` (the owner of one LLM call, one request attempt)
  - runs one call as named steps: `beginCall` (validation, request capacity,
    tool schemas, the call's `LlmCallCompaction`, the assembler, the call
    identity from `AgentTurn.nextLlmCallSequence()`), `assembleRequest`,
    `startStream` plus `LlmResponseStreamCollector.consume(...)`, `settle`
    (stop error, output-limited or completed), `settleInterrupted` /
    `settleFailed`, and `finishCall` (threshold evaluation, after-final
    compaction, outcome);
  - returns the `tool_invocations` outcome with the invocations the collector
    parsed; it does not start, clear or read tool batches;
  - assembles memory-backed LLM requests;
  - compacts at the request boundary, before every model request of the turn
    (the first one and every tool continuation), then takes the inputs waiting
    in the turn's `TurnInputIntake` and appends them after the turn's input
    ([Memory Design § 3](./agent_memory_design.md#request-boundary)); input of a
    held request stays held rather than being silently consumed on final
    failure;
  - constructs and validates provider-safe compaction input before generation;
    `input_construction_failure` makes no summary call, blocks parent dispatch
    and retains the user-authorized recovery gate;
  - reads one complete memory-owned automatic-compaction configuration:
    enabled runs retain request-capacity resolution plus the existing
    policy/strategy/executor/observation path, while disabled leaf runs resolve
    request capacity but perform no proactive or hard-cap compaction work and
    return the original response/tool outcome;
  - evaluates provider-normalized prompt observations after responses for
    trigger-aligned compaction through its `LlmCallCompaction`, while missing
    prompt-token observations leave the threshold episode unchanged;
  - opens a named `MemoryManager` LLM-request recovery boundary before request
    preparation, commits it after successful response/tool ingestion, and
    restores working context plus compaction state on assembly or provider
    failure;
  - passes the selected model's media capabilities and image send limits to
    `LLMRequestAssembler`, which gives providers a sanitized outbound message
    copy and logs media diagnostics without mutating canonical memory;
  - builds the configured tool schemas and hands them to
    `LLMRequestAssembler.prepareRequest(...)`, which binds retained provider
    reasoning to the request prefix and returns the exact `tools` to send; it
    then calls `BaseLLM.streamMessages(request.outboundMessages,
    { tools: request.tools }, { promptCacheScope:
    'conversation', signal, turnId })`. The agent never renders a request; the
    provider adapter is the only request builder;
  - builds `ToolSchemaProvider` schemas only when configured tools exist;
  - settles the call's recovery snapshot exactly once (commit or restore) and
    ingests the response per outcome; publishes the call's token usage;
  - times the call's output speed with one `LlmCallTiming` (`llm-call-throughput.ts`):
    started immediately before the stream is created, fed every chunk by the
    collector after the chunk fence, reported as `output_throughput` on the
    call's token-usage notification;
  - checks the `TurnExecutionScope` before starting the stream, after
    consumption (`llm_stream_finalize`), and after awaited LLM seams before
    publishing normal assistant completion side effects;
  - on accepted interrupt, has the collector terminalize open stream segments as
    interrupted and records already streamed assistant text/reasoning through
    `MemoryManager.ingestAssistantResponse(..., 'LlmPhaseInterruptedPartial')`
    before rethrowing the interruption;
  - on non-interrupt LLM stream errors, rolls the request back and has the
    collector failed-terminalize any active text, tool, write/edit, or reasoning
    segments before publishing the runtime error.
- `LlmResponseStreamCollector` (one per LLM call, owned by `LlmPhase`)
  - consumes the provider stream under the turn's fences (`llm_stream`,
    `llm_stream_chunk`) and accumulates text, reasoning, media, the
    provider-native turn, usage and finish; it never creates the stream, touches
    memory or the turn;
  - owns the reasoning-segment lifecycle and one `LlmStreamingResponseHandler`,
    which publishes text and tool segment facts through
    `AgentExternalEventNotifier` and normalizes native tool-call deltas only when
    its explicit gate is enabled; assistant text is never parsed into invocations;
  - finalizes exactly once: `completeNormally()` (returns the invocations),
    `completeOutputLimited(...)`, `abandonInterrupted(...)` or
    `abandonFailed(...)`; an abandon after a normal completion emits nothing.
- `LlmCallCompaction` (per LLM call, only when automatic compaction is enabled)
  - holds the call's compaction reporter, token budget and
    `PendingCompactionExecutor` with the `LlmPhaseSummaryPort`, and gives the
    executor to `LLMRequestAssembler` for pre-request compaction;
  - evaluates the compaction threshold after a response;
  - runs after-final compaction only for a final outcome without tool calls,
    after the stream is fully consumed: `bindRequestPrefix(request.tools)`, then
    `executeIfAuthorized('after_final_response')`; a failure is reported and the
    answer stands.
- `ToolPhase`
  - runs tool invocations under the active `TurnExecutionScope`;
  - calls `BaseTool.prepareExecution(...)` before publishing started lifecycle
    or registering an external-result waiter, so agent-id setup, argument
    coercion/schema/type validation, abort checks, and mode resolution fail
    before the tool is announced as pending or started;
  - passes cancellation context into tools that support it;
  - waits for approval through `TurnToolInputPort` when needed, with
    `ToolPhase.waitForApproval(...)` as the only consumer of active-turn
    approval decisions;
  - waits for external tool results through `TurnToolInputPort` only for
    prepared invocations that resolved to external-result mode;
  - reports each completed direct or external tool result to `AgentTurnRunner`
    before the post-tool abort fence so memory can record completed facts and
    repair the next LLM prompt safely, without publishing normal terminal
    success or continuation side effects after an accepted interrupt;
  - converts an accepted interruption that crosses a registered native tool
    invocation into one matching terminal `ToolResultEvent` with the original
    invocation id/name/arguments, `result: null`, and a deterministic non-empty
    error instead of leaving the invocation pending; and
  - checks for accepted interrupts after awaited tool seams before publishing
    tool terminal success, tool results, or continuation input.
- `ToolResultPipeline`
  - applies configured tool-result processors to the direct results returned by
    `ToolPhase`; direct tool results are not posted back through the runtime
    event inbox.
- `MemoryManager` and `ToolContinuationInputBuilder`
  - receive one runner-owned, ordered `MemoryManager.ingestToolResults(...)`
    commit after the processed result batch is complete;
  - build semantic completed-tool continuation text, for example
    `The read_file tool call completed successfully.`, plus any context-file
    media in a same-turn internal `SenderType.TOOL` carrier;
  - keep the builder pure: persistence remains owned by `MemoryManager`, while
    `AgentInputPipeline` returns either `llmUserMessage: null` for text-only
    native history or an `LLMUserMessage` when a media carrier is required; and
  - use the single `LLMRequestAssembler.prepareRequest(...)` method in both
    cases, without a synthetic provider-visible user message for the null case.
- `LLMResponsePipeline`
  - applies final response processors and publishes assistant output.
- `AgentExternalEventNotifier`
  - centralizes semantic external-observable runtime publication such as
    status, turn, segment, tool lifecycle/log, inter-agent, system-task, and
    assistant-output events.

The old single-agent `WorkerEventDispatcher`, message-wrapper inbox files,
and normal-flow handler files are removed. Do not reintroduce them as parallel
control-flow owners for LLM calls, tool execution, tool results, or inter-agent
message ingestion.

## Recoverable Execution Failures

Native turn execution distinguishes a failed operation from a dead logical
agent. When `AgentTurnRunner` catches a non-interrupt execution failure, it asks
the memory-owned protocol-safety boundary to terminalize any unmatched native
tool calls for that turn. Successful repair publishes the error as the end of
that turn (`AgentTurnRunner.Recovered`, effect `terminal`: the agent recovered,
the turn failed), then `AgentTurnRecoveredEvent`, settles the turn with the
`recovered` outcome, and allows `AgentWorker` to derive idle and accept the next
user message. The worker's unexpected outer runner-failure boundary applies the
same repair before deciding that the runtime is terminal.

If protocol repair or persistence fails, the runtime publishes a terminal
turn error rather than claiming recovery. This boundary does not retry the
failed operation, fabricate tool success, or impose a universal wall-clock
timeout on unrelated tools. Capability owners may still apply their own
duration policy; server-owned synchronous `generate_image` is one such owner.

## Tool Approval Spine

Pending tool approvals are part of the active turn boundary, not the runtime
lifecycle lane. The native single-agent runtime path is:

1. external API, server/web UI, or other programmatic caller calls
   `Agent.postToolExecutionApproval(...)`;
2. `AgentRuntime.postToolApprovalEvent(...)` checks runtime liveness and posts
   an awaitable active-turn event entry;
3. `ToolApprovalInboxEventHandler` delegates to
   `AgentRuntimeState.postToolApprovalEventToActiveTurn(...)`;
4. runtime state verifies the active turn, turn id, pending-approval marker,
   and interruption state before calling `TurnToolInputPort.postApproval(...)`;
5. `ToolPhase.waitForApproval(...)` consumes the posted decision and continues
   or denies the pending invocation.

`ToolExecutionApprovalEvent` is still published for status/projection after a
valid approval decision, but it is not accepted by `AgentRuntime.submitEvent(...)`
or `AgentEventInbox` as runtime lifecycle input. Stale, no-active-turn,
no-pending-invocation, runtime-stopped, and interrupted-turn approval attempts
must not start a turn, restore a turn, or enqueue lifecycle work.

Active tool-batch membership is not approval authority. Only invocations stored
in `AgentRuntimeState.pendingToolApprovals` are approvable; attempts to approve
auto-executing or otherwise active-but-not-pending invocations return
`no_pending_invocation` and must not mutate status.

Team approval commands follow the same boundary by resolving the target member
and calling that member agent's public `postToolExecutionApproval(...)` API via
the team event handler. Team code must not bypass member runtime state or post
approval events directly into a member event inbox.

## External Tool Result Spine

External-result tools are also active-turn controls. The native path is:

1. external API or integration calls `Agent.postToolExecutionResult(...)`;
2. `AgentRuntime.postToolResultEvent(...)` checks runtime liveness and posts
   an awaitable active-turn event entry;
3. `ToolResultInboxEventHandler` delegates to
   `AgentRuntimeState.postToolResultEventToActiveTurn(...)`;
4. runtime state verifies an active turn and forwards the result to
   `TurnToolInputPort.postToolResult(...)`;
5. `ToolPhase.waitForToolResult(...)` consumes the result for a prepared
   external-result invocation and rejoins the same turn's continuation flow.

Unknown invocation ids, duplicate or late results, turn mismatch, no active
waiter, closed/interrupted ports, and runtime-stopped submissions return
explicit rejection results. They must not publish started/pending lifecycle,
run the tool implementation, or revive a terminal turn.

## Interrupt Fences At Awaited Seams

Accepted interrupts can arrive while a turn is suspended at an awaited seam.
Every owner that resumes from such a seam must check the `TurnExecutionScope`
before performing normal side effects:

- `TurnExecutionScope.runAbortable(...)` checks for an already-aborted turn
  before invoking the thunk.
- `TurnExecutionScope.iterateAbortable(...)` and the underlying
  `iterateWithAbort(...)` check before acquiring an iterator and before each
  next-item request.
- `AgentTurnRunner` fences after external input processing, after LLM phase,
  before and after final response processing, after tool phase, before and
  after terminal tool lifecycle, after continuation processing, and before
  continuation status publication.
- `LlmPhase` fences before stream start and finalization and before publishing
  normal LLM-derived assistant response side effects; its
  `LlmResponseStreamCollector` fences the stream iteration and each chunk.
- `ToolPhase` fences before tool execution, after awaited execution, and before
  terminal success/result publication.

These fences prevent a late accepted interrupt from being followed by normal
assistant completion, final-response memory updates, tool terminal success,
normal tool-result processing, or same-turn continuation publication for the
interrupted turn. Interrupted-turn memory work may still record already emitted
assistant text/reasoning, completed tool-result facts, and an operation-boundary
note for safe future context.

## Native Interrupt Semantics

`Agent.interrupt(...)` delegates to `AgentRuntime.interrupt(...)`.

When the request matches an active turn:

1. the runtime publishes/derives interrupt-request state;
2. `AgentRuntime.interrupt(...)` signals the active `AgentTurn` directly.
   The request itself writes no interruption trace;
3. `AgentTurn.interrupt(...)` aborts the `TurnExecutionScope` and closes the
   `TurnToolInputPort`;
4. pending approvals and external-result waiters for the turn are cleared and
   expected invocation ids are fenced as recently settled;
5. active LLM streams, tool executions, terminal foreground commands, and MCP
   calls receive or observe the abort signal where supported;
6. `LlmPhase` records already streamed assistant text/reasoning when present,
   using source event `LlmPhaseInterruptedPartial`;
7. `AgentTurnRunner` catches the interruption. With memory available, it records
   completed tool facts, settles pending calls, appends one `operation_boundary`
   trace and projects the next context. It then notifies any
   listener of `TURN_INTERRUPTED`, applies `AgentTurnInterruptedEvent` and returns
   the `interrupted` outcome. If memory is absent, only the memory steps are skipped;
8. the worker keeps running and can accept a later follow-up turn.

When no active turn exists, `interrupt(...)` returns `no_active_turn` and does
not start or stop the runtime.

`stop(...)` remains terminal runtime shutdown. If a stop happens during an
active turn, it interrupts the turn with a runtime-stop reason and then runs the
shutdown orchestrator. The worker sets its stop flag before enqueuing the
terminal lifecycle notification and checks that flag again after waking from
the event inbox, so already-queued user/inter-agent turn triggers are not started
after terminal stop/shutdown begins. User generation interrupt must not run
shutdown cleanup.

## Working Context and Stale Results

At turn start, `MemoryManager.startTurn()` creates the turn identity used by
raw traces and working-context updates. If the turn is interrupted,
runtime/turn code does not roll back a pre-turn snapshot. Instead, memory keeps
facts that were committed before the interrupt and then repairs the next LLM
context:

1. accepted user input remains in raw history and working context;
2. already streamed assistant text/reasoning is recorded as an assistant fact
   with source `LlmPhaseInterruptedPartial`;
3. completed non-denied tool results observed by `ToolPhase` are ingested as raw
   `tool_result` facts with `appendToWorkingContext: false`, so they are
   remembered without creating same-turn continuation input;
4. after settling pending tool calls, `AgentTurnRunner` calls
   `MemoryManager.appendRawTrace(...)` with the trace type
   [`OPERATION_BOUNDARY_TRACE_TYPE`](../src/memory/operation-boundary-trace.ts).
   Memory defines the stored value (`operation_boundary`); the runner decides
   when to write it;
5. `MemoryManager.projectWorkingContextForNextLlm({ mode: 'llm_safe', fenceIncompleteToolProtocolScope, includeCommittedFacts: true })`
   runs the memory-owned tool-protocol safety boundary, commits missing terminal
   raw results before replacing the repaired working-context snapshot, and
   uses the latest trace matching that type, the interrupted turn and the source
   event [`AGENT_TURN_INTERRUPTED_SOURCE_EVENT`](../src/memory/turn-interruption-trace.ts)
   (stored value `AgentTurnInterruptedEvent`; the runner writes it on both the
   note and the interrupted tool results, and memory reads it back). It adds the
   note to the next prompt only if the content is nonempty and not already present.

Memory, not provider renderers, owns native tool-call protocol repair before the
next LLM request. Complete assistant tool-call/result groups remain structured
history. If an assistant native tool-call message is missing one or more
matching tool-result messages, the safety boundary inserts immediate result
messages for those missing calls: first from committed raw `tool_result` facts
when available, otherwise by first appending a canonical synthetic raw
`tool_result` with the original tool identity/arguments, `tool_result: null`, a
deterministic `tool_error`, and a compound-identity recovery correlation. The
working context is then rebuilt from those raw facts and persisted. Repeated
repair is idempotent by `(turn_id, tool_call_id)`, so a restart cannot add a
second terminal result for the same call. Follow-up turns therefore keep
accepted user input, interrupted assistant partial output, completed facts, and
provider-safe tool-call adjacency without retrying or executing abandoned tool
calls implicitly.

`TurnToolInputPort` rejects late approvals and external tool results after a
turn is interrupted or completed. Direct tool execution results remain
`ToolPhase` returns owned by the active turn, so no result channel can revive an
already-terminal turn; only results completed before the interruption are
eligible for interrupted-turn memory projection.

Failed LLM streams are not treated as interrupts. Streaming handlers emit
terminal `SEGMENT_END` events with `failed: true` and an error message for
open segments; the provider-native handler clears partial call state without
publishing invocations, so failed partial calls cannot become tool results or
same-turn continuations.
The named LLM-request recovery boundary also restores the pre-request working
context and compaction flags, persists that restored snapshot, and appends a
correlated recovery trace. The failure is surfaced as one diagnostic; the
runtime does not automatically retry or select a fallback model. Raw traces and
tool facts committed before the failed request remain preserved.

## Current User Context File References

Current user context files are handled separately from inter-agent
`reference_files`. The native input path lets the mandatory
`UserInputContextBuildingProcessor` resolve finalized context-file locators into
local filesystem paths, then `buildLLMUserMessage(...)` appends exactly one
generated `Reference files:` block for the local absolute paths that remain
usable by later agents.

The reference block supplements, but does not replace, existing multimodal
payloads. Image, audio, and video context files still populate the corresponding
`LLMUserMessage` media arrays. Non-local HTTP(S) URLs, data URLs, empty values,
malformed `file:` URLs, and unresolved `/rest/.../context-files/...` locators
are intentionally omitted from `Reference files:` so the text never advertises a
non-file value as a local server path.

Context-file media classification and LLM media payload validation share the
same extension-to-kind authority in `src/utils/media-file-kind.ts`. Do not add a
second image/audio/video allowlist in `ContextFileType`, tool-result
continuation code, or provider media formatting; those boundaries should agree
on which context files populate `image_urls`, `audio_urls`, and `video_urls`.

The generated paths are model-visible absolute server paths by design. This is
intended for the trusted local/server workflow where downstream agents may need
to copy the same paths into explicit handoff `reference_files`.

## Inter-Agent Reference Files

Inter-agent messages with explicit `reference_files` are handled by
`AgentInputPipeline.convertInterAgentEvent(...)`, not by a legacy handler. The
pipeline:

- publishes the inter-agent message through `AgentExternalEventNotifier` for
  stream projection;
- preserves structured `reference_files` metadata;
- adds one LLM-visible `Reference files:` block to the recipient input;
- keeps prose-only file paths as ordinary message content.

This keeps `send_message_to` reference-file behavior compatible with the
integrated team/server artifact pipeline while preserving the clean-cut
runtime-loop ownership model.
