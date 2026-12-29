# Solution Handoff: autobyteus-986

- Package: `autobyteus-986-phone-app-computers`; result: `Architecture Design Complete`; current revision `SR-004`
- Task: autobyteus-986, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, assigned by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers/tickets/in-progress/autobyteus-986-phone-app-computers`
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-986-phone-app-computers`, branch `codex/autobyteus-986-phone-app-computers`, base `origin/personal` `5de16f128b` (since then `origin/personal` has only ticket documents of autobyteus-98); finalization target `personal`. Nothing is committed; the only change is this ticket folder.

## Request

The user, away from home, uses an application on his phone. Its agent works on its own computer and asks him to take over for a sign-in or a code. On the phone he can neither see nor control that computer. He wants to see it, take it over and give it back, as on the desktop.

## Approval

- Requirements: `Approved` by the user on 2026-12-28 in his own words (`requirements-doc.md`, Document Status): a paired phone may see **and control** the computers of an open application's own agents (DEC-001, the security decision), in the style of the present Computers viewer (DEC-002, pictures approved).
- His second message the same day asks that the platform offers this viewer to every application. On the phone this design does that (DEC-006). A ready-made viewer with buttons for applications on the desktop is proposed as its own Task (FU-003); he was told so and may still ask for both together. That would be a requirements change and come back to the Solution Designer.
- Release (DEC-007, his word of 2026-12-28): after the merge this ticket releases a new beta as `RELEASE.md` says; no stable release. Right after the beta it publishes the application SDK packages to npm (DEC-008, his word of the same day). Then the Project Task Manager tells the Linux computer (FU-002).

## Answer to architecture review round 1 (ARCH-REV-001)

| Finding | Answer |
| --- | --- |
| AR-001 | Fixed. The keyboard's height is an input of the zoom (DS-005): the picture is fitted into the stage plus the keyboard, and only the factor is kept. A fitted picture stays fitted when a bar appears or full screen is left. The four causes are in DS-005's table; both landscape cases are walked with numbers and named as tests |
| AR-002 | Fixed as you tried it: `useMobileApplicationComputer` builds the address with `applicationHostTransport`; the target carries it; the edge is forbidden |
| AR-003 | Fixed. The view ends only when its route entry is gone; every cause only removes the entry. "An entry without a view" is checked only when an entry is entered |
| AR-004 | Fixed: the five places are in the mapping and the document guidance |
| Residual risk, the page's picture after a lock | Taken in as UC-013, REQ-011, AC-013 (DS-008), decided by the Solution Designer: it would end with an error each time the phone is put away. The user is informed |
| Residual risk, logged setup error | In Guidance, Logs |

## The solution in short

1. Server: the two computer routes under an application's page path join the phone's list. Ownership, page pass, limits and closing on removal are unchanged.
2. Contract "4" gets one additive message pair: the page asks AutoByteus to open or close its computer viewer; AutoByteus answers `available` and `closed`.
3. SDK: `showComputerScreen` keeps the picture in the page; on the phone, Control and a tap on the picture open AutoByteus's viewer. New: `onModeChanged`.
4. Web: the phone's Computers viewer gets a target and a title and is opened over the application as a route entry. In Control, two fingers belong to the picture; the picture stays above the keyboard.

## Classification

- `task_size`: Medium. Four packages, a sample application and documents; no new subsystem.
- `architectural_risk`: High. A phone may reach more than before; the published page contract and SDK grow; touch handling around noVNC changes in the shared viewer.
- Route: independent architecture review, by the handoff rule for High risk.

## Evidence and what is open

- A prototype ran the whole flow in the real iPhone app on the iOS 26.1 simulator and in Chrome at phone size: take over, pinch, tap a field, type, give back. Details and limits: `investigation-notes.md`.
- Not tried: the Android app (ASM-001, AC-002), a connection from outside the home (AC-011), a computer really created by an agent (the prototype used a stand-in), and a tap on the picture inside the page (AC-004). No repository test suite was run.
- Accepted risks: `design-spec.md`, Risks.

## Next action

Review the revised design (round 2). Changed: DS-003 to DS-006, DS-008 (new), the dependency and interface rows, the file mapping, the walk.

## Receipt (2026-12-28)

`Terminal`. Checked by the Solution Designer: the merge `5c8a0a353e`, the release commit `e8c32305cb`, the SDK merge `51ecff65e1` and the records `3d7308e4b3` are in `origin/personal`; the tags `v1.5.22-beta.3` and `application-sdk-v0.8.0` name the release commit and the SDK merge; the beta contains the merge and is published as a pre-release with 30 assets, and GitHub's latest is still `v1.5.21`; the last runs of all five release workflows succeeded; the four SDK packages are `0.8.0` on npm; worktree and branches are gone. All 13 criteria are proven (`release-deployment-report.md`), on simulators; no physical phone or mobile network was tried. The user waived Grok in the smoke check, for this beta only. The open follow-ups went to `/project_task_manager` with the result. No rule matches a finished ticket.
