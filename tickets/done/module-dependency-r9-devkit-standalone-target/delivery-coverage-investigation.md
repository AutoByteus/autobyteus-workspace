# Delivery coverage investigation · autobyteus-98 Round 9 (autobyteus-103) · module-dependency-r9-devkit-standalone-target

Rerun plan for delivery, by impact (TESTING.md "Rerun by impact", the version on the integrated base). Written 2026-12-14 16:57 UTC, after the base merge and before any delivery check ran. Results are in [DR-001-integration.log](evidence/DR-001-integration.log).

## Inputs

| Item | Value |
| --- | --- |
| Ticket branch | `codex/module-dependency-r9-devkit-standalone-target` |
| Ticket head before the merge | `782bce717c931b12ba6a984d443691fc15db3045`: API/E2E's Pass at `199e576185` and `782bce717c` (documents only) on the validated product commit `655c6c05bd81de64a19e734174951feda9fd465d` (the code review's commit), whose product tree equals the implementer's `094187f89386921efe378f47f57e0a5ab1e83354` (`git diff --name-only 094187f893 782bce717c -- . ':!tickets'` and the same against `655c6c05bd` are empty, checked on the ticket head) |
| Bootstrap base (merge-base) | `2bd95c6998750fdf118f10490f58db23273f50f1` (the Round 8 records commit) |
| New base `origin/personal`, fetched at the start of this delivery (16:56 UTC) | `9d476b17ddaa53c3f2742e2cd65380ae2fbaa6c2` (API/E2E validated against `2bd95c6998` and reported the same new base; seven autobyteus-840 commits) |
| Integration | `git merge --no-ff origin/personal`, no conflict, no checkpoint commit needed (tracked tree clean). Merge commit `b6bd78ed1b7dc532cacc9e0483d8106af8a2ec91`; `HEAD^1` is `782bce717c`, `HEAD^2` is `9d476b17dd` (checked right after the merge, not assumed) |

## Sets

- **Own** (`git diff --no-renames --name-only <merge-base> <ticket head before the merge>`): 126 paths. 2 are product: `autobyteus-application-devkit/src/standalone/standalone-application-target.ts` (import of `ApplicationDevelopmentProjectState` removed, input narrowed to a standalone-owned two-fact type) and the test file `autobyteus-application-devkit/tests/application-devkit.test.mjs` (five `standalone target:` cases, +67 lines). 124 are this ticket's folder.
- **Incoming** (`git diff --no-renames --name-only <merge-base> origin/personal`; the md5 of the sorted list equals the one for old base to new base): 184 paths. 183 are autobyteus-840's ticket folder (93 paths under `tickets/done/`, 90 under `tickets/in-progress/`: the folder moved to done). 1 is a long-lived doc: `autobyteus-web/docs/electron_packaging.md` (three lines about an unattended automatic update, Windows installer). **No source, test, script, workflow, config, lockfile, `package.json` or guide file.**
- **Both:** none (overlap computed with `comm`: 0). No conflict was resolved.

## Reads that decide the groups

