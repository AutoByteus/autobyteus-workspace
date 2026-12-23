# Requirements: show the Claude account's email

## Document Status

- Status: `Approved`; revision SR-002
- Task: `autobyteus-923`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the user, Ryan
- Requirements owner and approval: Solution Designer, 2026-12-23, within the Task's direction ("If it is ours to fix, the email is shown on the desktop and the phone"); the user is told the same day
- Behavior-defining supplements: none; no text or screen changes

## Problem And Desired Outcome

The user's Accounts screen shows "Email unknown" for Claude, although he is signed in and Claude knows his email. When the node's settings hold an Anthropic API key, the node's sign-in check hands that key to Claude. Claude then reports on the key, not on his sign-in, and a key has no email. His agents don't use the key: it is taken away before they start. The check must report the sign-in his agents use.

## Use Cases

| ID | Status | Who and why | Outcome |
| --- | --- | --- | --- |
| UC-001 | Broken | A user signed in to Claude, whose node also has an Anthropic key among its settings, opens Accounts on the phone or Agent Runtimes on the desktop to see which account he works on. Happened: the user's screenshot, 2026-12-23 | The email is shown |
| UC-002 | Broken, same cause | The same user's Claude sign-in has ended, or he never signed in; he looks why his Claude agents don't start | "Signed out", not "signed in" because of a key that no agent uses |

Reality check: one person, one step, nothing timed; it was reported.

## Scope Guardrail

- In scope: the environment of Claude's sign-in check.
- Out of scope: what happens to the key in the user's settings (it is neither read, moved nor removed); the other providers; texts.
- Preserved: a node that calls Claude through a relay; a login token in the environment (`CLAUDE_CODE_OAUTH_TOKEN`), which agents do use, still counts as signed in, and Claude gives no email for it; added accounts, whose environment already drops every key; no running agent is stopped when the email is learned.
- Prerequisites: none.

## Requirements And Acceptance Criteria

| ID | Requirement | Use case |
| --- | --- | --- |
| REQ-001 | Claude's sign-in check asks about the sign-in Claude's agents use, whatever API key the node's environment holds | UC-001, UC-002 |

| ID | Requirement | Criterion | Verified by |
| --- | --- | --- | --- |
| AC-001 | REQ-001 | With an API key in the node's environment and a Claude sign-in, the account's email and organization are shown, on the phone and on the desktop | Automated |
| AC-002 | REQ-001 | With an API key and no Claude sign-in, the account is signed out | Automated |
| AC-003 | REQ-001 | Without a key, and with a login token, the result is as before | Automated |

- Data continuity: nothing stored changes shape; the email is added to the accounts file at the next check, as for the others.
- Security: no key or email in a log, a test, or this public repository.

## Decisions

| ID | Decision | Decided by |
| --- | --- | --- |
| DEC-001 | After the merge into `personal`, a new **beta** version is released with this fix, by the project's release guide. No stable release. This replaces the Task's "No release" | The user, 2026-12-23: "for this ticket, I think we need to release a new beta version … Can you please write in the requirements?" |
