# API/E2E Revision Record — autobyteus-90

The latest coverage investigation and execution coverage report remain authoritative. This record holds the baseline
and later deltas.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-003 (Pass 10/10), round 1 | SR-007, ARCH-REV-003/004, IR-003, CRR-003 | N/A | Pass / 95.5% |
| API-REV-002 | Code Reviewer, `api-e2e-test-review-report.md` CRR-004 (Fail, Local Fix TR-001), round 2 | CRR-004 | Pass / 95.5% | Pass / 95.5% |

## Revision Entries

### API-REV-001 — Baseline: live built-server proof of mid-turn compaction and in-turn intake; stale gated cases rewritten

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-003), round 1
- Triggering finding or case IDs: AC-002 and AC-009 left to API/E2E; whole server E2E suite; the reviewer's request
  for one check of a model with no context-window metadata (CR-004)
- Related revision IDs: SR-007, ARCH-REV-003, ARCH-REV-004, IR-003, CRR-003
- Why this baseline was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts`
    (LT90-E2E-001/002 gated live; LT90-E2E-003 ungated) and `autobyteus-server-ts/tests/fixtures/provider-call-recorder.mjs`
  - Updated `autobyteus-compaction-cache-reuse-live.e2e.test.ts` (the crossing now compacts inside T3; CCR-E2E-002
    rewritten) and `autobyteus-native-output-limit-recovery-live.e2e.test.ts` (OLR-E2E-007: size-refusal flow)
- Cases added, changed, removed, or rechecked: API-01 (reused IMP checks), API-02..API-08 new
- Commands, environment, fixture, or broader-validation delta: built server with a preloaded provider-call recorder;
  Haiku 5.5 from the test vault; Opus 5.5 for the strict CCR-E2E-002 run; whole `pnpm test:e2e` under `env -i`; fresh
  clone of `a923442636`. Fixture sizes of LT90-E2E-001 and OLR-E2E-007 set from first runs (report, Deviations).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all), `api-e2e-execution-coverage-report.md`
  (all), `api-e2e-test-progress.md`, `follow-ups.md` (FU-004, FU-005, FU-006)
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.5% (no applicable category below 90%)
- New or remaining failure IDs: None in scope. API-07 had 4 failures caused by the machine (FU-006, urgent, sent to the
  Solution Designer)
- Recommended owner: — (Pass; next `/code_reviewer` for test-code review)
- Remaining risks, blocked evidence, or untested scope: no live mid-turn check on providers other than Anthropic
  (no keys; DEC-009); the context-window stop comes from rewriting a real response; desktop packaging was not run
  (needs the macOS runner; no packaging input changed)

### API-REV-002 — TR-001: stale comments in the cache-reuse suite

- Triggering role, report path, and round: `/code_reviewer`, `api-e2e-test-review-report.md` (CRR-004), round 2
- Triggering finding or case IDs: TR-001 (Local Fix, API/E2E); the optional LT90-E2E-001 cleanup
- Related revision IDs: CRR-004
- Why this revision was recorded: the comments in `autobyteus-compaction-cache-reuse-live.e2e.test.ts` (the header
  and the Settings comment) still named the removed `target_unattainable` refusal
- Coverage decisions or durable test paths changed:
  - Both comments now name the current outcomes of a small budget: a `no_recent` or `partial` plan, or the
    "cannot fit" end of the turn (REQ-005, REQ-007). The unverified claim that an override at or below the max output
    "hangs the run" became "no compaction can be planned".
  - LT90-E2E-001: the turn-completed check no longer has the no-op `long.frames.at(-1) &&` and gained the message
    "the turn completed".
- Cases added, changed, removed, or rechecked: none rerun. Only comments and an assertion message changed, and the
  assertion keeps the same condition. Both files type-check with no errors (`tsc -p tsconfig.tests.json`).
- Commands, environment, fixture, or broader-validation delta: None

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| TR-001 (CRR-004) | Local Fix (API/E2E) | Comments reworded | API-04 (unchanged result) |

- Canonical artifacts and sections updated: this record; `api-e2e-test-progress.md`
- Prior result and confidence: Pass, 95.5%
- Current result and confidence: Pass, 95.5%
- New or remaining failure IDs: None
- Recommended owner: — (next `/code_reviewer`, proportional test review)
- Remaining risks, blocked evidence, or untested scope: unchanged from API-REV-001
