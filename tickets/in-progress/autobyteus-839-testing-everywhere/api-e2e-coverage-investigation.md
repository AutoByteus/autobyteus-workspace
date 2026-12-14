# API/E2E Coverage Investigation — autobyteus-839

`T` = this ticket folder. `LR`, `PL`, `WEB` = the three worktrees below.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (approved, SR-001)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md` (SR-001, SR-002)
- Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts: `T/testing-approach-proposal.md`, `T/follow-ups.md` (FU-001, FU-002)
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record, Delivery Revision Record: `N/A — not applicable` (direct route, first round)
- API/E2E Revision Record: `T/api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: `implementation_engineer` handoff, IR-001, direct route (Medium / Low)
- Prior Investigation Reviewed: none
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
