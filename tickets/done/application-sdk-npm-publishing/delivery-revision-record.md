# Delivery Revision Record — application-sdk-npm-publishing (autobyteus-45)

The latest docs sync report, handoff summary, and release/publication/deployment report remain authoritative. This record keeps the baseline and each later delivery round.

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Code reviewer's handoff after test-code review `CRR-005` (API/E2E `API-REV-002` Pass) | N/A | Verified; base integrated; docs synced; repository finalized (merge `1dac456a3c`); publication `Blocked` on prerequisites outside the ticket's code | `docs-sync-report.md`, `handoff-summary.md`, `release-deployment-report.md`, `delivery-revision-record.md`, `evidence/DEL-01…DEL-14` |
| DR-002 | Solution Designer's "Release Requested": publish `0.1.0` to npm (2026-12-03) | `DR-001`: publication `Blocked` on prerequisites | Prerequisites met; release prepared on the ticket branch (`15afd6528f`); `Blocked` before merge and tag: a devkit test failed in a check before tagging (`Ours`); nothing published | `release-deployment-report.md`, `handoff-summary.md`, `delivery-revision-record.md`, `follow-ups.md`, `evidence/DEL-15…DEL-18` |
| DR-003 | Code reviewer's handoff after `CRR-007` (API/E2E `API-REV-004` Pass): `CR-007` resolved, resume `DR-002`'s release request (2026-12-03) | `DR-002`: `Blocked` before the merge by a failed devkit test | Base refreshed and rerun; merged into `personal` (`c7810e742c`); `verify` on `personal` passed; tag `application-sdk-v0.1.0` pushed; its `publish` job failed at the first `npm publish` (relative tarball path, `Ours`); nothing on npm; `Blocked` | `release-deployment-report.md`, `handoff-summary.md`, `delivery-revision-record.md`, `evidence/DEL-19…DEL-22` |
| DR-004 | Code reviewer's handoff after `CRR-011` (API/E2E `API-REV-007` Pass): the failure route is closed, resume and cut the next version (2026-12-03) | `DR-003`: `Blocked` after tag `application-sdk-v0.1.0` whose publish failed | Base refreshed and rerun; `0.1.1` prepared; merged into `personal` (`d05a365fff`); tag `application-sdk-v0.1.1`: `verify` and `publish` succeeded; four packages on npm with provenance, equal to the verified tarballs; AC-011 proven from an empty folder; ticket archived; cleaned up; `Delivery Completed` | `release-deployment-report.md`, `handoff-summary.md`, `docs-sync-report.md`, `delivery-revision-record.md`, `evidence/DEL-24…DEL-29` |

## Revision Entries

### DR-001 — Integrated, verified and finalized; the npm publication waits for the release decision and the owner's setup

