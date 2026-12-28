# Delivery / Release / Deployment Report: autobyteus-978

## Release / Publication / Deployment Scope

Finalization into `personal`. No release.

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, `31fc108e61`
- Deviations from the guide and why: `None`
- Proposed guide fixes: `None`

## Handoff Summary

- Handoff summary artifact: `tickets/done/application-memory-978/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/done/application-memory-978/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `0101ce414a`
- Latest tracked remote base reference checked: `origin/personal` `6711554fb0`
- Base advanced since bootstrap or previous refresh: `Yes` (35 commits past `23ac2b2fac`, the last merged base:
  autobyteus-979 and the records and version bump of `v1.5.22-beta.1`)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the validated state was committed)
- Integration method: `Merge`
- Integration result: `Completed`, merge `5677f52cec` (parents `e27fc83d6f`, `6711554fb0`). One conflict,
  `docs/design-cases.md`: both sides added Cases 87 and 88; the ticket's are now 89 and 90
- Preconditions from the Solution Designer: `097c173c09` and `dc1bebabed` are in the branch; the migration's
  prerequisites are `20261130_message_sender_marks` and `20261204_application_short_folders`
  (`application-memory-folders-predecessors.ts`); the base adds no data migration

### Rerun plan and results (on `5677f52cec`)

Commit validated before the merge: `e27fc83d6f` (`9cd1bdbc78` before the identity rewrite; same tree). The base changed
44 files outside `tickets/`; three are shared with the ticket, all documents; no lockfile, migration, memory code or
test setup.

| Group | What Ran | Result |
| --- | --- | --- |
| 1 Whole-tree checks | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `pnpm check:module-cycles`; `scripts/check_secrets.sh origin/personal..HEAD`; server build | All exit 0. Server production errors 0, test errors 712 (baseline 712). Web production errors 0, test errors 84 (baseline 84). Catalog 3743 files, OK. Secret gate 27 commits, pass |
| 2 Files resolved by hand | `docs/design-cases.md`: documentation only | No tests |
| 3 Ticket's tests the base reaches | `application-import-codex-launch.e2e.test.ts` (uses the fake CLI the base changed); `autobyteus-agent-run-backend-factory.test.ts` (the base changed the native tool resolver) | Pass |
| 4 Incoming tests that reach the ticket's code | autobyteus-979's account-switch suites on the built server, including `application-account-switch` (application runs, which the ticket moves); its unit tests; `tests/architecture` | Unit and architecture: 28 files, 241 tests passed. End to end, under `env -i`, with group 3: 6 files, 31 tests passed, none skipped |

Not rerun, and why: the ticket's upgrade suites and real-CLI cases (API-03 to API-09, API-11 to API-17, IMP-19). The
base changed no migration, memory or prompt code, so those results stand. Codegen and contract-dist checks do not
apply: no GraphQL operation or contract package changed on either side.

Module cycles: mode integrated (strict), target and base `6711554fb0`, candidate `5677f52cec`; no new reciprocal folder
pair. Its three review findings are the ones `implementation-handoff.md` disposes (one-way imports of the design's
dependency table; `application-bundles/utils` joins the large groups at depths 2 and 3).

- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's Acceptance-Criteria Proof and Cases (final confidence 94%; every category
  90% or more; the one point under 95% is that the upgrade suites need a built released app), and the rerun plan above

| Acceptance-Criteria ID | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | IMP-19, API-11, API-10 | Real start on v1.5.21 data: 10 of 10 migrated; a new application run writes to the application's memory only; on the desktop instance the run and knowledge folders are the application's | `Proven` |
| AC-002 | API-04, API-11 | The shared agent has one run in the application's home and one in the platform's; the Memory page shows both (`API-11-01`) | `Proven` |
| AC-003 | API-07, API-16, API-08 | New runs name the application's folders; a moved Claude run is passed them on resume. The one `×` in API-07 is what Claude Code itself then shows the model, which the requirements accept | `Proven` (as SR-009 states it) |
| AC-004 | IMP-18 | Server unit run: 11797 passed, none failed | `Proven` |
| AC-005, AC-006 | API-09 | 18 search cases by word and meaning, each shows only the asker's home | `Proven` |
| AC-007 | IMP-18 | In the same unit run | `Proven` |
| AC-008 | API-03, API-04, API-11 (`-02`, `-03`) | Old files open from the application's folder; an old run resumes and edits its note; search finds application runs | `Proven` |
| AC-009 | API-11 | The application's episodic index lists its four agents; the platform's lists no application run | `Proven` |
| AC-010 | API-04-05-06 | Sync: 5 changed, 6 unchanged, 0 failed; the phone is refused `db/`, `logs/`, `runtime/` | `Proven` |
| AC-011 | API-03, API-11, API-17 | Second start changes nothing; after a force-kill a later start finishes all 41 runs | `Proven` |
| AC-012 | IMP-18, API-12 | Migration tests on macOS and Linux (the one container failure is a read-only folder that root can write) | `Proven` |
| AC-013 | API-13 | Reading check after the text correction | `Proven` |

The `×` lines in IMP-18 and IMP-19 are the controls with migration step 7 switched off, where the new tests must fail.

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `No release`
- Decided by: the Solution Designer relayed the standing condition "no release without the user's word"; none was given

## Docs Sync Result

- Docs sync artifact: `tickets/done/application-memory-978/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `run_history.md`, `autobyteus-web/docs/memory.md`, `docs/design-cases.md` (numbering)

