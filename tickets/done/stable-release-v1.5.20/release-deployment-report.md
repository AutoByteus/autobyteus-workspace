# Release report: stable v1.5.20 (autobyteus-928)

## Release / Publication / Deployment Scope

`Release Requested`: publish stable v1.5.20 from the latest `personal`. No software change. Docs sync, handoff
summary and verification from a validated package do not apply; the release guide's checks and the two extra
checks the user required are the verification.

## Project Release Guide

- Guide: `RELEASE.md` at d8efb41f67.
- Deviations:
  1. The pre-tag checks ran in a fresh clone of `d8efb41f67` (the same tree as the packaged candidate), not in
     the release worktree.
  2. The release helper's first run therefore stopped at recording the released migrations: the release
     worktree had no generated Prisma client. It had made no commit or tag. Its two half-made edits were
     undone, the server prebuild run, the two untracked SDK build folders moved aside, and it was run again.
- Proposed guide fixes: none. A helper robustness point is in `follow-ups.md` (FU-928-2).

## Verification

| Check | Result | Where |
| --- | --- | --- |
| X-1: upgrade from v1.5.19 with data complete | PASS | `extra-checks-report.md`, `evidence/x1/` |
| X-2: application backend in the packaged macOS app | PASS, 31/31 | `extra-checks-report.md`, `evidence/x2/` |
| Licensing, artifact hygiene, secret gate (also on the tagged commit) | PASS | `evidence/pretag-checks.txt` |
| Release smoke check, five runtimes | PASS, 15/15 rows, no waiver | `evidence/pretag-checks.txt` |
| Separate signed-in Grok 2.x check (2.0.25) | PASS | `evidence/pretag-checks.txt` |
| Grok plan headroom before and after | PASS; on-demand use did not increase | verdict only |
| Extensions catalog and applications listing | PASS | `evidence/pretag-checks.txt` |
| Desktop signing readiness | PASS (the release helper's own check) | |

## Release Decision

- Decision: `Stable`.
- Decided by: the user, through the Project Task Manager (autobyteus-928, 2026-12-23; `release-request.md`).

## Version / Tag / Release Commit

- Code released: `d8efb41f67`. Version 1.5.20, tag `v1.5.20` on release commit `5d5d1105362b`.
- On top of the code: the ticket's records, the version number and the release notes. No product code.
- The Project Task Manager was told the commit before the tag.

## Repository Finalization

- Branch `finalize/stable-release-v1.5.20`, pushed to `origin/personal` as `5d5d110536` (fast-forward; `personal`
  had not moved since the base), then the tag at 07:57:33 UTC.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: project release guide; the tag push starts four workflows.
- Runs: [Desktop 51281197928](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/51281197928),
  [Android 51281198034](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/51281198034),
  [iOS 51281197940](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/51281197940),
  [Server Docker 51281198137](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/51281198137).

| Failed run and job | Classification | Log line that shows the cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop attempt 1: Build macOS ARM64, Build macOS Intel x64 (no step ran) | Platform | "The job was not acquired by Runner of type hosted even after multiple attempts" | `gh run rerun --failed`, 08:15:52 UTC | Attempt 2 succeeded |
| iOS attempt 1: Build And Test iOS App (no step ran) | Platform | the same line | rerun, 08:15:52 UTC | attempt 2 failed the same way |
| iOS attempt 2: the same job (no step ran) | Platform | the same line | rerun, 08:31:49 UTC | attempt 3: tests passed |
| iOS attempt 3: Archive And Upload (no step ran) | Platform | the same line | rerun, 09:31:03 UTC | attempt 4 failed the same way |
| iOS attempt 4: Archive And Upload (no step ran) | Platform | the same line | rerun, 09:46:22 UTC | attempt 5 succeeded |

- **Partial window.** v1.5.20 was marked Latest at 08:05:10 UTC with only the Android package and, minutes
  later, the server packages. The desktop installers and `latest*.yml` followed at 08:50:57 and 08:52:20. In
  that window a stable desktop's update check would have found no update file. autobyteus.com kept offering
  1.5.19 until the files were there.

- **iOS.** Attempt 5 uploaded the 1.5.20 build to App Store Connect/TestFlight at 10:00 UTC with no errors. That
  is not a public App Store approval.
- **Release/publication result: `Completed`.** All four workflows succeeded on `5d5d110536`.

### Published artifacts checked

Output of the checks: `evidence/publication-checks.txt`.

- [GitHub release v1.5.20](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20): Latest, not a
  prerelease, not a draft, 30 uploaded files, the same set of names as v1.5.19.
- `latest*.yml` (08:52:20 UTC) are newer than all six server package files and name 1.5.20. The files they list
  are on the release, with matching sizes where the manifest states one.
- Server packages (x64, arm64): signature verifies with the image's public key, level 4, archive digest and size
  match GitHub.
- Android: the APK matches its `.sha256` file and GitHub's digest.
- Windows Linux archive: both parts match the description in bytes and SHA-256 and add up to its total.
- Docker: `autobyteus/autobyteus-server` `1.5.20`, `latest` and `beta` are one image index
  (`sha256:eb8eefc95f0d…`), amd64 and arm64. `latest-zh` was not published and is still 1.4.80.
- autobyteus.com downloads: the six entries are 1.5.20 with the release's sizes and digests.

### Release notes

- Used: `.github/release-notes/release-notes.md` in the tag equals the ticket's curated notes.
- One line was corrected on the release page after publication: the notes suggested `latest-zh` for upgrading,
  which would have kept a node on 1.4.80. The page now says that image was not published for this version. The
  tag and assets are unchanged. The file in the tag keeps the old line, so a rerun of the desktop publish job
  would restore it and the page would need the edit again.

## Environment Or Persisted-Data Transition Notes

- `Migration Required`: one app-data migration new since v1.5.19, `20261220_label_saved_keys`, run by the app and
  server at start. Proven by X-1. Older versions cannot use upgraded data; the notes say so.
- Docker system level 3 → 4: nodes cannot update in place to this version and need the new image.

## Rollback Criteria

Never move or delete the tag. A defect in the release is fixed on `personal` and shipped as the next patch.

## Final repository state and the user's checkout

- `origin/personal` had not moved after the tag when these records were committed.
- The ticket folder is archived at `tickets/done/stable-release-v1.5.20/`.
- The user's checkout (`autobyteus-workspace-superrepo`, on `personal`) is updated by fast-forward after the
  records are pushed; it held 53 uncommitted entries before, which must be unchanged. The commit and result are
  in the delivery message.

## Post-Finalization Cleanup

- Isolated app instances stopped, the scripted model stopped, the scratch folder (18 GB, with the clone and both
  app copies) removed.
- The release worktree and the local branch `finalize/stable-release-v1.5.20` are removed after the records push;
  confirmed in the delivery message. No remote ticket branch was created. The tag stays.
- The user's desktop app updated itself to 1.5.20 and restarted at 09:12 UTC, through the normal update path. Nothing
  else of the user's app, data, keys, accounts or Docker nodes was touched.

## Escalation / Reroute

Not applicable.

## Final Status

- Verification complete: `Yes`.
- Release and rollout complete: `Yes`.
- Unresolved blocker: `None`.
- Not tested: Windows and Linux for X-1 and X-2; a signed build before the tag; upgrades from older than v1.5.19; a
  Docker node's upgrade; real provider accounts and keys; installing the published 1.5.20 files afresh.
- Open for the user: `latest-zh` is still 1.4.80 (`follow-ups.md`, FU-928-3); his Docker nodes need recreating to
  reach 1.5.20.
