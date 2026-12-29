# Solution Handoff — autobyteus-998

- Classification: `Architecture Design Complete`, `task_size=Small`, `architectural_risk=Low` -> direct implementation, no independent review
- Package: `delegated-failure-status-998`, SR-002; requirements approved by the Solution Designer within the direction, user informed
- Request: `get_agent_status` must show a delegated agent or member that failed, and why, also after it was stopped. Requested by `/project_task_manager` for the founder
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/delegated-failure-status-998`, branch `codex/delegated-failure-status-998`, base and target `origin/personal` (`aae0b37b50`)
- Ticket folder: `tickets/in-progress/delegated-failure-status-998/`

## What to build

`DelegatedAgentStatus` asks `openTurnFailureOf` about each agent that is in error or not live. An open failure reads `status: "error"` with `failure { error_kind?, message, failed_at }`, and `stopped: true` when the agent is not live. A team that is idle or stopped reads `error` when a member does. The details, the description text and the file list are in `design-spec.md`.

## Constraints

- Do not restart or disturb a running AutoByteus server. Test on an isolated instance with its own data folder.
- Scripted runtimes suffice; no provider account is needed.
- No release: the ticket ends with the merge into `personal` and its verification.
- No change to `DESIGN.md`, `TESTING.md` or `RELEASE.md`.

## State

- Reproduced on the base (`evidence/repro-base.txt`). No blocker, no accepted risk.
- Follow-ups: FU-001, FU-002, both not urgent.
- Next: implementation with its own checks, then API/E2E for AC-001 to AC-008.
