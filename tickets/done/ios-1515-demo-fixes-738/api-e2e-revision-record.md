# API/E2E Revision Record: autobyteus-738 (ios-1515-demo-fixes-738)

The current truth is `api-e2e-coverage-investigation.md` (the plan) and `api-e2e-execution-coverage-report.md` (the record
and the result).

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md`, round 1 | SR-001..SR-003, IR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: demo member streams and Messages, 16 px phone fields, "Not reachable" header; iOS 1.5.15 (380) re-check

- Triggering role, report path, and round: `/implementation_engineer`, `implementation-handoff.md` (IR-001), round 1,
  2026-12-07.
- Triggering finding or case IDs: none; this is the first validation.
- Related upstream revision IDs:
  - SR-001..SR-003 (requirements and design);
  - IR-001 (implementation; commits 66de618cbc, 8bb13c28c3, 6b50ef8590, 8d84962915, and the documents up to 1171aff2e5).
- Why this baseline was recorded: the first completed result for this ticket.
- Coverage decisions or durable test paths changed:
  - added `autobyteus-web/tests/e2e/mobile-run-reachability-738-cases.mjs` (MSP-738-1..3);
  - wired it into `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`.
- Cases added, changed, removed, or rechecked:
  - reused: R-IMP-02, -03, -06, -07, -10-11, -13, -14;
  - new: API-01..API-10 (all Pass).
- Commands, environment, fixture, or broader-validation delta:
  - the production phone bundle with real nodes (ENV-1);
  - iOS Release 1.5.15 (380) on iOS 26.1 simulators, the demo and a throwaway real node (ENV-2, ENV-3);
  - the Android 35 emulator with a throwaway node (ENV-4).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated:
  - `api-e2e-coverage-investigation.md` (all, including "Changed while running");
  - `api-e2e-execution-coverage-report.md` (all);
  - `api-e2e-test-progress.md`;
  - `evidence/api-e2e/`.
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 96% final (81% after the repository cases). Verdict: safe to submit the build
  from `1171aff2e5`: yes.
- New or remaining failure IDs: none
- Recommended owner: Delivery
- Remaining risks, blocked evidence, or untested scope:
  - iOS 27 (FU-738-002);
  - the founder's real iPhone and iPad;
  - a later merge into `personal` needs delivery's rerun by impact before a build is made from the merged commit.
