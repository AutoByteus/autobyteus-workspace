# Delivery / Release / Deployment Report — autobyteus-749

## Release / Publication / Deployment Scope

Finalize into `origin/personal`, then release, on the founder's words (requirements-doc.md, Release, 2026-12-07: "lets include release also in this ticket please"): an AutoByteus beta, then an Application SDK release on npm.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` @ `f40cb87d18`.
- Deviations from the guide and why: recorded under Release / Publication / Deployment.
- Proposed guide fixes, and whether the user agreed: none from delivery. API/E2E's TESTING.md proposal is FU-749-08.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `032c69e8e1`
- Latest tracked remote base reference checked: `origin/personal` @ `f40cb87d18`
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`2bbbfd3013`, the review documents, after fast-forwarding to API/E2E's `4a21b7f3ae`)
- Integration method: `Merge` (`d7633505e6`)
- Integration result: `Completed`. One conflict, `docs/design-cases.md`: both sides added Case 42. Resolved by the file's own rule: the later-merged case takes the next free number (44) and names its old one. No product file conflicted.
- Delivery edits started only after integrated state was current: `Yes`

### Rerun plan for the integrated base commits

Merge commit `d7633505e6`; commit validated before it `4a21b7f3ae` (`2bbbfd3013` adds documents only). Sets (outside `tickets/`): own 93 files, incoming 57, both 1 (`docs/design-cases.md`). Lists: `evidence/delivery/rerun-plan-*.txt`. The incoming change is web (composer, phone screens, run list and run history arrows, demo, stream reachability), iOS and documents: no server, SDK, contract, Electron, lockfile, dependency, config or shared test helper.

| Step (TESTING.md, after a base refresh) | What reran | Result |
| --- | --- | --- |
| 1 cheap gates | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; `pnpm check:contract-dist` | Pass: server 0 production errors, test errors 924/291 = baseline; web 0, 85/35 = baseline; 3 contract packages match |
| 2 both | `docs/design-cases.md` only: a document | Nothing to run |
| 3 own tests exercising incoming files | The ticket's own spec files, all: web 10 files, Electron 1, server unit and architecture 8, SDK contracts, frontend SDK, devkit | Pass: web 103/103, Electron 5/5, server 72/72, contracts 12/12, frontend SDK 19/19, devkit 102/102 |
| 3, probes | None. `AppLeftPanel` renders this ticket's running rows beside the run history the base changed, but the base changed only the history's arrow buttons, which no application probe drives | Stands |
| 4 incoming tests exercising the ticket's files | None: no incoming test names a module this ticket changed | Nothing to run |
| 5 how a layer runs | No incoming change of that kind | — |
| 6 lists both sides add to | None (no phone case ID or migration added by this ticket) | — |

Everything else stands on the commit it passed on, the whole suites on `48f3c1124e` included. The 1-minute load was 40–60 during these runs; they ran one at a time with two workers.

- Post-integration verification result: `Passed`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (round 2, Pass, 95%, no category below 90%), the files named below, and the rerun plan above. Paths are under `evidence/api-e2e/`.

| AC | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `round-2/API-10/run/result.json` HL-01, HL-03 and `HL-01-row-menu.png`; `round-1/API-40/run/result.json` DL-01 and `DL-02-box.png`; `round-1/API-20/run/result.json` | Browser and desktop app: no old bar, page top offset 0, the app's own header first; menu Full screen, Agent activity, Configure, Reload page, Stop; in browser Full screen the navigation is gone and focus returns to ⋯. The pulsing dot is asserted by the 732 probe and a component test | `Proven`; the desktop app's own Full screen part `Accepted Risk (DEC-005)` |
| AC-002 | HL-10, HL-11, `HL-10-strip-menu.png`, `HL-11-390-drawer.png`; `ApplicationControlsMenu.spec.ts` (rerun) | The strip tile opens the menu headed by the app's name and takes focus back on Esc; at 390 px the drawer row has ⋯; items per state and keyboard behavior asserted | `Proven` |
| AC-003 | HL-04, `HL-04-box.png`, `HL-05-box-plain-link.png`; DL-02; the SDK's `application-external-links.ts` | Open gives exactly one tab (no opener) and, in the desktop app, one OS request for the exact address. The plain link raises the same box with its address in both, and the app page stays (the link server never received it). No run pressed Open on the plain link's box; the SDK posts only the address for both kinds | `Proven` |
| AC-004 | HL-06, HL-07, HL-08, HL-14; DL-03, DL-04, DL-05 and the log lines | Timer and loop requests open nothing; `javascript:`, `file:`, `data:`, the window's and the node's own address are refused; two requests on one click open one; main refuses a non-web scheme; log lines carry no address | `Proven` |
| AC-005 | HL-13 | An app built with `application-sdk-v0.1.1` loads; its click makes no request, tab or box | `Proven` |
| AC-006 | HL-04, HL-05, HL-08, HL-09, `HL-09-links-off.png`; DL-02, DL-03 | Box with address and "Don't ask again"; Cancel opens nothing; after trusting, links open at once; the Links switch keeps focus while saving and the box asks again | `Proven` |
| AC-007 | `round-2/API-30-r2/receipt/owner-actions-and-link-trust-receipt.json`, `run.log`, `mutation-check/run.log` | A really paired phone gets 403 `NODE_ROUTE_NOT_PERMITTED` on all eight action routes and the app stays `stopped`; reads answer 200; the owner's calls answer 200. With forgetting disabled, LT-01 and LT-03 fail | `Proven` |

- More evidence requested: `None`
- User check needed: `No`. DEC-005 covers exactly what API-41 did not run; FU-749-04 is a non-blocking check by the founder in the beta.
- Re-verification after later re-integration: see Repository Finalization.

## Release Decision

- Decision: `Beta`, then an Application SDK release.
- Decided by: the founder, 2026-12-07, "lets include release also in this ticket please", read by the Solution Designer as these two (requirements-doc.md, Release). No stable release.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: four server module docs, `docs/custom-application-development.md`, `docs/design-cases.md` (renumbering).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (a new table, created empty; no row means "ask").
- Delivery action required: `None`
- Result and evidence: no app-data migration since `v1.5.15-beta.13`; API-30 LT-02 started a node on a database without the table.

## Rollback Criteria

Revert the merge on `personal` and cut a newer beta. No data is converted, and an older build ignores the new table. A published npm version is never unpublished: deprecate it and publish a fix.

## Repository Finalization

Pending.

## Release / Publication / Deployment

Pending.

## Post-Finalization Cleanup

Pending.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `No`
- Applicable release complete: `No`
- Unresolved blocker: `None`
