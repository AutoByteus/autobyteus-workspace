# API/E2E Revision Record: Computers for applications (autobyteus-752)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 1 | IR-002, CRR-002, SR-003, ARCH-REV-002 | N/A | Pass / 96% |
| API-REV-002 | `/code_reviewer`, `code-review-report.md` CRR-005 (and CRR-006), round 2 | IR-003, IR-004, IR-005, CRR-005, CRR-006, SR-004, SR-005, DEC-010, TR-001 | Pass / 96% | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: computers for applications over the real boundaries

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002 Pass), round 1.
- Triggering finding or case IDs: none (first validation).
- Related revision IDs: implementation IR-002; code review CRR-002; solution SR-003; architecture review ARCH-REV-002.
- Why this baseline was recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed: added the gated live suite `autobyteus-server-ts/tests/e2e/applications/application-computers-live.e2e.test.ts` (CFA-01..10). Added its fixture `tests/fixtures/application-computers/` (the computer probe package, and the short-idle module hook for the built server).
- Cases added, changed, removed, or rechecked: API-R00..R06, API-L01..L13 as planned. Changes from the plan:
  - idle limit 3 minutes;
  - node restart by a normal stop;
  - API-L11 on the server's standalone host with a vault model;
  - API-L13 with a vault model;
  - API-R03's `verify-packed` checks run with pnpm 10/11/12 outside corepack's `latest` launcher.
- Commands, environment, fixture, or broader-validation delta: see the execution report's Tested Builds (ENV-1..3) and `evidence/API-README.md`.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated:
  - `api-e2e-coverage-investigation.md` (round 1);
  - `api-e2e-execution-coverage-report.md`;
  - `api-e2e-test-progress.md`;
  - `follow-ups.md` (FU-752-04, FU-752-05);
  - `evidence/API-*`;
  - `probes/api-l1*.mjs`.
- Prior result and confidence: N/A
- Current result and confidence: Pass, 96%
- New or remaining failure IDs: none. Test faults found and fixed inside the round:
  - the suite's import lookup (run 1);
  - the L12 probe's GraphQL body;
  - the L11 probe's demo start and its check of the command's refusal.
- Recommended owner: `/code_reviewer` for the test-code review.
- Remaining risks, blocked evidence, or untested scope:
  - FU-752-04 (urgent, the SDK release check);
  - FU-752-05 (duplicate delivery at restart, within contract);
  - `COMPUTER_REMOVED_WHILE_STARTING` as a tool result is not observable live (unit-proven);
  - SDK publication and app signing are not tested (secrets).

### API-REV-002 — The merged tree, and AC-012 live

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-005 Pass; CRR-006 Pass arrived during the round), round 2.
- Triggering finding or case IDs: none failed. The reviewer asked for AC-012 live coverage and a CFA rerun on the merged tree.
- Related revision IDs:
  - implementation IR-003 (base refresh), IR-004, IR-005;
  - solution SR-004, SR-005 (DEC-010, AR-006);
  - code review CRR-005, CRR-006;
  - test review TR-001 (corrected by delivery in `992277351e`).
- Why this revision was recorded: the code under test changed. It now has:
  - the merge `45a8905c9a` (autobyteus-80, SDK 0.1.3);
  - the binding delete that removes its computers;
  - the record-write check;
  - the queued list.
- Coverage decisions or durable test paths changed:
  - `application-computers-live.e2e.test.ts` gains CFA-11 (AC-012);
  - `tests/fixtures/application-computers/build-package.mjs` gains the backend query `deleteBinding`.
  - Nothing removed.
- Cases added, changed, removed, or rechecked:
  - new: API-L14 (CFA-11) and API-R07 (typecheck);
  - rechecked on the merged tree: API-R01..R06, API-L01..L13 (same IDs; evidence files end in `-r2`);
  - API-R00 reuses IMP-13..IMP-29;
  - API-R05 now also runs `plain-computer-live`.
- Commands, environment, fixture, or broader-validation delta:
  - ENV-4/ENV-5 are the fresh clone and `.app` at `e166880cf2` (1.5.16-beta.2);
  - `pnpm test:e2e` runs from the root;
  - the latest pnpm in the FU-752-04 substitute is 12.28.0.

#### Prior Failure Resolution

None (API-REV-001 passed).

- Canonical artifacts and sections updated:
  - `api-e2e-coverage-investigation.md` (meta, round 2 section);
  - `api-e2e-execution-coverage-report.md` (rewritten for round 2);
  - `api-e2e-test-progress.md` (round 2);
  - `evidence/API-README.md`;
  - `evidence/*-r2*`, `evidence/API-L01-L14-cfa-r2/`, `evidence/API-L13-r2/`, `evidence/API-R05-r2/`, `evidence/API-R07-server-typecheck-r2.log`.
- Prior result and confidence: Pass, 96%
- Current result and confidence: Pass, 95%
- New or remaining failure IDs: none. Faults inside the round, neither a product result:
  - CFA run 1: my own rebuild of the worktree server during the run (`pnpm test-vault status`); run 2 is authoritative;
  - the first whole-E2E launch: the wrong package for `test:e2e`.
- Notes for delivery:
  - the § Computers "Versions" line names released versions without computers (API-R06);
  - the SDK packages carry 0.1.3, already published without computers (API-R03, DEC-006).

