# API/E2E Revision Record — compaction-card-placement-60 (autobyteus-60)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-002, ARCH-REV-002, IR-001, CRR-001 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — First validation: the card is between its parts on a real node, a phone and member views

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1.
- Triggering finding or case IDs: none (code review passed with no findings).
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002,
  ARCH-REV-002, IR-001, CRR-001.
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed:
  - Added `test-support/conversation-order/compaction-card.integration.test.ts` (and its history builder, entry point
    and README), `autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs`, phone case
    `MSP-60-1` in `autobyteus-web/tests/e2e/mobile-compaction-card-cases.mjs` (commit `15380a6342`).
  - Baseline fix in `autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs` (commit `ce3a8c3963`).
  - Nothing removed: no existing test asserted the old behavior.
- Cases added, changed, removed, or rechecked: API-01..API-18.
- Commands, environment, fixture, or broader-validation delta: broader validation `Required` and run (desktop web and
  phone bundle against a built node with a scripted Claude CLI). `origin/personal` `e649c44e69` merged during the round
  (`89a7a07962`); AC-008 ran on the merged commit.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log,
  `follow-ups.md` (FU-003, FU-004, FU-005), evidence, probes.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A.
- Current result and confidence: Pass, 95%.
- New or remaining failure IDs: none for this ticket. Outside it: FU-005 (urgent; whole phone probe `MSP-08` can turn
  red until fixed); the two failures recorded in autobyteus-16.
- Recommended owner: `/code_reviewer` for the proportional test-code review.
- Remaining risks, blocked evidence, or untested scope: after a finished turn a reload shows what the node serves, which
  starts at the last successful compaction (FU-003); no compaction by a real model; Electron shell not run
  (renderer-only change).
