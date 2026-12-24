# Delivery / Release / Deployment Report: autobyteus-59

State: integrated and verified; waiting for the Project Task Manager's clearance to merge into
`origin/personal`. Nothing is pushed.

## Release / Publication / Deployment Scope

1. Finalize into `origin/personal`.
2. AutoByteus beta (next free number; no stable).
3. Application SDK packages 0.6.1 on npm. No contract version changed since 0.6.0, so it is a patch.
4. Build a private application again with 0.6.1 (its own repository and checks; nothing public).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` 13324d3376
- Deviations from the guide and why: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` 3060fe3960
- Latest tracked remote base reference checked: `origin/personal` 13324d3376
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the branch was clean at 626d3ff854)
- Integration method: `Merge` (6608f62989)
- Integration result: `Completed`, no conflicts
- Rerun plan for the integrated base commits:
  - own: 8 files outside `tickets/` (`git diff 3060fe3960 626d3ff854`)
  - incoming: 74 files outside `tickets/` (`git diff 626d3ff854 6608f62989`)
  - both: `autobyteus-web/package.json` (incoming: version; own: one script line). TESTING.md names
    neither as an environment change.
  - Run on 6608f62989: web typecheck PASS (85 test-file errors, baseline 85); server typecheck PASS
    (773, baseline 773); `codegen:check` PASS (the base changed GraphQL); licensing PASS; artifact
    hygiene PASS; test catalog PASS; `check:module-cycles` PASS (target and base 13324d3376,
    candidate 6608f62989, 0 new folder pairs); `check_secrets.sh origin/personal..HEAD` PASS
    (21 commits).
  - Stands without rerun: the probe, SDK tests and journeys of API-REV-002 on their recorded
    commits. The incoming private-network change touches nothing they drive.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: API-REV-002 and the files below, opened at delivery; the rerun plan above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-04-R2-probe.txt`, `API-07-R2-real-scale-sweep.txt`, `DESK-02-R2-desktop-zoom.txt` and picture, `PHONE-01-R2-*` | Probe 97 of 97 pass (base fails 46); 12,636 states at 27 real scales with 0 faults (base 12,015); none of 34 zoom rows with a scrollbar; pictures show a scrollbar before and none after | `Proven` |
| AC-002 | `API-04-R2-probe.txt`, `DESK-01-R2-desktop-journey.txt`, `PHONE-01-R2-phone-journey.txt` and pictures | One line is 44 px (44.72 at the phone's scale); it grows by lines; 12 lines stop at 168 px and scroll; one line again after deleting and after sending | `Proven` |
| AC-003 | `DESK-01-R2-desktop-journey.txt`, `PHONE-01-R2-refused-while-away.txt` (Send positions) | Send and the box's x and width do not move against the base; height differs by at most 0.5 px | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Residual, not run: a physical scaled screen, macOS, Windows, a real iPhone

## Release Decision

- Decision: `Beta`, then the application SDK publish. No stable.
- Decided by: the user on 2026-12-24, relayed by the Solution Designer: "Yeah, of course we need to
  release the scrollbar fix. Yeah, after every ticket we need to release, right? A new version."

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-59-chat-message-box/`

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`. The beta's notes are generated; no user action section.

## Environment Or Persisted-Data Transition Notes

- No persisted data changes. Delivery action required: `None`

## Rollback Criteria

Revert the merge on `personal` and cut a new beta. A published SDK version is deprecated and fixed
by a new one, never unpublished.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `No` (waiting for clearance)
- Applicable release complete: `No`
- Cleanup complete: `No`
- Unresolved blocker: the Project Task Manager's clearance for the merge
- Successful terminal package eligible for return: `No`
