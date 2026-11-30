# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md` IR-001 (direct), round 1 | SR-001, IR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: every run kind rendered, a real peer run, a fresh-start release build

- Triggering role, report path and round: Implementation Engineer, `implementation-handoff.md` (IR-001), round 1, code
  `3ed8a6c847`.
- Triggering finding or case IDs: none (baseline). The handoff's note that AC-003 was spec-only.
- Related revision IDs: SR-001, IR-001.
- Coverage decisions or durable test paths changed:
  - `person-avatar-probe.mjs`: an Org run, O-001 and P-002;
  - new `mobile-person-avatar-cases.mjs` (MSP-124), registered in `mobile-shell-probe.mjs`.
- Cases: API-001…006.
- Commands, environment, fixture or broader-validation delta: the fresh-start build (`generated/graphql.ts` changed).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution report, progress log, `evidence/api-e2e/`.
- Prior result and confidence: N/A.
- Current result and confidence: `Pass`, 96%.
- New or remaining failure IDs: none.
- Recommended owner: `/delivery_engineer`.
- Remaining risks:
  - the peer 403 rests on the spec;
  - a peer run's delegation message shows as "You" (base behaviour; FU-001).