- The incoming set holds records of another ticket and one Electron-packaging doc; no code in the repository changed by this merge, so the integrated tree's code is exactly the code API/E2E validated (the two product paths plus everything else at the old base `2bd95c6998`).
- Environment inputs: `pnpm-lock.yaml`, every `package.json` (including the devkit's, still 0.4.2), `tsconfig*`, vitest, Nuxt and Prisma configs, test setup and helpers, `.github/`, `scripts/`: unchanged (`git diff --stat 2bd95c6998 9d476b17dd` over `pnpm-lock.yaml`, `*package.json`, `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `GLOSSARY.md`, `TEST-CATALOG.md`, `AGENTS.md`, `.github` and `scripts` is empty).
- Lists: none of `TEST-CATALOG.md`, `released-migration-order.json` or `mobile-shell-case-ids.mjs` changed; the ticket adds no test file (its five cases are inside an existing, script-listed devkit test file), so the catalog check is the one list check.
- Known trap from this ticket's lineage (follow-up autobyteus-49 / Round 8 FU-001): a devkit test run leaves `autobyteus-application-devkit/.tmp-tests/` untracked, which makes the module-cycle check exit 2. The folder is absent now; **delivery runs the module-cycle check before anything else, runs no devkit test, and never stages that folder**.

## Plan

| Group | Meaning | Decision |
| --- | --- | --- |
| 1 | Cheap gates on the merge commit | Run: strict `pnpm check:module-cycles` against the fetched base (devkit expected 12/27/0 at depths 1 to 3, totals 92 / 227 / 261, `development <-> standalone` gone at all three depths, 0 new); `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog`; `scripts/check_secrets.sh origin/personal..HEAD`; `git diff --check` with other roles' captured evidence excluded; the scope oracle (product diff against the new base is the two paths). |
| 1, typechecks | **Both typechecks (`pnpm -C autobyteus-web typecheck`, `pnpm -C autobyteus-server-ts typecheck`) are not rerun.** TESTING.md asks for them for a TypeScript change in any workspace package; both passed on the product tree (implementation checks and API/E2E API-11a and API-11b, both at baseline: 0 production errors; 85 and 848 test-file errors). The merge changes no TypeScript, no config and no dependency, so the code they compiled is the code in the integrated tree: they stand with the commit they passed on. |
| 2 | Files in both sets | None. |
| 3 | The ticket's own tests that exercise an incoming file | None: the incoming files are records and one doc. |
| 4 | Incoming tests that exercise a ticket file | None: the incoming set holds no test. |
| 5 | Execution environment | None. |
| 6 | Lists | `pnpm check:test-catalog` (group 1). |

A large merge is not a reason to rerun, and this one carries no code. The devkit suite (126 of 126, API-05c), the base parity run (API-06a, API-06c, API-06d: all 50 emitted `.js` files identical to the base), the resolver mutants (API-07), the type-drift mutants (API-08), the SDK release workflow's verify job steps (API-05a to API-05h2), the real-engine journeys (API-09d to API-09f), `test:engine-config` (API-09b), the sample applications (API-09c) and the `others` group (API-10) stand with the commit they passed on.

Not run by anyone: an extracted released AutoByteus (TESTING.md Rule 13: none on the machine; the repository's built server was the real engine), `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish-step unit test (they need the npm registry; the dry run below covers them), `web-probe` native-video-node, `pnpm release:test` (design: not applicable), a second platform (Linux aarch64 only).

## Guide step the plan adds: the SDK workflow's dry run (RELEASE.md, "Application SDK packages (npm)", Dry run)

The ticket changes one of the four SDK packages (the devkit), so the guide asks, before the merge, to push the ticket branch (after the Secret Gate) and confirm that its `verify` run of `.github/workflows/release-application-sdk.yml` passed (`gh run list --workflow release-application-sdk.yml --branch <ticket-branch>`, then `gh run watch <id> --exit-status`). A branch run never reaches the npm credential and publishes nothing (`publish` needs an `application-sdk-v*` tag, which this round never creates: DEC-001, Task 103's constraint). It also runs, with the registry, the two legs API/E2E could not run offline: `pnpm application-sdk:verify-packed` and the `npm@^11.5.1` leg of the publish-step unit test.

| Step | Plan |
| --- | --- |
| When | After the records and the archive commit are on the ticket branch (so the pushed commit is the integrated state), after `scripts/check_secrets.sh origin/personal..<ticket-branch>` passes, and before the merge into `personal` |
| Command | `git push origin codex/module-dependency-r9-devkit-standalone-target`; if the path-filtered push starts no run, `gh workflow run release-application-sdk.yml --ref <ticket-branch>` (verify only) |
| Pass | The `verify` job succeeds. The `publish` job must be skipped |
| Failure | Classify per the skill's Release Failures: the platform's (rerun the failed job once) or ours (hand the log lines to API/E2E, no merge) |
| After the merge | The push to `personal` starts the same verify-only workflow again (path-filtered); it is watched to completion and recorded. The remote ticket branch is deleted once its commits are on `personal` |

## Stands, with the commit it passed on

Everything API/E2E ran stands on `655c6c05bd` (product tree identical on the ticket head and on the merge, since nothing but records and one doc came in): API-03 (inventory and scope), API-04 and API-04b (`--ticket` module cycles against the design's SD-01), API-05 (devkit build and test, the verify job's steps, the packed content), API-06 (base parity and emit comparison), API-07 and API-08 (mutants), API-09 (real engine, five journeys at HEAD and at the base), API-10 (`others`), API-11 (both typechecks). The architecture review and code review passes stand.

## Built outputs

The strict module-cycle check reads committed trees only. No built output is used by the planned cases; the four generated `dist/` folders in the worktree (backend SDK, devkit, frontend SDK, SDK contracts) are untracked build output and are not staged.

## Refresh before the push

The base moves often. Delivery fetches again after the records are written and immediately before the push. If it moved, the incoming set is computed as above and this plan gets a refresh section.
