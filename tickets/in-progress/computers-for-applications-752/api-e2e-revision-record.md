# API/E2E Revision Record: Computers for applications (autobyteus-752)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002, round 1 | IR-002, CRR-002, SR-003, ARCH-REV-002 | N/A | Pass / 96% |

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
