# Delivery / Release / Deployment Report — application-sdk-npm-publishing (autobyteus-45)

Current delivery revision: `DR-003` (resumes the Solution Designer's `DR-002` release request after the failure route fixed the devkit test). The round merged the ticket into `origin/personal` (`c7810e742c`), passed every check before the tag, tagged `application-sdk-v0.1.0` and pushed it; the tag's `verify` job passed and its `publish` job failed at the first `npm publish` because of a defect in our workflow. Nothing is on npm. The round ends `Blocked`. Earlier rounds are kept where they still hold and marked `DR-001` or `DR-002`.

## Release / Publication / Deployment Scope

- Repository finalization of the ticket into `origin/personal`: `DR-001` merged the ticket (`1dac456a3c`); `DR-003` merged the rest of it (`c7810e742c`: the release preparation, the devkit test fix and the base refresh).
- The AutoByteus app release (`v*`): not part of this ticket (`v1.5.15-beta.8` was released from another machine).
- The publication of the four SDK packages at `0.1.0` with the `application-sdk-v*` workflow and the registry check AC-011: the Solution Designer's request, with Ryan's go ("everything is setup on github now try", 2026-12-03). The tag is pushed; the publication failed (below).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` of the ticket branch at `15afd6528f` (the section "Application SDK packages (npm)" on top of `origin/personal` at `0aa999bdc2`); re-read after the `DR-002` base refresh. Not created by this delivery.
- Deviations from the guide and why:
  - The guide's "Finalization Target" names the main checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`; on this node the user's checkout is `/home/autobyteus/workspace/autobyteus-workspace`. Same rule, different path.
  - `DR-001`: the guide's pre-merge audit ("reruns something only when… new base commits came in: the merge's rerun plan") was followed: the plan is below.
  - `DR-002`: before the merge and the tag, delivery ran the workflow's `verify` steps locally in addition to the guide's dry run in CI, because a published npm version cannot be taken back. One of them found the failure below; the CI dry run on the same preparation passed.
  - `DR-003`: step 1 of the guide ("on a finalize branch") was done on the ticket branch (`DR-002`), so that the dry run on the ticket branch covered the preparation; the merge followed the guide's finalization commands unchanged.
- Proposed guide fixes, and whether the user agreed: for the SDK section, `None` yet: the failure of `DR-003` (below) is an escape whose check belongs at the earliest stage that can reproduce it (API/E2E decides: a local check, as the guide's triage rule says), not a new step in the guide. One wrong sentence outside it is recorded as follow-up `FU-006` ("a complete release has 23" assets; the table adds up to 27), not edited here.
- Guide-governed text changed by the release preparation (`15afd6528f`, not merged yet): the `RELEASE.md` sentence that called the committed minimum `1.5.15-beta.7` a development value was removed, because the first release writes the real value.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (ticket folder)
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-003`
- Notes: the ticket stays in `tickets/in-progress/` on purpose: its definition of done includes the publication and AC-011.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` at `5dd41fbd33`
- Latest tracked remote base reference checked: `origin/personal` at `f63dbee98d` (fetched 2026-12-02 about 20:55 UTC; re-fetched before each push, see Repository Finalization)
- Base advanced since bootstrap or previous refresh: `Yes` (58 commits; none touched the four packages, `scripts/application-sdk/`, `pnpm-lock.yaml`, the root `package.json`, the sample applications or `DESIGN.md`)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree held no uncommitted ticket file: `git status --porcelain` showed only untracked `dist/` folders and two symlink stat changes that `git diff` cleared)
- Integration method: `Merge` (`git merge --no-ff origin/personal`, merge commit `c7b26a0069`; automatic, no conflict)
- Integration result: `Completed`
- Rerun plan for the integrated base commits (TESTING.md "Rerun by impact", after a base refresh):
  - Commit validated before the merge: `33a8e1e647` (code commit `469f029b11`; API/E2E tested head `accb11f6c3`; they differ from `33a8e1e647` in ticket documents and evidence only). Merge commit: `c7b26a0069`.
  - Sets: **own** = 45 files outside `tickets/` (`git diff --name-only 5dd41fbd33 33a8e1e647 -- . ':!tickets'`); **incoming** = 251 files outside `tickets/` (`git diff --name-only 33a8e1e647 c7b26a0069 -- . ':!tickets'`: server tests 103, web tests 53, Electron 23, public launcher scripts 12, server `src` 9, and so on); **both** = `RELEASE.md` and `TESTING.md` only. Conflicts resolved by hand: none. Product behavior a resolution decided: none; one text correction (the duplicate `TESTING.md` rule number, below).
  - Group 1, cheap gates: `pnpm -C autobyteus-server-ts typecheck` Pass (production 0, test-file errors 969 in 298 files = baseline, `DEL-01`); `pnpm -C autobyteus-web typecheck` Pass (production 0, test-file errors 85 in 35 files = baseline, `DEL-02`); `pnpm check:contract-dist` Pass (a contract package changed on the ticket side, its `package.json` metadata, `DEL-03`). `codegen:check` not run: no GraphQL operation and nothing under `autobyteus-web/generated/` changed on either side.
  - Group 2, tests of both sides and the hand resolution: the two files both sides changed are documents; no test reads them. The one hand edit is `TESTING.md` (the ticket's rule `12` and the base's rule `12` collided; the ticket's became `13`, and its layer row's link follows). `python3 scripts/check_repository_artifact_hygiene.py` Pass and `python3 scripts/check_licensing.py` Pass (`DEL-13`).
  - Group 3, the ticket's own tests that exercise an incoming file: the incoming base changed the server's `standalone-host-config-materializer.ts`, `app-config.ts`, `app-config-setting-policy.ts` and `tests/setup/*`, which the standalone host and the server integration layer use. Rerun: `pnpm -C autobyteus-server-ts test:integration:prepare` (server rebuilt 21:01, frontend SDK, devkit, Brief Studio package; `DEL-04`); the ticket's only server-layer test, `standalone-package-portable-defaults.integration.test.ts`: `Tests 10 passed (10)` (`DEL-08`); `application-framework-boundaries.test.ts`: `Tests 20 passed (20)` (`DEL-09`); the ticket's own unit specs, all of them: devkit `pnpm test` `# pass 72` `# fail 0` (`DEL-05`), `application-sdk-release.test.mjs` `# pass 13` (`DEL-06`), `test_application_sdk_release_workflow.py` `Ran 7 tests` `OK` (`DEL-07`); the devkit on the merged real server folder: controller validate, host, GET 200, IPC stop in 27 ms, port refused (`DEL-10`), `start` in a pseudo-terminal closed, 0 engine and 0 devkit processes after 211 ms (`DEL-11`), Brief Studio and Socratic Math Teacher `build` and `validate` exit 0, Brief Studio `start` and `dev` GET 200, source edit restarted the host, Ctrl-C left 0 processes and a refused port (`DEL-12`).
  - Group 4, the incoming tests that exercise a ticket file: the incoming web probes `application-page-isolation-probe.mjs` and `application-configuration-probe.mjs` read the devkit's `esbuild` and the frontend SDK `dist/` (neither changed by the merge; the devkit's dependency list is the ticket's, and `esbuild` is still in it: `createRequire` from `autobyteus-application-devkit/package.json` resolves `esbuild` on the merged state, which is the one line of those probes that reaches a ticket file). They were not rerun: they need a browser and a built web app, and nothing they read changed between the two sides. The incoming server E2E files `application-configuration.e2e.test.ts` and `application-page-isolation.e2e.test.ts` do not import a ticket file.
  - What stands (reused): the SDK package tests (no file of the three packages changed on either side; IMP-02), API-12, API-13 and API-14 to API-17b (they run the released beta.7 and v1.5.14 engines, not this server), API-10, API-10b, API-20, API-20d and API-20e (the packed packages and the docs; `pnpm-lock.yaml`, the four packages' sources and the workflow are the same on both sides), API-01 and API-22 (fresh-clone builds of the unchanged package set, lockfile and desktop job inputs), API-M1 and IMP mutation checks. No incoming change reaches them.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes` (the merge was committed and the rerun plan finished before the first documentation edit other than the one-line `TESTING.md` correction, which the plan needed to find)
- Handoff state current with latest tracked remote base: `Yes` (to be rechecked before each push)
- Blocker (if applicable): None

## DR-002 Integration Refresh

- Ticket branch at the start of the round: `3bbea465ae`. Latest tracked base: `origin/personal` at `0aa999bdc2` (`v1.5.15-beta.8`).
- Merge: `git merge --no-ff origin/personal` → `e22a5e8359`, no conflict. The merged tree equals `origin/personal` except three ticket documents, so no code of the ticket's own side was unmerged and no rerun plan beyond the release's own checks was needed. The incoming commits since `DR-001` touched no publish-relevant path (the four packages, `scripts/application-sdk/`, the workflow, `pnpm-lock.yaml`).
- Release preparation: `pnpm application-sdk:version 0.1.0` printed `The four packages and the starter's ranges are at 0.1.0; the minimum AutoByteus version is 1.5.15-beta.8.` Committed as `15afd6528f`: `autobyteus-application-devkit/src/engine/minimum-autobyteus-version.ts` (the only file the step changed), the compatibility row `| 0.1.0 | 5 | 6 | 7 | 1 | 1.5.15-beta.8 |` in `docs/custom-application-development.md`, and the one `RELEASE.md` sentence. Pushed to the ticket branch after the Secret Gate (PASS, 7 commits).
- Base moved during the round: `origin/personal` `0aa999bdc2` → `76205fcfb3` (other tickets' commits). Outside `tickets/` they change 28 files, all server tests, test helpers and one server doc; none under the four packages, `scripts/application-sdk/`, the workflow, `pnpm-lock.yaml`, `package.json`, `RELEASE.md`, `TESTING.md` or the application guide. The resumed round merges the latest base and plans its reruns then.

## DR-003 Integration Refresh

- Entry: the code reviewer's message that `CRR-007` (test-code review after `API-REV-004`, Pass 93%) resolved `CR-007`, the race that failed delivery's pre-tag run in `DR-002`. Ticket branch head `65269309ca`; tested head `b5ed7b1d28`; fix commit `27d0c1a6f8` (test-only). Product source unchanged since `df62bd338f`.
- Base: `origin/personal` `8e1609ec00` (48 commits since `DR-002`, 71 files outside `tickets/`: the server's agent-execution code, its tests and docs, none under the four packages, `scripts/application-sdk/`, the workflow, `pnpm-lock.yaml`, `package.json`, `RELEASE.md`, `TESTING.md` or the application guide). Merged: `git merge --no-ff origin/personal` → `15b553a9f7`, no conflict.
- Rerun plan (TESTING.md "Rerun by impact"). Sets: own = 7 files outside `tickets/` (the devkit's CLI-engine test and two helpers, `TESTING.md`, `RELEASE.md`, the guide's row, the devkit's minimum), incoming = 71 files (server), both = none. Conflicts: none.
  - Cheap gates: `pnpm -C autobyteus-server-ts typecheck` Pass (production errors 0, test-file errors 965 in 296 files = baseline 965 in 296); `pnpm check:contract-dist` Pass.
  - The ticket's checks that touch an incoming file (the server's standalone host and import graph): the standalone portable-defaults integration test `Tests 10 passed (10)`; the architecture boundary test `Tests 20 passed (20)` (after `test:integration:prepare`).
  - The release's own checks, always: `pnpm application-sdk:verify --tag application-sdk-v0.1.0` (also on the merge commit), the devkit suite `# pass 72` `# fail 0` with the case that failed in `DR-002` `ok 29`, the release-script test (13) and workflow test (7), `pnpm application-sdk:verify-packed` (npm, pnpm 10.28.2, 11.29.0, 12.25.1), licensing, hygiene, Secret Gate. All pass (`evidence/DEL-19`, `DEL-20`).
  - Reused: API/E2E's rounds 3 and 4 (the fix's own evidence, `API-27` to `API-34`) and `DR-001`/`DR-002` evidence for everything the merge did not touch.
- Second refresh: while this round's records were written, `origin/personal` moved to `59294f2dde` (autobyteus-721: two Windows workflows, the release-trust script and its test, `TESTING.md`, `docs/design-cases.md`; none of the SDK workflow, the four packages, `scripts/application-sdk/` or the lockfile). Merged (`git merge --no-ff`), no conflict; `TESTING.md` rule numbers 1 to 13 are unique. Rerun: the cheap gates only (`DEL-23`: `application-sdk:verify --tag`, release-script test 13, workflow test 7, licensing, hygiene, Secret Gate), all pass; the incoming files meet none of this ticket's.
- Post-integration verification result: `Passed`.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (round 2, `API-REV-002`, Pass, final confidence 93%, every category at least 93%; the 95% target is not met and the report names why: the gap needs the registry after the first publication, a macOS or Windows machine and a Codex credential, none of which this environment has); `code-review-report.md` (`CRR-004` Pass, average 9.49, every category at least 9.4); `api-e2e-test-review-report.md` (`CRR-005`, Not Applicable: API/E2E changed no durable test file, and the reviewer confirmed that `verify-packed-packages.mjs` with the devkit tests is the durable check for CR-005, CR-006 and QR-003); the GitHub `verify` run `46960679223` on `accb11f6c3` (success; `publish` skipped); and the delivery rerun plan above (`DEL-01` to `DEL-13`). I opened the files named by the critical cases, not only the report's summary.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement (`Proven`/`Not Proven`/`User Check`/`Accepted Risk (DEC-*)`) |
| --- | --- | --- | --- |
| AC-001 | API-10, API-10b, API-10c, API-01, API-19, API-M1: `API-10-r2-…aged-registry.log`, `API-10b-r2-…fresh-registry.log`, `API-10c-r2-…entries.log`, `API-M1-…runs.log`, `API-19-r2-github-verify-run.log` | starter files `.gitignore` (three entries, no stray `gitignore`) and `pnpm-workspace.yaml`; `Done in 2.1s using pnpm v11.29.0`, `Done in 339ms using pnpm v12.25.1`; `esbuild's install script ran … YES` on pnpm 10.28.2, 11.29.0 and 12.25.1; `all four at 0.1.0, Apache-2.0, no workspace: or autobyteus-server-ts dependency`; the tarball lists `templates/basic/gitignore` and `pnpm-workspace.yaml`; the mutation that removes the approval fails with `ERR_PNPM_IGNORED_BUILDS`, the one that restores `.gitignore` fails with `the tarball has no package/templates/basic/gitignore`; the runner's log shows the pnpm 11 and 12 legs. The registry here is a local stand-in; the real registry is AC-011 | Proven (before the publication) |
| AC-002 | API-10, API-11 | `pack` exits 0 and writes `dist/importable-package/applications/<id>/` with no installation discoverable, on the npm and the pnpm starters | Proven |
| AC-003 | API-12, API-R2; `DEL-08` | `Using AutoByteus 1.5.15-beta.7 at …` then `Package is valid`; the engine-only defect fails with `Application slot 'draftingTeam' has unknown package runtime 'null'.` (exit 1) while `--target package` exits 0; the portable-defaults integration test passes again on the merged server (10 of 10) | Proven |
| AC-004 | API-11, API-21 | `validate`, `dev` and `start` exit 1 with the one-line "No AutoByteus installation found…" message and no stack trace | Proven |
| AC-005 | API-14, API-15, API-16, API-17b; `DEL-10`, `DEL-11`, `DEL-12` | host log lines `IPC stop`, `received SIGHUP`, `net.Server.close`, `exit event code=0`; 0 engine and 0 devkit processes and a refused port after Ctrl-C, SIGTERM, `kill -9` of the devkit and a closed pseudo-terminal (123 ms on the released engine); the same on the merged server folder (211 ms). A failing rebuild keeps the previous package | Proven |
| AC-006 | API-17, API-17b | `dev --host studio` imports, reloads after an edit and leaves the node untouched once the node's credential reaches it; without it the command ends `HTTP 401` exactly as the base does (the Studio client files are byte-identical to the base; `FU-004`) | Proven (as today) |
| AC-007 | API-13 | against the real v1.5.14: `This devkit needs AutoByteus 1.5.15-beta.7 or later; … is 1.5.14. Update AutoByteus.` for `validate`, `dev` and `start`, exit 1 before any engine line | Proven |
| AC-008 | API-18, API-02b, API-R1, API-R3, API-22; `DEL-01`, `DEL-02`, `DEL-03`, `DEL-12` | both sample applications build and validate (`Package is valid`), Brief Studio starts and develops against the workspace server, contract `src` diff 0 files, typechecks at their baselines, contract `dist/` equal to its source, on the merged state too | Proven |
| AC-009 | API-01, API-02, API-19, API-M1, API-R4; `DEL-07`, `DEL-13` | `RELEASE.md` has the section; run `46960679223`: `Verify the four packages` success, `Publish to npm` skipped, 0 credential-like lines in 2053 log lines; the Secret Gate passes (20 commits at that time, 24 now with the merge; `DEL-13`); the workflow test (7) passes; the mutation checks show the dry run fails on a missing build, a `workspace:` leak or a missing starter file | Proven |
| AC-010 | API-20, API-20c, API-20d, API-20e, API-10b | the docs' commands run literally from an empty folder on the default pnpm of today (12.25.1) and on 10.28.2: create, install, build, validate with and without the installation, literal `pnpm dev` (its documented exit 1 without Chrome or Edge), `pnpm dev --no-open`, `pnpm start`, the CI recipe, an import through the GraphQL call; a headed window shows the served page and closes with Ctrl-C | Proven. The Minimum-AutoByteus cell is the intended placeholder until the first release |
| AC-011 | none yet | the four packages are still not on npm (`npm view` → `E404` for all four, after the tag run, 2026-12-03 11:13 UTC) | Not Proven: the publication failed (below); Delivery checks it after the packages are published |
| Accepted risk `DEC-006` (macOS and Windows default discovery) | the locator unit tests (`autobyteus-installation.test.mjs`, 72 devkit tests pass on the merged state) | the standard-location rules are path checks proven by unit tests; the explicit path and the variable work on every system | Accepted Risk (DEC-006), listed in the requirements doc |

- Not tested and not an acceptance criterion (named so nobody reads silence as proof): `API-23`, a live Codex run when the terminal closes (the test vault has no OpenAI key; the close path itself is proven with the real server and the released engine). No `DEC-*` covers it; the code review named it as a residual risk, and it keeps no critical criterion unproven. Also untested: the Settings import dialog (its GraphQL call is proven), a real Chrome or Edge brand (Chromium stands for it), the managed Linux desktop installation (`FU-002`), and the incoming web probes of group 4.
- `DR-003` evidence judged: `Sufficient` for the finalization and for the tag's `verify` job. `API-REV-004` (Pass 93%) and `CRR-007` (Pass) close `CR-007`: the failed case is deterministic with the watcher forced late, each wait is needed (removing any one brings the failure back), a fresh clone passes 72 of 72 and the runner that failed passes. Delivery's own rerun passes (`DEL-19`, `DEL-20`), and so does the `verify` run on `personal` at the merge (`DEL-21`).
- More evidence requested (from whom, what, result): the publish step's invocation was never exercised against the real npm before the tag: requested from `api_e2e_engineer` in `DR-003`'s result (below)
- User check needed: `No` for the finalization. The first publication needs the owner's own accounts (npm organization, token); that is the owner's setup, not a check of behavior API/E2E could not reach.
- User check reference, when needed: not applicable
- Re-verification after later re-integration: `Not needed` so far (see Repository Finalization for the re-fetch before the push)

## Release Decision

- Decision: publish the four SDK packages at `0.1.0` (`DR-002`); no AutoByteus app release by this ticket.
- Decided by: Ryan's go, relayed by the Solution Designer in its "Release Requested" message of 2026-12-03 ("everything is setup on github now try"). The go stands.
- `DR-003`: the user's "please continue" (2026-12-03) after delivery's report that the publication was held, and the code reviewer's message that the held check is fixed. The fix of the failure below goes through the normal route and then needs a new version, which the guide prescribes ("fix forward"); the tag `application-sdk-v0.1.0` is not moved.
- The user at this node was told of the failure, the risk of publishing anyway and delivery's recommendation to fix first, and was asked to choose (2026-12-03). The answer was "Sorry for the interruption please continue", which delivery took as continuing its stated plan: hand the failure to API/E2E, publish nothing.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `TESTING.md` (rule renumbered `12` → `13` after the merge), `README.md` (pointer), `autobyteus-server-ts/docs/modules/applications.md` (engine entry subsection)
- No-impact rationale (if applicable): not applicable

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No, deliberately`
- Archived ticket path: not archived; the ticket stays at `tickets/in-progress/application-sdk-npm-publishing/` until `DR-002` publishes and checks the registry (the ticket's definition of done), as the multi-round tickets of this repository do (`followups-685`)

## Version / Tag / Release Commit

- Version `0.1.0` for the four packages; minimum AutoByteus version `1.5.15-beta.8`.
- Merge commit into `personal`: `c7810e742c` (`DR-003`; `DR-001`'s merge was `1dac456a3c`).
- Tag: `application-sdk-v0.1.0`, annotated (`86d6aad017`), on `c7810e742c`, pushed 2026-12-03 11:09 UTC. It started `Application SDK Release` run `47093203881` and no other workflow. The tag published nothing: the run's `publish` job failed at its first `npm publish`.
- The tag stays. `RELEASE.md` ("Never move or delete a published tag", "Acting on it": "The tag's content is at fault … Fix the problem on `personal` and cut the next version") and the delivery skill ("Fix forward with the next version") do not allow moving it, and a re-dispatch or a rerun would check out the same tag and fail the same way. The release that follows is `0.1.1` (the next patch; the guide's major/minor rule is for contract or engine-entry breaks), tag `application-sdk-v0.1.1`. `0.1.0` was never on npm; its compatibility row will be replaced by the `0.1.1` row.

## Repository Finalization

`DR-003` finalization (2026-12-03): the base refresh `15b553a9f7` and the delivery evidence were pushed to the ticket branch (`2e32739302`; GitHub started no run because the push changed no path the workflow filters on). `origin/personal` was `8e1609ec00` at the base refresh, at the Secret Gate (19 commits, PASS) and immediately before the push. `finalize/application-sdk-npm-publishing` created from it, `git merge --no-ff codex/application-sdk-npm-publishing` → `c7810e742c` (the merged tree equals the ticket branch), pushed `8e1609ec00..c7810e742c HEAD -> personal`. The verify run on `personal` at that commit: `47091893773`, `success`, `Publish to npm` skipped (`DEL-21`). The ticket branch was then fast-forwarded to `c7810e742c` and this round's records were committed on it and pushed to the ticket branch and to `personal` (documents only). The user's checkout `/home/autobyteus/workspace/autobyteus-workspace` (on `personal`) is brought to the record commit with `git merge --ff-only origin/personal`; its own uncommitted state is not touched.

`DR-001` finalization, below. `DR-002` pushed only the ticket branch (`3bbea465ae..15afd6528f`, then this record); it did not change `origin/personal` and did not touch the user's checkout.

- Bootstrap context source: the Solution Designer's handoff (`handoff.md`): worktree `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`, branch `codex/application-sdk-npm-publishing`, base and finalization target `origin/personal`
- Ticket branch: `codex/application-sdk-npm-publishing`
- Ticket branch commit result: `Completed` (the base-refresh merge `c7b26a0069`, then the delivery documents commit `f1144e6903`)
- Ticket branch push result: `Completed`: `33a8e1e647..f1144e6903` to `origin/codex/application-sdk-npm-publishing`, after the Secret Gate over `origin/personal..HEAD` (25 commits: `secret gate: PASS (no secrets found)`). GitHub started no run for this push: the push changed none of the workflow's filtered paths (`release-application-sdk.yml` runs on a branch push only when a package, `scripts/application-sdk/`, the workflow or the lockfile changed)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`: `origin/personal` was `f63dbee98d` at the base refresh, at the Secret Gate before the push of the ticket branch, after creating the finalize branch and immediately before the push of the merge
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed`: `finalize/application-sdk-npm-publishing` created from `origin/personal` (`f63dbee98d`)
- Merge into target result: `Completed`: `git merge --no-ff codex/application-sdk-npm-publishing` → `1dac456a3c`; the Secret Gate on the merged state (`scripts/check_secrets.sh`, 26 commits) passed
- Push target branch result: `Completed`: `f63dbee98d..1dac456a3c HEAD -> personal`; then this record on top (the commit id is in `delivery-revision-record.md`)
- User's checkout of the target branch (path): `/home/autobyteus/workspace/autobyteus-workspace`, on `personal`, no commit the remote lacks: `Updated to 1dac456a3c` by `git merge --ff-only origin/personal` (exit 0); it is brought to the record commit the same way. Its own uncommitted state is untouched (two symlink stat entries and the untracked `.claude/`, `task-plans/`, `web-ui-sites/` and `autobyteus-application-sdk-contracts/dist/`). The stale `.git/index.lock` that blocked this update on 2026-11-21 to 2026-12-01 was not there this time
- Repository finalization status: `Completed`
- Blocker (if applicable): None

## Release / Publication / Deployment

- Applicable: `Yes` (the SDK publication is the ticket's purpose); `No` for the AutoByteus app release
- Method: `Project Release Guide` ("Application SDK packages (npm)"): `pnpm application-sdk:version`, merge, tag `application-sdk-vX.Y.Z`, the `release-application-sdk.yml` workflow (`verify`, then `publish` from the protected environment), then `pnpm application-sdk:verify-packed --registry`
- Method reference / command: `RELEASE.md`, "Application SDK packages (npm)", steps 1 to 5
- Steps reached in `DR-003`: version and row (done in `DR-002`), merge, verify on `personal`, tag, push the tag, watch. Not reached: a published package, the registry check, AC-011.
- `DR-002`'s failed check (`CR-007`, the race in the devkit test): resolved by the failure route (`API-REV-003` to `API-REV-004`, `CRR-006`, `CRR-007`). The tag's `verify` job ran the same suite on the runner: `# pass 72` `# fail 0`, case 29 `ok`.
- Prerequisites re-read before the tag (read-only): environment `npm-publish` with the tag policy `application-sdk-v*` only; a secret named `NPM_TOKEN` (created 2026-12-03T06:01:43Z; value never read); the four packages `E404`; no `application-sdk-v*` tag.
- Pipelines triggered by the tag: `Application SDK Release` run `47093203881` (event `push`, ref `application-sdk-v0.1.0`, commit `c7810e742c`): `Verify the four packages` `success`; `Publish to npm` `failure` at the step `Publish the four packages in dependency order`. No other workflow started.
- Registry after the run: `npm view` of all four packages → `E404`. Nothing was published, so nothing needs deprecating.
- Token handling: the one log line that names the token is the step's env block, `NODE_AUTH_TOKEN: ***` (masked by GitHub); the failed step's log has 34 lines and no other line names it. The failure happened before npm authenticated, so this round says nothing yet about the token's validity or its permissions.
- Published artifacts checked against what the release should produce: not applicable (nothing published)
- Release/publication/deployment result: `Blocked` (the publish job failed; `Ours`)
- Release notes handoff result: `Not required`
- Blocker: a defect in `.github/workflows/release-application-sdk.yml` (below). Classification: `Ours`. Recipient: `api_e2e_engineer`.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| `DR-002`: local check before tagging, `pnpm -C autobyteus-application-devkit test`, case 29 | `Ours` (the test edited a file before `dev`'s watcher was up) | `not ok 29 - Ctrl-C on dev and on start force-stops an engine whose close never yields`; `Timed out waiting for dev restarted into the wedged engine` | Handed to `api_e2e_engineer` in `DR-002` | Resolved: `CR-007`, `API-REV-004`, `CRR-007`; the case passes in delivery's run (`DEL-20`) and on the runner (`DEL-21`) |
| `DR-003`: run `47093203881` on the tag `application-sdk-v0.1.0`, job `Publish to npm`, step `Publish the four packages in dependency order` | `Ours` (our workflow; the same commit fails again, so a rerun is not offered) | `npm error code 128`; `npm error An unknown git error occurred`; `npm error command git --no-replace-objects ls-remote ssh://git@github.com/tarballs/autobyteus-application-sdk-contracts-0.1.0.tgz.git`; `npm error git@github.com: Permission denied (publickey).`; `##[error]Process completed with exit code 128.` | Handed to `api_e2e_engineer` (this round's result) | Pending: the fix, then the next version |

Cause of the second row. The publish step builds the tarball path as `tarballs/<base>-<version>.tgz` (a relative path with no `./`, from the `Download the verified tarballs` step, `path: tarballs`) and runs `npm publish "${tarball}" --access public --provenance`. npm reads `tarballs/<name>.tgz` as the GitHub shorthand `user/repo` and tries to clone it over ssh. Checked with npm's own parser (`DEL-22`): `tarballs/…tgz` → `git (hosted github: tarballs/…)`, `./tarballs/…tgz` → `file`, an absolute path → `file`. The `verify` job's dry run passes a path from `${RUNNER_TEMP}` (absolute), so it passed, and the workflow test uses a fake `npm` and asserts the wrong call (`^publish tarballs/<base>-0\.1\.0\.tgz --access public --provenance$`), so it passed too. Neither could see it. The `--provenance` option (and the real registry login) cannot be dry-run, so the first real publish can still show a second defect; the resumed round expects that and stops at the first failure.

What the resumed round does, after the fix and the next version: `pnpm application-sdk:version 0.1.1` on a finalize branch (writes the four versions, the starter's ranges and the minimum), replace the `0.1.0` compatibility row with `0.1.1`, push the ticket branch and confirm its `verify`; merge; confirm `verify` on `personal`; tag the merge commit `application-sdk-v0.1.1`; watch `verify` and `publish`; `pnpm application-sdk:verify-packed --registry` and `npm view` with provenance; AC-011 from an empty folder with the released `v1.5.15-beta.8` as the installation; archive; update the user's checkout; clean up. A bad published version is deprecated, never unpublished, never re-tagged.

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing`
- Worktree cleanup result: `Not required` in this round: kept until the publication and AC-011 are done (the fix and the next version are still to come)
- Worktree prune result: `Not required`
- Local ticket branch cleanup result: `Not required` (kept with the worktree); the local `finalize/application-sdk-npm-publishing` branch was deleted after the ticket branch was fast-forwarded to the merge commit
- Remote branch cleanup result: `Not required` (the pushed ticket branch stays until the ticket is archived)
- Blocker (if applicable): None. The untracked `dist/` folders in the worktree (the four packages, the two samples) are build output, never committed.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

- Classification: a failed release pipeline job after the tag, `Ours` (a defect in our workflow); none of `Design Impact` / `Requirement Gap` / `Unclear` at this point
- Recommended recipient: `api_e2e_engineer`
- Why final handoff could not complete: nothing is published; the publish job's defect must be reproduced, fixed and turned into a durable local check, and the release re-cut as the next version

## Release Notes Summary

- Release notes artifact created before verification / acceptance: none
- Archived release notes artifact used for release/publication: none
- Release notes status: `Not required`

## Deployment Steps

None: this repository deploys no hosted service, and nothing was published.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (the developer's standalone data directories keep location and format)
- Delivery action required: `None`
- Result and evidence: API-14 and API-15 show `.autobyteus/dev/data` and `.autobyteus/standalone-data` in the same relative places
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: not applicable

## Verification Checks

- `DR-001`: rerun plan results `DEL-01` to `DEL-13`; GitHub `verify` runs on `personal` at `1dac456a3c`: `46972334800` and `46972347786`, both `success` (`DEL-14`).
- `DR-002`: pre-publication checks (`DEL-15`), the failed devkit suite (`DEL-16`), its cause (`DEL-17`), the CI dry run `47060902738` (`DEL-18`).
- `DR-003`: rerun plan after the base refresh (`DEL-19`, script beside it), the devkit suite (`DEL-20`), the `verify` run on `personal` at `c7810e742c`, `47091893773`, `success` (`DEL-21`), the tag run `47093203881` and its failed publish step (`DEL-22`, with the parser check `DEL-22-npm-spec-parse.script.cjs`).

## Rollback Criteria

- `DR-001`'s merge `1dac456a3c` and `DR-003`'s merge `c7810e742c` publish nothing; revert on `personal` if a problem appears. The workflow's `publish` job runs only for an `application-sdk-v*` tag, so nothing on `personal` publishes by itself.
- The tag `application-sdk-v0.1.0` published nothing and stays; nothing on npm needs a rollback. After a publication, a bad version is deprecated and fixed by a new version, never unpublished (`RELEASE.md` "Recovery").

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes` for the finalization and the tag's `verify`; `No` for the release: `AC-011` is open because the publication failed. `AC-001` to `AC-010` stay `Proven` (`API-REV-004`, `CRR-007`; delivery's rerun).
- Repository finalization complete: `Yes` (`c7810e742c` on `origin/personal`)
- Applicable release/deployment/rollout complete or not required: `No` (tag pushed, nothing published)
- Applicable safe cleanup complete or not required: `Not required` this round (deliberately kept)
- Unresolved blocker: the relative tarball path in the `publish` job of `.github/workflows/release-application-sdk.yml`, and the next version it forces
- Successful terminal package eligible for return: `No`: the round ends `Blocked`, and the ticket stays open
- Terminal package sent to the Solution Designer: `No`
- Terminal message/reference: this round's one result is sent to `api_e2e_engineer`
