# API/E2E Revision Record — autobyteus-789

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` CRR-002 / API/E2E round 1 | CRR-002, SR-005 | N/A | Fail / 76% |

## Revision Entries

### API-REV-001 — Round 1: stale suites made current; four product findings

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-002, round 2 pass), API/E2E round 1
- Triggering finding or case IDs: the reviewer's risks (live chat AC-003/AC-007/AC-011, restore tool exposure, Known Risk 1, phone routes and rows, stale Lead Radar suites, server E2E, SDK checks)
- Related revision IDs: CRR-002; solution SR-005
- Why this baseline was recorded: first API/E2E result for the ticket
- Coverage decisions or durable test paths changed:
  - stale, rewritten: the three gated server fixtures (contract 7); Lead Radar `lead-radar.e2e.test.ts`, `lead-radar.ui.e2e.test.ts` (also Studio drift since autobyteus-80, FU-006), `search-deletion.e2e.test.ts`, `live/live-full-run.ts` and support; phone MSP-781-3;
  - new: AB `application-agent-conversation.e2e.test.ts` (CONV-01..07); Lead Radar API-789-01..10, UI-789-01, `upgrade-from-1.1.0.e2e.test.ts`; live chat steps (`LIVE_RUN_CHAT`).
- Cases added, changed, removed, or rechecked: API-01, 04, 05, 06, 07, 08, 09, 10, 11a run; API-02, 03, 11, 12, 13, 14, 15, 16, 17 `Next Round`. None removed.
- Commands, environment, fixture, or broader-validation delta: every node under `env -i`; the browser harness serves Studio through the Nuxt dev proxy with the owner credential; a base node built at `a8d348cd22` and the published 1.1.0 asset for API-09; 1.2.0 packed with `COPYFILE_DISABLE=1` for API-09 (FU-005).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation (Durable Coverage To Update, Not Tested, Ambiguities); execution coverage report (all); `follow-ups.md` (FU-005, FU-006)
- Prior result and confidence: N/A
- Current result and confidence: Fail, 76%
- New or remaining failure IDs: F-1 (first turn ends before the watch, API-17/API-80-02), F-2 (conversation paging expires, CONV-06), F-3 (restored 1.1.0 run keeps its instructions, API-09), F-4 (no ERROR on the app stream for a native failed turn, CONV-03)
- Recommended owner: F-1, F-2 implementation engineer (`Local Fix`); F-3 Solution Designer (`Design Impact`); F-4 `Unclear`. The failure-origin review decides.
- Remaining risks, blocked evidence, or untested scope: the Next Round cases; AC-002 real Tavily open, waiting for DEC-009 (DEC-015); AC-011 on Codex waits for F-3's decision
