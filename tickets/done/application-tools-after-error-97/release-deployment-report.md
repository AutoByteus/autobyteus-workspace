# Delivery / Release / Deployment Report (autobyteus-97)

## Release / Publication / Deployment Scope

Merge into `origin/personal` only. No tag, no beta, no deployment: the Mac cuts the next beta, which includes this fix.

## Project Release Guide

- Release guide: `RELEASE.md` at `origin/personal` `611f31392b` (last changed by `d8866112dd`)
- Deviations: the ticket branch is `fix/autobyteus-97-application-tools-after-error`, not `codex/…`; the release steps did not apply (below)
- Proposed guide fixes: none

## Handoff Summary

- Artifact: `handoff-summary.md`, `Updated`
- Delivery revision record: `delivery-revision-record.md`, `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base: `origin/personal` `a7fef927d4`
- Latest tracked remote base: `611f31392b` (unchanged at the push)
- Base advanced: `Yes`, twice; new commits integrated: `Yes`
- Checkpoint commit: `Not needed` (the ticket branch was committed at `db4aabb020`)
- Integration method: `Merge`; result: `Completed`
- Delivery edits started only after the integrated state was current: `Yes`. Exception by need: the merge commit holds the `design-cases.md` renumbering and the one-line test helper fix
- Commands: clean `env -i`, own `HOME`, `TMPDIR` on tmpfs, `umask 022`, Node 22.23.2, `pnpm test:integration:prepare` before each round; one server test process at a time

### Rerun plan, merge 1 (`28233e821a`: `88bad7cab8`, autobyteus-959, into validated `db4aabb020`)

1. Cheap gates: server `typecheck` (760 test-file errors, baseline 760; 0 production) and web `typecheck` (84, baseline 84; 0 production), `codegen:check` current, licensing, artifact hygiene, `check:test-catalog`, `check:module-cycles`, secret gate: all passed.
2. Resolved by hand: `docs/design-cases.md`; `tests/helpers/observed-application-run.ts` (git showed no conflict; `TeamRunService` now requires `turnFailureStops`).
3. This ticket's tests reached by the base: its server unit files (among them the users of that helper) and the real-node file `application-tools-after-error.e2e.test.ts` (8 of 8).
4. Incoming tests that exercise changed code: `owner-and-routed-stop`, `team-run-service` (unit, integration), `root-restore-admission`, `application-team-start-admission`, `tolerant-team-package-reading`, `remote-team-run-starter`, `team-remote-delegation`, `agent-team-run-manager`, `application-run-single-stop`; with `tests/architecture`.
- Result: 39 files, 270 tests passed; real node 8 of 8.

### Rerun plan, merge 2 (`3c73a33e29`: `611f31392b`, autobyteus-965, on top; no source file in common)

1. Cheap gates: the same list, all passed.
2. Resolved by hand: nothing (clean merge).
3. This ticket's tests reached by the base: `team-run-lifecycle-observer.test.ts` (a shared fixture changed); the real-node file, because 965 changes which tools a team member gets.
4. Incoming tests: `application-agent-tool.test.ts`, `team-remote-delegation.test.ts`; with `tests/architecture`.
- Result: 23 files, 138 tests passed; real node 8 of 8.

What stands: all other implementation and API/E2E results (`IMP-*`, `API-*`); `autobyteus-ts` was changed by neither incoming ticket. Not rerun: `test:conversation-order` (neither merge meets this ticket's runtime value in it; `API-08` stands, with FU-004).

- Module cycles, final run: target and base `611f31392b`, candidate `3c73a33e29`; 0 new reciprocal folder pairs. One review finding (server file group 437 to 438 members, the moved `team-run-lifecycle-observer.ts`): accepted, as in `code-review-report.md`.
- Post-integration verification: `Passed`. Handoff state current with the remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Relied on: the execution report's proof table and cases (`API-REV-002`, 94%), the files below, the reruns above

| Acceptance-Criteria ID | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-002 | API-10, API-14 logs; TAE-1, TAE-3 rerun | Real Codex "Reconnecting... 1/5", binding `ATTACHED`, no error; `RESULT PASS` | `Proven` |
| AC-003, AC-004 | API-14 log; TAE-2, TAE-4 | Failed turns, then the tool runs and `ATTACHED` | `Proven` (restart of an ended program: see FU-006) |
| AC-005 | TAE-5 | `ATTACHED` while the other member's model call is held | `Proven` |
| AC-006 | API-14, API-15-16 logs; IMP-15 | `FAILED` with text, one `RUN_FAILED` | `Proven` (a single agent's text can be empty, as on base: FU-005) |
| AC-007 | IMP-09, IMP-15; unit rerun | Ended and non-live refused | `Proven` |
| AC-008 | API-11 log | Two stored `FAILED` bindings; first tool call works; 14 tables unchanged | `Proven` |
| AC-009 | This report | Overlap checked; merged; merge commit sent; no release by its current text; follow-ups recorded, the Solution Designer sends them | `Done` |
| AC-010 | API-15-16 log, API-07 log (418), TAE-8 | One `RUN_FAILED` per failure; attached after | `Proven` |
| AC-011 | TAE-6, TAE-7; API-20 log and screenshot; API-26 control | Failed-turn card, then "done after", `Idle`; base stays `Running` | `Proven` |

- More evidence requested: none. User check needed: `No`
- Residual: no live provider; packaged desktop, macOS, Windows not run

## Release Decision

- Decision: `No release` from this ticket
- Decided by: `/project_task_manager`, 2026-12-26 ("Do NOT tag or cut a beta; the Mac is cutting the next beta, and it should include your fix"), written into AC-009 by the Solution Designer (`828f06df83`). The Project Task Manager tells when that beta is out.

## Docs Sync Result

- `docs-sync-report.md`: `Updated` (design cases renumbered to 81–83)

## Ticket State Transition

- Moved to `tickets/done/application-tools-after-error-97`: `Yes`

## Version / Tag / Release Commit

None.

## Repository Finalization

- Ticket branch commit: `21a918bd17`; ticket branch push: not done (`RELEASE.md` pushes only the merged state)
- Target: `origin` `personal`, advanced after verification: `No` at the push (both earlier advances were integrated and rerun)
- Merge: `3fb004b0a44a1ba83c407c2f323338854e415c9e` (`--no-ff`; second parent is the ticket tip, same tree). Secret gate and artifact hygiene passed on it. Pushed `611f31392b..3fb004b0a4`
- Merge commit sent to `/project_task_manager` right after the push
- User's checkout `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`: fast-forwarded from `402992cdf6` to `3fb004b0a4`, then to this record commit; its untracked files were left alone
- Repository finalization: `Completed`

## Release / Publication / Deployment

- Applicable: `No`. Pipelines triggered: none. Result: `Not required`. Release notes: `release-notes.md`, for the record; no action needed from users

## Post-Finalization Cleanup

- Ticket worktree `…/autobyteus-worktrees/autobyteus-97-application-tools-after-error`: removed, pruned. It held only build output and test data
- Local branches `fix/…` and `finalize/…`: deleted (merged). Remote ticket branch: none existed
- Delivery's scratch in `/tmp`: removed

## Environment Or Persisted-Data Transition Notes

- `Directly Usable — No Migration`; delivery action: `None` (API-11)

## Rollback Criteria

Revert merge `3fb004b0a4` (`git revert -m 1`) if application tools are admitted for an ended run, or `RUN_FAILED` is missing or repeated. No stored data needs restoring.

## Final Status

- Verification complete: `Yes`; repository finalization: `Yes`; release: `Not required`; cleanup: `Yes`
- Unresolved blocker: none
- Terminal package eligible: `Yes`
