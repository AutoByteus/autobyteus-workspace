# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, SR-003 ready for review | SR-003 | N/A | Fail (`Design Impact`) | 9.5; 7 (categories 3 and 11) | F-001, F-002 |

## Revision Entries

### ARCH-REV-001 — The old uninstaller is stopped; two reruns go wrong

- Canonical design review report: `design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-design.md`; none
- Relevant solution revision IDs: SR-003 (SR-002 was withdrawn before a result)
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`
- What baseline was established: no way found in which an old uninstaller runs over the data, for per-user and all-users copies. A reinstall by hand lands in `App\App` (F-001). An update that was interrupted while it copied files isn't finished by running it again (F-002).

#### Prior Finding Resolution

None

- New or remaining finding IDs: F-001, F-002
- Material classification changes: none; `Medium` / `High`
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: seven non-blocking notes in the report; the review read the templates and ran nothing on Windows
