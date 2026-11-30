# API/E2E Revision Record — small-followups-654 (autobyteus-654)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md` CRR-002 Pass, round 1 | SR-003, IR-002, CRR-002 | N/A | Pass / 93% |

## Revision Entries

### API-REV-001 — Baseline: K1 through a real agent turn, I1 in the desktop window, J1 same size and second, H4 in a real long turn, the whole phone probe

- Trigger: the code reviewer's CRR-002 Pass (round 2 of review); API/E2E round 1. Code `06e8f976c1`.
- Triggering finding or case IDs: none (baseline); API-01 … API-12.
- Durable test paths changed (commits `d7bd55d7af`, `41baa7e362`):
  - RF-01, new built-server suite (K1);
  - RSW-02 in the runtime-switch probe (I1);
  - MSP-39's same-size, same-second rewrite (J1);
  - MSP-124, a new phone case (H4);
  - the node-files E2E: a stale ETag assertion rewritten to the new form (exact), and J1 at the phone's file route (`41baa7e362`).
- Cases: API-01 … API-10 run. API-11 (H2, H3 end to end) and API-12 (P, D, FU-006, the live-gated cases) are recorded as not run, with their reasons.
- New follow-ups: FU-007 (a live Team member's open loses to the history sync's mount, a base race) and FU-008 (a spec's Monaco import against a 10 s hook timeout).

#### Prior Failure Resolution

None.

- Canonical artifacts: the coverage investigation, the execution report, `api-e2e-test-progress.md`, `evidence/API/`, `follow-ups.md` (FU-007 new).
- Prior result and confidence: N/A. Current: Pass, 93%.
- New or remaining failure IDs:
  - MSP-82 and MSP-87 are FU-003 (urgent, known red).
  - MSP-105 failed once in the whole phone run, from an open race that predates this branch. It is now FU-007.
- Recommended owner: the code reviewer (test-code review), then delivery. P waits for the founder (DEC-002).
- Remaining risks:
  - H2 and H3 are proven by specs only.
  - FU-003 leaves an Org started from its own view without live output.
  - FU-007: a first tap on a live Team member can do nothing under load.
