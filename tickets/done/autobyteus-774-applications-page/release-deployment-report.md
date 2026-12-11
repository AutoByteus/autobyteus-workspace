# Delivery / Release / Deployment Report — autobyteus-774

## Release / Publication / Deployment Scope

Finalize the ticket into `origin/personal`, then release as the founder asked (REQ-017, AC-019, DEC-016): an AutoByteus
**beta** (the next free `vX.Y.Z-beta.N`), then the Application SDK packages on npm at `0.2.0`, each RELEASE.md step
followed with its checks recorded. A stable release is not part of this ticket.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as on `origin/personal` `a5fd91882b` merged into
  the ticket branch (the ticket's own change to it is two sentences, `d37a35a84a`).
- Deviations from the guide and why: see the Release sections below (filled as the steps ran).
- Proposed guide fixes, and whether the user agreed: see below (filled at the end).

## Handoff Summary

- Handoff summary artifact: `tickets/done/autobyteus-774-applications-page/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: the ticket has one delivery round.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `f527ea0a18`
- Latest tracked remote base reference checked: `origin/personal` `a5fd91882b` (fetched 2026-12-11 14:08 CET)
- Base advanced since bootstrap or previous refresh: `Yes` (16 commits: autobyteus-779's editable test vault and its
  records, and a docs-only compaction note in `autobyteus-ts`)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the ticket worktree was clean but for an uncommitted `follow-ups.md` edit
  that the API/E2E branch already contained in a fuller form; I kept a copy, took the branch's file, and the merged file
  carries the same "Sent" cells)
- Integration method: `Merge`. First `codex/autobyteus-774-api-e2e` (`b1a5a5a52f`, the test code, API/E2E reports and
  evidence) into the ticket branch (`a15d5fa8d9`, clean); then `origin/personal` (`ba200a6fea`).
- Integration result: `Completed`. One textual conflict, `docs/design-cases.md` (both sides added a "Case 46"): kept
  autobyteus-779's Case 46, renumbered this ticket's to 47, 48 and 49 with citation notes.
- Rerun plan for the integrated base commits (TESTING.md › Rerun by impact):
  - **Where the changes meet.** Own non-ticket files 209, incoming 42, in both: `docs/design-cases.md` only. A clean merge
    can still change a shared mechanism, so I read the incoming diffs of the shared server files: `app.ts` (a second
    launch intake import before `AppConfig` loads), `server-runtime.ts` (`selectSecretVaultSource` takes the launch
    edit setting; its failure is a fatal prerequisite error), `standalone-data-dir.ts` (passes `testVaultEditSetting:
    undefined`), `application-database-opens.test.ts` (one more excluded writer). Nothing the ticket changed is read by
    them; the meeting points are the server's start, the standalone host this ticket's E2E starts, and the guard that
    scans server source.
  - **Group 1, typechecks** (both packages changed): server `pnpm -C autobyteus-server-ts typecheck` → production 0, tests
    869 in 283 files = baseline, PASS (`evidence/delivery/RR-1-server-typecheck.log`); web `node ./scripts/typecheck.mjs`
    → production 0, tests 85 in 35 files = baseline, PASS (`RR-2-web-typecheck.log`).
  - **Group 2, guards that read the merged source:** `vitest run tests/architecture tests/unit/secret-management
    tests/unit/setup tests/unit/test-setup --maxWorkers=2` → 37 files, 289 tests pass (`RR-3-…log`). It holds the
    database-opens guard and 779's vault units on the merged tree.
  - **Group 3, the server's start and the standalone host with this ticket's changes:** `pnpm -C autobyteus-server-ts
    build` exit 0 (`RR-4-server-build.log`), then `application-launch-settings.e2e.test.ts` and
    `standalone-application-configuration.e2e.test.ts`, which start `dist/app.js` as a child process, under `env -i`
    with a resolved own HOME → 2 files, 7 tests pass (LS-01..LS-06 and the standalone configuration) (`RR-5-…log`).
  - **Stand (not rerun):** every case of the earlier stages whose code the merge does not touch (the web page and
    Configure specs, the browser probes API-01..API-05, the fresh-start builds API-07/08, the whole server E2E API-06
    and the unit and integration suites IMP-03/05/09): the incoming commits touch none of the ticket's code and were
    tested by their own ticket. The release smoke check, which starts real runs on the merged state, runs before the tag
    as RELEASE.md requires.
  - Load at each run's start is in its log (1-minute load 6–15, under the 20 threshold; one heavy run at a time).
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes` at the time of writing; the target is fetched again
  before every push.
- Blocker: `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (Acceptance-Criteria Proof, Cases, scorecard 96%, every
  category ≥ 95%, every critical criterion directly proven), the result files and screenshots listed below, the code
  reviewer's CRR-004 and CRR-005 Pass, and the integrated-state rerun above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-02 P02, P06, P13: `evidence/api-e2e/API-02/result-r2.json`, `P02-page-available.png` | The page in the navigation: Available holds "Listed Probe 1.0.0 · by Acme Labs" with Install and "Future App" with "Needs a newer AutoByteus"; P06 unreachable/unverified banners and Try again with installed apps still opening; P13 zh-CN with no raw keys. All `Pass`. | Proven |
| AC-002, AC-003 | API-02 P03–P05 | Install → Installed and Open; Update to the new version with the saved configuration kept; failed update keeps the version and says so; needs-newer and not-listed lines. `Pass`. | Proven |
| AC-004 | API-02 P07 | Dialog text "Remove Listed Probe? Listed Probe and its saved secrets leave this node. Its data is kept."; `dataFoldersKept: ["listed-probe"]`. | Proven |
| AC-005 | API-02 P08 (on IR-003): `replacedMark: true`, `escClosed: true`, `focusAfterRefusal.tag: "SECTION"`; the two `before-fix` files show F-1 (`observed: "Installed"`) and F-2 (`BODY`) | Warning "Not checked by AutoByteus … Install it only if you trust who sent it."; Replace marks the card "Replaced"; a refused file keeps the dialog focused so Esc closes it. The before-fix files show the two findings and the fix. | Proven |
| AC-006 | API-02 P09 | Bad folder path gives the node's reason; Install, Reload, Remove says the folder is not changed. | Proven |
| AC-007 | API-02 P10–P12, API-01 | P12: "This AutoByteus does not control Studio Node yet. Connect it in Nodes to install, update or remove applications.", `ownerControls: 0`, no owner request in the request list; phone-credential window opens installed apps with no owner controls. | Proven |
| AC-008 | API-02 P01, P14 | `envAfterStart` is `["APP_ENV","AUTOBYTEUS_SERVER_HOST"]` (no `ENABLE_APPLICATIONS`) after starting with `false`, then `true`; the write is refused: `SERVER_SETTING_UPDATE_REJECTED`; the page opens. | Proven |
| AC-009 | API-02 P10 | Settings' default section "API Keys"; `?section=applications` opens it; the Basics card "Show application runs" switches (`before: false`, `stored: true`). | Proven |
| AC-010 | API-02 P01, P02 | P01 `listFetches: 0` and no application process at start; the first fetch is logged at P02 (owner opens the page). | Proven |
| AC-011 | API-09 `ac011-search-r2.log`; my own search of the integrated tree | Only retired/gone statements, comments, the retired-settings list and old records remain. | Proven |
| AC-012 | API-R01 (IMP-03, the mobile gate spec) | Reused; the phone navigation code is unchanged (`useShellPrimaryNavigation` keeps the runtime gate). | Proven (Reused) |
| AC-013 | API-04 LS-01..LS-03: `application-launch-settings-receipt-r2.json`; API-03 S02, S03 | The launched team run's execution tree carries the saved model and Thinking; a team Model change makes members follow and drops their Thinking; Reset returns the app's value. S02/S03 `Pass`. | Proven |
| AC-014, AC-018 | API-03 S01, S05 | One name per agent or team, no chooser, switch or tag; readiness notice names the agent or team. | Proven |
| AC-015, AC-016 | API-04 LS-01, LS-05; API-03 S01 | A package carrying every retired key installs and runs; a row naming another team runs the app's own team. | Proven |
| AC-017 | API-04 LS-04; API-03 S04 | A kept, B dropped, C follows the team, no issue; A's agent change makes A follow. | Proven |
| CR-005 (SR-008/SR-009) | API-04 LS-06; API-03 S05; API-06 | Receipt: signed in → `RUNNABLE`; signed out → `RUNTIME_AUTHENTICATION_UNAVAILABLE` with `cause {kind: "SIGN_IN_REQUIRED", runtimeKind: "antigravity_cli"}` (and `grok_build`), start refused 500 with the runtime's message. S05 JSON: `command: "agy"`, `entryReason: "Can't run yet: Antigravity CLI isn't signed in."`, `enterDisabled: true`. The S05 screenshot was taken while the Stop dialog still read "Stopping…"; the JSON carries the end state. | Proven (scripted CLIs) |
| AC-019 | This report, Release sections | Filled as the release runs. | Pending (this report) |
| QR-003 | `api-e2e-execution-coverage-report.md` ENV-2; the cleanenv and my own `/tmp/del774/clean.sh` | Every probe and check started with the inherited variables removed and an own HOME; none touched the founder's nodes. | Proven |

- More evidence requested: `None`
- User check needed: `No`. Everything is reachable without the founder; the real Antigravity and Grok accounts are the
  only thing not exercised, and the reader mapping that depends on them has the scripted-CLI proof plus R-006/R-007 as
  design-accepted risks.
- Re-verification after later re-integration: `Not needed` so far; recorded below if the base moves again.

## Release Decision

- Decision: `Beta`, then the Application SDK packages `0.2.0` (npm)
- Decided by: the founder, 2026-12-11: "By the way this ticket includes a release step by step okay it's very
  important" (REQ-017); the kind (beta, not stable) by the Solution Designer under the founder's standing delegation
  ("You decide release you are solution designer", 2026-12-09), DEC-016; the founder may ask for stable.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `docs/design-cases.md` (merge resolution: Cases 47–49), `autobyteus-web/docs/applications.md` (probe and
  server E2E pointers); the rest was written by implementation and audited (see the report).

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-774-applications-page`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-774-applications-page/`
- A stray `.tc-server.log` (a 2 KB `pretypecheck` output from an earlier stage, untracked) was in the ticket folder; I moved
  it out to `/tmp/del774/` rather than commit or delete another role's file.

## Repository Finalization

_(filled by the record commit)_

## Release / Publication / Deployment

_(filled by the record commit)_

## Post-Finalization Cleanup

_(filled by the record commit)_

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/done/autobyteus-774-applications-page/release-notes.md`
- Archived release notes artifact used for release/publication: for a beta the generated notes are used (RELEASE.md:
  pre-release tags always use GitHub generated notes); the ticket's notes carry no `## What you need to do` section, so
  nothing is added above them. The SDK release's notes are taken from the developer paragraph of `release-notes.md`.
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (design-spec › Persisted Data / State Transition
  Decision 1–3): the `ENABLE_APPLICATIONS` line is dropped at start; `resource_ref_json` of saved rows is no longer read;
  saved member settings are realigned when read; installed manifests are read as they are.
- Delivery action required: `None`
- Result and evidence: API-02 P01/P14 (the `.env` line), API-04 LS-04/LS-05 (older rows). No app-data migration ships:
  `released-migration-order.json` is not changed by the ticket.

## Rollback Criteria

_(filled by the record commit)_
