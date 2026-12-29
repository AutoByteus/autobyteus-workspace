# Release report: beta v1.5.22-beta.1 (autobyteus-988)

**Status: Released.** v1.5.22-beta.1 is published and its files are checked. The Codex rows of the release smoke
check were waived by the user for this beta.

## Release / Publication / Deployment Scope

`Release Requested`: publish the next beta from `personal` with autobyteus-979 and autobyteus-204. No software
change. Docs sync, handoff summary and verification from a validated package do not apply; the release guide's
checks are the verification.

## Project Release Guide

- Guide: `RELEASE.md`, last changed in `31fc108e61`.
- Deviations:
  1. The signed-in Grok 2.x check ran after the smoke script had exited 1 on the Codex rows, not after a pass, so
     that a waiver would need no further run.
  2. The beta notes also carry the two tickets' feature texts and the known gap above the generated notes, as the
     release request and the waiver asked; the guide's beta notes hold only actions.
- Proposed guide fixes: none.

## Pre-Tag Checks

Full results: `evidence/pretag-checks.md`, run on `b1339d12ed`. All passed except the Codex rows of one check:

- **Release smoke check: exit 1.** All three Codex rows stopped with Codex's "You've hit your usage limit ...
  try again at Jan 2nd, 2027 11:33 PM". The other 12 rows passed (Claude, Grok, the two Grok versions,
  Antigravity, AutoByteus).
- Classification: the provider account's quota, not our code.

### Waiver: Codex rows of the release smoke check, this beta only

- Given by the user on 2026-12-27 to the Project Task Manager, passed on by the Solution Designer. His words
  ("codec" is Codex): "Come on, skip codec check. Yeah, skip. It's very important. I mean Yes, keep please."
- Reason: the signed-in Codex account's usage limit, until 2 January.
- Not waived: every other check.
- What stays unchecked on this build: a real signed-in Codex turn (new run and restore, new team member,
  same-named skill).
- Known before the decision: since `v1.5.21` no file of the Codex backend and no skill code changed; the Codex
  rows passed in the `v1.5.21` pre-tag smoke earlier on 2026-12-27. The smoke does not test account switching.
- Listed as a known gap in the published notes: "Codex was not checked with a real account for this beta."

## Provider Terms (QR-003)

Read by the Solution Designer on 2026-12-27 (`evidence/terms-before-release.md`): nothing changed, and no page
forbids by name what autobyteus-979 does, so the terms do not hold back the tag. No page approves a switch at a
usage limit by name either; OpenAI's and xAI's sentences on circumventing rate limits could be read against it.

## Release Decision

- Decision: `Beta`, decided by the user on 2026-12-27 (`release-request-handoff.md`); the Codex waiver above.
  Carried out.
- Task read again by the Solution Designer during the checks: no new comment; version, scope and limits
  unchanged.

## Version / Tag / Release Commit

- Version `1.5.22-beta.1`, annotated tag `v1.5.22-beta.1` on release commit `097c173c09` (the version number is
  its only change; the recorded migration order did not change).
- Code released: that of `b1339d12ed` on `personal`, with autobyteus-979 (`ac4d0a881c`) and autobyteus-204
  (`dc1bebabed`), the only two merges since `v1.5.21`.

## Repository Finalization

- Branch `finalize/beta-release-988` from `origin/personal` `b1339d12ed`; no ticket branch to merge.
- `origin/personal` had not moved since the checks. Secret Gate on the release commit: PASS. Pushed
  `b1339d12ed..097c173c09` (fast-forward), then the tag, at 11:41:21 UTC.
- The Project Task Manager was told at once, so other teams' merges are no longer held.
- Records: the request and report documents, moved to `tickets/done/beta-release-988/` and merged into
  `personal` after the publication checks.
- The user's checkout: brought up to date by fast-forward after that push; the commit is named in the delivery
  message.
- Repository finalization status: `Completed`.

## Release / Publication / Deployment

- Applicable: `Yes`. Method: project release guide; the tag push started four workflows.
- Runs: [Desktop 52103138290](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52103138290),
  [Android 52103138324](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52103138324),
  [iOS 52103138249](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52103138249),
  [Server Docker 52103138236](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/52103138236).

| Workflow | Attempt | Finished (UTC) | Result |
| --- | --- | --- | --- |
| Android APK | 1 | 11:49:22 | success |
| Server Docker | 1 | 11:53:01 | success |
| iOS App Store Connect | 1 | 12:23:06 | success; TestFlight upload with no errors |
| Desktop | 2 | 12:47:20 | success |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop 52103138290 attempt 1, `Build macOS Intel x64` (cancelled after 15 minutes, no step ran) | Platform | "The job was not acquired by Runner of type hosted even after multiple attempts" | `gh run rerun 52103138290 --failed` once | success |

- Release/publication result: `Completed`.
- The GitHub release existed from about 11:49 UTC without updater files until 12:47. In that window a beta-channel
  desktop's update check would have found no update file.

### Published artifacts checked

Output: `evidence/publication-checks.txt`.

- [GitHub release v1.5.22-beta.1](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.22-beta.1):
  pre-release, not a draft, 30 uploaded files, the same set of names as v1.5.21. GitHub "Latest" is still v1.5.21.
- Every `latest*.yml` is newer than all six server package files and names 1.5.22-beta.1. The files they list are
  on the release; stated sizes match. The Windows installer's sha512 matches `latest.yml`.
- Server packages (x64, arm64): signature verifies with the image's public key, level 4, archive digest and size
  match GitHub.
- Android: the APK's `.sha256` file matches GitHub's digest. Windows Linux archive: both parts match bytes and
  SHA-256 and add up to the total.
- Docker `autobyteus/autobyteus-server`: `1.5.22-beta.1` and `beta` are one image index
  (`sha256:0fcf1f352934`), amd64 and arm64. `latest` is still 1.5.21; `latest-zh` is unchanged.
- The first run of the artifact check reported `latest.yml` as failed: the check required a `size` that the
  Windows file never states. The check was corrected and run again in full: PASS.

### Release notes

- Used: GitHub's generated body, replaced after the runs by `release-notes.md` of this ticket plus the Full
  Changelog line (the generated body had that line twice). Covers autobyteus-979 and autobyteus-204, the
  oldest-version line, and the Codex known gap.

## Environment Or Persisted-Data Transition Notes

- No new data migration. autobyteus-204 removes the upgrades for data older than 1.5.14; an install from before
  that opens 1.5.21 first, as the notes say.

## Rollback Criteria

Never move or delete the tag. A defect is fixed on `personal` and shipped as the next beta. Stable users and
`:latest` stay on 1.5.21.

## Not Tested

- A real signed-in Codex turn on this build (waived).
- Upgrade of the packaged desktop app with long-used data (autobyteus-204).
- A switch of real accounts through an agent (autobyteus-979).
- Windows, Linux and Intel Macs.
- Installing or starting the published v1.5.22-beta.1 desktop, phone and Docker files.
- TestFlight upload is not an App Store approval.

## Post-Finalization Cleanup

- After the records push: the release worktree, the local branches `finalize/beta-release-988` and
  `release/autobyteus-988-beta`, and this run's temporary folders are removed; confirmed in the delivery message.
  No remote ticket branch was created. The tag stays.
- Delivery updated no app and no node and touched no account.

## Final Status

- Verification complete: `Yes`, with the Codex rows waived by the user.
- Release and rollout complete: `Yes`.
- Unresolved blocker: `None`.
