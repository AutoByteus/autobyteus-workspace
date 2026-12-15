# Run Events

## Scope

The node's stream of moments in agent runs that other parts react to or learn
from (autobyteus-646). It is not a copy of a run's traces. The first kind is
`usage_limit_reached`: a run's turn failed because its runtime reached a usage
limit. Two listeners act on it. The exhaustion view remembers which models are
used up. The usage-limit listener switches the run to the Model Router's proposal
(auto-approve on) or stores the proposal for the failed turn's card
(autobyteus-771). All of it runs only while Model Routing is effectively on
(`readModelRoutingMode`: the switch on and the router set); off, a usage limit is
only the run's error and the card, as before autobyteus-646.

Out of scope:
- what is proposed, by whom, and what happens with it ([Model Routing contract](../../../docs/model-routing-contract.md#5-what-happens-with-a-proposal)); how the proposal, the choice and the records are built ([Model Routing](./model_routing.md#a-usage-limit));
- the runtime switch and hand-over themselves ([Agent Execution](./agent_execution.md), [Standalone Agent Run Root](./standalone_agent_run_root.md), [Agent Team Execution](./agent_team_execution.md)).

## The event (C-1)

```json
{ "at": "2026-11-25T06:43:00Z", "kind": "usage_limit_reached", "agentRunId": "…",
  "data": { "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-6.1-terra",
            "blockedModels": ["gpt-6.1-terra", "gpt-6.1-mini"], "resetAt": "2026-11-27T09:00:00Z" } }
```

- `blockedModels`: the failed model, plus the runtime's models blocked by the same limit.
- `resetAt`: the failed model's reset time, or `null` when the runtime does not report one.

A new kind adds its `data` shape and its listeners; the envelope and the
existing kinds don't change.

## TS Source

- `src/run-events/run-event-types.ts`: the envelope, each kind's data, and the parser of a stored line.
- `src/run-events/run-event-log.ts`: `RunEventLog`.
  - Files: `<appData>/run-events/events_active.jsonl`, sealed at 4 MB (`utils/sealed-jsonl-log.ts`, shared with the routing decision and switch logs).
  - Retention (R-14): sealed files whose last line is older than 31 days are deleted, at startup and after each seal (`SealedJsonlLog.removeSealedOlderThan`). The active file stays.
  - `readSince(kind, since)` reads newest file first and stops at a file whose newest line is older.
  - An unreadable line is skipped with a warning.
- `src/run-events/run-event-hub.ts`: `RunEventHub`.
  - `publish(event)` logs one info line, appends to the log, then calls the kind's listeners one after another.
  - A listener's failure is logged and never stops the others, the run or the publisher; `publish` never throws.
  - `subscribe(kind, listener)` returns its unsubscribe.
  - No replay: a listener hears live events only.

### Who decides "usage limit" (R-13, R-16)

Each runtime's backend classifies its own errors, as `error_kind: "usage_limit"`:

- **Codex** knows at once: `codexErrorInfo: usageLimitExceeded` (`backends/codex/events/codex-error-kind.ts`), on the `error` notification and the failed turn.
- **Antigravity, Grok (ACP), Claude** give no structured signal (no recorded Claude Agent SDK payload is known). Their `ERROR` goes out at once, as before. `LateUsageLimitClassification` (`backends/shared/late-usage-limit-classification.ts`) then asks the runtime's limits read, detached and once per turn. When the run's model shows blocked, the backend delivers `ERROR_CLASSIFIED { turn_id, error_kind: "usage_limit" }`; for an unrelated error nothing is sent. The read goes through a process port bound by the composition (the availability service's `readRuntime`).
- `ERROR_CLASSIFIED` is read only by the detector. It is never rendered or stored:
  - the client stream drops it before mapping (`isClientRunEvent` in `agent-run-event-message-mapper.ts`);
  - the presentation adapters answer `not_presented`;
  - the trace accumulator and the application stream projector already ignore unknown kinds.

### Owners

- `src/run-events/detectors/usage-limit-detector.ts`: `UsageLimitDetector` (DS-001), a run-lifecycle observer in `AgentRunPlatformNotices`' fan-out. It hands over no notice and is runtime-agnostic.
  - Which runs: every run that a collaboration root holds (`placeOf` not null), and an application's run (`applicationExecutionContext`; the application profile's platform notices include this detector, `platformNoticeSources`, autobyteus-771). System-owned runs, the Model Router's own included, are skipped.
  - What it acts on: a terminal `ERROR` with `error_kind: "usage_limit"`, or an `ERROR_CLASSIFIED` with it.
  - Only while Model Routing is effectively on (`readModelRoutingMode().enabled`, read at each usage limit); off it logs one line and publishes nothing, so nothing is remembered, proposed or switched (autobyteus-675 W1).
  - At most one event per (run, turn); one without a turn ID is keyed by the second.
  - Scope and reset come from the availability service (one runtime): `blockedModels` is the failed model plus the runtime's models blocked now; `resetAt` is the failed model's `blocked.until`. When that read fails: the failed model only, no reset (1 h).
  - The listener inside the run's dispatch queue only records the facts. The read and the publish run detached.
- `src/run-events/listeners/runtime-exhaustion-view.ts`: `RuntimeExhaustionView` (C-3).
  - A model is exhausted while an event lists it and its `resetAt` (or `at` + 1 h) has not passed.
  - `load()` reads the events still in force at startup, from up to 31 days back.
  - It is subscribed first, so later listeners see the new state.
  - It is read by delegation's launch check (`launch-preferences/launch-fallback-ports.ts`), only while Model Routing is on for that delegation, and by the fallback candidates.
- `src/run-events/listeners/usage-limit-listener.ts`: `UsageLimitListener` (DS-003; autobyteus-771 DS-A).
  - It reads the mode at each event (it may have changed since the event).
  - A run a root holds, with auto-approve on: it chooses (`FallbackChooser`), then has the run's root switch it with the proposal's settings (`LiveAgentRoots`, `agent-collaboration/execution/services/live-agent-roots.ts`), with the failed launch as `from`; a run that is no longer live is skipped.
  - Otherwise (auto-approve off, or an application's run): it stores a proposal for the card (`SwitchProposals.propose`, Model Routing), which the failed turn's card reads (`switchProposal`); only the person's tap switches.
  - A root that finds the agent still in its turn is asked once more after the run's next idle status.
  - Every outcome is recorded (C-2), except `already_switched`.
  - With nothing usable (R-17 makes that the only no-fallback case), the run stays in Error and shows one notice from `system.usage_limit` (R-18): "Usage limits reached: Codex App Server until Nov 27, 09:00 UTC. No other runtime can run now. Choose one in the run's Settings to continue." Every exhausted runtime is named, with "for about an hour" when its reset is unknown.
- `src/compositions/run-events-composition.ts`: `composeRunEvents` (before the run supervisor: the log's retention, the hub, the exhaustion view, the detector, the model-blocked reading) and `startSwitching` (once the roots and Model Routing exist), released at shutdown.

### The switch in each root (R-11, R-12, R-15)

The automatic switch is its own operation, never the person's Settings Save; its checks and texts are its own.

- **Agent root:** `StandaloneAgentRunRoot.switchAgentRuntime`, in its gate. In order:
  1. `StandaloneInPlaceRuntimeSwitch.check` (agent-execution/services) decides. `already_switched` when the run is no longer on the failed launch or a switch is pending (R-12, the run's own state, so it holds across a restart). A refusal for an archived run, a missing record or a model that can't run.
  2. The quiet stop.
  3. The commit (`commitRunRuntimeSwitch` with the pending switch and its cause), in the run's transition lane.
  4. The root sets its own inherited launch from the committed metadata (R-15). The launch records who chose it as its source (R-19: `model_router`, `agent_history` or `node_fallback`; a person's Save records `settings`).
  5. The continue message.

  A run another node delegated here switches too (CM-10), automatically and from the person's Settings; this switch does not read `canSwitchRuntime`, the Settings rule. The delegating node shows the new launch on its next read of the run's summary.
- **Team root:** `RootTeamRun.switchAgentRuntime` → `TeamMemberRuntimeSwitch`. In order:
  1. The same checks.
  2. The member's quiet stop.
  3. `TeamMemberRuntimeSwitchCommitter`, which commits only that member through `applySelectionToConfiguredMember`, with the launch source of who chose it (R-19).
  4. The handle's `replaceSelection`.
  5. The continue message.

## What the person and the agent see

- **The marker row** is rendered from the pending switch's stored `cause`: "Codex App Server usage limit reached (resets Nov 27, 09:00 UTC) — switched to Claude Agent SDK (opus). Chosen by the Model Router: <reason>." The history version ends "Chosen from this agent's history.", the node fallback's "Chosen by the node." (R-7, R-17).
- **The continue notice** (R-9, R-10): "Continue the task where it was left off." (autobyteus-83: one sentence, shared with the person's Continue,
  `agent-execution/domain/continue-notice-text.ts`).
  - It is an ordinary SYSTEM input, so the hand-over preface combines into it on the same turn.
  - It is tagged `present_as_notice` (autobyteus-ts), so memory records it as a notice from `system.usage_limit`, never as a user message.
  - For an automatic switch only, the listener adds `details` with `kind: "runtime_switch"` to the tag (autobyteus-771 DEC-025).
    The stream, native and external notice traces, and replay carry that object without interpreting it. The chat row shows the old
    and new runtime and model, applied settings, local reset time if known, who chose and the router's reason if given. “Show the
    full message” reveals the original input, including any hand-over. Older or malformed notices still show their original text.
  - The run publishes that notice once it is forwarded, through `presentAsNoticePostOptions`
    (`agent-execution/input/post-as-notice.ts`), the one "show the notice once forwarded" of every input presented as a notice
    (a delegation's work packet uses it too, autobyteus-677), with the input's own `message_id` and the turn it went into.
  - The failed input is not sent again; the hand-over's work journal carries it.
- A turn that ends in an error with no answer is one failure that stays (autobyteus-83, below). After a switch to AutoByteus the reloaded conversation shows the switch's marker and no second row for the hand-over preface: native ingest no longer stores the preface as a notice, and the replay leaves out one an older run stored (autobyteus-654 I1; it was FU-646-02).

## A failed turn: the failure, the card, Continue (autobyteus-83)

A turn that ends with an error and without an answer is one **failure**. It is stored, shown as one card at that turn live and
after a reload, and the person can continue it.

- **One failure per turn.** `LifecycleStatusEventTransformer` publishes `TURN_FAILED` (`agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts`)
  before the `ERROR` that ends the turn (Codex sends three errors for one turn: the turn's one failure, then the errors). It carries the runtime's
  message (redacted as for `ERROR`), the code, `error_kind` (`usage_limit` or null; a limit classified later updates the same failure), and the
  runtime and model the turn ran on. `status` is unchanged by it: a live agent in `error` is as before.
- **A record of the run's raw traces** (SR-009..SR-011). A failed turn is a `turn_failure` raw trace (`autobyteus-ts/memory/turn-failure-trace.ts`):
  the message, the code, `error_kind`, and the runtime and model the turn ran on, with the event's time. It is written only by
  `AgentRunMemoryRecorder`, in the run's own queue: for Codex and Claude the accumulator first writes the turn's segments and then the record
  (`ExternalRuntimeMemoryWriter.appendTurnFailure`, the one place the shape is built); for a native run a failure-only listener appends it to the
  native file after the records the native runtime wrote. A later classification (`usage_limit`) appends a second record for the same turn; a reader
  takes the latest. Nothing is stored beside the traces: there is no `turn_failures.jsonl`, no separate recorder or store.
- **Facts by turn id, read from the end.** `turn-failure-records.ts` is the one reader and holds no state. Through `RunMemoryFileStore`'s backward
  scans only (the active file, then the complete archive segments newest to oldest, no size cap) it answers: the *latest turn* is the turn of the last
  record that is not a `turn_failure`, a runtime-switch marker (turn id `runtime_switch`) or a `system_instruction`; the *open failure* is that turn's
  latest `turn_failure`; a failed turn is *continued* when the turn after it has a continue sender's notice (`system.failed_turn_continue` or
  `system.usage_limit`) among its records, and *closed* when it has none (a typed message). A failure found afterwards for an older turn updates that
  turn's fields only; it never reopens it. History folds the records by turn id and replays one `TURN_FAILED` in the failed turn's group, so a live
  view and a reloaded one show the same card (`turn-failure-replay-placement.ts`).
- **`last_turn_failed`.** An agent's latest turn failed and the failure is still open. It travels beside `status` and only where a status goes to a
  client (`turnFailedOf(status, memoryDir)`): a live agent answers it with `status === "error"` (restored at attach from the traces after a restart), a not-live agent's carrier reads its traces, lazily
  (`flagOnFirstRead`: the running-agents recorder and the liveness readers ask for `status` only). A run's own status payload (`AgentRun`, in `agent-execution/domain`)
  reads no file: its lifecycle state holds the open failure (declared by the failure, cleared by a newer turn, restored at attach), so `last_turn_failed` is that on `offline`
  and `status === "error"` otherwise (`agent-execution/domain` does not import the reader). **`status` itself is never changed: `offline` means
  not live, everywhere.** The clients show Error where `status` is `offline` and `last_turn_failed` is true. A stopped Org's rows read it from the run status
  feed, whose offline list of an Org run is its tree's agents (`RunOwnAgentsReader.orgUnitAgentsOf`: a direct agent in its own unit run, a Team unit's members in
  the Team run, each with the folder that unit run's listing gives; `compositions/run-status-agents.ts`). The delegation census lists none for an Org container
  (its units' agents belong to their own runs), so the feed does not take its list from there.
- **One claim per failure** (`TurnFailureClaims.claim`, DEC-016; memory only, it waits for the run's `whenPersisted` first, and after a restart it answers from the traces). The person's Continue and Model Routing's usage-limit listener claim the open failure
  before they act; whoever holds the claim acts, and the other is told (`already_continued`). A claim not used is given back.
- **The person's Continue** (`CONTINUE_TURN` on the agent, Team and Org streams; `agent-collaboration/execution/services/failed-turn-continuation.ts`).
  **One owner of "admit and restore an input to agent X" per root kind: the message path's own.** Each stream's handler admits the Continue and restores the root as
  it does for `SEND_MESSAGE` (the agent stream: `inputRefusal`, then the manager's `resolveRoot`, which restores a stopped run without readying its agent;
  the Team stream: `admitForInput`, the one fence-restore-view admission a message with `@` mentions and a Continue each pass once; the Org stream: the Org,
  then `LiveAgentOrgContainer.unitRootOf(agentRunId, { restore: true })`, the one owner of the unit's root that a command, an `@` mention and a Continue all
  take). The root it got is bound to the agent by the one per-kind translation (`compositions/live-agent-root-of.ts`, `agentInputTargetOf`, which shares its
  post and switch with Model Routing's `liveAgentRootOf`) as an `AgentInputTarget` (`{agentRunId, memoryDir, postNotice, switchAgentRuntime}`) the handler
  passes to `continueTurn({ target, turnId, switchTo })`; the handlers receive that binder (`compositions/failed-turn-continuation-composition.ts`) and import
  nothing from `compositions`. **Delivery uses the root the restore returned, not a second lookup of a live root:** `LiveAgentRoots` (which finds an agent only in
  a live root, by `placeOf`) stays Model Routing's alone. The continuation claims the failure (naming the folder the target carries: a Team member or Org
  unit that has not started has no recorder yet; a standalone run's and an Org agent unit's folder is the run's stored one, a Team member's the root's
  placement) and posts one SYSTEM continue notice (`sender_id` `system.failed_turn_continue`, shown as "Continued after an error") through the target; with a
  picked model it has the target's root switch the agent in place first, as a person's switch (no cause), and posts the notice as one action. The answer is a
  `CONTINUE_TURN_RESULT` to the client that asked, with one of seven outcomes: `accepted`, `already_continued`, `not_continuable`, `already_switched`,
  `switch_refused`, `not_accepted`, `switched_not_continued`. A run of another node (a peer row) and an application's run refuse it.
- **The person's switch record.** After `switched` or `switched_not_posted` from the card, the continuation has
  `PersonSwitchRecorder` write the switch record (`chosenBy: person`, who proposed what the card preselected and whether
  the person took it; Model Routing). `continueTurn` takes the conversation's root for it.
- **Who learns of a switch.** The person's switch passes the selected model settings;
  a usage-limit switch passes the proposal's settings. Both go through `switchReportingTo`
  in `compositions/live-agent-root-of.ts`. After `switched` or `switched_not_posted`
  the root reports its change through the same `rowChanged` path as a Settings save.
  This updates the agent or Team and the trees that contain it, including an Org
  unit's container and a delegated copy's parent. A refusal sends no such change.
  The command result goes only to the requester; other open Settings views follow
  the tree change, not the command result.
- **Native keeps the input.** When a native LLM call fails, the turn's accepted input stays in the working context (its text; its media is dropped,
  because the runtime cannot tell a refused image from a usage limit), so Continue has something to continue from.

## Tests

- `tests/unit/run-events/`: hub and log retention, exhaustion view, detector (gate per run kind), usage-limit listener (switch and propose branches).
- `tests/unit/agent-execution/backends/shared/agent-runs/late-usage-limit-classification.test.ts`, `tests/unit/agent-execution/runtime-switch/standalone-in-place-runtime-switch.test.ts`.
- `tests/unit/agent-collaboration/execution/error-classified-presentation.test.ts`, `tests/unit/services/agent-streaming/streaming/agent-stream-sequence.test.ts` (AR-012).
- Built-server E2E: `tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts` (`RUN_USAGE_LIMIT_SWITCH_E2E=1`; a live Claude router also needs `RUN_USAGE_LIMIT_SWITCH_LIVE_ROUTER=1` and `AUTOBYTEUS_TEST_VAULT`) and the two-server `tests/e2e/run-events/usage-limit-switch-peer-run.e2e.test.ts` (`RUN_USAGE_LIMIT_PEER_E2E=1`). Since autobyteus-771 they cover the proposal with auto-approve off (the card's query, the person's switch record), the switch with auto-approve on, a router that does not answer, an application run's proposal, and Model Routing effectively off without a router.
- `tests/unit/agent-execution/backends/codex/events/codex-thread-event-converter.test.ts` (`error_kind`).
- `tests/unit/agent-execution/runtime-switch/runtime-switch-cause.test.ts`.
- The roots' switch: `tests/unit/standalone-agent-run-root/runtime-switch/standalone-root-runtime-switch.test.ts`, `tests/unit/agent-team-execution/runtime-switch/team-member-runtime-switch.test.ts`.
- A peer-delegated run's switch from the person's Settings (autobyteus-18): the two-server `tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts` (PRS-01, PRS-02: Save, undo, the delegating node's message by run ID makes the switch, four hops with a restart; `RUN_AGY_FAILURE_E2E=1` with `ANTIGRAVITY_CLI_COMMAND`).
