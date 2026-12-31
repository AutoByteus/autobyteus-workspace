# Handoff: autobyteus-1049, architecture review

- Result: `Architecture Design Complete`; task size `Medium`, architectural risk `High`
- Task: autobyteus-1049, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. The user wants it solved immediately. No release without his word.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1049-windows-app-folder`, branch `codex/autobyteus-1049-windows-app-folder`, base and target `origin/personal` (f942368f1d)
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1049-windows-app-folder/tickets/in-progress/autobyteus-1049-windows-app-folder`

## What it is about

An app installed in `X:\AutoByteus` shares that folder with the person's data. Every update and uninstall then deletes the data. This is reproduced on Windows with the published 1.5.21 and 1.5.22 (`evidence/control/`).

The design puts the program into `App` inside the chosen folder and the data beside it. The new installer moves an old copy into `App` once, before the old uninstaller could run.

## Read

1. `requirements-doc.md`: approved within the direction (SR-001).
2. `design-spec.md` (SR-002): DS-003 is the critical part, with the order of its steps and what a power cut after each one leaves.
3. `investigation-notes.md`: what was reproduced and what was only read.

## Please look hardest at

- DS-003: every order in which the data could still be touched, for per-user and all-users copies.
- DS-004: the installer starting itself as an update.
- The template facts IT-1 to IT-8, against `node_modules/.pnpm/app-builder-lib@25.1.8*/…/templates/nsis` in the main checkout.

## Known and accepted

- A person who runs an old uninstaller by hand can't be protected; the release text says so.
- Not proven yet: import into a folder with Chinese characters, and the pin repair. Both are acceptance criteria on Windows.
- autobyteus-843 is paused. Its reviewed protection (DS-005) is the source of the steps reused here.
