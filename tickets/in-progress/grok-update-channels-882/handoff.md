# Handoff: Grok update channels (autobyteus-882)

- Package: `grok-update-channels-882`; current revision SR-002
- Classification: `Architecture Design Complete`; task size `Medium`, architectural risk `Low`
  (reasons: [design-spec.md](design-spec.md#task-size-and-architectural-risk))
- Route: direct implementation, `/implementation_engineer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), Task autobyteus-882
  in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Approval: requirements SR-001, by the Solution Designer within the Task's direction, user informed
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-update-channels-882`
- Branch: `codex/autobyteus-882-grok-update-channels`; base `origin/personal` @ `d206c7f151`; finalization target
  `origin/personal`. Dependencies are not installed there yet.

## What And Why

Settings → Agent Runtimes said "Up to date" for Grok 1.x while 2.x existed. The statement was right for Grok's `stable`
channel, and the page did not name the channel. Grok 2.x is only on the vendor's `unified` channel, which Grok's own
check never mentions on `stable`.

The fix: the row names the channel ("Up to date on the stable channel") and, when the unified channel has a newer
version, shows it with the command that switches. AutoByteus never switches a channel.

## Constraints

- Never touch the founder's installed tools, `~/.grok`, accounts, live settings or sessions. No paid calls.
- No release and no deployment in this Task.
- The Task's screenshots are private and hold session identifiers: do not copy or quote them.
- The shell has a real `GROK_API_KEY`: run any real Grok under `env -i` in a throwaway home, as the probe does.
- No stored data, no migration.

## Open Risks And Limits

- The signed-in switch and agent runs on Grok 2.x are not tested by us (FU-002, not part of this ticket).
- Tests with the scripted Grok would now reach x.ai without a stub: see the design's Guidance.

## Files

[requirements-doc.md](requirements-doc.md) · [investigation-notes.md](investigation-notes.md) ·
[design-spec.md](design-spec.md) · [solution-revision-record.md](solution-revision-record.md) ·
[follow-ups.md](follow-ups.md) · [probe](probes/grok-channels-probe.sh) and
[its output](evidence/grok-channels-probe-20261220.txt)

## Next

Implement UC-001, 002, 005 and 010 with AC-001 to AC-010, then hand off by the team's rules.
