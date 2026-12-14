# API/E2E Coverage Investigation — autobyteus-839

`T` = this ticket folder. `LR`, `PL`, `WEB` = the three worktrees below.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (approved, SR-001)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md` (SR-001, SR-002, SR-003)
- Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts: `T/testing-approach-proposal.md`, `T/follow-ups.md` (FU-001, FU-002 absorbed, FU-003)
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-001, IR-002)
- Code Review Report / Revision Record: `T/code-review-report.md`, `T/code-review-revision-record.md` (CRR-001); Delivery Revision Record: `N/A — not applicable`
- API/E2E Revision Record: `T/api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `API-REV-002` (round 2, Pass)
- Current Investigation Round: 2
- Trigger: `implementation_engineer` handoff, IR-002, direct route (Medium / Low), after CRR-001 and SR-003
- Prior Investigation Reviewed: this file, round 1. The sections below are round 1's; "Round 2" at the end is the current plan and overrides them where they differ.
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Three repositories take on the main product's testing approach. Each gets a `TEST-CATALOG.md`, every test file moved
into `<layer>/<group>/`, a catalog check in the normal test command, and new `TESTING.md` sections with a run rule:
fast layers whole, slow layers by picked group, whole slow suites once per release candidate. No test is deleted or
changed (REQ-006); the public repositories hold nothing private (REQ-007); each change merges to `main` (REQ-008, AC-007
is delivery's step). Independent architecture and source review: `N/A — not applicable`.

| Repository | Worktree | Base → head | `origin/main` today |
| --- | --- | --- | --- |
| Lead Radar (public) | `LR` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-lead-radar` | `93fdd25` → `bba0c63` | `93fdd25` (= base) |
| Proofline (public) | `PL` = `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-proofline` | `bed662f` → `8197053` | `bed662f` (= base) |
| Website (private) | `WEB` = `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/autobyteus-839-testing` | `5827380` → `5705a4f` | `6346051` (**moved**: v1.0.53 adds tests) |

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006.
- Real-use scenarios added from investigating the implemented behavior:
  - S-1 (UC-005): an engineer copies the `What Runs` command for a picked group and runs it with the environment the
    guide names. Trigger: the command text in `TESTING.md`.
  - S-2 (UC-004, AC-007): delivery merges the branch with a `main` that gained tests in the old flat folders.
    Trigger: today's website `origin/main`.
  - S-3 (UC-004): a contributor on any Node version `engines` allows runs `npm test` in Proofline (new `!(live)` glob).
  - S-4 (UC-006): CI (Linux, Node 22) runs Proofline's `npm test`, where five GNU tar tests run that skip on macOS and
    have not run since their file moved.
- Scenarios that fit no listed use case: `None`.
- Rejected as contrived by the design: none recorded.

## Changed Behavior Summary

| UC ID | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-003 | New | requirements, design Appendix A | Prove the text is there, matches the main product and is usable against each catalog |
| UC-004 | New | REQ-003, DEC-004 | Prove the check refuses every case through the normal command and accepts correct trees |
| UC-005 | Changed | design Appendix B | Prove each documented command selects and runs what the rule says |
| UC-006 | Preserved | REQ-006 | Prove only moves and moved paths; same names and results |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | no product source changed | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | Yes (tests only) | website browser tests and Lead Radar UI/phone suites moved | `vitest list` names (IMP-20, IMP-24) | moved suites never executed | run them with the documented commands |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / shell | No | — | — | — | — |
| Process / lifecycle | Yes | test runner selection (Proofline globs, website `include`), catalog check in the test command, documented commands | IMP-05/13/20 | other Node versions, Linux, post-merge tree | Linux VM, Node version probe, trial merge |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: the ticket worktree (superrepo) for artifacts; `LR`, `PL`, `WEB` read-only. Every run uses a
  scratch clone under `/private/tmp/api839.6Qy2FV`.
- Runtime: Node 22.23.1 (`~/.local/bin/node`), npm (Lead Radar, Proofline), yarn 1 (website), pnpm 10 (AutoByteus).
- Testing guidelines read: each repository's `TESTING.md` (new version, at head); the superrepo `TESTING.md` and
  `TEST-CATALOG.md` (the format's source); `AGENTS.md`.
- Conflicting or unclear instructions: see Ambiguities (A-1, A-2). Lead Radar's `TESTING.md` asks not to start heavy
  runs on a busy machine; the founder's standing rule (global memory `founder-rule-machine-load`) overrides it: load is
  recorded and runs go one at a time.
- Changed build-input paths: Lead Radar `scripts/check_secrets.sh` (comment) and Proofline `package.json`, `test/` —
  covered by fresh starts IMP-08 and IMP-16. Website: none (tests, `vitest.config.ts`, documents).
- Required secrets: `N/A`. No provider key is used. Lead Radar's real-node suites need a Codex login file to exist; a
  synthetic file is tried first.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `LR/TESTING.md`, `LR/tests/e2e/**` headers | layers, gates | real-node: `RUN_LEAD_RADAR_E2E=1`, `AUTOBYTEUS_SERVER_DIR`; page: also `AUTOBYTEUS_WEB_DIR`, and `dist/public` for the phone suite; upgrade: also `AUTOBYTEUS_BASE_SERVER_DIR`, `LEAD_RADAR_110_RELEASE_FILE` |
| `PL/TESTING.md`, `PL/.github/workflows/ci.yml` | layers, CI | `npm test`; `CHROME_BIN`, short `TMPDIR`; normal `HOME` on this Mac (never a scratch `HOME` with a reachable browser); GNU tar tests need Linux; live suite needs a configured app with a real key |
| `WEB/TESTING.md`, `WEB/RELEASE.md` | layers, run rule | `env -u DATABASE_URL yarn test`, `yarn build`, `yarn test:built`, `yarn test:browser tests/browser/<group>/`; never download from the production site |
| superrepo `scripts/test-catalog/catalog.mjs` | the format's reference rules | `parseCatalog`, `resolve` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| AutoByteus server and web app | scratch clone of the superrepo at `origin/personal` | `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts build`, web `build:mobile-web` | own build; the user's checkout is not built in | `dist/` present; suites' own health wait | suites stop their own node; delete the clone |
| Lead Radar package | scratch clone of `LR` head | `npm ci --include=dev && npm run build && npm run package:release` | | release file present | delete the clone |
| Linux VM (Ubuntu 24.04 arm64) | scratch | Lima from its release tarball (checksum verified) | no mounts, no port forwards | `limactl shell` answers | delete VM and folder |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Model and Tavily for real-node suites | the suites' scripted model and Tavily stand-in | synthetic keys made at run time | suites' temp folders |
| Malformed catalogs, stray tests | written into scratch clones | never in the worktrees | deleted with scratch |

## Independent Group Pick

Every test file of the three repositories moved, so every group of every catalog is touched.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| Lead Radar: `start`, `results`, `tavily`, `lifecycle`, `chat`, `deletion`, `database`, `page`, `agent`, `real-node`, `others` | its test files moved (`others`: also new) | — |
| Proofline: `dossier`, `sources`, `ask-and-full-text`, `model-and-settings`, `page`, `package`, `others` | same | — |
| Website: `articles`, `html-articles`, `migrations`, `admin-auth`, `downloads`, `site`, `homepage-downloads`, `homepage-offers`, `homepage-apps`, `homepage-tutorials`, `homepage-animation`, `homepage-diagrams`, `others` | same | — |

Union, after reading the Test Impact Plan (`N/A — this ticket creates the catalogs`; every test is in the plan):

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| all groups above | Both | fast layers: reuse the recorded runs; slow layers: run each group folder with the documented command |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Lead Radar, Proofline, website tests (moved) | unchanged behavior assertions | REQ-006 | Still Valid | IMP-05/13/20/24; E-06 | none |
| `LR/tests/others/test-catalog.test.ts`, `PL/test/others/test-catalog.test.js`, `WEB/tests/others/test-catalog.test.ts` (new) | the repository's catalog holds; 14 rule cases | REQ-003, DEC-004 | Still Valid unless E-03/E-04 show a gap | E-03, E-04 | verify |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| E-01 | AC-001, REQ-001, REQ-002 | catalog files | Temporary Probe | main product's `parseCatalog`/`resolve` on each catalog with `git ls-files`; own one-line-per-test count; groups and folders against the design tables; `Code:` paths and group names in the links exist | independent of the delivered reader |
| E-02 | AC-001, AC-005, UC-006 | runner selection | Temporary Probe | each layer's own listing against the test files in git: every file selected by exactly one layer command | a moved file a runner no longer selects would be silent |
| E-03 | REQ-003, DEC-004 | the three readers | Temporary Probe | the same malformed catalogs through each reader and the main product's tool; compare problems | DEC-004: "refuses the same cases" |
| E-04 | AC-002, UC-004, S-3 | normal test command | Journey | fresh clones: stray tests, broken, nested, repeated, file and empty-group lines, new group, restore; run `npm test` / `yarn test` | entry point the engineer uses |
| E-05 | AC-003, AC-004, UC-001–003 | `TESTING.md` | Temporary Probe | diff against base; new sections word for word against the main product's and Appendix texts; earlier sections unchanged but for moved paths and listed replacements | text is the deliverable |
| E-06 | AC-005, REQ-006, UC-006 | moves | Temporary Probe + Reused | own check that every changed line of a moved file is a relative path to the same target; reuse IMP-05/13/20/24 counts (trees equal by IMP-27) | second method, not the implementer's script |
| E-07 | AC-007 readiness, UC-004, S-2 | merge with today's `main` | Temporary Probe | scratch merge of website `origin/main` `6346051` (and each other repository's), then the normal test command | `main` moved since the bootstrap |
| E-08 | AC-006, REQ-007 | public history | Temporary Probe | every commit's patch, message, identity and file name in `LR` and `PL` | IMP-26 reused only where it covers the same |
| E-09 | UC-005, AC-004, REQ-006, S-1 | Lead Radar real-node suites | Journey | `npx vitest run tests/e2e/<group>/ --no-watch` for `deletion`, `database`, `page`, `real-node`, with the environment `What Runs` names | documented command, moved suites |
| E-10 | UC-005, AC-005, REQ-006, S-1 | website browser layer | Existing Test | `env -u DATABASE_URL yarn test:browser tests/browser/<group>/ …` for every group with a browser folder | same |
| E-11 | REQ-006, S-4 | Proofline on Linux | Existing Test | VM: `npm ci --include=dev`, `npm test` with `CI=1`, secrets check, build | GNU tar tests have not run since the move |
| E-12 | S-3 | Proofline `npm test` glob | Temporary Probe | the `test` and `test:live` globs on Node 22.0 and Node 24 | `engines` is `>=22`; the extglob is new |
| E-13 | UC-005, REQ-006 | Lead Radar upgrade suite | Existing Test | with a base server and the 1.1.0 release file, if they can be built | only way the `database` group's real-node file runs |

- Test progress log needed: `Yes` (`T/api-e2e-test-progress.md`)

## Durable Coverage To Add

None planned.

## Durable Coverage To Update

None planned.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Order: light static cases (E-01, E-02, E-05, E-06, E-08), then check journeys (E-03, E-04, E-07), then one heavy run at
  a time: website browser layer (E-10), AutoByteus build, Lead Radar suites (E-09, E-13), Linux VM (E-11, E-12).
- Environment: `env -i` with a temporary `HOME` (Proofline on this Mac excepted); no run against the user's AutoByteus,
  `~/.autobyteus`, port 8000 or the Docker daemon; browsers started by Playwright (mock keychain).
- Evidence: command output under `T/evidence/api-e2e/`, one header per file.
- Owned processes and temporary state: everything under `/private/tmp/api839.6Qy2FV`, the VM, suites' temp folders.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Proofline live suite | needs a configured app with a real Token Factory key, which no agent reads or types; its only change is one import path, which resolves when `test:live` loads the file | negligible | No | none for this ticket |
| Proofline `ci.yml` engine check | the package and its source are unchanged | negligible | No | the branch's CI after push |
| AC-007 (merge to each `main`) | delivery's step | — | No | delivery |

## Ambiguities Or Reroute Triggers

Candidates from reading; each is decided by the case named.

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| A-1: Lead Radar `What Runs` gives one environment for every group folder, but the `database` folder's only real-node suite also needs two variables it does not name, and the phone suite needs a built web bundle; with the documented environment they would skip and the command would exit 0 | to confirm (E-09) | gates in `tests/e2e/database/…`, `tests/e2e/page/…` | by E-09's result |
| A-2: website `origin/main` gained tests in flat folders since the bootstrap; after a merge the catalog check would likely fail | to confirm (E-07) | `git diff 5827380 origin/main` | by E-07's result |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`

## Changes To The Plan During Execution (round 1)

- Added: E-14 (the documented by-group commands, split from E-09), E-15 (reused implementation results), E-16 (Lead
  Radar's remaining `check.yml` steps at its head). `page` was run twice: with the documented environment, then with the
  web app's mobile bundle built.
- A-1 confirmed by E-14 (`Design Impact`, F-2) and A-2 by E-07 (`Local Fix`, F-1). Results are in the execution report.

## Round 2 (IR-002: CR-001, CR-002)

### Base check and what changed (13:04 local, after `git fetch origin main`)

| Repository | Round 1 head → round 2 head | `origin/main` | Behind | What changed since round 1 |
| --- | --- | --- | --- | --- |
| Lead Radar | `bba0c63` → `4e1d1e6` | `93fdd25` | 0 | `TESTING.md` "What Runs" only |
| Proofline | `8197053` (unchanged) | `bed662f` | 0 | nothing |
| Website | `5705a4f` → `634860b` | `6346051` | 0 | merge `3e0fb1d` of `main` (the Apps page), then ticket evidence only |

### Independent group pick (round 2, before reading the handoff's hints)

| Group | Reason |
| --- | --- |
| Website `apps-page` (new) | `main`'s 5 Apps-page tests moved into it; new catalog group |
| Website `homepage-apps`, `articles` | `main` edited `homepage-apps.test.ts` and `blog-publishing.test.ts`, which this ticket moved |
| Website `others` | the catalog check reads the changed catalog |
| Lead Radar `real-node`, `deletion`, `page`, `database` | their documented commands changed (the text under test), although their code did not |

The handoff's Test Impact Plan is `N/A`; its hints name the same groups. No group is in only one pick.

### Merge rerun plan (website; `5705a4f` validated, merged commit `3e0fb1d`)

| Meeting point | What stands or reruns | Result |
| --- | --- | --- |
| 1. Whole-tree checks (typecheck, unit with the catalog check, build, built) | IMP-34 on `3e0fb1d` stands (`634860b` adds only `tickets/`); unit reruns once as my E-07 recheck | see E-07 |
| 2. Files resolved by hand (`DESIGN.md`, `README.md`, `TESTING.md`) | rerun as a three-way text check (no test reads them) | see E-07 |
| 3. This ticket's tests whose code, fixtures or data `main` changed | `main`'s harness change (`load-built-app.ts`) only adds a `pid` field; built layer ran whole and `homepage-apps` browser ran (IMP-34, IMP-35). E-10's other browser groups stand | stands |
| 4. Incoming tests that exercise what this ticket changed (paths, catalog) | the 5 moved Apps-page tests: unit and built (IMP-34), browser (IMP-35) | stands |

### Cases (round 2)

| Case ID | Kind | Planned step | Why |
| --- | --- | --- | --- |
| E-07 (recheck, prior Fail) | Temporary Probe | scratch clone of the website at `634860b`: `env -u DATABASE_URL yarn test`; names against IMP-34; three-way check of the 3 documents against both merge parents | CR-001; AC-001, AC-007 |
| E-14 (recheck, prior Fail) | Journey | scratch clones: for each of `real-node`, `deletion`, `page`, `database` the command in `LR/TESTING.md` "What Runs" at `4e1d1e6`, with the table's inputs and the shared ones; no skipped suite or case; per-file start/end times show one file at a time (JSON reporter added for that evidence) | CR-002; UC-005, REQ-005, AC-004 |
| E-01 (website part) | Temporary Probe | catalog oracle on the merged website catalog with the design's `apps-page` row and items 2 and 11 | new group |
| E-05 (Lead Radar part) | Temporary Probe | "What Runs" equals design Appendix B word for word; the rest of `TESTING.md` unchanged; the table lists exactly the suite files in git | CR-002 |
| E-06 (merge part) | Temporary Probe | the 5 moved Apps-page tests differ from `main`'s only in relative paths | REQ-006 |
| E-08 (new commit) | Temporary Probe | Lead Radar `bba0c63..4e1d1e6`: patch, message, identity | AC-006, REQ-007 |
| E-17 (added) | Temporary Probe | the `deletion` command with a missing shared input (no Codex login file) | does the "What Runs" sentence on skipped suites hold for shared inputs |
| E-18 (added) | Temporary Probe | Proofline's by-group live command, gate unset | round 1 ran only the whole `test:live` script |
| E-19 | Reused (IMP-34) | typecheck, build, built layer and listings on `3e0fb1d`; `634860b` adds only `tickets/` | merge rerun plan, point 1 |
| E-20 | Reused (IMP-35) | `apps-page` and `homepage-apps` browser folders on `3e0fb1d` | merge rerun plan, points 3 and 4 |

Stands, not rerun (reason: nothing that they exercise changed): E-02, E-03, E-04 (readers and checks unchanged), E-09 and
E-13 (Lead Radar code unchanged; E-14 runs the same suites again through the new commands), E-10 (with IMP-35 for the two
groups the merge touched), E-11, E-12 (Proofline unchanged), E-15, E-16 (Lead Radar build inputs unchanged).

Findings A-1 and A-2 were routed (CRR-001) and addressed upstream; E-14 and E-07 recheck them.

Round 2 results are in the execution report: E-07 and E-14 now pass; result `Pass`, 95%.
