# Solution Designer Handoff: Architecture Review

- Ticket: Project Task `autobyteus-344` (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`
- Outcome: Architecture Design Complete, `SR-002`. Task size `Large`, architectural risk `High` (rationale in `design-spec.md`, Task Size And Architectural Risk)
- Route: independent architecture review, per the handoff rule for Large or High
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node`, branch `codex/autobyteus-344-harnesses-on-every-node`; base `origin/personal` at `76002e753d` (rebased from `3ffdc89654`; no cited code changed upstream); finalization target `origin/personal`. Not pushed
- Ticket folder: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/`

## Approvals

- Requirements: approved by the founder, 2026-12-14 (SR-001: DEC-002, the computer approach; DEC-004, Antigravity stays). The SR-002 wording alignment of UC-007, DEC-005 and QR-003 to DEC-002 has no change of intent.
- Design: the Task required "Design first; show him". Shown to the founder in plain words on 2026-12-14 and approved: "That's great … sent for architecture review kick off it".

## What to review

- `design-spec.md`: the node installs its own harness copies in `<data>/agent-runtimes`, with these parts:
  - versioned folders
  - a private Node 24
  - shims for all five commands, always present and first on the server's `PATH`
  - `state.json` recording the active, previous and skipped copy of each harness
  - an atomic switch, a check, rollback and "Use previous version"
- The image: dsh and its Node go after the end-of-system-part marker, so the system level stays 3 (T-1, F-13: a raise would stop Windows nodes' server updates).
- Code: one `AgentRuntimeInstaller` port (user installs / node installs) and one node policy replacing the desktop-only gates.
- Launcher: FU-004 (mount only when the volume exists), FU-009 (published launcher revision), FU-006 (pwsh test).
- Points that deserve a reviewer's eye:
  - T-1, the after-marker image content and the rule that the server never depends on it.
  - The process `PATH` binding (Principle 13).
  - The post-switch check and revert inside the status service's update path.
  - The `desktopEmbeddedNode` → `checksAgentRuntimes` replacement.

## Open items left to implementation and validation

- U-02: a full dsh 0.3.0-rc.1 agent run needs a test key, isolated, and only after asking the founder.
- U-05: confirm agy's `AGY_CLI_DISABLE_AUTO_UPDATE` by running it.
- Follow-ups FU-001 and FU-002 in `follow-ups.md`. Neither is urgent; I send them when the ticket leaves the team.

## Constraints that carry forward

- Tests only on isolated nodes with test data, never the founder's Docker nodes, containers or volumes.
- No keys in files, chat or logs.
- No release, tag or image publication without his word.
