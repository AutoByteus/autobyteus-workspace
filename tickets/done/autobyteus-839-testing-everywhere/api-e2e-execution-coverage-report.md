# API/E2E Execution Coverage Report — autobyteus-839

`T` = this ticket folder. `LR`, `PL`, `WEB` = Lead Radar, Proofline, website. `EV` = `T/evidence/api-e2e/`.

## Round

- Coverage investigation: `T/api-e2e-coverage-investigation.md` ("Round 2" section)
- API/E2E revision record and current revision ID: `T/api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `T/api-e2e-test-progress.md`
- Round and trigger: 2; `implementation_engineer` handoff, IR-002, after CRR-001 and SR-003
- Prior round reviewed: 1 (`API-REV-001`, `Fail`). Its two failures were rechecked first: E-07 `Fail` → **Pass**, E-14 `Fail` → **Pass**
- Base merged since the prior round: `Yes`, the website's `origin/main` `6346051` (merge `3e0fb1d`). Rerun plan: investigation, "Merge rerun plan". Lead Radar and Proofline: nothing new on `main`
- Base check: all three branches 0 commits behind a freshly fetched `origin/main` before the runs and before the handoff (`EV/base-check-r2.txt`, 12:22 UTC)
- Deviations from the plan: E-17 (a missing shared input) and E-18 (Proofline's by-group live command) added; E-14 `database` run twice (my process sampler's first version was wrong)
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route` (no durable test added or changed by this stage)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 (round 1) | LR `bba0c63`, PL `8197053`, WEB `5705a4f` | macOS 26.5.2 arm64 | Node 22.23.1 | `env -i`, temp `HOME` (Proofline `npm test`: normal `HOME`, mock keychain); `DATABASE_URL` unset; load 25–126 |
| ENV-2 (round 1) | LR `bba0c63` on AutoByteus `1471c10a08` | same | Playwright Chromium 1208 | the suites' scripted model and Tavily stand-in; made-up Codex key file |
| ENV-3 (round 1) | PL `8197053` | Ubuntu 24.04.5 arm64 VM | Node 22.24.0, 24.24.0, 22.0.0; GNU tar 1.35 | `CI=true` |
| ENV-4 (round 2) | WEB `634860b` (fresh clone); LR `4e1d1e6` (fresh clone) | macOS 26.5.2 arm64 | Node 22.23.1, frozen installs | `env -i`, temp `HOME`; `DATABASE_URL` unset; load 10–30 |
| ENV-5 (round 2) | LR `4e1d1e6` (release 1.2.2) on AutoByteus `1471c10a08`; upgrade base `c76435dee5` and LR 1.1.0 from `bbf2ced` | same | all built in scratch clones; phone bundle from `build:mobile-web` | as ENV-2; uid 501 |

## Cases

