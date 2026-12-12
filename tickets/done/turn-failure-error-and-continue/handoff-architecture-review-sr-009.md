# Handoff: Architecture Design Complete (SR-009, the user's storage decision)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`). `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer`.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue` (local), base `origin/personal` `5fb7eccc55`, merged at `23f5931e34`; finalization target `personal`.
- Reviewed basis so far: ARCH-REV-005 Pass on SR-008. This round changes one part of it: where a failed turn is kept.
- Where: design-spec.md, section "SR-009 revision" (authoritative where it differs from the earlier sections); requirements-doc.md DEC-020; investigation-notes.md, the two SR-009 rows; solution-revision-record.md SR-009.

## What changed and why

- The user decided on 2026-12-11 (DEC-020) that a failed turn is a `turn_failure` record in the run's raw traces, not a line in a separate `turn_failures.jsonl`. This reverses the choice kept in the ARCH-REV-003 round. Intended behavior is unchanged.
- One decider (`AgentTurnFailures`) and one writer (`AgentRunMemoryRecorder`): the accumulator for Codex and Claude, after it flushes the turn's segments; a failure-only listener for the native runtime, appending into the native file the way `RuntimeSwitchRecorder` already does.
- "Closed" (a newer turn's record) and "continued" (that turn begins with a continue sender's notice) are read from the traces; nothing else is stored.
- `TurnFailureStore` becomes the memory-only `TurnFailureClaims`. `TurnFailureRecorder`, the replay merge and the file format are removed. The not-live reader keeps its signatures and reads only the active file's tail: measured at 0.56 ms median and 64 KB at most on the node's 707 files.

## Please check in particular

1. The server appending into the native runtime's active file (design: "Writers"; evidence: native store operations are synchronous, its rewrites re-read the file, and compaction selects by message ids).
2. The open-failure reader's stop rule and the after-a-switch fallback to the latest archive segment.
3. "Continued" read from the notice sender after a restart, and that Model Routing's R-18 no-fallback notice closes nothing.

## Not affected

The web (card, Error status, Continue, picker, preface), the wire contracts, `last_turn_failed` carriers, `CONTINUE_TURN`/`CONTINUE_TURN_RESULT`, the claims' semantics (DEC-016), the continuation's outcomes.

## Implementation state

The server storage built at `23f5931e34` is on hold since 2026-12-11 pending this review; the engineer continues the web side. IMP-08's fixture failure (`application-run-visibility.integration.test.ts`) is fixed with SR-009.
