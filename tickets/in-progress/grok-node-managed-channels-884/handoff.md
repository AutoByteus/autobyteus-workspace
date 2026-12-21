# Handoff: Architecture Design Complete (SR-001)

- Package: `grok-node-managed-channels-884`, Task autobyteus-884. Requested by the Project Task Manager, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`, for the user.
- Classification: `Architecture Design Complete`, task_size `Medium`, architectural_risk `High` (Docker image, system level, copies in existing data volumes).
- Route: independent architecture review.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884`, branch `codex/autobyteus-884-grok-node-managed-channels`, base `origin/personal` `150b52b217`. Finalization target: `origin/personal`.
- Requirements: approved at SR-001. The user decided DEC-001 to DEC-003 himself; the rest is within the direction.

## What To Know First

1. **The user changed the Task's main point.** The Task text asks for a channel switch on nodes and says "no automatic channel switches". The user then decided that where AutoByteus installs Grok, it is always the latest (2.x), by a new image and by the normal update. There is no switch on nodes. His words are in [investigation-notes.md](investigation-notes.md#initial-request-and-clarifications). The switch stays for installs the user made.
2. The image's system level goes from 3 to 4 (DEC-004), so existing containers get the new server only after they are recreated.
3. Copies that nodes installed from npm must stay usable (`earlierEntry`).
4. FU-008 and FU-003 of #882 are part of this ticket (UC-006, UC-007).

## Documents

| Document | Path |
| --- | --- |
| Requirements | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/requirements-doc.md` |
| Investigation notes | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/investigation-notes.md` |
| Design spec | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/design-spec.md` |
| Solution revision record | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/solution-revision-record.md` |
| Follow-ups | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/follow-ups.md` |

## Limits

- No changes to the containers `autobyteus-server-0`, `-1` and `-2` or to the user's own Grok. No paid calls, no release, no deployment.
- The `build_only` run that RELEASE.md asks for before the merge publishes nothing and is not a release.
- Open risk: a signed-in Grok 2.x turn inside a Docker node was not run (RK-001).

## Answer For The Project Task Manager (To Return With The Result)

- **Can the image's npm install use Grok's own updater afterwards?** Yes, `grok update` works, but only within 1.x. Grok refuses to change the channel of an npm install.
- **Which program does the managed launcher run after that?** Still the node's own copy. The launcher names a fixed copy, so Grok's own updater does not change what agents run. This was tested with a launcher of the same shape; a restart rewrites the same launcher.
- **What does the design do?** The node installs with xAI's own installer and keeps the start check, the running-agent rule and "Use previous version".

## Next Action

Architecture review of SR-001.
