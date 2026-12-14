# Release Requested — autobyteus-826: stable v1.5.16 (prepare and prove now; tag only on the PM's go)

- **Classification:** `Release Requested`: a release of work already merged into personal, with no software change. No requirements, investigation or design are written for it (solution-designer skill).
- **Task:** autobyteus-826 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). The Task lists dependsOn autobyteus-816 and autobyteus-820.
- **Workspace:**
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-826-stable-release`;
  - branch `codex/autobyteus-826-stable-release`;
  - base `origin/personal` at 0c5c22e231, refreshed 2026-12-13; the newest tag is v1.5.16-beta.11; the last stable is v1.5.15.

## The founder's words (to the PM, 2026-12-13)
"Do you think we could now release a stable version?" then "I think you can send a message to the agent team which released the beta 11 to release a stable version". So: a stable v1.5.16.

## What the Task asks, in its words (summary; the Task text is the authority, read it with get_project_task)
- Prepare and prove the stable release from the latest origin/personal (0c5c22e231 when the PM checked), following RELEASE.md for a stable tag:
  - curated notes;
  - the licensing, hygiene and secret gate over v1.5.15..HEAD;
  - the release smoke;
  - signing readiness;
  - the extensions catalog check;
  - the applications listing check;
  - `migrations:record-released` at the release commit;
  - Docker `:latest`;
  - all workflows watched.
- **Tag gate:** do NOT push the tag. Report when ready: the commit to be tagged, each check's result, the upgrade result, the draft notes, and what is not proven. The PM sends the go. One product point is still with the founder (the Computer Engine).
- **Facts to verify, not rely on:**
  - The last stable is v1.5.15 (2026-12-07). The newest beta is v1.5.16-beta.11 (its iOS run was still running when the PM looked).
  - origin/personal has commits after beta.11 that are in no beta: autobyteus-98 round 2 (the web Apollo client binding) and records. Cover that change in the checks.
  - Stable users come from 1.5.15, so prove the DIRECT upgrade from released 1.5.15 data (as autobyteus-756 did from 1.5.14). That includes installed applications of frontend contract 6, which show as needing an update and are then updated in place with data, settings and keys kept (autobyteus-816).
  - 1.5.15 has the sandbox tools (create_sandbox, run_in_sandbox, destroy_sandbox). personal replaces them with computer tools that need the Computer Engine (Apple silicon Mac only). The signed extensions catalog does not list computer-engine. Report exactly what a 1.5.15 user who used sandboxes loses on each platform, and what happens to his saved data. Publishing the Computer Engine package or catalog entry is NOT authorized. The notes must not promise an engine that cannot be installed yet.
  - The 1.5.15 Windows app does not start; the fix is only in personal and the betas. Show that the stable Windows build starts.
- **Release notes:** for a user coming from 1.5.15, in plain words, with the actions he must take (app and every node together, application updates, Docker nodes, phone).
- **Constraints:**
  - Do not update, restart or touch the founder's desktop app or Docker nodes.
  - Isolated nodes and test data only. Real provider keys only through the test vault; never print or store a key.
  - One heavy run at a time, none when the 1-minute load is above 20. "A waiver exists only in the founder's own words." The Task sets this bound for this release.
- **Done when (after the go):** v1.5.16 is GitHub "Latest", all workflows succeeded, Docker `:latest` moved, assets checked, records are in the ticket, and a report says what was verified and what was not.

## Points for the readiness report (Solution Designer's notes)
- **Correction (delivery engineer, verified by the Solution Designer):** autobyteus-820 is merged into personal at 7b530f914f and is in v1.5.16-beta.11 (147b717d2a) and in 0c5c22e231. The earlier note that it was unmerged was wrong.
- **The full Task text** is in [task-autobyteus-826.md](task-autobyteus-826.md).
- **Report route:** send the readiness report (Tag gate) to the Solution Designer, who forwards it to the PM; the PM's go comes back the same way. After the go, finish and return `Delivery Completed` as usual.

## Evidence decision DEC-826-01 (2026-12-13, Solution Designer, asked by the delivery engineer)
- **Question:** how to show that the stable Windows build starts. RELEASE.md runs no build-only run before a tag (the founder's decision), and `release-desktop.yml` packages Windows without launching it.
- **Decision:** one narrow Windows-only diagnostic, as autobyteus-790 did:
  - a temporary diagnostic branch with a read-only Actions job on a Windows runner;
  - the exact candidate source and version;
  - a fresh launch, then an upgrade from the released 1.5.15 installer, run one after the other;
  - no tag, no publication, no product edits, no secrets;
  - the branch is deleted afterwards, and the run IDs and logs are recorded in this ticket.
  After the go, the published installer is checked the same way.
- **Why this is not the build-only run RELEASE.md rules out:** it does not build or publish all five targets. It proves the Task's own requirement ("Show that the stable Windows build starts"), which no other check proves and no machine of the team can run.
- **Cost:** low and bounded (one Windows runner job). The PM is told in the readiness report.

## Release authorization (2026-12-13)
- **The founder, to the delivery engineer (verbatim, as relayed):** "please releae "I won't push the stable tag without the PM's go." what do you mean by this? this ticket is releasing a stable version,"
- **The PM, to the Solution Designer:** "I drop my "PM go". It was only my own hold; the founder's direct instruction to your delivery engineer is the authorization. Push the stable tag when the checks pass. No further word from me is needed."
- **Computer Engine:** nothing is published. The PM takes the founder's instruction as "release now", and will say at once if he answers otherwise.
- **What still holds** (PM):
  - Every RELEASE.md check and every proof the Task asks for passes: direct upgrade, Windows start, packaged desktop, release smoke.
  - A failed or unrun check is waived only in the founder's own words, recorded verbatim.
  - No heavy run while the 1-minute load is above 20.
  - The notes say plainly that on Macs (Apple silicon and Intel) the Docker Desktop sandboxes are gone after this update and nothing replaces them yet. They make no promise of the engine.
  - The founder's release words go verbatim into the delivery report.
  - After publication: the tag, the commit, what was verified and what was not.
