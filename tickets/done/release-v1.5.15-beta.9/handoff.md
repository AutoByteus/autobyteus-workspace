# Handoff — release-v1.5.15-beta.9 (Task autobyteus-730): Release Requested

## The request

- **Who:** the founder, 2026-12-04, in his own words: "can we release a new beta". He asked for it himself; the PM had been asking him for the beta.9 go for a day.
- **Passed on by:** `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) as Task autobyteus-730, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- **Read the Task in full** with `get_project_task`. Its steps 1–7 are the plan.
- **Kind:** beta pre-release **`v1.5.15-beta.9`**. Latest stays v1.5.14.
- **What the go does NOT cover:**
  - a stable release;
  - any waiver of a smoke scenario or check. If one cannot run or fails, STOP and tell the PM which and why;
  - the `application-sdk-v*` npm tag and any applications-listing release (the Applications project's own releases: do not push or run them);
  - Docker against the real daemon;
  - the founder's vault, data, app or nodes. The PM updates his nodes after the release, with his word.

## Workspace

- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.9`.
- **Branch:** `codex/release-v1.5.15-beta.9`.
- **Created at:** origin/personal `1fd5d418833dafe5e1fa28c57ba7573cfec3bdbc` (fetched 2026-12-04, "docs(small-reds-725-round-d): …").
- **Base rule (the PM, on top of the Task):**
  - The freeze is announced, but the Linux PTM's node was unreachable when told.
  - Fetch and record the head at the start. Re-check that `origin/personal` is still that hash right before tagging. If it moved, stop and tell the PM.
- Ticket folder: `tickets/in-progress/release-v1.5.15-beta.9/` (this file).
- Beta.8's record (the same procedure): `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.8-autobyteus-719-20261203/`.

## What the beta carries

`git log --first-parent v1.5.15-beta.8..1fd5d41883` lists 39 commits. It matches the Task's scope:
- 688 Part B; 695; 718; 710; runtime-switch-delegated-restore;
- 19; 22; 45; 46; 54; 39 Round B (application-configuration-follow-ups);
- 706; 725 A, B, C (test-only) and D6.

721 round 1 (`59294f2dde`, `218a3f119c`) is included: it is an ancestor, though not on the first-parent line, because 45's merge brought it in.

Not included: everything the Task lists as held. Merge nothing.

## Points for the notes and checks (from the Task)

- **688 Part B removes three GraphQL queries, so app and node must be on the same version.**
  - "What you need to do": update every node together with the app.
  - Docker: the exact update command from the current `autobyteus-docker` help.
  - A node that cannot update yet: stay on beta.8 with the beta.8 app.
  - Check a real beta.9 app + node pair in the smoke if RELEASE.md's smoke does not already.
- **Docker note:** check whether beta.8's "nodes are recreated once at their next upgrade" still holds.
- **Known problems:** say honestly in one line that in a Team's Settings the red stop icon stops the whole Team and sits next to the member's name, and that on an Antigravity Team a member's Stop can turn the Team's dot grey. Leave out internal ticket numbers and anything about other nodes (the PM's rule for notes).
- **Signing readiness:** 721 round 1 made the gate check the commit to tag against `reviewedSigningCode` (latest `7ad305aeb0`). A witness may be any reviewed version; at 721's merge it was v1.5.15-beta.8, run 47051619179. Follow the gate as merged and report the code-to-tag version and the witness it prints. If the gate refuses because a signing file changed since 721, stop and tell the PM: that is the gate working, not a waiver case.
- **Windows checks:** both can now be started by hand, e.g. `gh workflow run docker-launcher-windows.yml --ref <release branch>` (721).
- **Rule files:**
  - Follow RELEASE.md as merged. Report which of its new sections you applied: the "Application SDK packages (npm)" and "AutoByteus applications listing" sections are not run. Say whether "Applications listing check" is a pre-tag check for a desktop beta, and how you handled it.
  - Edit no rule file. RELEASE.md still says 23 assets; beta.8 had 27. 721 round 2, which corrects the count, is held.
  - The PM's list: `/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_997d3c86-6ce4-4f6a-a268-c87d49ed187d/context/ctx_ae504ee9b8a7__rule-file-changes-since-beta8.md`.

## Communication with the PM (the Task and the PM's message)

- Tell the PM when the heavy smoke starts and when it ends: other teams pause heavy runs.
- Do not message the Applications PTM; the PM tells it when the release is done.
- Send one result at the end, after every background watch has stopped: `Delivery Completed` to the Solution Designer, as for beta.8.

## Status

- `Release Requested`, handed to `/delivery_engineer` on 2026-12-04.
- **Done 2026-12-04:** v1.5.15-beta.9 tagged on `ad7263b654` (partial pre-release, Server Docker failed, ours); fix merged `c4552efb5b`; **v1.5.15-beta.10 released on `9ffd975a3b`** and verified. See `release-deployment-report.md`, `delivery-revision-record.md`, `follow-ups.md`.
