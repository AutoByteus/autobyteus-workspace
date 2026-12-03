# Code Review Revision Record

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record holds the baseline and each later review delta.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, code `70ff73b05e`) | N/A | Fail | CR-001, CR-002, CR-003, CR-004 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, targeted delta (IR-002, code `9214f64a94`, SR-006) | Fail | Pass | CR-001, CR-002, CR-003, CR-004 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3 (API-REV-001: API-10, API-20) | Pass | Fail (origin confirmed) | CR-005, CR-006 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4, targeted delta (IR-003, code `469f029b11`) | Fail (origin confirmed) | Pass | CR-005, CR-006 (resolved) |
| CRR-005 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review (API-REV-002) | Pass (CRR-004) | Not Applicable (no durable test changed; durable check confirmed) | none |
| CRR-006 | `code-review-report.md` | API/E2E Failure-Origin Review, round 6 (API-REV-003: three `dev` CLI cases) | Not Applicable (CRR-005) | Fail (origin confirmed: test synchronization, owner API/E2E) | CR-007 |
| CRR-007 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, round 2 (API-REV-004, fix `27d0c1a6f8`) | Fail (CRR-006) | Pass | CR-007 (resolved) |
| CRR-008 | `code-review-report.md` | API/E2E Failure-Origin Review, round 8 (API-REV-005: the first real publish, DR-003) | Pass (CRR-007) | Fail (origin confirmed: implementation defect, owner implementation) | CR-008 |
| CRR-009 | `code-review-report.md` | Implementation Review, round 9, targeted delta (IR-004, code `c88d328edc`) | Fail (origin confirmed) | Pass | CR-008 (resolved) |
| CRR-010 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, round 3 (API-REV-006) | Pass (CRR-009) | Fail | CR-009, CR-010 |
| CRR-011 | `api-e2e-test-review-report.md` | Successful API/E2E Test-Code Review, round 4 (API-REV-007) | Fail (CRR-010) | Pass | CR-009, CR-010 (resolved) |

## Revision Entries

### CRR-001 — Initial implementation review: stop-rule edge paths and one lost test

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: `SR-005`
- Relevant architecture-review revision IDs: `ARCH-REV-003`
- Relevant implementation revision IDs: `IR-001`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: N/A
- Current authoritative result: Fail
- What changed in the review result and why: first result. Four findings were promoted after scratch runs. CR-001: `dev` Ctrl-C leaves an engine that does not finish closing, because the outer 15 s shutdown budget pre-empts the controller's force-kill. CR-002: the engine's Team-scope default rejection lost its only test. CR-003: terminal close (SIGHUP) skips `close()`, and the design's trigger list omits it. CR-004: the R1 `kind` is declared twice.
- Supported product scenario / material-premise basis changes: SCN-004a/SCN-004b and PRM-CR-01 added. The design premise "timeouts ordered" was reclassified for `dev`. C-05 (merge-history minimum) and C-06 (`npm view` exit code) were rejected after checks.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002, CR-003, CR-004
- Material score or classification changes: Shared-Structure 9.0, API/E2E Readiness 8.9, Runtime Correctness 8.7 (below 9.4). CR-001, CR-002 and CR-004 are `Local Fix` (implementation); CR-003 is `Design Impact`.
- Recommended recipient: `/implementation_engineer` (CR-001, CR-002, CR-004), `/solution_designer` (CR-003)
- Remaining risks or uncertainty: DEC-006; the real-install, GitHub and registry criteria are left to API/E2E and delivery.

### CRR-002 — Targeted delta review of the stop-rule fixes: Pass

