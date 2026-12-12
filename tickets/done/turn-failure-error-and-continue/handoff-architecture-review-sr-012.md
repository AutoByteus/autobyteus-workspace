# Handoff: Architecture Design Complete (SR-012, answers to CRR-001 CR-002)

- Package: `turn-failure-error-and-continue`, Project Task `autobyteus-83`. `task_size` Large, `architectural_risk` High. Route: `/architecture_reviewer` (the rule for a revised Large/High package); then implementation.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue`, branch `codex/turn-failure-error-and-continue`. Implementation at `4b86a3293a`; code review documents at `929e92fa8c`.
- Reviewed basis: ARCH-REV-008 Pass on SR-011. Code review CRR-001 Fail (9.2): CR-002 is a Design Impact (this round). CR-001, CR-003, CR-004 and CR-005 are Local Fixes for implementation. The Code Reviewer asked that the revised design and the four Local Fixes go to implementation as one round.
- Where: design-spec.md, section "SR-012 revision": the fix, the rewritten Dependency Rules, and the four Local Fixes listed for the implementer. Also solution-revision-record.md SR-012 and `docs/design-cases.md` Case 46.

## CR-002

Verified. The two new depth-2 pairs came from this design's Dependency Rules, which allowed both directions. Two moves fix them:
1. `AgentRun` takes `last_turn_failed` from its lifecycle state's open failure (the same answer for a live status; its own memory once stopped). `agent-execution/domain` no longer imports `turn-failures`.
2. `FailedTurnContinuation` moves to `agent-collaboration/execution/services/` beside `LiveAgentRoots`. `turn-failures` becomes a leaf: reader, claims, continue notice.

The implementer verifies with the depth-2 graph comparison.

## Local Fixes for the same implementation round

CR-001 (a stopped member's memory directory along the continuation, with a test through the real claim), CR-003 (`root-team-run.ts` at 500 non-empty lines or fewer), CR-004 (dead code; `openTurnFailureId` is kept since it now has a production reader), CR-005 (a refused switch keeps the form open).

## Follow-ups

FU-006 (urgent) was sent to `/project_task_manager` on 2026-12-11.
