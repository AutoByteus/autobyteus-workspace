# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, handoff of 2026-12-23 | SR-020 | N/A | `Fail` | 9.1; category 3 Data-Flow Spines: 7 | AR-001 to AR-007 |
| ARCH-REV-002 | Round 2, corrections of round 1 | SR-021 | `Fail` | `Fail` | 9.7; category 7 Interface Boundaries: 8 | AR-006, AR-008, AR-009 |
| ARCH-REV-003 | Round 3, corrections of round 2 | SR-022 | `Fail` | `Pass` | 10; none below 10 | None open |
| ARCH-REV-004 | Round 4, API/E2E round 1 failed AC-002 | SR-023 | `Pass` | `Pass` | 10; none below 10 | None open; API-F-001, API-F-002 |

## Revision Entries

### ARCH-REV-001 — Initial review of usage per runtime and model

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, design package from the Solution Designer
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-to-architecture-review.md`; no findings
- Relevant solution revision IDs: `SR-020`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`
- What baseline was established: the behavior basis is confirmed. The stored rows, the migration order, who paid, the ownership settlement and the planned imports hold (0 new reciprocal folder pairs at `3cc98a570a`). Not carried through: the usage notice for a Team or Org without Tasks, former Org units, the Team row in Run details, three unread fields, and one date after an update from an old version.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (`High`), AR-002 to AR-005 (`Medium`), AR-006 and AR-007 (`Low`)
- Material classification changes: None (`Large`, `High`)
- Score change and the findings behind it: first score, 9.1
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the web side was read, not run; see Residual Risks in the report

### ARCH-REV-002 — Corrections of round 1

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, `/solution_designer`, SR-021 at `724046fbaa`
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-to-architecture-review.md`; AR-001 to AR-007
- Relevant solution revision IDs: `SR-021`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`
- What changed: six ticket documents, no source. DS-002 to DS-005 and the affected use cases were walked again; the import check is carried from round 1.

#### Prior Finding Resolution

| Finding | Status | Verified by |
| --- | --- | --- |
| AR-001 | Resolved | `rootOwning` uses `ownsAgentRun`: true for a member of a plain Team and for one that left but still works (`root-team-run.ts` l.234-238); a live Org answers false, so the Team is found |
| AR-002 | Resolved | `agents[]` holds current and former agents and `total` is their sum; the Org's former units have a source, `allUnitRunsOf`. The new rule for a Team's agents leaves another gap: AR-008 |
| AR-003 | Resolved | C-6 and DS-004: a Team is listed with all its members when one had usage; the provider applies it |
| AR-004 | Resolved | The three fields are gone from C-5, its example and the ported types |
| AR-005 | Resolved | The app-data migration sets the date; `initializeCoverage()` runs before it (`server-runtime.ts` l.158, l.186); in the shape inventory |
| AR-006 | Still open, `Low` | DeepSeek Harness is solved; local models on a relayed node are not. The wording I asked for in round 1 was incomplete |
| AR-007 | Resolved | Both module docs are in the change list |

- New or remaining finding IDs: AR-008 (`Medium`, new), AR-006 (`Low`, open after one revision), AR-009 (`Low`, new)
- Material classification changes: None (`Large`, `High`)
- Score change and the findings behind it: 9.1 to 9.7. Category 2: 8 to 10 (AR-004, AR-005); 3: 7 to 9.5 (AR-001); 10: 9.5 to 10 (AR-007); 11: 8 to 9.5 (AR-003 resolved, AR-009 new); 7 stays 8 (AR-002 resolved, AR-008 new)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the web side was read, not run; see Residual Risks in the report

### ARCH-REV-003 — Corrections of round 2

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, `/solution_designer`, SR-022 at `f017982dca`
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-to-architecture-review.md`; AR-006, AR-008, AR-009
- Relevant solution revision IDs: `SR-022`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed: five ticket documents, no source. UC-002 and UC-003 were walked again. The one new import was run through the module check: exit 0, 0 new pairs.

#### Prior Finding Resolution

| Finding | Status | Verified by |
| --- | --- | --- |
| AR-006 | Resolved | DS-005 needs a relayed node and a route of `kind: "relay"`. Checked against every branch of `routeFor` and `routeForNativeProvider` |
| AR-008 | Resolved | C-5b and `ownAgentRunIds(root)`: a Team and each unit of an Org take their agents from the file, together with the records by root Team. An agent is listed when it, or anything it delegated, used tokens. A test for it is required |
| AR-009 | Resolved | Only the first attempt since the start is waited for, successful or not; the ownership map, the interface table and the required test agree |

- New or remaining finding IDs: None
- Material classification changes: None (`Large`, `High`)
- Score change and the findings behind it: 9.7 to 10. Category 3: 9.5 to 10 (AR-006); 7: 8 to 10 (AR-008); 11: 9.5 to 10 (AR-009)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the web side was read, not run; two suggestions under Residual Risks in the report

### ARCH-REV-004 — Every token without a price is counted

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 4, `/solution_designer`, SR-023 at `a612321ead`
- Triggering role, report path, and finding IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, and `/code_reviewer`, `code-review-report.md` (CRR-003); API-F-001, API-F-002
- Relevant solution revision IDs: `SR-023`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed: each row of a run stores how many of its tokens have no price. One function decides it, per call for a run and from the tokens of a daily row. Earlier usage priced in part has no known count (DEC-030).

#### Prior Finding Resolution

| Finding | Status | Verified by |
| --- | --- | --- |
| AR-001 to AR-009 | Stay resolved | Not touched by SR-023 |
| API-F-002 | Corrected in the design | 6,000 random calls through the real fold and daily projection: the rule gives exactly the tokens without a cost, per call and per daily row. History of the daily row's identity and of the calculator read back to the table's first commit |
| API-F-001 | Corrected in the design | Every place of the page with an amount walked; VIS-04 looked at |

- New or remaining finding IDs: None
- Material classification changes: None (`Large`, `High`)
- Score change and the findings behind it: none, 10. The 10 of ARCH-REV-003 for categories 2 and 11 was too high: I had not compared C-5's definition of the count with REQ-003 for a row with and without a price
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the page and the changed migration were read, not run; two suggestions under Residual Risks in the report
