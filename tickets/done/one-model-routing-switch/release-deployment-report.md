# Delivery / Release / Deployment Report — autobyteus-675 (one Model Routing switch)

## Release / Publication / Deployment Scope

One Model Routing switch gates every automatic runtime choice; the separate usage-limit switch, its status field and mutation are removed; the Model Router answers switch requests. Finalization target: `origin/personal`. No release.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `a7471d41f5`
- Deviations from the guide and why: `None`. One extra check: delivery reran the usage-limit built-server E2E on the final state although the base had not moved (the guide does not require it); it passed.
- Proposed guide fixes: `None`

## Handoff Summary

- Handoff summary artifact: `tickets/done/one-model-routing-switch/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `1131b41003`
- Latest tracked remote base reference checked: `origin/personal` @ `1131b41003`
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed` (only the Solution Designer's ticket documents and `follow-ups.md` were uncommitted; they go into the archive commit)
- Integration method: `Already current`
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes` (optional smoke, DEL-01)
- Post-integration verification result: `Passed`
- No-rerun rationale: no new base commits; the tested code (`b95d82451a`) is the code being merged.
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001, final 96%, every category ≥ 95%, every critical criterion directly proven); the files below opened by delivery; DEL-01.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| W1 off: usage limit → Error, nothing published or switched | API-02 UL-07: log line and the test's assertions (`usage-limit-switch-built-server.e2e.test.ts:504-525`) | ✓ UL-07; asserts no event, no switch record, no notice, one Codex turn; receipt holds the runtime's terminal errors | Proven |
| W2 on, router answers | API-02 UL-03 receipt; API-03 UL-16 receipt (live Claude haiku router) | UL-03 `chosenBy: model_router`, the test asserts `## Switch requests` in the router's instructions; UL-16 `chosenBy: model_router` → `claude_agent_sdk/sonnet`, `routerFailure: null`, event 23:59:10.3 → record 23:59:20.9 (10.6 s) | Proven |
| W3 on, router silent | API-02 UL-14 receipt | `routerFailure: "no valid answer within 40 seconds"`, `chosenBy: agent_history` | Proven |
| W4 on, no router | API-02 UL-01, 02, 04, 05, 08…12 | ✓ in the log | Proven |
| W5 off: exhausted default starts on it | API-02 UL-13 | ✓; receipt shows the delegated copy | Proven |
| W6 on: exhausted default skipped | API-02 UL-06, UL-11; API-08 MR-05 | ✓; "Tests  9 passed (9)" | Proven |
| W7 on: no default → router | API-08 MR-01…09 | "Tests  9 passed (9)" | Proven |
| W8 stored old key read by nothing | API-02 UL-15 receipt; API-04 `beta4-env-after-seed.txt`, `upgrade.json` | UL-15 listed `description "Custom user-defined setting"`, `isDeletable true`; data written by released v1.5.15-beta.4: `statusOnStart.enabled true` with no `usageLimitSwitchEnabled`, `oldMutationRefused` "Cannot query field \"setUsageLimitSwitchEnabled\"", delete leaves only the Model Routing line | Proven |
| W9 one switch on the page; API without the old field and mutation | API-05 `result.json`, `MRD-01-setup.png`; API-04; API-06 | MRD-01…08 Pass, `oneSwitch {"switches":1,"usageLimitRow":0}`, browser errors none; screenshot: one switch with the on/off description; demo answers all 266 operations | Proven |
| Router template (tool + section) | API-02 UL-03, API-03 | as W2 | Proven |
| Release build with the changed generated types | API-07 `API-07-fresh-start-build.log` | "build exit 0", "prisma ok", node-pty spawn probe ok, no tracked change, "[typecheck] PASS" | Proven |
| Whole server suites | API-01 | unit "Tests  9380 passed", integration "Tests  546 passed" | Proven |

- More evidence requested: `None`
- User check needed: `No`. The Task's Done-when asks for no user check. Its "the founder approved the router text (delegated) and the 'off' behaviour" is a decision record: DEC-005 (text delegated to the Solution Designer, 2026-11-30) and DEC-001 (off = before autobyteus-646, decided by the founder).
- Accepted unverified risks (`DEC-*`): none. Not tested, with no change to them: signing, notarization and non-macOS desktop builds (runner only).
- Re-verification after later re-integration: `Not needed` (see Repository Finalization)

## Release Decision

- Decision: `No release`
- Decided by: the Task ("No release"; the release copy autobyteus-686 waits for this merge) and the RELEASE.md default.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `run_events.md`, `model_routing.md` (test listings). The implementation's `GLOSSARY.md`, `model_routing.md`, `run_events.md`, `settings.md` were verified.
- Project documents: TESTING.md needs a rule fix outside this ticket → FU-002.

## Ticket State Transition

- Ticket moved to `tickets/done/one-model-routing-switch`: `Yes`
- Archived ticket path: `tickets/done/one-model-routing-switch/`

## Version / Tag / Release Commit

None (no release).

## Release / Publication / Deployment

- Applicable: `No`
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` now; `release-notes.md` is written for the next release (autobyteus-686). Its "What you need to do" carries W8.

## Release Notes Summary

- Release notes artifact: `tickets/done/one-model-routing-switch/release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (DEC-004)
- Delivery action required: `None`
- Result and evidence: API-04 (Prisma 27 → 27; the stored key stays as text, read by nothing, deletable).

## Rollback Criteria

Revert the merge on `personal`. The two switches come back; a node's `.env` still holds whatever it held, so no data change is needed either way.

## Repository Finalization

Recorded after the merge in "Finalization Record" below.

## Finalization Record

- Bootstrap context source: the Solution Designer's `handoff-implementation.md` (branch `codex/one-model-routing-switch`, target `origin/personal`), the API/E2E handoff (base `1131b41003`) and RELEASE.md
- Ticket branch: `codex/one-model-routing-switch`
- Ticket branch commit result: archive commit `dd5626e3c2` (the Solution Designer's ticket documents, `follow-ups.md` and the delivery records). Code: `c37f4bc023`, `799bcf62ba`, `ac3008af04`. Implementation docs: `605ea0d6c9`, `e788e74172`. API/E2E: `b95d82451a`, `2182fa6e9b`.
- Name check before the commit: `check_repository_artifact_hygiene.py` passed. The longest ticket path is 112 characters, with no Windows-hostile names.
- Ticket branch push result: pushed `origin/codex/one-model-routing-switch` @ `dd5626e3c2`, after the Secret Gate on `origin/personal..codex/one-model-routing-switch` passed (8 commits)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification: `No` (`1131b41003` at verification, at the merge and right before the push)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `finalize/one-model-routing-switch` created from `origin/personal` @ `1131b41003` in a clean worktree (`…/one-model-routing-switch-finalize`)
- Merge into target result: `git merge --no-ff` → `4e56764bba`; its tree equals the ticket branch's. Checks on the merged state:
  - Secret Gate PASS;
  - `check_repository_artifact_hygiene.py` passed;
  - `check_licensing.py`: "Licensing is consistent." (exit 0).
- Push target branch result: `1131b41003..4e56764bba  HEAD -> personal`
- User's checkout of the target branch: recorded in the terminal message (it is updated after this record is pushed).
- Repository finalization status: `Completed`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/one-model-routing-switch`
- Worktree cleanup result: `Completed`. Only untracked build output (`*/dist/`) remained; no process ran from it. Removed with `git worktree remove --force`; the path no longer exists.
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed`. `codex/one-model-routing-switch` (`dd5626e3c2`) was deleted, contained in `origin/personal`; `finalize/one-model-routing-switch` and its worktree are removed after this record is pushed.
- Remote branch cleanup result: `Not required` (`origin/codex/one-model-routing-switch` is kept as the pushed ticket history)
- Other: API/E2E's scratch folder `/tmp/api675` (6.4 MB of logs, nothing open, evidence already in the ticket) was removed. The isolated instance `iso-62641-58dd` is not this ticket's and was left running. The PM's `/tmp/board-backup-pm-675.md` was left.

## Final Status

- Verification complete: `Yes` (from the evidence; no user check required)
- Repository finalization complete: `Yes` (`4e56764bba` on `personal`)
- Applicable release/deployment/rollout complete or not required: `Yes` (no release)
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: sent with `send_message_to` to the address from `get_handoff_rules`, right after this record is pushed
