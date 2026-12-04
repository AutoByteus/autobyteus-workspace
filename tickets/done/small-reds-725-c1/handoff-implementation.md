# Architecture Design Complete (reviewed, approved) — small-reds-725 C1, phase C-2 (autobyteus-725 item C1 = 709)

- From: Solution Designer, 2026-12-04 · To: `/implementation_engineer` (task_size `Medium`, architectural_risk `High`; architecture review ARCH-REV-001 **Pass** 9.6/10 with AR-001..AR-004 resolved in the spec, SR-009)
- Build approval: YES, decided by the PM in the founder's name ("you decide, you know best", 2026-12-04; SR-010). Beta.10 is published and the merge freeze is lifted.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-c1` · Branch: `codex/small-reds-725-c1` (on Round C's tree `c3407672f4`, already merged into `personal`) · **Refresh onto the current `origin/personal` first** · Target: `origin/personal`
- Ticket folder (uncommitted documents; commit them with your work): `tickets/in-progress/small-reds-725-c1/` — `requirements-doc.md`, `investigation-notes.md`, `design-spec.md` (Ready), `solution-revision-record.md`, `design-review-report.md`, `architecture-review-revision-record.md`, `design-for-founder-c1.md`

## Build (design spec "Intended Change", "Spines", "Bounds")

- One idle policy in `task-execution-idle-shutdown-schedule.ts`: public `start`, `observeStatus(reference, key, status)`, `observeTaskEnded`, `dispose`; `cancel` internal; the owner's fire answer `shut_down | not_quiet | not_applicable | failed` (a throw or rejection = `failed`) drives the re-arm; `not_quiet` re-arms only if no signal arrived while the fire was in flight.
- `DelegatedRunIdleShutdown` and `DelegatedTeamIdleShutdown` map their events (key: the agent run ID; a member's run ID for a Team) and answer the fire; `RootTeamRun.shutDownIfQuiet` returns the outcome instead of a boolean (search its callers).
- The agent's schedule survives an idle shutdown (`standalone-agent-run-root.ts:335`); the Team's is disposed with the Team.
- Vocabulary: "delegated run", "delegated Team run" in code, comments and test names.
- Red first: Round C's four `it.fails` rule cases become plain `it` and must pass; the twelve plain ones stay green.

## Validate

Unit (the two rule files, `delegated-run-idle-shutdown.test.ts`, the Team schedule tests); scripted `task-copy-idle-lifetime.e2e.test.ts`; live at load ≤ 40, one at a time: 701's two gates (AGY, Claude: the 58-75 s window after a task end) and 702's suites (Grok sparingly; none needed). The two-server file is NOT edited (another Project's Task autobyteus-16 owns edits there); a run of it is welcome as evidence for RC-12's candidate cause, not required.

## Rules

One round, one committed tree, one result; background tasks stopped before routing; evidence in `evidence/`; no rule file; a product surprise (a run shut down while working, or kept up past one grace period plus one) stops the round and comes to me. Release: beta soak, not the stable.

## Route

- 2026-12-04: C1 `Architecture Design Complete` (reviewed, approved) → `/implementation_engineer`.
