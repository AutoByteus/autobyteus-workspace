# API/E2E Execution Coverage Report — autobyteus-839

`T` = this ticket folder. `LR`, `PL`, `WEB` = Lead Radar, Proofline, website. `EV` = `T/evidence/api-e2e/`.

## Round

- Coverage investigation: `T/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `T/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `T/api-e2e-test-progress.md`
- Round and trigger: 1; `implementation_engineer` handoff, IR-001
- Prior round reviewed: none
- Base merged since the prior round: `No` (first round; E-07 merges only in a throwaway clone)
- Deviations from the investigation's plan: E-14 (split from E-09), E-15 and E-16 (reused results, Lead Radar's remaining CI steps) added; `page` run twice (without and with the mobile bundle)
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery` (not taken: result is `Fail`)
- Proportional test-code review decision: `Not Applicable` (no durable test added or changed by this stage)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | LR `bba0c63`, PL `8197053`, WEB `5705a4f` (scratch clones) | macOS 26.5.2 arm64 | Node 22.23.1 | `env -i`, temp `HOME` (Proofline `npm test`: normal `HOME`, Chrome with mock keychain, short `TMPDIR`); `DATABASE_URL` unset; E-10 with `GITHUB_API_BASE_URL` pointed at a closed port; machine load 25–126 |
| ENV-2 | LR `bba0c63` on AutoByteus `1471c10a08` (E-13 base node `c76435dee5`) | same | AutoByteus built in scratch clones; Playwright Chromium 1208 | the suites' scripted model and Tavily stand-in; made-up Codex key file |
| ENV-3 | PL `8197053` | Ubuntu 24.04.5 arm64 (throwaway Lima VM, no mounts) | Node 22.24.0, 24.24.0, 22.0.0; GNU tar 1.35; Chrome for Testing 160 | `CI=true` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E-01 | AC-001, REQ-001/002 | catalog files | main product's `parseCatalog`/`resolve` on each catalog, own count, design tables (`e01_oracle.mjs`) | ENV-1 | Pass | `E-01-catalog-oracle.txt` | `FAILURES 0` | 22 / 25 / 42 test files |
| E-02 | AC-001, AC-005 | runner selection | each layer's listing against git | ENV-1 | Pass | `E-02-runner-selection.txt` | `difference …: none` | every file selected, none twice |
| E-03 | REQ-003, DEC-004 | the readers | 26 broken and unbroken catalogs through each reader and the main tool | ENV-1 | Pass | `E-03-reader-differential.txt` | `reader disagreements 0` | |
| E-04 | AC-002, UC-004 | normal test command | 9 steps per repository: stray, broken line, nested, new feature with and without group, `git mv`, sub-folder, restore | ENV-1 | Pass | `E-04-refusals.txt` | 27 `ok`, no `NOT` | |
| E-05 | AC-003, AC-004 | `TESTING.md`, documents | new sections word for word; every removed line; every named test path | ENV-1 | Pass | `E-05-testing-md-text.txt` | `TEXT DIFFERENCES 0` | |
| E-06 | AC-005, REQ-006 | moves | every changed line of 85 moved files resolves to the same target | ENV-1 | Pass | `E-06-moves.txt` | `PROBLEMS 0` | |
| E-07 | REQ-002, AC-001, AC-007 | the tree that merges | merge website `origin/main` `6346051`, then `yarn test` | ENV-1 | **Fail** | `E-07-trial-merge-website.txt` | `TEST-CATALOG.md: 5 problems` | finding F-1; `LR`, `PL` mains unchanged |
| E-08 | AC-006, REQ-007 | public history | every commit's added lines, names, messages, identities | ENV-1 | Pass | `E-08-public-history.txt` | `with a match: 0` (LR); 2 judged lines (PL) | the 2 name the public repo's own ticket folder |
| E-09 | AC-005, REQ-006 | Lead Radar real-node suites | per group `npx vitest run tests/e2e/<group>/ --no-watch`; `page` again after `build:mobile-web` | ENV-2 | Pass | `E-09-real-node.txt` | `7 passed (7)`, `24 passed (24)`, `10 passed (10)` | 41 of 42; the upgrade test is E-13 |
| E-10 | UC-005, AC-005, REQ-006 | website browser layer | `yarn build`, then `yarn test:browser <every tests/browser group folder>` | ENV-1 | Pass | `E-10-browser-layer.txt` | `236 passed (236)`; `missing 0; extra 0` | names equal the base list |
| E-11 | REQ-006, S-4 | Proofline on Linux | `ci.yml` steps without the engine check: `npm ci`, `npm test`, secrets scan, build | ENV-3 | Pass | `E-11-proofline-linux.txt` | `# tests 138 … # skipped 0` | GNU tar release tests 11/11 |
| E-12 | S-3 | `npm test` glob on other Node versions | `npm test` on 22.0.0 and 24.24.0 | ENV-3 | Pass | `E-11-proofline-linux.txt` | `138` tests, `0` fail | |
| E-13 | UC-005, REQ-006 | Lead Radar upgrade suite | `database` command plus `AUTOBYTEUS_BASE_SERVER_DIR` and `LEAD_RADAR_110_RELEASE_FILE` | ENV-2 | Pass | `E-13-upgrade.txt` | `1 passed (1)` | second attempt; my first release files held macOS `._` entries |
| E-14 | UC-005, S-1 | documented by-group commands | the `database` and `page` commands with only the environment `What Runs` names | ENV-2 | **Fail** | `E-09-real-node.txt` | `database`: `1 skipped (1)`, `exit 0`; `page`: `9 passed \| 1 skipped (10)`, `exit 0` | finding F-2 |
| E-15 | AC-005, fresh start | reused results (`Reused`: IMP-05/13/20/24 counts; IMP-08, IMP-16 fresh starts) | files differing between each recorded commit and the head | | Pass | `E-15-E-16-reuse-and-checks.txt` | `0 outside tickets/` | so those results hold at the heads |
| E-16 | Lead Radar CI | `check.yml` steps at the head | typecheck, build, validate, package:release, secrets scan | ENV-1 | Pass | `E-15-E-16-reuse-and-checks.txt` | five `exit 0` | `tsconfig.tsbuildinfo` is left untracked, from an unchanged `typecheck` |

