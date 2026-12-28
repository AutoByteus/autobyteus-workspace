# Release request: stable v1.5.20

- Classification: `Release Requested`. Nothing to design or change; work already merged
- Task: `autobyteus-928`, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). Read it with `get_project_task`, with its later comments
- Requested by: the user, Ryan, 2026-12-23. The Task says he agreed to stable v1.5.20 after hearing the two extra checks below. His words there: "Then create a ticket and then delegate to the same agent which did the beta release. Yes, the same beta release 12." The Solution Designer tells him the release has started
- Kind and version: **stable, v1.5.20**, from the latest `personal`. Nothing is left out
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/stable-release-v1.5.20`, branch `finalize/stable-release-v1.5.20`, base `origin/personal` @ `d8efb41f67` (2026-12-23). Dependencies not installed; this folder not committed
- Guide: `RELEASE.md` in full

## Extra checks before the tag (the user's condition)

If one fails, or can't be run: **no tag**. Tell the user through the Solution Designer, and the Project Task Manager, what failed and what you propose. Only the user can waive one.

| ID | Check | What it has to show |
| --- | --- | --- |
| X-1 | Upgrade from v1.5.19 | An installation made and used with v1.5.19 starts on the release candidate with its data complete |
| X-2 | autobyteus-49 on macOS | An application's backend works in the packaged macOS app |

**X-1.** An isolated installation with test data, never the user's data. Facts: between v1.5.19 and the base exactly one app-data migration is new, `label-saved-keys` (autobyteus-779), and no database migration. It labels saved provider and search keys in the vault, takes over the Qwen address and the Vertex serving setting, and removes these two and the old Claude sign-in mode from the settings. So the old installation should hold at least: made-up keys for some providers, a search key, these three settings, and ordinary data: an agent run with messages, a team run, a Project with a Task, an application. Compare before and after; look at the migration's own report; start a second time as well. A run from before the upgrade should open and go on.

**X-2.** Merge `09d9278256` sends application-engine messages through a fourth pipe (fd 3). It ran on Linux only, and is in no tag. Run it from a packaged, unsigned local build of the candidate, not only from source: an application starts, its backend answers, an error in it is reported, it stops and starts again, and what it answers is not in AutoByteus's logs. The desktop app starts the server through Electron's own Node, which is what differs from the Linux run. Windows was not run either; name it under not tested.

## Limits

- The repository and the release notes are public. The Task names one known open item that must **not** be described in either; read it there. It doesn't hold this release.
- The user's running app, data, keys and accounts are not touched. One heavy run at a time, capped workers.
- v1.5.20 becomes "Latest", and Docker `:latest` moves: for the first time since v1.5.19 every user gets this, not only beta users.
- Curated notes cover everything since v1.5.19, not only the last ticket: collect them from the archived tickets' `release-notes.md`, with every "What you need to do". For X-2's ticket, the known gap about macOS goes once X-2 has passed.

## Coordination

- Tell the Project Task Manager the commit you will tag before you tag it.
- Nobody is asked to pause merges: the user allows a pause only himself. If `personal` moves, bring the candidate up to date and rerun by impact, as the guide says. If it moves so often that you can't finish, tell the Solution Designer, who asks the user.

## Expected result

`Delivery Completed` to the Solution Designer: tag, commit, published assets, Docker tags, what each check showed, what was not tested.
