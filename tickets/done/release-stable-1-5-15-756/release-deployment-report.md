# Release Report: stable v1.5.15 (autobyteus-756)

## Release / Publication / Deployment Scope

Stable `v1.5.15` from `origin/personal` @ `7bba46634d`, after an upgrade test from the released 1.5.14.
No change to the software. Released: 2026-12-07.

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, as at `7bba46634d`.
- Deviations from the guide and why:
  - The tag push started no workflow (GitHub Actions disruption), so the four workflows were started by hand with
    `gh workflow run <file> --ref v1.5.15`, not with the guide's `pnpm release:manual-dispatch … --ref personal`
    (it starts only the desktop, from a branch the signing environment refuses).
  - So the desktop run is not a tag-push run. The signing check still passes, with v1.5.15-beta.14 as its witness.
- Proposed guide fixes (not applied; they need the founder's agreement): FU-005.

## Handoff Summary

Not applicable: a release request has no handoff summary. Delivery revision record: `delivery-revision-record.md`,
revision `DR-001`.

## Initial Delivery Integration Refresh

- Base at bootstrap: `origin/personal` @ `7bba46634d`; fetched again before tagging and before the push: unchanged.
- Integration: already current. Branch `finalize/release-stable-1-5-15-756`.

## Verification

A release request: the upgrade test (the gate the request set) and the guide's checks are the verification.

- Upgrade test 1.5.14 → 1.5.15 candidate: **Passed** (`upgrade-test-report.md`). Result sent to the Solution
  Designer before tagging.
- Checks before tagging (`evidence/delivery/pre-tag-checks.txt`): licensing, artifact hygiene, Secret Gate
  `v1.5.14..HEAD` (1722 commits), signing readiness, Extensions catalog, Applications listing, and the release smoke
  check: **13 of 13 passed**, no waiver (`evidence/delivery/release-smoke.txt`).
- User check needed: No.

## Release Decision

Stable. The founder, 2026-12-07: "anyways, they will be in next beta. but now lets release a stable version first";
accepted terms: one upgrade test, and if it passes, release without asking again.

## Docs Sync Result

Not applicable: a release request.

## Ticket State Transition

Moved to `tickets/done/release-stable-1-5-15-756/` before the release commit.

## Version / Tag / Release Commit

- Release commit `9ab48cc582` (`autobyteus-web/package.json` 1.5.15 and `.github/release-notes/release-notes.md`).
- Annotated tag `v1.5.15` (`19111bfd67`).
- `released-migration-order.json` already held all five data steps new since 1.5.14, including
  `20261204_application_short_folders` (recorded by earlier betas), so the release script had nothing to add. The
  tag holds it: autobyteus-732's release obligation is met.

## Repository Finalization

- A release request: no ticket branch to merge.
- Target: `origin` `personal`. Pushed `7bba46634d..9ab48cc582`, then the tag. These records follow in their own
  commit. The target had not advanced.
- The user's checkout: see "Final Status".

## Release / Publication / Deployment

- Method: Project Release Guide (`scripts/desktop-release.sh release 1.5.15 … --no-push`, then push).
- Pipelines (details: `evidence/delivery/pipelines.txt`):

| Pipeline | Run | Result |
| --- | --- | --- |
| Desktop Release | 47900835059 | success |
| Android APK Release | 47900838796 | success |
| Server Docker Release | 47901841907 | success |
| iOS App Store Connect Release | 47901838768 | success on attempt 2; build 1.5.15 (382) uploaded (`evidence/delivery/ios.txt`) |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Tag push, 19:12 UTC: no run at all | Platform | 0 push runs; GitHub "Disruption with GitHub Actions" from 19:29 to 20:09 UTC (our push came before GitHub declared it) | Started the four by hand from the tag | Ran |
| Desktop 47900413978, Android 47900416305: startup_failure | Platform | "An unexpected error has occurred and we've been automatically notified." Workflow files identical to beta.14's | Started again | Success |
| iOS 47900418451, Docker 47900420621: queued, no job | Platform | Cancel, force-cancel and delete all refused | Started fresh runs; the two stay listed (FU-006) | Fresh runs succeeded |
| iOS 47901838768 attempt 1, "Build And Test iOS App" | Platform | "The test runner hung before establishing connection", no failed test case (the guide's own example) | `gh run rerun --failed` once | Success |

- Published artifacts checked (`evidence/delivery/published-state.txt`): GitHub "Latest" is v1.5.15 with 27 assets
  and the curated notes; desktop updater files say 1.5.15 and were uploaded after the server packages; Android APK;
  Docker `:1.5.15`, `:latest` and `:beta` are one image (`sha256:a5e0ed79…`), amd64 and arm64.
- Result: **Completed**.
- iOS: Apple accepted the new upload (the expected refusal did not happen). Nothing was done in App Store Connect.

## Release Notes Summary

Curated notes with "What you need to do": `release-notes.md`, used as the release page text.

## Deployment Steps

None beyond publishing. The founder's desktop and nodes were not updated: the request leaves that to the PM.
A desktop that receives updates is offered 1.5.15 by itself; its nodes must then be on 1.5.15 too.

## Environment Or Persisted-Data Transition Notes

- Approved decision: the five data steps and the desktop's removal of the old Voice Input install, decided in their
  own tickets; the app applies them at the first start.
- Delivery action: none beyond the upgrade test and the release notes (no rollback; contact support).

## Rollback Criteria

No rollback once a user has started 1.5.15 (data is converted). A problem is fixed forward in a newer version.

## Post-Finalization Cleanup

- Test setup (desktop instance, Docker node, its volumes, model stand-in, pulled 1.5.14 image tag): removed;
  containers and volumes match the list taken before the test.
- Scratch folder `/private/tmp/dlv756`: removed.
- Worktree `autobyteus-worktrees/release-stable-1-5-15-756` and the local branches
  `finalize/release-stable-1-5-15-756` and `codex/autobyteus-756-release-stable-1-5-15`: removed right after this
  commit (confirmed in the terminal message). No remote branch of this Task exists.

## Final Status

- Verification complete: Yes.
- Repository finalization complete: Yes. The user's checkout
  (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`) was fast-forwarded to `10f5e97096`; its 48
  uncommitted lines were the same before and after.
- Release complete: Yes.
- Unresolved blocker: None. Left to watch: FU-006 (two stuck run entries).
