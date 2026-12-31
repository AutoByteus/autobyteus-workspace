# Handoff: autobyteus-1049, architecture review

- Result: `Architecture Design Complete`; task size `Medium`, architectural risk `High`
- Task: autobyteus-1049, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. The user wants it solved immediately. No release without his word.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1049-windows-app-folder`, branch `codex/autobyteus-1049-windows-app-folder`, base and target `origin/personal` (f942368f1d)
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1049-windows-app-folder/tickets/in-progress/autobyteus-1049-windows-app-folder`

## What it is about

An app installed in `X:\AutoByteus` shares that folder with the person's data. Every update and uninstall then deletes the data. This is reproduced on Windows with the published 1.5.21 and 1.5.22 (`evidence/control/`).

The design puts the program into `App` inside the chosen folder and the data beside it. For an old copy, the new installer removes its uninstall entry, so the old uninstaller can't run, and installs into `App` as for a new user. Nothing is moved; old program files are deleted by name at the end. The user asked for this simpler way (DEC-006); it replaces SR-002.

## Read

1. `requirements-doc.md`: approved; criteria AC-004, AC-009 and AC-015 sharpened after round 1.
2. `design-spec.md` (SR-004): DS-001 and DS-003 changed after round 1; `solution-revision-record.md`, SR-004, says how each finding and note was handled.
3. `investigation-notes.md`: what was reproduced and what was only read.

## Please look hardest at

- DS-003: any way an old uninstaller could still run over the data, for per-user and all-users copies.
- The template facts IT-1 to IT-8, against `node_modules/.pnpm/app-builder-lib@25.1.8*/…/templates/nsis` in the main checkout.

## Known and accepted

- A person who runs an old uninstaller by hand can't be protected; the release text says so.
- Not proven yet: import into a folder with Chinese characters; an acceptance criterion on Windows.
- A few old program files and a dead taskbar pin can remain (DEC-004, DEC-006).