- Canonical review report updated: `code-review-report.md` (the round-1 report is at commit `feb098e3c2`)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The code delta `70ff73b05e..9214f64a94` stays in the files and behavior of CR-001..CR-004 and SR-006, with no shared interface or data-shape change.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-002), CR-001..CR-004
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: all four findings are resolved in their owning places, each with a test that fails without the fix (mutations M1..M4, IMP-23/IMP-25). No recorded check was rerun: IMP-13..IMP-25 ran on the delta's code and nothing changed after them.
- Supported product scenario / material-premise basis changes: SCN-004c (terminal close with failing writes) and SCN-004d (pre-handler window, FU-003) added. The "timeouts ordered" premise is confirmed again; PRM-CR-01 is now handled.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Local Fix) | Resolved | IR-002 | Controller l.26-33: 10 s < `ENGINE_STOP_TIMEOUT_MS` 15 s < `ENGINE_COMMAND_SHUTDOWN_BUDGET_MS` 30 s, passed by `start.ts` and the `dev` session. CLI test "Ctrl-C on dev and on start force-stops…" (exit 0, "force-stopped", engine gone); M4 makes it fail with "Application process did not close within 15000ms" (IMP-25) |
| CR-002 | Open (Local Fix) | Resolved | IR-002 | `standalone-package-portable-defaults.integration.test.ts`: rejects `slot 'draftingTeam' has unknown package runtime 'null'`, accepts complete defaults; IMP-14 10/10 |
| CR-003 | Open (Design Impact) | Resolved | SR-006, ARCH-REV-004, IR-002 | Runner `process.on('SIGHUP')` plus output guard from start; devkit SIGHUP `on` plus output guard on shutdown. Pseudo-terminal tests (stand-in healthy and wedged; real `dev`/`start`), EPIPE test, real-server probe IMP-19; M1..M3 fail their tests (IMP-23) |
| CR-004 | Open (Local Fix) | Resolved | IR-002 | `autobyteus-installation.ts` `kind: EngineKind` |

- New or remaining finding IDs: none
- Material score or classification changes: every category ≥ 9.4 (average 9.5). Shared-Structure 9.0 → 9.5, API/E2E Readiness 8.9 → 9.4, Runtime Correctness 8.7 → 9.4.
- Recommended recipient: `/api_e2e_engineer`; informational note to `/implementation_engineer`
- Remaining risks or uncertainty: DEC-006; FU-003 (accepted follow-up); pseudo-terminal tests need POSIX with python3/bash; real-install, GitHub and registry criteria are left to API/E2E and delivery.

### CRR-003 — Failure-origin review of API-REV-001 (API-10, API-20): starter install on pnpm 11+, `.gitignore` lost in packing

