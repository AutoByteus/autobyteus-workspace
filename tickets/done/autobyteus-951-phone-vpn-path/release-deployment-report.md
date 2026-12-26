# Delivery / Release / Deployment Report — autobyteus-951, connecting a phone over AutoByteus VPN

## Release / Publication / Deployment Scope

Repository finalization in three repositories; the VPN program's release (`vpn-v0.2.0`), its checksums in the extension
package, an AutoByteus beta, the package `private-network-autobyteus` 1.1.0, its catalog entry and the catalog; then a
check of the published parts. No stable release.

## Project Release Guide

- Release guides: `RELEASE.md` of this repository (as on `origin/personal` `41c3abd729`), and the "Releasing" section of
  `AutoByteus/autobyteus-extensions`' `README.md` (`main` `8c817ef`).
- Guide change in this ticket: "AutoByteus VPN program" in `RELEASE.md` (docs sync report).

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `personal` `422c4228d3` (merge base at delivery start)
- Latest tracked remote base reference checked: `origin/personal` `41c3abd729`
- Base advanced since bootstrap or previous refresh: `Yes` (one commit)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree was clean at the reviewed head)
- Integration method: `Merge`
- Integration result: `Completed`, `2cf0e04a0d`, no conflict
- Delivery edits started only after integrated state was current: `Yes`
- Rerun plan: the commit changes only another ticket's records (`tickets/done/extension-tools-and-skills/`), so
  nothing reruns. Everything of API-REV-002 and CRR-004 stands.
- Extensions `1689baa` already held `origin/main` `8c817ef`; the program's `main` had not moved.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report (API-REV-002, confidence 95%) and the files below.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-20 round 2: log, panel and app pictures | at contract 9 the page moved to "The phone is on your VPN. Next: connect AutoByteus" 2.0 s after the switch; the app offered "Connect to Home Mac"; one code at a time | Proven (emulator, real WireGuard app and program) |
| AC-002 | API-21 row | one button, one press to AutoByteus's code | Proven |
| AC-003 | API-22 log, off-VPN picture | "This code is for the WireGuard app", Open WireGuard; no key in the device log | Proven; iPhone by its tests |
| AC-004 | API-23 log | app 1.5.20 ends "Home Mac, Connected" | Proven |
| AC-005 | API-24 log, picture | a saved Tailscale entry with our VPN on: says so, Scan, no "Open Tailscale" | Proven |
| AC-006 | API-25 log | warning while never reached; a new port gives a new code | Proven; "gone after outside" by tests |
| AC-007 | API-26 log | one unused entry at most, never listed; "(2)" for the second of a model | Proven |
| AC-008, 010 | API-27, API-31 rows | stand from round 1, reasons in the report | Proven |
| AC-009 | API-40 log | a model as first-time user connected the phone without a wrong scan | Proven as the criterion asks |
| AC-011 | — | — | User Check, with the beta |
| AC-012 | — | — | checked after publishing |
| Upgrade (D-6, D-7) | API-10, 11, 12 round 2; IMP-14 | beta 13 keeps 1.0.0 ("needs a newer AutoByteus"); the new node asks to update the extension; after the update the phone stays connected | Proven |

- More evidence requested: `None`
- User check needed before the beta: `No`. `AC-011` is his own phone with the published beta.

## Release Decision

- Decision: `Beta` of AutoByteus, and the release of the VPN program, its package, catalog entry and catalog. No stable.
- Decided by: the user, 2026-12-25 (`DEC-006`, `REQ-010`): the ticket ends with a beta that carries everything the path
  needs; a stable release needs his word.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `RELEASE.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, before the final commit
- Archived ticket path: `tickets/done/autobyteus-951-phone-vpn-path/`

## Version / Tag / Release Commit

Pending.

## Repository Finalization

Pending.

## Release / Publication / Deployment

Pending.

## Post-Finalization Cleanup

Pending.

## Release Notes Summary

- Release notes artifact: `release-notes.md` (its "What you need to do" goes onto the beta's notes)
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration`: `network.json` gets one optional field; a phone
  that never connected may be dropped
- Delivery action required: `None`

## Rollback Criteria

A defect in the published VPN parts: publish the earlier catalog entry again (1.0.0), then fix forward with a new
package or program version. A defect in the app: revert the merge on `personal` and cut the next beta. No app-data
migration is in this ticket's change. Published tags are never moved.

## Final Status

- Verification complete: `Yes` (the user-only check is open, above)
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: `No`
- Applicable safe cleanup complete or not required: `No`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `No`
