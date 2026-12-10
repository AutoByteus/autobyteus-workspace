# Delivery / Release / Deployment Report: Computers for applications (autobyteus-752)

## Release / Publication / Deployment Scope

Finalization into `personal`; then the next AutoByteus beta that carries this change; then Application SDK 0.1.4 (npm).
No deployment and no node update by delivery. **All done: both are published.**

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as on `origin/personal` `5aa4842d0e`
- Deviations from the guide and why: (1) the beta was tagged with the Codex smoke rows failing, under the founder's
  waiver (below). (2) `verify-packed --registry` ran with corepack 0.37.0 from a scratch folder, because this Mac's 0.34.0
  cannot start pnpm 12 (FU-752-04). No build-only release run: the change touches no release workflow, Windows or Linux
  packaging, runner image, build step or gate; API/E2E ran the fresh-start build.
- Proposed guide fixes: PRL-1 (`DESIGN.md`) and PRL-2 to PRL-6 (`TESTING.md`) in `project-rule-lessons.md`; the owner
  decides. From delivery: add `python3 scripts/check_licensing.py` to the checks a ticket that adds a package or a
  `LICENSE` runs before review (`TESTING.md`); this one was first run at delivery. In `RELEASE.md`, desktop signing
  readiness: say that the check accepts only a `github.com` origin URL, so a checkout whose origin uses an SSH host alias
  runs it with a process-only `GIT_CONFIG_*` `insteadOf` rewrite.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-003`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `7d7e6b621d`
- Latest tracked remote base reference checked: `origin/personal` `5aa4842d0e`
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (the team's uncommitted notes before each merge)
- Integration method: `Merge`, three refreshes:

| Base | Merge | Conflicts | Who | Validation |
| --- | --- | --- | --- | --- |
| `dc9113da0e` (autobyteus-101, 1.5.16-beta.1) | `1f20f02568` | none | delivery | DEL-01 to DEL-08 |
| `098398976e` (autobyteus-80, 1.5.16-beta.2, SDK 0.1.3) | `45a8905c9a` | 2, and one behavior collision (run deletion) | implementation (Local Fix) | IMP-14 to IMP-34; API/E2E rounds 2 and 3 |
| `5aa4842d0e` (autobyteus-80 records) | `f25b27bd0e` | none | delivery | below |

- Integration result: `Completed`
- Rerun plan for the integrated base commits:
  - `098398976e`: delivery computed the sets (`evidence/delivery/DEL-09-base-refresh-2026-12-09.txt`: 23 files changed
    on both sides) and sent them to implementation. Implementation ran the four groups on `45a8905c9a` (IMP-14 to
    IMP-22) and again for what SR-004/005 and the later changes touched (IMP-23 to IMP-34). API/E2E reran the whole
    server E2E, the fresh-start build, the SDK `verify` steps, the apps pack, 739's live suites and CFA-01 to CFA-11.
  - `5aa4842d0e`: the incoming commits change only `tickets/` (checked with `git diff --name-only`): nothing reaches
    code, tests or builds. All results stand.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Edits after API/E2E's head `c203a92f5a`: documentation and ticket records only (the developer doc and the two SDK
  READMEs)
- Handoff state current with latest tracked remote base: `Yes`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-003, 95%), its JSON files, logs and screenshots

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, AC-005 | `API-L01-L14-cfa-r2/CFA-01.json`, CFA-06 | `starting` then `ready`; page list equals backend list; one ready event per computer, held across Stop until Enter | `Proven` |
| AC-002, AC-003 | CFA-02.json, `API-L13-r2` JSON and screenshot | View input does not arrive; Control input does; in the packaged app the computer's browser is at `example.com/cfa752control` | `Proven` |
| AC-004, AC-007 | CFA-03, CFA-04 | 5th stream 4429, removal while shown 4502, unknown and foreign `COMPUTER_NOT_FOUND` | `Proven` |
| AC-006 | CFA-04, 06, 07, 08 | every removal cause; idle at 190 s with the 3-minute limit; after a node restart one event delivered twice (FU-752-05) | `Proven` |
| AC-008 | CFA-05 | the user's and the other application's computers are not listed, shown or removable | `Proven` |
| AC-009 | `API-L11-standalone-host-r2.json` | `COMPUTERS_NEED_STUDIO`, pass true | `Proven` |
| AC-010 | `API-L12-brief-studio-sdk-012-r2.json` | the SDK 0.1.2 build enters, creates and lists | `Proven` |
| AC-011 | `API-R02-R04-fresh-clone-r2.log`, docs diff | the sample packs and validates; docs completed in delivery | `Proven` |
| AC-012 | `CFA-11.json` | container gone when the delete resolved, node count 1 to 0, page and backend lists empty, a repeated delete succeeds, stream 4404, no removed event | `Proven` |

- Also read: API-R08 (the built server's `.js` is unchanged by the last code change) and API-R09 (architecture tests
  17 files, 86 tests); the whole server E2E 149 files passed, 195 gated skips.
- Gates at `dda891f69a`: licensing consistent, hygiene pass, `application-sdk:verify` consistent, Secret Gate pass.
- More evidence requested: `None`
- User check needed: `No`
- Accepted unverified risks (`DEC-*`): none. Not observed live: `COMPUTER_REMOVED_WHILE_STARTING`, `COMPUTER_RUN_ENDED`.
- Seen in the screenshots: Chromium's `--no-sandbox` bar also shows in the app's screen view (known, FU-739-07).

## Release Decision

- Decision: `Beta`, then Application SDK 0.1.4
- Decided by: DEC-006, the Solution Designer's decision on the founder's delegation ("You decide release you are
  solution designer"). Conditions from the PM: report the `origin/personal` head and wait for its go before tagging; no
  node update; report each publication.

## Checks Before Tagging

Run on `211d405d3e` (`personal` after the finalization record). The PM gave its go for that commit.

| Check | Result |
| --- | --- |
| Licensing, repository hygiene, Secret Gate `v1.5.16-beta.2..HEAD` | Pass |
| Extensions catalog; applications listing (built node) | Pass |
| Desktop signing readiness | Pass (witness `v1.5.16-beta.1`) |
| Release smoke check | **Fail: Codex cannot run.** Claude 3/3, Grok 3/3, Antigravity 2/2, AutoByteus 2/2 pass; all three Codex rows are refused with "You've hit your usage limit ... try again at Dec 10th, 2026 9:49 AM" (`evidence/release/REL-01-release-smoke.txt`) |

**No tag.** `RELEASE.md` allows a tag only after the quota resets and the check passes, or when the user waives Codex for
this release. The waiver given for `v1.5.16-beta.2` (autobyteus-80, DEC-009) was for that release. Last release with a
passing Codex row: `v1.5.16-beta.1`. This release changes no agent runtime, skills or workspace code after beta.2; the
run lifecycle change that beta.2 shipped has had no live Codex check either.

**Waiver, Grok only** (the founder to the delivery engineer, 2026-12-09, his words: "Waive for grok"): for this beta a
Grok row that cannot run does not stop the tag. It passed 3/3 on `211d405d3e` tonight. It does not cover Codex.

**Waiver, Codex and Grok** (the founder to the delivery engineer, 2026-12-09, about 21:39, his words: "Yesss skip
both"; he was asked whether he also meant to skip Codex and have the beta now). Tagged on tonight's run: only the three
Codex rows failed (usage limit) and every other row passed, Grok included. So the one known gap of this beta is that no
live Codex run was checked; the same was true of `v1.5.16-beta.2`.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`

