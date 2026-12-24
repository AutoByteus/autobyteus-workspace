# Delivery / Release / Deployment Report — autobyteus-940, beta v1.5.21-beta.2

## Release / Publication / Deployment Scope

Finalize autobyteus-940 into `origin/personal` and publish one beta. No stable release. No deployment.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `a8485b2853`.
- Deviations from the guide and why:
  - The devkit changed (README, one comment, the template README), so the guide wants the Application SDK `verify`
    run on the ticket branch to pass before the merge. Delivery pushed the branch and merged without waiting for it.
    Both runs then passed (branch `d57b54ac01`, run 51464525693; `personal` `64451b230e`, run 51464579578);
    `publish` skipped, as no tag.
- Proposed guide fixes, and whether the user agreed: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `959f3da568`
- Latest tracked remote base reference checked: `959f3da568` (fetched 2026-12-24)
- Base advanced since bootstrap or previous refresh: `No`
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed`
- Integration method: `Already current`
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed — already current`
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001, final confidence 95%), its cases and
  evidence files; code review CRR-001 and CRR-002.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | E2E-01, E2E-02 logs; warning screenshot; DUR-01 | Warning before install, "From a file", the application opens | `Proven` |
| AC-002 | E2E-03 and E2E-03-reload, E2E-08 | Replace question, Cancel changes nothing, the setting is kept, new build after Reload application | `Proven` |
| AC-003 | E2E-04, API-03 (report) | Folder installs in place and reloads | `Proven` |
| AC-004 | E2E-05, E2E-02 (path on the other computer) | Each wrong path has its own reason; nothing installed; path kept | `Proven` |
| AC-005 | E2E-02 log and field screenshot | A window on a Linux container node installs a file that lies there | `Proven` |
| AC-006 | DUR-01 (API-46-10) | A phone credential is refused, the path install included | `Proven` |
| AC-007 | E2E-08 and its probe (asserts the focused field) | Reinstall opens with the path field focused | `Proven` |
| AC-008 | E2E-01, E2E-02, E2E-07 | One field and Install; no file button or Browse…; upload route 404 | `Proven` |
| AC-009 | Release report: runs, assets, tag content | `v1.5.21-beta.2` published as a pre-release; the tag holds `0b04a77a55`, the upload route is absent | `Proven` |

- Not proven on a machine of its kind: "not allowed to read" only on macOS (the container node runs as root).
- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Beta`
- Decided by: Ryan, 2026-12-23, in the Solution Designer's conversation: "this ticket needs a beta release"
  (REQ-008, DEC-006).

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (by the earlier stages on the branch; delivery found nothing left to correct)

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-940-application-install-path/`

## Version / Tag / Release Commit

- Version `1.5.21-beta.2`; release commit `7f29ff0217` (only `autobyteus-web/package.json`); annotated tag
  `v1.5.21-beta.2` on it. No new app-data migration.

## Checks Before Tagging (on merged `64451b230e`)

- Desktop signing readiness: passed (witness `v1.5.21-beta.1`, run 51372088151; account `ryan-zheng-teki`).
- Licensing and artifact hygiene: passed. Secret Gate: passed on `origin/personal..HEAD` and `v1.5.21-beta.1..HEAD`.
- Extensions catalog check: built-in key equals the repository key; `catalog` holds both files and lists
  `voice-input`.
- Applications listing check: built-in key equals the repository key; a built node printed `status: verified
  entries: 2` (proofline 0.3.1, lead-radar 1.4.0).
- Release smoke: `PASS`, 15 of 15 rows (`evidence/release-smoke-summary.txt`).
- Signed-in Grok 2.0.25 check: one test passed, `GROK_RELEASE_TURN` passed (`evidence/release-grok-turn.txt`). Plan
  headroom before and after: within the limit; on-demand use did not increase.

## Repository Finalization

- Bootstrap context source: `RELEASE.md`, Finalization Target
- Ticket branch: `codex/autobyteus-940-application-install-path`
- Ticket branch commit result: `d57b54ac01`
- Ticket branch push result: `Completed`
- Finalization target remote / branch: `origin` / `personal`
- Target advanced after verification: `No`
- Merge into target result: `--no-ff` merge `64451b230e` (second parent `d57b54ac01`)
- Push target branch result: `959f3da568..64451b230e`, then the release commit `..7f29ff0217`
- User's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): fast-forwarded `959f3da568` to `7f29ff0217`; its 53 uncommitted entries unchanged. Fast-forwarded again after this record commit.
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide`
- Method reference / command: `scripts/desktop-release.sh beta --branch finalize/autobyteus-940-application-install-path --no-push`, then branch and tag pushes
- Pipelines triggered and their results (tag pushed 2026-12-23 23:44 UTC, all attempt 1, no failed job):

| Workflow | Run | Result | Finished (UTC) |
| --- | --- | --- | --- |
| Android APK Release | 51466239680 | success | 23:51 |
| Server Docker Release | 51466239799 | success | 23:54 |
| Desktop Release | 51466239748 | success | 00:27 |
| iOS App Store Connect Release (TestFlight upload) | 51466239656 | success | 00:31 |

- Published artifacts checked against what the release should produce:
  - GitHub release `v1.5.21-beta.2`: pre-release, not draft, 30 assets (27 and the Windows WSL archive's three).
  - The four `latest*.yml` say `1.5.21-beta.2` and are newer than all six server package files.
  - Both WSL archive parts: size and SHA-256 equal the archive description; each at most 1,900,000,000 bytes.
  - Docker `autobyteus/autobyteus-server:1.5.21-beta.2` (amd64, arm64) and `:beta` share digest
    `sha256:dfdde8dba139...`; `:latest` is unchanged (1.5.20). GitHub "Latest" is still `v1.5.20`.
  - Not checked: the TestFlight build's processing in App Store Connect, and no published installer was run.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Used` (the "What you need to do" section, above the generated notes, one
  "Full Changelog" line; read back from the release)

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (ticket and `finalize/` branches, both merged)
- Remote branch cleanup result: `Completed` (`codex/autobyteus-940-application-install-path` deleted; `ls-remote`
  shows none)

## Release Notes Summary

- Release notes artifact: `release-notes.md`; only its "What you need to do" section goes on the beta (the guide's
  rule for betas). From ticket: autobyteus-940. The other change in the range (autobyteus-151, a testing rule) has
  no user action.
- What the beta carries: autobyteus-940 and that testing rule. It does not carry autobyteus-930 (chat input line),
  which is held for Ryan's look.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected`
- Delivery action required: `None`

## Verification Checks

The checks before tagging and the published-artifact checks above. No suite was rerun: the base had not moved.

## Rollback Criteria

Revert `64451b230e` on `personal` and cut a new beta. No stored data changed, so an older build reads the data.

## Follow-ups

`follow-ups.md`: FU-001 (devkit sends no credential), FU-002 (an open application keeps its old page), FU-003 (Lead
Radar and Proofline still name the upload; one Lead Radar test posts to it). None urgent.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes`, after this record is pushed
- Terminal message/reference: message to `/solution_designer`
