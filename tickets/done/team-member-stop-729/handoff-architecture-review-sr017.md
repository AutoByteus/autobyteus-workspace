# Handoff: architecture re-review after ARCH-REV-004 (SR-017)

- Ticket: autobyteus-729. From: Solution Designer. To: `/architecture_reviewer`. Date: 2026-12-21.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop`, base `origin/personal` 37759a4616; nothing pushed.
- Classification: `Architecture Design Complete`, `Large` / `High`, unchanged. Requirements unchanged (SR-016); no new approval needed.
- Your draft edits to `design-review-report.md` and `architecture-review-revision-record.md` are uncommitted in the worktree; I did not touch them.

## AR-009 (Medium): one live-status read, one status rule

- `runOwnActivity` (new, beside `runOwnStatus` in `agent-collaboration/execution/task/task-run-control.ts`): the run's live status with its background count; for a Team the `foldLiveTeamStatus` fold and each member's; `null` when not live; wakes nothing. `runOwnStatus` reads it with an unchanged answer, so the Task page and the delegated-work guard keep theirs.
- `delegatedRunStatusOf` (new, beside `runningAgentStateOf` in `running/running-agent-entry.ts`, calling it): busy > background > error > idle; `null` or `offline` → stopped. This is the web's `teamActivityOf` precedence, stated once on the server; background after a failed turn reads `running`. It is used for the run and for each member.
- `DelegatedAgentStatus` now decides only the answer's shape (ownership map).
- Spec places: Terminology "running / idle"; data contract row `get_agent_status` answer; DS-014 steps 2–4; Ownership Map; the reuse check (new row); overlap pass 2 (two rows replacing "A member's state"); file mapping (`task-run-control.ts`, `running-agent-entry.ts`); step 5c units; walk row UC-018. Evidence A-47 (widened), A-71 (new).

## AR-010 (Low): the reader of a stopped run's names

DS-014 step 3 names `StudioRunModelConfigService.getTeamRunResumeConfig` / `getAgentRunResumeConfig`, by type, as DS-010 step 5. The dependency row of `delegated-agent-status.ts` has that edge and the two new ones.

## Your residual risks and suggestion

- Step 5a adds a unit with two Teams related by delegation, both changed with `stop_if_running` at once, and the terminated-then-restored record case.
- The suggestion (an agent Save entry with `none` for Settings) is declined; the reason is in Key Tradeoffs: the agent run's Settings path is left alone by this ticket.

## Package

`design-spec.md`, `investigation-notes.md`, `solution-revision-record.md` (SR-017), `requirements-doc.md`, `agent-tools-proposal.md`, `follow-ups.md`; earlier handoff `handoff-architecture-review-sr016.md`.
