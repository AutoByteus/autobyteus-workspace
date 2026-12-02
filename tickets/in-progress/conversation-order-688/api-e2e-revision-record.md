# API/E2E Revision Record — conversation-order-688 (autobyteus-688)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md` IR-001 (Part A, direct route), round 1 | SR-011, IR-001 | N/A | Pass / 94% |
| API-REV-002 | Code reviewer, `code-review-report.md` CRR-002 Pass (Part B), round 1 of Part B | IR-005, IR-006, CRR-002, DEC-014 | N/A (Part B) | Fail (F-API-2 … F-API-5) |

## Revision Entries

### API-REV-001 — Part A baseline

- Trigger: IR-001 (`15a626a095`), Part A, direct route (Medium / Low). API/E2E round 1.
- Triggering finding or case IDs: none (baseline); API-01 … API-06.
- Durable test paths changed (`16cd2d4d70`): MS-E2E-005 in `message-sender-built-server.e2e.test.ts`. The suite's nodes carry the scripted AGY CLI.
- Cases: API-01 … API-06 run; AC-A4 is delivery's.

#### Prior Failure Resolution

None.

- Canonical artifacts: the coverage investigation, the execution report, `api-e2e-test-progress.md`, `evidence/API/`.
- Prior result and confidence: N/A. Current: Pass, 94%.
- New or remaining failure IDs: none. The whole phone probe is 122/122.
- Observation for Part B: F-4 was already reachable on standalone runs through the cross-run delivery (see the execution report).
- Recommended owner: delivery (the merge waits for the PM's word on beta.6, SR-011).
- Remaining risks: F-1's direct post isn't driven on a built node; DEC-010's untested phone shapes.

### API-REV-002 — Part B round 1: the suites rewritten to the history read; four product findings

- Trigger: CRR-002 Pass for Part B (code `6819358de4`). DEC-014: the IMP-18 server suites and IMP-19 web probes move to `agentRunHistoryPage`.
- Durable test changes: `c335d858bb` (128 files) and `511d082d47` (two-server `receives` and peer reads, the order-aware member turn end, the peer-switch evidence values). Two-server suite 62/62.
- Result: Fail. F-API-2 (switch markers missing from an active run's view), F-API-3 (a Team member's stream opened before its start never goes live), F-API-4 (a stored failed tool call loses its result), F-API-5 (Org root: a delegated Team member's failed-start error card missing). F-API-1 closed (not a defect).
- Open: Q-1 (the sidebar's member-open failure path), an evidence decision on the live-provider suites, the remaining web reworks.
- Recommended owner: the code reviewer (failure-origin review).

