# Delivery coverage investigation · autobyteus-98 Round 8 (autobyteus-101) · module-dependency-r8-devkit-close-timeout

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the integrated base). Written 2026-12-14 14:37 UTC, after the base merge and before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r8-devkit-close-timeout` |
| Ticket head before the merge | `5c2080488e6e686e971e3f875cf9d21169a7ea9d`: API/E2E's Pass at `b1ee1914f9` and `5c2080488e` (documents only) on the validated product commit `62483d16e6` (the code review's commit), whose product tree equals the implementer's `36959d699f` (`git diff --name-only 62483d16e6 HEAD -- . ':!tickets'` and the same against `36959d699f` are empty, checked again on the ticket head) |
| Bootstrap base (merge-base) | `0de9c32a7c04ade59cd30a387ae02a91406ffc99` |
| New base `origin/personal`, fetched at the start of this delivery (about 14:35 UTC) | `2a697882e3493be3b0a62ad779542493ad2f7c52` (API/E2E reported the base had not moved; it has since: 3 commits, 1 merge, all autobyteus-840 records) |
| Integration | `git merge --no-ff origin/personal`, no conflict, no checkpoint commit needed (tracked tree clean). Merge commit `ad393cbc7b7d620c249bf83fb2b1e945024ba57a` (parents `5c2080488e`, `2a697882e3`) |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> <ticket head before the merge>`): 124 paths. 4 are product: `autobyteus-application-devkit/src/engine/close-within-timeout.ts` (new, import-free), `autobyteus-application-devkit/src/development/development-process-lifetime.ts`, `autobyteus-application-devkit/src/engine/autobyteus-engine-controller.ts`, and the test file `autobyteus-application-devkit/tests/autobyteus-engine.test.mjs`. 120 are this ticket's folder.
- **Incoming** (`git diff --no-renames --name-only <ticket head before the merge> <merge commit>`; identical to old base to new base, md5 of the sorted lists equal): 5 paths, all in `tickets/in-progress/autobyteus-840-windows-follow-ups/` (its requirements, handoff summary, release report, delivery revision record and one release-smoke evidence file). **No source, test, script, config, lockfile, `package.json` or guide file.**
- **Both:** none. No conflict was resolved.

## Reads that decide the groups

- The incoming set holds records of another ticket only; no code in the repository changed by this merge, so the integrated tree's code is exactly the code API/E2E validated (the four product paths plus everything else at the base `0de9c32a7c`).
- Environment inputs: `pnpm-lock.yaml`, every `package.json` (including the devkit's, still 0.4.2), `tsconfig*`, vitest, Nuxt and Prisma configs, test setup and helpers: unchanged. `git diff --stat <old base> <merge>` over `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `GLOSSARY.md`, `TEST-CATALOG.md`, the lockfile and the two `package.json` is empty.
- Lists: none of `TEST-CATALOG.md`, `released-migration-order.json` or `mobile-shell-case-ids.mjs` changed; the ticket adds no test file (its four cases are inside an existing, script-listed devkit test file), so the catalog check is the one list check.
- Known trap from this ticket's follow-ups (FU-001): a devkit test run leaves `autobyteus-application-devkit/.tmp-tests/`, which makes the module-cycle check exit 2. The folder is absent now; **delivery runs the module-cycle check before anything else, runs no devkit test, and never stages that folder**.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates on the merge commit | Run: strict `pnpm check:module-cycles` against the fetched base (devkit expected 12/28/1 at every depth, totals 93 / 228 / 262, development <-> engine gone at all three depths, 0 new); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (product diff against the new base is the four paths). |
| 1, typechecks | **Both typechecks (`pnpm -C autobyteus-web typecheck`, `pnpm -C autobyteus-server-ts typecheck`) are not rerun.** TESTING.md asks for them for a TypeScript change in any workspace package; both passed on the product tree (implementation IMP-09b and IMP-09c, reused by API/E2E). The merge changes no TypeScript, no config and no dependency, so the code they compiled is the code in the integrated tree: they stand with the commit they passed on. |
| 2 | Files in both sets | None. |
| 3 | The ticket's own tests that exercise an incoming file | None: the incoming files are records. |
| 4 | Incoming tests that exercise a ticket file | None: the incoming set holds no test. |
| 5 | Execution environment | None. |
| 6 | Lists | `pnpm check:test-catalog` (group 1). |

A large merge is not a reason to rerun, and this one is small. The devkit suite (121 of 121, API-05c), the base parity run (API-06), the eight mutants of the moved text (API-07), the SDK release workflow's verify job (API-05a), the three other SDK packages' tests, the packed devkit content, the real-engine cases (API-09b to API-09f, API-08c) and the `others` group stand with the commit they passed on.

## Guide step the plan adds: the SDK workflow's dry run (RELEASE.md, "Application SDK packages (npm)", Dry run)

The ticket changes one of the four SDK packages (the devkit), so the guide asks, before the merge, to push the ticket branch (after the Secret Gate) and confirm that its `verify` run of `.github/workflows/release-application-sdk.yml` passed (`gh run list --workflow release-application-sdk.yml --branch <ticket-branch>`, then `gh run watch <id> --exit-status`). A branch run never reaches the npm credential and publishes nothing (`publish` needs an `application-sdk-v*` tag, which this round never creates: DEC-001). It also runs, with the registry, the two legs API/E2E could not run offline: `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish-step unit test.

| Step | Plan |
| --- | --- |
| When | After the records and the archive commit are on the ticket branch (so the pushed commit is the integrated state), after `scripts/check_secrets.sh origin/personal..<ticket-branch>` passes, and before the merge into `personal` |
| Command | `git push origin codex/module-dependency-r8-devkit-close-timeout`; if the path-filtered push starts no run, `gh workflow run release-application-sdk.yml --ref <ticket-branch>` (verify only) |
| Pass | The `verify` job succeeds. A `publish` job must not exist for the run |
| Failure | Classify per the skill's Release Failures: the platform's (rerun the failed job once) or ours (hand the log lines to API/E2E, no merge) |
| After the merge | The push to `personal` starts the same verify-only workflow again (path-filtered); it is watched to completion and recorded. The remote ticket branch is deleted once its commits are on `personal` |

## Stands, with the commit it passed on

Everything API/E2E ran stands on `62483d16e6` (product tree identical on the ticket head and on the merge, since nothing but records came in): API-03 (inventory and scope), API-04 (`--ticket` module cycles, catalog, licensing, hygiene), API-05 (devkit build and test, the verify job's four builds, the other SDK packages, the packed content), API-06 (base parity), API-07 (mutants), API-08c, API-09b to API-09f (real engine), API-10 (`others`). The code review and architecture review passes stand.

Not run by anyone: an extracted released AutoByteus (TESTING.md Rule 13: none on the machine; the repository's built server was the real engine), `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish-step unit test (they need the npm registry), `web-probe` native-video-node, `pnpm release:test` (design: not applicable), a second platform (Linux aarch64 only).

## Built outputs

The strict module-cycle check reads committed trees only. No built output is used by the planned cases; the four generated `dist/` folders in the worktree (backend SDK, devkit, frontend SDK, SDK contracts) are untracked build output and are not staged.

## Refresh before the push

The base moves often. Delivery fetches again after the records are written and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
