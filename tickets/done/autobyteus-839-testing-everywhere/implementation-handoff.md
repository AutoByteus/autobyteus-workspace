# Implementation Handoff — autobyteus-839 (one testing approach in Lead Radar, Proofline and the website)

T = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere`

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review not selected (Medium / Low, direct route), per `handoff-architecture-design-complete.md`.
- Requirements doc: `T/requirements-doc.md` (approved, SR-001)
- Investigation notes: `T/investigation-notes.md` (R1–R20)
- Solution revision record: `T/solution-revision-record.md` (SR-001, SR-002, SR-003)
- Design spec (required on every route): `T/design-spec.md` (SR-003)
- Supplemental task artifacts: `T/testing-approach-proposal.md`, `T/follow-ups.md` (FU-001, FU-002 absorbed by SR-003, FU-003 added this round)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: `T/handoff-design-revision-sr-003.md` (SR-003), after `T/code-review-report.md` (CRR-001: CR-001 Local Fix, CR-002 Design Impact) and `T/api-e2e-execution-coverage-report.md` (API-REV-001, Fail)

## Current Implementation Summary

Each repository has, on its branch `codex/autobyteus-839-testing`:
- a `TEST-CATALOG.md` in the main product's format, with the design's groups and "Changes that reach other features";
- every test file in `<layer>/<group>/` (moves and relative paths only);
- a reader and the check in `<test root>/others/`, run by the normal test command;
- the TESTING.md sections of Appendix A and the "What Runs" rule of Appendix B;
- the moved paths updated in the other documents.

| Repository | Worktree | Base → head | Commits |
| --- | --- | --- | --- |
| Lead Radar (public) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-lead-radar` | `93fdd25` → `4e1d1e6` | `fa4c321` moves · `650f589` catalog and check · `0e398aa` TESTING.md · `e7b6a12` DESIGN.md, RELEASE.md · `bba0c63` reader without unchecked indexes · **`4e1d1e6` What Runs from SR-003 (CR-002)** |
| Proofline (public) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-proofline` | `bed662f` → `8197053` | `18a74c3` moves and `package.json` globs · `51794da` catalog and check · `e1c9edb` TESTING.md · `b37b297` DESIGN.md · `8197053` the repository's own ticket folder `tickets/in-progress/test-catalog/` (unchanged this round) |
| Website (private) | `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing` | `5827380` → `634860b` (merged `origin/main` `6346051`) | `2406532` moves · `2a45daf` catalog, check, `vitest.config.ts` · `b23a41c` TESTING.md · `62b72bf` DESIGN.md, README.md, RELEASE.md · `5705a4f` the repository's own ticket folder · **`3e0fb1d` merge of `origin/main` `6346051` with the `apps-page` group (CR-001)** · `634860b` the ticket folder's merge evidence |

- Implementation cycle: `Rework` (round 2)
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related code-review and API/E2E revision IDs: `CRR-001`, `API-REV-001`; architecture review and delivery: `N/A`
- Triggering finding IDs: `CR-001` (Local Fix), `CR-002` (Design Impact, resolved by SR-003)

### IR-002 — this round (CR-001, CR-002)

- **CR-002, Lead Radar `4e1d1e6`.** TESTING.md "What Runs" is design-spec Appendix B "What Runs, Lead Radar" (SR-003) word for word: 21 lines replacing the 3 bullets at 127–129. Each picked group's real-node suites run one file at a time (`--no-file-parallelism`), a table names each suite's inputs, and a skipped suite or case counts as not run. Nothing else changed; lines 15–17 and 28 are as they were (IMP-33). I checked the facts it states: vitest 3.2.7 has `--no-file-parallelism`, TESTING.md:30 has "Gated suites", the phone suite's header names `build:mobile-web`, and the upgrade suite reads `AUTOBYTEUS_BASE_SERVER_DIR` and `LEAD_RADAR_110_RELEASE_FILE`.
- **CR-001, website merge `3e0fb1d`** (parents `5705a4f`, `6346051`):
  - The 5 Apps-page tests moved, relative imports only (IMP-29): `tests/server/applications/{application-listing-reader,application-listing-source,listing-signature}.test.ts` → `tests/server/apps-page/`; `tests/built/applications.test.ts` → `tests/built/apps-page/`; `tests/browser/apps-page.test.ts` → `tests/browser/apps-page/`. The server tests sit at the same depth, so they kept their imports. `shift-clock.mjs` stays in `tests/built/`: the built test names it root-relative (`resolve('tests/built/shift-clock.mjs')`), so that literal still holds. Main's own edits to `homepage-apps.test.ts`, `blog-publishing.test.ts` and `load-built-app.ts` merged into the moved paths without conflict.
  - `TEST-CATALOG.md`: group `apps-page` (folders as in the design; Proves taken from the 5 test headers), and item 11 with the design's text. The only name adjustments are that item 11 names the listing logic folder `server/applications/` and `app/utils/appScreens.ts` (the screens by listing ID, read by both the homepage gallery and the Apps page). **One addition beyond the design's text: item 2 (the phone menu or the header) also names `apps-page`**, because `tests/browser/apps-page/apps-page.test.ts` asserts the header's current-section mark, desktop and phone menu (its header lines 7–8). This follows the catalog's own rule for item lists ("tests there build, assert or read the changed thing").
  - DESIGN.md, README.md and TESTING.md: the conflicts were taken from main's side, then the branch's wording was applied again to main's new lines (IMP-30, `probes/docs_website_merge.py`): the Unit row's `tests/others/` and the catalog check, the Type check row's `tests/others/`, README's tree line, `tests/server/applications/` → `tests/server/apps-page/` in DESIGN.md and TESTING.md, and the full `homepage-apps` path in DESIGN.md "Homepage offers and app slides", which main's change to that line had replaced. A search outside `tickets/` for every old path in both move lists, and for `tests/server/(blog|auth|applications)/`, finds nothing.

**Re-authored commits.** The Lead Radar and Proofline commits were first made under the machine's default git identity, which carries this Mac's Tailscale host name. Before anything was pushed, I recommitted them under the role identity that earlier implementation commits in these repositories use (`AutoByteus Implementation Engineer <implementation-engineer@autobyteus.local>`). Trees, messages and order are unchanged. Some evidence files name the first hashes. `IMP-27` pairs every old commit with its new one and shows the trees are identical (Lead Radar `ad29678`=`e7b6a12`, `ce91ba0`=`bba0c63`; Proofline `3212643`=`b37b297`), so each result holds for the new commit. The website is private and its history uses the machine identity; its commits are unchanged.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: `design-spec.md` lines 24–25
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale:
  - Test files moved and new files were added; no product source changed.
  - The only runner changes are the ones the design names: Proofline's two globs and the website's unit `include`.
  - Every layer's test names, counts and results are equal before and after (IMP-05/13/20/24), and between the website's `main` and the merge (IMP-34).
  - IR-002 changes one Lead Radar document section and merges the website's `main`; it adds one group and no new kind of change.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes` (below)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Implementation engineer investigates, picks groups, records the plan | Each TESTING.md "Choosing The Path", "Using The Test Catalog" (Appendix A, with Appendix B's `{names}`, `{check}`, `{command}`); each `TEST-CATALOG.md` | Done. Text from `probes/docs_lead_radar.py` (shared through `probes/docs_common.py`) |
| UC-002 | API/E2E picks independently, works from the union | Same sections, "Where the record goes" | Done |
| UC-003 | Code reviewer compares picked groups with the diff | Same sections; "Keeping The Catalog True" | Done |
| UC-004 | A stray test file or a wrong catalog line fails the normal test command | Lead Radar `tests/others/test-catalog.test.ts` (`npm test`); Proofline `test/others/test-catalog.test.js` (`npm test`); website `tests/others/test-catalog.test.ts` (`yarn test`, `vitest.config.ts` include) | Pass: IMP-25, IMP-15, IMP-22 (stray file and broken line fail, naming them; restored passes) |
| UC-005 | Fast layers whole; slow layers by picked group; whole slow suites once per release candidate | Each TESTING.md "What Runs" and "After A Merge And Whole Suites"; website `RELEASE.md` "Checks Before Tagging" | Done. Lead Radar: the picked group's real-node suites one file at a time, with each suite's inputs named and a skipped suite counted as not run (SR-003, `4e1d1e6`, IMP-33). Proofline: live suite, node and link journeys by group. Website: `yarn test:browser tests/browser/<group>/`, run for `apps-page` and `homepage-apps` this round (IMP-35) |
| UC-006 | Existing tests keep running and passing, only moved | The moves (`T/moves/*.tsv`; `website-merged.tsv` for the merge) | Pass: names, counts and statuses equal (IMP-05, IMP-13, IMP-20, IMP-24, and main against the merge IMP-34); moved files differ only in relative paths (IMP-21, IMP-24, IMP-14, IMP-31) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. FU-001 (Lead Radar `RELEASE.md` step 3) is untouched; FU-002 is absorbed by SR-003's "What Runs" table as the design decided. No product source, CI file, role skill or main-product file changed; the merge brings main's own product changes (the Apps page) unchanged.

## Key Files Or Areas

- **Catalogs:** `TEST-CATALOG.md` in each repository root.
- **Readers:**
  - Lead Radar `tests/others/test-catalog.ts` and website `tests/others/test-catalog.ts` are byte-identical.
  - Proofline `test/others/test-catalog.js` is the same logic in JavaScript with JSDoc types.
  - Each reader is a port of the main product's `parseCatalog` and `resolve`, with the same rules and messages, plus `listTestFiles` (a `readdirSync` walk without symlinks) and `statIn`.
- **Checks:** `<test root>/others/test-catalog.test.*`. Each has the repository assertion and 14 rule cases. Folders skipped:
  - Lead Radar: `dist`, `release`;
  - Proofline: `dist`, `eval/data`;
  - website: none (`.nuxt`, `.output` and `.data` are dot-folders).
- **Runner selection:**
  - Proofline `package.json`: `test` = `node --test "test/!(live)/**/*.test.js"`, `test:live` = `node --test "test/live/**/*.test.js"`;
  - website `vitest.config.ts`: `include` gains `tests/others/**/*.test.ts`.
- **Website catalog after the merge:** 14 groups (`apps-page` added), 26 folder lines, 11 items in "Changes that reach other features".
- **Documents:**
  - Lead Radar: TESTING.md (What Runs from SR-003), DESIGN.md:37, RELEASE.md:28 (the gitleaks hits keep their committed paths, with the new ones named);
  - Proofline: TESTING.md, DESIGN.md:50;
  - website: TESTING.md, DESIGN.md, README.md, RELEASE.md.
- **Ticket folders in the repositories:**
  - Proofline `tickets/in-progress/test-catalog/` holds a sanitized evidence copy (REQ-007);
  - website `tickets/in-progress/test-catalog/` holds a copy of its evidence.

## Important Assumptions

- **Ticket folder name.** The repositories' own ticket folders are named `test-catalog`, not the internal ticket ID, so the public Proofline repository holds no internal ID. Delivery moves them to `tickets/done/` at the final commit, as each guide says.
- **Website commits on the ticket branch.** The website's RELEASE.md says "Commit only when the user says so" under Finalization Target, about the final commit to `main`. The design asks for the change committed on the ticket branch, so the branch has commits. The merge to `main` waits for the user, per that guide.
- **"For example, a changed request field…" paragraph.** I included the main product's paragraph in Choosing The Path, in all three repositories. Appendix A does not list it, but its rule is "only the marked changes".
- **Lead Radar "Keeping The Catalog True".** I kept the third bullet's form "(`{check}`, which `npm test` and CI runs)" for Lead Radar and Proofline, and "which `env -u DATABASE_URL yarn test` runs" for the website.

## Known Risks

- **Linux not proven locally.** Proofline's GNU tar tests (5) and the `ci.yml` engine step need Linux. Their proof is the branch's `ci` run on GitHub after a push.
- **Node 24 not probed.** The `!(live)` glob is unprobed there, as the design notes; CI uses Node 22.
- **Upstream points at `main`.** The Lead Radar and Proofline branches have `origin/main` set as their upstream, from the bootstrap. A bare `git push` from them would target `main`. Push the branch explicitly: `git push origin codex/autobyteus-839-testing`.
- **A misnamed test file.** The test-file definition is broader than each runner's glob (a design tradeoff). A misnamed file in a group folder passes the check but does not run.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement` (process unification)
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the reader stays in `others/`, and each check owns its skipped folders, as designed.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. No glob still runs the old flat paths, and no old path is kept.
- Legacy old-behavior retained in scope: `No`. The path-based slow-suite rules are replaced by "What Runs" (Lead Radar TESTING.md "After A Merge…", Proofline line 79, website TESTING.md "Fresh-Start Build" line 70–71).
- Dead code in the touched files and modules removed: `Yes` (none present)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`. The output formatter (`describeProblems`) sits in the check, not the reader, per the design's owner table.
- Deviations from a design principle: `None`
- Source files within size guardrails: `Yes` (the readers are about 210 lines; no product source changed)
- Notes:
  - **One change to the reader after review-ready.** The design wants the reader byte-identical in Lead Radar and the website. The website's TESTING.md type-checks new test files with `noUncheckedIndexedAccess`, which Lead Radar's tsconfig does not set.
  - **Fix.** The reader now destructures regex groups with defaults and iterates rows without indexing (`bba0c63` in Lead Radar, the same file in the website). Its rules and messages are unchanged.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (design-spec "Persisted Data / State Transition Decision")
- The implementation follows it: `Yes`. Files move in git; no stored data.

## Environment Or Dependency Notes

- macOS, Node 22.23.1, yarn 1.22.22. No dependency changed.
- **Proofline.** `npm test` ran with the normal `HOME`, Chrome through `CHROME_BIN` and a short `TMPDIR`. The fresh-start run used a scratch `HOME` with no browser reachable: the script refuses to run if a browser name the helper looks for is on `PATH`.
- **Website.** Every command ran with `DATABASE_URL` unset. `yarn typecheck` regenerated `.nuxt`, and `yarn build` rebuilt `.output` before the built tests.
- **Machine load.** Load was high from other work (load average 25–75). Each of my heavy runs ran alone. In IR-002 I waited for another agent's Playwright sweep to end before the first build.
- **Website `main` measured in a temporary worktree.** The detached worktree at `6346051` borrowed the branch's `node_modules` through a symlink. Its type check, unit run and listings are valid. Its `yarn build` failed in prerender because nuxt resolves package imports from the symlink's real path, so the built layer was compared by names. The worktree was removed afterwards. The branch was then rebuilt before the browser run.

## Test Impact Plan

`N/A — this ticket creates the catalogs`. Every test file of the three repositories moves, so every test is in the plan. AC-005 compares every test name, count and status before and after in every layer (IMP-05, IMP-13, IMP-20, IMP-24). The slow suites are compared by listing their names: Lead Radar real-node, Proofline live, website browser.

## Checks Run

Evidence files are in `T/evidence/`. Probes are in `T/probes/`; moves are in `T/moves/`. "Commit tested" gives the hash the evidence names. Where that hash was later re-authored, the new hash with the identical tree is given in brackets (IMP-27).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `probes/measure_lead_radar.sh`: typecheck, `npm test` (JSON), `RUN_LEAD_RADAR_E2E=1` + throwaway gate paths `npx vitest list tests/e2e/` | LR `93fdd25` (base) | `env -i`, temp HOME | all LR tests | AC-005 before | Pass | `IMP-01-lead-radar-before/` | `Test Files 16 passed \| 5 skipped`, `Tests 254 passed \| 42 skipped`; `listed tests 42 in files 5` |
| IMP-02 | `apply_moves.py … moves/lead-radar.tsv --manual … --apply` | LR `93fdd25` → `8af89d5` [`fa4c321`] | macOS | 21 moved tests | REQ-002 | Pass | `IMP-02-lead-radar-moves.txt` | `problems 0` |
| IMP-03 | `replace_old_paths.py` on comment lines | LR `8af89d5` [`fa4c321`] | macOS | 5 comment lines | AC-003 | Pass | `IMP-03-lead-radar-comment-paths.txt` | 5 lines |
| IMP-04 | as IMP-01 | LR `ad29678` [`e7b6a12`] | as IMP-01 | all LR tests + check | AC-005 after | Pass (superseded by IMP-23 for the reader change) | `IMP-04-lead-radar-after/` | `269 passed \| 42 skipped` |
| IMP-05 | `compare_tests.py vitest-json` / `vitest-list` IMP-01 vs IMP-04 | LR `ad29678` [`e7b6a12`] | — | — | AC-005 | Pass | `IMP-05-lead-radar-compare.txt` | `missing 0; unexpected extra 0; expected extra 15` |
| IMP-06 | `check_moved_diff.py` | LR `93fdd25..ad29678` | — | 21 moved files | AC-005 | Pass (superseded by IMP-24's line) | `IMP-06-lead-radar-moved-diff.txt` | `problems 0` |
| IMP-07 | `refusals.sh` on a `git archive` copy: stray `tests/stray.test.ts`, line `tests/page/`→`tests/pages/`, restore; `npm test` | LR `ad29678` [`e7b6a12`] | macOS | the check | AC-002 | Pass (superseded by IMP-25) | `IMP-07-lead-radar-refusals.txt` | exit 0 / 1 / 1 / 0 |
| IMP-08 | `fresh_start_lead_radar.sh`: clone `--no-local`, `env -i` temp HOME, `check.yml` steps (`npm ci --include=dev`, typecheck, test, build, `validate --target package`, `package:release`, `check_secrets.sh`) | LR `ad29678` [`e7b6a12`] | `env -i`, temp HOME | build inputs (`scripts/check_secrets.sh` comment) | Lead Radar Fresh-Start rule | Pass, still valid (the later reader change is not a build-input path) | `IMP-08-lead-radar-fresh-start.txt` | every STEP `exit 0`; `Package is valid`; `No secret-like value in 119 files` |
| IMP-09 | `probes/measure_proofline.sh`: `npm test` and `npm run test:live` (no `PROOFLINE_LIVE`), names via `probes/node_test_names.mjs` | PL `bed662f` (base) | normal HOME, `CHROME_BIN`, short TMPDIR, `env -i` | all PL tests | AC-005 before | Pass | `IMP-09-proofline-before/` | `tests 123`, `pass 118`, `skipped 5`; live `skipped 1` |
| IMP-10 | `apply_moves.py … moves/proofline.tsv --manual … --apply` | PL `bed662f` → `db0b4df` [`18a74c3`] | macOS | 24 moved tests | REQ-002 | Pass | `IMP-10-proofline-moves.txt` | `problems 0` |
| IMP-11 | `replace_old_paths.py` on comment lines | PL `db0b4df` [`18a74c3`] | macOS | 2 comment lines | AC-003 | Pass | `IMP-11-proofline-comment-paths.txt` | 2 lines |
| IMP-12 | as IMP-09 | PL `3212643` [`b37b297`] | as IMP-09 | all PL tests + check | AC-005 after | Pass | `IMP-12-proofline-after/` | `tests 138`, `pass 133`, `skipped 5`; 24 files |
| IMP-13 | `compare_tests.py node-lines`, unit and live | PL `3212643` [`b37b297`] | — | — | AC-005 | Pass | `IMP-13-proofline-compare.txt` | `missing 0; unexpected extra 0; expected extra 15`; same 5 skipped names |
| IMP-14 | `check_moved_diff.py` | PL `bed662f..3212643` | — | 24 moved files | AC-005 | Pass | `IMP-14-proofline-moved-diff.txt` | `files 24; changed lines 54; problems 0` |
| IMP-15 | `refusals.sh`: stray `test/stray.test.js`, line `test/page/`→`test/pages/`, restore; `npm test` with the Proofline environment | PL `3212643` [`b37b297`] | normal HOME, `CHROME_BIN`, short TMPDIR | the check | AC-002 | Pass | `IMP-15-proofline-refusals.txt` | exit 0 / 1 (`test/stray.test.js: test file … in no folder line's folder`) / 1 (`TEST-CATALOG.md:97: \`test/pages/\` is not an existing folder`) / 0 |
| IMP-16 | `fresh_start_proofline.sh`: clone `--no-local`, `env -i` scratch HOME and npm cache, no browser (checked); `npm ci --include=dev`, `npm test`, `check-secrets.mjs --tree`, `npm run build`; `npm ls`; `git status` | PL `3212643` [`b37b297`] | `env -i`, scratch HOME, no browser | package.json, test/ | Proofline Fresh-Start rule | Pass | `IMP-16-proofline-fresh-start.txt`, `…-npm-test.log` | every STEP `exit 0`; `tests 127`, `skipped 10` (5 GNU tar, 5 no browser; the page test's 11 subtests do not register when it skips); 0 links; clean tree |
| IMP-17 | `probes/measure_website.sh`: `yarn typecheck`, `yarn test` (JSON), `yarn build`, `yarn test:built` (JSON), `vitest list --config vitest.browser.config.ts` | Web `5827380` (base) | `DATABASE_URL` unset | all website tests | AC-005 before | Pass | `IMP-17-website-before/` | unit `24 passed`, `267 passed`; built `8`, `116`; browser `236 tests in 9 files` |
| IMP-18 | `apply_moves.py … moves/website.tsv --apply` (moved files, and files that stay but import a moved helper) | Web `5827380` → `2406532` | macOS | 40 moves, 2 importers | REQ-002 | Pass | `IMP-18-website-moves.txt` | `moves 40; importers 2; … problems 0` |
| IMP-19 | as IMP-17 | Web `62b72bf` | as IMP-17 | all website tests + check | AC-005 after | Pass | `IMP-19-website-after/` | unit `25 passed`, `282 passed`; built `8`, `116`; browser `236 tests in 9 files` |
| IMP-20 | `compare_tests.py` unit, built, browser | Web `62b72bf` | — | — | AC-005 | Pass | `IMP-20-website-compare.txt` | each layer `missing 0; unexpected extra 0`; unit `expected extra 15` |
| IMP-21 | `check_moved_diff.py` (resolves literals naming a moved helper); diff of the 2 importers | Web `5827380..62b72bf` | — | 40 moved files | AC-005 | Pass | `IMP-21-website-moved-diff.txt` | `files 40; changed lines 90; problems 0` |
| IMP-22 | `refusals.sh`: stray `tests/stray.test.ts`, line `tests/browser/homepage-apps/`→`homepage-app/`, restore; `npx nuxt prepare; yarn test` | Web `62b72bf` | `DATABASE_URL` unset | the check | AC-002 | Pass | `IMP-22-website-refusals.txt` | exit 0 / 1 / 1 (`TEST-CATALOG.md:139: …not an existing folder`) / 0 |
| IMP-23 | as IMP-01, after the reader change | LR `ce91ba0` [`bba0c63`] | as IMP-01 | all LR tests + check | AC-005 after | Pass | `IMP-23-lead-radar-after-reader/` | typecheck `exit 0`; `269 passed \| 42 skipped`; `listed tests 42 in files 5` |
| IMP-24 | `compare_tests.py` IMP-01 vs IMP-23; `check_moved_diff.py 93fdd25 ce91ba0` | LR `ce91ba0` [`bba0c63`] | — | — | AC-005 | Pass | `IMP-24-lead-radar-compare-reader.txt` | `missing 0; unexpected extra 0; expected extra 15`; e2e identical; `files 21; changed lines 99; problems 0` |
| IMP-25 | as IMP-07 | LR `ce91ba0` [`bba0c63`] | macOS | the check | AC-002 | Pass | `IMP-25-lead-radar-refusals-reader.txt` | exit 0 / 1 / 1 (`TEST-CATALOG.md:119: \`tests/pages/\` is not an existing folder`) / 0 |
| IMP-26 | `public_diff_scan.sh`: added lines, file names, commit messages and identities over base..head for private paths, account, workspace names, internal ticket ids, key shapes; the repository's key scan; `gitleaks git --redact` | LR `bba0c63`, PL `8197053` | macOS | the whole public diffs | AC-006, REQ-007 | Pass | `IMP-26-public-diff-scan.txt` | every `matches: 0`; identity `AutoByteus Implementation Engineer`; `No secret-like value`; `no secret values found`; `no leaks found` |
| IMP-27 | `commit_map.sh`: each old commit vs its re-authored commit | LR, PL | — | — | evidence continuity | Pass | `IMP-27-reauthored-commits.txt` | every `tree same: yes` |
| IMP-28 | `tsc_website_tests.sh`: the new test files with TESTING.md's temporary strict tsconfig | Web `5705a4f` | macOS | `tests/others/test-catalog*.ts` (the same reader as Lead Radar) | website TESTING.md type-check rule | Pass | `IMP-28-website-tests-typecheck.txt` | `exit 0` |
| IMP-29 | `apply_moves.py … moves/website-apps.tsv --apply` during the merge | Web merge `3e0fb1d` | macOS | the 5 Apps-page tests | CR-001, REQ-002 | Pass | `IMP-29-website-apps-moves.txt` | 8 rewrites; `problems 0` |
| IMP-30 | `replace_old_paths.py` with both move lists on the merged DESIGN.md and TESTING.md; then `docs_website_merge.py` (the branch's wording on main's lines) | Web merge `3e0fb1d` | macOS | DESIGN.md, TESTING.md, README.md | CR-001, AC-003 | Pass | `IMP-30-website-merge-doc-paths.txt` | each replaced line; old-path search outside `tickets/` empty |
| IMP-31 | `check_moved_diff.py … moves/website-merged.tsv 6346051 3e0fb1d` | Web `6346051..3e0fb1d` | — | 45 moved files | CR-001, AC-005 | Pass | `IMP-31-website-merge-moved-diff.txt` | `files 45; changed lines 98; problems 0` |
| IMP-32 | `tsc_website_tests.sh` on the 5 moved Apps-page tests, and on `main`'s originals | Web merge (tree of `3e0fb1d`); `6346051` | macOS | the 5 moved tests | website TESTING.md type-check rule | Pre-existing on `main`: one TS2345 at `application-listing-source.test.ts:41`, identical on `main`'s byte-identical original → FU-003 | `IMP-32-website-apps-tsc.txt` | the same error in both sections |
| IMP-33 | the design block against Lead Radar TESTING.md "What Runs"; `git diff bba0c63 4e1d1e6`; `npx vitest run tests/others/` | LR `4e1d1e6` | macOS | TESTING.md | CR-002, UC-005 | Pass | `IMP-33-lead-radar-what-runs.txt` | `identical: True`; one hunk at 127; `22 passed` |
| IMP-34 | `measure_website.sh` on the merge and on `main` (temporary worktree); `vitest list` of the built layer on both; `compare_website_merge.sh` | Web `3e0fb1d`; `6346051` | `DATABASE_URL` unset | all website tests + check | CR-001, AC-005 (where the two sides meet) | Pass | `IMP-34-website-merge-vs-main/` (`compare.txt`, `main-6346051/`, `merged-3e0fb1d/`) | merge: typecheck 0, unit `28 passed`/`300 passed`, build 0, built `9`/`129 passed`; each layer `missing 0; unexpected extra 0`, unit `expected extra 15` |
| IMP-35 | `browser_groups_website.sh … tests/browser/apps-page/ tests/browser/homepage-apps/` (on the build of `3e0fb1d`) | Web `3e0fb1d` | `DATABASE_URL` unset | `apps-page`, `homepage-apps` browser tests | CR-001 (where the two sides meet) | Pass | `IMP-35-website-browser-apps-groups/` | `Test Files 2 passed`, `Tests 49 passed`; exit 0 |
| IMP-36 | `public_diff_scan.sh` Lead Radar `93fdd25..4e1d1e6` | LR `4e1d1e6` | macOS | the whole public diff | AC-006, REQ-007 | Pass | `IMP-36-lead-radar-public-diff-scan.txt` | every `matches: 0`; 6 commits, role identity; `No secret-like value`; `no leaks found` |
| IMP-37 | `base_check.sh`: `git fetch origin main` in each repository; commits main has that the branch lacks | LR `4e1d1e6`, PL `8197053`, Web `634860b` | — | — | SR-003 base check | Pass | `IMP-37-base-check.txt` | `main commits not on the branch: 0` three times; `uncommitted paths: 0` |

- Base merged this round: `Yes`, the website's `origin/main` `6346051` (10 commits: the Apps page). Lead Radar and Proofline had nothing new on `main` (IMP-37).
- **Rerun plan for the merge** (where the two sides meet, as `reusing-test-results.md` and CR-001 ask):
  - the website's every-change layers on the merge (typecheck, unit with the catalog check, build, built), compared with `main` (IMP-34);
  - the moved diff from `main` (IMP-31);
  - the browser folders of `apps-page` (main's new tests in their new place) and `homepage-apps` (changed on both sides) (IMP-35).
  - IMP-17–IMP-22 and IMP-28 stand for the branch's own moves; the merge did not change those files apart from main's edits, which IMP-31 and IMP-34 cover.
- Proofline is unchanged this round (IMP-09–IMP-16 stand). Lead Radar changed only TESTING.md "What Runs", which no test reads. IMP-23–IMP-25 stand, and the catalog check was rerun (IMP-33).
- The last website commit `634860b` changes only `tickets/`, which no test layer reads.
- Not run, and why:
  - **Slow suites.** Lead Radar real-node, Proofline live and the website's whole browser layer are listed, not run (the website's `apps-page` and `homepage-apps` folders ran, IMP-35). Their files changed only in relative paths, and the listing proves they load and keep every test. API/E2E decides on running them; the website browser layer takes about 26 minutes.
  - **Proofline Linux steps.** The `ci.yml` engine step needs the Linux AppImage, and the GNU tar tests need Linux. The branch's GitHub `ci` run proves them after a push.
  - **Website Docker build.** Not due: this ticket changes tests, `vitest.config.ts` and documents, none of the image, production-dependency or migration inputs. The merge brings `main`'s Apps page as `main` delivered it.

## Lightweight Self-Review (direct route)

- **Moves.**
  - Each moved file differs from its old version only in relative paths: IMP-06/14/21/24.
  - No assertion changed and no test was deleted (REQ-006): names, counts and statuses are equal in every layer.
  - The UNRESOLVED literals listed by the move tool are archive entry names and package paths inside assertions, left as written.
- **Probe fixes made during the work.**
  - `apply_moves.py` first added a `.ts` extension to an extensionless import of a moved helper. It now keeps the literal's form, and it rewrites files that stay but import a moved helper; `tickets/` is excluded.
  - `check_moved_diff.py` now resolves literals that name a moved file, with a negative control: an import changed to another moved helper is flagged.
  - Neither issue affected Lead Radar or Proofline, where no imported file moved. Their checks were rerun with the fixed checker: `problems 0`.
- **Old paths.**
  - Each repository was searched outside `tickets/` for every old path and old folder: no hit.
  - In the website's DESIGN.md, a bare `homepage-apps.test.ts` that followed a full path from another folder is now a full path.
- **Readers.**
  - The Lead Radar and website readers are byte-identical (`cmp`).
  - The Proofline JavaScript port has the same logic; its diff against the TypeScript showed only type removals.
- **Catalogs.**
  - Each matches the design's groups, folders and "Changes that reach other features" list.
  - Folder lines: Lead Radar 14, Proofline 8, website 23.
- **TESTING.md text.**
  - It is the Appendix A text, shared through one probe for all three repositories.
  - The marked adaptations and the Appendix B values were applied; the earlier sections changed only in moved paths and the replacements the design lists.
- **Public repositories.** Nothing private in content, file names, messages or identity (IMP-26, and IMP-36 for this round's Lead Radar commit). The ticket folder's evidence copy was sanitized by `probes/public_evidence.py`, which fails on anything private left.
- **IR-002.**
  - The merged DESIGN.md, README.md and TESTING.md were compared word by word with both parents. Against the branch, they add only main's text. Against main, they add only the branch's edits.
  - DESIGN.md:83 ("… and `homepage-downloads-streamed.test.ts`") and TESTING.md:380 (`homepage-downloads.test.ts`) still give a bare file name. That is the same as on the branch before the merge: a sibling named right after a full path, and a name in prose.
  - The catalog check passes on the merge: 15 tests, inside the unit run of IMP-34.
  - The strict type check of the 5 moved tests (IMP-32) finds one error, which main's identical original also has. It is FU-003, not changed here (REQ-006).
  - No test assertion changed.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: only tests and documents changed; no rendered page or interaction changed.

## Downstream Coverage Hints / Suggested Scenarios

- **Independent group pick.** Record it first: for this ticket every test moved, so every group is touched.
- **CR-001 recheck.** The `apps-page` group and item 11 (and item 2's `apps-page`); main's Apps-page text in DESIGN.md, README.md and TESTING.md naming the moved paths; the `apps-page` and `homepage-apps` browser folders ran here (IMP-35).
- **CR-002 recheck.** Lead Radar "What Runs" per group, one file at a time, with each suite's inputs; a skipped suite counts as not run.
- **Slow suites.** Decide whether to run them:
  - Lead Radar real-node (`tests/e2e/<group>/`, `--no-file-parallelism`, the inputs in the What Runs table);
  - Proofline live (`npm run test:live`, gated);
  - website browser (`yarn test:browser tests/browser/<group>/`, about 26 minutes whole).
  - Their files changed only in relative paths. A run of one picked group per layer would prove the new folder commands from the documents.
- **Refusals in a fresh copy.** Repeat them; the command per repository is in IMP-15/22/25.
- **Proofline on Linux.** After the branch is pushed, the GitHub `ci` run shows the GNU tar tests at 0 skipped and the engine check.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E's independent pick and coverage decision for the slow suites above.
- Proofline's Linux `ci` run (after a push, which delivery or API/E2E arranges explicitly; see "Upstream points at `main`" under Known Risks).
- No live provider key is needed for this ticket.