## Ticket State Transition

- Ticket moved to `tickets/done/computers-for-applications-752`: `Yes` (`d05c22c84a`)

## Version / Tag / Release Commit

| What | Value |
| --- | --- |
| Beta | `v1.5.16-beta.3`, annotated tag on release commit `67b8e7e0bf` (`scripts/desktop-release.sh beta --no-push`; only `autobyteus-web/package.json` changed) |
| Application SDK | `application-sdk-v0.1.4`, annotated tag on merge `ff74d9becc` (version commit `529194a63f`) |

The release commit carries the machine's default git identity, not the delivery identity of earlier release commits.

## Repository Finalization

- Bootstrap context source: `investigation-notes.md`; `RELEASE.md` Finalization Target
- Ticket branch: `codex/computers-for-applications-752`
- Finalization target remote / branch: `origin` / `personal`
- Ticket branch commit result: `Completed` (`d05c22c84a`)
- Ticket branch push result: `Completed` (Secret Gate, hygiene and licensing passed first)
- Merge into target result: `Completed`: `d2b5a00498` (`--no-ff`; its tree equals the ticket branch's), base `5aa4842d0e`
  unmoved; the three gates passed again on the merged state
- Push target branch result: `Completed` (`5aa4842d0e..d2b5a00498`)
- User's checkout: fast-forwarded `dc9113da0e` to `d2b5a00498`; no local commits, no colliding path, status unchanged
- Repository finalization status: `Completed`
- Skills repository: pull request `AutoByteus/autobyteus-skills#15` merged into `main` as `a3599a3049` (2026-12-09, merge
  commit; head `1e8ccfc`), on the founder's standing word relayed by the Solution Designer: "merge please dont ask me to
  merge". The founder's skills checkout was fast-forwarded to it.
- Pipelines on the ticket branch: Application SDK Release (verify only; publish skipped): run 48091508855 at
  `992277351e` and run 48393390832 at `dda891f69a` (`evidence/delivery/DEL-10-sdk-verify-ci-dda891f69a.txt`)

## Release / Publication / Deployment

- Applicable: `Yes`
- PM's go: given for `211d405d3e`; `personal` had not moved and no run was in flight when the beta was tagged

### Beta v1.5.16-beta.3

| Workflow | Run | Result |
| --- | --- | --- |
| Android APK Release | 48400379930 | success |
| Server Docker Release | 48400380278 | success; `autobyteus/autobyteus-server:1.5.16-beta.3` (amd64, arm64), `:beta` moved to it |
| Desktop Release | 48400380470 | success; every `latest*.yml` is newer than the six server package files |
| iOS App Store Connect Release | 48400381780 | success on attempt 2 |

- GitHub pre-release with 27 assets (`evidence/release/REL-05-beta-rollout.txt`).
- **iOS attempt 1 failure:** job "Build And Test iOS App": `xctest (14157) encountered an error (The test runner hung
  before establishing connection.)`; no test failed and the release changes no iOS file. Classification: platform
  (`RELEASE.md` names this message). Action: `gh run rerun 48400381780 --failed`; the rerun passed
  (`evidence/release/REL-04-ios-attempt-1.txt`).
- Beta notes: the generated line (it came twice; one removed) under a "Known gaps" section naming the missing Codex check.
  No ticket in this release needs an action from users.

### Application SDK 0.1.4

- Dry run on `codex/application-sdk-0.1.4`: run 48400565819, `verify` passed (`REL-03-sdk-dry-run.txt`). Compatibility
  row: manifest 5, frontend SDK 6, backend definition 7, backend bundle 1, minimum AutoByteus 1.5.16-beta.3; the
  developer docs now name 0.1.4.
- Tag run 48413551117: `verify` and `publish` passed. npm shows 0.1.4 as `latest` for the four packages; each
  `dist.integrity` equals the run's tarball; `verify-packed --registry` passed from the tagged commit
  (`REL-06-sdk-0.1.4-published.txt`). `verify` on `personal` for the same commit (run 48413536178) passed.

### Rollout

No node was updated by delivery. Desktop installs with beta updates on are offered the beta.

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: computer records `Not Affected`; the event journal's two new families
  `Directly Usable — No Migration`
- Delivery action required: `None`

## Rollback Criteria

No migration. Reverting the merge removes the feature; going back with computer events already in an application's
journal was not tested. A published SDK version cannot be withdrawn: a bad one is deprecated and fixed by a new one.

## Post-Finalization Cleanup

Done right after this record's push, only for what delivery or this ticket created:

- Ticket worktree `autobyteus-worktrees/computers-for-applications-752` and the skills worktree
  `autobyteus-skills-worktrees/autobyteus-computers-752`; the delivery worktree and scratch folder `/tmp/del752`; the
  release smoke's temp log folder.
- Local branches of the ticket, the finalize branches and `codex/application-sdk-0.1.4`.
- Left at that time: the two remote branches and API/E2E's `/tmp/a752`.

### Closing cleanup (asked by the PM before closing the Task, 2026-12-09)

- Remote branches `codex/computers-for-applications-752` (`7d43dae0c9`) and `codex/application-sdk-0.1.4`
  (`529194a63f`) deleted; both tips were ancestors of `origin/personal`.
- The Task's `/tmp` files deleted after an ownership and in-use check: `a752` (about 20 GB freed), `752-base`,
  `752-tools`, the `752-*` graph files and logs, `a752-files.txt`, `cmp752-install.log`, and the code reviewer's
  `cr752-changed.txt`, `cr752-tsc.txt`, `cr752g`. The evidence the records cite is in `evidence/`; the raw working logs,
  builds and the tested `.app` went with the folders.
- One leftover process stopped: the installed app's Prisma `schema-engine` (PID 24797, orphaned since 2026-12-08, the
  accidental `autobyteus-app dev --help` run of PRL-6), holding the sample's database in the removed ticket worktree.
- No computer container, and no volume, network or image of this Task is left. The founder's nodes and other containers
  were not touched.
- The merged branch `codex/autobyteus-computers-752` (`1e8ccfc`) on `AutoByteus/autobyteus-skills` deleted, on the PM's
  request; `main` lacked none of its commits.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release/deployment/rollout complete or not required: `Yes` (beta.3 and SDK 0.1.4 published)
- Applicable safe cleanup complete or not required: `Yes` (right after this record's push; the terminal message confirms)
- Unresolved blocker: none
- Successful terminal package eligible for return: `Yes`, after the cleanup