- Delivery round and trigger: first delivery round, started by the code reviewer's message of 2026-12-02 (`task_size` `Large`, `architectural_risk` `High`, route `Reviewed`; branch `codex/application-sdk-npm-publishing`, validated head `33a8e1e647`).
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (`API-REV-002`, Pass, 93%), `code-review-report.md` (`CRR-004`, Pass), `api-e2e-test-review-report.md` (`CRR-005`, Not Applicable).
- Prior authoritative result (`N/A` for `DR-001`): `N/A`
- Current authoritative result: verification complete from the evidence (AC-001 to AC-010 proven; AC-011 open; `DEC-006` accepted); repository finalization per the report; publication `Blocked`.
- Docs sync report: `docs-sync-report.md` (`Updated`: `TESTING.md` rule renumber, `README.md`, `autobyteus-server-ts/docs/modules/applications.md`)
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: `origin/personal` `5dd41fbd33` → `f63dbee98d` (58 commits) merged as `c7b26a0069`, no conflict; rerun plan of four groups, all pass (`evidence/DEL-01` to `DEL-14`).
- Verification (evidence judgement or user check) and finalization state: evidence judged `Sufficient`, no user check needed; finalization commits are listed under "Finalization record" below.
- Terminal return to the Solution Designer: `Blocked` (sent as this round's one result; not a terminal completion)
- Terminal return message/reference: the `Blocked` message to the Solution Designer for `DR-001`
- Why this baseline or delivery revision was recorded: the first delivery state of the ticket; the ticket is not archived because its definition of done includes the publication and the registry check.
- Next recipient/action: the Solution Designer reaches the user for (1) the AutoByteus beta decision and (2) Ryan's owner setup (npm organization `autobyteus`, GitHub environment `npm-publish` with the deployment tag rule `application-sdk-v*`, the secret `NPM_TOKEN`) and go. Delivery resumes as `DR-002` on a new message.
- Remaining blockers, rollback concerns, or untested scope: the publication prerequisites above; AC-011; `DEC-006`; `API-23`; the real registry's metadata and provenance.

#### Finalization record

- Ticket branch `codex/application-sdk-npm-publishing`: base-refresh merge `c7b26a0069` (`origin/personal` `f63dbee98d` merged, no conflict), delivery documents `f1144e6903`; pushed after the Secret Gate (25 commits, PASS).
- `origin/personal`: `--no-ff` merge `1dac456a3c` (Secret Gate on the merged state, 26 commits, PASS), pushed `f63dbee98d..1dac456a3c`; the target had not moved since the base refresh. The record commit on top of it carries this entry and the report's finalization fields.
- GitHub `verify` on `personal` at `1dac456a3c`: runs `46972334800` and `46972347786`, `success`, `publish` skipped (`evidence/DEL-14-…`).
- The user's checkout `/home/autobyteus/workspace/autobyteus-workspace` (on `personal`): fast-forwarded to `1dac456a3c`, then to the record commit.
- Kept for `DR-002`: the ticket folder in `tickets/in-progress/`, the worktree and the ticket branch (the local `finalize/` branch is deleted after the ticket branch is fast-forwarded to the delivered state).

### DR-002 — Publication of 0.1.0 prepared and held: a test the ticket added has a race

- Delivery round and trigger: second round, started by the Solution Designer's "Release Requested" message of 2026-12-03 (`handoff.md`, "Result 2026-12-03"; ticket branch at `3bbea465ae`).
- Triggering upstream report, verification, or evidence: the three `DR-001` prerequisites reported resolved and Ryan's go ("everything is setup on github now try").
- Prior authoritative result: `DR-001`, publication `Blocked` on prerequisites outside the ticket's code.
- Current authoritative result: the prerequisites are confirmed; the release is prepared on the ticket branch; `Blocked` before the merge and the tag by a failed check before tagging. Nothing tagged, nothing published, `origin/personal` unchanged by this round.
- Docs sync report: `docs-sync-report.md` (`DR-001`, still current). The round's two document edits are release-step edits: the compatibility row in `docs/custom-application-development.md` and the removed development-value sentence in `RELEASE.md` (`15afd6528f`).
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: `origin/personal` `0aa999bdc2` merged as `e22a5e8359`, no conflict; the merged tree differs from the base only in three ticket documents.
- Verification and finalization state: pre-publication checks pass (`DEL-15`) except the devkit suite, 71 of 72 (`DEL-16`); cause proven (`DEL-17`): the case edits a source file before `dev`'s watcher is up, so the edit is lost. CI dry run `47060902738` on `15afd6528f` passes all 72 (`DEL-18`): the failure depends on timing. No finalization in this round.
- Terminal return to the Solution Designer: not a terminal completion; none sent in this round.
- Terminal return message/reference: the round's one result goes to `api_e2e_engineer` (release failure on this ticket, `Ours`).
- Why this delivery revision was recorded: the first publication was attempted and stopped.
- Next recipient/action: `api_e2e_engineer` reproduces from a fresh start and makes the durable local check; the defect follows its failure route to the fix. Delivery then resumes: dry run, merge, tag `application-sdk-v0.1.0`, publish, registry check, AC-011, archive, cleanup.
- Remaining blockers, rollback concerns, or untested scope: the race; AC-011; the real `publish` job and the token have never run; `DEC-006`; `API-23`. The npm token has a 30-day expiry (`handoff.md`).

### DR-003 — Merged and tagged; the first publish failed on a path our workflow passes to npm

- Delivery round and trigger: third round, started by the code reviewer's message after `CRR-007` (2026-12-03; ticket branch `65269309ca`, tested head `b5ed7b1d28`). It completes the Solution Designer's `DR-002` release request.
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (`API-REV-004`, Pass, 93%), `api-e2e-test-review-report.md` (`CRR-007`, Pass), `code-review-report.md` (`CRR-006`, failure origin of `CR-007`).
- Prior authoritative result: `DR-002`, `Blocked` before the merge by the failed devkit test.
- Current authoritative result: finalization complete (`c7810e742c` on `origin/personal`, `verify` on `personal` `success`); tag `application-sdk-v0.1.0` on that commit; the tag run's `verify` job `success` and its `publish` job `failure`; the four packages are not on npm. `Blocked`.
- Docs sync report: `docs-sync-report.md` (no new doc change in `DR-003`; the compatibility row of `DR-002` names `0.1.0` and is replaced by the next version's row).
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: `origin/personal` `8e1609ec00` (48 commits, server only) merged as `15b553a9f7`, no conflict; the rerun plan passes (`DEL-19`, `DEL-20`).
- Verification and finalization state: evidence `Sufficient`; Secret Gate PASS (19 commits) on the merged state; merge pushed `8e1609ec00..c7810e742c`.
- Failure: run `47093203881`, job `Publish to npm`, step `Publish the four packages in dependency order`: `npm error command git --no-replace-objects ls-remote ssh://git@github.com/tarballs/autobyteus-application-sdk-contracts-0.1.0.tgz.git` (`DEL-22`). Cause: a relative tarball path without `./` is a GitHub shorthand to npm. Classification `Ours`.
- Terminal return to the Solution Designer: not a terminal completion; none sent in this round.
- Terminal return message/reference: the round's one result goes to `api_e2e_engineer` (a release job failed on this ticket, `Ours`).
- Why this delivery revision was recorded: the tag was pushed and the publish failed.
- Next recipient/action: `api_e2e_engineer` reproduces from a fresh start and makes the durable local check; the defect follows its failure route. Delivery then cuts `0.1.1` (the guide's fix-forward rule; the tag `application-sdk-v0.1.0` stays), merges, tags, publishes, checks the registry and AC-011, archives and cleans up. The Solution Designer's request names `0.1.0`; the number changes to `0.1.1` and the Designer is told with the completed result.
- Remaining blockers, rollback concerns, or untested scope: the publish step's `--provenance` call and the real registry login have still never run (a second defect is possible); the token's validity and scope are unproven; AC-011; `DEC-006`; `API-23`. The npm token expires 30 days after 2026-12-03.

### DR-004 — 0.1.1 published and verified from the registry; the ticket is complete

- Delivery round and trigger: fourth round, started by the code reviewer's message after `CRR-011` (2026-12-03; ticket branch `ecd09845ac`). It completes the Solution Designer's release request.
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (`API-REV-007`, Pass, 90%), `api-e2e-test-review-report.md` (`CRR-011`, Pass), `code-review-report.md` (`CRR-009`, Pass: `CR-008` resolved).
- Prior authoritative result: `DR-003`, `Blocked`: the first tag's `publish` job failed (a relative tarball path).
- Current authoritative result: `Delivery Completed`. `origin/personal` `d3205f3ec9` merged and rerun; version step `0.1.1`; merged `d05a365fff`; `verify` on `personal` `success`; tag `application-sdk-v0.1.1` → run `47123092185` `verify` and `publish` `success`; the four packages on npm with provenance, equal to the verified tarballs; `pnpm application-sdk:verify-packed --registry` passes; AC-011 proven from an empty folder against the released `v1.5.15-beta.8`.
- Docs sync report: `docs-sync-report.md` (`DR-004` section: the compatibility row, one pnpm sentence, `RELEASE.md` step 5).
- Handoff summary: `handoff-summary.md`
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: see the report's "DR-004 Integration Refresh"; `DEL-24`, `DEL-25`.
- Failures in this round: one platform failure (the artifact upload's `ECONNRESET` on the ticket branch's verify run), rerun once, `success` (`DEL-26`). No failure of ours.
- Terminal return to the Solution Designer: `Delivery Completed`
- Terminal return message/reference: the message to `/solution_designer` after this record is pushed.
- Why this delivery revision was recorded: the publication and the registry check, the ticket's definition of done.
- Next recipient/action: the Solution Designer verifies the receipt, returns `Terminal`, and tells the autobyteus-36 designer that the packages are on npm (at `0.1.1`, not `0.1.0`); the Solution Designer owns the requirement text that names `0.1.0` (AC-011) and sends the follow-ups when the ticket leaves the team (`FU-006` is Delivery's, unsent).
- Remaining blockers, rollback concerns, or untested scope: `DEC-006` (macOS and Windows default discovery proven by unit tests only); `API-23` (a live Codex run when the terminal closes); the npm token expires about 2027-01-02, and npm ends 2FA-bypass tokens around January 2027: the switch to trusted publishing is the Solution Designer's separate revision.

