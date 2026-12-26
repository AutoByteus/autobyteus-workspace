# Code Review Revision Record

The latest `code-review-report.md` is authoritative for the current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review / IR-001 | N/A | Fail (`Local Fix`) | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review / IR-002 | Fail | Fail (`Design Impact`) | CR-001, CR-002 resolved; CR-003, CR-004 new |
| CRR-003 | `code-review-report.md` | Implementation Review / IR-003 | Fail | Pass | CR-003, CR-004 resolved |

## Revision Entries

### CRR-001 — Sound, except for a member still working when its team is edited

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`
- Relevant solution revision IDs: SR-005, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: N/A
- Current authoritative result: Fail
- What changed in the review result and why: baseline. Application teams now follow a live edit, and two readers of the binding's members do not cover a member that is finishing its turn: the application tool check after a swap (CR-001), and the page's Stop for a whole team (CR-002)
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002 (both `High`, category 1)
- Material score or classification changes: baseline 9.7; category 1: 7
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the merge of `origin/personal` `0398aec419` is still due

### CRR-002 — Both fixes hold; an application cannot place a leaving member's artifact

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (Open Finding); CR-001, CR-002
- Relevant solution revision IDs: SR-005, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail (CRR-001, `Local Fix`)
- Current authoritative result: Fail (`Design Impact`)
- What changed in the review result and why: the two reported faults are gone. The engineer's open finding is confirmed as CR-003: this ticket changed the public `members`, and Brief Studio places an artifact by them. The fix of CR-002 left a field without a reader (CR-004)
- Supported product scenario / material-premise basis changes: none; CR-003 is the same scenario S-2

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | IR-002, `1b9945bfa5` | `application-run-ownership-service.ts`: only `requireLiveTeamMember` decides, through the team root's `authorizeSender` (run, address, live; current or leaving). IMP-13: allowed for the old member after a removal and a swap; refused at another address, for an unknown run and after its turn |
| CR-002 | Open, High | Resolved | IR-002, `1b9945bfa5` | `interruptTeam` reads the live run's members and its former members marked `leaving`; `interruptRun` uses it when no member is named. IMP-13: one interrupt reaches the leaving member, none after its turn; its address stays refused. Both cases fail on the earlier source |

- New or remaining finding IDs: CR-003 (`High`, category 1), CR-004 (`Medium`, category 10)
- Material score or classification changes: 9.7 → 9.5; category 1 stays 7 (now CR-003), category 10: 10 → 8
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the merge of `origin/personal` is still due; no built-server test of a whole-team Stop

### CRR-003 — The binding says who left; nothing open

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-003, CR-004, AR-009
- Relevant solution revision IDs: SR-007
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail (CRR-002, `Design Impact`)
- Current authoritative result: Pass
- What changed in the review result and why: the stored and public Team binding list the members that left, with their addresses, and one function finds a run's member in both lists. Two merges of the base brought no conflict in code
- Supported product scenario / material-premise basis changes: DEC-008 and REQ-005 now name the late file; the scenario is the same S-2

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open, High | Resolved | SR-007, ARCH-REV-004, IR-003, `7c332d61bf` | Traced: tree → `MEMBERS` → observer → codec → `toPublicApplicationAgentBinding` → event → `applicationMemberOfRun` in Brief Studio's projection; the catch-up reads the runs of both lists, and the server finds a former member's files. Socratic's catch-up and the computer relay use the same function. No other application or SDK reader of `members` looks up a run. IMP-18: live and catch-up fail with the applications unchanged and pass with the change |
| CR-004 | Open, Medium | Resolved | IR-003, `7c332d61bf` | `producers` is gone from the type, its construction and the fixtures; the single agent's `producer` stays |

- New or remaining finding IDs: None
- Material score or classification changes: 9.5 → 10; category 1: 7 → 10, category 10: 8 → 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: a replaced Brief Studio writer and a whole-team Stop are not proved on a built server yet