- Canonical review report updated: `code-review-report.md` (the CRR-002 report is at commit `e994f45b01`)
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-001), API-10 (AC-001), API-20 (AC-010)
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-002`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail, failure origin confirmed
- What changed in the review result and why:
  - CR-005: the starter created outside the repository has no pnpm build approval for `esbuild`. pnpm 11/12 fail the install with `ERR_PNPM_IGNORED_BUILDS`. `verify-packed` proves only pnpm 10.28.2. This is an implementation defect, not reasonably detectable in source review.
  - CR-006, found while tracing the same `create`-from-the-packed-devkit path: npm and pnpm drop `templates/basic/.gitignore` from the tarball, so the published starter has none. This is an earlier review gap.
  - The docs observations (`--no-open`, `GH_TOKEN`) fold into CR-005's round.
- Supported product scenario / material-premise basis changes: SCN-001a (pnpm 11+ install) and SCN-001b (commit a starter from the published devkit) added. FU-004 is agreed as out of scope.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001..CR-004 | Resolved (CRR-002) | Resolved, unaffected | API-REV-001 | API-14/15/16/17b passed every stop path on the released engine |

- New or remaining finding IDs: CR-005, CR-006
- Material score or classification changes: N/A (failure-origin round). Both are `Local Fix`, owner implementation.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: API-23 (live Codex on terminal close), DEC-006, the publish job and AC-011 remain as recorded by API/E2E.

### CRR-004 — Targeted delta review of the starter fixes: Pass

- Canonical review report updated: `code-review-report.md` (the CRR-003 report is at commit `f10291d2b6`)
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`. The code delta `469f029b11` stays in the files and behavior of CR-005/CR-006: the materializer, `templates/basic`, verify-packed, the devkit test and the docs. No shared interface or data shape changed; the engine, release script and workflow are untouched.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-003), CR-005, CR-006
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-001`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail, failure origin confirmed (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: both findings are resolved in their owning places. Each check that would catch them is proven by a mutation (IMP-28 M1..M3; M1c shows the IR-002 script missed CR-005). No recorded check was rerun: IMP-26..IMP-31 ran on `469f029b11`, and `ddcae88267` holds only ticket files.
- Supported product scenario / material-premise basis changes: none new. SCN-001a and SCN-001b are now handled. The candidates C-20..C-26 were rejected; among them, `dlx` on pnpm 11+ does not fail, as API-20 observed directly.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open (Local Fix) | Resolved | IR-003 | `templates/basic/pnpm-workspace.yaml` (`packages: ["."]`, `allowBuilds: esbuild: true`). verify-packed on npm and pnpm 10.28.2/11.29.0/12.25.1 (IMP-27). IMP-31 install/build/add on the three lines. M1 fails without `allowBuilds`. The docs now cover `--no-open` and `GH_TOKEN` |
| CR-006 | Open (Local Fix) | Resolved | IR-003 | Template file `gitignore`, which `TEMPLATE_FILE_NAMES` renames to `.gitignore`. A devkit test (IMP-26 72/72). verify-packed asserts the tarball entry and the starter's three entries. M2 and M3 fail |

- New or remaining finding IDs: none
- Material score or classification changes: every category ≥ 9.4 (average 9.49). Runtime Correctness 9.4 → 9.5.
- Recommended recipient: `/api_e2e_engineer`; informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - still to run: the registry reruns of API-10/10b/20 and the GitHub `verify` run (it also exercises corepack on the runner);
  - the `latest` pnpm leg (intended);
  - DEC-006, FU-003, API-23, the publish job and AC-011.

### CRR-005 — Test-code review after API-REV-002: Not Applicable, durable check confirmed

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: `N/A` (proportional test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-002), API-M1, CR-005, CR-006, QR-003
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-003`
- Relevant API/E2E revision IDs: `API-REV-002`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Not Applicable. API/E2E changed no durable test file; only `TESTING.md` changed outside `tickets/`.
- What changed in the review result and why: I confirmed that implementation's `verify-packed-packages.mjs` is adequate durable coverage for CR-005/CR-006:
  - it enters through the real trigger;
  - API-M1 and IMP-28 make it fail when either fix is removed;
  - it runs in the `verify` job, and API-19 shows corepack pnpm 11/12 on the GitHub runner, which closes CRR-004 C-24.
  The QR-003 stop tests are unchanged since CRR-002 and pass 72/72 in API-02b.
- Supported product scenario / material-premise basis changes: none
- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-011 and the publish job (delivery); DEC-006; API-23 Not Tested (no OpenAI key in the vault); FU-003, FU-004, FU-005 (FU-005 accepted: the base has the same pattern).

### CRR-006 — Failure-origin review of API-REV-003: three `dev` cases edit before the watcher is up

