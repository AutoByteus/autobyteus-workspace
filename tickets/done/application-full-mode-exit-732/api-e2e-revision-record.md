# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code_reviewer / `code-review-report.md` CRR-002 / round 1 | SR-002…SR-009, ARCH-REV-003…007, IR-001, IR-002, CRR-002 | N/A | Fail / 50% |
| API-REV-002 | code_reviewer / `code-review-report.md` CRR-004 / round 2 | SR-010, IR-003, CRR-004 | Fail / 50% | Fail / 70% |
| API-REV-003 | code_reviewer / `code-review-report.md` CRR-006 / round 3 | SR-011, IR-004, CRR-006 | Fail / 70% | Pass / 95% |
| API-REV-004 | code_reviewer / `api-e2e-test-review-report.md` CRR-007 / round 4 | CRR-007 (AT-01, AT-02) | Pass / 95% | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: server run control proven, Agent activity request empty (AF-001)

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-002 pass), round 1
- Triggering finding or case IDs: AF-001 (ARC-03)
- Related revision IDs: SR-002…SR-009, ARCH-REV-003…007, IR-001, IR-002, CRR-002
- Why this baseline was recorded: first API/E2E result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts`; added the opt-in `job` option to `tests/fixtures/application-configuration/build-package.mjs` (+ `.d.mts`)
- Cases added, changed, removed, or rechecked: API-01 reused; API-10/11/13 (ARC-01…06) run; AF-001 probe on this build and base
- Commands, environment, fixture, or broader-validation delta: built server under `env -i`, scripted AGY CLI; broader validation not reached

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation (Ambiguities, Decision), execution report, progress log
- Prior result and confidence: N/A
- Current result and confidence: Fail / 50%
- New or remaining failure IDs: AF-001
- Recommended owner: Solution Designer (Design Impact, preliminary)
- Remaining risks, blocked evidence, or untested scope: API-02, F-01, F-02, API-03, API-12, API-20, API-21, API-30…34, API-40 not run this round

### API-REV-002 — Round 2: AF-001 fixed, browser journeys pass, node fails to start after a never-opened app is removed (AF-002)

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-004 pass of IR-003), round 2
- Triggering finding or case IDs: AF-001 fix (SR-010); new AF-002 (API-20, AF-002 probe, API-22)
- Related revision IDs: SR-010, IR-003, CRR-004
- Why this entry was recorded: round-2 result
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` (gated), `autobyteus-server-ts/tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts` and `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` (+ script).
  - Updated `application-run-control.e2e.test.ts` (ARC-03 hard), `tests/setup/prisma-env.ts` (storage capability ready), `agent-runtimes-running-agents.e2e.test.ts` (RA-04 to SR-007), and the configuration, page-isolation, listing and responsive probes.
  - Removed `application-setup-header-probe.mjs` and its script; the rationale is in the execution report.
- Cases added, changed, removed, or rechecked: ARC-01…06 rechecked; API-02, API-12, F-02, API-20, API-30…33 run; API-22 and the AF-002 probe added; API-34 rewritten, not rerun
- Commands, environment, fixture, or broader-validation delta: own clone at `d4e9a525c8`, pnpm 10 wrapper (fresh-HOME corepack fetches pnpm 12), `PLAYWRIGHT_BROWSERS_PATH`; browser validation run; desktop validation not reached

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification | Resolution Evidence (case IDs) | Status |
| --- | --- | --- | --- |
| AF-001 | Design Impact | ARC-03 hard `request` check, `application-run-request.e2e.test.ts`, FM-02 | Resolved |

- Canonical artifacts and sections updated: coverage investigation (Inventory, Planned Cases, Durable Coverage To Add/Update, Ambiguities, Decision), execution report (all sections), progress log, `follow-ups.md` (FU-732-04, FU-732-05, rows moved into the table)
- Prior result and confidence: Fail / 50%
- Current result and confidence: Fail / 70%
- New or remaining failure IDs: AF-002
- Recommended owner: Solution Designer (Design Impact, preliminary; `Local Fix` if the presence rule is judged an implementation choice)
- Remaining risks, blocked evidence, or untested scope: API-03, API-21, the API-34 rerun, F-01, API-40 (AC-008/ASM-001) not run this round

