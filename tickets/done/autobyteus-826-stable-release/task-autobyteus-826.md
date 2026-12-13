# autobyteus-826, the Project Task — public copy (read with get_project_task on 2026-12-13 by the Solution Designer)

- Project: project_a1377344-25db-482a-97cc-ecfdb0fb495a
- Task: autobyteus-826, "Release stable v1.5.16 from the latest personal: prepare and check now, tag only on the PM's go"
- Status: IN_PROGRESS. dependsOn: autobyteus-816, autobyteus-820. Comments: none. Context files: none.
- Assigned by `/project_task_manager` (run project_task_manager_7c8dce0c4a8b44f88e776a83809dee03) to software_engineering_team_41980bee2b2b4f28b205ad68892dba6d.
- The Task has no separate acceptance section; its "Tag gate", "Constraints" and "Done when" are the acceptance.

## Description (private editorial instructions omitted)

## The founder's words (2026-12-13, to the PM)
"Do you think we could now release a stable version?" then: "I think you can send a message to the agent team which released the beta 11 to release a stable version". So: stable v1.5.16, by your team (you cut v1.5.16-beta.11).

## What to do now
Prepare and prove the stable release from the latest origin/personal (0c5c22e231 when I checked), following RELEASE.md for a stable tag: curated notes, licensing / hygiene / secret gate over v1.5.15..HEAD, release smoke, signing readiness, extensions catalog check, applications listing check, migrations:record-released at the release commit, Docker :latest, all workflows watched.

## Tag gate (important)
Do NOT push the tag yet. Report to me when everything is ready: the commit to be tagged, each check's result, the upgrade result, the draft notes and what is not proven. I send the go. One product point is still with the founder (the Computer Engine, below).

## Facts I checked (verify them, do not rely on them)
- Last stable: v1.5.15 (2026-12-07). Newest beta: v1.5.16-beta.11 (2026-12-13 10:06Z; its iOS run was still in progress when I looked).
- origin/personal has commits after beta.11 that are in NO beta: autobyteus-98 round 2 (web Apollo client binding) and records. Cover that change in your checks.
- Stable users come from 1.5.15, not from the betas. Prove the DIRECT upgrade from released 1.5.15 data (as autobyteus-756 did from 1.5.14), including installed applications of frontend contract 6 (shown as needing an update, then updated in place with data, settings and keys kept: autobyteus-816).
- 1.5.15 has the sandbox tools (create_sandbox, run_in_sandbox, destroy_sandbox). personal replaces them with computer tools that need the Computer Engine (Apple silicon Mac only). The signed extensions catalog does NOT list computer-engine today (it lists voice-input, private-network-tailscale, private-network-own-vpn). So after this update a stable user cannot use computers until the engine is published. Tell me exactly what a 1.5.15 user who used sandboxes loses on each platform and what happens to his saved data. Publishing the Computer Engine package or catalog entry is NOT authorized. The notes must not promise an engine that cannot be installed yet.
- The 1.5.15 Windows app does not start; the fix is only in personal and the betas. Show that the stable Windows build starts.

## Release notes
Write them for a user coming from 1.5.15, in plain words, with the actions he must take (app and every node together, application updates, Docker nodes, phone).

## Constraints
Do not update, restart or touch the founder's desktop app or Docker nodes. Isolated nodes and test data only; real provider keys only through the test vault; never print or store a key. One heavy run at a time, none when the 1-minute load is above 20. A waiver exists only in the founder's own words.

## Done when
After my go: v1.5.16 is GitHub "Latest", all workflows succeeded, Docker :latest moved, assets checked, records in the ticket, and you report to me what was verified and what was not.
