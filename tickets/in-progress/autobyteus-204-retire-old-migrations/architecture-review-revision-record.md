# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / architecture package | SR-001, SR-002, SR-003 | N/A | Fail | 9.8; category 10 at 8 | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2 / SR-004 | SR-004 | Fail | Pass | 10; none below 10 | AR-001, AR-002, AR-003 (resolved) |

## Revision Entries

### ARCH-REV-001 — Core confirmed, removal plan has two gaps

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 1, architecture package of 2026-12-27
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`, none
- Relevant solution revision IDs: SR-001, SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail` (`Design Impact`)
- Baseline established: the removal list equals the v1.5.14 tag's order file; removing the gates opens no startup window; the two migrations that lose their prerequisites are safe. The migration area's removal was applied in a throwaway clone: server `src` type check 0 errors, no new module cycle.

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Medium), AR-003 (Low)
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: first score
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: a new install and an update from v1.5.14 are proved only by AC-002 and AC-003; no server was started and no test was run in this review.

### ARCH-REV-002 — Removal plan complete, design passes

- Canonical design review report: [design-review-report.md](design-review-report.md)
- Review round and trigger: round 2, SR-004 (commit `71303c6224`)
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001, AR-002, AR-003
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: all three findings are resolved. The v1.5.21 tag records the same 82 migrations and is merged into the branch, so the merge hold is gone.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-004 | Shape 12 takes over the restore refusal; its fixture `writeCurrentTeamRunPackage` exists. The designer's log shows the refusal code and close 4004 while held back, and a normal connect after the retry. It also shows that the run list offers a current Team, so the probe's page check no longer describes correct behavior, and removing the probe is right. No other web probe names a server test that goes as its data source |
| AR-002 | Open (Medium) | Resolved | SR-004 | Both resets are in the file mapping, the removal plan and step 1, with their ten test files. A search finds the same ten. The fixed paths are in `collaboration-run-history-catalog-core.test.ts`, line 8, as the design says. The 50 of 51 result is the designer's; I did not rerun it |
| AR-003 | Open (Low) | Resolved | SR-004 | Each named file is in a table, and step 5 now searches folder names, codes and exports that only tests import |

- New or remaining finding IDs: none
- Material classification changes: none (`Large`, `High`)
- Score change and the findings behind it: category 10 from 8 to 10 (AR-001, AR-002), category 11 from 9.5 to 10 (AR-003)
- Recommended recipient: Implementation Engineer
- Remaining risks or uncertainty: AC-002 and AC-003 still have to prove a new install and an update from v1.5.14.