## Ticket State Transition

- Ticket moved to `tickets/done/application-memory-978`: `Yes`
- Archived ticket path: `tickets/done/application-memory-978/`

## Version / Tag / Release Commit

None.

## Repository Finalization

- Bootstrap context source: `investigation-notes.md` (finalization target `personal`)
- Ticket branch: `codex/autobyteus-978-application-memory`
- Identity rewrite before the first push: nine commits carried an author address with this computer's name. Author and
  committer only; tree `d67c0cca81` unchanged; `evidence/DEL-commit-id-map.txt`. Privacy check before the rewrite: the
  content had no hit, only these identities
- Finalization target: `origin` `personal`
- Results: see "Finalization Record" below

## Release / Publication / Deployment

- Applicable: `No`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (kept for the next release)

## Post-Finalization Cleanup

See "Finalization Record".

## Release Notes Summary

- Release notes artifact created before verification: `No` (written after the integrated checks)
- Archived release notes artifact: `tickets/done/application-memory-978/release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Migration Required`
- Delivery action required: `None` now. The migration `20261227_application_memory_folders` runs at a node's first
  start with a build that holds it
- Result and evidence: API-03, API-04, API-05, API-11, API-12, API-17 on made-up data; no user data was touched
- Recovery: an item that cannot be assigned stays in place with a warning; a force-stopped attempt is finished by a
  start 15 minutes or more later (FU-009). `released-migration-order.json` is extended by the release, not here

## Verification Checks

See the rerun plan.

## Rollback Criteria

Revert the merge on `personal` before a release carries it. After a release, fix forward: nodes that migrated keep
their application runs in the applications' folders, which older code does not read.

## Finalization Record

- Ticket branch commit: `cad79db595`; pushed to `origin` `codex/autobyteus-978-application-memory`
- Target advanced after verification: `No` (`origin/personal` stayed `6711554fb0`)
- Merge into `personal`: `d55a13fa65` (`--no-ff`, parents `6711554fb0` and `cad79db595`; tree equal to the ticket's,
  `5d008ef072`)
- Gates before the pushes: secret gate pass (28 commits on the ticket branch, 29 on the merged state), artifact
  hygiene pass, privacy check 0 identities outside `@localhost`
- Push of `personal`: `Completed`
- User's checkout (`autobyteus-workspace-superrepo`): updated to `d55a13fa65` by fast-forward; its modified and
  untracked files were not touched
- Repository finalization status: `Completed`
- Cleanup: ticket worktree removed and pruned; local branches `codex/autobyteus-978-application-memory` and
  `finalize/application-memory-978` deleted; remote ticket branch deleted (its tip is in `personal`); `ls-remote` shows
  no branch of this ticket
- This record is committed to `personal` after the merge above; it changes only this report and the revision record

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: sent after this record was pushed
