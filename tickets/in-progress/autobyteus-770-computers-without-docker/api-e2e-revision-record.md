# API/E2E Revision Record — autobyteus-770

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution report (`api-e2e-execution-coverage-report.md`) are authoritative; this file keeps the history.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002 Pass, round 1 | SR-007, ARCH-REV-003, IR-002, CRR-002; DEC-012 | N/A | Fail / 80% |
| API-REV-002 | `/code_reviewer`, `code-review-report.md` CRR-004 Pass, round 2 | CRR-003 (FO-1, FO-2), SR-008, SR-009, ARCH-REV-005, IR-003, CRR-004; DEC-012 | Fail / 80% | Pass / 95% |
| API-REV-003 | `/code_reviewer`, `api-e2e-test-review-report.md` CRR-005 Fail (TF-1, TF-2: comments, `Local Fix`) | CRR-005 | Pass / 95% | Pass / 95% |

## Revision Entries

### API-REV-001 — `Baseline: the Computer Engine on a real VM; Off/Remove during a start fail`

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002, score 9.95), round 1.
- Triggering finding or case IDs:
  - CRR-002 F-4, which planned AC-007's Update case (CEL-07).
  - CRR-002 C-4, held as `Unclear` (the CEL-10 probe).
  - The live suites reworked to the Computer Engine.
- Related revision IDs: SR-007, ARCH-REV-003, IR-002, CRR-002; evidence decision DEC-012.
- Why this baseline was recorded: the first completed validation of T-1.
- Coverage decisions or durable test paths changed:
  - Added `computer-engine-live.e2e.test.ts` (CEL-01…09, CEL-11) and `remove-docker-desktop-computers-live.e2e.test.ts` (RDC-01…03).
  - Added the helpers `helpers/test-engine.ts` and `helpers/test-engine-host.mjs`.
  - Reworked from Docker Desktop to the test engine: `computer-live`, `computer-desktop-live`, `application-computers-live`, `sandboxes-migration-live` and `plain-computer-live`.
  - Fixed the scripted evaluator fixture `agy-failure-cli.mjs` (its tool-call timeout was ignored).
- Cases added, changed, removed, or rechecked:
  - Added during execution: CEL-11, PROBE-VM60, PROBE-TOOL60/60b.
  - CEL-10 ran as a temporary probe and was removed from the suite.
  - SBM-01 was renamed MIG-01.
- Commands, environment, fixture, or broader-validation delta:
  - Under DEC-012: test-owned built nodes under `env -i`, the real package from a test-signed catalog, and the pinned files from P-3's folder.
  - A shared test engine at `/private/tmp/ab770e` for the 739/752 suites, plus the node image `ab770/autobyteus-server:t1`.
  - One VM at a time.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: the coverage investigation (Planned Cases, environment, Not Tested, Ambiguities); the execution report (all sections); `follow-ups.md` (FU-770-05, FU-770-06).
- Prior result and confidence: N/A
- Current result and confidence: `Fail`, 80% (post-repository 70%)
- New or remaining failure IDs:
  - F-1 (CEL-11, AC-007): Off during a computer's start leaves its record.
  - F-2 (CEL-10 probe, C-4, AC-007): Remove during the engine's start fails and leaves the VM running.
- Recommended owner: F-1 `Local Fix`, implementation engineer; F-2 `Unclear`, for the code reviewer's failure-origin review.
- Remaining risks, blocked evidence, or untested scope:
  - AC-001 on a clean macOS account: only the user can check it.
  - AC-010 (Linux) belongs to T-2.
  - FU-770-07 (R-B; first recorded as FU-770-05, an ID the Solution Designer had already used, renumbered in round 2): the first computer takes about 2 minutes.
  - FU-770-06 (urgent, sent): the SDK verify job fails with pnpm 12, independent of this change.
  - The durable test changes wait for test-code review with the passing round.

### API-REV-002 — `Round 2: Off, Update and Remove during a start pass on a real VM`

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-004 Pass, round-3 source review of IR-003), round 2.
- Triggering finding or case IDs: CRR-003 FO-1 (CEL-11) and FO-2 (the CEL-10 probe, C-4), resolved in code by SR-008/009; CRR-004 C-15 (held for API/E2E: the host agent, `limactl stop --force` of a stopped machine); the implementation handoff's hints (Remove/Update during the boot; Update right after the last computer).
- Related revision IDs: SR-008, SR-009, ARCH-REV-005, IR-003, CRR-003, CRR-004; DEC-012.
- Why this revision was recorded: the rerun after the fixes for round 1's failures.
- Coverage decisions or durable test paths changed: `computer-engine-live.e2e.test.ts` only: CEL-10 durable (Remove during the boot, process listing), CEL-12 (Update right after the last computer) and CEL-13 (Update during the boot) added, CEL-11 tightened (`COMPUTER_REMOVED_WHILE_STARTING`, no record when Off answers, none `removing`, no cleanup-failure line), CEL-04 checks `limactl stop --force` of a stopped machine (C-15).
- Cases added, changed, removed, or rechecked: rechecked first CEL-11 and CEL-10; reran CEL-01…09, PLC, RDC, CFA, CMP, the server typecheck and the non-live E2E of the changed areas (AE-10r); reused IMP-18…21 (implementation, `5c8e5f0a48`/`ac4ed3d`), and from round 1 AE-04/05/07/08/09/11, DSK, MIG and UI-01, with the reasons in the investigation's round-2 table.
- Commands, environment, fixture, or broader-validation delta: my branch with the ticket branch merged at `188e13049a` (`03e696a866`); extensions `ac4ed3d`; a new shared engine and a node image rebuilt from this build; run scripts `EV/scripts/run-r2.sh`, `engine-r2.sh`, `node-image-r2.sh`, `suites-r2.sh`.

