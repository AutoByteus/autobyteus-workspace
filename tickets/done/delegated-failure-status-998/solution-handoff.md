# Solution Handoff — autobyteus-998

- Classification: `Architecture Design Complete`, `task_size=Small`, `architectural_risk=Low` -> direct implementation, no independent review
- Package: `delegated-failure-status-998`, SR-003; the answer's shape is the founder's own choice, the rest approved within the direction
- Request: `get_agent_status` must show a delegated agent or member that failed, and why, also after it was stopped. Requested by `/project_task_manager` for the founder
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/delegated-failure-status-998`, branch `codex/delegated-failure-status-998`, base and target `origin/personal` (`aae0b37b50`)
- Ticket folder: `tickets/in-progress/delegated-failure-status-998/`

## What to build

`DelegatedAgentStatus` asks `openTurnFailureOf` about each agent that is in error or stopped, and adds the message as `reason`. Every status stays as it is today, the team's included. No other field. Commit 95cb61d151 built the earlier shape (SR-002): replace it cleanly. The details, the description text and the file list are in `design-spec.md`.

## Constraints

- Do not restart or disturb a running AutoByteus server. Test on an isolated instance with its own data folder.
- Scripted runtimes suffice; no provider account is needed.
- No release: the ticket ends with the merge into `personal` and its verification.
- No change to `DESIGN.md`, `TESTING.md` or `RELEASE.md`.

## State

- Reproduced on the base (`evidence/repro-base.txt`). No blocker, no accepted risk.
- Follow-ups: FU-001, FU-002, both not urgent.
- Next: implementation with its own checks, then API/E2E for AC-001 to AC-008.

## Receipt (2026-12-29)

`Terminal`. Checked by the Solution Designer: the merge `19cee92609` and the records `3ecca87739` are in `origin/personal`; the product diff is the SR-003 contract and nothing else; the recorded answers of the built server (`evidence/API-05-built-server-suite.json`) show AC-001 to AC-006 as required; AC-007 to AC-009 are taken from the unit cases, the diff and the delivery report. Worktree and branches are gone. No release was asked for. FU-001 to FU-003 went to `/project_task_manager` with the result. No rule matches a finished ticket.
