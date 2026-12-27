# Release request: next beta after v1.5.21 (Project Task autobyteus-988)

- Classification: `Release Requested`. No change to the software; nothing to design.
- Project: `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. Read the Task again with `get_project_task` before the tag; comments may be added.

## Request and approval

- The user, 2026-12-27, passed on by the Project Task Manager: "can you please ask the account switching team to release a new beta version? Yeah, ask the same team."
- Requested by: `/project_task_manager`.

## What to release

- Kind and version: beta. `release_versions.py next-beta` prints `v1.5.22-beta.1` today; take the number again at the tag.
- From the latest `origin/personal`. Checked at `b1339d12ed`: since `v1.5.21` it holds two merges, autobyteus-979 (`ac4d0a881c`) and autobyteus-204 (`dc1bebabed`), and records. Check again before the tag; the Project Task Manager asked the other teams to hold their merges.
- Worktree: this request's release worktree, branch `release/autobyteus-988-beta`, base `origin/personal` `b1339d12ed`. Finalization target: `personal`.

## Done already

- QR-003 of autobyteus-979: the providers' terms were read again. No page forbids the feature by name, and nothing changed, so the tag isn't held back. Result and quotes: `evidence/terms-before-release.md`. The delivery report repeats the result, including that no page approves a switch at a usage limit by name.

## What the Task asks

1. RELEASE.md in full for a beta, with its checks run on the state that is tagged.
2. Notes that cover 979 and 204: texts in `tickets/done/account-usage-switching-979/release-notes.md` and `tickets/done/autobyteus-204-retire-old-migrations/release-notes.md`. The line on versions before 1.5.14 stands under "What you need to do".
3. Watch all workflows, check the assets and the Docker image, and bring the user's main checkout up to date.

## Constraints

- Beta only, no stable. No update of the user's app or nodes without his word. Don't touch his running AutoByteus or his accounts.
- The repository is public: no addresses, computer names or accounts in anything committed or published.
- A release check may be waived only by the user. If one fails or can't run, don't tag; report it.

## Not tested so far, from the tickets

- 204: an upgrade of the packaged desktop app, and data that was in use for a long time.
- 979: a switch of real accounts through an agent; Windows, Linux, Intel Macs.

## Expected result

- Done when: the beta is published and verified, and the delivery report says what was checked, what was not, and what the terms said.
- Return `Delivery Completed` to the Solution Designer with the tag and its commit, each check with its result, and what was not checked.

## Route

- `Release Requested` -> `/delivery_engineer`
