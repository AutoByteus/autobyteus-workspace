# Handoff: autobyteus-902, switch provider accounts from the phone

- Classification: `Architecture Design Complete`; size `Medium`, architectural risk `High`; revision SR-010 (round 2: the difference to SR-009 is listed in `solution-revision-record.md`, SR-010)
- Route: independent architecture review. The user counts its Pass as his design approval.
- Task: `autobyteus-902`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; asked by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-account-switch-902`, branch `codex/phone-account-switch-902`, at `origin/personal` @ `e19bc82c07`. Only the ticket folder is new, not committed. Dependencies are not installed there.
- Finalization target: `personal` on `origin`; a beta release after delivery (DEC-004), no stable release
- Ticket folder: `tickets/in-progress/phone-account-switch-902/`

## Read

1. `requirements-doc.md` (approved), 2. `design-spec.md`, 3. the final UI: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/phone-account-switch-902/ui-ux-spec.md` @ `e4da8253`, 4. `investigation-notes.md`, `solution-revision-record.md` as needed.

## Where a second look helps most

- The settle rule for a lost answer (design-spec, Bounded Local spine) with its prototype `evidence/design/settle-rule-prototype.mjs`
- The new contract field `accountChangeInProgress`, and the key looked up only on request
- The boundary between `useMobileAccounts`, the shell and the session store

## Standing constraints

- The app never reads, moves, prints or logs credentials; no sign-in, sign-out or account change on the user's real accounts without him. No automatic switching.
- Gaps that were on the base before are follow-ups (FU-902-01), not findings of this ticket.
- One heavy test run at a time, with capped workers.
- Nothing committed names another product or says that something was copied.
- Model settings the user chose: designer and reviewers Opus High; implementation, API/E2E and delivery Sonnet XHigh.
