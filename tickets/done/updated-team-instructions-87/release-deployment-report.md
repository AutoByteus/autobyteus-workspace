# Delivery / Release / Deployment Report: autobyteus-87

## Release / Publication / Deployment Scope

Finalize into `origin/personal` and release the AutoByteus beta `v1.5.21-beta.17`. No stable, no SDK publish, no deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `506597769` (last change to the three guides on the branch: `1b316aa682`).
- Deviations from the guide and why: the ticket branch is `fix/…`, not `codex/…` (as the bootstrap recorded it). The branch was pushed for the SDK dry run while the built-server rerun was still running, to overlap the two waits; its Secret Gate had passed, and `personal` was not touched. The beta notes hold more than the "What you need to do" section (this release's improvements, changes, fixes and the Linux statement, as beta.16's notes did and the Project Task Manager asked); they were added once the three publishing workflows had succeeded and all files were there, while the iOS upload, which publishes no file, was still running, because the update was already being offered.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal`; last base in the validated branch `9f784903c0f303980875f8117cf40e3bac88b435`.
- Latest tracked remote base reference checked: `506597769465ae7502a6f2e6e91930c48d35906c`.
- Base advanced since bootstrap or previous refresh: `Yes` (autobyteus-784 parts B to D; autobyteus-961 was already contained).
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (branch was clean and committed at `3ba6e8f9b5`).
- Integration method: `Merge`, `854f6a1173` (no conflicts).
- Integration result: `Completed`
- Rerun plan for the integrated base commits (validated before: `3ba6e8f9b5`; merged: `854f6a1173`; environment `env -i`, Node 22.23.2, `umask 022`, scratch `HOME` for vitest):

| Group | What Ran | Result |
| --- | --- | --- |
| 1 whole-tree | `test:integration:prepare` (build); server `scripts/typecheck.mjs`; web `typecheck`; `check:contract-dist`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `check:test-catalog`; `check:module-cycles` (target and base `506597769`, candidate `854f6a1173`); `check_secrets.sh origin/personal..HEAD` | all exit 0; server 0 production errors, test files at baseline 759; web at baseline 84; no new reciprocal folder pair (three review lines, the ones accepted at CRR-003); Secret Gate PASS over 38 commits |
| 1 not run | `codegen:check` | no GraphQL operation or generated file changed on either side |
| 2 resolved by hand | none | — |
| 3 this ticket's tests whose code the base changed | the base changed how a run behaves while it stops (`agent-run-termination.ts`, `agent-run.ts`, `agent-run-activation-registry.ts`, `agent-run-manager.ts`), which the ticket's stop and restore paths use. Ran the three built-server suites (`application-update-reaches-agents`, `application-update-skill-folders`, `application-team-member-leaving`) and the ticket's 30 unit and integration files | 3 files, 11/11; 30 files, 393/393 |
| 3 not rerun | `application-reload-repair`, `application-listing-lifecycle`, `application-configuration` built-server files | they start no agent run, so the incoming change cannot reach them |
| 4 incoming tests of this ticket's code | none: the base's changed tests exercise code this ticket does not change | — |
| SDK dry run (RELEASE.md) | `release-application-sdk.yml` run `52049722651` on `854f6a1173` | `verify` success, `publish` skipped |

- Logs: `evidence/delivery/DR-001-built-server.log`, `DR-001-unit-integration.log`, `DR-001-gates.log`.
- What stands: every other implementation and API/E2E result.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the execution report's Acceptance-Criteria Proof and Cases (14 cases, confidence 96%), the logs below, and the rerun on the merged state.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-08, API-10; `API-08-ticket-built-server-suites.log`; DR-001 built-server log | the replaced-while-running and older-version tests pass, again after the merge | `Proven` |
| AC-002 | API-08; same files | stopped and stays stopped, program-off path, both moved-skills cases pass | `Proven` |
| AC-003 | API-08, API-14, API-03; `API-14-process-runtime-replacement.log`; `IMP-07-replace-running-{en,zh-cn}.png` | `launched:1, alive:0` after the replacement; both screenshots show the stop sentence | `Proven` |
| AC-004 | API-06, API-07, API-08, API-10, API-15; their logs | member-leaving cases pass, again after the merge; the upgrade probe `failures 0` and lists members and former members | `Proven` |
| AC-005 | API-08, API-11; `API-11-org-team-edit.log` | this build `failures 0`, the base control `failures 2` | `Proven` |
| AC-006 | API-02; DR-001 unit/integration log | `application-replacement-stop` and `application-catalog-transition-service` refusal tests pass by name (the earlier log holds totals only) | `Proven` |
| AC-007 | API-02; DR-001 unit/integration log | "… whose team is gone keeps its members and restores, with a warning" passes | `Proven` |

- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta` (`v1.5.21-beta.17`). No stable.
- Decided by: the user, 2026-12-27, relayed by the Solution Designer (`Release Requested`): "we need to do release for this ticket." The Task already required a beta (requirements, SR-008).
- Release hold: ended by the Project Task Manager, 2026-12-27: "yes, cut v1.5.21-beta.17 ... No stable." It asked for the Linux x86_64 statement about the Computer Engine update and, after telling the Mac (nothing to hold back, nothing being cut), for beta.16's computer-tools warning in the notes.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-web/docs/applications.md` (by delivery); the ticket had updated the others.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/updated-team-instructions-87/`

