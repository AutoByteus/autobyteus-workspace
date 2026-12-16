# Release Requested: next beta containing autobyteus-314

- **Classification:** `Release Requested`. The work is already merged, and the software does not change.
- **Task:** autobyteus-314 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. It was reopened for a beta release only.
- **Requested by:** the founder, through `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), 2026-12-16.
  - Task comment: "Founder asks original team to release 314 if not already shipped. Reopened for beta release only per prior channel, no stable. Verify inclusion and avoid concurrent releases. Include startup removal of legacy logs in release notes."
  - The PM's message: "verify no other release already ships or is publishing 410d04bc53. Check iOS version floor (skip 1.5.18, latest observed 1.5.19-beta.2). Follow RELEASE.md for next beta only, explicitly disclose startup removal of legacy usage-event, decision, switch and proposal logs, retain AC-021 limitation. No stable, App Store submission, deployment or pauses. Return verified URL and workflow results or blockers."

## Requirements for this round

The founder asked for the beta release to be part of 314's requirements (D-28). They are in `requirements-doc.md` in this folder (SR-018):
- **REQ-024:** release the next beta containing `410d04bc53`. No duplicate tag; no stable release, App Store submission, deployment or pause.
- **REQ-025:** the two disclosures in the release notes.
- **AC-031…033:** the tag contains `410d04bc53`; every beta workflow has finished and its result is reported; the published notes contain both disclosures.
- **AC-034:** the ticket is complete only after the publication is verified. The merge alone does not complete it, and a failed workflow is a blocker.

## What to release

- **Release kind:** the next **beta** on the existing beta channel, after `v1.5.19-beta.2` (so probably `v1.5.19-beta.3`). The delivery engineer confirms the version with RELEASE.md and the iOS version floor: skip 1.5.18; the latest observed is 1.5.19-beta.2.
- **Not allowed:** a stable release, an App Store submission, a deployment, or a pause.
- **Must include:** the 314 merge `410d04bc53` (Merge autobyteus-314), which is already on `origin/personal` (`d14d61cc60` when this file was written). Release whatever `personal` holds when the release is cut, under RELEASE.md.

## Release notes must say

- **Startup removal of legacy logs.** At startup, the update removes the legacy Model Routing logs: usage events (`run-events/`), decisions, switches and proposals (`model-routing/decisions_*`, `switches_*`, `proposals_*`). Anyone who needs them should save them before upgrading. There is no supported rollback, so contact support rather than downgrading. Run conversations and router request history are kept.
- **The AC-021 limitation.** A live usage-limit switch on a really blocked model was not tested. At test time only a native AutoByteus model (Kimi) was blocked, and AutoByteus's own runtime does not classify usage limits yet (D-25; FU-004, now autobyteus-873). The controlled switch tests passed.
- **Text already prepared:** `tickets/done/model-router-outcome-feedback/release-notes.md` on `personal`.

## Verified before this handoff (2026-12-16)

- **Not shipped yet:** `git tag --contains 410d04bc53` lists no tag. The merge is dated 2026-12-16 20:58 +0100, and `v1.5.19-beta.2` was tagged at 14:14 +0100, so 314 is in no release.
- **Nothing publishing it:** `gh run list` (8 latest runs) shows nothing in progress. The latest release runs, for 1.5.19-beta.2, have completed. The Application SDK Release run at 20:03Z for autobyteus-127 has completed. The delivery engineer checks again for concurrent releases right before tagging.

## Workspace

- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/model-router-314-beta-release`.
- **Branch:** `release/autobyteus-314-beta`.
- **Base:** `origin/personal` at `d14d61cc60`.
- **Finalization target:** `personal`, under RELEASE.md.

## Expected result

The released version, its tag, the GitHub release URL, and the results of each release workflow (desktop, server Docker, Android, and iOS build/TestFlight only, with no App Store submission). If the release can't go ahead, the blocker. Return it to the Solution Designer, who verifies it and reports to the PM.

Checked again just before handoff (2026-12-16, after `git fetch`): there is still no tag that contains `410d04bc53`. The newest remote tag is `v1.5.19-beta.2`. All recent workflow runs have completed.

## Route

`Release Requested` → `/delivery_engineer` (handoff rule).
