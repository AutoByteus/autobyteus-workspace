# Handoff: Architecture Design Complete (SR-008)

- Package: `grok-node-managed-channels-884`, Task autobyteus-884. Requested by the Project Task Manager, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`, for the user.
- Classification: `Architecture Design Complete`, task_size `Medium`, architectural_risk `High` (Docker image, system level, copies in existing data volumes).
- Route: independent architecture review.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884`, branch `codex/autobyteus-884-grok-node-managed-channels`, base `origin/personal` `150b52b217`. Finalization target: `origin/personal`.
- Requirements: approved at SR-003. The user decided DEC-001 to DEC-003 and DEC-007 himself; the rest is within the direction.

## What To Know First

1. **What changed since SR-001.** The user wants one Switch rule for every install: what is installed decides, not who installed it. So a node names its channel and offers the Switch like a Mac, and updates never change the channel. New images still have the latest Grok, so they normally show no Switch. His words are in [investigation-notes.md](investigation-notes.md#initial-request-and-clarifications), number 6. This also meets the Task's text again.
2. The image's system level goes from 3 to 4 (DEC-004), so existing containers get the new server and Grok 2.x only after they are recreated. The user was told.
3. SR-006, the user's decision DEC-012: no code for Grok copies that an older AutoByteus installed from npm. `earlierEntry` and its fallback are removed. The Switch and Grok 1.x support on nodes stay as built.
4. FU-008 and FU-003 of #882 are part of this ticket (UC-006, UC-007).
5. **SR-007, the user's decision DEC-013: "Use previous version" is removed completely, for all agent runtimes.** The node records only the copy in use. `seenImage` of SR-003 is withdrawn with it. Only `[unified]` in `grok --version` counts as a channel name (AR-005 of SR-003).
6. The findings of ARCH-REV-001 (AR-001 to AR-003) and the reviewer's question about recreated containers are answered in the SR-002 entry of the [solution revision record](solution-revision-record.md).

## Documents

| Document | Path |
| --- | --- |
| Requirements | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/requirements-doc.md` |
| Investigation notes | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/investigation-notes.md` |
| Design spec | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/design-spec.md` |
| Solution revision record | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/solution-revision-record.md` |
| Follow-ups | `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884/tickets/in-progress/grok-node-managed-channels-884/follow-ups.md` |

## Limits

- No changes to the containers `autobyteus-server-0`, `-1` and `-2` or to the user's own Grok. No paid calls, no stable release, no deployment. One beta after the merge is approved and required (REQ-011, DEC-010).
- The `build_only` run that RELEASE.md asks for before the merge publishes nothing and is not the beta.
- Open risk: a signed-in Grok 2.x turn inside a Docker node was not run (RK-001).

## Answer For The Project Task Manager (To Return With The Result)

- **Can the image's npm install use Grok's own updater afterwards?** Yes, `grok update` works, but only within 1.x. Grok refuses to change the channel of an npm install.
- **Which program does the managed launcher run after that?** Still the node's own copy. The launcher names a fixed copy, so Grok's own updater does not change what agents run. This was tested with a launcher of the same shape; a restart rewrites the same launcher.
- **What does the design do?** The node installs with xAI's own installer and keeps the start check and the running-agent rule. "Use previous version" is removed on the user's decision. The Switch on a node uses the same path.

## Next Action

Architecture review of SR-008 (SR-007 with the correction for AR-009; both include SR-006), then implementation of the removals and the usual route.
