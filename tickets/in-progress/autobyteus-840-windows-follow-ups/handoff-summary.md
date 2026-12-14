# autobyteus-840 — delivery handoff

## DR-001 · Part 1 — Windows "Restart now" (FU-792-14)

**Status: released.** Merged to `personal` (`f46baa9511`) and published as the
pre-release `v1.5.17-beta.3` (`f386c171d3`). All four release pipelines
succeeded and the 30 files were checked (release-deployment-report.md DR-001).
The founder waived Codex for this beta.

Small / Low, direct route: independent reviews not applicable. SR-001, IR-001,
API-REV-001 (Pass, 95.7%).

**What changes for users.** On Windows, "Restart now" on the first start restarts
the PC (v1.5.17-beta.2 did nothing and showed "Error invoking remote method").
A restart Windows refuses is now said plainly.

**Integrated state.** `origin/personal` `64ff07346d` merged as `b98555daca`; no
file outside `tickets/` differs from the validated head `0a1df2b7b1`. Docs synced
(docs-sync-report.md). Verified from evidence; no user check needed.

**Not tested.** The button and the new line on an installed build with the fix:
v1.5.17-beta.3 is the first such build. FU-792-11 step 2 covers it on a PC with WSL off.

**Accepted unverified risks.** None for this part.

**The ticket stays open.** Parts 2 to 5 are not yet engineered, so the folder
stays in `tickets/in-progress/` and the ticket worktree and branch stay.
