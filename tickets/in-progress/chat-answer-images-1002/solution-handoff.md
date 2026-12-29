# Solution Handoff — autobyteus-1002

- Classification: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=Low` -> direct implementation, no independent review
- Package: `chat-answer-images-1002`, `SR-002`; requirements approved by the Solution Designer within the direction, user informed
- Request: pictures an agent names by file path in its chat answer show on the phone as they do on the desktop; also in a desktop window on another node and in a browser. Requested by `/project_task_manager` for Ryan, who reported the bug and wants it fixed immediately
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`, branch `codex/autobyteus-1002-chat-answer-images`, base and target `origin/personal` (`1b88350f44`)
- Ticket folder: `tickets/in-progress/chat-answer-images-1002/` in that worktree

## What to build

1. A conversation tells its messages how to load a picture: through the node's existing file route, or not at all when another node runs the run.
2. Several pictures are read one after another, and each shows as it arrives.
3. The conversation stays at its latest message when a picture arrives, and does not move a reader who has scrolled up.

The rules, file list and guidance are in `design-spec.md`.

## Constraints

- A paired phone gets no access to files beyond what it has today: no change under `autobyteus-server-ts/src`. Its key never appears in an address.
- No release without Ryan's word: the ticket ends with the merge into `personal`, its verification and cleanup.
- No change to `DESIGN.md`, `TESTING.md` or `RELEASE.md`.
- Do not use, stop or restart Ryan's running AutoByteus; test on isolated instances.

## State

- Reproduced on the base; a prototype passed on the phone page and in a desktop window that does not share the node's files. The product source is back at the base.
- Not proven yet: the real desktop app with its embedded node (AC-003), and a real iPhone.
- The worktree holds build output that must not be committed (two `dist/` folders), and a phone bundle built from the prototype: rebuild it before any check.
- Follow-ups: FU-001 to FU-004, none urgent. No blocker, no accepted risk.
- Next: implementation with its own checks, then API/E2E for AC-001 to AC-011.
