# Release report: stable v1.5.22 (autobyteus-1046)

## Release / Publication / Deployment Scope

`Release Requested`: publish stable v1.5.22 from the latest `personal`. No software change. Docs sync, handoff
summary and verification from a validated package do not apply; the release guide's checks are the verification.

## Project Release Guide

- Guide: `RELEASE.md` at c660b66e87.
- Deviation: the pre-tag checks, including the release smoke check, ran on `4af47f6a83`, before the release
  commit. The commits after it add only this ticket's documents, the version number and the curated notes.
  Licensing, hygiene and the Secret Gate were run again on the release commit.
- Proposed guide fix (not made; the user's or project's call): "Download mirror" says one release takes about 1.3
  to 4.5 hours to copy. This one took 12 minutes, so the range starts much lower.

## Verification

| Check | Result | Where |
| --- | --- | --- |
| Release smoke check, five runtimes | PASS, exit 0, 15/15 rows, no waiver | `evidence/pretag-checks.txt` |
| Separate signed-in Grok 2.x turn (2.0.31) | PASS | `evidence/pretag-checks.txt` |
| Grok plan headroom before and after | PASS; on-demand use did not increase | verdict only |
| Licensing, artifact hygiene, Secret Gate (`v1.5.21..HEAD`, also on the release commit) | PASS | `evidence/pretag-checks.txt` |
| Extensions catalog | PASS | `evidence/pretag-checks.txt` |
| Applications listing | PASS | `evidence/pretag-checks.txt` |
| Desktop signing readiness | PASS | `evidence/pretag-checks.txt` |

No check was waived or left out.

## Release Decision

- Decision: `Stable`.
- Decided by: the user on 2026-12-30, passed on by the Project Task Manager (`release-request-handoff.md`).
- The Solution Designer confirmed just before the push that the Task had not changed.

## Version / Tag / Release Commit

- Version 1.5.22, annotated tag `v1.5.22` on release commit `fbbeacbdb7`.
- Code released: that of `8121047481` on `personal`. Outside `tickets/`, it differs from `v1.5.22-beta.11`
  only in the version number and the release notes.

## Repository Finalization