Not run: Proofline's live suite (needs a configured app with a real Token Factory key; its only change is one import
path, which `test:live` loads and skips) and `ci.yml`'s engine check (package and source unchanged).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result |
| --- | --- | --- | --- |
| AC-001 (branch heads) | Yes | E-01, E-02 | Proven |
| AC-001 / REQ-002 (website as it would merge today) | Yes | E-07 | Not Proven: 5 test files in no folder line |
| AC-002 | Yes | E-04, E-03 | Proven |
| AC-003 | Yes | E-05 | Proven |
| AC-004 | Yes | E-05 | Proven (the text); see F-2 for what the Lead Radar commands run |
| AC-005 | Yes | E-06, E-02, E-09, E-10, E-11, E-13, E-15 | Proven |
| AC-006 | Yes | E-08 | Proven |
| AC-007 | Yes | — | Not Proven: delivery's step; the website cannot merge green as it is (E-07) |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 75% | E-01–E-08 | E-07 and E-14 fail | the fixes |
| Changed-boundary execution directness | 90% | 98% | E-04, E-09, E-10, E-11, E-13 | Proofline live not run | a configured app and key |
| Cross-boundary integration realism and mock gap | 75% | 95% | E-09, E-10, E-13 (real node and browsers) | model and Tavily emulated, as the suites are designed | — |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | E-11 | Linux arm64 (CI is x64); made-up Codex key | the branch's CI run |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | E-03, E-04, E-12, E-07 | — | — |
| User-surface, browser, and desktop-shell confidence | 75% | 98% | E-09, E-10, E-11 | — | — |
| Durable regression coverage quality and relevance | 90% | 90% | E-01, E-03 | the check accepts a line for a folder no runner includes (from the configs, not run) | — |

