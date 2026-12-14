# autobyteus-840 — delivery handoff

## DR-003 · Task closed (DEC-13)

**Status: done.** The founder closed the Task on 2026-12-14. Parts 1 to 4 are
released in v1.5.17-beta.3 and -beta.4. No further release was asked for.

**Closed since DR-002.** AC-11's last clause: on the founder's PC the update from
beta.3 to beta.4 installed and the server then updated in place
(investigation-notes P-11).

**Known limit.** On an all-users install, an automatic update nobody is there to
approve installs nothing and leaves AutoByteus closed (seen once, P-11; FU-840-05).

**Not done.** FU-840-01 to -14 (follow-ups.md), all sent to the project task
manager. FU-840-14 (Start menu shortcuts of the Linux's programs) was found
after the close; the Solution Designer added it.

**For the stable release notes.** The "Restart now" and black-screen fixes, and the
Linux layer, concern only the beta builds that run in WSL; v1.5.16 users never had
those faults. The update without the setup window is the line that concerns them.

Paths in earlier sections that name `tickets/in-progress/` were true when written.

## DR-002 · Parts 2 to 4: black desktop, Linux layer update, silent Windows update

**Status: released.** Merged to `personal` (`9f6359f1f8`) and published as the
pre-release `v1.5.17-beta.4` (`86b9de4161`). The founder ordered it and waived
Codex (release-deployment-report.md DR-002).

Medium / High, reviewed route. SR-006, IR-005, CRR-001 (source Pass 9.95),
API-REV-002 (Pass, 94.6%), CRR-002 (test-code review not applicable).

**What changes for users on Windows.**

- With Phone access set up, the desktop under Computers appears within seconds of
  a start (it was black for about 135 s).
- The files AutoByteus writes inside its Linux are brought to the app's version
  before each start. No new download; data stays.
- An update installs without the setup pages and reopens AutoByteus, from the
  update that installs this version on. An all-users install may still get
  Windows' permission prompt; declining leaves AutoByteus closed until opened.

**Integrated state.** `origin/personal` `76002e753d` merged as `5465e547c6`; the
product files equal the tree API/E2E built and tested. Docs synced
(docs-sync-report.md). Verified from evidence; no user check needed.

**Not proven.** AC-11's clause "the in-place server update follows": it needs a
published newer version, first possible with the update from beta.3 on the
founder's PC. AC-7 was proven on a setup made from beta.3's archive, not beta.2's.

**Accepted unverified risks.** None.

**Open.** CR-1 (wrong header comment, left). FU-840-02, -03, -04 (follow-ups.md,
not yet sent). From FU-792-11 (requirements, Phasing): 840-V1 to V3 and 840-F5,
before stable. 840-F1 (typed Windows path) is not in this round.

**The ticket stays open**, in `tickets/in-progress/`.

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