- Branch `finalize/autobyteus-1046-stable-v1.5.22`, from the request branch at `4af47f6a83` (`origin/personal`
  `8121047481` plus the request document and the Sent column of autobyteus-878's `follow-ups.md`). No ticket
  branch to merge.
- `origin/personal` had not moved since the checks. Pushed `8121047481..fbbeacbdb7` (fast-forward), then the
  tag, at 20:20:20 UTC.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: project release guide; the tag push starts four workflows.
- Runs: [Desktop 52832385822](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52832385822),
  [Android 52832385657](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52832385657),
  [iOS 52832385642](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52832385642),
  [Server Docker 52832385750](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52832385750).

| Workflow | Finished (UTC) | Result |
| --- | --- | --- |
| Android APK | 20:29:12 | success |
| Server Docker | 20:33:36 | success |
| Desktop | 21:26:35 | success on attempt 2 |
| iOS App Store Connect | 22:18:11 | success on attempt 6; TestFlight upload with no errors |

### Failed jobs

Each was classified as the platform's: the job ran no step of ours. Action: rerun the failed jobs.

| Run, attempt | Job | Log line | Rerun result |
| --- | --- | --- | --- |
| Desktop, 1 | Build macOS ARM64 | "The job was not acquired by Runner of type hosted even after multiple attempts" | success |
| iOS, 1 | Build And Test iOS App | the same | the same failure |
| iOS, 2 | Build And Test iOS App | the same | the job ran and passed |
| iOS, 3 | Archive And Upload To App Store Connect | the same | the same failure |
| iOS, 4 | Archive And Upload To App Store Connect | the same | the same failure |
| iOS, 5 | Archive And Upload To App Store Connect | the same | attempt 6 succeeded |

GitHub had an open incident, "Run start delays for Actions runners" (7tc25rmr251l), from 20:05 UTC, during all of
these failures. The same commit passed every step once the jobs got a machine.

- Release/publication result: `Completed`. All four workflows had succeeded at 22:18:11 UTC; until then the release
  was in progress by the guide's definition.
- The GitHub release was published at 20:29:08 UTC with the Android files; the server packages were on it by
  20:33:32 and the updater files at 21:26:31. In that window a stable desktop's update check would have found no
  update file.

### Published artifacts checked

Output of the checks: `evidence/publication-checks.txt`.

- [GitHub release v1.5.22](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.22): Latest, not
  a prerelease, not a draft, 30 uploaded files, the same set of names as v1.5.21.
- The four `latest*.yml` are newer than all six server package files and name 1.5.22. The files they list are on
  the release.
- Docker `autobyteus/autobyteus-server`: `1.5.22`, `latest` and `beta` are one image index
  (`sha256:3501d099feea…`). `1.5.21` and `1.5.22-beta.11` are unchanged.

### Download mirror in mainland China

**The China server had every file of v1.5.22 at 21:38:45 UTC** (the time its folder for the release last changed),
12 minutes after the last updater file was uploaded. The guide's "Check the mirror" at 21:40 UTC: all 9 files
`ok` by size, certificate current to 2027-03-30. Output: `evidence/mirror-check.txt`.

- The server now holds v1.5.22, v1.5.21 and v1.5.20; v1.5.19 is gone (404). 54 GB free.
- `autobyteus.com`'s download list (`/rest/downloads`, the listing, not a download) names the six v1.5.22
  installers.
- No download from a mainland China address was made or simulated.

### Release notes

- Used: `.github/release-notes/release-notes.md` in the tag equals this ticket's `release-notes.md`, and the
  release page shows the same text. The notes say that going back to v1.5.21 is not supported.

## Environment Or Persisted-Data Transition Notes

- `Migration Required`, run by the app and server at start: one app-data migration new since v1.5.21,
  `20261227_application_memory_folders` (autobyteus-978), which moves applications' memory into each
  application's folder. No new database schema migration. autobyteus-978's API/E2E proved the upgrade from
  v1.5.21 data on macOS with made-up data (`tickets/done/application-memory-978/`, API-03, API-11, API-17).
- The upgrades for versions before 1.5.14 are gone (autobyteus-204). The notes tell those users to open 1.5.21
  once first.
- An older version does not show the moved application runs.

## Rollback Criteria

Never move or delete the tag. A defect in the release is fixed on `personal` and shipped as the next patch.
Going back to v1.5.21 on upgraded data is not supported; the notes say so.

## Not tested

- The first start on a real Windows PC outside China (autobyteus-1044, FU-878-03). The user releases without it.
- The packaged Windows app taking its system from the China server, which first becomes possible with this
  release.
- The speed on a home connection in China.
- An upgrade of the installed desktop app or of a real Docker node from v1.5.21 (the guide asks for none).
- Installing or starting the published v1.5.22 desktop, phone and Docker files.
- Antigravity and AutoByteus with a real provider (the smoke check runs them scripted).
- TestFlight upload is not an App Store approval.

## Post-Finalization Cleanup

- The release worktree and the local branches `finalize/autobyteus-1046-stable-v1.5.22` and
  `release/autobyteus-1046-stable-v1.5.22`, and the scratch folder, are removed after the records push; confirmed
  in the delivery message. No remote ticket branch was created. The tag stays.
- The user's checkout of `personal` was fast-forwarded from `8121047481` to `fbbeacbdb7`, with its uncommitted
  work untouched, and is updated again to the commit that holds this report.
- Delivery updated no app and no node. The user's Windows PC was not touched. On the mirror server only file
  times, free space and the timer's state were read.

## Final Status

- Verification complete: `Yes`.
- Release and rollout complete: `Yes`.
- Unresolved blocker: `None`.
