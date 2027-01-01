# Handoff: Solution Designer → Implementation Engineer

- Result: `Architecture Design Complete`, SR-001, `task_size=Small`, `architectural_risk=Low`. Route: direct implementation, no architecture review (a small web-only change on an existing query and live list, proved by a prototype).
- Package: `autobyteus-1068-chat-package-hint`; Task autobyteus-1068 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the user.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint`, branch `codex/autobyteus-1068-chat-package-hint`, base `origin/personal` at `ab1bd81e79`, finalization target `origin/personal`.
- Ticket folder: `tickets/in-progress/autobyteus-1068-chat-package-hint/` in the worktree.

## The request

The user wants New chat, the first page, to tell someone without the AutoByteus agent package that he has not imported it yet, and to lead him to the import in Settings, as the Agent Builder page does. A user had asked him whether there are default agents or agent teams.

## What to build

One quiet line under New chat's message field while the node's package list lacks the package: "You haven't imported the ready-made AutoByteus agents and agent teams yet. Import them in Settings." English and Chinese, two links. Words, rules and criteria: `requirements-doc.md`. Files, owners and decided details: `design-spec.md`.

## Good to know

- `evidence/prototype.patch` applies to the base and is a start, not the finished change: tests and the two documents are missing.
- Dependencies are installed and the server is built in the worktree. Two untracked `dist/` folders (`autobyteus-application-sdk-contracts`, `autobyteus-application-backend-sdk`) are build output: stage files by name.
- Approval: requirements approved by the Solution Designer within the direction; the user is informed. No release is requested.
- Open risks, blockers and follow-ups: none.
- Next: implementation with its own checks, then the configured route.