"Stands" = the earlier result is reused: no change since reached the code it exercises.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E-07 | REQ-002, AC-001, AC-007, CR-001 | the tree that merges | fresh clone of the website at `634860b`: `env -u DATABASE_URL yarn test`; names against IMP-34; three-way check of `DESIGN.md`, `README.md`, `TESTING.md` | ENV-4 | **Pass** | `E-07-r2-merged-website.txt` | `300 passed (300)`, `differing 0`, `old test paths outside tickets/ … 0` | round 1 `Fail` (F-1). The one "lost word" flagged is punctuation in README's tree line, shown in the file |
| E-14 | UC-005, REQ-005, AC-004, CR-002 | Lead Radar's documented by-group commands | for `deletion`, `database`, `page`, `real-node`: the command in `TESTING.md` "What Runs" with the table's inputs | ENV-5 | **Pass** | `E-14-r2-what-runs.txt` | per group `SKIPPED cases: 0` (7, 1, 10, 24 passed) and `MAX AutoByteus node processes at once: 1` | round 1 `Fail` (F-2). All 42 cases ran through the four commands |
| E-05 | AC-003, AC-004 | `TESTING.md` | "What Runs" against the design block; rest of the file against `bba0c63`; table against the suite files and their gates | ENV-4 | Pass | `E-05-r2-lead-radar-what-runs-text.txt`; round 1: `E-05-testing-md-text.txt` | `PROBLEMS 0` | rerun for Lead Radar; website documents in E-07; the rest stands |
| E-01 | AC-001, REQ-001/002 | catalog files | main product's `parseCatalog`/`resolve`, own count, design tables | ENV-4 | Pass | `E-01-r2-website-catalog-oracle.txt`; round 1: `E-01-catalog-oracle.txt` | `FAILURES 0`; 47 test files, 14 groups, 26 lines | rerun for the website's `apps-page`; Lead Radar and Proofline stand |
| E-06 | AC-005, REQ-006 | moves | every changed line of the merged website's 45 moved files against `main` | ENV-4 | Pass | `E-06-r2-website-merge-moves.txt`; round 1: `E-06-moves.txt` | `PROBLEMS 0` | the 5 Apps-page files: 8 lines, imports only |
| E-08 | AC-006, REQ-007 | public history | patch, names, message, identity of `bba0c63..4e1d1e6` | ENV-4 | Pass | `E-08-r2-public-history.txt`; round 1: `E-08-public-history.txt` | `with a match: 0` | earlier commits stand |
| E-17 | UC-005 | a shared input missing | `deletion` command with no Codex login file | ENV-5 | Pass | `E-17-r2-missing-codex-login.txt` | `exit 1`, the error names the input | loud failure, never a false pass; see the note under the result |
| E-18 | UC-005, AC-004 | Proofline's by-group live command | `node --test "test/live/dossier/**/*.test.js"`, gate unset | ENV-4 | Pass | `E-18-r2-proofline-live-by-group.txt` | 1 test selected, `# SKIP set PROOFLINE_LIVE=1` | selection only |
| E-19 | AC-001, AC-005, CR-001 (`Reused`: IMP-34) | merged website: typecheck, build, built layer, listings | implementation's `compare_website_merge.sh` on `3e0fb1d` | impl. | Pass | `T/evidence/IMP-34-website-merge-vs-main/` | typecheck 0, build 0, built `129 passed`, each layer `missing 0` | `634860b` adds only `tickets/`; my E-07 unit names equal its unit run |
| E-20 | AC-005, CR-001 (`Reused`: IMP-35) | `apps-page` and `homepage-apps` in real browsers | `yarn test:browser` on the two folders, on `3e0fb1d` | impl. | Pass | `T/evidence/IMP-35-website-browser-apps-groups/summary.txt` | `Tests 49 passed (49)` | the two folders where the merge's sides meet |
| E-02 | AC-001, AC-005 | runner selection | each layer's listing against git | ENV-1 | Pass (stands) | `E-02-runner-selection.txt` | `difference …: none` | runner configs unchanged; the 5 new files are listed in their layers (E-19) |
| E-03 | REQ-003, DEC-004 | the readers | 26 catalogs through each reader and the main tool | ENV-1 | Pass (stands) | `E-03-reader-differential.txt` | `reader disagreements 0` | readers unchanged |
| E-04 | AC-002, UC-004 | normal test command | 9 refusal steps per repository | ENV-1 | Pass (stands) | `E-04-refusals.txt` | 27 `ok` | checks unchanged |
| E-09 | AC-005, REQ-006 | Lead Radar real-node suites | per group | ENV-2 | Pass (stands) | `E-09-real-node.txt` | `7`, `24`, `10 passed` | code unchanged; E-14 ran them again |
| E-10 | UC-005, AC-005 | website browser layer | every group folder with `yarn test:browser` | ENV-1 | Pass (stands) | `E-10-browser-layer.txt` | `236 passed (236)` | ticket changes no product code; `main`'s harness change only adds `pid`; `main`'s own ticket ran the 7 homepage files (182 passed, `WEB/tickets/done/apps-page/evidence/implementation/IMP-homepage-suites.log`) |
| E-11 | REQ-006 | Proofline on Linux | `ci.yml` steps without the engine check | ENV-3 | Pass (stands) | `E-11-proofline-linux.txt` | `# tests 138 … # skipped 0` | Proofline unchanged |
| E-12 | UC-004 | Node versions | `npm test` on 22.0.0, 24.24.0 | ENV-3 | Pass (stands) | `E-11-proofline-linux.txt` | `138`, `0` fail | Proofline unchanged |
| E-13 | UC-005, REQ-006 | Lead Radar upgrade suite | `database` with both base inputs | ENV-2 | Pass (stands) | `E-13-upgrade.txt` | `1 passed (1)` | E-14 ran it again |
| E-15 | AC-005 | reused round-1 implementation results | files differing between recorded commits and heads | | Pass (stands) | `E-15-E-16-reuse-and-checks.txt` | `0 outside tickets/` | about round 1's heads |
| E-16 | Lead Radar CI | `check.yml` steps | typecheck, build, validate, package:release, secrets scan | ENV-1 | Pass (stands) | `E-15-E-16-reuse-and-checks.txt` | five `exit 0` | only `TESTING.md` changed since; build and `package:release` passed again in E-14's setup |