- Canonical review report updated: `code-review-report.md` (the CRR-004 report is at commit `accb11f6c3`)
- Review entry point and round: API/E2E Failure-Origin Review, round 6
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-003: API-24..API-29), Delivery `DEL-16` (DR-002)
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-001`, `IR-002` (the tests' origin)
- Relevant API/E2E revision IDs: `API-REV-003`
- Relevant delivery revision IDs: `DR-002`
- Prior authoritative result: Not Applicable (CRR-005)
- Current authoritative result: Fail, failure origin confirmed
- What changed in the review result and why: CR-007.
  - What happens: the restart, crash and force-kill `dev` cases make their first edit when `ready` (or the crash report) prints. `dev` starts its watcher after that line (session l.70 then l.81; `ignoreInitial: true`), so an edit in the 6–13 ms window is lost (API-25 run 7).
  - Why it is not a product defect: the product meets the design's `ready` contract ("the host serves at `url`"), and no supported scenario saves within that window. The ordering is also the base's.
  - Origin: invalid test synchronization in ticket-added tests, plus my review gap. In CRR-002 the force-kill test's own comment named the delay and I did not ask what makes its first edit safe; CRR-001 missed the same pattern in the other two cases.
  - Classification: `Local Fix`, owner API/E2E. No product change is needed.
- Supported product scenario / material-premise basis changes:
  - The premise "the watcher is up at `ready`" is false and was never part of the contract.
  - Edit-on-`ready` is `Technically Possible but Unsupported/Contrived` for a developer.
  - FU-007 (start-up edits are missed; same ordering as FU-003) and FU-008 (`/tmp/abx-*` left by ticket-added tests) are added as follow-ups, neither urgent.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001..CR-006 | Resolved | Resolved, unaffected | API-REV-003 | Product source unchanged since CRR-004 except the minimum (beta.8). API-26 on the released beta.8: `validate`, `start`, `dev` rebuild, Ctrl-C leaves nothing. CR-001's test is now among CR-007's cases, but its product path (force-kill within the budget) is unchanged |

- New or remaining finding IDs: CR-007
- Material score or classification changes: N/A (failure-origin round; CRR-004 scores stand). The CRR-002 API/E2E Readiness rationale had counted these cases as reliable; it stands again once CR-007 is fixed.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: AC-009 Not Proven until the fixed suite passes on GitHub; AC-011; DEC-006; API-23; beta.8 has only the core lifecycle set.

### CRR-007 — Test-code review of the CR-007 fix: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (round 1, CRR-005, is at commit `33a8e1e647`)
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: `N/A` (proportional test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-004: API-30..API-34), CR-007
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-001`, `IR-002`
- Relevant API/E2E revision IDs: `API-REV-004`
- Relevant delivery revision IDs: `DR-002` (resumes after this result)
- Prior authoritative result: Fail, failure origin confirmed (CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why: CR-007 is resolved with the preferred fix. The late-watcher preload prints `[slow-watcher] the project watcher is up` after the real `watchApplicationProject` resolves (chokidar `ready`). The restart, crash and force-kill `dev` cases wait for it before their first edit. The fault and the `SLOW_WATCHER_NOTICE` assertions are kept.
  - API-31: 13/13 three times under load.
  - API-32: removing each wait alone brings back its round-3 failure.
  - API-33: GitHub run 47088828729 success.
  - Product source is unchanged since `df62bd338f`, so no source review was needed.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-007 | Open (Local Fix, API/E2E) | Resolved | API-REV-004 | `27d0c1a6f8`: `watcherIsUp` before the first edit in three cases; `SLOW_WATCHER_UP_NOTICE` in the hooks. API-31, API-32, API-33 |

- New or remaining finding IDs: none
- Material score or classification changes: N/A. The CRR-002 API/E2E Readiness rationale (9.4) stands again: the dev restart and force-kill cases are now reliable proof.
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: AC-011 and the publish job; DEC-006; API-23 Not Tested; FU-003..FU-008 (none urgent).

### CRR-008 — Failure-origin review of API-REV-005: the publish step passes a path npm reads as a GitHub repository

- Canonical review report updated: `code-review-report.md` (the CRR-006 report is at commit `77633f0dd5`)
- Review entry point and round: API/E2E Failure-Origin Review, round 8
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-005: API-35..API-39); Delivery DR-003 (tag run 47093203881)
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-001` (the step's origin)
- Relevant API/E2E revision IDs: `API-REV-005`
- Relevant delivery revision IDs: `DR-003`
- Prior authoritative result: Pass (CRR-007)
- Current authoritative result: Fail, failure origin confirmed
- What changed in the review result and why: CR-008.
  - What happened: the `publish` step runs `npm publish "$(ls tarballs/<base>-*.tgz)"`. npm reads `tarballs/<file>.tgz` as GitHub shorthand and fails with `git ls-remote … Permission denied`, exit 128. Nothing is published.
  - Why the dry run passed: the `verify` job's dry run passes an absolute path, so it never exercised the publish argument.
  - Why the test passed: the old workflow test's fake `npm` expected `tarballs/…`, and no gate ran it.
  - Origin: implementation defect (IR-001), plus my review gap in CRR-001. I did not compare the dry-run and publish commands, which the design's "exactly the tarballs `verify` made" invited, and I accepted a fake tool's recorded arguments as proof of how the real tool reads them.
  - Classification: `Local Fix`, implementation. Fix the path. Make the dry run use the same path form. Run API/E2E's new check to 10/10.
- Supported product scenario / material-premise basis changes: SCN-007 confirmed through its real trigger (the tag run). The premise "publish = what verify proved" is reclassified: the tarballs are the same, the command is not.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001..CR-007 | Resolved | Resolved, unaffected | API-REV-005 | Packages, devkit and tests unchanged; the failure is in the workflow's `publish` step only |

- New or remaining finding IDs: CR-008
- Material score or classification changes: N/A (failure-origin round). CRR-004's API/E2E Readiness rationale is reopened until CR-008 is fixed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the OIDC token, Sigstore signing and npmjs.org's acceptance of the token are shown only by a real publish; `application-sdk-v0.1.0` is tagged with nothing published (Delivery, `RELEASE.md`); DEC-006; API-23; FU-003..FU-008.

### CRR-009 — Targeted delta review of the publish-step fix: Pass

- Canonical review report updated: `code-review-report.md` (the CRR-008 report is at commit `b61c4533a8`)
- Review entry point and round: Implementation Review, round 9
- Review scope: `Targeted Delta Review`. The delta `c88d328edc` is one workflow file (+8/-2): the `publish` job's download path, the publish step's tarball path, and comments. It stays within CR-008 and changes no shared interface. Packages, devkit, release script and tests are unchanged.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-004), CR-008
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-005`
- Relevant delivery revision IDs: `DR-003`
- Prior authoritative result: Fail, failure origin confirmed (CRR-008)
- Current authoritative result: Pass
- What changed in the review result and why:
  - CR-008 is resolved at its source. `publish` downloads the artifact to `${{ runner.temp }}/application-sdk-tarballs`, the folder `verify` packed and dry-ran from, and passes npm the absolute path. Both jobs now give npm the same path form.
  - IMP-32: API/E2E's real-npm check passes 10/10 on npm 10.9.9 and 11.21.3, and the test file is untouched.
  - IMP-33: M1..M3 each fail 3/10.
  - IMP-34: both steps run verbatim with 0 git/ssh calls.
  - I reran nothing, since IMP-32..IMP-35 ran on `c88d328edc`.
