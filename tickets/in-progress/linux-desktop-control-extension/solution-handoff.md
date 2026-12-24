# Handoff: Desktop Control (autobyteus-60), architecture review
- Classification: **Architecture Design Complete**. Task size **Large**, architectural risk **High**. Solution revision SR-002.
- From: Solution Designer (`solution_designer_d3747dc0655144d19969d6c3eff1a2ec`). Task: autobyteus-60, from `/project_task_manager`.
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use`, branch
  `codex/autobyteus-60-linux-computer-use`, base and target `origin/personal` at `3060fe3960`. Ticket folder:
  `tickets/in-progress/linux-desktop-control-extension/`.
- Other repositories the change touches (no branch yet; implementation creates its own worktrees): `AutoByteus/autobyteus-extensions`
  (read at `16d283b`), `AutoByteus/autobyteus-agents` (local clone `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-agents`).

## Summary
An installable extension fills a new node role, `desktop-control`; core adds six opt-in tools that call it. The user grants
control once in GNOME's own window. Proven in a GNOME 50 test desktop with a working prototype of the message contract.

## Please look hardest at
1. The trust boundary: who may ask (core), whether and when (extension), and that no agent call can leave a prompt open.
2. The contract growth: role from version 5, `stop(ctx, { removing })`, extra files in `server/`.
3. The stop rule: any close we did not ask for counts as the user's stop, unless the screen is locked.

## Rules for everyone after this
- This is the user's real desktop. Test only in the test desktop (`evidence/gnome-lab`); nothing may open a prompt, take a
  picture or send input on his desktop without him present and told. Only he answers the prompt.
- AC-007, AC-010 and the real-desktop part of AC-002 wait for him at the computer; they do not block building or other checks.
- The repositories are public: no picture of a real desktop, no private data.
- Tell the Project Task Manager before any merge into `origin/personal`. Releasing AutoByteus, the package and the catalog
  entry are each the user's decision.

## Not proven
A real lock with a login manager (simulated), several screens, whether the permission survives an app update on his desktop.
