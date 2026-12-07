# Handoff Summary — autobyteus-751 (the run-row arrow only folds)

## What the user gets

On every run row in the desktop left panel, the arrow folds or unfolds the rows under it and does nothing else. Clicking the row itself works as before.

- **Cause:** in the Runs view only an Agent run's arrow was a button. A Team's or Org's arrow was a picture, so clicking it did nothing. In the Workspaces and Projects views, the Team and Org arrows were part of the row's button, so they opened or selected the run.
- **Not a recent change:** so since the Runs view was added (2026-11-05, autobyteus-385); the Workspaces arrows are older.
- The phone was already consistent and is unchanged.

Absolute worktree paths in earlier documents were true when written; the worktrees are removed and this folder is now `tickets/done/run-row-arrow-751/`.

## Classification and route

`task_size=Small`, `architectural_risk=Low`; direct route (architecture review, code review and test-code review: `N/A — not applicable`).

## State

- Code: `d6aa025849` (8 renderer files and their specs). API/E2E added test-only commits (`7010782630`, `04876201f4`, `0ab37c1f1f`, `6c6f93851c`, `e983e4d2b4`, `9ed3a7e9fa`, `4510fe4deb`, `99e861fdbf`).
- Base: `origin/personal` advanced from `127bc64358` to `d93be6519b` (autobyteus-738); merged as `6a2b37bba6`, no conflicts.
- Docs: `workspace_layout.md`, `agent_orgs.md`, `agent_execution_architecture.md` (`docs-sync-report.md`).
- Finalized: merged into `personal` as `73aa561c31`.
- Release: none (the Task says finalize on `personal`, no release). The change ships with the next release; `release-notes.md` is ready for it.

## Verification

Verified from the evidence; no user check needed. All 11 acceptance criteria are proven (table in `release-deployment-report.md`). The strongest evidence is one desktop journey run on both builds: on the installed base release the Team and Org arrows do nothing or open the run; on the ticket build all 23 steps pass.

## Fixed along the way (test code only)

Stale or fragile tests found while validating, each in its own commit. The one that mattered to the whole web suite: `voice-input-extension.integration.test.ts` failed with `ENOTEMPTY` because its teardown removed the folder while a refresh it had started was still loading from it (PM decision: fixed here, FU-751-03).

## Not tested

- No second whole web suite after the voice-input teardown fix (the file passed alone 5 times, and again on the merged tree).
- The phone probe's new handling of a frontend that cannot start (`4510fe4deb`) was checked by reading only; its normal start path ran again on the merged tree.
- No paid model calls: runs used the scripted runtime. The change does not touch inference.
- macOS only.

## Follow-ups (`follow-ups.md`; the Solution Designer sends them)

- FU-751-01: no arrow on an Agent run in Workspaces and Projects (consider with autobyteus-648).
- FU-751-02: a click on a row still differs by kind (a question for the founder).
- FU-751-04: a right-panel tab picked while an Org is opening is taken back. Not caused by this change, but now easier to meet, because an Org's arrow no longer opens it.
- FU-751-03 is closed in this ticket; its `Sent` cell is the Solution Designer's to fill.
