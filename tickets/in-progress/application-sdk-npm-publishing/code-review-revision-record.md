# Code Review Revision Record

The latest `code-review-report.md` (or `api-e2e-test-review-report.md`) is authoritative for its current result. This record holds the baseline and each later review delta.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, code `70ff73b05e`) | N/A | Fail | CR-001, CR-002, CR-003, CR-004 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2, targeted delta (IR-002, code `9214f64a94`, SR-006) | Fail | Pass | CR-001, CR-002, CR-003, CR-004 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3 (API-REV-001: API-10, API-20) | Pass | Fail (origin confirmed) | CR-005, CR-006 |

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
