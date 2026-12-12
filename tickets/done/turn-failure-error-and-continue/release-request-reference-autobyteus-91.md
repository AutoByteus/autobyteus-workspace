# Reference: the beta release request of autobyteus-91 (v1.5.16-beta.4)

Copied on 2026-12-11 from the release worktree's handoff before it was removed. v1.5.16-beta.4 was published by another team from origin/personal (tag 0444abdec0), without 83, and autobyteus-91 is closed. Kept for the next beta (v1.5.16-beta.5, with 83), which the Project Task Manager will give as a new Task when the founder asks. Its constraints 3-6 (no waiver carries over, no touching running nodes, done-when, reporting) are the user's standing direction for a beta.


- Classification: `Release Requested` (work already merged; no change to the software)
- Project Task: `autobyteus-91` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`); read it with `get_project_task` for its comments
- Requested by: the user (Ryan), 2026-12-10, through `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`). His words: "continue and let's release a new beta. Ask the software engineering agent team to release a new beta." He wants it with this team (the one that delivered autobyteus-88).
- Release kind: **beta**; version: the next free beta, `v1.5.16-beta.4` (tags present: up to `v1.5.16-beta.3`; checked 2026-12-10 after `git fetch --tags`)
- What to include: `origin/personal` at `526161cb80` as it is. Content since `v1.5.16-beta.3`: autobyteus-88 (merge `5bb7744f82`; JSON text for list/object tool arguments, plain refusals) and the Application SDK 0.1.4 version commit `529194a63f` (merged `ff74d9becc`, already on npm, minimum AutoByteus 1.5.16-beta.3), plus records-only commits.
- What to leave out: autobyteus-83 (`codex/turn-failure-error-and-continue`, unmerged; it must stay unmerged). Merge nothing else into `personal` during the release.
- Worktree: `/home/autobyteus/workspace/.codex/worktrees/release-v1.5.16-beta.4`, branch `codex/release-v1.5.16-beta.4` (local, `pushRemote no_push`), at base `526161cb80` = `origin/personal` (fetched 2026-12-10).

## Fact checked for the pre-tag message (Solution Designer, 2026-12-10)

Since `v1.5.16-beta.3`, the only changes under `autobyteus-application-backend-sdk`, `-frontend-sdk`, `-sdk-contracts` and `-devkit` come from `529194a63f` (SDK 0.1.4, already published); `git diff --name-only 529194a63f 526161cb80` over those folders is empty. autobyteus-88 changed only `autobyteus-ts`, `autobyteus-server-ts` and docs. So the beta alone appears complete: no SDK, devkit or application release is due. Verify as RELEASE.md requires.

## The Task's direction and constraints (from the Task and the PTM, 12:45Z)

1. Before tagging, tell `/project_task_manager` in one message whether anything else must ship with the beta (SDK/devkit version, application release) or the beta alone is complete; anything else needs the user's yes first.
2. The hold on the tag is lifted (the Mac-side PM has no release in flight and nothing about to merge). Tag when RELEASE.md's pre-tag checks pass.
3. No waiver carries over: run every smoke row, Codex and Grok included. If a row fails only on a usage limit or a login, report which to the Solution Designer, who asks the user before any waiver.
4. Do not update, restart or touch node 8001 or any running node, or the user's data; use your own test nodes. The node update is the Mac-side PM's, after the PTM says the beta is published.
5. Done when: the tag is pushed from `origin/personal`, every release workflow (Desktop, iOS, Android, Server Docker) succeeded or a failure is reported with its cause, the release is a published pre-release with its assets and the Server Docker image, the release report is archived as the repository does for betas, worktrees and branches are cleaned up, and follow-ups are recorded.
6. Report the tag, commit and release URL. The PTM is told "released" only when all workflows are green, because the node update follows that. Send that result to the Solution Designer (Delivery Completed), who verifies it and reports to the PTM.

## References

- `RELEASE.md` (repository root): the process
- Previous beta of this line: `tickets/done/application-runs-delete-and-status-80/release-deployment-report.md` (v1.5.16-beta.2)
- autobyteus-88's archived release notes, for the next stable: `tickets/done/tool-array-argument-json-text/release-notes.md`
