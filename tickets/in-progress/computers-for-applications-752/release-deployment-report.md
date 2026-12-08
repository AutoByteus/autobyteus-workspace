# Delivery / Release / Deployment Report: Computers for applications (autobyteus-752)

## Release / Publication / Deployment Scope

Finalization into `personal`. No release, no npm publication, no deployment was asked for.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as on `origin/personal` `dc9113da0e`
- Deviations from the guide and why: `None`. No build-only release run: the change touches no release workflow, Windows
  or Linux packaging, runner image, build step or gate; API/E2E ran the fresh-start build (API-R02).
- Proposed guide fixes: PRL-1 (`DESIGN.md`) and PRL-2 to PRL-6 (`TESTING.md`) in `project-rule-lessons.md`; the owner
  decides. From delivery: add `python3 scripts/check_licensing.py` to the checks a ticket that adds a package or a
  `LICENSE` runs before review (`TESTING.md`); this one was first run at delivery.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `7d7e6b621d`
- Latest tracked remote base reference checked: `origin/personal` `dc9113da0e` (autobyteus-101 and release 1.5.16-beta.1)
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`c9ec63a0f2`, the team's uncommitted notes)
- Integration method: `Merge` (`1f20f02568`), no conflicts, no file changed on both sides (own 116, incoming 55)
- Integration result: `Completed`
- Rerun plan for the integrated base commits:

| Group | What reran | Result | Log |
| --- | --- | --- | --- |
| 1 Cheap whole-tree gates | server typecheck; web typecheck; `pnpm check:contract-dist` (`codegen:check` not needed: no GraphQL change) | Pass (production errors 0; test baselines 924/291 and 85/35 unchanged) | DEL-01 to DEL-03 |
| 2 Hand-resolved files | none (clean merge) | — | — |
| 3 Ticket tests whose code or data the base changed | `vitest run tests/architecture` (it reads the source tree the base changed) | 77/77 | DEL-04 |
| 4 Incoming tests that exercise ticket code | server build; `context-file-size-limits-built-server` and `project-task-boundaries` E2E (both start the Studio composition this ticket split) | 26 passed, 3 gated skips | DEL-05, DEL-06 |
| Release inputs (lockfile changed) | `test_install_from_lockfile.py`; `check-system-level.mjs` | 8/8; system level 3 unchanged | DEL-07 |

  What stands: all other implementation and API/E2E results, including the live computer suite, the whole server E2E
  run, the fresh-start build and the packaged-app journey. Incoming web tests do not reach ticket code (the ticket
  changes no web source).

- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Edits after the rerun: documentation, and three comment or default-value lines in test code (CRR-003 TR-001;
  `node --check` passes, and the suite always passes the value, so no rerun)
- Handoff state current with latest tracked remote base: `Yes` (fetched again before the push)

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001, 96%, every critical criterion proven), its
  JSON files and screenshots, and the rerun plan above

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | CFA-01.json | states `starting`, `ready`; page list equals backend list, both computers with run and binding; the team member's too | `Proven` |
| AC-002 | CFA-02.json, `API-L13-screen-view.png` | nothing typed in View arrived; `lastUsedAt` unchanged; the screen inside the app's page | `Proven` |
| AC-003 | CFA-02.json, `API-L13-screen-control-typed.png` | `about:blank#cfa02control` opened, `lastUsedAt` advanced; in the packaged app the address `example.com/cfa752control` | `Proven` |
| AC-004 | CFA-03.json, CFA-04.json, CFA-02.json, `API-L13-removed.png` | 5th stream 4429; removal while shown 4502; unknown 4404; "The computer was removed." | `Proven` |
| AC-005 | CFA-01.json, CFA-06.json | one ready event per computer with binding and producer; held across Stop until Enter | `Proven` |
| AC-006 | CFA-04, 06, 07, 08 JSON | `destroyed_by_agent`, `removed_by_application`, `application_stopped`, `idle` (3-minute limit, 197 s), `node_restarted` (one event delivered twice, FU-752-05); a computer stopped while starting gave no event | `Proven` |
| AC-007 | CFA-04.json | removal works; another application's and an unknown ID: `COMPUTER_NOT_FOUND` | `Proven` |
| AC-008 | CFA-05.json, CFA-01.json | the user's computer in neither app's list; screen 4404; removals refused; no events to the other app | `Proven` |
| AC-009 | `API-L11-standalone-host.json` | page 409 `COMPUTERS_NEED_STUDIO`; backend `list`/`remove` the same code; the agent's tool refuses | `Proven` |
| AC-010 | `API-L12-brief-studio-sdk-012.json` | Brief Studio built at SDK 0.1.2 enters, creates and lists a brief, stays ready | `Proven` |
| AC-011 | `API-R02-R04-fresh-clone.log`, docs diff | the sample packs, validates and type-checks; docs completed in this delivery | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Accepted unverified risks (`DEC-*`): none. Not observed live: `COMPUTER_REMOVED_WHILE_STARTING` (unit tests).
- Seen in the screenshots: Chromium's `--no-sandbox` bar also shows in the app's screen view (known, FU-739-07).

## Release Decision

- Decision: `No release`
- Decided by: nobody asked; the requirements keep releasing and npm publication for the owner's word. DEC-006 is open.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (the licensing entry is blocked)

## Ticket State Transition

- Ticket moved to `tickets/done/computers-for-applications-752`: `No` (moves at finalization)

## Version / Tag / Release Commit

None.

## Repository Finalization

- Bootstrap context source: `investigation-notes.md`; `RELEASE.md` Finalization Target
- Ticket branch: `codex/computers-for-applications-752`
- Ticket branch commit result: `Completed`
- Ticket branch push result: `Completed` (`992277351e`; Secret Gate and hygiene passed first)
- Finalization target remote / branch: `origin` / `personal`
- Merge into target result: not done
- Push target branch result: not done
- User's checkout: not touched in this round
- Repository finalization status: `Blocked`
- Blocker: `python3 scripts/check_licensing.py` exits 1:
  `applications/computer-desk/package.json (license "Apache-2.0"; expected AGPL-3.0-only)` and a stray Apache-2.0 claim
  in that folder's `LICENSE` and `package.json`

## Release / Publication / Deployment

- Applicable: `No`
- Pipelines triggered by the ticket-branch push: Application SDK Release (verify only), run 48091508855 at `992277351e`: **success** (publish skipped), the pre-merge dry run `RELEASE.md` requires
  (`evidence/delivery/DEL-08-sdk-verify-ci.log`). Its pack-and-install step also passed with pnpm 12.26.0 through
  corepack, so FU-752-04's failure did not reproduce on the CI runner (it does on this Mac; the difference was not traced)
- Release notes handoff result: `Not required` (written for the next release)

## Post-Finalization Cleanup

Not started. Ticket worktree `autobyteus-worktrees/computers-for-applications-752`; skills worktree
`autobyteus-skills-worktrees/autobyteus-computers-752`.

## Escalation / Reroute

- Classification: `Requirement Gap`
- Recommended recipient: `/solution_designer`
- Why final handoff could not complete: the licence of the new sample is the copyright holder's choice
  (`handoff-summary.md`, options A and B)

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: computer records `Not Affected`; the event journal's two new families
  `Directly Usable — No Migration`
- Delivery action required: `None`

## Rollback Criteria

No migration. Reverting the merge removes the feature; going back with computer events already in an application's
journal was not tested.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `No`
- Unresolved blocker: licence of `applications/computer-desk`
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`
