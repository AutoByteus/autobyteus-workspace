# Solution Handoff: autobyteus-995

- Package: `autobyteus-995-computer-viewer-component`, revision `SR-003` (ARCH-REV-001 answered; the findings and answers are in solution-revision-record.md)
- Classification: `Architecture Design Complete`; task_size `Medium`; architectural_risk `High` (a new public contract of a published npm package; the evidence is in design-spec.md)
- Request: autobyteus-995, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- The user's words: "make it as components offered from the platform … any application can use the UI component provided by the platform"
- Goal: an application gets the whole computer viewer from the application SDK, as it gets the agent chat, and never tracks who has control; desktop and phone
- Approval: requirements `SR-001`, approved by the user on 2026-12-28 with the pictures: "As long as you are looking clean, then I will follow your recommendations." This covers the look (DEC-001) and the release (DEC-002)
- Release: after the merge, a new AutoByteus beta, then the application SDK on npm; no stable release. The SDK can be published only after a beta that contains it (RELEASE.md)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-995-computer-viewer-component`, branch `codex/autobyteus-995-computer-viewer-component`, base `origin/personal` `cd65def067`, target `personal`. The ticket's documents are not committed yet
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-995-computer-viewer-component/tickets/in-progress/autobyteus-995-computer-viewer-component`

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`; `evidence/prototype/`: `desktop.png` (the approved look), `computer-viewer.ts.txt`, `sdk-additions.patch`, `checks.txt`.

## Worth A Close Look

- The published contract is small on purpose: three inputs, `giveBack()` and `dispose()`, seven custom properties. No events to the application.
- Maximize uses the browser's top layer (a popover), and the keyboard rules in "Keys and presses"; both came from faults the prototype showed.
- The internal rename to `Host…` gives "computer viewer" one meaning in the SDK.

## Open Risks

- R-001: a real computer and a real phone were not tried with the prototype; for API/E2E.
- The repository is public: no names, paths or pictures of private applications in source, documents (beyond the Task's own words) or evidence.

## Told To The Project Task Manager

The user asked on 2026-12-28 that the Linux computer pauses until this SDK is out. After delivery the Solution Designer sends the released version and what each application changes (FU-001).

## Route

Rule "task_size=Large or architectural_risk=High" → `/architecture_reviewer`.
