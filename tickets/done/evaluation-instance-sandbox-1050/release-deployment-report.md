# Delivery / Release / Deployment Report: autobyteus-1050, evaluation instances in a light sandbox

## Release / Publication / Deployment Scope

Finalization into `origin/personal`. No release, publication or deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `ccaac1c5e4`
- Deviations from the guide and why: `None`
- Proposed guide fixes, and whether the user agreed: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: `task_size` Medium, `architectural_risk` High, reviewed route.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `7ef7b6757b`
- Latest tracked remote base reference checked: `origin/personal` `ccaac1c5e4`
- Base advanced since bootstrap or previous refresh: `Yes`, one documentation commit
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree was clean and the candidate committed)
- Integration method: `Merge` (`--no-ff`)
- Integration result: `Completed`, `b9ee76ce0b`, no conflict
- Rerun plan for the integrated base commits:
  - Merged commit `b9ee76ce0b`; validated before it: `9ad736e4f9`. `git diff --name-only 9ad736e4f9 b9ee76ce0b -- . ':(exclude)tickets'`
    lists nothing.
  - What the base brought: three files under `tickets/done/stable-release-v1.5.23-1047/`.
  - Group 1, cheap whole-tree checks: `scripts/check_repository_artifact_hygiene.py` passed; `scripts/check_licensing.py`
    passed; `scripts/check_secrets.sh origin/personal..HEAD` passed (31 commits).
  - Groups 2, 3 and 4: empty (nothing resolved by hand; the base changed no code, fixture or data; no incoming test).
  - What stands: every API/E2E and implementation result, typecheck, build, module cycles and test catalog included.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`
- Blocker: none

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's proof table and cases (95%, no category below 90%), the files below opened by
  delivery, build-only release run `53000262168` checked on GitHub (success on `86f04f640e`, all build jobs; sign and
  publish skipped), and the rerun plan above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | `API-10`, `API-11`, `API-14` logs | Two Claude agents' heavy tests overlapped 109.8 s, each looked and found none; Codex, Grok and Antigravity ran the same work inside instances | `Proven` |
| AC-002 | `API-20`, `API-21` logs | Docker image: Codex and AutoByteus agents at once, both `looked=1`. Linux app on Ubuntu 24.04: overlap 116.4 s, four instances, none left | `Proven` |
| AC-003 | `API-22` log and both screenshots | 32/32 on the installed Windows app, overlap 90 s, no `withoutSandbox`. The first setup try failed on the download check, "Try again" passed (927's `FU-009`) | `Proven`; a vendor's program in WSL: `Accepted Risk (DEC-007)` |
| AC-004 | `API-02`, `API-03`; live probe outputs in `API-10`, `11`, `14`, `20`, `21` | 84/84 on `macos-15`, 82 and 2 Mac-only skipped on Ubuntu, in the real sandbox; login shells find the instance's commands | `Proven`; macOS 12 to 14: `Accepted Risk (DEC-007)` |
| AC-005 | `API-05` control, `API-02`, `03`; live logs | With writes left open the case fails; live: projects, app data, node database and the evaluator's workspace refused or empty | `Proven` |
| AC-006 | `API-02`, `03`, `API-13`, `API-14`, `API-21` | Instance inside an instance: the outer note `Operation not permitted`, neither `ps` shows the other; added Codex and Antigravity accounts work; a package in `~/Documents` loads | `Proven` |
| AC-007 | `API-10` log | The request names no sandbox or work folder; the evaluator put the projects into `workFolder` and read the results from outside | `Proven` |
| AC-008 | `API-06` control, `API-15`, `API-22` | A kept temporary folder fails three cases. After a kill of the app, and then of the server it left, the next start leaves no folder or process of the two instances. Windows: stop, quit and restart leave none | `Proven` |
| AC-009 | `API-03` log | `bwrap` missing and refused: the answer names the reason; allowed: `withoutSandbox=null` | `Proven` |
| AC-010 | `API-21` log | The built AppImage with the installer's profile text, userns restriction on, `bwrap` refused outside the app; instances start with the sandbox. The AppImage was placed by hand | `Proven` |
| QR-001 (not critical) | `API-04` logs | Median 314 ms on the Mac (worst 525 ms), 5 ms on Linux; limit 1 s | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- User check reference: not applicable
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `No release`
- Decided by: the Task as the Solution Designer records it (`solution-handoff.md`: "a release is a separate decision"); no
  request for one. A release is available.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/evaluation_instances.md`
- No-impact rationale: not applicable

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/evaluation-instance-sandbox-1050/`

## Version / Tag / Release Commit

None.

## Repository Finalization

See "Finalization Record" at the end.

## Release / Publication / Deployment

- Applicable: `No`
- Method: not applicable
- Pipelines triggered: none by this finalization. API/E2E's build-only run `53000262168` published nothing.
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (`release-notes.md` is kept for the next release)

## Post-Finalization Cleanup

See "Finalization Record".

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md`, written after the evidence judgement
  and before finalization
- Archived release notes artifact used for release/publication: none yet
- Release notes status: `Updated`

## Deployment Steps

None.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no persisted data affected (everything in an instance is deleted with it)
- Delivery action required: `None`
- Result and evidence: not applicable

## Verification Checks

As above.

## Rollback Criteria

If an evaluation instance can no longer start, or a tested agent's ordinary commands fail inside it, revert the merge on
`personal` before a release, or cut a new version after one. A computer that refuses the sandbox needs no rollback: its
instances start without it and say so. No data conversion is involved.

## Finalization Record

### Repository Finalization

- Bootstrap context source: `investigation-notes.md` (base and target `origin/personal`)
- Ticket branch: `codex/autobyteus-1050-evaluation-instance-sandbox`
- Ticket branch commit result: `Completed`, delivery commit `96913ffcd3` on base merge `b9ee76ce0b`
- Ticket branch push result: `Completed`, `30c1930f96..96913ffcd3`
- Finalization target: `origin`, `personal`
- Target advanced after verification: `No`
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `finalize/evaluation-instance-sandbox-1050` from `origin/personal` `ccaac1c5e4`
- Merge into target result: `Completed`, `e787c92280` (`--no-ff`, second parent `96913ffcd3`, same tree as the ticket branch)
- Gates on the merged state: secret gate (33 commits), hygiene and licensing passed; privacy check passed
- Push target branch result: `Completed`, `ccaac1c5e4..e787c92280`
- User's checkout of the target branch (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): `Updated to e787c92280`
  by fast-forward; his uncommitted changes were identical before and after
- Repository finalization status: `Completed`
- This record is a later commit on `personal`; the checkout is fast-forwarded to it as well

### Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/evaluation-instance-sandbox-1050`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`codex/autobyteus-1050-evaluation-instance-sandbox` at `96913ffcd3`,
  `finalize/evaluation-instance-sandbox-1050` at `e787c92280`)
- Remote branch cleanup result: `Completed` (`codex/autobyteus-1050-evaluation-instance-sandbox` at `96913ffcd3`;
  `ls-remote` lists no branch of this ticket; API/E2E's `e2e/1050-*` branches were already gone)
- Blocker: none

## Final Status

- Verification complete (from the evidence): `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this record is pushed
