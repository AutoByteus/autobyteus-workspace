# Handoff Summary: autobyteus-959

After an account switch or a new sign-in, agents that were working, or had stopped at the usage limit, continue by themselves.

- Size / risk / route: Medium / High / independent reviews (design review, source review, API/E2E, test-code review)
- Delivery base: `origin/personal` at `402992cdf6`, merged into the ticket branch as `bd830ed263` (no conflicts)
- Finalized: merged into `personal` on `origin` as `86f6cdb73d`; ticket worktree and branches removed
- Release: none. The user has not asked for one; a release is available

## What changes for the user

- After a Switch or a new sign-in, an agent that was working (in a turn, or waiting for a background task it started) continues on the account in use, told once by an "Account change" notice. This holds for single agents, Team and Org members and delegated runs.
- An agent that had stopped at the old account's usage limit continues too, also after a restart of the app in between.
- Idle agents are not woken. An agent the person stopped stays stopped. Applications' agents are left to their application.
- The texts at the switch say so, on desktop and phone, in English and Chinese.
- Update restarts behave as before.

## What to tell the user

1. How each vendor treats a second real account can only be seen at his own next switch. All tests used invented accounts, the real vendor programs with a scripted model, and stand-ins.
2. A Team or Org he stopped with an earlier version has no Stop note, so its agent at the usage limit could be continued once the Team or Org is used again.
3. A desktop app older than the node it is connected to can no longer switch accounts on that node (the switch answer lost one field, a design decision). Update a remote or Docker node and the desktop app together. Read from the code and the design, not run. Phones are not affected.

## Verification

Verified from the evidence; no check by the user was needed. Details and the post-merge rerun: `release-deployment-report.md`.

## Follow-ups (`follow-ups.md`)

| ID | State |
| --- | --- |
| FU-002 Team member's live platform notice reads "Platform notice" | Not urgent; not sent yet, for the ticket's exit |
| FU-003 An update restart does not continue an Org's agents | Not urgent; not sent yet, for the ticket's exit |
| FU-004 Conversation-order check is red on the base | Already recorded as autobyteus-953 FU-004 |
| FU-005 Native-input-history harness cannot load | Already recorded as autobyteus-823 FU-001 |
| FU-006 `SECRET_VAULT_LOCKED` in one long server test run | Not urgent; not sent yet, for the ticket's exit |
| FU-007 A gated background-step test is red on the base | Urgent; sent to `/project_task_manager`, 2026-12-26 |
| FU-008 Phone probe teardown makes a passing run report Fail | Urgent; sent to `/project_task_manager`, 2026-12-26 |

## Commit IDs

Delivery rewrote the 29 unpushed ticket commits before the first push, to remove a personal address and the computer's name. Messages, dates and files are unchanged except the host values in one evidence log. The ticket's reports cite the old IDs; `evidence/DEL-commit-id-map.txt` gives each pushed commit.
