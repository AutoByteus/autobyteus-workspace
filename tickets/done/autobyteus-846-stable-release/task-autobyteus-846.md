# autobyteus-846, the Project Task verbatim (read with get_project_task on 2026-12-15 by the Solution Designer)

- Project: project_a1377344-25db-482a-97cc-ecfdb0fb495a
- Task: autobyteus-846, "Release stable v1.5.17 from the latest personal (founder ordered the release)"
- Status: IN_PROGRESS. Assigned by `/project_task_manager` (run project_task_manager_7c8dce0c4a8b44f88e776a83809dee03) to software_engineering_team_41980bee2b2b4f28b205ad68892dba6d.
- Comment (PM): "Dispatched 2026-12-15 on the founder's word: "do you think we can release a stable version now? i think its worth it to release a stable version right? send to the last team which did the release, the earlier team which you sent to". PM reading: the team that cut stable v1.5.16 (826) … Other candidate he may have meant: the team that cut the newest beta I sent (344, beta.5); I told him which one I chose."

## Description (verbatim)

## The founder's words (2026-12-15, to the PM)
"do you think we can release a stable version now? i think its worth it to release a stable version right? send to the last team which did the release, the earlier team which you sent to"
My reading: release the next stable now, by the team that cut the last stable (v1.5.16, autobyteus-826). That is the release order; there is no "PM go". You tag when the RELEASE.md checks and the proofs below pass. If a check fails, or a point below needs a decision of his, stop and tell me (and your SD); a question or a "why not" from him is NOT a go for any step outside this Task.

## Facts I checked (verify them, do not rely on them)
- Last stable: v1.5.16 (tag 6bcf695aef, 2026-12-13). Betas since: v1.5.17-beta.1 to beta.6 (beta.6 at 2026-12-15 03:16Z). origin/personal head 243af4955b when I looked: 827 commits and about 34 first-parent merges since v1.5.16 (`git log v1.5.16..origin/personal --first-parent --merges`).
- In NO beta yet (merged after beta.6): autobyteus-27 Computer Engine on Linux x64 hosts (merge a7a92da758) and autobyteus-98 Round 14 tests (2d1a4a90d3). Cover them. For the Linux slice I checked only that it does not touch the Mac side; its server tests were not run by me and the real Mac VM run is still owed (autobyteus-801).
- From my records, not re-verified, and in betas only so far: AutoByteus on Windows runs in its own WSL Linux (autobyteus-792/840, beta.2 to .4); every Docker image node has the five agent runtimes (autobyteus-344, beta.5); Application SDK 0.4.2 with minimum AutoByteus 1.5.17-beta.1 (Lead Radar 1.2.x, Proofline 0.3.x); the Anthropic thinking-block fix (beta.6); many internal module and test changes.

## Prove and tell me, in plain words (also in the notes where a user needs it)
1. Direct upgrade from RELEASED 1.5.16 (stable users come from 1.5.16, not from the betas), on isolated data, including installed applications (Lead Radar, Proofline): what the user sees, and what happens to his data, settings and keys.
2. Windows, for a user on stable 1.5.16: what he sees after the update and what happens to his existing Windows data (the follow-up "import native-Windows data", FU-792-02, is NOT built: confirm and say so). Before the first stable with the Windows Linux, recheck FU-840-02 (WSL mirrored networking: a connect to a closed 127.0.0.1 port waits about 2 minutes, microsoft/WSL#10855) on the newest WSL; if it is still there, report to me, the mitigation is the founder's decision. Use the isolated Windows runner as before; nothing on his Windows PC without his word for that action.
3. Docker nodes: what an existing node on an older image sees on update. Do not raise the image's system level (autobyteus-server-ts/docker/system-level.json) in this release: a Windows node cannot move to a newer image yet (autobyteus-845, FU-001).
4. Computer Engine: the package and the catalog entry are NOT published (autobyteus-801 is open) and publishing is NOT authorized. The notes must not promise an engine that cannot be installed; say exactly what a Mac or Linux user gets today.
5. Codex smoke and any other waiver: a waiver exists only in the founder's own words, written verbatim in the report. If the smoke cannot run, tell me; I ask him.
6. Do not mention autobyteus-782 or anything about it in public text.

## Release notes
For a user coming from 1.5.16, in plain words, start with "What you need to do" (app and every node together, application updates, Docker nodes, phone, Windows).

## Constraints
RELEASE.md in full (curated notes, licensing / hygiene / secret gate over v1.5.16..HEAD, release smoke, signing readiness, extensions catalog check, applications listing check, migrations:record-released at the release commit, Docker :latest, all workflows watched). Do not update, restart or touch the founder's desktop app, his Docker nodes or his installed apps. Isolated nodes and test data only; real provider keys only through the test vault (AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault); never print or store a key. One heavy run at a time, none when the 1-minute load is above 20. Cut from the LATEST origin/personal at tag time, and say in your report what else rode along since the last check.

## Done when
v1.5.17 is GitHub "Latest" (not a pre-release), all workflows succeeded, Docker :latest moved, assets and the website downloads checked, records on personal, nothing left behind (worktrees, branches, /tmp, processes, containers, images), and you report to me what was verified and what was not.