### API-REV-003 — Round 3: AF-002 fixed; phone, responsive, fresh-start build and Electron pass

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-006 pass of IR-004), round 3
- Triggering finding or case IDs: AF-002 fix (SR-011); open cases API-03, API-21, API-34, F-01, API-40
- Related revision IDs: SR-011, IR-004, CRR-006
- Why this entry was recorded: round-3 result
- Coverage decisions or durable test paths changed: `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` leaves the entered app through the drawer's Applications row when the strip is `open-drawer`; no other durable change
- Cases added, changed, removed, or rechecked: API-22, the two AF-002 startup files, the AF-002 probe (now with an `entered` variant), scoped API-20 (11 files), API-12, API-03, API-21, API-34, F-01, API-40
- Commands, environment, fixture, or broader-validation delta: own clones at `47ec00244b` and base `b441ecbb5c`, F-01 fresh clone, isolated Electron instance of the F-01 build; desktop validation done

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification | Resolution Evidence (case IDs) | Status |
| --- | --- | --- | --- |
| AF-002 | Design Impact (preliminary; resolved as SR-011) | API-22, AF-002 files (E-004, projects standalone), AF-002 probe never/entered on both builds | Resolved |

- Canonical artifacts and sections updated: execution report (all sections), coverage investigation (Decision notes), progress log
- Prior result and confidence: Fail / 70%
- Current result and confidence: Pass / 95%
- New or remaining failure IDs: none
- Recommended owner: none (test-code review next)
- Remaining risks, blocked evidence, or untested scope: signing, notarization and other OS builds (runner only); Lead Radar and Proofline not exercised (constraint)

### API-REV-004 — Round 4: test-code review Local Fixes AT-01 and AT-02

- Triggering role, report path, and round: code reviewer, `api-e2e-test-review-report.md` (CRR-007 Fail), round 4
- Triggering finding or case IDs: AT-01 (`application-full-mode-probe.mjs` passed despite browser errors its own init script caused), AT-02 (fixed sleeps and an undeclared macOS-only lock in `application-short-folders-upgrade.e2e.test.ts`)
- Related revision IDs: CRR-007
- Why this entry was recorded: the API/E2E-owned Local Fixes and their reruns
- Coverage decisions or durable test paths changed:
  - `autobyteus-web/tests/e2e/application-full-mode-probe.mjs`: the init scripts run in the top window only. The probe fails on any browser error without a stated cause (allowed: the 409 after Stop, favicon). Warm-up errors are kept apart, and only the cold dev server's re-optimization signature is accepted there.
  - `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts`: the three fixed sleeps are now bounded, labelled waits on records (base raw traces, Agent activity Done, applications listed after recovery). UP-02 skips off macOS, and the header says why.
- Cases added, changed, removed, or rechecked: API-30 and API-12 rerun once each
- Commands, environment, fixture, or broader-validation delta: own clone from `8c3ff0bfca` and base `b441ecbb5c`; no product code changed (`aef781e599` as in round 3)

#### Prior Failure Resolution

| Prior Failure ID | Prior Classification | Resolution Evidence (case IDs) | Status |
| --- | --- | --- | --- |
| AT-01 | Local Fix (API/E2E) | API-30 round 4: `round-4/at01-run2/result.json` Pass with no browser errors; run 1 shows the check failing on real errors | Resolved |
| AT-02 | Local Fix (API/E2E) | API-12 round 4: 2/2, `base.answeredTracesAtStop` [1,1] | Resolved |

- Canonical artifacts and sections updated: execution report (Round, Environments, Cases, Durable Coverage, Cleanup, Result), progress log
- Prior result and confidence: Pass / 95%
- Current result and confidence: Pass / 95%
- New or remaining failure IDs: none
- Recommended owner: none (CRR-007 recheck of AT-01 and AT-02)
- Remaining risks, blocked evidence, or untested scope: as API-REV-003