- Supported product scenario / material-premise basis changes: SCN-007r (rerun after a partial publish) recorded as a Supported Explicit Edge Scenario. "Publish exactly what verify made" is now true for the tarballs and the path form; only `--provenance` differs (accepted, C-32).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-008 | Open (Local Fix, implementation) | Resolved | IR-004 | `c88d328edc`; IMP-32 10/10 on npm 10 and 11; IMP-33 M1..M3 fail; IMP-34 `step exit 0`, 0 git/ssh calls |

- New or remaining finding IDs: none
- Material score or classification changes: every category ≥ 9.4 (average 9.48). The API/E2E Readiness rationale reopened in CRR-008 is restored.
- Recommended recipient: `/api_e2e_engineer`; informational note to `/implementation_engineer`
- Remaining risks or uncertainty: OIDC, Sigstore and npmjs.org acceptance of the token are shown only by a real publish; `application-sdk-v0.1.0` tagged with nothing published (Delivery); DEC-006; API-23; FU-003..FU-008.

### CRR-010 — Test-code review of the real-npm workflow check: Fail (where and with which npm CI runs it)

- Canonical review report updated: `api-e2e-test-review-report.md` (round 2, CRR-007, is at commit `65269309ca`)
- Review entry point and round: Successful API/E2E Test-Code Review, round 3
- Review scope: `N/A` (proportional test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-006: API-40..API-44)
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-006`
- Relevant delivery revision IDs: `DR-003` (waits on this result)
- Prior authoritative result: Pass (CRR-009)
- Current authoritative result: Fail
- What changed in the review result and why:
  - The check (`scripts/tests/test_application_sdk_release_workflow.py`) is sound.
    - It runs the step verbatim with the real npm against an authenticating stand-in registry, with an offline git/ssh tripwire and a scrubbed environment.
    - `artifact_directory()` resolves the two expressions that matter and refuses the rest.
    - The "failed publish stops the rest" case is valid for a local failure.
    - API-42's mutations each fail it.
  - Two gaps in its CI wiring, both in this ticket:
    - CR-009: CI runs it only with the `verify` job's npm 10, while the publish step calls npm `^11.5.1` (TESTING.md rule 14).
    - CR-010: the `push.paths` filter omits the check's own file, so a change to the check alone does not run it.
  - Both are `Local Fix`, API/E2E. No product change.
- Supported product scenario / material-premise basis changes: none.
- New or remaining finding IDs: CR-009, CR-010
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: OIDC, Sigstore and npmjs.org acceptance of the token are shown only by a real publish; DEC-006; API-23; FU-003..FU-008.

### CRR-011 — Test-code review of the CR-009/CR-010 wiring fixes: Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (round 3, CRR-010, is at commit `81e5cf2f25`)
- Review entry point and round: Successful API/E2E Test-Code Review, round 4
- Review scope: `N/A` (proportional test review)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-007: API-45..API-48), CR-009, CR-010
- Relevant solution revision IDs: `SR-006`
- Relevant architecture-review revision IDs: `ARCH-REV-004`
- Relevant implementation revision IDs: `IR-004`
- Relevant API/E2E revision IDs: `API-REV-007`
- Relevant delivery revision IDs: `DR-003` (resumes after this result)
- Prior authoritative result: Fail (CRR-010)
- Current authoritative result: Pass
- What changed in the review result and why:
  - CR-009 is resolved. The `verify` job's wiring step runs the check with the runner's npm (10.9.9). It then installs the publish job's `npm@^11.5.1` under `${RUNNER_TEMP}`, puts it first on `PATH` with a guard, and runs the check again (11.21.3). A structure test keeps the two specs equal and the parts in order.
  - CR-010 is resolved. The check's own file is in `push.paths` and in the triggers test.
  - Evidence:
    - API-45: the step verbatim.
    - API-46: A1–A8 and C1–C2 each fail; S1–S3.
    - API-47: run 47112787874 shows both runs.
    - API-48: a test-only push started run 47113805939.
  - The product and the `publish` job are unchanged.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-009 | Open (Local Fix, API/E2E) | Resolved | API-REV-007 | Wiring step in `10f5cff79f`; structure test (`4699529d37`); API-45, API-46 A1–A8/S1–S3, API-47 |
| CR-010 | Open (Local Fix, API/E2E) | Resolved | API-REV-007 | `push.paths` entry and expected list (`10f5cff79f`); API-46 C1/C2; API-48 run 47113805939 |

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: OIDC, Sigstore and npmjs.org acceptance of the token are shown only by the real publish; AC-011; DEC-006; API-23; FU-003..FU-008.
