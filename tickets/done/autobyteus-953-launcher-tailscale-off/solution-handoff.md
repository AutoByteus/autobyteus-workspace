# Handoff: autobyteus-953, Architecture Design Complete

- Package: `autobyteus-953-launcher-tailscale-off`, SR-002. `task_size=Small`, `architectural_risk=Low`: direct implementation, no independent architecture review selected.
- Request: with Tailscale installed but switched off, the Docker launcher cannot start a node and leaves it without a container. It happened to the user on 2026-12-25; urgent. Requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`).
- Approval: requirements SR-001, by the Solution Designer within the direction, user informed. No design approval by the user needed.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-953-launcher-tailscale-off`; branch `codex/autobyteus-953-launcher-tailscale-off`; base `origin/personal` `6a569d8bd7`; finalization target `origin/personal`.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-953-launcher-tailscale-off/tickets/in-progress/autobyteus-953-launcher-tailscale-off`

## What to build

1. The launcher uses the Tailscale address only while this computer has it (bash: `ip`/`ifconfig`; PowerShell: a bind without listening).
2. A missing address is not a taken port: one attempt, a clear error.
3. The final error says that the named volumes are kept and that the same command starts the node again.
4. Tests, Windows smoke, two docs, launcher revision 3.

Shapes, texts and test hints: `design-spec.md`, "Concrete Shapes" and "Guidance For Implementation".

## Limits

- Never run any launcher against the real Docker daemon, and do not touch the user's nodes (`TESTING.md`). `autobyteus-server-0` has no container at the moment; leave it so.
- The repository is public: no real address or computer name in files, logs or commit messages.
- `DESIGN.md`, `TESTING.md` and `RELEASE.md` are not changed.

## For delivery

- No release is needed: the merge into `personal` publishes the launcher. Installed launchers are local copies, so the user has to run the install command again; say so in the result.

## Open

- Risks R-1 (Windows refusal text not measured) and R-2 (a Tailscale switch recreates the container at the next command). Follow-up FU-001 (not urgent), sent when the ticket leaves the team.
- Expected next: implementation with its own checks, then the configured route.

## Route

Rule "Architecture Design Complete, Small or Medium and Low" -> `/implementation_engineer`.
