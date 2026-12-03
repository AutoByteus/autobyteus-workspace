# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-003 | The PM's go for Round 2 review and implementation (2026-12-03) | SR-002 | Round 2 requirements (REQ-R2-1…6) and design (R2-a…d); Large / High, architecture review; the founder decides at merge time | `requirements-doc.md`, `design-spec.md`, `round-2-proposal.md` |
| SR-002 | Implementation confirms case 2 as (A) (2026-12-03) | SR-001 | A product data defect in migration ordering, reported urgent; the ticket splits into Round 1 (case 1, FU-707-03; case 2 red as documentation) and Round 2 (the fix, architecture review, founder decision) | `solution-revision-record.md` |
| SR-001 | Task autobyteus-708 from `/project_task_manager` (2026-12-03) | N/A | Case 2's "rejects" is the test's injected SIGKILL during the locator migration, not a product refusal. "Resolves" means the migration did not commit through the patched writer: (A) the product does not convert old Team member traces, or (B) the wrapper patches the wrong writer. Designed Small–Medium / Low, direct, with a Design Impact stop for (A) | all |

### SR-002 — Case 2 is (A), a product data defect; the ticket splits (2026-12-03)

- **Confirmed by implementation** (`evidence/implementation/IMP-04-case2-interrupted-upgrade/`, `IMP-02-bisect/`):
  1. An upgrade from a release before 2026-09-26 is interrupted during `20260926_team_context_file_execution_locators_v1` and restarted within its 15-minute lease.
  2. The runner skips the leased migration (`AppDataMigrationDuplicateRunError`, caught in `runPending`) and runs the later released `20261111_delegated_runs_own_runs_v1` (461, "with no hold", AR-005), which reshapes the Team tree (no `taskExecutions`).
  3. When `20260926` resumes, its frozen `ReleasedRootRunPackageValidator` rejects the package and skips it. Trace files it had not reached keep old `/members/%2F…/` locators, and no later migration converts them.
  4. 461's follow-up migrations (SR-078/079) convert what a predecessor *produces* after 461's; this predecessor produces nothing.

  The effect: that run's attached files are unreachable (bytes kept). It appeared with 461's merge `d5d4fc7c81`. Reported to the PM as urgent at once.
- **Case 2's "resolves" on the base:** a tree the current server writes is skipped by `20260926` from the start, so the injected kill never fired. The wrapper patches the frozen writer the migration really uses, so (B) is false.
- **Split:**
  - **Round 1:** case 1 (test drift: 469 `1ee1ea61cf`, then 461) and FU-707-03, with case 2 left red with its assertions as the documented defect.
  - **Round 2:** the fix, designed separately (a new registered migration that converts remaining old member locators in own-run folders, and repairs affected installs; and/or a runner rule). It goes to architecture review, and to the founder for the data decision (a migration, its backup, whether a read-only count of the founder's data root is allowed to size it).

### SR-003 — Round 2 designed for review

- **The PM's go:** architecture review and implementation proceed on the ticket branch; the founder decides at merge time. Accepted:
  - (a) a held lock blocks, a FAILED migration does not;
  - (b) the repair with the 677 backup rule;
  - (c) a synthetic late-run check for each of the four audited migrations.
- **Two added requirements:** untouched installs stay byte-identical; the new id comes after every released one.
- **Classification:** Large / High, so the package goes to `/architecture_reviewer`.
