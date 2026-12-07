# Handoff — Release Requested: beta v1.5.15-beta.13 (autobyteus-748, 2026-12-07)

- **Request:** Task autobyteus-748 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`) from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`).
  - **The founder's word, 2026-12-07, to the PM:** "yes release beta 13".
  - It covers this beta only: no stable, no App Store submission, no website or SDK release.
- **Base:** `origin/personal` @ `1e6a528034` (fetched 2026-12-07); the last tag is `v1.5.15-beta.12`. Merges since:
  - `ce30e78714` (autobyteus-60: the compaction card sits where the compaction happened);
  - `93d880eefb` (autobyteus-55: an application's setup stays usable when its default cannot run; it touches `autobyteus-application-sdk-contracts/src/execution-resources.ts`);
  - `e2cc98a40a` (the RELEASE.md wording from beta.12).
  - No change under `autobyteus-server-ts/src/app-data-migrations` (`git diff --stat v1.5.15-beta.12..origin/personal`), so no new migration is expected.
  - Re-check on a fresh fetch when you cut. Take whatever is merged then; tell me (and the PM) if something large or unexpected arrived.
- **Workspace:** `/Users/normy/autobyteus_org/autobyteus-worktrees/release-beta13-20261207`, branch `task/release-beta13-20261207` (this handoff only). Per RELEASE.md, create `finalize/<name>` from `origin/personal` for the release commit.

## Do (the Task, condensed; the Task text is the authority)

- **Pre-tag checks:** follow RELEASE.md as for beta.12, with every pre-tag check on the merged state:
  - the live-CLI release smoke under `env -i`;
  - the Secret Gate over `v1.5.15-beta.12..HEAD`.
- **Release:** the release script, the tag, the four workflows (all green), verification, and the record committed. Latest (stable) stays unchanged.
- **The founder's checkout:** fast-forward it, with his uncommitted work unchanged.
- **Release notes:**
  - a plain "What you need to do": if nothing is needed, say so; keep the nodes on the same version as the app;
  - the two fixes, in user words;
  - known gaps:
    - the phone Files screen can show "Folder contents could not be loaded" for a folder tapped right after it opens (not fixed);
    - one known red test (PN-08) stays;
    - the iOS demo still cannot open a Team, Org or member. The iOS build of this tag is for TestFlight only; never submit it.
  - No internal ticket numbers in the notes.
- **SDK check:**
  - say whether anything published separately (`application-sdk-v*`) must follow for the app to work, because autobyteus-55 changed the contracts package;
  - say whether the packed-SDK check passes;
  - do NOT release the SDK: ask the PM.
- **Nodes:**
  - after the release, update 8003 (`autobyteus-server-2`) and 50433 (`autobyteus-server-1`) as for beta.12 (backup, an idle check read-only, update, status, log);
  - for 8001 (`autobyteus-server-0`), ask the PM for a quiet window BEFORE you touch it, wait for its go, and check read-only right before;
  - the founder's desktop updates itself.
- **Done looks like:**
  - v1.5.15-beta.13 published, four workflows green, Latest unchanged;
  - the nodes updated (8001 in the PM's window);
  - the record folder;
  - no worktree, branch or temp left;
  - the final report naming the commit, tag, run ids and node versions.

- **Route:** `Release Requested` → `/delivery_engineer`, 2026-12-07. Expected back: `Delivery Completed`. The Solution Designer verifies it and returns the short final report to the PM.
