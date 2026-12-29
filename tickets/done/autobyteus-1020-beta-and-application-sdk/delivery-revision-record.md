# Delivery Revision Record — autobyteus-1020

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Release request from the Solution Designer | N/A | v1.5.22-beta.7 and Application SDK 0.10.0 published and checked | `release-deployment-report.md`, `release-notes.md` |

## Revision Entries

### DR-001 — beta v1.5.22-beta.7 and Application SDK 0.10.0

- Delivery round and trigger: first round; `Release Requested` (Ryan's request through the Solution Designer), with a later
  addition: carry commit `6377e29e6d` and fast-forward Ryan's checkout.
- Triggering upstream report, verification, or evidence: [release-request.md](release-request.md). No validated package;
  the release guide's checks are the verification.
- Prior authoritative result: `N/A`.
- Current authoritative result: both releases published and checked. The beta carries autobyteus-1002 only.
- Docs sync report: `N/A — release request`.
- Handoff summary: `N/A — release request`.
- Release/publication/deployment report: [release-deployment-report.md](release-deployment-report.md).
- Integration and post-integration verification: beta cut from `origin/personal` `ae0a702392` after the pre-tag checks and
  a passing release smoke; SDK release commit's branch run verified before the merge.
- Verification and finalization state: see the report's Repository Finalization and Final Status.
- Terminal return to the Solution Designer: see the report's Final Status.
- Why this baseline or delivery revision was recorded: first completed delivery-stage result.
- Next recipient/action: Solution Designer (receipt). The Linux computer releases the applications afterwards.
- Remaining blockers, rollback concerns, or untested scope: no blocker. Not tried on a physical iPhone or Android phone;
  iOS processing in App Store Connect not checked; autobyteus-152 and autobyteus-1003 are not in either release.
