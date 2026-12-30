# Release request: stable v1.5.22 (Project Task autobyteus-1046)

- Classification: `Release Requested`. No change to the software; nothing to design.
- Project: `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. Read the Task again with `get_project_task` before the tag; comments may be added.

## Request and approval

- The user, 2026-12-30, passed on by the Project Task Manager: "please simply release a stable version thanks" and "Can we release a stable version now ... Then tomorrow the people from China, they can already use it, right? They can already install it." He then answered yes to having this team release stable 1.5.22 now. This is his approval of the stable release; RELEASE.md's release decision needs no second question.
- Requested by: `/project_task_manager`.
- He wants the release, not a list of options. Ask him only if something really blocks it.

## What to release

- Kind and version: stable `v1.5.22`, from the latest `origin/personal`. No `v1.5.22` tag exists yet.
- Worktree: this one, branch `release/autobyteus-1046-stable-v1.5.22`, created from `origin/personal` `8121047481`. Finalization target: `personal`.
- `v1.5.22-beta.11` is `67b12d0f18`. The base is three commits past it, documents of autobyteus-878 only.
- Also on this branch: `tickets/done/autobyteus-878-china-downloads/follow-ups.md` with its Sent column filled in (moved here from the main checkout). It goes in with the release's documents.

## What the Task asks

1. RELEASE.md as written for a stable release, with its checks before the tag, on the state that is tagged. No steps beyond it.
2. Curated release notes, in words for users, covering everything since v1.5.21 (beta.1 to beta.11; 37 merges in `git log --merges --first-parent v1.5.21..origin/personal`). Among it: fast downloads in mainland China (878), agents ask the user for an action (1016), Windows and Docker installations update in place again (1037).
3. Publish and watch the four workflows. Check the assets, that v1.5.22 is "Latest" on GitHub, and Docker `:latest`.
4. The China server copies the release by itself, some hours later. Then run RELEASE.md's "Check the mirror" for `v1.5.22`. The Task is done only when every file is there.

## Points for the notes

- "What you need to do" keeps the line about versions before 1.5.14. It matters for the first time in a stable release: autobyteus-204 retired those migrations after v1.5.21 (`dc1bebabed`).
- Say whether going back to v1.5.21 is possible (RELEASE.md, Rollback). autobyteus-978 changes where applications keep their agents' memory; check that ticket's records.
- beta.11's notes say its Linux system comes from GitHub everywhere. That is not true of the stable release: in mainland China the Windows app may take it from the server there.
- The repository is public: no server address or login, no computer names or accounts.

## Known state, to report and not to add as steps

- Not proven, and he releases without it: the first start on a real Windows PC outside China (autobyteus-1044, FU-878-03). The report says so.
- Not proven either: the packaged Windows app taking its system from the China server, which first becomes possible with this release; the speed on a home connection in China.
- iOS failed for beta.11 (run 52795824785, six simulator UI tests) and passed for beta.10. He accepted the failure for the beta only. If it fails again, triage it as RELEASE.md says and report it plainly.
- The release smoke check can fail on Codex's own retry notice (FU-878-07).

## Constraints

- His own Windows PC is off limits until he releases it. No update of his apps or nodes without his word. Do not touch his running AutoByteus.
- A check of a stable release may be waived only by the user. If one fails or cannot run, do not tag; report it.
- No spending. Nothing outside mainland China may be made to use the China server; the mirror check's `HEAD` requests are the guide's own and are fine.
- Test and check runs never request `/rest/download/…` on `autobyteus.com`, and never send it a simulated visitor address.

## Expected result

- When v1.5.22 is published and checked, tell the Solution Designer at once with a short message (tag, commit, the four results), so the user hears it without waiting for the copy in China.
- `Delivery Completed` after the mirror check passes: the tag and its commit, each check and its result, the time the China server had every file, what was not checked, and that the records are merged and cleaned up.

## Route

- `Release Requested` -> `/delivery_engineer`
