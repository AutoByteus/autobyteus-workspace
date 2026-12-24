# Handoff: Desktop Control (autobyteus-60), design revision SR-005
- Classification: **Architecture Design Complete**. Task size **Large**, architectural risk **High**. Solution revision SR-005,
  answering CRR-004 / CR-004 (High, Design Impact; API-V02 failed AC-002).
- From: Solution Designer (`solution_designer_d3747dc0655144d19969d6c3eff1a2ec`). Task: autobyteus-60, from `/project_task_manager`.
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-60-linux-computer-use`, branch
  `codex/autobyteus-60-linux-computer-use`, base and target `origin/personal` at `3060fe3960`. Ticket folder:
  `tickets/in-progress/linux-desktop-control-extension/`. Extension: worktree `autobyteus-60-extensions`, `5d7fb8b`.
- State: SR-003 was reviewed (ARCH-REV-002), implemented and code-reviewed. Only CR-004 is open. Nothing is released.

## What was wrong
GNOME keeps the remembered permission per app id, and takes that id from how the program was started. An ordinary restart can change
it. The agent's call was then refused and the permission deleted. Reproduced from the scope name alone (E-25).

## What changes
1. The extension has one fixed app id, `com.autobyteus.DesktopControl`, and names itself to the portal first in every session.
2. This needs one small app file in the user's applications folder: written before a session when it is not there, deleted on Remove (DEC-010).
3. When the desktop does not accept the name, the call fails and the permission stays. It never goes on under another id.
4. A portal without that call (older than 1.19.4, so Ubuntu 24.04) is "Not available on this desktop" (DEC-011; FU-010).
5. DEC-008 shrinks to a safety net: no known case opens the window on an agent's call.

In `design-spec.md`: "The app id" and the record "App file" (Data Contract), readiness rule 3, Ownership Map (App identity),
Rejection Log, Risks, Design Walk UC-003 and UC-006, Guidance. Core, card, texts and the operator are unchanged.
In `requirements-doc.md`: wording of UC-006, REQ-002, REQ-010, AC-002, AC-008; DEC-008, DEC-010, DEC-011. No approved behavior changed;
decided by the Solution Designer under the user's delegation, user informed.

## Please look hardest at
1. Whether anything is left that ties the permission to how the node was started.
2. The app file: one writer, before each session, deleted on Remove, also with two nodes of one user.
3. "Not supported" instead of a fallback on older portals.

## Evidence
`evidence/app-id/`: `probe.log`, `probe2.log`, the probes and their change to the program (`probe-changes.diff`), a picture of the
permission window in the test desktop. Run in the Docker test desktop with GNOME 50 on extensions `5d7fb8b`.

## Not proven
- Real systemd scopes, log out, reboot and a real app update with the fixed id: API-V02 and API-V05 on the virtual machine.
- The user's own desktop: AC-007, AC-010 and his part of AC-002 wait for him; they do not block building.

## Rules for everyone after this
- This is the user's real desktop. Test only in the Docker test desktop or the virtual machine; nothing may open a prompt, take a
  picture, send input or write an app file on his desktop without him present and told. Only he answers the prompt.
- The repositories are public: no picture of a real desktop, no private data.
- Tell the Project Task Manager before any merge into `origin/personal`. Releases (REQ-013: AutoByteus beta, package, catalog entry)
  only after every check has passed.
