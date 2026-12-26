# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, first review | SR-005 | N/A | Fail (Design Impact) | 9.4; 7 (category 3) | AR-001 to AR-004 |
| ARCH-REV-002 | Round 2, answers to round 1 | SR-006 | Fail | Fail (Design Impact) | 9.8; 8 (category 11) | AR-001 to AR-004 resolved; AR-005 new (Medium) |
| ARCH-REV-003 | Round 3, answer to round 2 | SR-007 | Fail | Pass | 10; 10 | AR-005 resolved |

## Revision Entries

### ARCH-REV-001 — First review: contract and program hold, four gaps in the phone apps and the web app

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-architecture-review.md`; none
- Relevant solution revision IDs: `SR-005`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: the baseline, at `f6e7ad4146`. Contract version 8, both version mixes, the one-time offer, the life of an unused phone, the persisted data and the release order hold. The iPhone's share sheet, one type's place, one missing answer and one sentence are open.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002, AR-003 (Medium), AR-004 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the phone apps were read, not run; the real WireGuard app is first tried in validation

### ARCH-REV-002 — Round 1 answered; the new rule for the end of a look has a gap on the iPhone

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 2, `SR-006`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-architecture-review.md`; AR-001 to AR-004
- Relevant solution revision IDs: `SR-006`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result or what baseline was established: all four findings are resolved, and the suggestions taken over hold. The rule added for AR-003 ends a look when the iPhone's scanner opens, and nothing starts it again.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-006: D-9, DS-4, file mapping | outcome `wireGuardCode` without text; both callers of `SharedTextAction.classify` in the code are named; the sheet stores and shows nothing; its words are approved ones |
| AR-002 | Open (Medium) | Resolved | SR-006: `types/vpnPhones.ts`, Dependencies | no file in `web/types/` imports `utils/phoneAccess`; no file in `utils/phoneAccess` imports a store |
| AR-003 | Open (Medium) | Resolved | SR-006: `AddedNodeOffer` now Modify, state "not on the VPN", "The end of a look" | every reader of the state found by search is in the mapping; what the rule leaves open is new: AR-005 |
| AR-004 | Open (Low) | Resolved | SR-006: DS-7 | the frame named in `extension=` only |

- New or remaining finding IDs: AR-005 (Medium)
- Material classification changes: none
- Score change and the resolved or new findings behind it: 9.4 to 9.8. Categories 3, 4 and 6 to 10; category 11 from 10 to 8 (AR-005)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: as in the report

### ARCH-REV-003 — The iPhone's scanner no longer leaves a look without an end

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 3, `SR-007`
- Triggering role, report path, and finding IDs: `/solution_designer`; `handoff-architecture-review.md`; AR-005
- Relevant solution revision IDs: `SR-007`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result or what baseline was established: the last open finding is resolved. The designer's own choice, that an answer already on the screen stays when the scanner closes, is sound: no look is waiting below it.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-005 | Open (Medium) | Resolved | SR-007: "The iPhone's scanner lies over the screen", one row of the walk | each way the scanner closes in the code (closed by the user, camera problem, code, demo) has its rule, and one owner, the coordinator, that ends the look and starts it again |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 9.8 to 10; category 11 from 8 to 10 (AR-005)
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the phone apps were read, not run; the real WireGuard app is first tried in validation
