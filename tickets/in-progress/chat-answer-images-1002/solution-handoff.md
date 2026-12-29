# Solution Handoff — autobyteus-1002

- Classification: `Architecture Design Complete` (revised), `task_size=Medium`, `architectural_risk=Low` -> direct implementation, no independent review
- Package: `chat-answer-images-1002`, `SR-003`; requirements approved by the Solution Designer within the direction, user informed
- Request: pictures an agent names by file path in its chat answer show on the phone as they do on the desktop; also in a desktop window on another node and in a browser. Requested by `/project_task_manager` for Ryan, who reported the bug and wants it fixed immediately
- Why revised: code review CRR-001 (CR-1, CR-2) on API/E2E round 1. Both findings accepted
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1002-chat-answer-images`, branch `codex/autobyteus-1002-chat-answer-images`, base `origin/personal` (`1b88350f44`; it has moved on since), target `personal`
- Ticket folder: `tickets/in-progress/chat-answer-images-1002/` in that worktree

## What to change on the implemented SR-002

1. The feed goes back to the base's file and the base's spec, unchanged. `useLatestEdgeFollow` goes.
2. A picture is loaded off the page first (`useLoadedImages`).
3. It is then put in, and the feed's place is corrected, in one step (`useKeepPlace`). A picture that needs a correction waits until no finger is on the feed and the page is still.

Resolver, run view and one-by-one loader stay as they are. Rules, file list and guidance: `design-spec.md`.

## Constraints

- A paired phone gets no access to files beyond what it has today: no change under `autobyteus-server-ts/src`. Its key never appears in an address.
- No release without Ryan's word: the ticket ends with the merge into `personal`, its verification and cleanup.
- No change to `DESIGN.md`, `TESTING.md` or `RELEASE.md`.
- Do not use, stop or restart Ryan's running AutoByteus; test on isolated instances.

## State

- A prototype of this design passed: the phone page in Chromium and WebKit, `MSP-1002-1` to `-3` twice, the base's feed spec, the typecheck and the cycle check. A real drag and fling passed on iOS 26.1 in a standalone page. The app source is back at the implemented `SR-002`.
- Not proven yet: the finger check on the real phone page (AC-013), and a real iPhone.
- `autobyteus-web/dist-mobile` holds a prototype build: rebuild before any check. Do not commit the two untracked `dist/` folders.
- Follow-ups: FU-001 to FU-006, none urgent. No blocker, no accepted risk.
- Next: implementation with its own checks, then API/E2E: AC-006, 007, 012, 013 new, and the others again where the renderer puts pictures in differently.
