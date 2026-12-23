# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

autobyteus-782: finalize into `personal`, then one beta release, `v1.5.21-beta.1`. No stable release, no deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, read on the merged state.
- Deviations from the guide and why: none so far.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Base checked first: `origin/personal` `9705dc1c2d` (one commit of release records, autobyteus-928), merged as
  `89bf757247`; nothing to rerun.
- Base checked before finalization: `origin/personal` `805db5c193` (autobyteus-153, test repairs; 2026-12-23)
- Base advanced since the previous refresh: `Yes`
- Local checkpoint commit result: `Not needed`
- Integration method: `Merge` (`2ce1b0aa25`)
- Integration result: `Completed`; no file changed on both sides
- Rerun plan for the integrated base commits (on `2ce1b0aa25`):
  - Group 1, cheap whole-tree checks: server build; server and web `typecheck` (production errors 0; test-file errors
    at the baselines, 773 and 85); `check_licensing.py`; `check_repository_artifact_hygiene.py`;
    `pnpm check:test-catalog` (3719 files, OK); `pnpm check:module-cycles` (no new reciprocal folder pair; its three
    review items are the ones recorded in the implementation handoff, IMP-07 and IMP-14, and accepted in code review).
  - Group 2, files resolved by hand: none.
  - Group 3, this ticket's tests whose harness the base changed (the shared test setup and the test server's
    bootstrap): all of the ticket's server test files.
  - Group 4, incoming tests that exercise changed code: `tests/architecture` and
    `node-vocabulary-stored-names-startup.e2e.test.ts`.
  - Result of groups 3 and 4, one run: 38 files passed, 1 skipped (the gated Docker suite); 227 tests passed, 9 skipped.
  - The Docker suite runs in containers built from the branch's image and was not rerun; its results stand.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases, final confidence 95% (no category under 90%), and
  the implementation's rows it reuses (R-01).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-003, AC-004 | API-02: `API-02-linux-server-tests.log` | The phone list suites pass on Linux (236 of 237; the one failure lacks a script folder in the image and passes with it, 5 of 5) | `Proven` |
| AC-002 | API-02; `IMP-01-base-failing-tests.log` | `phone-owner-boundary` passes (NAS-86, 94 to 96); the same file fails on the base | `Proven` |
| AC-005 | API-05, 06, 09: journey JSON, `API-09-live-cases.txt`, `IMP-16-phone-refusals.log`, screenshots | 258 answers, no GraphQL error, the only refusal is the `.env` file the agent named; live cases 1423 and 1348 answers with no refusal by code; the 403s in IMP-16 run 2 are revoked devices | `Proven` |
| AC-006, AC-007 | API-03, API-13: Docker suite logs | NAS-96 passes; 104 requests for the node's own files refused; without the rule it leaks; round 2: 6 of 6 | `Proven` |
| AC-008, AC-009, AC-010 | API-02, 03, 05 | Content folders open; owner as before; `node-access-boundaries` passes | `Proven` |
| AC-011, AC-012 | API-04: `API-03-docker-suite.log` | The four NAS-98 cases pass on Docker nodes | `Proven` on Docker; WSL node `Accepted Risk (DEC-008)` |

- More evidence requested: none
- User check needed: `No`
- Accepted unverified risk: AC-011 and AC-012 on a running WSL node (DEC-008).

## Release Decision

- Decision: `Beta`
- Decided by: Ryan, 2026-12-23: "So just release the beta." (DEC-006, relayed by the Solution Designer). A stable release
  is not approved.
- On the merge: Ryan, the same day, on whether merging ahead of a release is a problem: "I don't think that's a problem
  …" (his full words are in DEC-006).

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/file_explorer.md`

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-782-phone-owner-boundary/`

## Repository Finalization

- Ticket branch: `codex/autobyteus-782-phone-owner-boundary` (not pushed: nothing of it was to be public before the fix
  is on `personal`)
- Finalization target: `origin`, `personal`
- Repository finalization status: pending at the time of this entry; results are recorded after the push.

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Result: pending

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no migration, no stored data change.
- Delivery action required: `None`

## Release Notes Summary

- Release notes artifact created before verification / acceptance: created before finalization
- Release notes status: `Updated`, with a "What you need to do" section. As the release request asks, they say what
  users notice and what was not checked, and do not describe how the gaps could be used.