Not run: Proofline's live suite (needs a configured app with a real Token Factory key; its only change is one import
path, which resolves when the file loads, E-18); `ci.yml`'s engine check (package and source unchanged); the website's
whole browser layer on the merged tree (the ticket changes no product code; `RELEASE.md` runs it before the next tag).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result |
| --- | --- | --- | --- |
| AC-001 (branch heads and the merged website) | Yes | E-01, E-02, E-07, E-19 | Proven |
| AC-002 | Yes | E-04, E-03 | Proven |
| AC-003 | Yes | E-05, E-07 (merged documents) | Proven |
| AC-004 | Yes | E-05, E-14, E-18 | Proven |
| AC-005 | Yes | E-06, E-02, E-07, E-10, E-11, E-14, E-19, E-20 | Proven |
| AC-006 | Yes | E-08 | Proven |
| AC-007 | Yes | — | Not Proven: the merge to each `main` is delivery's step. Ready for it: all three 0 commits behind, the merged website passes (E-07, E-19) |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | E-01–E-08, E-14, E-18 | AC-007 is delivery's; Proofline live selected, not executed | a configured app and key |
| Changed-boundary execution directness | 90% | 98% | E-14 runs the changed text as written; E-07 runs the merged tree | same live suite | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | E-14, E-10, E-20 (real node, real browsers) | model and Tavily emulated, as the suites are designed | — |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | E-11, E-14 | Linux proof is arm64, CI is x64; made-up Codex key | the branch's CI run after push |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | E-03, E-04, E-12, E-17 | — | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | E-10, E-20, E-14 `page` | whole website browser layer not rerun on the merged tree (both sides ran it for their own change) | the pre-tag browser run |
| Durable regression coverage quality and relevance | 90% | 90% | E-01, E-03 | the check accepts a line for a folder no runner includes (read from the configs, not run; the design's tradeoff) | — |

- Overall post-repository confidence: 92%
- Overall final confidence: 95%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`, except AC-007, which is delivery's merge step
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none that blocks. Listed under the result.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: Lead Radar's real-node suites (real AutoByteus node, Chromium) through the documented commands
- Gap addressed: CR-002 is about what those commands run; only running them shows it.
- Browser validation needed: yes, through the repositories' own browser suites; no product UI changed by this ticket.

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior in implementation: `No`
- Durable coverage added or retained only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed by API/E2E: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model and Tavily (Lead Radar) | the suites' scripted model and stand-in | by design; no provider key is needed | real model behaviour not covered; unchanged by this ticket |
| Codex login | made-up key file | only the node's readiness check reads it | none |
| GitHub API (round 1 website browser layer) | pointed at a closed port | a test run should not depend on GitHub | none seen |
| CI runner | arm64 Linux VM (round 1) | no push to the public repository | x64 not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/api839r2.7v54Cu` (clones, builds, suite temp folders, logs) | Yes | removed | done; no process left under it |
| `/private/tmp/api839r2pl.*` (Proofline clone for E-18) | Yes | removed | done |
| Round 1's VM and scratch folders | Yes | removed in round 1 | done |
| Your running AutoByteus | No | excluded from the process sampler, not touched | — |
| Probe scripts | Yes | kept in `EV/probes/` (`r2_*`; they take the scratch folder as an argument or name the removed one) | — |

## Preliminary Classification (On `Fail`)

N/A — `Pass`. Round 1's F-1 (CR-001) and F-2 (CR-002) are resolved (E-07, E-14).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: AC-007 (delivery's merge step)
- Parts only the user can check: none
- Evidence decisions requested: `None`
- Notes for delivery, none blocking:
  - Lead Radar `TESTING.md` "What Runs" says a suite with missing inputs "is skipped, and the command still exits 0".
    That is so for the table's inputs, but a missing Codex login fails the run with exit 1 and a message naming it
    (E-17). The error is on the safe side.
  - A CRLF checkout fails the catalog check, as in the main product's tool (round 1, E-03); no repository has
    `.gitattributes`.
  - FU-003: `main`'s own `application-listing-source.test.ts:41` fails the strict type check for test files; recorded
    in `follow-ups.md`, not urgent.
  - Proofline's Linux x64 proof comes from the branch's `ci` run after a push. The Lead Radar and Proofline branches
    track `origin/main`, so push by explicit refspec.
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (direct low-risk pass)