- Overall post-repository confidence: 84%
- Overall final confidence: 92%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `No` (the website's merged tree)
- Any final applicable category below `90%`: `Yes` — requirement and acceptance-criteria proof (75%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-1, F-2. Also noted, not findings: a CRLF checkout fails the catalog check (91
  problems in Lead Radar's catalog, the same in the main product's tool; no repository has `.gitattributes`), so a
  Windows contributor with `core.autocrlf=true` would see it.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: real node and browser suites, Linux VM, merge and refusal journeys
- Gap addressed: moved slow suites and Linux-only tests had never executed; the documented commands and the merge with today's `main` were untried.
- Browser validation needed: yes, through the repositories' own browser suites (E-09, E-10); no product UI changed.

## Compatibility / Legacy Scope Check

- Requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior in implementation: `No`
- Durable coverage added or retained only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model and Tavily (Lead Radar) | the suites' scripted model and stand-in | by design; no provider key is needed | real model behaviour not covered; unchanged by this ticket |
| Codex login | made-up key file | only the node's readiness check reads it | none |
| GitHub API (website browser layer) | pointed at a closed port | a test run should not depend on GitHub | none seen (236/236) |
| CI runner | arm64 Linux VM | no push to the public repository | x64 not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Lima VM `pl839` | Yes | stopped and deleted | done |
| `/private/tmp/api839.6Qy2FV` (clones, AutoByteus builds, VM files, probes, logs) | Yes | removed after the commit | done |
| `/private/tmp/a839pl` (Proofline `TMPDIR`) | Yes | removed | done |
| Shared package caches (npm, yarn, pnpm store) | No | left | — |

## Preliminary Classification (On `Fail`)

### F-1 — the website cannot merge with today's `main` (E-07): `Local Fix`, implementation

- Expected: after the merge to `main`, every test is in one group folder and `yarn test` passes (REQ-002, REQ-008).
- Observed: `origin/main` moved to `6346051` (v1.0.53, the Apps page) after the branch's base. Merged in a throwaway
  clone, `yarn test` fails: `tests/browser/apps-page.test.ts`, `tests/built/applications.test.ts` and three files under
  `tests/server/applications/` are in no folder line. `DESIGN.md`, `README.md` and `TESTING.md` conflict.
- Needed: merge `main`; a group for the Apps page (title, proves, code, folders, links); move the five tests into its
  folders; fix the relative imports of the moved built and browser tests (`./load-built-app`, `./site-browser`,
  `../built/…`, `../fixtures/…`); resolve the three documents; rerun what the two sides reach. Lead Radar and Proofline
  need nothing: their `main`s equal their bases.

### F-2 — Lead Radar's documented commands pass without running two of the picked suites (E-14): `Design Impact`

- Expected: the command `What Runs` gives for a picked group runs that folder's suites (UC-005), and the
  once-per-release-candidate run covers every real-node suite.
- Observed: with exactly the environment named, `tests/e2e/database/` exits 0 with its only test skipped, and
  `tests/e2e/page/` exits 0 with the phone suite skipped. Both run and pass with what their file headers require (E-09,
  E-13): `AUTOBYTEUS_BASE_SERVER_DIR` and `LEAD_RADAR_110_RELEASE_FILE` for the upgrade suite, the web app's
  `build:mobile-web` for the phone suite.
- Origin: the text is the design's Appendix B, word for word. FU-002 covers the `Test Layers` table, not this command.
- Needed: `What Runs` names those three prerequisites (or says where they are) and that a skipped suite is not a run.
  While there: the `page` command runs its two suites at once, against the guide's "one after the other" rule (it passed
  10/10 here); `--no-file-parallelism` would match the rule.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: AC-001 / REQ-002 on the website's merged tree (F-1); AC-007 (delivery)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: F-1 `Local Fix` (implementation); F-2 `Design Impact` (Solution Designer, bounded wording)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: on the branch heads themselves every moved test runs and passes and no defect was found in the catalogs or the check.
