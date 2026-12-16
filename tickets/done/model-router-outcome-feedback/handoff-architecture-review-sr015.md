# Handoff: architecture review round 3 (autobyteus-314, SR-015)

- **Result:** `Architecture Design Complete` (revised). Size and risk are unchanged: Large / High.
- **Trigger:** CRR-003, the code reviewer's failure-origin review of API-REV-002 F-314-02 (UL-33; AC-014, AC-017, AC-026), classified as Design Impact.
- **Earlier package:** `handoff-architecture-review.md` (SR-012, SR-013; ARCH-REV-001 failed, then ARCH-REV-002 passed).

## Finding

A router on the native runtime whose provider answers HTTP 400 was recorded `NO_ANSWER` with no detail, in 3 runs out of 3. The cause is in how the router got its outcome:

- `ModelRouter` mapped the input lifecycle's `completed` to `NO_ANSWER`.
- The input lifecycle makes `failed` only from a terminal `ERROR`. The native runtime ends a failed turn with a diagnostic `ERROR`, then `ASSISTANT_COMPLETE is_error`, then `TURN_COMPLETED`, so its inputs end `completed`.
- `AgentTurnFailures`, the one owner of "the turn failed", does publish `TURN_FAILED` for this shape. The router never read it.

## Decision (SR-015)

- **Taken:** `ModelRouter` reads the router run's `TURN_FAILED` event for the carrying turn. That event is the owner's fact, so the router does not derive a failure from raw events itself.
  - It subscribes while the request's message is posted and unsubscribes when the request ends.
  - It reads the event with `readTurnFailedPayload`.
  - It settles the session `TURN_FAILED` with the event's message. The session settles once, so a later fact for the same turn changes nothing.
  - The input lifecycle settles the other ends: `completed` → `NO_ANSWER`, `interrupted` or `cancelled` → `STOPPED`, and `failed` → `TURN_FAILED` (where a runtime sends a terminal `ERROR`).
- **Event order, in code:** `dispatch-processed-agent-run-events.ts:45-46` delivers each canonical event to the run's subscribers before the input lifecycle observes the batch. `TURN_FAILED` comes before the same turn's `TURN_COMPLETED`.
- **Not taken:**
  - (a) Changing the shared input lifecycle. It has about 15 consumers outside the scope, and their facts would change for native runs (the command registry's status, the delegation handles). This becomes FU-005.
  - (b) A prerequisite Task. 314 no longer depends on the shared lifecycle.
- **Requirements and acceptance criteria:** unchanged.

## Changes in `design-spec.md`

- The basis.
- The codes table (`NO_ANSWER` and `TURN_FAILED`, with their source).
- The Ownership entry for `ModelRouter` (its "Reads" line).
- A Dependency Rules row: `model-router.ts` → `agent-execution/domain/{agent-run-event,turn-failure-payload}`. This is allowed, in the existing direction. Reaching `agent-execution/events/processors/**` is forbidden.
- The file mapping row for `model-router.ts`.
- A validation row and a walk row for a native-runtime router answered with HTTP 400.

## Other records

- `investigation-notes.md`: I-23, with the consumer audit.
- `follow-ups.md`: FU-005.
- `docs/design-cases.md`: Case 59.
- `solution-revision-record.md`: SR-015.
- Earlier decisions in this ticket stand: D-25 (AC-021 narrowed) and D-26 (evidence decision for the packaging).

## Expected

- **Review:** independent review of the SR-015 delta.
- **On Pass:** route to implementation for this change under your rules. API/E2E then re-runs UL-33.
- **On Fail:** send the findings back to the Solution Designer.
- 2026-12-16: ARCH-REV-003 Pass (10/10). The reviewer routed the package to `/implementation_engineer`.