## Repository Finalization

- Bootstrap context source: `solution-handoff.md`
- Ticket branch: `fix/autobyteus-87-updated-team-instructions`
- Finalization target: `origin`, `personal`
- Ticket branch commit and push: `c23adeaa63`, pushed.
- Target advanced after verification: `No` (`506597769` at the merge).
- Merge into target: `802029f87b` (`--no-ff`, second parent `c23adeaa63`, tree identical to the ticket tip); Secret Gate and licensing passed on it; pushed to `personal`.
- Release round: `0f6617d9b9` (Solution Designer, ticket documents only) and the release commit `ef92434347` pushed to `personal` with tag `v1.5.21-beta.17`.
- User's checkout of the target branch (`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace`): updated to `802029f87b`, then to `ef92434347`.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes` (beta)
- Method: `Project Release Guide`; `scripts/desktop-release.sh beta --branch finalize/updated-team-instructions-87 --no-push`, then the branch and tag pushed.

### Checks Before Tagging (on `802029f87b`; the tagged commit adds ticket documents and the version number)

| Check | Result |
| --- | --- |
| Tags and release runs: no beta.17 elsewhere | none before the tag |
| Desktop signing trust; repository admin | passed |
| Licensing; artifact hygiene (also on the final head) | passed |
| Secret Gate `v1.5.21-beta.16..HEAD` (89 commits), and again on the final head | passed |
| Extensions catalog | built-in key equals the repository key; `catalog` release holds the list and signature; lists `voice-input` |
| Applications listing, on a built node | `status: verified`, 2 entries |
| Release smoke | exit 0, `result PASS`; models claude `haiku`, codex `gpt-5.6-luna`, grok `grok-4.7`; all 13 rows PASS; Grok 1.x and 2.x versioned rows passed |
| Signed-in Grok 2.x turn (2.0.25) | 1 passed; instruction marker present, `list_available_agents` succeeded, turn completed, tokens equal Grok's total |
| Grok quota before and after | within the limit, no partial failure, on-demand use unchanged |

### Pipelines (tag `v1.5.21-beta.17` on `ef92434347`)

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | `52052813059` | success, attempt 1 |
| Android APK Release | `52052813056` | success, attempt 1 |
| iOS App Store Connect Release | `52052813140` | success, attempt 1; "Upload IPA to App Store Connect/TestFlight" success |
| Server Docker Release | `52052813069` | success, attempt 1 |

No failed job, so nothing to triage. The application restart of 04:30 UTC stopped the release watcher; it was armed again and the runs were unaffected.

### Published Artifacts Checked

- https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.21-beta.17: pre-release, published 2026-12-27T03:57:01Z, 30 files (27 plus the WSL archive's `.json` and two parts).
- All four `latest*.yml` are newer than all six server package files.
- Server package signatures of `x64` and `arm64` verify with `server-package-signing-key.pem`; both name version `1.5.21-beta.17`.
- Docker Hub: `1.5.21-beta.17` and `beta` have the same digest (`sha256:a66914e69a31...`), amd64 and arm64; `latest` is unchanged (2026-12-23).
- The node this team runs on restarted into `v1.5.21-beta.17` (platform notice, 2026-12-27 04:30 UTC).

Release/publication/deployment result: `Completed`. No stable, no SDK publish.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md` (this ticket's changes; no user action of its own).
- Release notes status: `Updated`. After the release it holds the published beta.17 notes, identical to the GitHub release body, as the Project Task Manager asked.
- What the published notes add to this ticket's text: under "What you need to do", autobyteus-961's section (its release notes changed after beta.16) and beta.16's line about updating a node on another computer or in Docker together with the desktop app (the Project Task Manager's request, for users coming from beta.15 or stable); autobyteus-784's fixes; the Computer Engine 1.0.0 to 2.0.0 check on Linux x86_64.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (API-10: data written by the base build is read and continued).
- Delivery action required: `None`

## Verification Checks

See Checks Before Tagging and Published Artifacts Checked.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-87-updated-team-instructions`
- Worktree cleanup result: `Completed` (no process was running in it; its ignored files were build output, generated types and a test database)
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (`fix/…` at `c23adeaa63` and `finalize/…` at `ef92434347`, both merged, deleted with `git branch -d`)
- Remote branch cleanup result: `Completed` (`origin/fix/autobyteus-87-updated-team-instructions`, pushed for the SDK dry run, merged, deleted)
- Records commit: this report's final state is committed on top of `ef92434347` without a ticket worktree; the main checkout is fast-forwarded to it afterwards.

## Rollback Criteria

Revert the merge on `personal` and cut a new release (RELEASE.md). Whether an older build reads a binding record that holds `formerMembers` was not checked: fix forward.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
