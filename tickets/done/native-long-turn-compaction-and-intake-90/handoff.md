# Handoff: autobyteus-90 → Architecture Review

- Package identifier: `native-long-turn-compaction-and-intake-90`
- Task: Project Task `autobyteus-90` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), delegated by `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`). Re-read 2026-12-10 before this handoff: no new comments.
- Current solution revision: `SR-002`. Requirements `Approved` (Solution Designer within the direction; user informed). Design `Ready`.
- Classification: **Architecture Design Complete**, task size **Large**, architectural risk **High** → independent architecture review (handoff rule 1).
- Workspace: worktree `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery`, branch `codex/compaction-target-unattainable-recovery`, base origin/personal `0d5ff8db68`. Docs commits `e23de6e5ba`, `231eb457ad`, `032ffc5b75`. Finalization target: `personal`. A release needs the user's yes.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery/tickets/in-progress/native-long-turn-compaction-and-intake-90/`

## Original Request (short)

Native AutoByteus runtime, long turns. (1) The designer run's compaction failed with `target_unattainable`, and "continue" repeated the same failure; only Stop and a new message recovered it. (2) The engineer run grew to the provider limit inside one long turn ("prompt is too long"), twice; compaction ran only at the next turn. (3) Merged scope: messages from other agents (and the user) wait until the native turn ends; they should be taken in "like the other runtimes". The user also asked for compaction "as robust as possible". The full done-when list is in `requirements-doc.md` and the Task.

## What The Design Does

1. **Every model request is a request boundary** with one order: run a due compaction, then take the waiting messages, then send (`LlmPhase` drives it; the `isTurnContinuation` gate is removed).
2. **Calibrated planning from the latest observation.** Each message's estimate is scaled to the provider's last count; no "untracked overhead". The fallback keeps no recent messages; when even that cannot fit, the turn ends with a "cannot fit" message. Verified on the designer's real context: `probes/calibrated-plan.ts`.
3. **Failure policy.** When the next request still fits, the failure is shown and the turn continues; a new attempt runs only after 10 % growth or at the hard cap. A turn is held for the user only at the hard cap with a retryable failure, and the retry re-plans from fresh numbers. A failure after a final answer never blocks the next turn. The whole `next_turn` recovery machinery is removed (ts, server, contracts).
4. **Size refusal.** A classifier recognizes the provider's "too long" errors (Anthropic, OpenAI family, Gemini, finish reason). The runtime does a hard-cap compaction and resends once; otherwise the turn ends with a clear message.
5. **In-turn intake.** The native backend supports `append_to_active_turn`. The runtime resolves an offer when the turn takes it at a boundary, or refuses it when the turn ends (the server then starts the next turn with it). Raw-trace ids are kept per input.

## Points I Would Like The Review To Check

- The offer contract (resolve when taken, refuse at turn end): is it correct for Stop, errors, a stale active turn, and the server's one-dispatch-at-a-time rule (QR-001 cost)?
- The boundary order and the split of the assembler, alongside autobyteus-83's `prepareRequest` change (RISK-003; design step 5 waits for 83's merge).
- The removal of the `next_turn` recovery path across autobyteus-ts, the server, the contracts and web fixtures (census in `investigation-notes.md`).
- The calibration rule as the one request-size estimate (planner, projection, summary fit).
- The `llm-phase.ts` 500-line watch; FU-001 covers `memory-manager.ts` and `agent-run.ts`.

## Open Risks

- RISK-001: mid-turn shapes on non-Anthropic native providers. The shapes already exist today; converter tests are planned per provider; live checks run only where the vault has a key.
- RISK-002: compaction cost, bounded by QR-002.
- RISK-003: ordering dependency on autobyteus-83 (not merged).
- UNK-001: why the cached summary attempts failed. Attempt codes are now logged.

## Constraints

- Read only on the designer's run (`product_ui_ux_designer_4eb169ef…`) and the engineer's run (`implementation_engineer_81aab3b5…`): do not message, resume or change them. The designer's snapshot is private run data; the probes read it at run time, and it is never committed.
- Real provider keys come only from `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`.

## Documents

- `requirements-doc.md` (SR-002), `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001, not sent yet), `probes/` (evidence).

## Expected Output

An architecture review result for `design-spec.md` at SR-002, routed by your handoff rules.

## Route Record

- 2026-12-10: sent to `/architecture_reviewer` (rule: Architecture Design Complete, Large/High).
- 2026-12-10: autobyteus-83's Solution Designer (`solution_designer_f34c30ad…`) was not running, so the overlap note (prepareRequest split, media stripping for several inputs, agent-run.ts removals, failure-card texts, merge order 83 → 90) went to the PTM to relay.
- 2026-12-10: 83 corrected its merge description (no new merge in `buildRequestPackage`; the compaction finalizer merges, and stripping uses its provenance). Checked on 83's branch; 90's design step 5 now states the exact rule (83's function applied to each message this call appended). No change needed on 83's side; architecture reviewer told.
- 2026-12-10: ARCH-REV-001 Fail (Design Impact, 8.6; AR-001..AR-009). The design was revised as SR-003 (requirements unchanged), and the revision was sent back to `/architecture_reviewer` for round 2.
- 2026-12-10: ARCH-REV-002 Fail (9.8; AR-010, AR-011). Revised as SR-004 and sent to `/architecture_reviewer` for round 3.
- 2026-12-10: ARCH-REV-003 Pass (10/10, SR-004, reviewer commit 3c3c1dc497). The reviewer handed off to `/implementation_engineer`; no duplicate forwarding by the Solution Designer.
- 2026-12-10: implementation IR-001 (Steps 1-3) reported; design SR-005 (planner `partial` shape, finalized-size correction) sent to `/architecture_reviewer`. autobyteus-83 not yet merged (`origin/personal` `526161cb80`); the PTM was asked to report its merge.
- 2026-12-10: the user paused autobyteus-83. SR-006 (REQ-013: this ticket carries the failed-call input rule; no step waits for 83) was added to the SR-005 review at `/architecture_reviewer`. The PTM was told not to report 83's merge.
- 2026-12-10: ARCH-REV-004 Pass (9.95; SR-005 + SR-006; reviewer commit dfc2a24a8c; AR-012 Low fixed in implementation). The reviewer handed off to `/implementation_engineer`; no duplicate forwarding.
- 2026-12-10: SR-007 (wording): at the user's request the design depends on no other ticket; references to autobyteus-83 were removed. The reviewer and engineer were informed; there is no new review round, since behavior and structure are unchanged.
