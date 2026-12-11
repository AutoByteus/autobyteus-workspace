# Implementation Revision Record

Ticket: autobyteus-83 `turn-failure-error-and-continue`. Branch `codex/turn-failure-error-and-continue`, worktree
`/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`.

The current code and `implementation-handoff.md` remain authoritative. This record gives the initial baseline and, later,
one entry per implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, the approved package at `SR-008` (design review `ARCH-REV-005` Pass); first implementation handoff, resumed after the base refresh onto autobyteus-90 | N/A | `Initial Baseline` | `SR-001`..`SR-008`, `ARCH-REV-001`..`ARCH-REV-005`; `CRR-*`, `API-REV-*`, `DR-*`: N/A | The full approved SR-008 scope is implemented and checked locally; ready for source review (Large / High) |

## Revision Entries

### IR-001 — The failed turn: one card, Error status, Continue, Switch model, "Show the full message"

- Triggering role, report path, and round: Solution Designer (`solution_designer`), the approved design package
  (`design-spec.md` at `SR-008`, `design-review-report.md` `ARCH-REV-005` Pass). Round 1. The Solution Designer cancelled an
  earlier scope narrowing on 2026-12-11 ("we are almost done right? If we are almost done, don't change"): the scope is the full SR-008.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: the code at the commit named in `implementation-handoff.md` (Checks Run).
- Related solution revision IDs: `SR-001`..`SR-008` (the design is `SR-008`; the requirements are at `SR-004`)
- Related architecture-review revision IDs: `ARCH-REV-001`..`ARCH-REV-005` (the implementation follows the answers to ARCH-REV-001..004 as recorded in the design spec's SR-005..SR-008 sections)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: it is the first implementation handoff. The implementation was done by an earlier run of this role
  (steps 1-6 core, native kept input, Continue on three streams, the card), interrupted by a request to pause and then to
  resume on a refreshed base; this run carried it to the full scope: the merged base (`d7f2015d3f`, autobyteus-90), the picker,
  the shown preface, the checks and these documents.
- Approved behavior or requirement IDs affected: REQ-001..REQ-011; UC-001..UC-015; AC-001..AC-017.
- Implementation delta:
  - Step 1: the in-place runtime switch primitive and `LiveAgentRoots` (cause nullable).
  - Steps 2-3: one `TURN_FAILED` per failed turn from the lifecycle state; `turn_failures.jsonl` (`failure`, `closed`, `continued`) with its recorder and store; replay at the failed turn.
  - Step 4: `last_turn_failed` beside `status` on every status that reaches a client; the web's `displayedRunStatus`.
  - Step 5: `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on the agent, Team and Org streams (`FailedTurnContinuation`, one continue per failure), the shared continue sentence, the `fallbackLaunchSuggestion` query; step 5a: a failed native call keeps its accepted input.
  - Step 5b (this run): `preface` on the input's row (`prefaceShownWithInput` rule in autobyteus-ts; live row, external-runtime recorder, native writer, replay, presentation and contract; the web's one `FullMessageToggle` on the person's message, notice rows and an agent's message).
  - Step 6: the web fold (`TurnFailureSegment`, `turnFailureHandler`), `TurnFailureSwitchPicker` over the product's `ChatModelMenu` fed by the node's runtimes reading, `continueFailedTurn`, phone rules, the demo build's failed-turn scenario, probes.
  - Step 7: glossary and module docs.
- Changed files or areas: see `implementation-handoff.md`, "Key Files Or Areas".
- Local validation and result: see `implementation-handoff.md`, "Checks Run" (each row names its commit and evidence file in `evidence/`).
- Next recipient or routing: `Code Review` (Large / High), by the route `get_handoff_rules` returns.
- Remaining limitations or risks: see `implementation-handoff.md`, "Known Risks" and "Not run".
