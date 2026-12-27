# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / first review | SR-003, SR-004 | N/A | Fail | 9.5; category 1: 7 | AR-001 to AR-005 |
| ARCH-REV-002 | 2 / SR-005 | SR-005 | Fail | Pass | 9.9; categories 1 and 6: 9.5 | AR-001 to AR-005 resolved; AR-006, AR-007 new |
| ARCH-REV-003 | 3 / SR-006, the change only | SR-006 | Pass | Pass | 9.95; category 11: 9.5 | AR-006, AR-007 resolved; AR-008 new |
| ARCH-REV-004 | 4 / SR-007, the change only | SR-007 | Pass | Pass | 9.95; category 11: 9.5 | AR-008 resolved; AR-009 new |

## Revision Entries

### ARCH-REV-001 — First review: structure sound, two decisions to correct

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1, the design package of SR-004
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-003`, `SR-004`
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (`Design Impact`)
- What baseline was established: the four points named for attention hold. The import graph was built at `ca58cf87d2` (86 modules, 61 two-way pairs); the planned edges close no cycle. An install stops an application that is not running (AR-001), and an open whole-team page misses a new member's answers (AR-002).

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium), AR-003, AR-004, AR-005 (Low)
- Material classification changes: none; `Medium`, `High`
- Score change and the findings behind it: first score
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: the merge with autobyteus-97 and autobyteus-98; no test was run in this review

### ARCH-REV-002 — An application that is off stays off; its conversations go on with the new version

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2, the revised design package
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; AR-001 to AR-005
- Relevant solution revision IDs: `SR-005`
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result: the five findings are resolved. The new spines DS-004 and DS-005 were walked through the code and hold. The import graph of round 1 is reused, with three added edges checked.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-005, DEC-006, DS-004 | `stopBeforeReplacement` acts on the running list, or on a Stop that did not finish; the question uses the same list. Open runs with old text: DS-004, walked in the report |
| AR-002 | Open, Medium | Resolved | SR-005, DS-005 | The producer comes from the event's member; the file is mapped; AC-004 has the check |
| AR-003 | Open, Low | Resolved | SR-005 | The relay is among the readers, with its decision |
| AR-004 | Open, Low | Resolved | SR-005 | `bindingMember` in `orch/domain/models.ts` for both writers |
| AR-005 | Open, Low | Resolved | SR-005, DEC-007 | Current-State Read, UC-011 and the Design Walk state it |

- New or remaining finding IDs: AR-006, AR-007 (Low)
- Material classification changes: none; `Medium`, `High`
- Score change and the findings behind it: 9.5 to 9.9; category 1 from 7 to 9.5, 2 and 8 from 9.5 to 10, 11 from 8 to 10; category 6 from 10 to 9.5 (AR-006)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: DS-004 when a stop fails twice; its duration with many conversations; the merge with autobyteus-97 and autobyteus-98; no test was run in this review

### ARCH-REV-003 — All old runs end before the first new one starts

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 3, a change after the Pass; only the change was reviewed
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; a finding of another ticket
- Relevant solution revision IDs: `SR-006`
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed in the review result: DS-004 in two passes and UC-014 were walked through the skill-folder code and hold. The gap between the passes is described wrongly in two sentences (AR-008).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open, Low | Resolved | `c29de80007` | Both rows are in the Dependency Rules table |
| AR-007 | Open, Low | Resolved | SR-006 | UC-010 is "Changed" and in scope, in both documents |

- New or remaining finding IDs: AR-008 (Low)
- Material classification changes: none; `Medium`, `High`
- Score change and the findings behind it: 9.9 to 9.95; categories 1 and 6 from 9.5 to 10; category 11 from 10 to 9.5 (AR-008)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: the test of UC-014 needs a runtime that links skills; an old agent that worked during the install keeps its folders; the merge with autobyteus-98; no test was run in this review

### ARCH-REV-004 — The binding also says who left

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 4, a change after the Pass; only the change was reviewed
- Triggering role, report path, and finding IDs: Solution Designer after code review CRR-002; `code-review-report.md`; CR-003, CR-004
- Relevant solution revision IDs: `SR-007`
- Prior authoritative decision: Pass (ARCH-REV-003)
- Current authoritative decision: Pass
- What changed in the review result: the optional public field, the one function and its four callers hold. The reason given for the order in Brief Studio's catch-up does not (AR-009). My first three rounds missed CR-003: I had searched the server's readers of `members` only, as the design had.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-008 | Open, Low | Resolved | Corrected by implementation | Interface table: the second pass reads each binding again. Risks: autobyteus-98's waiting switches start after DS-004 has finished |

- New or remaining finding IDs: AR-009 (Low)
- Material classification changes: none; `Medium`, `High`
- Score change and the findings behind it: 9.95 unchanged; category 11 stays 9.5 (AR-009 instead of AR-008)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: applications built with an older SDK; the merge with autobyteus-98 and the newest `origin/personal`; one probe of Brief Studio was run, the server's part is read
