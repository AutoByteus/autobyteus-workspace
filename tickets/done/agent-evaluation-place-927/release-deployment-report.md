# Delivery / Release / Deployment Report — autobyteus-927

This report is for round 3 (DR-003): part 3, the page Agent Builder. Rounds 1 and 2 are summed up in "Earlier Rounds";
their full report is in this file's history (`ecedace944`).

## Release / Publication / Deployment Scope

Finalize part 3 into `origin/personal`, then one beta of AutoByteus. No stable release, npm SDK, extension or
application release. It is the last open part, so the ticket moves to `tickets/done/`.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, last changed by `c660b66e87`
- Deviations from the guide and why: the beta's notes carry the whole of `release-notes.md` (actions, what is new, known
  limits), as the earlier betas of this ticket did, not the actions section alone.
- Proposed guide fixes, and whether the user agreed: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-003`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`
- Latest tracked remote base reference checked: `bca32134ed`
- Base advanced since bootstrap or previous refresh: `No` since the merge the validation was run on (`febb2ee0db`)
- New base commits integrated into the ticket branch: `No` by delivery
- Local checkpoint commit result: `Not needed` (branch committed; only two build folders untracked)
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed`; API-REV-005 ran on the merged code `bd54d4d0b7`, and the
  commits after it hold ticket documents only
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table (API-REV-005, 95%), the named lines in the round 4 and 5 logs,
  the page and answer screenshots, CRR-008 and CRR-009

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-003, AC-004, AC-005 | R5-02 log and screenshot | Sent with nothing typed; each instance sandboxed; installed files "identical" at the question; only `agent.md` differs after yes | `Proven` |
| AC-007 | R5-03 log, R4-04 log (11 of 11) | A full node refuses with the DEC-065 words; the second conversation waits, then runs; 16 starts, 16 stops, none left | `Proven` |
| AC-001, AC-011, AC-015, AC-021, AC-022 | R4-06 log (ABP-001 to 008), R4-08 log, page screenshot | All eight page cases pass; the page shows Create and Improve, the builder's name and the sample sentences | `Proven` (the "at a glance" part is a judgement) |
| AC-006 | R4-09 log, R5-02 screenshot | Verdict, model and report named; an archive clicked shows "Preview not available" | Part `Proven`; rest `Accepted Risk (DEC-066)` |
| AC-008 | R4-04, R4-13 and R4-14 logs | Conversations are back after a restart, below the menu item | `Proven` |
| AC-009, AC-010 | R4-10, R4-11 logs | "test it again" compares with the earlier runs; a missing DeepSeek key is named with where to set it | `Proven` |
| AC-002, AC-018 | R4-12 log | Created and improved with `git`, `node` and others hidden | `Proven` on this Mac, not on a clean computer |
| AC-019 | R4-13 log | Members on two runtimes, kept across a restart | `Proven` |
| AC-014, AC-016 | R4-R1: `IMP-58` log | With the package's files edited in place (standing for an update) the next conversation says the new text; a package naming an agent sends to the agent; the team's earlier conversation still opens | `Proven` |
| AC-012, AC-013, AC-023, AC-025 | Part 1; R4-04 ran their cases on the merged server | As in round 1 | `Proven`, with DEC-037, DEC-039, DEC-040, DEC-042 |

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: see "Repository Finalization"

## Release Decision

- Decision: `Beta`; no stable release
- Decided by: the user, 2026-12-31, DEC-064: "after implementing it so we can release a new beta version"

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (test pointers in the two module documents)

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, in the commit that holds this report: all three parts are
  delivered
- Ticket path: `tickets/done/agent-evaluation-place-927/`

## Private Details Before The Push

The repository is public. The 20 new screenshots show test instances, temporary paths and the agent list of the public
agent package; their metadata is Chrome's colour profile. Neither of the two applications the user keeps private is
named in the ticket folder, an added line or a commit message. The one added binary besides them is the Fraunces font,
whose licence is in `autobyteus-web/public/THIRD_PARTY_NOTICES/fraunces.txt`.

## Version / Tag / Release Commit

Recorded after the release.

## Repository Finalization

Recorded after the merge.

## Release / Publication / Deployment

Recorded after the release.

## Post-Finalization Cleanup

Recorded after the release.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no migration; a new file `agent-builder/agent_builder_runs.json`, existing data read
  as it is (R4-14)
- Delivery action required: `None`

## Rollback Criteria

A published tag is never moved or deleted; a fault is fixed with the next beta. The page is a new menu item: a fault in
it leaves New chat and runs as they were unless it is in the shared message field or send path, which the new probe and
the earlier composer probes cover. An older version on the same data lists the page's conversations in Workspaces.

## Earlier Rounds

- Round 1 (DR-001): part 1 merged (`1d6604be06`), released as `v1.5.22-beta.9` (`9ed7d842ee`), 30 assets checked.
- Round 2 (DR-002): the records of parts 1 and 2 merged into `personal` (`8f83fdd355`); no release.
