# Solution Handoff: autobyteus-996

- Package: `autobyteus-996-phone-agent-computers`, revision `SR-004`
- Classification: `Architecture Design Complete`; task_size `Medium`; architectural_risk `High` (a paired phone's credential gets three more routes; evidence in design-spec.md)
- Request: autobyteus-996, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- The user's words: "if the agent created a computer and the agent needs me to login inside the computer when I'm outside, I think the computer area should show the computer, then I can take over." And: "I think it's better to make the phone have the same behavior."
- Goal: the phone's Computers does what the desktop's Computers tab does
- Approval: requirements `SR-002`, by the user, 2026-12-29, with the drawing: "I think it looks fine. … just the open computer, the word, just change it to open. … And everything else I think it's fine. Of course, it really is a new beta." It covers which computers a phone reaches (DEC-001), the look (DEC-002) and the release (DEC-003). SR-003 clarifies two details and changes nothing he approved
- Release: after the merge an AutoByteus beta, then the application SDK on npm; no stable release
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-996-phone-agent-computers`, branch `codex/autobyteus-996-phone-agent-computers`, base `origin/personal` `aae0b37b50`, target `personal`. Nothing is committed yet; besides the ticket's documents, `docs/design-cases.md` has a new Case 92
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-996-phone-agent-computers/tickets/in-progress/autobyteus-996-phone-agent-computers`

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `evidence/phone-computers.png` (a drawing, not the app), `evidence/design-walk/`, `design-review-report.md` (ARCH-REV-001).

## What Changed Since ARCH-REV-001

| Finding | Answer | Where |
| --- | --- | --- |
| AR-001 | The one-tap rule is decided once, on arrival at the list. From the node desktop's viewer with no entry below, ← goes to the run | Data Contract; What `MobileComputers` decides |
| AR-002 | Both tables decide only from an answer asked for since he arrived; the store holds `answerAskedAt`; checking text until then. The phone observes only while its page is visible. "Ask once more" is gone: not needed any more | What `MobileComputers` decides; Ownership Map; Target File Mapping |
| AR-003 | The picture arriving, or the host's viewer closing, counts as shown; the one wrong case is named | The removal words |
| AR-004 | Documents and tests listed, guidance corrected | Target File Mapping; Guidance |
| Found while walking again | The list could be in the history twice after a computer stopped while viewed; `toComputersList()` steps back when it is below | Back to the list |

FU-002 is accepted as recorded. Requirements are unchanged.

## Open Risks

- R-001 to R-003 in design-spec.md. Nothing was run on a phone or a real node yet. The tables and the SDK rule were run on the repository's own code (`evidence/design-walk/`).
- The repository is public: no names, paths or pictures of private applications.

## Route

Rule "task_size=Large or architectural_risk=High" → `/architecture_reviewer`. Next: architecture review, round 2.
