# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative. This file records the baseline and each later change.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / first review of the completed design | SR-001, SR-002 | N/A | Fail (`Design Impact`) | 9.3; Design Walk 7 | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | 2 / revised design SR-004 | SR-003, SR-004 | Fail | Pass | 10.0 (average 9.95); Data-Flow Spines 9.5 | AR-001 to AR-004 resolved; AR-005 new (Low) |

## Revision Entries

### ARCH-REV-001 — Access and touch hold; zoom rule, one import and one spine need a revision

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 1, first review
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the two routes opened to a phone (DS-001, UC-012), the message contract, the SDK's hosted screen and the touch ownership (DS-004) hold against the code. The design fails on the zoom's height rule in landscape, a new folder cycle, and two orders for ending a view.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium), AR-003 (Medium), AR-004 (Low)
- Material classification changes: none; Medium / High stays
- Score change and the findings behind it: baseline 9.3; category 3: 8 (AR-003), 6: 8 (AR-002), 9: 9.5 (AR-004), 11: 7 (AR-001)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the page's own picture after the phone was locked; the Android app, access from outside the home and an agent's real computer are not tried yet

### ARCH-REV-002 — The four findings are resolved; ready for implementation

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 2, the revision after ARCH-REV-001
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001 to AR-004
- Relevant solution revision IDs: SR-003 (release decision, no design change), SR-004
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: the zoom rule, the target's address and the end of a view are decided and walk through; UC-013 (the page's picture after the phone was put away) is new and holds.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-004; DS-005 table, walk, AC-012 | My own calculation: factor 1 when Control connects (294 -> 289 px) and when full screen is left (390 -> 289 px); the size is kept with a 200 px keyboard. The cause comes from `useKeyboardHeight`, which works for a covered and a shrunk page |
| AR-002 | Open, Medium | Resolved | SR-004; Dependency Rules, `DesktopTarget` | Module check with stubs of the revised imports: no new pair, exit 0 |
| AR-003 | Open, Medium | Resolved | SR-004; DS-006, "One rule for the end of a view" | DS-006 runs in DS-003's order; the "entry without a view" rule is checked only when an entry is entered |
| AR-004 | Open, Low | Resolved | SR-004; file mapping, Guidance (Documents) | All five places are named |

- New or remaining finding IDs: AR-005 (Low)
- Material classification changes: none; Medium / High stays
- Score change and the findings behind it: 9.3 -> 10.0 (average 9.95). Category 3: 8 -> 9.5 (AR-003 resolved, AR-005 new); 6: 8 -> 10 (AR-002); 9: 9.5 -> 10 (AR-004); 11: 7 -> 10 (AR-001)
- Recommended recipient: `/implementation_engineer`; information to `/solution_designer`
- Remaining risks or uncertainty: rounding in the "picture inside the stage" comparison; the Android app, access from outside the home, an agent's real computer and UC-013 are not tried in an app yet
