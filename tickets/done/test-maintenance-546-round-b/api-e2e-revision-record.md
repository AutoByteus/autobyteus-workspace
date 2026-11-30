# API/E2E Revision Record — test-maintenance-546, Round B

The latest coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-B01 | Implementation engineer, `implementation-handoff.md` (IR-001), Round B | SR-004, IR-001 | N/A | Pass / 94.3% |

## Revision Entries

### API-REV-B01 — Round B: removal checked; every caller class rerun; REQ-015 on the packaged app

- Triggering role, report path, and round: implementation engineer, `tickets/in-progress/test-maintenance-546-round-b/implementation-handoff.md` (IR-001).
- Related revision IDs: SR-004, IR-001.
- Why recorded: first API/E2E result for Round B.
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/runtime/claude-agent-effort-only-live.e2e.test.ts` reads frames through the shared `agentStreamFramesOf`. Without it the suite fails for every turn since autobyteus-461, which predates Round B.
- Cases: API-B00..B11, plus reused API-R1 (`evidence/API-B-runs/summary.log`).
- Commands, environment, fixture, or broader-validation delta: `env -i` with a fresh HOME and each suite's gates; live runs through the test vault (Anthropic, DeepSeek; Claude CLI in api-key mode).

#### Prior Failure Resolution

None.

- Canonical artifacts: coverage investigation, execution report, test progress log, `follow-ups.md` (FU-B07, FU-B08 added).
- Current result and confidence: Pass, 94.3%.
- New or remaining failure IDs: none from Round B. These pre-existing failures are recorded: FU-B02, FU-B03, FU-B04 (tree probe), FU-B05, FU-B07 (RC-57 race) and FU-B08 (dsh rc.5 composition).
- Recommended owner: delivery engineer.
- Remaining risks:
  - live suites not run: Grok ×2, Codex/LM Studio, semantic-memory, search-memory, skill-links, agy-compaction;
  - BR-015's second-restart browser errors, seen once upstream and not reproduced (FU-B04 hides the path).
