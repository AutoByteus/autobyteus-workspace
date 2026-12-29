# Solution Handoff — autobyteus-1002

- Classification: `Architecture Design Complete` (revised), `task_size=Medium`, `architectural_risk=Low` -> direct implementation, no independent review
- Package: `chat-answer-images-1002`, `SR-004`; requirements approved by the Solution Designer within the direction, user informed
- Request: pictures an agent names by file path in its chat answer show on the phone as they do on the desktop; also in a desktop window on another node and in a browser. Requested by `/project_task_manager` for Ryan, who reported the bug and wants it fixed immediately
- Why revised: code review CRR-002 (CR-3) on API/E2E round 2. Accepted: after a touch on text being written, a picture stays away until the next touch
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`, branch `codex/autobyteus-1002-chat-answer-images`, base `origin/personal` (`1b88350f44`; it has moved on since), target `personal`
- Ticket folder: `tickets/in-progress/chat-answer-images-1002/` in that worktree

## What to change on the implemented SR-003

One place, `autobyteus-web/components/workspace/agent/AgentConversationFeed.vue`:

1. `handleTouchStart` adds `handleTouchEnd` and `handleTouchCancel` to the element the touch began on, each `once`.
2. The template's `@touchend` and `@touchcancel` go, so one lift counts once.

The exact lines: `evidence/SR-004-touch-end-prototype.txt`. Rules: `design-spec.md`, "A finger on the feed". Add a feed spec in a file of its own (AC-014; what to prove: Guidance). Everything else stays.

## Constraints

- A paired phone gets no access to files beyond what it has today: no change under `autobyteus-server-ts/src`. Its key never appears in an address.
- The merge into `personal` ends this ticket. Ryan has asked for a beta and an Application SDK release after it (autobyteus-1020); that is separate work, which the Solution Designer starts once this ticket is delivered.
- No change to `DESIGN.md`, `TESTING.md` or `RELEASE.md`.
- Do not use, stop or restart Ryan's running AutoByteus; test on isolated instances.

## State

- The prototype passed: a component test (both ends of a touch, element removed; fails without the change), the base's feed spec unchanged, and API-16 on the phone page in Chromium. The app source is back at the implemented `SR-003`, and the phone bundle was rebuilt from it.
- Not proven yet: AC-014 on iOS with the change, and with a picture above a reader who swiped up. A real iPhone was not used (UNK-2).
- Results for AC-001 to AC-013 stay valid.
- Do not commit the two untracked `dist/` folders.
- For delivery: `docs/design-cases.md` and `autobyteus-web/docs/remote_access.md` changed on `origin/personal` too. Cases 92 and 93 are taken there: this ticket's Case 92 becomes the next free number.
- Follow-ups: FU-001 to FU-006, none urgent. No blocker, no accepted risk.
- Next: implementation with its own checks, then API/E2E for AC-014 (Chromium and iOS) and one iOS drag round.
