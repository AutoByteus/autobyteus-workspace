# Delivery report: autobyteus-1049 (Windows: the program in its own `App` folder)

## Release / Publication / Deployment Scope

Repository finalization only. No release, tag or deployment. `task_size` Medium, `architectural_risk` High,
reviewed route.

## Project Release Guide

- Guide: `RELEASE.md` at c660b66e87.
- Deviations: none. The build-only release run it asks for on the ticket branch for Windows packaging ran in
  API/E2E (BLD-01, run 52919485170, on `192aacc1e5`); nothing outside `tickets/` changed after that commit.
- Proposed guide fixes: none.

## Handoff Summary

- `handoff-summary.md`, `Updated`. Revision record: `delivery-revision-record.md`, `DR-001`.

## Initial Delivery Integration Refresh

- Bootstrap base: `origin/personal` `f942368f1d`. Checked again before the merge and before the push: not
  moved. `Already current`; no rerun plan, no checkpoint commit.

## Verification

- Evidence judged: `Sufficient`.
- Relied on: `api-e2e-execution-coverage-report.md` (all 19 criteria proven, 94.6 %), its cases and files, and
  the test-code and source reviews. Delivery read the logs named below; it reran nothing.

| Acceptance Criteria | Cases And Files Checked | What Delivery Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002, AC-005, AC-017 | WIN-01, WIN-02-C/D, WIN-03-C/D | the control: the released update deletes the Linux disk (`True -> False`); with this build the same disk file, content hash and `downloads` file after update and uninstall; 35, 36, 48, 48 checks, 0 failed; screenshot of the app open after the update | `Proven` |
| AC-003, AC-004 | WIN-03-running/stopped, WIN-07, WIN-08 | 17, 16, 46, 18 checks, 0 failed | `Proven` |
| AC-006, AC-007, AC-008, AC-012, AC-013 | WIN-04, WIN-05, REU rows, TST-01 | 75 checks; first setup on `D:\AutoByteus` and a Chinese path, 13 each | `Proven` |
| AC-009, AC-010 | WIN-09 (granted, asked, refused), WIN-10 | refused: nothing changed, same disk file and hash; 34, 36, 10, 12, 18 checks, 0 failed | `Proven` |
| AC-011 | WIN-11 | "Yes" leaves only the person's own file; 34 checks, 0 failed | `Proven` |
| AC-014, AC-015, AC-016, AC-018 | WIN-12, WIN-13 (user, all users), WIN-14, WIN-03-D | interrupted: old program unchanged, disk hash unchanged, second run completes; 13, 31, 31, 18 checks, 0 failed | `Proven` |
| AC-019 | REV-01, `electron_packaging.md`, `release-notes.md` | layout and advice are there | `Proven` |

- The one `FAILED` line in WIN-02-D is the released 1.5.22 app's own first Windows query timing out before the
  update; "Try again" passed (recorded in the execution report, Observation 4).
- More evidence requested: none. User check needed: `No`; the user's PC is off limits and the runners prove it.

## Release Decision

- Decision: `No release`.
- Decided by: the requirements ("No release without the user's word"). A release is available and recommended
  soon (FU-1049-01); `release-notes.md` is ready.

## Docs Sync Result

- `docs-sync-report.md`: `Updated` (`autobyteus-web/docs/electron_packaging.md`, by implementation on this branch;
  checked by delivery).

## Ticket State Transition

- Moved to `tickets/done/autobyteus-1049-windows-app-folder`.

## Version / Tag / Release Commit

- None.

## Repository Finalization

- Ticket branch `codex/autobyteus-1049-windows-app-folder`, tip `1339104829`, pushed.
- Finalization target `origin` `personal`. It had not moved. Merge `--no-ff` `e569d8c41b` (tree equal to the
  ticket tip), pushed as a fast-forward of `f942368f1d`.
- Before the pushes: Secret Gate PASS, privacy check 0 findings and every author and committer `@localhost`,
  repository artifact hygiene PASS (file names and path lengths).
- The user's checkout of `personal`: fast-forwarded to `e569d8c41b`, its uncommitted work untouched, and updated
  again to the commit that holds this report.
- Status: `Completed`.

## Release / Publication / Deployment

- Applicable: `No`.

## Post-Finalization Cleanup

- After this report is pushed: the ticket worktree, the local branches `codex/autobyteus-1049-windows-app-folder`
  and `finalize/autobyteus-1049-windows-app-folder` and the merged remote ticket branch are removed; confirmed in
  the delivery message. The throwaway test branch and its runs were already deleted by API/E2E.

## Release Notes Summary

- `release-notes.md`, `Updated`, for the next release. It holds the advice REQ-012 asks for, the line about not
  installing an older version, and the taskbar pin.

## Environment Or Persisted-Data Transition Notes

- Approved decision: directly usable, no migration. The data is never moved. Delivery action: `None`.

## Rollback Criteria

Not released. Before a release, a defect is fixed on `personal`; reverting the merge `e569d8c41b` restores the
previous installer, which has the data loss.

## Not tested

See `handoff-summary.md`, "Not covered": no Windows 11 home PC; macOS and Linux built only; no automatic
installer journey; FU-1049-04 and FU-1049-05; no published GitHub feed was used for the update.

## Final Status

- Verification complete: `Yes`.
- Repository finalization complete: `Yes`.
- Release: not required (none asked).
- Unresolved blocker: `None`.
