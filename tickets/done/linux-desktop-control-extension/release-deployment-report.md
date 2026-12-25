# Delivery / Release / Deployment Report: Desktop Control (autobyteus-60)

Status at `DR-003`: **validated on contract version 7; releasing (DEC-013).** The sections below marked `DR-002` are
kept until the release results replace them.
Task size `Large`, architectural risk `High`, reviewed route.

## `DR-003`: basis for the release

- Release decision: `Beta`, then the extension package, catalog entry and operator. Decided by the user, DEC-013
  (2026-12-25): the release does not wait for his desktop check.
- Integration: `origin/personal` `19397e0ec8` and extensions `origin/main` `3dc7559` are the bases validated; neither
  moved. No rerun owed. Contract version 7 is free on `origin/personal`, release tags and recent branches.
- Evidence judged `Sufficient`: API/E2E round 5 (API-R08, V14, V15) with rounds 1 to 4 reused; lines checked in the
  logs; new pictures show the test desktop and rendered pages only.
- AC-007, AC-010, last part of AC-002: `after release, by the user` (DEC-013). Not passed on his desktop.
- Delivery edits: CR-005 (two document lines) and ticket records. Documents only.

## Release / Publication / Deployment Scope

REQ-013, DEC-009: AutoByteus beta, then the public `desktop-control` package and its catalog entry, then the agents
commit; AC-011 after that. None started.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal`, last changed `56c2cb48ea` (2026-12-23)
- Deviations from the guide and why: `None`
- Proposed guide fixes: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

| Repository | Validated head | Base it had | Base now | Merge |
| --- | --- | --- | --- | --- |
| core | `9d998ef8f0` (product code `6efea588d4`) | `674938a23c` | `250b265b04` | `4b5efb5136` |
| extensions | `72e6baf` | `b3ec7c6` | `e971730062` | `b5d0e8cbb4` |
| agents | `f0de009` | `3342df0` | `3342df0` | not needed |

- Base advanced since the validated state: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the candidate was fully committed)
- Integration method: `Merge`; no conflict
- Integration result: `Completed`
- Rerun plan for the integrated base commits:
  1. Cheap gates: install, prebuild, build, server and web typecheck, `codegen:check`, `check:contract-dist`,
     licensing, hygiene, `check:test-catalog`, `check:module-cycles` against `origin/personal` `250b265b04`: pass.
  2. Files resolved by hand: none.
  3. This ticket's tests whose code the base changed: no ticket test imports a changed file;
     `build-studio-server.ts` imports two changed collaboration files, so API-D01 and API-D02 reran: 8 of 8.
  4. Incoming tests that import code this ticket changed: none.
  - Extensions (the base changed Shared File System and the catalog): `npm test` 223 of 223; both packs.
  - Stands: everything else, including the live suite and the installed-app journeys.
  - Commands and result lines: `evidence/delivery/DR-002-rerun-after-refresh.log`
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`, at the time above; fetched again before the merge
- Note: an application restart (update to 1.5.21-beta.6) cut off the first API-D01/D02 run. Nothing was left behind;
  the two files were run again.

## Verification

- Evidence judged: `Sufficient` for everything that can be proven without the user

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | V10, V13, E01, E09, P08 | Install on the virtual desktop, container and missing-package texts | `Proven` |
| AC-002 | `API-V02-starts-round3.log`, `API-V05-…`, V10 | One stored app id over six starts and an update; no prompt after restart | `Proven`, last part `User Check` |
| AC-003 | `API-E03-E04-round3.log`, `API-V03-…` | Exact German and Chinese text; one press | `Proven` |
| AC-004 | `API-E08-cancel-and-incomplete.log` | Card says what was left off; nothing stored | `Proven` |
| AC-005 | API-D01, D02 (rerun here) | Refused for an agent without the tools and for applications | `Proven` |
| AC-006 | `API-V04-…`, E04, E07 | Stop holds across a restart until Resume | `Proven` |
| AC-007 | `API-V04-…` (virtual desktop) | Real lock, held and mid-turn | `User Check` |
| AC-008 | V07, V10 | After Remove: no grant, record, app file or folder | `Proven` |
| AC-009 | `API-E05c-clean-round3.log`, D01 | File modes, deletion, logs | `Proven` |
| AC-010 | `API-V03-…`, `API-V10-…` | The Operator's click-and-type task on a virtual desktop | `User Check` |
| AC-011 | `API-V08-…` | Beta.5 shows "Needs a newer AutoByteus", no Install | After the releases |

- More evidence requested: `None`
- User check needed: `Yes`. AC-007, AC-010 and the last part of AC-002 name the user's own desktop with him present, and
  only he may answer its prompt.
- User check reference: pending

## Release Decision

- Decision: `Beta` (AutoByteus), then the extension package and catalog entry; **held until the desktop check**
- Decided by: the user, DEC-009 (the Solution Designer chose beta)

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `docs/modules/extensions.md`, `docs/modules/desktop-control.md`, `autobyteus-web/docs/settings.md`

## Ticket State Transition

- Ticket moved to `tickets/done/`: `No` (after verification)

## Repository Finalization

- Finalization target: `origin/personal` (core); `main` (extensions, agents)
- Ticket branches pushed: `No`. Targets updated: `No`. Status: not started
- User's checkouts: not touched
- Before the merge: tell the Project Task Manager; fetch and check contract number 6 again (autobyteus-945 uses it too)

## Release / Publication / Deployment

- Applicable: `Yes`. Result: not started. No pipeline triggered
- Release notes: `release-notes.md` written

## Post-Finalization Cleanup

Not started. To remove when the ticket is done: the three ticket worktrees, and the powered-off test machine at
`/var/tmp/ab60-vm-round2` (kept by API/E2E).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Safety

Every check ran with a clean environment and a throwaway home. Nothing opened a prompt, took a picture or sent input on
the user's desktop; no app file was written into his applications folder.

## Final Status

- Verification complete: `No` (the user's desktop check)
- Repository finalization complete: `No`
- Release/deployment complete: `No`
- Unresolved blocker: the user's desktop check
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`
