# API/E2E Revision Record — application-sdk-npm-publishing (autobyteus-45)

One entry per completed API/E2E validation result. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative; this record holds the baseline or the delta and why.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` `CRR-002` Pass; round 1 | architecture review `ARCH-REV-004`, implementation `IR-002`, code review `CRR-002` | N/A | Fail / 70% (lowest category; post-repository 75%) |
| API-REV-002 | Code Reviewer, `code-review-report.md` `CRR-004` Pass (targeted delta review of `IR-003`); round 2 | implementation `IR-003`, code reviews `CRR-003` (failure origin of API-REV-001), `CRR-004` | Fail / 70% (API-REV-001) | Pass / 93% (lowest category; post-repository 85%) |
| API-REV-003 | Delivery Engineer, `release-deployment-report.md` `DR-002` (a check before tagging failed on the devkit suite); round 3 | implementation `IR-003`, code review `CRR-005`, delivery `DR-001`, `DR-002` | Pass / 93% (API-REV-002) | Fail / 60% (lowest category) |
| API-REV-004 | Code Reviewer, `code-review-report.md` `CRR-006` (failure origin of API-REV-003: `CR-007`, a test-code `Local Fix`); round 4 | `CRR-006`, delivery `DR-002`, follow-ups `FU-007`, `FU-008` | Fail / 60% (API-REV-003) | Pass / 93% (lowest category; post-repository 85%) |
| API-REV-005 | Delivery Engineer, `release-deployment-report.md` `DR-003` (the first real publish failed in the `publish` job of tag run `47093203881`: a release failure handed over); round 5 | delivery `DR-003`, `DEL-21`, `DEL-22`; `API-REV-004` | Pass / 93% (API-REV-004) | Fail / 60% (lowest category: AC-009's publish path) |
| API-REV-006 | Code Reviewer, `code-review-report.md` `CRR-009` Pass (targeted delta review of `IR-004`, the fix of `CR-008`); round 6 | implementation `IR-004` (`c88d328edc`), code reviews `CRR-008` (failure origin of API-REV-005), `CRR-009`; delivery `DR-003` | Fail / 60% (API-REV-005) | Pass / 90% (lowest category; post-repository 85%) |
| API-REV-007 | Code Reviewer, `api-e2e-test-review-report.md` `CRR-010` (the proportional test-code review of round 6's durable test paths: `Fail`, `CR-009` and `CR-010`, both API/E2E-owned `Local Fix`es in the check's CI wiring); round 7 | code reviews `CRR-009`, `CRR-010`; `API-REV-006` | Pass / 90% (API-REV-006; reviewed `Fail`) | Pass / 90% (lowest category; post-repository 85%; durable coverage 95%) |

## Revision Entries

### API-REV-001 — Baseline: real-installation, docs, GitHub-run and fresh-start validation of the application SDK publishing change

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (`CRR-002`, Pass on the `Large` / `High` route), round 1
- Triggering finding or case IDs: the review's hand-off list: AC-003, AC-005 and AC-007 against extracted released AppImages (including the v1.5.14 refusal), AC-004 in an empty-folder starter, AC-006 against a running AutoByteus, AC-009 (the GitHub `verify` run), AC-010 (the docs walkthrough), the `TESTING.md` update, and the one residual risk it names (a detached Codex app-server on terminal close, API-23)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-006`, `ARCH-REV-004`, `IR-002` (checks IMP-01..IMP-25), `CRR-002`; no delivery revision
- Why this baseline or coverage/execution revision was recorded: first API/E2E round on this ticket
- Coverage decisions or durable test paths changed: no repository test was added, updated or removed (the existing devkit, release-script, workflow-structure and server tests stay valid; recorded in the investigation's inventory). `TESTING.md` was updated and committed on its own. A durable check is planned for the rerun: a pnpm-major leg in `scripts/application-sdk/verify-packed-packages.mjs`, because the API-10 failure passed that check and the runner (both use pnpm 10.28.2)
- Cases added, changed, removed, or rechecked: planned API-R1..R4 (reused), API-01, API-02, API-10..API-23; added while running: API-10b, API-17b, API-20c; API-17's first SIGHUP result was rerun as API-17b; API-20 ran twice (run 1 kept as superseded evidence); API-23 not tested
- Commands, environment, fixture, or broader-validation delta: extracted released AppImages `v1.5.15-beta.7` and `v1.5.14` (sha256 checked); a local scoped registry for the packed tarballs; a test-owned beta.7 node with its credential in a 0600 file; the GitHub run of the pushed branch (`46950721229`); a fresh-clone proof of the SDK `verify` job (API-01) and of the desktop `build-linux-arm64` job (API-22)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: created `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`; updated `api-e2e-coverage-investigation.md` (new cases, durable-coverage decision), `api-e2e-test-progress.md`, `follow-ups.md` (FU-004), `TESTING.md`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`; overall final confidence 70% (post-repository 75%): requirement proof 70%, directness 96%, integration realism 90%, environment fidelity 88%, lifecycle 93%, user surface 85%, durable coverage 75%
- New or remaining failure IDs: API-10 (AC-001), API-20 (AC-010), one cause: the starter's `pnpm install` exits 1 with `ERR_PNPM_IGNORED_BUILDS` (esbuild) on pnpm 11.29.0 and 12.25.1
- Recommended owner: implementation engineer (`Local Fix`), then API/E2E reruns API-10, API-10b, API-20 and adds the durable check
- Remaining risks, blocked evidence, or untested scope: macOS and Windows installations (DEC-006); AC-011 (after the first publish, Delivery); the `publish` job (needs the tag and the credential); API-23 (no Codex credential in the test vault); the controlled Chrome window of `dev` and the Settings import dialog (no display); FU-004 (`dev --host studio` cannot authenticate to a real node, as at the base)

### API-REV-002 — Rerun after the starter and docs fix (`IR-003`): the failed AC-001 and AC-010 now proven

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (`CRR-004`, Pass of the `IR-003` delta), round 2
- Triggering finding or case IDs: `CR-005` (the starter's `pnpm install` fails on pnpm 11 and later with `ERR_PNPM_IGNORED_BUILDS`; cases API-10, API-20) and `CR-006` (npm and pnpm never pack a file named `.gitignore`), both from `CRR-003`; the handoff's list: rerun API-10, API-10b and API-20 from a registry, read the AC-009 GitHub `verify` run on the new head, judge or supply a durable check for CR-005 and CR-006
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `ARCH-REV-004`, `IR-003` (checks IMP-26..IMP-31), `CRR-003`, `CRR-004`; no delivery revision
- Why this baseline or coverage/execution revision was recorded: the owner fixed the failure (the starter ships `pnpm-workspace.yaml` with `allowBuilds` for esbuild; the template stores `gitignore` and `create` writes `.gitignore`; `verify-packed-packages.mjs` runs npm and pnpm 10.28.2, 11 and the latest; the docs name `--no-open`, Chrome or Edge, and `GH_TOKEN`); round 2 reruns what failed, on the new head `accb11f6c3`
- Coverage decisions or durable test paths changed: no repository test added, updated or removed by API/E2E. The durable check for CR-005/CR-006 is implementation's `scripts/application-sdk/verify-packed-packages.mjs` (the pnpm 11 and latest legs, the starter-file checks, the required tarball entries) with its devkit tests; API-M1 shows it fails when the workspace file or the stored `gitignore` is removed and, with the static checks off, when only the pnpm 11 install leg is left (the exact `ERR_PNPM_IGNORED_BUILDS`). `TESTING.md` updated and committed on its own (the layer row, the SDK workflow bullet, rule 12)
- Cases added, changed, removed, or rechecked: rerun API-01, API-02, API-10, API-10b, API-18, API-19, API-20; added API-02b, API-10c, API-20d, API-20e, API-M1 (M1, M2, M3); reused with their round-1 evidence API-R1..R4, API-11..API-17b, API-20c, API-21, API-22 (the files changed since `e994f45b01` touch only the devkit's `create`, the starter template, the verify-packed script, tests and documents); API-23 still not tested
- Commands, environment, fixture, or broader-validation delta: the packed tarballs of the new head served by a local scoped registry in an "aged" and a "fresh" publication-time mode; pnpm 10.28.2, 11.29.0 and 12.25.1 through corepack with an empty `COREPACK_HOME` (the default pnpm is the newest); the GitHub run `46960679223` (the runner's first corepack legs); a headed Chromium window on my own virtual display (`:87`) for the literal `pnpm dev`

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification / Owner | Resolution Evidence | Status |
| --- | --- | --- | --- |
| API-10 (AC-001): starter `pnpm install` exit 1 on pnpm 11.29.0 and 12.25.1 | `Local Fix`, implementation engineer; confirmed as `CR-005` | API-10 and API-10b (both registry modes): `Done in … using pnpm v11.29.0` and `v12.25.1`, exit 0, esbuild's postinstall ran on 10.28.2, 11.29.0 and 12.25.1; API-01 and API-19 run the same legs in the fresh-clone job and on the runner; API-M3 shows the leg fails without the workspace file | Resolved |
| API-20 (AC-010): the docs' third command (`pnpm install`) fails with the current pnpm | `Local Fix`, the same cause | API-20: the walkthrough with the default pnpm 12.25.1 reaches `validate`, `dev`, `start` and the CI recipe; the three docs observations (Chrome/Edge and `--no-open`, `GH_TOKEN`) are in the docs and observed; API-20e shows the controlled window | Resolved |
| `.gitignore` of the starter missing after `npm pack` (found by code review as `CR-006`, not an API/E2E case) | `Local Fix` | API-10c: the packed devkit lists `templates/basic/gitignore` and no `.gitignore`; every created starter has `.gitignore` with its three entries; API-M2 fails the check when the name is put back | Resolved |

- Canonical artifacts and sections updated: `api-e2e-execution-coverage-report.md` (round, environments, cases, reuse note, acceptance-criteria proof, scorecard, decisions, mocks, cleanup, result), `api-e2e-coverage-investigation.md` (Round 2 Plan), `api-e2e-test-progress.md` (rows appended), this record, `TESTING.md`
- Prior result and confidence: `Fail`; 70% (API-REV-001)
- Current result and confidence: `Pass`; overall final confidence 93% (post-repository 85%): requirement proof 95%, directness 96%, integration realism 93%, environment fidelity 93%, lifecycle 93%, user surface 93%, durable coverage 94%. The default 95% target is not met: the remaining gap needs the publish (AC-011), a Mac or Windows machine (DEC-006) and a Codex credential (API-23)
- New or remaining failure IDs: none. Not tested: API-23; AC-011 (the user's and Delivery's); the `publish` job; macOS and Windows (DEC-006); the Settings import dialog
- Recommended owner: `/code_reviewer` for the proportional review (the durable check is implementation's `verify-packed-packages.mjs`; I added no test code); then Delivery after the code reviewer
- Remaining risks, blocked evidence, or untested scope: the local registry stands in for npm until the first publish; the `latest` pnpm leg will fail when a future pnpm breaks the starter, which is its purpose; FU-003 and FU-004 in `follow-ups.md` are unchanged; FU-005 (the devkit tests leave an un-ignored `.tmp-tests/` folder, as at the base) is new

### API-REV-003 — A release failure handed over by delivery: reproduced, made deterministic, still red (`DR-002`)

- Triggering role, report path, and round: Delivery Engineer, `release-deployment-report.md` / `delivery-revision-record.md` (`DR-002`, Blocked before the tag), round 3
- Triggering finding or case IDs: `evidence/DEL-16` (`pnpm -C autobyteus-application-devkit test`: 71 pass, 1 fail, `Ctrl-C on dev and on start force-stops an engine whose close never yields, and leaves no process`), `DEL-17` (delivery's reading and experiment), `DEL-18` (the same content green in CI, run `47060902738`)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `IR-003`, `CRR-005`, `DR-001`, `DR-002`; follow-up `FU-003` (the same ordering in `dev`)
- Why this baseline or coverage/execution revision was recorded: the failure was real and `API-REV-001`/`002` did not catch it: the suite passed in my fresh-clone runs because the race needs an edit within about 10 ms
- Coverage decisions or durable test paths changed: **updated** `autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs`, **added** `tests/helpers/slow-watcher.mjs` and `tests/helpers/slow-watcher-hooks.mjs` (commit `eefbea40df`): every `dev` run of the CLI tests starts the file watcher 1.5 s late and each of the three `dev` cases asserts that the fault applied. `TESTING.md` rule 12 gains the rule (commit `99044f1c67`). The suite is left red on purpose until the fix
- Cases added, changed, removed, or rechecked: added API-24 (fresh start), API-25 (the window, measured), API-26 (released beta.8 engine), API-27 (the late-watcher check), API-28 (the check under candidate fixes), API-29 (the check on the runner); planned for the next round API-30. Round 1 and 2 results stand otherwise
- Commands, environment, fixture, or broader-validation delta: new scratch root; the released AutoByteus `v1.5.15-beta.8` Linux arm64 AppImage (sha256 checked against its release record); no machine load generated (`TESTING.md`)

#### Prior Failure Resolution

None of mine was open. The new failure is below.

- Canonical artifacts and sections updated: `api-e2e-execution-coverage-report.md`, `api-e2e-coverage-investigation.md` (Round 3 Plan), `api-e2e-test-progress.md`, this record, `TESTING.md`
- Prior result and confidence: `Pass`; 93% (API-REV-002)
- Current result and confidence: `Fail`; 60% (lowest category: durable regression coverage and requirement proof; the other categories stand near round 2)
- New or remaining failure IDs: API-27 (the three `dev` cases of the devkit suite rely on the watcher being up when `dev` reports "ready" or a crash; the publish workflow's `verify` step is therefore timing-dependent, and `AC-009`'s dry run cannot be relied on). API-25 shows the product side of it: an edit made within the first ~9 ms after "ready" is lost (1 of 20), the same ordering as at the base
- Recommended owner: implementation engineer (`Local Fix`), after the code reviewer's failure-origin review
- Remaining risks, blocked evidence, or untested scope: as API-REV-002 (AC-011, `DEC-006`, API-23, the `publish` job, the Settings import dialog); the released-engine lifecycle cases of round 1 ran on beta.7, which the devkit now refuses; round 3 re-proved `validate`, `start` and `dev` on beta.8 (API-26) and not the whole lifecycle set

### API-REV-004 — The three `dev` cases wait for the file watcher; the check is deterministic and green (`CR-007`)

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (`CRR-006`, origin confirmed: test code, API/E2E-owned `Local Fix`), round 4
- Triggering finding or case IDs: `CR-007` (the restart, crash and force-kill `dev` cases of `autobyteus-cli-engine.test.mjs` make their first edit on a line that does not announce the watcher); API-27 and API-29 of `API-REV-003`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `IR-001`, `IR-002` (the cases come from them), `CRR-006`, `DR-002`; follow-ups `FU-003`, `FU-007`, `FU-008`
- Why this baseline or coverage/execution revision was recorded: the failure of `API-REV-003` was in the tests, which this role owns; the reviewer named the fix
- Coverage decisions or durable test paths changed: **updated** `autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs` (`watcherIsUp()`; waits before the first edit of the three cases) and `tests/helpers/slow-watcher-hooks.mjs` (the "watcher is up" marker), commit `27d0c1a6f8`; `slow-watcher.mjs` unchanged this round (added in `eefbea40df`). The late-watcher fault and its assertions stay on. `TESTING.md` rule 12 reworded (`b5ed7b1d28`). No product source changed
- Cases added, changed, removed, or rechecked: added API-31 (three runs), API-32 (each wait removed), API-33 (the runner), API-34 (the shutdown set on beta.8); API-30 (planned as `Next Round` in round 3) ran as the fresh-start proof. API-27 and API-29 stay recorded as round-3 failures, superseded
- Commands, environment, fixture, or broader-validation delta: no load generated; one released AutoByteus `v1.5.15-beta.8` AppImage (sha256 checked), a local scoped registry for API-34

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification / Owner | Resolution Evidence | Status |
| --- | --- | --- | --- |
| API-27 (the three `dev` cases fail with the late watcher; AC-009) | `Local Fix`, confirmed by `CRR-006` as test code, API/E2E | API-31: three runs 13 of 13 with the same late watcher; API-32: removing any one wait makes its case fail again; API-30: the fresh-clone suite 72 of 72 | Resolved |
| API-29 (the runner fails the check, run `47066818772`) | same | API-33: run `47088828729` on the fix is `success` at every step, 72 of 72, publish skipped | Resolved |
| API-25 (an edit within about 9 ms of `ready` is lost; 1 of 20) | product behavior of the base, not this ticket | recorded as `FU-007` by the code reviewer (suggested fix covers `FU-003` too); no test of this ticket depends on it any more | Recorded as a follow-up |

- Canonical artifacts and sections updated: `api-e2e-execution-coverage-report.md`, `api-e2e-coverage-investigation.md` (Round 4 Plan), `api-e2e-test-progress.md`, this record, `TESTING.md`
- Prior result and confidence: `Fail`; 60% (API-REV-003)
- Current result and confidence: `Pass`; overall final confidence 93% (post-repository 85%): requirement proof 95%, directness 96%, integration realism 93%, environment fidelity 93%, lifecycle 93%, user surface 93%, durable coverage 94%. The default 95% target is not met; what is left needs the publish (AC-011), a Mac or Windows machine (DEC-006) and a Codex credential (API-23)
- New or remaining failure IDs: none. Not tested: API-23; AC-011; the `publish` job; macOS and Windows (DEC-006); the Settings import dialog
- Recommended owner: `/code_reviewer` for the proportional test-code review of the three changed test paths; then delivery resumes (DR-002)
- Remaining risks, blocked evidence, or untested scope: as `API-REV-002`; `FU-007`/`FU-003` (`dev` misses an edit saved while it starts); `FU-008` (`/tmp/abx-*` folders left by three test files)

### API-REV-005 — The first real publish failed on the path our `publish` step gives npm: reproduced with the real npm, a durable local check, the rest of the chain read

- Triggering role, report path, and round: Delivery Engineer, `release-deployment-report.md` (`DR-003`: the tag run `47093203881` of `application-sdk-v0.1.0`, job `Publish to npm`, step `Publish the four packages in dependency order`, `Ours`; nothing on npm), round 5
- Triggering finding or case IDs: `npm error command git --no-replace-objects ls-remote ssh://git@github.com/tarballs/autobyteus-application-sdk-contracts-0.1.0.tgz.git` (`DEL-22`); the workflow test that asserted the wrong call (`scripts/tests/test_application_sdk_release_workflow.py`, lines 188 and 195 of the old file); the `verify` job's dry run that passes an absolute path
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `IR-001`..`IR-003` (the workflow and its test come from them), `CRR-007`, `DR-002`, `DR-003`
- Why this baseline or coverage/execution revision was recorded: a release failure handed over by delivery; the skill's rule: reproduce it from a fresh start, turn it into a durable local check, report the failing case so the defect follows the failure route; the triage rule puts the check in the earliest stage that can reproduce it (the testing guideline, a test)
- Coverage decisions or durable test paths changed: **replaced** the two fake-npm tests of `ApplicationSdkPublishStepTest` with three tests that run the publish step verbatim with the real npm, real manifests packed as tarballs, a stand-in registry (401 without the token), a `setup-node`-style `.npmrc`, `NPM_CONFIG_DRY_RUN=true` and recording failing `git`/`ssh` stubs; **added** a structure test (`registry-url`, the shared artifact name), the `verify`-job assertion, and `ApplicationSdkManifestsTest` (each `repository.url`); **wired** the file as the `verify` job's first step (test wiring in `.github/workflows/release-application-sdk.yml`, the `publish` job untouched), commit `70ba0ec139`; **`TESTING.md`**: the SDK layer row, the fresh-start bullet and Rule 14, commit `fb5b0c623d`. The old file was blind: `Ran 7 tests OK` on the defective workflow (API-36)
- Cases added, changed, removed, or rechecked: added API-35 (the fresh-start reproduction), API-36 (old blind, new red), API-37 (four fixes green, ten mutations red, npm 10 and 11), API-38 (the rest of the chain), API-39 (the runner). API-01..API-34 stand (no source of the four packages, of `scripts/application-sdk/` or of the lockfile changed since `b5ed7b1d28`; the fresh clone of API-35 reran the install, the builds, the versions check and the packed-package check as a side effect)
- Commands, environment, fixture, or broader-validation delta: the real npm 11.21.3 (the version the failed job installed) next to the machine's 10.9.9 (the `verify` job's); stand-in registries and a stand-in for GitHub's ID-token endpoint on 127.0.0.1; the four real packed tarballs of a fresh clone of `a339d871b1`; the failed run's full log

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification / Owner | Resolution Evidence | Status |
| --- | --- | --- | --- |
| none from `API-REV-004` (it passed) | — | — | — |
| `DEL-22` (the `publish` step's path) | `Ours`; preliminary `Local Fix`, implementation engineer (the workflow line) | reproduced (API-35); the durable check is red on it locally and on the runner (API-36, API-39) and green under four correct fixes (API-37); the fix itself is the failure route's | Open: waits for the fix |

- Canonical artifacts and sections updated: `api-e2e-execution-coverage-report.md` (round, routing, environments, cases, the publish-chain section, acceptance-criteria proof, scorecard, decisions, durable coverage, mocks, cleanup, classification, result), `api-e2e-coverage-investigation.md` (Round 5 Plan, durable coverage tables), `api-e2e-test-progress.md`, this record, `TESTING.md`
- Prior result and confidence: `Pass`; 93% (API-REV-004)
- Current result and confidence: `Fail`; overall final confidence 60% (post-repository 60%): requirement proof 60% (AC-009's publish path), directness 95%, integration realism 85%, environment fidelity 88%, lifecycle and recovery 85%, user surface 93%, durable coverage 90%
- New or remaining failure IDs: API-35 (AC-009), with API-36 and API-39 red by design. Not tested: the signing, GitHub's ID token and npmjs.org's acceptance of the token (only the first real publish shows them); API-23; AC-011; macOS and Windows (DEC-006); the Settings import dialog
- Recommended owner: `/code_reviewer` for the failure-origin review; preliminary `Local Fix` for the implementation engineer (one line of the `publish` step), then API/E2E reruns API-36, API-37 and the branch run, and sends the passing round for the proportional test-code review of `scripts/tests/test_application_sdk_release_workflow.py`
- Remaining risks, blocked evidence, or untested scope: the first real publish is the only proof of the signing and the token (the table in the report's "The publish chain"); the token expires 30 days after 2026-12-03 (delivery); `FU-007`/`FU-003`, `FU-008` unchanged

### API-REV-006 — The publish step passes the real-npm check: fresh-start run, the check green on npm 10 and 11 and on the runner, variants, the chain unchanged

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (`CRR-009`, `Pass`, a targeted delta review of `IR-004`; the reviewer pushed `04550afa04`), round 6
- Triggering finding or case IDs: `CR-008` (resolved by `c88d328edc`); my `Fail` of `API-REV-005` (API-35, API-36, API-39); delivery `DR-003`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `IR-004` (checks IMP-32..IMP-35), `CRR-008`, `CRR-009`, `DR-003`; follow-ups unchanged
- Why this baseline or coverage/execution revision was recorded: the fix of the defect my round 5 reported; the code reviewer asked for API-36 and API-37 on the fixed workflow, the branch run on the fixed head and the passing round with the test-code review request
- Coverage decisions or durable test paths changed: none. The test file `scripts/tests/test_application_sdk_release_workflow.py` and the `verify` job's wiring step are byte-identical to `70ba0ec139` (API-41); `TESTING.md` rule 14 stands (`fb5b0c623d`). The temporary scripts of round 5 were replaced: `api37-candidates.py` by `api42-fixed-workflow-variants.py` (the fixed workflow is the baseline), `api35-…` and `api38-…` by `api40-…` and `api43-…`
- Cases added, changed, removed, or rechecked: added API-40 (the publish step verbatim, real npm 11.21.3, a fresh clone of `04550afa04`: `Pass`), API-41 (the check green on npm 10.9.9 and 11.21.3), API-42 (two correct spellings green, the defect in four forms and twelve mutations red, both npm versions), API-43 (the chain against the delivered step: the same seven observations), API-44 (run `47105457774` `success`). API-35, API-36 and API-39 stay recorded as round-5 failures, superseded
- Commands, environment, fixture, or broader-validation delta: scratch root `/root/.autobyteus-e2e/ab45-api6/` (a fresh clone, npm 11.21.3, stand-in registries on 18941 and 18943, an ID-token stand-in on 18944, failing `git` and `ssh` stubs); no load generated beyond one frozen install and four builds; no AppImage, no production AutoByteus; I pushed nothing before reading the code reviewer's run

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification / Owner | Resolution Evidence | Status |
| --- | --- | --- | --- |
| API-35 (the `publish` step with the real npm: `exit 128`, `git ls-remote ssh://git@github.com/tarballs/…`; AC-009) | `Local Fix`, confirmed by `CRR-008` (`CR-008`), implementation engineer | API-40: the same procedure from a fresh clone of `04550afa04`: the dry-run step and the `publish` step both `exit 0`, four `+ @autobyteus/…@0.1.0` in dependency order, `git/ssh calls: 0`, no `./tarballs` in the work folder | Resolved |
| API-36 (the check red on the defect, the old fake-npm test blind) | durable check, API/E2E (done in round 5) | API-41: the same file, byte-identical, `Ran 10 tests` `OK` on npm 10.9.9 and 11.21.3; API-42: red again for the defect in four forms and for twelve mutations | Resolved (the check is green on the fix and still able to fail) |
| API-39 (the check red on the runner, run `47100493757`) | same | API-44: run `47105457774` on `04550afa04` `success`, step 5 `Ran 10 tests` `OK`, every later step `success`; `Publish to npm` skipped | Resolved |

- Canonical artifacts and sections updated: `api-e2e-execution-coverage-report.md`, `api-e2e-coverage-investigation.md` (Round 6 Plan), `api-e2e-test-progress.md`, this record. `TESTING.md` not changed this round
- Prior result and confidence: `Fail`; 60% (API-REV-005)
- Current result and confidence: `Pass`; overall final confidence 90% (post-repository 85%): requirement proof 93%, directness 96%, integration realism 90%, environment fidelity 90%, lifecycle 90%, user surface 93%, durable coverage 94%. The default 95% target is not met; what is left needs the first real publish (GitHub's ID token, Sigstore, npmjs.org's acceptance of the token: AC-011 and Delivery), a Mac or Windows machine (DEC-006) and a Codex credential (API-23)
- New or remaining failure IDs: none. Not tested: API-23; AC-011; the `publish` job on GitHub; macOS and Windows (DEC-006); the Settings import dialog
- Recommended owner: `/code_reviewer` for the proportional test-code review of `scripts/tests/test_application_sdk_release_workflow.py` and the `verify` job's wiring step; then Delivery cuts `0.1.1`
- Remaining risks, blocked evidence, or untested scope: as `API-REV-005`: the signing, GitHub's ID token and npmjs.org's acceptance of the token (the token's validity and scope, the organization's policy) are shown only by the first real publish; `npm whoami` before the loop and `--provenance` in the `verify` job's dry run were not adopted (`CRR-009` accepted that); `FU-007`/`FU-003`; `FU-008`

### API-REV-007 — The check runs in CI under both npms and its file triggers the branch run (`CR-009`, `CR-010`)

- Triggering role, report path, and round: Code Reviewer, `api-e2e-test-review-report.md` (`CRR-010`, `Fail`: the proportional test-code review of the durable test paths of `API-REV-006`), round 7
- Triggering finding or case IDs: `CR-009` (the `verify` job runs the check only with the runner's npm 10; the `publish` job installs `npm@^11.5.1` and publishes with it; the spec floats; `TESTING.md` rule 14 asks for the tool the step calls); `CR-010` (the check's file is not in `push.paths`)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `CRR-009`, `CRR-010`; `IR-004` (the product fix, unchanged); delivery `DR-003` waits on the review; follow-ups unchanged
- Why this baseline or coverage/execution revision was recorded: both findings are API/E2E-owned test wiring of a check this ticket added for a problem a later stage caught; the reviewer asked for the check under both npms, a branch run showing both, and the review again
- Coverage decisions or durable test paths changed: **updated** `.github/workflows/release-application-sdk.yml` (the `verify` job's wiring step: the check with the runner's npm, `npm install --prefix "${RUNNER_TEMP}/publish-job-npm" … npm@^11.5.1`, that `.bin` first on `PATH`, a guard on `command -v npm`, both versions printed, the check again; and the file in `push.paths`), **updated** `scripts/tests/test_application_sdk_release_workflow.py` (the structure test `test_the_check_also_runs_with_the_npm_the_publish_job_installs`, the path in the expected list, a `WIRING_STEP` constant, the docstring), **updated** `TESTING.md` (the SDK row and rule 14). Commits `10f5cff79f`, `4699529d37`, `6d5b3f0642`. No product source changed
- Cases added, changed, removed, or rechecked: added API-45 (the wiring step verbatim with the network), API-46 (variants of the wiring and the path entry, the step run for real under two of them, an instrumented copy), API-47 (the branch run showing both npms), API-48 (a push of the check's file alone starts the run). API-40..API-44 stand (the publish step and its chain are unchanged: `git diff --name-only 62baf034ad HEAD` shows no change to the `publish` job, the packages, `scripts/application-sdk/` or the lockfile)
- Commands, environment, fixture, or broader-validation delta: a clean `git archive` export of `4699529d37`; `env -i PATH HOME RUNNER_TEMP LANG bash -e` of the step; the real network for its `npm install` (npm 11.21.3 resolved from `^11.5.1`); no AppImage, no production AutoByteus; pushes of the same-named branch only, after the Secret Gate

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification / Owner | Resolution Evidence | Status |
| --- | --- | --- | --- |
| `CR-009` (the check never runs in CI with the npm the publish step calls) | `Local Fix`, API/E2E (`CRR-010`) | API-45: the wiring step verbatim runs the check under 10.9.9 and then under the installed 11.21.3 (exit 0, both `OK`); API-46: `A1` and `A2` (spec drift either way), `A3`..`A8` (second run, install, PATH, order, guard, the one-run form) each fail the new structure test, `S1` and `S2` stop the step itself, `S3` shows the second run's cases use npm 11.21.3; API-47: run `47112787874` shows both runs, both `OK` | Resolved |
| `CR-010` (the check's file is not in `push.paths`) | `Local Fix`, API/E2E (`CRR-010`) | the entry and the expected-list entry; API-46 `C1` and `C2` fail the triggers test; API-48: a push that changed only the file started run `47113805939` (success), where two documents-only pushes started none | Resolved |

- Canonical artifacts and sections updated: `api-e2e-execution-coverage-report.md`, `api-e2e-coverage-investigation.md` (Round 7 Plan), `api-e2e-test-progress.md`, this record, `TESTING.md`
- Prior result and confidence: `Pass`; 90% (API-REV-006), then reviewed `Fail` (`CRR-010`, test code only)
- Current result and confidence: `Pass`; overall final confidence 90% (post-repository 85%): requirement proof 93%, directness 96%, integration realism 90%, environment fidelity 90%, lifecycle 90%, user surface 93%, durable coverage 95%. The default 95% target is not met; the same residuals as `API-REV-006`: the first real publish (GitHub's ID token, Sigstore, npmjs.org's acceptance of the token), macOS and Windows (DEC-006), a Codex credential (API-23)
- New or remaining failure IDs: none. Not tested: API-23; AC-011; the `publish` job on GitHub; macOS and Windows (DEC-006); the Settings import dialog
- Recommended owner: `/code_reviewer` for the test-code review again; then Delivery cuts `0.1.1`
- Remaining risks, blocked evidence, or untested scope: as `API-REV-006`; the second run follows `^11.5.1`, so it meets a new 11.x minor the day it is published (the point of the change); an npm major above 11 is outside the spec and the `publish` job; `FU-007`/`FU-003`; `FU-008`
