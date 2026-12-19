# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / first review | SR-001, SR-002 | N/A | Fail (`Design Impact`) | 9.5; category 3 at 7 | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | 2 / SR-003 | SR-003 | Fail | Fail (`Design Impact`) | 9.6; categories 10 and 11 at 8 | AR-001, AR-002, AR-003 resolved; AR-004, AR-005 new |
| ARCH-REV-003 | 3 / SR-004, SR-005 | SR-004, SR-005 | Fail | Pass | 10; none below 10 | AR-004, AR-005 resolved |

## Revision Entries

### ARCH-REV-001 — Initial baseline: D-1 to D-5 sound, the reconnect read is incomplete

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, first architecture review
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff.md`, none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (`Design Impact`)
- What baseline was established: the behavior basis is confirmed; the data contract, the migration and the dependency graph pass. The planned imports were checked in a throwaway clone at `d6be5e8f68`: no new reciprocal folder pair.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium), AR-003 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: initial score; category 1 at 9.5 (AR-003), 3 at 7 (AR-001), 11 at 8 (AR-002), the others 10
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: R-001 as recorded in the design; no test, typecheck, probe or app was run in this review

### ARCH-REV-002 — Reconnect rule accepted; one display state and the dead code remain

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, SR-003 at `89e1cf7dc4`
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff.md`, AR-001 to AR-003
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (`Design Impact`)
- Current authoritative decision: Fail (`Design Impact`)
- What changed in the review result: the round 1 findings are resolved. The three cases the Solution Designer added (first read failed, roll-up asked for during a read, failing read after a newer ask) were walked by card and by read state and are right, except for what the new Team total entry shows.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003 | DS-005's table lists each stream's projections; the agent stream covers every subject except `peerRun`; interface rows, inventory, walk and AC-009 agree |
| AR-002 | Open, Medium | Resolved | SR-003 | The action sets `refresh_required` and raises `liveGeneration`; checked against the scope watcher and the stable-read loop |
| AR-003 | Open, Low | Resolved | SR-003 | Evidence table, Key Tradeoffs and DEC-001 match `compaction-threshold-gate.ts:69-95` |

- New or remaining finding IDs: AR-004 (Medium, new text in SR-003), AR-005 (Medium, present in round 1 and missed then)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: category 1 from 9.5 to 10 (AR-003), 3 from 7 to 10 (AR-001); 11 stays 8 (AR-002 resolved, AR-004 new); 10 from 10 to 8 (AR-005)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: R-001; no test, typecheck, probe or app was run in this review

### ARCH-REV-003 — Pass, with the user's rule that a summary has no size limit

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, SR-004 and SR-005 at `16a4ea661c`
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff.md`, AR-004 and AR-005
- Relevant solution revision IDs: SR-004, SR-005
- Prior authoritative decision: Fail (`Design Impact`)
- Current authoritative decision: Pass
- What changed in the review result: D-1 changed by the user's decision (REQ-001, DEC-001) and was reviewed again from acceptance through the next reading, the suppression, the hard limit and the rejection. It holds. Both round 2 findings are resolved.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open, Medium | Resolved | SR-005 | The interface row creates the entry with `summary: null`; the guidance adds its display to the AC-009 spec; checked against the store's entry type and `TeamTokenUsageSummary.vue` |
| AR-005 | Open, Medium | Resolved | SR-005 | All six names are in the removal plan; a name scan of the other touched source files found no other dead function or class |

- New or remaining finding IDs: none
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: category 10 from 8 to 10 (AR-005), 11 from 8 to 10 (AR-004)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: R-001; D-1's wider rule has not been run yet; no test, typecheck, probe or app was run in this review
