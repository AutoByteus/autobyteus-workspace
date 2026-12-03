# Handoff: Solution Designer → Architecture Reviewer

- Result: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=High`.
- Task: Project Task `autobyteus-695` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`, on the founder's report: "Provider input result conflicted with the canonical turn identity." after "Claude started a turn on its own.", constantly.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input`
- Branch: `codex/claude-self-turn-input` (push by name). Base: `origin/personal` @ `45d6be03be`. Target: `origin/personal`.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-self-turn-input/tickets/in-progress/claude-self-turn-input/`

## What to review

- The cause:
  - the input admission takes any turn start seen while a message's `start_turn` is in flight as that message's turn;
  - Claude (and Grok via ACP) start turns on their own, after a background task or a Monitor event;
  - so when such a turn ends, or another opens before the message arrives, the backend's correct answer "conflicts" and the message fails.
- Reproduced with the real `ClaudeTurnTracker` and admission: `probe/…repro.test.ts`, `evidence/repro-run-base-45d6be03be.txt`.
- The design:
  - `TURN_STARTED` carries a required `origin: "input" | "provider"`, set by all five runtimes;
  - the admission ignores provider-origin starts for attribution, and an input-origin start must still match the result (REQ-002);
  - ACP's refusal while the agent runs its own turn becomes "undelivered, keep queued" through the existing `undeliveredRetryAsStart` path, extended to starts.
- Data contract and its validation: `design-spec.md`.
- Risk to judge: a busy re-dispatch on ACP (AC-005).

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`.

Constraints:
- test data only; `env -i` with an allowlist for any server;
- never the founder's nodes, runs or data;
- no release.
