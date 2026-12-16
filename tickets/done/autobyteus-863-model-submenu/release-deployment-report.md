# Delivery / release report — autobyteus-863

Small / Low, direct; independent reviews N/A. DR-001. Updated handoff-summary.md and verified docs-sync-report.md (settings.md updated in implementation). Guide: RELEASE.md on origin/personal d3474a7b99, last change a7ebaa88b0. No deviations or proposed changes.

## Integration and verification

Bootstrap per handoff-sr-002.md: codex/autobyteus-863-model-submenu, base d3474a7b99bde735390e9bb724b02dda81df9201. Clean 5a267c7d37fa4b4b69c49ec184097fef67718e1a. Initial git fetch origin personal and repeat after verification: already current (10 ahead / 0 behind); no checkpoint, base merge or impact rerun. Delivery edits followed verification. The only manifest delta registers a test script; no fresh-start or build-only release trigger.

Evidence sufficient: API-REV-001, mean 95.7%, all seven categories ≥95%. Reviewed the execution report's proof against these files in evidence/ and the actual assertions. No repeat user check or accepted unverified DEC risk. No live inference, packaged UI or persistence change to prove; real Chrome and worktree server, scripted discovery and providers. No migration or operator action for this fix.

| AC | Cases and evidence | Judgement |
| --- | --- | --- |
| 001 | IMP-01-red.txt and IMP-02-green.txt: both cards failed at hover line 55 before and passed after. API-03-browser.txt final MENU-863 replaces runtime rows. API-05-application.txt S01–05 passed; writer/reviewer on M2, reset to M3. | Proven |
| 002 | API-03-browser.txt final and API-03-1440-models.png, API-03-1024-models.png and API-03-1024-last.png: stopped /worker, both docks. x=460–764 within 323–988 and 331–614 within 323–622. All 14 names hit-tested at each width, scrollTop 159. Initial failed assertion measured optional reasoning suffix as well; final measures full name and checks title. | Proven |
| 003 | API-03-browser.txt and API-03-1024-choice.png: menu closed, GPT-5.6-MINI / Codex App Server in chip text and title, Save enabled. Compact closed chip visually shortens (FU-003). API-04-standalone.txt shows pending switch and reload markers in both directions. | Proven |
| 004 / QR-001 | API-03-browser.txt draftPreserved plus IMP-02-green.txt: Back, Escape, outside and arrow focus path without applying a selection. | Proven |
| 005 | IMP-03-nuxt.txt: 32 files, 255 passed including ChatModelMenu, refresh, ExistingRunSettings.runtime and RunMemberRow.runtime. Narrow, flyout and lock coverage stands. | Proven |

API-02-gates.txt: zero production type errors, test baselines 85/35 web and 848/275 server. API-06-final.txt: catalog 3657 files OK, hygiene passed, ticket cycles no finding. See follow-ups.md for unrelated FU-001–003.

## Finalization and AC-006

Target origin/personal. Archive: tickets/done/autobyteus-863-model-submenu. SR-002 requires release after merge; channel subject to DEC-004. Prepared release-notes.md before archive. No Docker node deployment. Rollback for a picker regression: revert the ticket merge and ship a newer version; never move a published tag or rely on desktop downgrade.
