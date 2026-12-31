# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative; this is its short history.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, handoff of SR-031 | SR-031 | N/A | Fail (Design Impact) | 9.2; category 5: 7 | AR-001 to AR-005 |
| ARCH-REV-002 | Round 2, handoff of SR-032 | SR-032 | Fail (Design Impact) | Fail (Design Impact) | 9.7; category 5: 7 | AR-001 to AR-005 resolved; AR-006 new |
| ARCH-REV-003 | Round 3, handoff of SR-033 | SR-033 | Fail (Design Impact) | Pass | 10; none below 10 | AR-006 resolved |

## Revision Entries

### ARCH-REV-001: baseline; the moment one form replaces another, and three folder cycles

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 1, the Solution Designer's handoff
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/solution-to-architecture-review.md`; none
- Relevant solution revision IDs: SR-031
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What baseline was established: the opt-in rule, the contracts, the phone's details and the removals pass. DS-006 swaps on the wrong row signal (AR-001), the first form's draft ends before the form does (AR-002), the planned imports close three folder pairs (AR-003), the focus of the swap has no
  owner (AR-004), four labels are undefined (AR-005)

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (Medium), AR-002 (High), AR-003 (Medium), AR-004 (Medium), AR-005 (Low)
- Material classification changes: none; Large, High
- Score change and the findings behind it: baseline 9.2
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: how agents use the new texts is known only from the live check (AC-009)

### ARCH-REV-002: the five findings are resolved; an Org's chat that can't take a message empties an open form

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 2, the Solution Designer's handoff of SR-032
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/solution-to-architecture-review.md`; AR-001 to AR-005
- Relevant solution revision IDs: SR-032
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result: categories 3, 6 and 11 are at 10. Category 5 stays at 7 for another reason: the new rule for ending a draft reads `openRequestId`, which is also empty while an Org's run can't take a message

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-032 | DS-006: a row stands only when its call resolved to this ID; `requestRow`; `settling` begins when F gets a value |
| AR-002 | Open | Resolved | SR-032 | "When a draft ends": the list message no longer ends a replaced draft; rows 5 to 7. The condition of the new rule is AR-006 |
| AR-003 | Open | Resolved | SR-032 | Dependency Rules and file mapping hold the three moves; `check.mjs` on stubs in my clone: exit 0 |
| AR-004 | Open | Resolved | SR-032 | `useRequestInFeed` notes the focus before the change and sets it after it |
| AR-005 | Open | Resolved | SR-032 | No undefined label is left in `design-spec.md` |

- New or remaining finding IDs: AR-006 (High)
- Material classification changes: none; Large, High
- Score change and the findings behind it: 9.2 to 9.7; AR-001 to AR-005 resolved, AR-006 new
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: AR-006 is read from the code, not run; how agents use the new texts is known only from the live check (AC-009)

### ARCH-REV-003: Pass; "open" follows the list, not whether he can answer now

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: round 3, the Solution Designer's handoff of SR-033
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoffs/solution-to-architecture-review.md`; AR-006
- Relevant solution revision IDs: SR-033
- Prior authoritative decision: Fail (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed in the review result: category 5 is at 10. The designer's variant is better than my proposal: `openRequestId` loses the access condition, so "open" keeps one owner

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open | Resolved | SR-033 | DS-006 "O is open" and its eight rows; "When a draft ends", first two cases; overlap row on "Open"; my walk of a lost connection before and during Send |

- New or remaining finding IDs: none
- Material classification changes: none; Large, High
- Score change and the findings behind it: 9.7 to 10; AR-006 resolved
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: two hints for implementation in the report's Residual Risks; how agents use the new texts is known only from the live check (AC-009)
