# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Round 2's Architecture Design Complete (2026-12-03) | SR-002, SR-003 | N/A | Fail (Design Impact; MP-001 Unclear) | 8.9; 7 (categories 1, 2, 4) | AR-001…AR-006 |
| ARCH-REV-002 | Round 2 / SR-004 revision (2026-12-03) | SR-004 | Fail | Fail (Design Impact) | 9.8; 8 (category 9) | AR-001…AR-006 resolved; AR-007 new |
| ARCH-REV-003 | Round 3 / SR-005 revision (2026-12-03) | SR-005 | Fail | Pass | 10; 10 | AR-007 resolved |

## Revision Entries

### ARCH-REV-001 — Round 2 baseline: the runner rule and the repair migration

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/design-review-report.md`
- Review round and trigger: round 1; design-spec.md "Round 2" at `51b294c049`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-003); N/A.
- Relevant solution revision IDs: SR-002, SR-003.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`.
- What changed in the review result or what baseline was established: baseline.
  - These pass: the reproduced root cause; sealed released migrations; a new migration appended last and idempotent; the lease-holds / `FAILED`-does-not rule.
  - AR-001 (High): the crashed-lease rule is left to review; MP-001 (two live processes on one data root) is not established; the owner field and the reporting are not in the contract.
  - AR-002 (High): the repair imports current code (guideline §4; boundary test).
  - AR-003 (High): the owner proof is not walked per owner kind; 461's moved runs are not in any Team tree.
  - AR-004 (Medium): the audit has no pair-selection rule.
  - AR-005 (Low): the status fields do not map onto the runner summary.
  - AR-006 (Low): the scope of the byte-identical hash.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001, AR-002, AR-003, AR-004, AR-005, AR-006.
- Material classification changes: None (Large / High).
- Score change and the resolved or new findings behind it: baseline. Scores: 1: 7 (AR-001); 2: 7 (AR-003, AR-005); 4: 7 (AR-002); 10: 8 (AR-004, AR-006); the other categories 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: the 677 backup rule on a retry; a `FAILED` predecessor retried after a reshape remains possible for future migrations.

### ARCH-REV-002 — Round 2 after SR-004: six resolved, the stale window left

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/design-review-report.md`
- Review round and trigger: round 2; design-spec.md "Round 2 revision after ARCH-REV-001 (SR-004)" at `b416176c4f`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-004); AR-001…AR-006.
- Relevant solution revision IDs: SR-004.
- Prior authoritative decision: `Fail` (ARCH-REV-001).
- Current authoritative decision: `Fail`.
- What changed in the review result: AR-001…AR-006 are resolved. AR-007 is new: R2-a keeps the 15-minute window for a case that cannot occur and that `inFlight` would decide anyway.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004 R2-a, MP-001 | One live process per data root (desktop 284, `runPending` before serving, the standalone host's own `appDataDir`); a `RUNNING` record without `inFlight` is resumed at once; no new field; reporting named; proposal aligned |
| AR-002 | Open (High) | Resolved | SR-004 R2-b | Frozen record sources and transform, Team-tree member reader, `20261119` folder-owner rule and targets, filename validator; no current imports |
| AR-003 | Open (High) | Resolved | SR-004 K1–K3 | Folder plus file per kind; the old team id is not authority; cross-member only through a tree; multi-match unprovable. Checked against `attachment-link-conversion.ts:26-44` and `org-path-rewrite.ts:11-12,118-120` |
| AR-004 | Open (Medium) | Resolved | SR-004 audit rule | The rule, the S set and the candidate P set; prerequisite pairs removed; each remaining pair run as a synthetic late run |
| AR-005 | Open (Low) | Resolved | SR-004 status | `scannedCount`, `migratedCount`, `SKIPPED` details, `SUCCEEDED_WITH_WARNINGS` |
| AR-006 | Open (Low) | Resolved | SR-004 hash scope | User files hashed; the DB record and the migration log excluded |

- New or remaining finding IDs: AR-007 (Medium, category 9).
- Material classification changes: None (Large / High).
- Score change and the resolved or new findings behind it: 8.9 → 9.8. Categories 1, 2 and 4 rise to 10 (AR-001, AR-003, AR-002 resolved) and category 10 to 10 (AR-004, AR-006 resolved). Category 9 falls to 8 (AR-007).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: the 677 backup rule on a retry; the audit pair table is built in implementation from the stated rule.

### ARCH-REV-003 — Round 3 after SR-005: one owner of "is it running"; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708/tickets/in-progress/context-file-cases-708/design-review-report.md`
- Review round and trigger: round 3; design-spec.md "Round 2 revision after ARCH-REV-002 (SR-005)" at `e56d372ecc`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` (SR-005); AR-007.
- Relevant solution revision IDs: SR-005.
- Prior authoritative decision: `Fail` (ARCH-REV-002).
- Current authoritative decision: `Pass`.
- What changed in the review result: AR-007 is resolved; no new findings.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open (Medium) | Resolved | SR-005 R2-a (final) | `inFlight` is the one owner. A `RUNNING` record without it reruns, and its recovery action is today's for `FAILED`/`NOT_RUN` (`runner.ts:178-190`). The window, its constant, its option and its time check are removed. `runner.test.ts:161,275,368` are rewritten or deleted, and new specs cover resume-first, a refused concurrent `runMigration` and each recovery action |

- New or remaining finding IDs: None.
- Material classification changes: None (Large / High).
- Score change and the resolved or new findings behind it: 9.8 → 10 (category 9: AR-007 resolved).
- Recommended recipient: Implementation Engineer; Solution Designer informed.
- Remaining risks or uncertainty: the 677 backup rule on a retry; the audit's pair table is built in implementation from the stated rule; a future `FAILED` predecessor retried after a reshape.