#### Prior Failure Resolution

| Prior Failure ID | Rechecked By | Result | Evidence |
| --- | --- | --- | --- |
| F-1 (CEL-11): Off during a computer's start left its record `removing` | CEL-11 (round 2) | Resolved | `CEL-r2/CEL-11.json`: `recordsWhenOffAnswered: []`, create `COMPUTER_REMOVED_WHILE_STARTING`, `recordsAfterRefusal: []`, `cleanupFailures: []` |
| F-2 (CEL-10 probe, C-4): Remove during the engine's start failed (`ENOTEMPTY`) and left the host agent running | CEL-10 (round 2, durable); CEL-13 (Update during the boot) | Resolved | `CEL-r2/CEL-10.json`: `removeMs: 784`, `errors: []`, `processesAfterRemove.last: []`, both folders gone, VM count 1→1; `CEL-r2/CEL-13.json` likewise |

- Canonical artifacts and sections updated: the coverage investigation (meta, basis, scenarios, Planned Cases, round-2 reuse table, Ambiguities, Decision); the execution report (Round, environments, Cases, AC proof, scorecard, broader validation, durable coverage, cleanup, result); `follow-ups.md` (my R-B row renumbered FU-770-07).
- Prior result and confidence: `Fail`, 80%
- Current result and confidence: `Pass`, 95% (post-repository 80%)
- New or remaining failure IDs: none.
- Recommended owner: — (test-code review requested from `/code_reviewer`).
- Remaining risks, blocked evidence, or untested scope:
  - AC-001 on a clean macOS account: only the user can check it.
  - AC-010 (Linux): T-2.
  - C-15's millisecond window (a host agent launched but without its pid file yet) was not aimed at.
  - FU-770-07 (R-B; the first computer took 126.9 s again) and FU-770-06 (urgent, sent in round 1).

### API-REV-003 — `CRR-005 Local Fix: test headers match the cases`

- Triggering role, report path, and round: `/code_reviewer`, `api-e2e-test-review-report.md` (CRR-005, test-code review of both rounds: Fail on TF-1 and TF-2, comments only), round 2 re-entry.
- Triggering finding or case IDs: TF-1 (`computer-engine-live.e2e.test.ts` header index, run order, VM describe title), TF-2 (`computer-desktop-live.e2e.test.ts` header named a stand-in provider where the role itself is mocked); the optional note on CEL-11's `finally`.
- Related revision IDs: CRR-005.
- Why this revision was recorded: the Local Fix's result.
- Coverage decisions or durable test paths changed: comments in both files; CEL-11's `finally` turns On without asserting, so its own failure cannot be hidden (CEL-10's create fails when the engine is not on). No assertion of a case changed.
- Cases added, changed, removed, or rechecked: TF-fix (typecheck PASS at the baseline; both files load and skip without their gates). No live suite rerun (comments only, as CRR-005 says).
- Commands, environment, fixture, or broader-validation delta: fresh clone `/private/tmp/ab770w` at `a69d192b9c`, frozen install, build, `node ./scripts/typecheck.mjs`.

#### Prior Failure Resolution

| Prior Failure ID | Rechecked By | Result | Evidence |
| --- | --- | --- | --- |
| TF-1 | TF-fix | Resolved | commit `a69d192b9c` (header lists CEL-01…13 with CEL-04's C-15 check, the order CEL-09 → 02 → 03 → 04 → 05 → 06 → 07 → 12 → 13 → 08 → 11 → 10, CEL-11 ends with On; describe "CEL-02…CEL-13") |
| TF-2 | TF-fix | Resolved | commit `a69d192b9c` (`ComputerEngineRole` itself mocked; the real role and provider proven in CEL, the real role with a catalog stand-in provider in CMP and CFA) |

- Canonical artifacts and sections updated: the execution report (Round, Cases: TF-fix, Durable Coverage); this record.
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none.
- Recommended owner: — (quick re-review requested from `/code_reviewer`).
- Remaining risks, blocked evidence, or untested scope: as API-REV-002.

