# Investigation Notes: "Provider input result conflicted with the canonical turn identity." after "Claude started a turn on its own." (autobyteus-695)

## Investigation Meta

- Package identifier: `claude-self-turn-input` (Project Task `autobyteus-695`)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input`, `codex/claude-self-turn-input`
- Base: `origin/personal` @ `45d6be03be` (2026-12-02). Finalization target: `origin/personal`
- Authorities read: `references/requirements-engineering.md`, `references/ticket-scope.md` (updated 2026-12-02: urgent follow-ups are sent at once), the Task and the PM's two notes
- Safety: no founder data was read. The founder's raw trace was not needed (reproduced with the real components). Test data only.
- Status: complete

## The founder's report

The screenshot (`evidence/` of the Task; phone, 2026-12-02 10:12) shows the agent package creator, a Claude Agent SDK run in the Project Task Manager:
- the agent's text;
- a Platform notice row "Claude started a turn on its own.";
- the founder's message;
- the error card "Provider input result conflicted with the canonical turn identity."

His words: it happens constantly.

## Cause (established by reading, then reproduced)

1. **Claude starts turns by itself.** A background task completion or each Monitor event (offered since autobyteus-622, merged 2026-11-30) makes the CLI run a turn of its own: `system/init` while idle. `ClaudeTurnTracker.observeOpener` (`claude-turn-tracker.ts` L290-300) opens a canonical turn with origin `provider`. The listener's `turnStarted(turnId, "provider")` reaches `ClaudeSession.handleTurnStarted` (`claude-session.ts` L450-462), which emits `TURN_STARTED` with `origin` in its params. **The converter drops `origin`** (`claude-session-event-converter.ts` L231-234: payload `{turnId}` only).
2. **AgentRun dispatches a user message as `start_turn` when it believes the run is idle.** Between the claim and the backend call it awaits: `executeInputDispatch` (`agent-run.ts` L393-407) awaits `this.prefaces.take(...)` before `backend.dispatchUserInput`. The result is applied later, on the run's dispatch queue.
3. **Admission attributes every turn start during a `start_turn` claim to that input.** `AgentRunInputAdmissionState.observeTurnStarted` (`agent-run-input-admission-state.ts` L292-311) sets `observedTurnId` to any `TURN_STARTED` while the claim is `start_turn`. A second, different start is recorded as "conflicting canonical turn-start identities".
4. **The backend puts the message into the turn that exists when it arrives**, and the tracker is the single owner of that answer (`registerInput`, L142-171):
   - if the self-started turn is still open, the message joins it;
   - if that turn has already ended, the message opens a new `input` turn.
5. `applyDispatchResult` (L243-255) compares the backend's `turnId` with `observedTurnId`. The self-started turn ended (or a second one opened) before the message arrived, so they differ, and the input fails with `AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION` "Provider input result conflicted with the canonical turn identity.". The message was in fact written to Claude.

So the canonical identity is right in the backend. The error comes from the admission guessing that a turn **Claude started by itself** was started **by the message**. Monitor makes self-started turns frequent and short, which explains "constantly".

## Reproduction

`probe/claude-self-started-turn-input.repro.test.ts` wires the real `ClaudeTurnTracker` and the real `AgentRunInputAdmissionState` as AgentRun wires them. Result on the base (`evidence/repro-run-base-45d6be03be.txt`):
- the self-started turn ends before the message arrives: **fails** with the founder's message;
- the self-started turn is still open: passes (the message joins it);
- a second self-started turn is open by then (Monitor events): **fails** with the founder's message.

A live Claude confirmation is left to API/E2E (TESTING.md live gate, isolated instance).

## The same shape on other runtimes

| Runtime | Starts turns itself? | Effect today | Evidence |
| --- | --- | --- | --- |
| Claude | Yes (background tasks, Monitor events) | As above | above |
| Grok Build (ACP) | Yes (provider-started turns, autobyteus-517) | `dispatchUserInput` refuses a start while the session's turn is active (`acp-agent-run-backend.ts` L139-145), and ACP cannot append. If its provider `TURN_STARTED` arrived during the claim, the input fails as "Provider rejected input after publishing a canonical turn start." (L229-239). Otherwise it fails as `AGENT_RUN_NOT_ACCEPTING_INPUT`. If the provider turn ended before the start, the founder's error follows. | `acp-agent-session.ts` L341-367 (`openProviderTurn`, origin `provider`); converter L87 drops origin |
| Codex | No. Turns start on input. | Not affected | `codex-turn-event-converter.ts` L53 |
| Antigravity | No | Not affected | `agy-stream-event-converter.ts` L63 |
| AutoByteus native | No. Platform notices come as inputs through admission. | Not affected | `autobyteus-stream-event-converter.ts` L72 |
| Team / Org members | The same `AgentRun` admission | Same as their runtime | `agent-run.ts` |

## Readers of `TURN_STARTED` (for the contract)

- Admission: `agent-run-input-lifecycle.ts` L15.
- Ignore any extra field: segment lifecycle `agent-segment-lifecycle-event-transformer.ts` L200; turn lifecycle status `agent-turn-lifecycle-state.ts` L178; streaming mapper `agent-run-event-message-mapper.ts` L112; collaboration presentation adapter L305; application stream projector L12; memory accumulator `runtime-memory-event-accumulator.ts` L115.

## Notes for design

- The fact "who started this turn" is owned by each backend: the Claude tracker, and the ACP session's prompt origin. It must reach the admission on `TURN_STARTED`.
- An input-origin start that differs from the dispatch result must still fail loudly. That is the real mismatch the check exists for.
- ACP needs "nothing reached the provider; keep the message queued" for a start refused because a provider turn is running. The admission has that path for appends only (`undeliveredRetryAsStart`, L214-226).
