# Handoff: Grok update channels (autobyteus-882)

- Package: `grok-update-channels-882`; current revision SR-004 (requirements SR-005)
- Classification: `Architecture Design Complete`; task size `Medium`, architectural risk `Low`
  (reasons: [design-spec.md](design-spec.md#task-size-and-architectural-risk))
- Route: direct implementation, `/implementation_engineer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), Task autobyteus-882
  in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Approval: requirements SR-005; the Switch button and the beta release by the user, 2026-12-20, quoted in the requirements
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-update-channels-882`
- Branch: `codex/autobyteus-882-grok-update-channels`; base `origin/personal` @ `d206c7f151`; finalization target
  `origin/personal`. SR-002 is already built there, up to `9adfc722dd`.

## What And Why

Settings → Agent Runtimes said "Up to date" for Grok 1.x while 2.x existed. The statement was right for Grok's `stable`
channel, and the page did not name the channel. Grok 2.x is only on the vendor's `unified` channel, which Grok's own
check never mentions on `stable`.

The fix: the row names the channel ("Up to date on the stable channel") and, when the unified channel has a newer
version, offers the button **Switch to 2.0.25**. AutoByteus switches only on that click.

The user's wish: "make the UI as simple as possible", one click, no terminal. What changes against the built SR-002 is in
[the design's delta](design-spec.md#delta-from-sr-002).

## Constraints

- Never touch the founder's installed tools, `~/.grok`, accounts, live settings or sessions. No paid calls.
- After the merge, delivery releases one new beta and checks it (REQ-008, AC-015, AC-016; the user's word, 2026-12-20).
  No stable release and no deployment.
- The Task's screenshots are private and hold session identifiers: do not copy or quote them.
- The shell has a real `GROK_API_KEY`: run any real Grok under `env -i` in a throwaway home, as the probe does.
- No stored data, no migration.

## Open Risks And Limits

- A successful switch with a real account, and agent runs on Grok 2.x, are not tested by us (FU-002).
- API/E2E's heavy checks (browser probe, real signed-out Grok, Nuxt typecheck, demo, unsigned build) stay required. They
  run once, on this revision, when the machine's load is under the TESTING.md limit.

## Files

[requirements-doc.md](requirements-doc.md) · [investigation-notes.md](investigation-notes.md) ·
[design-spec.md](design-spec.md) · [solution-revision-record.md](solution-revision-record.md) ·
[follow-ups.md](follow-ups.md) · [probe](probes/grok-channels-probe.sh) and
[its output](evidence/grok-channels-probe-20261220.txt)

## Next

Implement the delta with AC-001 to AC-014, then hand off by the team's rules.
