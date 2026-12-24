# Delivery / Release / Deployment Report: beta with autobyteus-944

## Release / Publication / Deployment Scope

Release request (`release-request.md`): a beta of `origin/personal` at `5f1a68f423`. No software change in this ticket,
so docs sync, the handoff summary and Verify From Evidence do not apply; the release guide's checks are the
verification.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `a8485b2853`
- Deviations from the guide and why: the release commit and the tag were made with the identity
  `Delivery Engineer <delivery-engineer@localhost>`, set for that command only. This computer has no git identity
  configured, and git's guessed one is built from the computer's name. No git setting was changed.
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact / status: not applicable (release request)
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Release Decision

- Decision: `Beta`. A stable release is not approved.
- Decided by: the user, relayed by the Solution Designer in `release-request.md`.

## Version / Tag / Release Commit

- Version `1.5.21-beta.3`; release commit `13324d3376` (only `autobyteus-web/package.json`); annotated tag
  `v1.5.21-beta.3` on it. No new app-data migration.
- The release carries autobyteus-944 and no other software change since `v1.5.21-beta.2`.

## Checks Before Tagging (on `5f1a68f423`, 2026-12-24)

- Desktop signing readiness: passed (witness `v1.5.21-beta.2`, run 51466239748; account `ryan-zheng-teki`).
- Licensing and artifact hygiene: passed. Secret Gate: passed on `v1.5.21-beta.2..HEAD`, and again on the release
  commit.
- Extensions catalog check: built-in key equals the repository key; `catalog` holds both files and lists
  `voice-input`.
- Applications listing check: built-in key equals the repository key; `listing` holds both files; a built node printed
  `status: verified entries: 2` (proofline 0.3.1, lead-radar 1.4.0).
- Release smoke: `PASS`, 15 of 15 rows (`evidence/release-smoke-summary.txt`).
- Signed-in Grok 2.0.25 check: one selected test passed, `GROK_RELEASE_TURN` passed (`evidence/release-grok-turn.txt`).
  Plan headroom before and after: within the limit; on-demand use did not increase.

## Repository Finalization

- Bootstrap context source: `release-request.md`; `RELEASE.md`, Finalization Target
- Release branch: `finalize/autobyteus-944-beta-release`, from `origin/personal`
- Push target branch result: `5f1a68f423..13324d3376`, then this record commit
- Target advanced before the tag: `No`
- User's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): fast-forwarded `5f1a68f423` to
  `13324d3376`; its 53 uncommitted entries unchanged. Fast-forwarded again after this record commit.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: `scripts/desktop-release.sh beta --branch finalize/autobyteus-944-beta-release --no-push`,
  then branch and tag pushes
- Pipelines (tag pushed 2026-12-24 09:48 UTC; all four green at 13:01 UTC):

| Workflow | Run | Result | Attempts |
| --- | --- | --- | --- |
| Android APK Release | 51559057894 | success | 1 |
| Server Docker Release | 51559057857 | success | 1 |
| iOS App Store Connect Release (TestFlight upload) | 51559057888 | success | 3 |
| Desktop Release | 51559057971 | success | 8 |

All failed jobs had the same cause. Each ran no step and was cancelled by GitHub after 15 minutes with the annotation
`The job was not acquired by Runner of type hosted even after multiple attempts`. Classification: `Platform`
(GitHub's hosted macOS capacity; `RELEASE.md` names this message). Action: `gh run rerun <run-id> --failed`, so
finished jobs were kept.

| Failed run and job | Classification | Attempts that failed this way | Result |
| --- | --- | --- | --- |
| Desktop, Build macOS ARM64 (`macos-15`) | Platform | 1 to 5 | passed on attempt 6 |
| Desktop, Build macOS Intel x64 (`macos-15`) | Platform | 1 to 7 | passed on attempt 8 |
| iOS, Build And Test iOS App (`xcode-27`) | Platform | 1 and 2 | passed on attempt 3, with the TestFlight upload |

No GitHub status incident was reported that day. One retrigger was about 30 minutes late (attempt 5 ended 11:15 UTC,
rerun 11:46 UTC): this computer was asleep, so the watcher was paused.

- Published artifacts checked against what the release should produce:
  - GitHub release `v1.5.21-beta.3`: pre-release, not draft, 30 assets (27 and the Windows WSL archive's three).
  - The four `latest*.yml` say `1.5.21-beta.3` and are newer than all six server package files; the files they name
    are on the release, with matching sizes where a size is listed.
  - Both WSL archive parts: size and SHA-256 (GitHub's asset digest) equal the archive description; each at most
    1,900,000,000 bytes.
  - Docker `autobyteus/autobyteus-server:1.5.21-beta.3` (amd64, arm64) and `:beta` share digest
    `sha256:18fb21d06ae7...`; `:latest` is unchanged (1.5.20). GitHub "Latest" is still `v1.5.20`.
  - Not checked: the TestFlight build's processing in App Store Connect, and no published installer was run.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used` (the "What you need to do" section of autobyteus-944, above the generated
  notes, one "Full Changelog" line; read back from the release)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-beta-release`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local branch cleanup result: `Completed` (`codex/autobyteus-944-beta-release` and
  `finalize/autobyteus-944-beta-release`, both merged)
- Remote branch cleanup result: `Not required` (neither branch was pushed; `ls-remote` shows none)

## Release Notes Summary

- Release notes artifact: `release-notes.md`; only its "What you need to do" section goes on the beta (the guide's
  rule for betas). From ticket: autobyteus-944.

## Deployment Steps

None. No node or computer of the user was changed; he installs the beta himself.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (autobyteus-944)
- Delivery action required: `None`

## Verification Checks

The checks before tagging and the published-artifact checks above. These are publish checks; the feature itself was not
tried on the user's computers, with real Tailscale, or on Windows.

## Rollback Criteria

Revert the autobyteus-944 merge `6d361c38d9` on `personal` and cut a new beta. No stored shape changed, so an earlier
build reads the same data. Both computers need the same version to find each other over the local network.

## Follow-ups

`follow-ups.md`: FU-001 (no git identity configured), FU-002 (a Mac runner shortage holds back every desktop platform).
Neither is urgent.

## Final Status

- Verification complete (release guide's checks): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, after this record was committed and pushed
