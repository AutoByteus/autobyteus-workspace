# Release request: stable v1.5.21 (Project Task autobyteus-109)

- Classification: `Release Requested`. No change to the software; nothing to design.
- Project: `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`. Read the Task again with `get_project_task` before the tag; comments may be added.

## Request and approval

- The user, 2026-12-27, passed on by the Project Task Manager: "delegate the task to the engineering team, which does the latest beta release, just ask it to do a stable release as well." The Task states that this is his approval of a stable release.
- Requested by: `/project_task_manager`. This release comes first; autobyteus-108 is paused until it is published and is not part of it.

## What to release

- Kind and version: stable `v1.5.21`, from the latest `origin/personal`.
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-109-stable-v1.5.21`, branch `release/autobyteus-109-stable-v1.5.21`, created from `origin/personal` `0101ce414a`. Finalization target: `personal`.
- Checked here: beta.17 (`v1.5.21-beta.17`) is `ef92434347`; `origin/personal` is two commits past it, which change only the four ticket documents of `tickets/done/updated-team-instructions-87/`.

## What the Task asks

1. RELEASE.md in full for a stable release, with its checks run on the state that is tagged.
2. Before the tag, prove the direct upgrade from stable v1.5.20 data, with test data only.
3. Release notes cover everything since v1.5.20 (all of v1.5.21-beta.1 to beta.17). They start with "What you need to do", which includes the computer tools change and updating the Computer Engine, and say that the Computer Engine update is checked on Linux x86_64.
4. Publish, watch all workflows, check the assets and Docker `:latest`.

## Constraints

- No update of the user's apps or nodes without his word. Do not touch his running AutoByteus.
- The repository is public: no addresses, computer names or accounts in anything committed or published; nothing about private applications.
- A stable release check may be waived only by the user. If one fails or cannot run, do not tag; report it.

## Facts from the Task, not checked by me

- beta.17: 30 assets, four workflows green, release smoke 13/13 PASS including Claude, on a Mac. Whether any of it counts for the tagged state is decided by RELEASE.md.

## Useful for the notes

- Known limitation still true in v1.5.21: a continued conversation on Grok Build or Antigravity keeps the instructions it began with (autobyteus-108 is open, no change is merged).

## Expected result

- Done when: v1.5.21 is published as the latest stable, all workflows are green, the assets and Docker `:latest` are checked, records are merged and cleaned up.
- Return `Delivery Completed` to the Solution Designer with: the tag and its commit, each check with its result, and what was not checked.

## Route

- `Release Requested` -> `/delivery_engineer`
